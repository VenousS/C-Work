function createArenaScene(canvas, game, spec) {
  const ctx = canvas.getContext('2d');
  const ink = '#14182a',
    snow = '#fff0c8',
    gold = '#ffc26b',
    red = '#cb4943',
    steel = '#85a9bc',
    blue = '#397794',
    mint = '#84e1ce';
  const { sin, cos, PI } = Math;
  const clamp = (t) => Math.max(0, Math.min(1, t));
  const ease = (t) => 0.5 - 0.5 * cos(PI * clamp(t));
  function rect(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }
  function disc(x, y, r, c) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, PI * 2);
    ctx.fill();
  }
  function poly(c, ...pts) {
    ctx.fillStyle = c;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    ctx.fill();
  }
  function line(x, y, a, b, w, c) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(a, b);
    ctx.stroke();
  }
  function sparks(x, y, t, color, count = 28) {
    if (t <= 0 || t >= 1) return;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        r = (46 + ((i * 29) % 82)) * Math.sqrt(t),
        dx = cos(a) * r,
        dy = sin(a) * r;
      line(
        x + dx * 0.8,
        y + dy * 0.8 + t * t * 55,
        x + dx,
        y + dy + t * t * 55,
        3 * (1 - t),
        i % 3 ? color : snow,
      );
    }
  }
  const stages = new Image(),
    cast = new Image(),
    props = new Image();
  let replay;
  function refresh() {
    if (replay) replay();
  }
  props.onload = stages.onload = cast.onload = refresh;
  props.src = new URL('assets/art/props.png', siteRoot);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let clock = 0,
    idleFrame,
    lastDraw = 0;
  function idle(now) {
    if (now - lastDraw > 13 && replay) refresh();
    idleFrame = requestAnimationFrame(idle);
  }
  if (canvas.isConnected && !reduced.matches) {
    new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(idleFrame);
      if (entry.isIntersecting) idleFrame = requestAnimationFrame(idle);
    }).observe(canvas);
  }
  stages.src = new URL('assets/art/stages.png', siteRoot);
  cast.src = new URL('assets/art/cast.png', siteRoot);
  function stage(index) {
    if (!stages.naturalWidth) {
      rect(0, 0, 640, 320, ink);
      return;
    }
    const w = stages.naturalWidth / 2,
      h = stages.naturalHeight / 4;
    ctx.drawImage(stages, (index % 2) * w + 4, Math.floor(index / 2) * h + 4, w - 8, h - 8, 0, 0, 640, 320);
    const shade = ctx.createLinearGradient(0, 0, 0, 320);
    shade.addColorStop(0, '#14142940');
    shade.addColorStop(0.6, '#14142912');
    shade.addColorStop(1, '#0d0e25aa');
    rect(0, 0, 640, 320, shade);
  }
  function sprite(index, x, y, size, dir = 1, hue = 0) {
    const atlas = index >= 16 ? props : cast;
    index %= 16;
    if (!atlas.naturalWidth) return;
    const w = atlas.naturalWidth / 4;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    if (hue) ctx.filter = 'hue-rotate(' + hue + 'deg)';
    ctx.drawImage(
      atlas,
      (index % 4) * w + 2,
      Math.floor(index / 4) * w + 2,
      w - 4,
      w - 4,
      -size / 2,
      -size,
      size,
      size,
    );
    ctx.restore();
  }
  function shadow(x, y, r) {
    ctx.fillStyle = '#100b2190';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.18, 0, 0, 2 * PI);
    ctx.fill();
  }
  function warrior(x, dir, attack, guard, hurt) {
    shadow(x, 249, 75);
    const pose = hurt > 0 ? 3 : guard > 0 ? 1 : 2;
    const mix = ease(Math.max(hurt, guard, attack) * 1.6);
    const paint = (id, opacity) => {
      if (!opacity) return;
      ctx.save();
      ctx.globalAlpha = opacity;
      sprite(id, x, 251, 178, dir, dir < 0 ? 135 : 0);
      ctx.restore();
    };
    paint(0, 1 - mix);
    paint(pose, mix);
  }
  function duel(s, a, t) {
    stage(0);
    const hit = a === 'strike',
      parry = a === 'block',
      miss = a === 'miss',
      active = hit || parry || miss;
    const dash = active ? ease((t - 0.12) * 3) * (1 - ease((t - 0.65) * 3)) : 0;
    const recoil = sin(PI * clamp((t - 0.47) * 2));
    const atk = dash * ease((t - 0.25) * 5);
    const fallen = s.points >= 2 && !active;
    warrior(
      131 + dash * (hit ? 126 : 54),
      1,
      hit ? atk : 0,
      parry ? dash : 0,
      miss ? recoil : 0,
      sin(t * 6) * 8,
      blue,
    );
    const defeat = fallen ? 1 : hit ? ease((t - 0.58) * 2.5) : 0;
    ctx.save();
    ctx.translate(509, 249);
    ctx.rotate(defeat * 1.52);
    ctx.translate(-509, -249);
    warrior(
      509 - dash * (hit ? 45 : 126) + (hit ? recoil * 55 : 0),
      -1,
      hit ? 0 : atk,
      0,
      hit ? recoil : 0,
      cos(t * 6) * 7,
      red,
    );
    ctx.restore();
    if (active && t > 0.3 && t < 0.67) {
      ctx.save();
      ctx.translate(hit ? 285 : 355, 180);
      ctx.scale(hit ? 1 : -1, 1);
      ctx.beginPath();
      ctx.arc(0, 0, 126, -1.55, -1.55 + ease((t - 0.3) * 4) * 2.1);
      ctx.strokeStyle = snow;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.restore();
    }
    if (active) {
      const shock = clamp((t - 0.43) * 3);
      ctx.save();
      ctx.globalAlpha = sin(shock * PI);
      ctx.beginPath();
      ctx.arc(hit ? 430 : 239, 171, shock * 76, 0, PI * 2);
      ctx.strokeStyle = parry ? gold : snow;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
      sparks(hit ? 430 : 239, 171, (t - 0.43) * 2, parry ? gold : red, 48);
    }
    for (let i = 0; i < 36; i++)
      rect((i * 97 + 30 * clock) % 640, (i * 47 + 20 * clock) % 251, 6, 3, '#ffb09c');
  }
  function dungeon(s, a, t, next) {
    stage(1);
    const progress = a === 'light' ? ease(t * 2) : 0;
    const lift = (s.points === 5 ? 1 : next.points === 5 ? ease((t - 0.45) * 2) : 0) * 116;
    ctx.save();
    ctx.beginPath();
    ctx.rect(505, 114, 135, 138);
    ctx.clip();
    sprite(31, 572, 250 - lift * 1.2, 137);
    ctx.restore();

    for (let i = 1; i <= 5; i++) {
      const x = 58 + i * 98,
        lit = i <= s.points || (i <= next.points && progress > 0.5);
      const y = 135 + sin(i + clock * 2.8) * 5;
      rect(x - 31, 248, 62, 7, lit ? mint : '#716181');
      sprite(15, x, y + 28, 54, 1, lit ? -90 : 0);
      if (lit) {
        for (let k = 0; k < 8; k++) {
          const phase = (k / 8 + clock * 0.6) % 1;
          rect(x + cos(k * 3 + t * PI * 2) * 22, y - 45 * phase, 3, 3, mint);
        }
      }
      if (a === 'light' && next.points === i && s.points < i) {
        line(x + 17, 181, x, y, 6 * sin(t * PI), mint);
        sparks(x, y, t, mint);
      }
    }
    const walking = a === 'move',
      stride = walking ? sin(ease(t) * PI * 4) : 0;
    ctx.save();
    ctx.translate(58 + 98 * Math.min(5, s.x + (walking ? ease(t) : 0)), 247 - stride * stride * 6);
    shadow(0, 0, 40);
    ctx.rotate(stride * 0.08);
    sprite(5, 0, 0, 111);
    if (progress) sparks(33, -70, t, gold);
    ctx.restore();
  }
  function mech(x, y, d, color, kick) {
    shadow(x, y, 64);
    sprite(8, x - 15 * kick, y, 152, d, color === blue ? 0 : 145);
  }
  function hangar(s, a, t, next, power) {
    stage(4);
    const fire = a === 'fire',
      kick = fire ? sin(PI * clamp((t - 0.26) * 3)) : 0;
    const second = s.shots % 2;
    mech(82, 226, 1, blue, second ? 0 : kick);
    mech(189, 268, 1, '#be623e', second ? kick : 0);
    const damage = fire && t > 0.48 ? next.points : s.points;
    const y = 155 + sin(clock * 2.8) * 5 + kick * 9;
    if (damage < 3) {
      ctx.save();
      ctx.translate(503 + kick * 16, y);
      ctx.rotate(kick * 0.19);
      sprite(9, 0, 78, 172);
      ctx.restore();
    }
    for (let i = 0; i < 3; i++) rect(451 + i * 36, 75, 31, 8, i < damage ? ink : red);
    if (fire) {
      const x = second ? 265 : 155,
        sy = second ? 192 : 150;
      if (t < 0.25)
        for (let k = 0; k < 12; k++) {
          const r = (0.25 - t) * 170;
          disc(x + cos(k + t * 8) * r, sy + sin(k + t * 8) * r, 2 + t * 9, gold);
        }
      if (t > 0.48 && damage >= 3) {
        const f = (t - 0.48) * 1.92;
        for (let k = 0; k < 15; k++) {
          ctx.save();
          ctx.translate(503 + cos(k * 7) * f * 118, Math.min(243, y + sin(k * 3) * f * 95 + f * f * 186));
          ctx.rotate(f * k);
          rect(-9, -5, 18, 10, k % 2 ? steel : ink);
          ctx.restore();
        }
      }
      if (t > 0.24 && t < 0.6) {
        const f = ease((t - 0.24) * 4);
        line(x, sy, x + (500 - x) * f, sy + (y - sy) * f, power * 10, gold);
        line(x, sy, x + (500 - x) * f, sy + (y - sy) * f, 5, snow);
      }
      sparks(x, sy, (t - 0.24) * 4, gold);
      sparks(503, y, (t - 0.46) * 1.9, red, 60);
      if (t > 0.46 && t < 0.89)
        for (let i = 0; i < 10; i++)
          disc(
            503 + cos(i * 4) * i * 5,
            y + sin(i * 4) * i * 5,
            Math.abs(sin((t - 0.46) * 7)) * i * 4,
            i % 2 ? gold : red,
          );
    }
  }
  return function draw(state, action, t, next = state, power = 0) {
    lastDraw = performance.now();
    clock = reduced.matches ? 0 : lastDraw / 1000;
    replay = () => draw(state, action, t, next, power);
    ctx.save();
    const impact = action === 'fire' || action === 'strike' || action === 'block';
    if (impact && t > 0.45 && t < 0.65 && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      ctx.translate(sin(t * 130) * 4, cos(t * 117) * 3);
    if (spec.scene) {
      drawArenaWorld(
        { ctx, rect, disc, line, poly, sparks, ease, clamp, stage, sprite, shadow, clock },
        spec,
        state.points,
        action,
        t,
        power,
      );
    } else ({ conditions: duel, loops: dungeon, classes: hangar })[game](state, action, t, next, power);
    ctx.restore();
  };
}
