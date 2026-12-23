const { spawn } = require('child_process'),
  fs = require('fs'),
  path = require('path');
const os = require('node:os');
const { file } = require('../tools/project.cjs');
async function preview(html) {
  const server = require('node:http').createServer((req, res) => {
    if (req.url !== '/') {
      res.writeHead(404);
      res.end();
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(html);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  server.unref();
  return 'http://127.0.0.1:' + server.address().port + '/';
}
async function run(test) {
  const dir = file('.cache', 'reports');
  fs.mkdirSync(dir, { recursive: true });
  const noGL = process.argv.includes('nogl');
  const browser =
    process.env.BROWSER_BIN ||
    [
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      '/usr/bin/chromium',
      '/usr/bin/google-chrome',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ].find((p) => fs.existsSync(p));
  if (!browser) throw Error('Set BROWSER_BIN to an Edge or Chrome executable');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'yundu-test-'));
  const cp = spawn(
    browser,
    [
      '--headless=new',
      '--disable-extensions',
      '--no-first-run',
      '--disable-background-networking',
      '--remote-debugging-pipe',
      '--user-data-dir=' + profile,
      '--window-size=1600,1000',
      ...(noGL ? ['--disable-webgl'] : []),
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true }
  );
  cp.stdio[4].setEncoding('utf8');
  let id = 0,
    waiters = {},
    buf = '',
    sessionId,
    wait = (t) => new Promise((ok) => setTimeout(ok, t));
  cp.stdio[4].on('data', (data) => {
    buf += data;
    let j;
    while ((j = buf.indexOf('\0')) >= 0) {
      let m = JSON.parse(buf.slice(0, j));
      buf = buf.slice(j + 1);
      if (m.id && waiters[m.id]) {
        waiters[m.id](m.result || m.error);
        delete waiters[m.id];
      } else if (m.method === 'Runtime.exceptionThrown')
        console.log('ERROR', m.params.exceptionDetails.exception?.description);
      else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
        console.log(
          m.params.args
            .map((q) => q.value)
            .join(' ')
            .slice(0, 200)
        );
    }
  });
  function send(method, params = {}) {
    return new Promise((ok) => {
      waiters[++id] = ok;
      cp.stdio[3].write(JSON.stringify({ id, sessionId, method, params }) + '\0');
    });
  }
  async function ev(expression) {
    let r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description);
    return r.result.value;
  }
  async function shot(name) {
    let r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 91 });
    fs.writeFileSync(path.join(dir, name + '.jpg'), Buffer.from(r.data, 'base64'));
  }
  async function click(x, y) {
    for (let type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
      await send('Input.dispatchMouseEvent', { x, y, type, button: 'left', clickCount: 1 });
  }
  const closed = new Promise((resolve) => cp.once('close', resolve));
  let alarm = setTimeout(() => {
    cp.kill();
    process.exit(2);
  }, 110000);
  try {
    let { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    sessionId = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
    await send('Runtime.enable');
    await send('Page.enable');
    await test({ send, ev, click, shot, wait, noGL, preview });
  } finally {
    clearTimeout(alarm);
    send('Browser.close');
    const killTimer = setTimeout(() => cp.kill(), 2500);
    await closed;
    clearTimeout(killTimer);
    // Only remove this run's isolated, randomly named browser profile.
    if (
      path.dirname(path.resolve(profile)) === path.resolve(os.tmpdir()) &&
      /^yundu-test-[a-zA-Z0-9]{6}$/.test(path.basename(profile)) &&
      !fs.lstatSync(profile).isSymbolicLink()
    ) {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
    }
  }
}
module.exports = { run };
