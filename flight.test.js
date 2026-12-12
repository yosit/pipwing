const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Flight, predict } = require('./flight.js');
const { inputs, layers } = require('./weights.js');

test('deep network has three hidden layers and 123 fixed parameters', () => {
  assert.deepEqual([inputs.length, ...layers.map(layer => layer.length)], [7, 6, 6, 4, 1]);
  let size = inputs.length;
  for (const layer of layers) {
    for (const row of layer) {
      assert.equal(row.length, size + 1);
      assert.ok(Object.isFrozen(row) && row.every(Number.isFinite));
    }
    size = layer.length;
  }
  assert.equal(layers.flat(2).length, 123);
});

test('inference rejects incomplete, extra and non-numeric observations', () => {
  const observation = new Flight().pilotInputs;
  assert.throws(() => predict(observation.slice(1)), RangeError);
  assert.throws(() => predict([...observation, 0]), RangeError);
  for (const invalid of [NaN, Infinity, '72']) {
    observation[0] = invalid;
    assert.throws(() => predict(observation), TypeError);
  }
});

test('front and rear shots at equal distances have identical observations', () => {
  const game = new Flight();
  assert.deepEqual(game.pilotInputs, [72, 0, 61, game.target.velocity, 61, 336, 0]);
  game.shot = { x: 128, y: 64, vx: -5.25, warning: 0 };
  const front = game.pilotInputs;
  game.shot = { x: 24, y: 64, vx: 4, warning: 0 };
  assert.deepEqual(front, game.pilotInputs);
  assert.deepEqual(front.slice(-2), [24, 64]);
});

test('bird speed, moving gaps and incoming fireballs affect the network output', () => {
  const stationary = predict([79, 2, 70, 0, 70, 336, 0]);
  assert.ok(Math.abs(stationary) < 1e-10);
  assert.ok(predict([79, -2, 70, 0, 70, 336, 0]) < 0);
  assert.ok(predict([79, 2, 70, 0.3, 70, 336, 0]) < 0);
  assert.ok(predict([79, 2, 70, -0.3, 70, 336, 0]) > 0);
  assert.ok(predict([79, 2, 70, 0, 70, -4, 76]) < 0);
  assert.ok(predict([79, 2, 70, 0, 70, -4, 86]) > 0);
  assert.equal(predict([79, 2, 70, 0, 70, 92, 86]), stationary);
});

test('the network output alone determines each flap, including during warnings', () => {
  const game = new Flight(() => 0);
  let flaps = 0;
  for (let i = 0; i < 360; i++) {
    const score = predict(game.pilotInputs);
    game.fly();
    assert.equal(game.lastFlap === game.tick, score >= 0);
    if (score >= 0) flaps++;
  }
  assert.ok(!game.over && flaps > 0 && flaps < game.tick);
});

test('manual flap, gravity, floor and ceiling', () => {
  const game = new Flight();
  game.step(true);
  assert.ok(game.y < 72);
  const falling = new Flight();
  for (let i = 0; i < 40; i++) falling.step(false);
  assert.ok(falling.over && falling.y >= 137);
  const up = new Flight();
  for (let i = 0; i < 40; i++) up.step(true);
  assert.ok(up.over && up.y <= 6);
});

test('a pillar hit ends the run; clearing a gate scores exactly once', () => {
  for (const y of [38, 61, 84]) {
    const game = new Flight();
    game.gates[0].x = 70 - 30;
    game.y = y;
    game.velocity = -0.12;
    game.step(false);
    assert.equal(game.over, y !== 61);
    game.step(false);
    game.step(false);
    assert.equal(game.score, y === 61 ? 1 : 0);
  }
});

test('gaps move independently in both directions, and collisions follow their current position', () => {
  const game = new Flight();
  const [first, second] = game.gates;
  assert.ok(first.velocity > 0 && second.velocity < 0);
  for (let i = 0; i < 44; i++) game.fly();
  assert.equal(first.center, 73);
  assert.ok(second.center < second.base);
  first.x = 84;
  game.y = 49; // Fits a gap centered at 61, but not at 73.
  game.velocity = 0;
  game.step(false);
  assert.ok(game.over);
});

test('a random warning locks the bird’s height, then the fireball crosses left to right and expires', () => {
  const quiet = new Flight(() => 0.99);
  const game = new Flight(() => 0);
  for (let i = 0; i < 95; i++) {
    quiet.fly();
    game.fly();
  }
  assert.equal(quiet.score, 1);
  assert.equal(quiet.shot, null);
  const shot = game.shot;
  const lane = Math.round(game.y);
  assert.ok(shot.warning > 0 && shot.x < 0);
  assert.equal(shot.y, lane);
  const delay = shot.warning;
  for (let i = 0; i < delay; i++) {
    game.fly();
    assert.ok(shot.x < 0);
  }
  assert.equal(shot.warning, 0);
  assert.notEqual(Math.round(game.y), lane);
  while (game.shot && !game.over && game.tick < 213) {
    const x = shot.x;
    game.fly();
    assert.ok(shot.x > x);
    assert.equal(shot.y, lane);
  }
  assert.ok(!game.over && shot.x > 336);
  assert.equal(game.shot, null);
});

test('front shots appear immediately, travel left without a warning and exit on the left', () => {
  const game = new Flight(() => 0.6);
  for (let tick = 0; tick < 95; tick++) {
    assert.equal(game.shot, null);
    game.fly();
  }
  const shot = game.shot;
  assert.ok(shot.x > 320 && shot.x < 336);
  assert.equal(shot.y, Math.round(game.y));
  while (game.shot && !game.over && game.tick < 200) {
    assert.equal(shot.warning, 0);
    const x = shot.x;
    game.fly();
    assert.ok(shot.x < x);
  }
  assert.ok(!game.over && shot.x < 0);
  assert.equal(game.shot, null);
});

test('fireballs from either direction end a run on contact but not on a near miss', () => {
  for (const vx of [4, -5.25]) {
    for (const distance of [0, 10, 11]) {
      const game = new Flight();
      game.shot = { x: 76 - vx, y: game.y + distance, vx, warning: 0 };
      game.velocity = -0.12;
      game.step(false);
      assert.equal(game.over, distance <= 10);
    }
  }
});

test('untrained pilot clears 1,000 gates on each of 10 seeded courses and alternating extremes', () => {
  let dodges = 0;
  for (let seed = 0; seed <= 10; seed++) {
    let state = seed;
    const game = new Flight(() => {
      if (!seed) return (game.score % 2) * 0.999;
      state = (1664525 * state + 1013904223) >>> 0;
      return state / 2 ** 32;
    });
    let above = 0, below = 0, front = 0, rear = 0;
    while (!game.over && game.score < 1000 && game.tick < 120000) {
      const shot = game.shot;
      const x = shot?.x;
      game.fly();
      if (!shot || (x < 76) === (shot.x < 76)) continue;
      if (shot.vx < 0) front++;
      else rear++;
      if (game.y < shot.y) above++;
      else below++;
    }
    assert.equal(game.score, 1000, `course ${seed}`);
    assert.ok(!game.over);
    dodges += front + rear;
    assert.ok(above + below > 450, `too few shots on course ${seed}`);
    if (seed) {
      assert.ok(above && below, `expected both dodge directions on course ${seed}`);
      assert.ok(front > 300 && rear > 300, `expected attacks from both sides on course ${seed}`);
    }
  }
  assert.equal(dodges, 9291, 'fireball count in the demo');
});
