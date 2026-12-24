emit = (event, u, v, big) => {
  if (event === 'build') {
    const upgrading = models.has(u) && models.get(u).lv !== u.lv;
    flare(u, gold, 45);
    flash(u, gold, 3);
    burst(u, gold, 9);
    sound('sword-unsheathe', 0.3);
    if (upgrading) {
      const tone = schools[u.k][6];
      flash(u, tone, 3.7, 1.25);
      burst(u, tone, 12, 3);
      const awaken = u.lv % 3 === 0;
      if (awaken) {
        flash(u, '#fff4c7', 5, 2.4);
        sound('magic1', 0.48);
      }
      msg(schools[u.k][0] + ' · ' + u.lv + ' 阶　' + regalia[u.k][u.lv - 1] + (awaken ? ' · 突破' : ''));
    }
  }
  campaignEvent(event, u, v);
  if (event === 'cast') {
    flash(u, '#ffba45', spellRadius());
    burst(u, '#ffad21', 29, 2);
    kick = 0.46;
    sound('spell', 0.54);
    for (let i = 0; i < 7; i++) {
      let x = u.x + rand(-6, 6),
        z = u.z + rand(-5, 5);
      effect(octG, i % 2 ? gold : '#ff612c', 0.52, (q, t) => {
        q.position.set(x + 6 * (1 - t), 16 * (1 - t), z);
        q.rotation.z = -0.36;
        q.scale.set(0.51, 5, 0.51);
        q.material.opacity = Math.min(1, (1 - t) * 5);
      });
    }
  }
  if (event === 'attack') {
    const m = models.get(u) || createModel(u, false);
    m.attack = motionLength[u.k];
    strike3D(u, v, big);
    if (u.k !== 1) artStrike(u.k, u, v, big, u.lv);
    sound(
      [
        'impactPunch_heavy_000',
        'knifeSlice',
        'impactGlass_medium_000',
        'impactWood_heavy_000',
        'impactPunch_heavy_000',
        'swing2',
      ][u.k],
      u.k === 3 ? 0.24 : 0.31,
      [0.88, 1.18, 1.24, 1.23, 0.65, 0.85][u.k],
      115
    );
  }
  if (event === 'secondary') artStrike(u.k, u, v, big, u.lv);
  if (event === 'special') {
    flash(v, u.k === 2 ? '#92f5ff' : '#ffba48', big, 0.5);
    burst(v, u.k === 2 ? '#c6ffff' : '#ffe3a1', 8);
  }
  if (event === 'chain') artStrike(1, u, v, big >= 3, 1, big);
  if (event === 'splash' && !flat) flash(u, schools[v.k][6], big, 0.47);
  if (event === 'hit') {
    let m = models.get(u);
    if (m) m.hurt = 0.155;
    const space = (compact ? 7 : 4) / zoom;
    if (texts.length < (compact ? 12 : 32) && !texts.some((a) => a.t < 0.4 && range(a, u) < space)) {
      texts.push({
        x: u.x + rand(-0.8, 0.8),
        z: u.z,
        h: 4.5,
        t: 0,
        str: (big && !compact ? '暴击 ' : '') + Math.round(v),
        big,
        c: big ? '#ffca47' : '#fff7cb',
      });
    }
    if (big) {
      burst(u, '#ff8e22', 7);
      sound('impactMetal_medium_000', 0.25, 0.89);
      kick = 0.12;
    }
  }
  if (event === 'kill') {
    if (texts.length < 55)
      texts.push({
        x: u.x,
        z: u.z,
        h: 3.2,
        t: 0,
        str: '+' + v + ' 银',
        big: u.k === 5,
        c: '#ffda62',
        silver: true,
      });
    sound('handleCoins1', u.k === 5 ? 0.47 : 0.15, 1.17, 240);
    defeat(u);
    burst(u, '#ffde77', 5);
    sound('impactSoft_heavy_000', 0.26, 0.93);
  }
};
