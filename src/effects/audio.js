// One shared graph. Music streams from the embedded MP3 to avoid a full PCM copy on phones.
const mixState = { master: null, voices: new Set(), peak: 0, limits: 0, track: null };
function mixPreferences() {
  const prefs = { music: 34, effects: 82, enabled: true };
  try {
    const data = JSON.parse(localStorage.getItem('yd-mix-v1'));
    for (const key of ['music', 'effects'])
      if (Number.isFinite(data?.[key])) prefs[key] = clamp(data[key], 0, 100);
    if (data?.enabled === false) prefs.enabled = false;
  } catch {}
  return prefs;
}
const audioPrefs = mixPreferences();
function fadeTo(bus, value, seconds = 0.018) {
  const p = bus.gain,
    now = audioCtx.currentTime;
  p.cancelScheduledValues(now);
  p.setTargetAtTime(value, now, seconds);
}
function updateMix(save = false) {
  const m = mixState;
  if (save) {
    audioPrefs.enabled = sndOn;
    try {
      localStorage.setItem('yd-mix-v1', JSON.stringify(audioPrefs));
    } catch {}
  }
  if (!m.master) return;
  fadeTo(m.master, sndOn && !document.hidden ? 0.94 : 0);
  fadeTo(m.effects, audioPrefs.effects / 100);
  fadeTo(m.music, audioPrefs.music / 100, 0.045);
  if (!m.track) return;
  clearTimeout(m.idle);
  if (document.hidden || !sndOn || !audioPrefs.music) {
    m.idle = setTimeout(() => m.track.pause(), 220);
  } else if (m.track.paused) m.track.play()?.catch(() => {});
}
function audioStart() {
  const m = mixState;
  if (!audioCtx) {
    try {
      const ac = (audioCtx = new (window.AudioContext || window.webkitAudioContext)());
      function bus(to, level = 1) {
        const b = ac.createGain();
        b.gain.value = level;
        b.connect(to);
        return b;
      }
      const limiter = ac.createDynamicsCompressor();
      limiter.threshold.value = -12;
      limiter.knee.value = 9;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.005;
      limiter.release.value = 0.18;
      limiter.connect(ac.destination);
      m.master = bus(limiter, 0);
      m.effects = bus(m.master, audioPrefs.effects / 100);
      m.hits = bus(m.effects, 0.72);
      m.music = bus(m.master, 0);
      m.bed = bus(m.music);
      for (const [name, url] of Object.entries(files)) {
        if (!/\.(wav|ogg)$/.test(name)) continue;
        const b = Uint8Array.from(atob(url.split(',')[1]), (x) => x.charCodeAt(0));
        ac.decodeAudioData(b.buffer)
          .then((a) => (snd[name.split('.')[0]] = a))
          .catch(() => {});
      }
      const song = new Audio(files['guzheng.mp3']);
      song.loop = true;
      ac.createMediaElementSource(song).connect(m.bed);
      m.track = song;
    } catch {}
    updateMix();
  }
  if (audioCtx?.state === 'suspended' || audioCtx?.state === 'interrupted') audioCtx.resume().catch(() => {});
  if (m.track?.paused && sndOn && audioPrefs.music && !document.hidden) updateMix();
}
function sound(n, v = 0.31, rate = 1, ms = 90, kind = 'ui', point) {
  const m = mixState;
  if (!sndOn || !audioPrefs.effects || !m.master || document.hidden) return;
  const sample = snd[n] || (n.startsWith('impact') && snd.swing2);
  if (!sample) return;
  const hit = kind === 'hit',
    focusCue = kind === 'focus',
    stamp = performance.now(),
    key = kind + n;
  if (
    stamp - (lastPlayed[key] ?? -Infinity) < ms ||
    m.voices.size >= (hit ? 6 : focusCue ? 10 : 8) ||
    (hit && stamp - (m.lastHit ?? -Infinity) < 45)
  ) {
    m.limits++;
    return;
  }
  lastPlayed[key] = stamp;
  if (hit) m.lastHit = stamp;
  const now = audioCtx.currentTime;
  if (focusCue) {
    fadeTo(m.hits, 0.25, 0.012);
    fadeTo(m.bed, 0.53, 0.035);
    m.hits.gain.setTargetAtTime(0.72, now + 0.34, 0.15);
    m.bed.gain.setTargetAtTime(1, now + 0.45, 0.23);
  }
  const s = audioCtx.createBufferSource(),
    gain = audioCtx.createGain();
  s.buffer = sample;
  s.playbackRate.value = rate * (hit ? 0.96 + Math.random() * 0.08 : 1);
  gain.gain.value = v;
  s.connect(gain);
  let output = gain;
  if (hit && point && audioCtx.createStereoPanner) {
    const pan = audioCtx.createStereoPanner();
    pan.pan.value = clamp(project(point).x / innerWidth - 0.5, -0.42, 0.42);
    gain.connect(pan);
    output = pan;
  }
  output.connect(hit ? m.hits : m.effects);
  m.voices.add(s);
  m.peak = Math.max(m.peak, m.voices.size);
  s.onended = () => {
    m.voices.delete(s);
    s.disconnect();
    gain.disconnect();
    output.disconnect();
  };
  s.start();
}
function audioMenu() {
  const panel = document.createElement('div');
  panel.className = 'mix';
  for (const key of ['music', 'effects']) {
    const row = document.createElement('label');
    row.innerHTML =
      (key === 'music' ? '古筝配乐' : '战斗音效') +
      '<input type="range" min="0" max="100" id="vol-' +
      key +
      '"><output></output>';
    const slider = row.querySelector('input'),
      value = row.querySelector('output');
    slider.value = audioPrefs[key];
    value.textContent = slider.value + '%';
    slider.oninput = () => {
      audioPrefs[key] = Number(slider.value);
      value.textContent = slider.value + '%';
      if (!sndOn && audioPrefs[key]) {
        sndOn = true;
        hud();
      }
      updateMix(true);
    };
    if (key === 'effects') slider.onchange = () => sound('sword-unsheathe', 0.3);
    panel.appendChild(row);
  }
  $('dialog').querySelector('.quality').after(panel);
}
window.addEventListener('pointerdown', audioStart);
window.addEventListener('keydown', audioStart);
document.addEventListener('visibilitychange', () => updateMix());
