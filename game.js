const $ = selector => document.querySelector(selector);
const screenArea = $('.screen');
const message = $('#message');
const pause = $('#pause');
const speeds = document.querySelectorAll('[data-speed]');
const pausePath = $('#pause path');
const pauseIcon = pausePath.getAttribute('d');
const playIcon = 'M3 1h2v1h2v1h2v1h2v1h2v2h2v2h-2v2h-2v1H9v1H7v1H5v1H3z';
function showModel({ inputs, layers }) {
  const sizes = [inputs.length, ...layers.map(layer => layer.length)];
  $('#architecture').textContent = `${sizes.join(' → ')} · ${layers.flat(2).length} fixed parameters`;
  $('#inputs').textContent = inputs.join(', ');
  const matrices = $('#matrices');
  layers.forEach((layer, i) => {
    const block = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = i === layers.length - 1 ? 'Output' : `Hidden layer ${i + 1}`;
    const matrix = document.createElement('pre');
    matrix.textContent = layer.map(row => {
      const weights = row.slice(0, -1).map(w => String(w).padStart(5)).join('');
      return `${weights} │ ${String(row.at(-1)).padStart(4)}`;
    }).join('\n');
    block.append(title, matrix);
    matrices.append(block);
  });
}
showModel(pilotModel);

let game, statusMode, pendingFlap;
let automatic = true;
let speed = 1;
let previous = 0, elapsed = 0;
const frameTime = 1000 / 60;

// Session records survive mode switches even when local storage is blocked.
const records = new Map();
function recordKey() {
  return automatic ? 'pipwing.ai' : 'pipwing.manual';
}
function remember(key, value) {
  const score = Number(value);
  if (Number.isSafeInteger(score) && score > records.get(key)) records.set(key, score);
}
function showScore() {
  const key = recordKey();
  if (!records.has(key)) {
    records.set(key, 0);
    try { remember(key, localStorage.getItem(key)); } catch { /* Storage is optional. */ }
  }
  if (game.score > records.get(key)) {
    records.set(key, game.score);
    try { localStorage.setItem(key, String(game.score)); } catch { /* The session record still applies. */ }
  }
  $('#score').textContent = game.score;
  $('#best').textContent = records.get(key);
}
window.addEventListener('storage', ({ key, newValue }) => {
  if (!records.has(key)) return;
  remember(key, newValue);
  if (key === recordKey()) showScore();
});
function setStatus(next) {
  statusMode = next;
  previous = 0;
  elapsed = 0;
  const paused = next === 'paused';
  pause.disabled = next === 'ready' || next === 'over';
  pausePath.setAttribute('d', paused ? playIcon : pauseIcon);
  $('#pause span').textContent = paused ? 'Resume' : 'Pause';
  message.hidden = next === 'playing';
  const prompts = {
    paused: ['Paused', 'Tap or press Space to resume'],
    ready: ['Ready?', 'Tap or press Space to flap'],
    over: ['Game over', `Score: ${game.score} · Tap or press Space to retry`]
  };
  const [title, hint] = prompts[next] || ['', ''];
  $('#message strong').textContent = title;
  $('#message span').textContent = hint;
}
function reset() {
  game = new Flight();
  pendingFlap = false;
  setStatus(automatic ? 'playing' : 'ready');
  showScore();
  draw(game);
}
function mode(ai) {
  automatic = ai;
  $('#auto').setAttribute('aria-pressed', ai);
  $('#manual').setAttribute('aria-pressed', !ai);
  selectSpeed(1);
  reset();
}
function selectSpeed(value) {
  speed = value;
  for (const button of speeds) button.setAttribute('aria-pressed', Number(button.dataset.speed) === speed);
}
function act() {
  if (statusMode === 'paused' || (automatic && statusMode === 'playing')) return togglePause();
  if (statusMode === 'over') reset();
  if (automatic) return;
  if (statusMode === 'ready') setStatus('playing');
  pendingFlap = true;
}
function togglePause() {
  if (!pause.disabled) setStatus(statusMode === 'paused' ? 'playing' : 'paused');
}
function bindControl(button, action) {
  button.onclick = event => {
    action();
    // Pointer users and new manual runs can use Space immediately. Keyboard
    // navigation otherwise keeps focus on the selected control.
    if (event.detail || statusMode === 'ready') screenArea.focus({ preventScroll: true });
  };
}
bindControl($('#auto'), () => { if (!automatic) mode(true); });
bindControl($('#manual'), () => { if (automatic) mode(false); });
bindControl($('#restart'), reset);
bindControl(pause, togglePause);
for (const button of speeds) bindControl(button, () => selectSpeed(Number(button.dataset.speed)));
screenArea.onclick = act;
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === 'Space' && document.activeElement?.matches('button, summary')) return;
  const flightKey = event.code === 'Space' || event.code === 'ArrowUp';
  if (flightKey) event.preventDefault();
  if (event.repeat) return;
  if (flightKey) act();
  else if (event.code === 'KeyP') togglePause();
  else if (event.code === 'KeyR') reset();
});
document.addEventListener('visibilitychange', () => { previous = 0; });

function animate(now) {
  if (statusMode === 'playing') {
    if (previous) elapsed += Math.min(100, now - previous) * speed;
    previous = now;
    const oldTick = game.tick;
    const oldScore = game.score;
    while (elapsed >= frameTime) {
      elapsed -= frameTime;
      if (automatic) game.fly();
      else game.step(pendingFlap);
      pendingFlap = false;
      if (game.over) {
        setStatus('over');
        break;
      }
    }
    if (oldScore !== game.score) showScore();
    if (oldTick !== game.tick) draw(game);
  }
  requestAnimationFrame(animate);
}
mode(true);
requestAnimationFrame(animate);
