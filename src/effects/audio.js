function audioStart() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      for (let [name, url] of Object.entries(files)) {
        if (!name.endsWith('wav') && !name.endsWith('ogg')) continue;
        let b = Uint8Array.from(atob(url.split(',')[1]), (x) => x.charCodeAt(0));
        audioCtx
          .decodeAudioData(b.buffer)
          .then((a) => (snd[name.split('.')[0]] = a))
          .catch(() => {});
      }
    } catch {}
  }
  if (audioCtx?.state === 'suspended') audioCtx.resume();
}
function sound(n, v = 0.31, rate = 1, ms = 90) {
  if (!snd[n] && snd.swing2 && n.startsWith('impact')) snd[n] = snd.swing2;
  if (!sndOn || !snd[n] || performance.now() - (lastPlayed[n] || 0) < ms) return;
  lastPlayed[n] = performance.now();
  let s = audioCtx.createBufferSource(),
    gain = audioCtx.createGain();
  s.buffer = snd[n];
  s.playbackRate.value = rate * (0.93 + Math.random() * 0.14);
  gain.gain.value = v;
  s.connect(gain);
  gain.connect(audioCtx.destination);
  s.start();
}
window.addEventListener('pointerdown', audioStart);
window.addEventListener('keydown', audioStart);
