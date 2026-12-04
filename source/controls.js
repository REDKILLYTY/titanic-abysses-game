const iconPaths = {
  brand: 'M3 15L5.5 19H18L21 15H3ZM8 15V11H16V15M10 11V7H12V11M14 11V5H16V11M2 21C4 21 4 20 6 20S8 21 10 21 12 20 14 20 16 21 18 21 20 20 22 20',
  tools: 'M4 7H20M4 17H20M9 4V10M15 14V20',
  hole: 'M12 3L14 7L19 5L18 10L22 12L18 14L19 19L14 18L12 22L10 18L5 19L6 14L2 12L6 10L5 5L10 7Z M12 9V15M9 12H15',
  cut: 'M7 5A2.5 2.5 0 1 1 4.5 7.5 2.5 2.5 0 0 1 7 5ZM7 14A2.5 2.5 0 1 1 4.5 16.5 2.5 2.5 0 0 1 7 14ZM9 9L20 19M9 15L20 5',
  ice: 'M2 13H22M4 13L7 9L9 9L12 4L16 8L18 8L21 13M5 13L8 18L12 20L17 18L20 13M9 9L11 13L12 20M16 8L14 13L17 18',
  wave: 'M3 16C7 17 8 15 10 11C12 7 15 5 19 7C16 7 16 11 18 12C19 13 20 13 22 13M2 20C4 20 5 18 7 18S10 20 12 20 15 18 17 18 20 20 22 20',
  ballast: 'M12 3C9 7 6 10 6 14A6 6 0 0 0 18 14C18 10 15 7 12 3ZM12 11V17M9 14H15',
  pump: 'M5 10H14V20H5ZM7 10V6H12V10M5 6H14M14 15H18C20 15 21 13 21 11V8M18 10L21 7L23 10',
  repair: 'M5 19L3.5 17.5L11 10C10 7 12 4 15 4L14 7L17 10L21 8C21 12 18 14 15 13L7.5 20.5Z',
  tow: 'M12 3V14M9 4H15M12 14C14 11 18 12 18 16A6 6 0 0 1 6 16V14M4 16L6 14L8 16',
  boat: 'M3 12H21L18 17H6ZM5 5V10M19 5V10M8 8V11M16 8V11M3 21Q5 19 7 21T11 21T15 21T19 21T23 21',
  reset: 'M5 9A8 8 0 1 1 4 14M5 4V9H10',
  help: 'M12 3A9 9 0 1 1 11.99 3ZM9.5 9.5A2.5 2.5 0 0 1 14.5 9.5C14.5 11 12 11.5 12 14M12 17H12.02',
  sound: 'M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M18.5 6.5Q24 12 18.5 17.5',
  mute: 'M3 9H7L12 5V19L7 15H3ZM16 9L21 15M21 9L16 15',
  ship: 'M3 13H21L18 18H6ZM8 13V8H16V13M10 8V5H14V8M3 21C5 21 5 20 7 20S10 21 12 21 15 20 17 20 20 21 21 21',
  water: 'M12 3C9 7 6 10 6 14A6 6 0 0 0 18 14C18 10 15 7 12 3ZM9 15Q10 17 12 17',
  angle: 'M3 17H21M4 17L19 7M10 17A6 6 0 0 0 8.5 13',
  depth: 'M4 5H20M12 8V20M8 16L12 20L16 16',
  clock: 'M12 3A9 9 0 1 1 11.99 3ZM12 7V12L15 14',
  minus: 'M6 12H18', plus: 'M6 12H18M12 6V18',
  expand: 'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15',
  target: 'M7 4H4V7M17 4H20V7M20 17V20H17M7 20H4V17M12 8A4 4 0 1 1 11.99 8Z',
  pause: 'M9 6V18M15 6V18', play: 'M8 5L19 12L8 19Z',
  step: 'M6 6L15 12L6 18ZM18 6V18',
  cutaway: 'M3 5H21V19H3ZM9 6V18M15 6V18M4 12H20',
  close: 'M6 6L18 18M18 6L6 18'
};

