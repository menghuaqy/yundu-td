const { read } = require('../tools/project.cjs');
const assert = require('node:assert/strict');
const label = process.argv[2] || 'art';
const html =
  process.argv[3] && process.argv[3] !== 'nogl'
    ? require('node:fs').readFileSync(process.argv[3], 'utf8')
    : read('docs/index.html');
const inspect = `
window.artReview={
  board(){follow(false);home();quality="medium";resize();},
  near(){follow(false);focus.set(0,0,4);zoom=2.46;tilt=.79;yaw=-.26;updateCam()},
  count(){return [fps,renderer?.info.render.triangles,renderer?.info.render.calls,document.body.dataset.mode]},
  music(){const m=mixState;return [m.track.duration,m.track.currentTime,m.track.loop,m.music.gain.value,m.effects.gain.value,m.bed.gain.value,m.track.error?.code]},
  async meter(){
    const analyser=audioCtx.createAnalyser();
    mixState.music.connect(analyser);let peak=0;
    const data=new Float32Array(analyser.fftSize);
    for(let i=0;i<16;i++){
      await new Promise(ok=>setTimeout(ok,50));
      analyser.getFloatTimeDomainData(data);
      for(const v of data)peak=Math.max(peak,Math.abs(v));
    }
    mixState.music.disconnect(analyser);return peak;
  },
  seekEnd(){const song=mixState.track;song.currentTime=song.duration-.29},
  samples(){return Object.keys(snd).length},
  audio(){return typeof mixState==="undefined"?null:[mixState.voices.size,mixState.peak,mixState.limits,sndOn,mixState.master.gain.value]},
  hit(){for(let i=0;i<30;i++){sound("knifeSlice",.35,1,100,"hit",{x:i,z:1});sound("impactWood_heavy_000",.3,1,100,"hit",{x:i,z:1})}sound("spell",.5,1,100,"focus")}
};`;
require('./runner.cjs')
  .run(async ({ ev, send, wait, click, shot, preview }) => {
    await send('Page.navigate', {
      url: await preview(html.replace('// main\n', () => inspect + '\n// main\n')),
    });
    for (let i = 0; i < 90; i++) {
      await wait(150);
      if (await ev("!!window.artReview && document.querySelector('#boot').hidden")) break;
    }
    const tap = async (sel) =>
      click(
        ...(await ev(
          "(()=>{let r=document.querySelector('" +
            sel +
            "').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"
        ))
      );
    await wait(300);
    await shot(label + '-menu');
    await tap('.level[data-level="1"]');
    await wait(260);
    await tap('#defaultSkills');
    await ev('artReview.board()');
    await wait(2600);
    await shot(label + '-field');
    console.log(label, await ev('artReview.count()'));
    await ev('artReview.near()');
    await wait(1000);
    await shot(label + '-river');
    console.log('decoded', await ev('artReview.samples()'));
    if (await ev('artReview.audio()')) {
      assert.equal(await ev('artReview.samples()'), 13);
      const song = await ev('artReview.music()');
      console.log('music', song);
      assert(song[0] > 84 && song[0] < 86 && song[1] > 0 && song[2]);
      const signal = await ev('artReview.meter()');
      assert(signal > 0.0001);
      console.log('music channel peak', signal);
      await ev('artReview.seekEnd()');
      await wait(1200);
      const looped = (await ev('artReview.music()'))[1];
      assert(looped > 0 && looped < 4);
      console.log('loop wrapped', looped);
      const peak = await ev('artReview.hit();artReview.audio()');
      console.log(peak);
      assert(peak[1] <= 10 && peak[2] > 30);
      await wait(160);
      assert((await ev('artReview.music()'))[5] < 0.8);
      await tap('#sound');
      await wait(160);
      const muted = await ev('artReview.audio()');
      assert.equal(muted[3], false);
      assert(muted[4] < 0.01);
      await tap('#sound');
      await wait(170);
      assert((await ev('artReview.audio()'))[4] > 0.1);
      await tap('#pause');
      await wait(150);
      await shot(label + '-options');
      await ev(
        "let slider=document.querySelector('#vol-music');slider.value=0;slider.dispatchEvent(new Event('input'));"
      );
      await wait(390);
      const mutedSong = await ev('artReview.music()');
      assert(mutedSong[3] < 0.01 && mutedSong[4] > 0.6);
      assert.equal(await ev("JSON.parse(localStorage.getItem('yd-mix-v1')).music"), 0);
      await ev("slider.value=40;slider.dispatchEvent(new Event('input'));");
      await wait(650);
      assert((await ev('artReview.music()'))[1] > mutedSong[1]);
      console.log('PASS mix');
    }
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
