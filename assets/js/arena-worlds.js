function drawArenaWorld(brush, spec, n, action, t, payload) {
  const { stage, sprite, shadow, ctx, rect, disc, line, poly, sparks, sky, floor, ease, clamp } = brush;
  const { scene, goal, expected } = spec;
  const { sin, cos, PI } = Math;
  const ink = '#11182c',
    gold = '#ffc568',
    white = '#ffedd2',
    mint = '#78e0c3',
    ice = '#89cfff',
    red = '#ff7861',
    violet = '#be9ae9',
    steel = '#8e9db9';
  const colors = [mint, gold, ice, red, violet];
  const ok = action === 'success',
    p = ok ? ease(t) : 0,
    beat = sin(PI * p),
    count = n + p;
  const label = (i) => expected[i].join(' ');
  function text(value, x, y, color = white, size = 23) {
    ctx.textAlign = 'center';
    ctx.font = 'bold ' + size + 'px Consolas, monospace';
    ctx.fillStyle = color;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.strokeText(value, x, y, 565);
    ctx.fillText(value, x, y, 565);
  }
  function ring(x, y, r, c, width = 3) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, PI * 2);
    ctx.strokeStyle = c;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function local(x, y, scale, paint) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    paint();
    ctx.restore();
  }
  function star(x, y, r, color) {
    poly(
      color,
      x,
      y - r,
      x + r * 0.23,
      y - r * 0.23,
      x + r,
      y,
      x + r * 0.23,
      y + r * 0.23,
      x,
      y + r,
      x - r * 0.23,
      y + r * 0.23,
      x - r,
      y,
      x - r * 0.23,
      y - r * 0.23,
    );
  }
  function gem(x, y, r, c) {
    poly(c, x - r, y, x, y - r * 1.35, x + r, y, x, y + r * 1.35);
    poly('#16183966', x - r, y, x + r, y, x, y + r * 1.35);
    poly(white, x - r * 0.7, y, x, y - r, x - r * 0.28, y);
  }
  function robot(x, y, c, scale = 1) {
    shadow(x, y + 46 * scale, 47 * scale);
    sprite(10, x, y + 46 * scale, 119 * scale, 1, colors.indexOf(c) * 38);
  }
  function mage(x, y, c, scale = 1) {
    shadow(x, y, 52 * scale);
    const fighter = scene === 'raid' || scene === 'guild';
    sprite(
      fighter && c === mint ? 5 : fighter && c === ice ? 0 : 4,
      x,
      y,
      168 * scale,
      1,
      c === mint ? 80 : 0,
    );
  }
  function landscape() {
    stage(scene === 'bot' ? 4 : 2);
  }
  function cosmos() {
    stage(5);
  }
  function lab() {
    stage(['terminal', 'dome', 'reactor', 'fleet'].includes(scene) ? 6 : 3);
  }
  function burst(x, y, c = gold) {
    if (ok) sparks(x, y, (t - 0.52) * 2.1, c);
  }
  function battle() {
    landscape();
    const defense = scene === 'defense',
      raid = scene === 'raid';
    if (raid || scene === 'guild') {
      for (let i = 0; i < goal; i++) mage(57 + 85 * i, 246, colors[i], 0.7 + (i === n ? beat * 0.25 : 0));
    } else mage(110, 247, defense ? mint : violet);
    if (n < goal) {
      const x = 485 + beat * 24 - (defense ? 110 * beat : 0),
        y = 178 - beat * 12;
      local(x, y, 1 - 0.94 * (ok && (defense || n + 1 === goal) ? ease((t - 0.6) * 2.5) : 0), () => {
        shadow(0, 73, 71);
        sprite(defense ? 7 : 6, 0, 76, defense ? 150 : 192, 1, defense ? n * 65 : 0);
      });
      rect(390, 52, 190, 10, ink);
      rect(390, 52, 190 * (1 - count / goal), 10, red);
      if (ok) {
        const f = ease(t * 1.6),
          start = raid || scene === 'guild' ? 100 + n * 85 : 165;
        const xx = start + (x - start) * f,
          yy = 140 - 70 * sin(f * PI);
        line(xx - 48, yy + 9, xx, yy, 7, colors[n]);
        star(xx, yy, 20, white);
        burst(x, y, red);
        if (t > 0.5) text(label(n), x, 124 - 60 * p, gold, 32);
      }
    }
  }
  function travel() {
    const rover = scene === 'rover',
      jump = scene === 'islands';
    if (rover) {
      cosmos();
      floor(248);
    } else landscape();
    const height = (i) => (jump && i ? 246 - expected[i - 1][1] * 32 : 238);
    for (let i = 0; i <= goal; i++) {
      const x = 68 + i * 166,
        y = height(i);
      if (jump) {
        poly('#38273e', x - 64, y, x + 64, y, x + 9, y + 74);
        rect(x - 63, y, 126, 10, mint);
      } else {
        rect(x + 26, 120, 7, 119, steel);
        disc(x + 29, 117, 11, i <= count ? mint : gold);
        if (i <= count) for (let k = 1; k < 4; k++) ring(x + 29, 117, 10 * k, mint, 1);
      }
      if (i) text(label(i - 1), x, 278, i <= count ? mint : white);
    }
    const x = 68 + count * 166,
      y = height(n) * (1 - p) + height(Math.min(goal, n + 1)) * p;
    if (rover) {
      for (let j of [-36, 36]) {
        disc(x + j, y, 18, ink);
        disc(x + j, y, 8, steel);
      }
    }
    robot(x, y - 44 - beat * (jump ? 84 : 8), rover ? gold : ice, 0.85);
    burst(x, y, mint);
  }
  function storage() {
    lab();
    for (let i = 0; i < goal; i++) {
      const x = 320 + (i - (goal - 1) / 2) * 178;
      const q = clamp(count - i);
      rect(x - 74, 64, 148, 160, '#11182cc0');
      rect(x - 67, 71, 134, 146, '#3f385488');
      text(i + 1, x, 103, steel);
      if (!q) continue;
      local(x, 153 - 78 * sin(q * PI), q, () => {
        if (scene === 'bag') {
          if (!i) {
            line(-23, 23, 29, -29, 12, ice);
            line(-26, 5, -4, 27, 6, gold);
          }
          if (i === 1) {
            poly(steel, -31, -29, 31, -29, 27, 16, 0, 39, -27, 16);
            gem(0, 0, 17, gold);
          }
          if (i === 2) {
            disc(0, 9, 26, red);
            rect(-10, -29, 20, 20, white);
            rect(-13, -34, 26, 9, gold);
          }
        } else if (scene === 'pets') {
          sprite(12 + i, 0, 59, 119);
        } else if (scene === 'fleet') robot(0, 2, colors[i], 0.67);
        else if (scene === 'flasks') {
          rect(-13, -41, 26, 43, steel);
          disc(0, 6, 32, white);
          disc(0, 8, 27, i ? violet : ice);
          disc(-10, -1, 6, white);
        } else gem(0, 0, 22 + i * 10, colors[i]);
      });
      text(label(i), x, 260, colors[i], 21);
      if (n === i) burst(x, 150);
    }
  }
  function orbit() {
    cosmos();
    if (scene === 'rocket') {
      floor(260);
      rect(225, 74, 16, 186, steel);
      for (let i = 0; i < 4; i++) rect(230, 81 + i * 45, 70, 7, steel);
      const y = 235 - 62 * Math.max(0, count - 1);
      local(325, y, 1 - count * 0.113, () => {
        if (count > 0.4)
          for (let i = -1; i <= 1; i++)
            poly(i ? red : gold, i * 16 - 13, 0, i * 16 + 13, 0, i * 16, 38 + 13 * sin(30 * p + i));
        sprite(11, 0, 9, 180);
      });
      for (let i = 0; i < 3; i++) {
        disc(448, 112 + i * 46, 11, count >= i + 1 ? mint : steel);
        text(label(i), 532, 120 + i * 46, white, 20);
      }
    } else if (scene === 'station') {
      disc(340, 148, 58, steel);
      disc(340, 148, 40, ink);
      ring(340, 148, 29, mint, 6);
      for (let i = 0; i < 3; i++) {
        const f = clamp(count - i),
          a = (i * PI * 2) / 3;
        local(340, 148, 1, () => {
          ctx.rotate(a);
          const x = 52 + (1 - f) * 200;
          rect(x, -11, 110, 22, steel);
          rect(x + 27, -41, 85, 82, '#425faf');
          for (let j = 0; j < 5; j++) rect(x + 28 + j * 20, -41, 3, 82, ice);
          rect(x + 28, 0, 83, 3, ice);
          if (i === n) burst(x, 0);
        });
      }
    } else {
      const nodes = [
        [200, 210],
        [352, 74],
        [525, 168],
      ];
      nodes.forEach(([x, y], i) => {
        const f = clamp(count - i);
        if (i) {
          const [a, b] = nodes[i - 1];
          line(a, b, a + (x - a) * f, b + (y - b) * f, 4, mint);
        }
        ring(x, y, 35, steel);
        star(x, y, 9 + 25 * f, gold);
        text(label(i), x, y + 65);
        if (i === n) burst(x, y);
      });
    }
  }
  function magic() {
    landscape();
    mage(92, 248, violet);
    if (scene === 'tree') {
      function branch(x, y, angle, depth) {
        const f = clamp(count - depth);
        if (!f) return;
        const length = (67 - depth * 8) * f,
          xx = x + sin(angle) * length,
          yy = y - cos(angle) * length;
        line(x, y, xx, yy, 16 - depth * 3, '#4d2840');
        line(x - 2, y, xx - 2, yy, 9 - depth * 2, '#c68168');
        if (depth >= 2) {
          for (let k = 0; k < 18; k++) {
            const dx = cos(k * 2.4) * Math.sqrt(k) * 5;
            const dy = sin(k * 2.4) * Math.sqrt(k) * 4;
            disc(xx + dx, yy + dy, (5 + k % 5) * f, dy > 4 ? '#b54677' : dy > -4 ? '#ec80a2' : '#ffc7ca');
          }
          star(xx, yy, 7 * f, white);
        }
        if (depth < 4) for (const d of [-1, 1]) branch(xx, yy, angle + d * 0.56, depth + 1);
      }
      branch(347, 248, 0, 0);
      burst(350, 110, mint);
    } else if (scene === 'brew') {
      disc(363, 181, 74, ink);
      rect(274, 136, 178, 22, steel);
      rect(281, 139, 164, 9, count > 1 ? mint : violet);
      for (let i = 0; i < 9; i++) ring(313 + i * 13, 136 - ((i * 37 + p * 89) % 89), 5 + (i % 4), mint);
      if (ok) {
        gem(359, 20 + p * 132, 18, colors[n]);
        burst(357, 146);
      }
    } else {
      const forge = scene === 'forge';
      if (forge) {
        rect(285, 177, 200, 30, steel);
        rect(335, 200, 100, 45, ink);
        line(460, 48, 415, 63 + beat * 90, 19, gold);
        rect(365, 45 + beat * 90, 74, 38, ink);
      }
      for (let i = 0; i < goal; i++) {
        const f = clamp(count - i),
          x = 280 + i * 115;
        ring(x, 129, 48, steel);
        if (f) {
          gem(x, 129, 28 * f, colors[i]);
          text(label(i), x, 234, white, 20);
        }
        if (i === n && ok) {
          star(148 + (x - 148) * p, 129 - 70 * beat, 17, gold);
          burst(x, 129);
        }
      }
    }
  }
  function dashboard() {
    lab();
    if (scene === 'terminal') {
      rect(56, 32, 528, 217, ink);
      rect(70, 46, 500, 186, '#183739');
      for (let i = 0; i < 3; i++) {
        text(
          '0' + (i + 1) + '   ' + (i < count ? label(i) : '••••'),
          310,
          98 + i * 51,
          i < count ? mint : steel,
          31,
        );
      }
      rect(72, 49 + (178 * count) / 3, 496, 3, mint);
    } else if (scene === 'dome') {
      robot(320, 180, gold);
      const energy = (n ? expected[n - 1][0] : 0) * (1 - p) + (ok ? expected[n][0] * p : 0);
      for (let j = 0; j < 3; j++) {
        ctx.beginPath();
        ctx.arc(320, 239, 180 + j * 9, PI, PI + (PI * energy) / 100);
        ctx.strokeStyle = mint;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      text(Math.round(energy) + '%', 320, 88);
    } else {
      if (scene === 'stats') mage(107, 225, red);
      else robot(100, 166, gold);
      for (let i = 0; i < 3; i++) {
        const f = clamp(count - i),
          y = 68 + i * 59;
        rect(205, y, 372, 42, ink);
        rect(208, y + 3, (scene === 'stats' ? expected[i][1] * 84 : expected[i][0] * 58) * f, 36, colors[i]);
        text(f ? label(i) : '—', 391, y + 29, f ? white : steel);
      }
    }
  }
  function wall() {
    landscape();
    for (let i = 0; i < 8; i++) {
      const x = 122 + (i % 4) * 98,
        y = 179 - Math.floor(i / 4) * 75;
      rect(x, y, 96, 73, '#14182a44');
      const f = clamp(count - i);
      if (f) {
        const top = y - (1 - f) * 210;
        rect(x, top, 96, 73, '#544d6b');
        for (let row = 0; row < 3; row++) {
          const split = row % 2 ? 31 : 62;
          for (const [offset, width] of [[0, split], [split, 96 - split]]) {
            rect(x + offset, top + row * 24, width - 2, 22, '#91899b');
            rect(x + offset, top + row * 24, width - 2, 4, '#d4c6c1');
            rect(x + offset, top + row * 24 + 18, width - 2, 4, '#726378');
          }
        }
        text(label(i), x + 48, top + 45, white);
        if (n === i) burst(x + 48, top + 57);
      }
    }
  }
  function race() {
    stage(7);
    for (let i = 0; i < 3; i++) {
      const y = 75 + i * 78,
        f = clamp(count - i);
      rect(0, y, 640, 55, '#09122690');
      for (let j = 0; j < 10; j++) rect(j * 70, y + 30, 29, 3, steel);
      const x = 80 + 445 * f;
      line(x - 60, y + 22, x + 53, y + 22, 9, colors[i]);
      robot(x, y - 1, colors[i], 0.51);
      text(label(i), x + 71, y + 11);
      if (i === n) burst(x, y);
    }
  }
  const render = {
    boss: battle,
    defense: battle,
    raid: battle,
    guild: battle,
    rover: travel,
    bot: travel,
    islands: travel,
    bag: storage,
    pets: storage,
    flasks: storage,
    gems: storage,
    fleet: storage,
    rocket: orbit,
    station: orbit,
    stars: orbit,
    spell: magic,
    forge: magic,
    brew: magic,
    tree: magic,
    stats: dashboard,
    terminal: dashboard,
    dome: dashboard,
    reactor: dashboard,
    wall,
    race,
  };
  render[scene]();
  if (action === 'error') {
    rect(0, 0, 640, 320, '#5a0e1933');
    sparks(320, 146, t, red);
    rect(0, 275, 640, 45, ink);
    text('Получено: ' + payload[0], 320, 305, red);
  } else {
    rect(0, 288, 640, 32, ink);
    for (let i = 0; i < goal; i++)
      rect(24 + (i * 592) / goal, 300, 584 / goal - 4, 7, i < count ? mint : '#46516a');
  }
}