function drawIcon(container, name = container.dataset.icon) {
  container.dataset.icon = name;
  let picture = container.querySelector('canvas');
  if (!picture) {
    picture = document.createElement('canvas');
    picture.width = 60;
    picture.height = 60;
    picture.setAttribute('aria-hidden', 'true');
    container.append(picture);
  }
  const brush = picture.getContext('2d');
  brush.setTransform(2.5, 0, 0, 2.5, 0, 0);
  brush.clearRect(0, 0, 24, 24);
  brush.strokeStyle = getComputedStyle(container).color;
  brush.lineWidth = name === 'pause' ? 2.4 : 1.6;
  brush.lineCap = 'round';
  brush.lineJoin = 'round';
  brush.stroke(new Path2D(iconPaths[name]));
}

let audio = null;
let ambient = null;
let soundOn = false;

function initAudio() {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return false;
  if (audio) return true;
  audio = new AudioEngine();
  const buffer = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
  const samples = buffer.getChannelData(0);
  let previous = 0;
  for (let index = 0; index < samples.length; index++) {
    previous = (previous + .021 * (Math.random() * 2 - 1)) / 1.021;
    samples[index] = previous * 3.2;
  }
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  ambient = audio.createGain();
  ambient.gain.value = 0;
  filter.type = 'lowpass';
  filter.frequency.value = 710;
  source.buffer = buffer;
  source.loop = true;
  source.connect(filter).connect(ambient).connect(audio.destination);
  source.start();
  return true;
}

function playEffect(action) {
  if (!soundOn || !audio) return;
  const now = audio.currentTime;
  const tones = {hole: [111, 47, .13], cut: [118, 25, .42], ice: [420, 192, .18], wave: [202, 63, .29], repair: [250, 555, .16]};
  const [start, end, duration] = tones[action];
  const oscillator = audio.createOscillator(), gain = audio.createGain();
  oscillator.type = action === 'cut' || action === 'hole' ? 'triangle' : 'sine';
  oscillator.frequency.setValueAtTime(start, now);
  oscillator.frequency.exponentialRampToValueAtTime(end, now + duration);
  gain.gain.setValueAtTime(.001, now);
  gain.gain.linearRampToValueAtTime(action === 'cut' ? .12 : .05, now + .021);
  gain.gain.exponentialRampToValueAtTime(.001, now + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + .02);
}

function selectTool(index) {
  selected = index;
  drag = null;
  lastPoke = -Infinity;
  const [, name, , tip, icon] = tools[index];
  $('tip').textContent = tip;
  drawIcon($('hint-icon'), icon);
  for (const button of $('tool-list').querySelectorAll('[data-tool]')) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.tool) === index));
    drawIcon(button.querySelector('[data-icon]'));
  }
  canvas.style.cursor = tools[index][0] === 'tow' ? 'grab' : 'crosshair';
}

function renderToolList(category = 'Tous') {
  const list = $('tool-list');
  list.replaceChildren();
  for (const [index, [id, name, desc, tip, icon, group]] of tools.entries()) {
    if (category !== 'Tous' && category !== group) continue;
    const button = document.createElement('button');
    button.className = 'tool';
    button.dataset.tool = index;
    const shortcut = index < 9 ? String(index + 1) : index === 9 ? '0' : '';
    button.title = `${name}${shortcut ? ` (${shortcut})` : ''} · ${tip}`;
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', String(index === selected));
    button.innerHTML = `<span class="tool-icon" data-icon="${icon}" aria-hidden="true"></span><span><span class="tool-name">${name}</span><span class="tool-desc">${desc}</span></span>${shortcut ? `<kbd aria-hidden="true">${shortcut}</kbd>` : ''}`;
    button.addEventListener('click', () => selectTool(index));
    list.append(button);
    drawIcon(button.querySelector('[data-icon]'));
  }
  for (const filter of document.querySelectorAll('[data-tool-filter]')) filter.setAttribute('aria-pressed', String(filter.dataset.toolFilter === category));
}

function setPaused(value) {
  paused = value;
  $('pause').setAttribute('aria-label', paused ? 'Reprendre la simulation' : 'Mettre en pause');
  $('pause').title = paused ? 'Reprendre (Espace)' : 'Pause (Espace)';
  $('step').disabled = !paused;
  drawIcon($('pause'), paused ? 'play' : 'pause');
}

