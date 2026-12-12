// Draw on an integer grid, then let CSS enlarge the finished frame.
const draw = (() => {
  const world = document.querySelector('#world').getContext('2d');
  const ink = '#252038';
  let ctx = world;
  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function sprite(x, y, rows, palette) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const color = palette[row[i]];
        if (color) box(x + i, y + j, 1, 1, color);
      }
    });
  }
  function image(w, h, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const prev = ctx;
    ctx = canvas.getContext('2d');
    paint();
    ctx = prev;
    return canvas;
  }
  // Scenery has its own deterministic noise, independent of the course.
  let seed = 71;
  function rand(n) {
    seed = (seed * 16807) % 2147483647;
    return seed % n;
  }
  function disc(x, y, r, color) {
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.round(Math.sqrt(r * r - dy * dy));
      box(x - dx, y + dy, 2 * dx + 1, 1, color);
    }
  }

  const plumage = { '#': ink, y: '#ffda29', w: '#fffce7', o: '#fa9623', r: '#ff6946', p: '#ff945b', c: '#ffefa1' };
  function bird(frame) {
    sprite(0, 0, [
      '......###..##',
      '......#yy##y#',
      '.......#yyyy####',
      '......#cccyyyyyy#',
      '.....#ccyyyyyyyyy#',
      '....#cyyyyyyyy##y#',
      '....#yyyyyyyyy#w#y#',
      '##..#yyyyyyyyy###y####',
      '#y##yyyyyyyyyy###y#ooo#',
      '#oyyyyyyyyypppyyy#oooo#',
      '.#oyyyyyyyypprwww#####',
      '..#ooyyyyywwwwwwww#',
      '.#yyyyyyoocwwwwwww#',
      '.#####ooooccwwwww#',
      '......##ooocccc##',
      '........#######',
      '.........#o#.#o#',
      '..........##..##'
    ], plumage);
    const wings = [
      ['#####','#ccyy##','#cyyyyy#','.#yyyyyy#','.#oyyyyy#','..#ooyy#','...####'],
      ['..#####','.#cccyy#','.#cyyyyy#','#cyyyyyy#','##ooyyy#','..#####'],
      ['...####','..#yyyy#','.#ycyyy#','.#ycyyy#','#ycyyo#','#cyyo#','####']
    ];
    sprite(1, [3, 7, 9][frame], wings[frame], plumage);
  }
  const birds = [0, 1, 2].map(i => image(23, 18, () => bird(i)));
  document.querySelector('#logo').getContext('2d').drawImage(birds[0], 0, 0);
  ctx = document.querySelector('#trophy').getContext('2d');
  sprite(0, 0, [
    '..#########','###yyyyyyy###','#y#ywwyyyo#y#','#y#ywyyyyo#y#',
    '#oy#yyyyo#yo#','.###oyyyo###.','....#oyo#','.....#y#','.....#o#',
    '...##yyy##','..#yyyyyyo#','..#ooooooo#','..#########'
  ], plumage);
  ctx = world;

  const sky = image(width, height, () => {
    for (let i = 0; i < 22; i++) box(0, i * 5, width, 5, `rgb(${89 + i * 7},${185 + i * 3},250)`);
    for (let i = 0; i < 55; i++) box(rand(width), rand(82), rand(21) + 2, 1, '#ffffff26');
    disc(246, 37, 24, '#fffad02b');
    disc(246, 37, 20, '#fffad045');
    disc(246, 37, 16, '#fff8cd');
    disc(246, 37, 14, '#fff498');
  });
  function cloud(x, y, scale) {
    const puffs = [[-24, 0, 5], [-16, -3, 8], [-10, -4, 8], [0, -7, 12], [9, -4, 8], [17, -2, 7], [24, 0, 4]];
    for (const [dy, color] of [[3, '#b3eafa'], [1, '#e0faff'], [0, '#fffef2']]) {
      for (const [cx, cy, r] of puffs) {
        disc(x + Math.round(cx * scale), y + Math.round(cy * scale) + dy, Math.round(r * scale), color);
      }
      box(x - Math.round(32 * scale), y + dy, Math.round(65 * scale), 2, color);
    }
    box(x - 16, y + 5, 22, 1, '#fffef2');
    box(x + 10, y + 5, 7, 1, '#fffef2');
  }
  const clouds = image(480, height, () => {
    cloud(37, 51, 1.1); cloud(104, 33, .54); cloud(172, 64, 1.4);
    cloud(220, 51, .55); cloud(305, 45, 1); cloud(370, 28, .6); cloud(423, 58, 1.4);
    for (let x = 0; x < 480; x += 8) disc(x, 87, 6 + rand(11), '#e2fbf6');
    box(0, 87, 480, 42, '#e2fbf6');
  });
  const mountains = image(480, height, () => {
    for (const [x, top, size] of [[24, 91, 24], [108, 72, 45], [204, 83, 34], [273, 66, 52], [349, 86, 30], [433, 74, 47]]) {
      for (let i = 0; i < size; i++) {
        const left = x - Math.floor(i * 1.2) - rand(3);
        const ridge = x + Math.floor(i * .32) + (i % 8 < 4 ? 1 : -1);
        const right = x + i + 2 + rand(2);
        box(left, top + i, ridge - left, 1, '#93dbe3');
        box(ridge, top + i, right - ridge, 1, '#71bdd8');
        if (i < size * .3) {
          box(left, top + i, ridge - left, 1, '#effff6');
          box(ridge, top + i, right - ridge, 1, '#c0ecf3');
        }
      }
      for (let i = -11; i <= 9; i += 3) {
        box(x + i, top + Math.ceil(size * .3), 3, rand(6), i < 5 ? '#effff6' : '#c0ecf3');
      }
    }
  });
  // Smooth, repeating ridges dotted with blocky treetops.
  function hills(base, amplitude, period, light, shade) {
    return image(480, height, () => {
      for (let x = 0; x < 480; x += 2) {
        const y = base + Math.round(amplitude * Math.sin(x * Math.PI * 2 / period) + 3 * Math.cos(x * Math.PI / 48));
        box(x, y - rand(4), 2, 55, light);
        box(x, y + 4 + rand(5), 2, 50, shade);
        if (rand(5) === 0) {
          const h = 3 + rand(7);
          box(x, y - h, 2, h, light);
          box(x - 1, y - h + 3, 4, h - 2, light);
        }
      }
    });
  }
  const ridges = hills(102, 8, 160, '#64ccbf', '#50b8b7');
  const forest = hills(119, 7, 120, '#43ae91', '#2d928c');
  const bushes = image(480, height, () => {
    for (let x = 0; x <= 480; x += 6) {
      const y = 138 + Math.round(4 * Math.sin(x * Math.PI / 40));
      const r = 5 + rand(7);
      disc(x, y, r, '#9ee669');
      disc(x, y + 2, r, '#60c664');
      disc(x, y + 6, r, '#36a063');
      for (let i = 0; i < 4; i++) box(x - rand(r), y + rand(r) - 4, 2, 2, '#8bdd63');
    }
  });
  const ground = image(480, 15, () => {
    box(0, 0, 480, 15, '#473448');
    box(0, 1, 480, 2, '#d6f745');
    box(0, 3, 480, 2, '#81d536');
    box(0, 5, 480, 2, '#388651');
    box(0, 8, 480, 7, '#bd7251');
    for (let x = 0; x < 480; x += 3) {
      box(x, 2, 2, rand(3), '#adf13c');
      box(x, 5, 2, rand(3), '#388651');
      box(x, 8 + rand(5), 2, 2, rand(2) ? '#914d45' : '#f29e59');
    }
  });

  // Ruins are built from the opening outwards. Their carved keystones mark the gap.
  function ruin(top) {
    return image(gateWidth, height, () => {
      if (top) {
        ctx.translate(0, height);
        ctx.scale(1, -1);
      }
      const edge = '#273445', shadow = '#535672', stone = '#9695a0', sun = '#ded4b0';
      box(3, 10, 24, height, edge);
      for (let y = 12; y < height; y += 10) {
        box(4, y, 22, 9, shadow);
        box(4, y, 18, 8, stone);
        box(4, y, 5, 8, '#bfb9ab');
        box(4, y, 1, 8, sun);
        box(20, y, 2, 8, '#76778e');
        box(4, y, 17, 1, '#cfc5ad');
        box(23, y, 2, 8, '#676680');
        const joint = y % 20 === 2 ? 10 : 18;
        box(joint, y, 1, 9, shadow);
        box(joint + 1, y, 1, 7, '#c5bdad');
        for (let i = 0; i < 4; i++) box(6 + rand(14), y + rand(7) + 1, 2, 1, '#77768b');
      }
      box(4, 12, 22, 3, shadow);
      box(1, 1, 28, 12, edge);
      box(0, 2, 30, 9, edge);
      box(1, 2, 28, 8, shadow);
      box(1, 3, 25, 6, stone);
      box(1, 3, 3, 6, sun);
      box(2, 10, 26, 1, '#bbb4a3');
      box(5, 5, 20, 2, shadow);
      box(6, 7, 18, 1, '#d1c6ae');
      for (let x = 1; x < 29; x += 2) {
        const length = 3 + rand(4) + (x <= 5 || x >= 23 ? rand(5) : 0);
        box(x, 0, 2, length, '#235044');
        box(x, 1, 2, length - 2, '#36954e');
        box(x, 1, 2, rand(length - 1), '#80cf37');
        box(x, 1, 2, 1 + rand(2), '#bef04c');
      }
      sprite(10, 1, [
        '....##','...#ss#','..#sdds#','.#sdggds#','#sdgwwgds#',
        '#sdgwtgds#','.#sdttds#','..#sdds#','...#ss#','....##'
      ], { '#': edge, s: sun, d: '#24606a', g: '#3eefd0', w: '#fffdeb', t: '#10b4ae' });
    });
  }
  const ceiling = ruin(true), pillar = ruin(false);
  const fire = { '#': '#571b43', r: '#ed3051', o: '#ff802d', y: '#ffdc39', w: '#fffbe2' };
  const warning = image(17, 13, () => sprite(0, 0, [
    '..#########', '.#rrrrrrrrr#', '#rrrrwwrrrrr#', '#rrrrwwrrrrrr#',
    '#rrrrwwrrrrrrr#', '#rrrrwwrrrrrrrr#', '#rrrrwwrrrrrrrrr#',
    '#rrrrrrrrrrrrrr#', '#rrrrwwrrrrrrr#', '#rrrrwwrrrrrr#',
    '#rrrrrrrrrrr#', '.#rrrrrrrrr#', '..#########'
  ], fire));
  const fireball = image(18, 9, () => sprite(0, 0, [
    '.........######', '.....#####rrrro#', '......#rroooyyww#',
    '...####royyywwww#', '....#rroyyywwwwwy#', '..#rrooooyyywwww#',
    '...####rroooyyww#', '.......##rrrroo#', '.........######'
  ], fire));
  function drawShot(shot, tick) {
    const { x, y } = shot;
    if (shot.warning) {
      const color = shot.warning % 10 < 5 ? fire.r : fire.o;
      for (let i = tick % 8; i < birdX + 20; i += 8) {
        box(i, y - 1, 5, 3, fire['#']);
        box(i, y, 4, 1, color);
      }
      world.drawImage(warning, 19 + tick % 6, y - 6);
    } else {
      world.save();
      world.translate(Math.round(x), y);
      world.scale(Math.sign(shot.vx), 1);
      for (let i = 0; i < 6; i++) {
        const age = (tick * 2 + i * 5) % 16;
        box(-9 - age, i % 3 * 3 - 4, 3, 2, age < 8 ? fire.y : fire.r);
      }
      world.drawImage(fireball, -13, -4);
      world.restore();
    }
  }
  function layer(canvas, offset, y = 0) {
    const x = -(Math.floor(offset) % canvas.width);
    world.drawImage(canvas, x, y);
    if (x + canvas.width < width) world.drawImage(canvas, x + canvas.width, y);
  }
  return function draw(game) {
    const t = game.tick;
    world.drawImage(sky, 0, 0);
    layer(clouds, t * .045);
    layer(mountains, t * .09);
    layer(ridges, t * .17);
    layer(forest, t * .26);
    layer(bushes, t * .44);
    for (const gate of game.gates) {
      const x = Math.round(gate.x);
      const center = gate.center;
      world.drawImage(ceiling, x, center - halfGap - height);
      world.drawImage(pillar, x, center + halfGap);
    }
    layer(ground, t * scrollSpeed, floorY);
    const y = Math.round(game.y);
    for (let i = 0; i < 4; i++) {
      const age = (t + 6 * i) % 24;
      const px = birdX - 11 - age, py = y + Math.round(3 * Math.sin(age * .4 + i));
      box(px, py, 2, 2, age > 16 ? '#ffffff85' : '#fffce5');
      if (age < 9) {
        box(px - 1, py, 4, 1, '#fffce5');
        box(px, py - 1, 1, 4, '#fffce5');
      }
    }
    if (game.shot) drawShot(game.shot, t);
    const frame = [0, 1, 2, 1][Math.floor((t - game.lastFlap) / 5) % 4];
    world.drawImage(birds[frame], birdX - 11, y - 9);
  };
})();
