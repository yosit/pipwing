// World coordinates are canvas pixels. One step is 1/60 s; down is positive.
const width = 336, height = 156, floorY = 143;
const birdX = 76, radiusX = 8, radiusY = 6;
const gateWidth = 30, halfGap = 29, spacing = 130, scrollSpeed = 1.1;
const gravity = 0.12, impulse = -2.18;
const shotRadius = 4, gateAmplitude = 12;

class Gate {
  constructor(x, base, phase, period) {
    this.x = x;
    this.base = base;
    this.phase = phase;
    this.rate = 2 * Math.PI / period;
  }

  get center() {
    return Math.round(this.base + gateAmplitude * Math.sin(this.phase));
  }

  get velocity() {
    return gateAmplitude * this.rate * Math.cos(this.phase);
  }
}

const model = typeof module === 'undefined' ? pilotModel : require('./weights.js');
// Allocate once. Every inference overwrites every activation, with no memory
// of earlier actions. Hidden layers use ReLU; the final score is linear.
const activations = model.layers.map(layer => new Float64Array(layer.length));
function predict(inputs) {
  if (inputs.length !== model.inputs.length) {
    throw new RangeError(`Expected ${model.inputs.length} pilot inputs`);
  }
  for (const value of inputs) {
    if (!Number.isFinite(value)) throw new TypeError('Pilot inputs must be finite numbers');
  }
  let values = inputs;
  for (let i = 0; i < model.layers.length; i++) {
    const layer = model.layers[i];
    const output = activations[i];
    for (let j = 0; j < layer.length; j++) {
      const row = layer[j];
      let sum = row[values.length];
      for (let k = 0; k < values.length; k++) sum += row[k] * values[k];
      output[j] = i === model.layers.length - 1 ? sum : Math.max(0, sum);
    }
    values = output;
  }
  return values[0];
}

class Flight {
  constructor(random = Math.random) {
    this.random = random;
    this.y = 72;
    this.velocity = 0;
    this.score = 0;
    this.tick = 0;
    this.over = false;
    this.lastFlap = -100;
    this.gates = [new Gate(142, 61, 0, 176), new Gate(142 + spacing, 85, Math.PI, 218)];
    this.shot = null;
  }

  get target() {
    return this.gates.find(gate => !gate.passed);
  }

  moveShot() {
    const shot = this.shot;
    if (!shot) return;
    if (shot.warning > 0) {
      shot.warning--;
      return;
    }
    shot.x += shot.vx;
    if (Math.abs(shot.x - birdX) <= radiusX + shotRadius &&
        Math.abs(shot.y - this.y) <= radiusY + shotRadius) this.over = true;
    if (shot.x - shotRadius > width || shot.x + shotRadius < 0) this.shot = null;
  }

  step(flap) {
    if (this.over) return;
    this.tick++;
    if (flap) {
      this.velocity = impulse;
      this.lastFlap = this.tick;
    }
    this.velocity += gravity;
    this.y += this.velocity;
    this.over = this.y - radiusY <= 0 || this.y + radiusY >= floorY;

    this.moveShot();

    for (const gate of this.gates) {
      gate.x -= scrollSpeed;
      gate.phase += gate.rate;
      if (gate.passed) continue;
      if (gate.x + gateWidth < birdX - radiusX) {
        gate.passed = true;
        if (this.over) continue;
        this.score++;
        // One attack or a break between gates. Front shots start in view
        // immediately and cross the bird 48 ticks later, without a warning.
        const attack = this.random();
        const y = Math.round(this.y);
        if (attack < 0.42) {
          this.shot = { x: -shotRadius, y, vx: 4, warning: 26 + Math.floor(this.random() * 6) };
        } else if (attack < 0.88) {
          this.shot = { x: width - 8, y, vx: -5.25, warning: 0 };
        }
      } else if (gate.x <= birdX + radiusX && Math.abs(this.y - gate.center) + radiusY >= halfGap) {
        this.over = true;
      }
    }
    if (this.gates[0].x + gateWidth < 0) this.gates.shift();
    const last = this.gates.at(-1);
    if (last.x + spacing <= width) {
      this.gates.push(new Gate(last.x + spacing, 55 + Math.floor(this.random() * 34),
        this.random() * 2 * Math.PI, 164 + this.random() * 80));
    }
  }

  get pilotInputs() {
    const gate = this.target;
    const shot = this.shot;
    // X increases along either attack's path. Missing shots are past the bird.
    const shotX = shot?.vx < 0 ? 2 * birdX - shot.x : shot?.x ?? width;
    return [this.y, this.velocity, gate.center, gate.velocity, gate.base, shotX, shot?.y ?? 0];
  }

  fly() {
    this.step(predict(this.pilotInputs) >= 0);
  }
}

if (typeof module !== 'undefined') module.exports = { Flight, predict };