function setZoom(value) {
  zoom = clamp(Math.round(value * 100) / 100, .75, 1.75);
  $('zoom-value').textContent = `${Math.round(zoom * 100)} %`;
  $('zoom-in').disabled = zoom >= 1.75;
  $('zoom-out').disabled = zoom <= .75;
}

function selectShip(id) {
  if (id === shipId) return;
  shipId = id;
  $('fleet').value=id;
  $('ship-title').textContent = ships[id].name;
  for (const button of document.querySelectorAll('[data-ship]')) button.setAttribute('aria-pressed', String(button.dataset.ship === id));
  resetSimulation();
  setZoom(ships[id].zoom);
  setPaused(false);
}

function toggleCutaway() {
  cutaway = !cutaway;
  if(cutaway) overhead=false;
  syncViews();
  $('cutaway').setAttribute('aria-pressed', String(cutaway));
  $('exterior').setAttribute('aria-pressed', String(!cutaway));
  drawIcon($('cutaway').querySelector('[data-icon]'));
  $('compartment-panel').hidden = !cutaway;
  updateSystemsHud();
}

renderToolList();
for (const filter of document.querySelectorAll('[data-tool-filter]')) filter.addEventListener('click', () => renderToolList(filter.dataset.toolFilter));

for (const icon of document.querySelectorAll('[data-icon]')) drawIcon(icon);
$('reset').setAttribute('aria-label', 'Recommencer');
$('reset').addEventListener('click', () => { resetSimulation(); setPaused(false); });
installFleet();
bindSystems();
$('launch-boat').addEventListener('click', launchReadyBoat);
for (const button of document.querySelectorAll('[data-ship]')) button.addEventListener('click', () => selectShip(button.dataset.ship));
$('pause').addEventListener('click', () => setPaused(!paused));
$('step').addEventListener('click', () => { if (paused) advance(1 / 60); updateHud(); });
$('cutaway').addEventListener('click', () => { if (!cutaway) toggleCutaway(); });
$('exterior').addEventListener('click', () => { if (cutaway) toggleCutaway(); });
$('zoom-in').addEventListener('click', () => setZoom(zoom + .25));
$('zoom-out').addEventListener('click', () => setZoom(zoom - .25));
$('expand').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $('stage').requestFullscreen();
  } catch {
    $('expand').disabled = true;
    $('expand').title = 'Plein écran indisponible dans cette fenêtre';
  }
});
document.addEventListener('fullscreenchange', () => {
  const label = document.fullscreenElement ? 'Quitter le plein écran' : 'Plein écran';
  $('expand').title = label;
  $('expand').setAttribute('aria-label', label);
});
$('help').addEventListener('click', () => $('help-dialog').showModal());
$('sound').addEventListener('click', async () => {
  if (!initAudio()) return;
  if (audio.state === 'suspended') await audio.resume();
  soundOn = !soundOn;
  ambient.gain.setTargetAtTime(soundOn ? .12 : 0, audio.currentTime, .09);
  $('sound').title = soundOn ? 'Couper le son' : 'Activer le son';
  $('sound').setAttribute('aria-pressed', String(soundOn));
  drawIcon($('sound'), soundOn ? 'sound' : 'mute');
});
$('strength').addEventListener('input', event => {
  strength = event.target.valueAsNumber / 100;
  $('strength-value').textContent = `${event.target.value} %`;
});
$('speeds').addEventListener('click', event => {
  const chosen = event.target.closest('[data-speed]');
  if (!chosen) return;
  speed = Number(chosen.dataset.speed);
  for (const button of $('speeds').children) button.setAttribute('aria-pressed', String(chosen === button));
});

