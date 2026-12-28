function render(now) {
  let dt = frameNow ? Math.min((now - frameNow) * 0.001, 0.125) : 0;
  frameNow = now;
  framesPassed++;
  if (now - nt >= 1000) {
    fps = Math.round((framesPassed * 1000) / (now - nt));
    framesPassed = 0;
    nt = now;
    document.body.dataset.fps = fps;
    grade();
  }
  if (practice) {
    dojoFrame(dt);
    requestAnimationFrame(render);
    return;
  }
  if (!paused) {
    clock += dt;
    simLag += dt * g.speed;
    while (simLag >= 1 / 60 && !g.dead && !g.draft && !g.scrollPending) {
      tick(1 / 60);
      simLag -= 1 / 60;
    }
    if (g.draft) draft();
    let x = +!!keys.ArrowRight - +!!keys.ArrowLeft,
      z = +!!keys.ArrowDown - +!!keys.ArrowUp;
    if (x || z) {
      follow(false);
      focus.addScaledVector(V(x, 0, z).applyAxisAngle(V(0, 1, 0), yaw), (dt * 38) / zoom);
      bounds();
    }
    if (toastTime > 0) {
      toastTime -= dt;
      if (toastTime <= 0) $('toast').hidden = true;
    }
    direct(dt);
    if (flat) flatBounds();
    updateCam();
    if (kick > 0) {
      camera.position.x += Math.sin(now * 0.07) * kick;
      kick = Math.max(0, kick - dt * 1.9);
      camera.updateMatrixWorld();
    }
    if (!mouse || !drag) cursor();
    if (!flat) animateLand(clock);
    updateUnits(dt, clock);
    updateFx(dt);
    drawOverlay(dt);
    drawMap();
    hud();
    paintFrame();
  } else if (!$('boot').hidden) {
    updateUnits(0, clock);
    drawOverlay(0);
    drawMap();
    paintFrame();
  }
  requestAnimationFrame(render);
}
setMode(flat);
hud();
requestAnimationFrame(render);
offerContinue();
