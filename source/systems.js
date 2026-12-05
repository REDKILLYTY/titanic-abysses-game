const weatherProfiles = {
  calm: {label: 'Mer calme', swell: 0}, swell: {label: 'Houle', swell: 17},
  storm: {label: 'Tempête', swell: 44}, fog: {label: 'Brouillard', swell: 7}
};
const lightProfiles = {night: 'Nuit', dawn: 'Crépuscule', day: 'Jour'};
let weatherMode = 'calm', lightMode = 'day';
let seaCurrent = 0;
let throttle = 0, doorsClosed = true, bilgeOn = false, lampsOn = true, autoRescue = false, generatorOK = true;
let rudder = 0, anchored = false;
let cameraFollow = true, cameraX = 0, inspected = null;
let journalKeys = new Set();

function formatClock(time) {
  const seconds = Math.floor(time);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function logEvent(message, key) {
  if (key && journalKeys.has(key)) return;
  if (key) journalKeys.add(key);
  const entry = document.createElement('li');
  const clock = document.createElement('time');
  clock.textContent = formatClock(simTime);
  entry.append(clock, document.createTextNode(message));
  const list = $('ship-log');
  list.prepend(entry);
  if (list.children.length > 22) list.lastElementChild.remove();
}

function setConditions(weather, light = lightMode) {
  weatherMode = weather;
  lightMode = light;
  $('weather').value = weather;
  $('lighting').value = light;
  $('scene-weather').textContent = `${weatherProfiles[weather].label} · ${lightProfiles[light]}`;
}

function resetSystems() {
  seaCurrent = 0;
  $('current').value = '0';
  throttle = 0;
  doorsClosed = true;
  bilgeOn = false;
  lampsOn = true;
  autoRescue = false;
  generatorOK = true;
  rudder = 0;
  anchored = false;
  cameraX = 0;
  inspected = null;
  $('throttle').value = '0';
  $('doors').checked = true;
  $('pumps').checked = false;
  $('lights').checked = true;
  $('auto-rescue').checked = false;
  journalKeys = new Set();
  $('ship-log').replaceChildren();
  logEvent(`${ships[shipId].name} prêt.`);
  const strip = $('compartment-strip');
  strip.replaceChildren();
  for (let i = 0; i < TOTAL; i++) {
    const button = document.createElement('button');
    button.className = 'compartment-cell';
    button.type = 'button';
    button.textContent = compartmentNumber(i);
    button.setAttribute('aria-label', `Compartiment ${compartmentNumber(i)}`);
    button.addEventListener('click', () => inspectSection(i));
    strip.append(button);
  }
}

const compartmentNumber = index => shipId === 'titanic' ? TOTAL - index : index + 1;
const effectiveCrest = edge => {
  if (!doorsClosed) return wellBottom() - 16;
  const damage = clamp(Math.max(sections[edge - 1]?.bulkheadDamage ?? 0, sections[edge]?.bulkheadDamage ?? 0), 0, 1);
  return lerp(wellBottom() - 3, bulkheadCrest(edge), damage);
};
const lightsWorking = () => lampsOn && generatorOK;

function inspectSection(index) {
  inspected = index;
  if (!cutaway) toggleCutaway();
  updateSystemsHud();
}

function dispatchScenario(name) {
  if (name === 'iceberg') {
    setConditions('calm');
    startScenario();
    logEvent('Un iceberg dérive vers la proue.');
    return;
  }
  resetSimulation();
  setPaused(false);
  setConditions(name === 'storm' ? 'storm' : 'calm', name === 'storm' ? 'dawn' : lightMode);
  if (name === 'storm') {
    logEvent('Le navire entre dans une zone de tempête.');
  } else if (name === 'flood') {
    [1, 2, TOTAL - 4, TOTAL - 3].forEach(index => openBreach(index, 36, .82));
    logEvent('Des voies d’eau sont signalées à l’avant et à l’arrière.');
    if (!cutaway) toggleCutaway();
  } else {
    alarmAt = simTime;
    logEvent('Exercice d’évacuation. Les passagers rejoignent les canots.', 'alarm');
  }
  updateHud();
}

function advanceSystems(dt) {
  const generatorIndex = shipId === 'titanic' ? 3 : 4;
  for (let i = 0; i < TOTAL; i++) {
    const section = sections[i];
    section.fire = clamp(section.fire ?? 0, 0, 1);
    if (section.fire <= 0) continue;
    if (section.water > .32) section.fire = Math.max(0, section.fire - dt * (.11 + section.water * .15));
    else section.fire = clamp(section.fire + dt * .014, 0, 1);
    if (Math.random() < dt * section.fire * 2.5) addParticle(centerOf(i), -28, 'smoke', 1, .2 + section.fire * .3);
    const neighbor = i + (Math.random() < .5 ? -1 : 1);
    if (section.fire > .72 && neighbor >= 0 && neighbor < TOTAL && sections[neighbor].water < .2 && (!doorsClosed || Math.random() < .08)) {
      sections[neighbor].fire = Math.max(sections[neighbor].fire ?? 0, section.fire * .34);
    }
    if (section.fire > .78) section.bulkheadDamage = clamp(section.bulkheadDamage + dt * .002, 0, 1);
    if (i === generatorIndex && section.fire > .53 && generatorOK) { generatorOK = false; logEvent('Un feu coupe le générateur.'); }
  }
  if (generatorOK && (sections[generatorIndex].water > .66 || bodies.every(fullySubmerged))) {
    generatorOK = false;
    logEvent('Panne de courant. Les machines et les pompes s’arrêtent.', 'outage');
  }
  if (alarmAt !== null) logEvent('Le rassemblement des passagers a commencé.', 'alarm');
  if (doorsClosed && spillways.some(flow => Math.abs(flow) > .14)) logEvent('L’eau passe par-dessus une cloison étanche.', 'spill');
  if (bodies.some(body => (body.strain ?? 0) > .73)) logEvent('La coque subit de fortes contraintes.', 'strain');
  if (autoRescue) {
    for (const boat of lifeboats) if (boat.party.length === boat.seats && boatCanLower(boat)) startLowering(boat);
  }
}

function updateSystemsHud() {
  const power = generatorOK ? 'Courant disponible' : 'Panne de courant';
  if ($('power-label').textContent !== power) $('power-label').textContent = power;
  const speedLabel = Math.round(hullSummary().focus.vx * METERS * 1.94) + ' nd';
  $('engine-label').textContent = speedLabel;
  $('bridge-engine-label').textContent = speedLabel;
  if (!cutaway) return;
  for (const [i, cell] of Array.from($('compartment-strip').children).entries()) {
    cell.style.setProperty('--fill', `${Math.round(sections[i].water * 100)}%`);
    cell.dataset.damaged = sections[i].hole > .04 ? 'true' : 'false';
    cell.setAttribute('aria-pressed', String(inspected === i));
  }
  if (inspected === null) {
    $('inspection').textContent = 'Choisis un compartiment sur la carte ou utilise Inspection sur la coque.';
    return;
  }
  const section = sections[inspected];
  const pressure = Math.round(Math.abs(section.pressure) * 3.43);
  const head = section.hole > .04 ? ` · ${pressure ? `${pressure} kPa ${section.pressure < 0 ? 'vers la mer' : 'vers la cale'}` : 'Pression équilibrée'}` : '';
  $('inspection').textContent = `Compartiment ${compartmentNumber(inspected)} · ${Math.round(section.water * 100)} % d’eau · ${section.hole > .04 ? 'Brèche ouverte' : 'Coque intacte'}${head}`;
}

function bindSystems() {
  for (const tab of document.querySelectorAll('[data-panel]')) tab.addEventListener('click', () => showPanel(tab.dataset.panel));
  for (const id of ['weather', 'lighting']) $(id).addEventListener('change', () => {
    setConditions($('weather').value, $('lighting').value);
    logEvent($('scene-weather').textContent);
  });
  $('throttle').addEventListener('change', () => {
    throttle = Number($('throttle').value);
    logEvent(`Machines ${throttle === 0 ? 'à l’arrêt' : throttle > 0 ? 'en marche avant' : 'en marche arrière'}.`);
  });
  $('current').addEventListener('change', () => {
    seaCurrent = Number($('current').value);
    logEvent(seaCurrent ? `Courant vers la ${seaCurrent > 0 ? 'proue' : 'poupe'}.` : 'Courant annulé.');
  });
  $('doors').addEventListener('change', () => {
    doorsClosed = $('doors').checked;
    logEvent(`Portes étanches ${doorsClosed ? 'fermées' : 'ouvertes'}.`);
  });
  $('pumps').addEventListener('change', () => {
    bilgeOn = $('pumps').checked;
    logEvent(`Pompes de cale ${bilgeOn ? 'activées' : 'arrêtées'}.`);
  });
  $('lights').addEventListener('change', () => { lampsOn = $('lights').checked; });
  $('auto-rescue').addEventListener('change', () => { autoRescue = $('auto-rescue').checked; });
  $('follow').addEventListener('click', () => {
    cameraFollow = !cameraFollow;
    $('follow').setAttribute('aria-pressed', String(cameraFollow));
  });
  $('scenario').addEventListener('click', () => dispatchScenario($('scenario-select').value));
}

function showPanel(panel) {
  for (const tab of document.querySelectorAll('[data-panel]')) {
    const active = tab.dataset.panel === panel;
    tab.setAttribute('aria-pressed', String(active));
    $(`panel-${tab.dataset.panel}`).hidden = !active;
  }
}