canvas.addEventListener('pointerdown', event => {
  if (event.button !== 0 || drag) return;
  pointer = findPointer(event);
  keyboardAim = null;
  drag = {id: event.pointerId};
  canvas.setPointerCapture(event.pointerId);
  applyTool(pointer, true);
  if (drag?.body) canvas.style.cursor = 'grabbing';
  updateHud();
});
canvas.addEventListener('pointermove', event => {
  if (drag && drag.id !== event.pointerId) return;
  pointer = findPointer(event);
  keyboardAim = null;
});
canvas.addEventListener('pointerleave', () => { if (!drag) pointer = null; });
function releasePointer(event) {
  if (drag?.id !== event.pointerId) return;
  drag = null;
  if (event.pointerType !== 'mouse') pointer = null;
  if (tools[selected]?.[0] === 'tow') canvas.style.cursor = 'grab';
}
canvas.addEventListener('pointerup', releasePointer);
canvas.addEventListener('pointercancel', releasePointer);
canvas.addEventListener('lostpointercapture', releasePointer);
canvas.addEventListener('blur', () => { keyboardAim = null; });
canvas.addEventListener('keydown', event => {
  const directions = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
  if (directions[event.key]) {
    const [dx, dy] = directions[event.key];
    const step = (event.shiftKey ? 30 : 13) / zoom;
    const corner = screenToWorld(0, 0);
    const bottom = screenToWorld(viewW * scale, viewH * scale);
    keyboardAim ??= {x: cameraX, y: cameraY || 4};
    keyboardAim.x = clamp(keyboardAim.x + dx * step, corner.x + 8, bottom.x - 8);
    keyboardAim.y = clamp(keyboardAim.y + dy * step, corner.y + 8, bottom.y - 8);
  } else if (event.key === 'Enter') {
    keyboardAim ??= {x: cameraX, y: cameraY || 4};
    applyTool(keyboardAim, true);
    updateHud();
  } else return;
  event.preventDefault();
});
window.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || $('help-dialog').open ||
    event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.target instanceof HTMLButtonElement && event.code === 'Space') return;
  if (/^[1-9]$/.test(event.key)) selectTool(Number(event.key) - 1);
  else if (event.key === '0') selectTool(9);
  else if (event.key.toLowerCase() === 'i') { showPanel('tools'); selectTool(tools.findIndex(tool => tool[0] === 'target')); }
  else if (event.code === 'Space') setPaused(!paused);
  else if (event.key.toLowerCase() === 'c') toggleCutaway();
  else if (event.key.toLowerCase() === 'r') {
    resetSimulation();
    setPaused(false);
  } else return;
  event.preventDefault();
});

new ResizeObserver(resize).observe(canvas);
resetSimulation();
selectTool(0);
setPaused(false);
setZoom(1);
resize();

let previousFrame = performance.now();
function animate(timestamp) {
  const realDt = clamp((timestamp - previousFrame) / 1000, 0, .05);
  previousFrame = timestamp;
  if (!paused && realDt > 0) {
    const amount = realDt * speed;
    const steps = Math.ceil(amount / .017);
    for (let step = 0; step < steps; step++) advance(amount / steps);
  }
  if (timestamp - lastUi > 130) {
    updateHud();
    lastUi = timestamp;
  }
  drawFrame(realDt);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
const benchButton = $('settings');
function toggleWorkbench(open) {
  $('bench').hidden = !open;
  benchButton.setAttribute('aria-expanded', String(open));
}
benchButton.addEventListener('click', () => toggleWorkbench($('bench').hidden));
document.addEventListener('keydown', e => {
  if(e.key === 'Escape' && !$('bench').hidden) { toggleWorkbench(false); benchButton.focus(); }
});
for(const lever of document.querySelectorAll('[data-link]')){
  lever.addEventListener('click',()=>{
    const input=$(lever.dataset.link);
    if(input.type==='checkbox')input.click();
    else {input.value=input.value==='1'?'0':'1';input.dispatchEvent(new Event('change'));}
    updateHud();
  });
}
$('whistle').addEventListener('click',async()=>{
  if(!initAudio())return;
  await audio.resume();
  const now=audio.currentTime;
  for(const frequency of [130,165,196]){
    const tone=audio.createOscillator(), volume=audio.createGain();
    tone.type='triangle';tone.frequency.value=frequency;
    volume.gain.setValueAtTime(.001,now);
    volume.gain.exponentialRampToValueAtTime(.055,now+.12);
    volume.gain.exponentialRampToValueAtTime(.001,now+1.22);
    tone.connect(volume).connect(audio.destination);tone.start();tone.stop(now+1.23);
  }
  logEvent('Coup de sirène.');
});
