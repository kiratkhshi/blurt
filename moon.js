// Seeded ink dots keep the night sky identical on screen and on the PNG.
function drawSky(ctx, x, y, width) {
  let seed = 73;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / 320, width / 320);
  ctx.fillStyle = ctx.strokeStyle = '#7ce4b1';

  function dot(x, y, r, opacity) {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function star(x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r * .71, r);
    ctx.globalAlpha = .96;
    ctx.fill(new Path2D('M0 -1 Q.06 -.06 1 0 Q.06 .06 0 1 Q-.06 .06 -1 0 Q-.06 -.06 0 -1'));
    ctx.restore();
  }
  for (let i = 0; i < 120; i++) {
    const a = random() * 2 * Math.PI, d = Math.sqrt(random());
    const u = Math.cos(a) * d * 154, v = Math.sin(a) * d * 71;
    if (Math.hypot(u - 16, v + 6) > 53) dot(160 + u, 75 + v, .34 + random() * .72, .18 + random() * .72);
  }
  for (const args of [[45,73,5],[95,45,9],[120,22,3],[179,51,6],[213,28,10],[246,67,4],[280,43,4],[264,97,7],[82,118,4],[151,134,3],[65,35,3]]) star(...args);

  // A crescent with a stippled terminator and small crater shadows.
  ctx.save();
  ctx.translate(176, 69);
  ctx.rotate(-.63);
  ctx.beginPath();
  ctx.arc(0, 0, 47, 0, Math.PI * 2);
  ctx.clip();
  ctx.beginPath();
  ctx.rect(-50, -50, 100, 100);
  ctx.arc(28, 0, 47, 0, Math.PI * 2);
  ctx.clip('evenodd');
  ctx.globalAlpha = 1;
  ctx.fillRect(-50, -50, 100, 100);
  ctx.fillStyle = '#0e1012';
  const craters = [[-31,-18,6],[-26,-27,2.8],[-40,2,3],[-27,17,7],[-13,34,3],[-19,25,2]];
  for (let i = 0; i < 4600; i++) {
    const u = random()*64 - 48, v = random()*96 - 48;
    const depth = Math.hypot(u - 28, v) - 47;
    let shade = .11 + .8 * Math.exp(-depth / 7);
    for (const [a,b,r] of craters) {
      if (Math.hypot(u-a, v-b) < r) shade += .3 * (1 + (u-a)/r);
    }
    if (depth > 0 && random() < shade) dot(u, v, .18 + random()*.65, .5 + random()*.5);
  }
  ctx.restore();

  // Fine engraved clouds beneath the moon.
  function cloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const shape = new Path2D('M0 0 Q22 -1 29 -6 Q35 -10 43 -9 Q50 -21 63 -18 C71 -36 95 -35 99 -18 Q112 -20 116 -11 Q122 -12 126 -9 Q131 -11 139 -6 Q145 -3 175 -2 Q128 1 91 0 Z');
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0e1012';
    ctx.fill(shape);
    ctx.globalAlpha = .72;
    ctx.lineWidth = .8;
    ctx.stroke(shape);
    ctx.save();
    ctx.clip(shape);
    for (let i=0; i<130; i++) {
      const u = random()*149, v = -random()*32;
      ctx.globalAlpha = .15 + random()*.43;
      ctx.lineWidth = random()*.7 + .25;
      ctx.beginPath();
      ctx.moveTo(u,v);
      ctx.lineTo(u + random()*40, v);
      ctx.stroke();
    }
    ctx.restore();
    ctx.lineWidth = .65;
    for (const [a,b,c] of [[-9,52,3],[61,97,3],[112,149,3],[32,84,6],[93,116,6],[71,99,9]]) {
      ctx.globalAlpha = .58;
      ctx.beginPath();
      ctx.moveTo(a,c);
      ctx.lineTo(b,c);
      ctx.stroke();
    }
    ctx.restore();
  }
  cloud(27, 102, .88);
  cloud(174, 117, .74);
  ctx.restore();
}

const sky = document.getElementById('sky');
drawSky(sky.getContext('2d'), 0, 0, sky.width);

