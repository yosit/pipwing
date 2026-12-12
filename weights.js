// Pipwing: hand-specified 7 → 6 → 6 → 4 → 1 network. No training.
// Each row is one neuron's incoming weights, followed by its bias.
const pilotModel = {
  inputs: ['bird Y', 'bird VY', 'gap Y', 'gap VY', 'gap base', 'fireball X', 'fireball Y'],
  layers: [
    // Project the bird 2.5 ticks ahead. For a sinusoidal gap ~200 ticks
    // per cycle, cos(12ω) ≈ .93 and sin(12ω)/ω ≈ 11.7. The other units
    // encode the shot's height, competing vertical margins and passage.
    [
      [1, 2.5,    0,    0,    0, 0,  0,   0],
      [0,   0, 0.93, 11.7, 0.07, 0,  0,   0],
      [0,   0,    0,    0,    0, 0,  1,   0],
      [0,   0,    0,    0,   -1, 0,  1, -14],
      [0,   0,    0,    0,    1, 0, -1,  15],
      [0,   0,    0,    0,    0, 1,  0, -88]
    ],
    // The bird and fireball need 10 pixels of separation. Allow 10 more
    // for normal flight oscillation and 3 for rounding and movement.
    [
      [1,  0,  0,  0,  0,  0,  0],
      [0,  1,  0,  0,  0,  0,  0],
      [0,  1, -1,  0,  0,  0, 23],
      [0, -1,  1,  0,  0,  0, 23],
      [0,  0,  0,  0, -1, -1,  1],
      [0,  0,  0, -1,  0, -1,  1]
    ],
    // Opposing gap errors and two conditional clearance corrections.
    // 160 exceeds the playable height, suppressing inactive corrections.
    [
      [ 1, -1, 0, 0,   0,   0,    0],
      [-1,  1, 0, 0,   0,   0,    0],
      [ 0,  0, 1, 0, 160,   0, -160],
      [ 0,  0, 0, 1,   0, 160, -160]
    ],
    // A flap rises ~19 pixels. Half that plus ~5 pixels of projected
    // descent gives a 14-pixel threshold for the linear output.
    [
      [1, -1, 1, -1, -14]
    ]
  ]
};

for (const layer of pilotModel.layers) {
  layer.forEach(Object.freeze);
  Object.freeze(layer);
}
Object.freeze(pilotModel.layers);
Object.freeze(pilotModel.inputs);
Object.freeze(pilotModel);
if (typeof module !== 'undefined') module.exports = pilotModel;
