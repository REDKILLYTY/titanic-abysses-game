'use strict';

const $ = id => document.getElementById(id);
const canvas = $('ocean');
const ctx = canvas.getContext('2d');
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (a, b, amount) => a + (b - a) * amount;
const LENGTH = 768;
const HALF = LENGTH / 2;
const FLOOR = 10910;
const METERS = .35;
const INITIAL_Y = -15;
const ships = {
  titanic: {name: 'RMS Titanic', widths: [36, 57, 54, 63, 57, 69, 36, 60, 57, 57, 57, 54, 51, 51, 45, 46], zoom: 1},
  carpathia: {name: 'RMS Carpathia', widths: [40, 60, 62, 78, 86, 76, 69, 59, 45, 38], zoom: .75}
};
const titanicLabels = ['P', 'O', 'N', 'M', 'L', 'K', 'J', 'H', 'G', 'F', 'E', 'D', 'C', 'B', 'A'];
let shipId = 'titanic';
let TOTAL, joints;
const centerOf = index => (boundary(index) + boundary(index + 1)) / 2;
const boundary = index => joints[index];
const midpoint = body => (boundary(body.start) + boundary(body.end)) / 2;
const wellTop = -29;
const wellBottom = () => shipId === 'carpathia' ? 26 : 51;
const wellHeight = () => wellBottom() - wellTop;
const bulkheadCrest = index => shipId === 'titanic' ? (index <= 6 || index >= 14 ? -3 : 5) : 1;
const capacity = index => (boundary(index + 1) - boundary(index)) / 48;
const tools = [
  ['hole', 'Brèche', 'Voie d’eau moyenne', 'Clique sur la coque pour ouvrir une brèche irrégulière.', 'hole', 'Coque'],
  ['precision', 'Perforateur', 'Petit trou ciblé', 'Ouvre une perforation étroite qui laisse entrer moins d’eau.', 'target', 'Coque'],
  ['drill', 'Perceuse', 'Perçage continu', 'Maintiens pour agrandir lentement le trou sous le curseur.', 'hole', 'Coque'],
  ['charge', 'Charge', 'Déchirure explosive', 'Abîme la coque et la cloison du compartiment visé.', 'cut', 'Coque'],
  ['cut', 'Découpe', 'Rupture structurelle', 'Clique sur la coque pour la séparer en deux.', 'cut', 'Coque'],
  ['ice', 'Iceberg', 'Impact mobile', 'Place un iceberg qui dérive vers le navire.', 'ice', 'Mer'],
  ['wave', 'Vague', 'Houle de choc', 'Envoie une vague vers la coque et les canots.', 'wave', 'Mer'],
  ['ballast', 'Ballast', 'Remplissage manuel', 'Maintiens pour remplir le compartiment visé.', 'ballast', 'Eau'],
  ['ballast-port', 'Ballast bâbord', 'Gîte à bâbord', 'Ajoute de l’eau et crée un déséquilibre vers bâbord.', 'ballast', 'Eau'],
  ['ballast-starboard', 'Ballast tribord', 'Gîte à tribord', 'Ajoute de l’eau et crée un déséquilibre vers tribord.', 'ballast', 'Eau'],
  ['pump', 'Pompe locale', 'Retrait manuel', 'Maintiens pour pomper l’eau du compartiment visé.', 'pump', 'Eau'],
  ['bilge', 'Pompes de cale', 'Automatique', 'Active ou arrête les pompes électriques du navire.', 'pump', 'Eau'],
  ['hose', 'Lance incendie', 'Eau sous pression', 'Éteint un feu; sans feu, arrose et inonde le compartiment.', 'wave', 'Eau'],
  ['repair', 'Réparer', 'Rebouchage manuel', 'Maintiens sur une brèche pour la refermer.', 'repair', 'Réparation'],
  ['patch', 'Plaque acier', 'Colmatage rapide', 'Pose une plaque qui réduit fortement le débit de la brèche.', 'repair', 'Réparation'],
  ['weld', 'Soudure', 'Réparation à sec', 'Renforce une coque peu inondée; la soudure échoue sous l’eau.', 'repair', 'Réparation'],
  ['foam', 'Mousse marine', 'Étanchéité temporaire', 'Applique une mousse qui ralentit temporairement l’entrée d’eau.', 'ballast', 'Réparation'],
  ['brace', 'Étançon', 'Renfort structurel', 'Soulage la fatigue de coque et renforce la cloison visée.', 'cut', 'Réparation'],
  ['door', 'Portes étanches', 'Ouverture / fermeture', 'Clique dans la scène pour basculer les portes étanches.', 'target', 'Systèmes'],
  ['fire', 'Incendie', 'Feu en salle', 'Allume un feu local; il peut se propager et couper le courant.', 'wave', 'Systèmes'],
  ['extinguisher', 'Extincteur', 'Lutte contre le feu', 'Maintiens pour éteindre les flammes du compartiment.', 'pump', 'Systèmes'],
  ['generator', 'Générateur', 'Relance électrique', 'Relance le générateur s’il reste suffisamment hors de l’eau.', 'target', 'Systèmes'],
  ['breaker', 'Disjoncteur', 'Coupure électrique', 'Coupe le courant et arrête les pompes et machines.', 'target', 'Systèmes'],
  ['radio', 'Radio', 'Alerte générale', 'Lance le rassemblement des passagers et l’évacuation.', 'boat', 'Sauvetage'],
  ['boat', 'Canot', 'Descente manuelle', 'Clique sur un canot pour le descendre après l’alerte.', 'boat', 'Sauvetage'],
  ['anchor', 'Ancre flottante', 'Freine la dérive', 'Jette ou remonte l’ancre flottante du navire.', 'tow', 'Systèmes'],
  ['ahead', 'Machines avant', 'Propulsion avant', 'Enclenche ou arrête la marche avant.', 'tow', 'Systèmes'],
  ['astern', 'Machines arrière', 'Propulsion arrière', 'Enclenche ou arrête la marche arrière.', 'tow', 'Systèmes'],
  ['rudder-port', 'Barre bâbord', 'Gouvernail à gauche', 'Oriente progressivement le navire vers bâbord.', 'tow', 'Systèmes'],
  ['rudder-starboard', 'Barre tribord', 'Gouvernail à droite', 'Oriente progressivement le navire vers tribord.', 'tow', 'Systèmes'],
  ['tow', 'Treuil', 'Remorquage manuel', 'Glisse le navire pour le tirer avec le treuil.', 'tow', 'Sauvetage'],
  ['target', 'Inspection', 'État local', 'Clique sur un compartiment pour examiner son état.', 'target', 'Sauvetage'],
  ['sonar', 'Sondeur', 'Vue des compartiments', 'Ouvre la coupe et révèle les niveaux d’eau et les brèches.', 'target', 'Sauvetage'],
  ['siren', 'Sirène', 'Signal sonore', 'Fais retentir la sirène pour prévenir l’équipage.', 'wave', 'Sauvetage']
];

let sections, bodies, icebergs, waves, particles, spillways, spillwaySills, simTime, sceneShake, scenarioArmed;
let cameraY = 0;
let zoom = 1;
let speed = 1;
let strength = .55;
let selected = 0;
let paused = false;
let cutaway = false;
let pointer = null;
let drag = null;
let keyboardAim = null;
let lastPoke = -Infinity;
let lastUi = -Infinity;
let scale = 1, pixelRatio = 1, viewW = 1000, viewH = 570;
const originY = () => viewH * .62;

function resetSimulation() {
  stopSinkingMusic();
  const {widths} = ships[shipId];
  TOTAL = widths.length;
  const totalWidth = widths.reduce((a, b) => a + b);
  joints = widths.reduce((ends, width) => [...ends, ends.at(-1) + width * LENGTH / totalWidth], [-HALF]);
  joints[TOTAL] = HALF;
  sections = Array.from({length: TOTAL}, () => ({water: 0, hole: 0, breachY: 27, breachProfiles: [], stream: 0, pressure: 0, fire: 0, foam: 0, bulkheadDamage: 0}));
  spillways = Array.from({length: TOTAL}, () => 0);
  spillwaySills = Array.from({length: TOTAL}, () => wellBottom() - 3);
  bodies = [{start: 0, end: TOTAL, x: 0, y: shipId === 'carpathia' ? -1 : INITIAL_Y, vy: 0, vx: 0, angle: 0, av: 0, musicCuePlayed: false}];
  icebergs = [];
  waves = [];
  particles = [];
  simTime = 0;
  sceneShake = 0;
  scenarioArmed = false;
  drag = null;
  keyboardAim = null;
  cameraY = 0;
  lastPoke = -Infinity;
  lastUi = -Infinity;
  resetEvacuation();
  resetSystems();
  updateHud();
}

function worldPoint(body, x, y) {
  const dx = x - midpoint(body);
  const c = Math.cos(body.angle), s = Math.sin(body.angle);
  return {x: body.x + dx * c - y * s, y: body.y + dx * s + y * c};
}

function hullTop(x) {
  return -31 - 9 * Math.pow(clamp(Math.abs(x) / HALF, 0, 1), 4);
}

function hullBottom(x) {
  if (shipId === 'carpathia') {
    if (x > 312) return lerp(26, -32, Math.pow((x - 312) / (HALF - 312), 3.15));
    return 26;
  }
  if (x > 312) return lerp(54, -36, Math.pow((x - 312) / (HALF - 312), 3.15));
  if (x < -307) return lerp(54, -36, Math.pow((-x - 307) / (HALF - 307), 2.2));
  return 54;
}

function hitHull(point) {
  if (!point) return null;
  for (const body of bodies) {
    const dx = point.x - body.x, dy = point.y - body.y;
    const c = Math.cos(body.angle), s = Math.sin(body.angle);
    const x = midpoint(body) + dx * c + dy * s;
    const y = dy * c - dx * s;
    if (x < boundary(body.start) || x >= boundary(body.end)) continue;
    const superstructure = x > -245 && x < 245 && y > -108;
    if (y <= hullBottom(x) + 11 && (y >= hullTop(x) - 9 || superstructure)) {
      const index = joints.findIndex(edge => edge > x) - 1;
      return {body, x, y: clamp(y, hullTop(x) + 9, hullBottom(x) - 3), index};
    }
  }
  return null;
}

function waterAt(x) {
  let height = Math.sin(x / 68 + simTime * 1.15) * 1.6 + Math.sin(x / 33 - simTime * 1.8) * .6;
  const swell = weatherProfiles[weatherMode].swell;
  if (swell) height += swell * (Math.sin(x / 111 + simTime * 1.28) * .71 + Math.sin(x / 52 + simTime * 2.11) * .29);
  for (const wave of waves) {
    const distance = (x - wave.x) / wave.width;
    height -= wave.amp * Math.exp(-distance * distance) * Math.cos(distance * 2.2);
  }
  return height;
}

function addParticle(x, y, kind, amount, force = 1) {
  for (let i = 0; i < amount; i++) {
    if (particles.length >= 440) break;
    const life = .28 + Math.random() * (kind === 'bubble' ? 1.8 : .85);
    particles.push({x, y, vx: (Math.random() - .5) * 105 * force,
      vy: kind === 'bubble' ? -12 - Math.random() * 30 : (-27 - Math.random() * 83) * force,
      life, max: life, kind, size: 1 + Math.random() * 2.3});
  }
}

function openBreach(index, y, amount, x = centerOf(index), kind = 'tear') {
  const section = sections[index];
  if (!section) return;
  if (section.hole < .05) logEvent(`Brèche au compartiment ${compartmentNumber(index)}.`, `breach-${index}`);
  if (section.hole < .05 || y > section.breachY) section.breachY = y;
  section.breachProfiles ??= [];
  const localX = clamp(x, boundary(index) + 5, boundary(index + 1) - 5);
  const existing = section.breachProfiles.find(profile => Math.abs(profile.x - localX) < 28 && Math.abs(profile.y - y) < 17);
  if (existing) {
    existing.radius = clamp(existing.radius + amount * (kind === 'blast' ? 5.2 : 2.8), 2.6, kind === 'blast' ? 18 : 12);
    if (kind === 'blast' || (kind === 'tear' && existing.kind === 'puncture')) existing.kind = kind;
    existing.damage = clamp((existing.damage ?? 0) + amount * .42, 0, 1);
    existing.rx = existing.radius * (existing.kind === 'puncture' ? 1.08 : existing.kind === 'blast' ? 1.56 : 1.30);
    existing.ry = existing.radius * (existing.kind === 'puncture' ? .78 : existing.kind === 'blast' ? .72 : .43);
  } else if (section.breachProfiles.length < 6) {
    const radius = kind === 'puncture'
      ? clamp(2.6 + amount * 2.8, 2.6, 6)
      : kind === 'blast'
        ? clamp(7 + amount * 10, 7, 18)
        : clamp(3.8 + amount * 6.4, 4, 11);
    section.breachProfiles.push({
      x: localX, y, radius,
      rx: radius * (kind === 'puncture' ? 1.08 : kind === 'blast' ? 1.56 : 1.30),
      ry: radius * (kind === 'puncture' ? .78 : kind === 'blast' ? .72 : .43),
      angle: kind === 'puncture' ? 0 : (Math.random() - .5) * .42,
      seed: Math.random() * 1000, damage: clamp(amount, 0, 1), kind
    });
  } else {
    const largest = section.breachProfiles.reduce((a, b) => a.radius > b.radius ? a : b);
    largest.radius = clamp(largest.radius + amount * (kind === 'blast' ? 4.5 : 2.5), 2.6, 18);
    largest.rx = largest.radius * (largest.kind === 'puncture' ? 1.08 : largest.kind === 'blast' ? 1.56 : 1.30);
    largest.ry = largest.radius * (largest.kind === 'puncture' ? .78 : largest.kind === 'blast' ? .72 : .43);
  }
  section.hole = clamp(section.hole + amount, 0, 1);
}

function breachDimensions(profile) {
  const radius = profile.radius ?? 6;
  const kind = profile.kind ?? 'tear';
  return {
    rx: profile.rx ?? radius * (kind === 'puncture' ? 1.08 : kind === 'blast' ? 1.56 : 1.30),
    ry: profile.ry ?? radius * (kind === 'puncture' ? .78 : kind === 'blast' ? .72 : .43)
  };
}

function breachArea(profile) {
  const {rx, ry} = breachDimensions(profile);
  return Math.PI * rx * ry;
}

function splitBody(hit) {
  const {body} = hit;
  if (body.end - body.start < 2) return false;
  let split = body.start + 1;
  for (let i = split + 1; i < body.end; i++) {
    if (Math.abs(boundary(i) - hit.x) < Math.abs(boundary(split) - hit.x)) split = i;
  }
  const fragments = [[body.start, split], [split, body.end]].map(([start, end], side) => {
    const position = worldPoint(body, (boundary(start) + boundary(end)) / 2, 0);
    const direction = side === 0 ? -1 : 1;
    const offset = (end - start) < 3 ? 18 : 10;
    return {start, end, x: position.x + direction * 3, y: position.y, spread: direction,
      vx: body.vx + direction * offset, vy: body.vy + 5, angle: body.angle, av: body.av - direction * .62};
  });
  bodies.splice(bodies.indexOf(body), 1, ...fragments);
  if (drag?.body === body) {
    drag.body = null;
    canvas.style.cursor = 'grab';
  }
  openBreach(split - 1, 46, .75);
  openBreach(split, 46, .75);
  const point = worldPoint(body, boundary(split), 0);
  addParticle(point.x, point.y, 'spark', 31);
  sceneShake = .6;
  logEvent('Rupture de la coque.');
  playEffect('cut');
  return true;
}

function placeIce(x, power, collision = false) {
  if (icebergs.length >= 8) icebergs.shift();
  icebergs.push({x, size: 39 + power * 59, vx: -(20 + power * 58), hit: false, collision});
  playEffect('ice');
}

function applyTool(point, isInitial, dt = 0) {
  if (!point) return;
  const tool = tools[selected][0];
  if (!isInitial && !['drill','ballast','ballast-port','ballast-starboard','pump','repair','weld','extinguisher','hose'].includes(tool)) return;
  if (tool === 'boat') {
    if (isInitial) startLowering(lifeboatAt(point));
    return;
  }
  if (tool === 'ice' || tool === 'wave') {
    if (!isInitial) return;
    if (tool === 'ice') placeIce(point.x, strength);
    else {
      if (waves.length >= 7) waves.shift();
      const direction = point.x > 0 ? -1 : 1;
      waves.push({x: point.x, width: 71 + 55 * strength, speed: direction * (115 + strength * 75), amp: 24 + strength * 83, life: 8});
      addParticle(point.x, waterAt(point.x), 'splash', 17, .75);
      playEffect('wave');
    }
    return;
  }
  if (tool === 'tow' && !isInitial) return;
  if (isInitial && ['door','generator','breaker','radio','anchor','ahead','astern','rudder-port','rudder-starboard','siren','bilge'].includes(tool)) {
    if (tool === 'door') $('doors').click();
    if (tool === 'generator') {
      const machinery = sections[shipId === 'titanic' ? 3 : 4];
      if (machinery.water > .55) logEvent('Générateur trop inondé pour redémarrer.');
      else { generatorOK = true; logEvent('Générateur relancé.'); }
    }
    if (tool === 'breaker') { generatorOK = false; logEvent('Disjoncteur principal coupé.'); }
    if (tool === 'radio') { alarmAt ??= simTime; logEvent('Alerte radio transmise.'); }
    if (tool === 'anchor') { anchored = !anchored; logEvent(anchored ? 'Ancre flottante déployée.' : 'Ancre flottante remontée.'); }
    if (tool === 'ahead' || tool === 'astern') {
      const next = throttle === (tool === 'ahead' ? 1 : -1) ? 0 : tool === 'ahead' ? 1 : -1;
      $('throttle').value = String(next); $('throttle').dispatchEvent(new Event('change'));
    }
    if (tool === 'rudder-port' || tool === 'rudder-starboard') {
      rudder = rudder === (tool === 'rudder-port' ? -1 : 1) ? 0 : tool === 'rudder-port' ? -1 : 1;
      logEvent(`Barre ${rudder ? (rudder < 0 ? 'à bâbord' : 'à tribord') : 'au centre'}.`);
    }
    if (tool === 'siren') $('whistle').click();
    if (tool === 'bilge') $('pumps').click();
    return;
  }
  const hit = hitHull(point);
  if (!hit) return;
  if (tool === 'target' || tool === 'sonar') {
    if (isInitial) { if (tool === 'sonar' && !cutaway) toggleCutaway(); inspectSection(hit.index); }
    return;
  }
  const section = sections[hit.index];
  if(['hole','precision','drill','charge','ballast','ballast-port','ballast-starboard'].includes(tool)) section.side=point.side??.65;
  if (tool === 'hole' || tool === 'precision' || tool === 'drill' || tool === 'charge') {
    if (!isInitial && simTime - lastPoke < .13) return;
    if (!isInitial && (section.hole > .97 || tool !== 'drill')) return;
    const breach = clamp(hit.y + 10, 17, Math.min(46, Math.max(17, hullBottom(hit.x) - 3)));
    const amount = tool === 'precision' ? .10 + .14 * strength : tool === 'drill' ? (isInitial ? .04 : dt * (.15 + .35 * strength)) : tool === 'charge' ? .68 + .28 * strength : .25 + .75 * strength;
    openBreach(hit.index, breach, amount, hit.x, tool === 'charge' ? 'blast' : tool === 'precision' ? 'puncture' : 'tear');
    if (tool === 'charge') {
      section.bulkheadDamage = clamp(section.bulkheadDamage + .38 + .42 * strength, 0, 1);
      if (hit.index > hit.body.start) { openBreach(hit.index - 1, breach - 4, .26 * strength, hit.x - 24, 'blast'); sections[hit.index - 1].bulkheadDamage = clamp(sections[hit.index - 1].bulkheadDamage + .2, 0, 1); }
      if (hit.index + 1 < hit.body.end) { openBreach(hit.index + 1, breach - 4, .26 * strength, hit.x + 24, 'blast'); sections[hit.index + 1].bulkheadDamage = clamp(sections[hit.index + 1].bulkheadDamage + .2, 0, 1); }
      hit.body.vx += Math.sign(hit.x - hit.body.x) * (8 + 18 * strength);
      sceneShake = .45;
    } else if (tool === 'hole' && strength > .78) {
      if (hit.index > hit.body.start) openBreach(hit.index - 1, 30, .3 * strength, hit.x - 20);
      if (hit.index + 1 < hit.body.end) openBreach(hit.index + 1, 30, .3 * strength, hit.x + 20);
    }
    lastPoke = simTime;
    if (isInitial) { addParticle(point.x, point.y, 'spark', tool === 'charge' ? 34 : 13); addParticle(point.x, point.y + 5, 'splash', 9); playEffect(tool === 'charge' ? 'cut' : 'hole'); }
  } else if (tool === 'cut') {
    if (isInitial) splitBody(hit);
  } else if (tool === 'ballast' || tool === 'ballast-port' || tool === 'ballast-starboard') {
    if (tool === 'ballast-port') section.side = -1;
    if (tool === 'ballast-starboard') section.side = 1;
    section.water = clamp(section.water + (isInitial ? .13 + .12 * strength : dt * (.24 + .42 * strength)), 0, 1);
    if (isInitial || Math.random() < dt * 8) addParticle(point.x, point.y, 'bubble', 4);
    if (isInitial) playEffect('wave');
  } else if (tool === 'pump' || tool === 'bilge') {
    if (tool === 'bilge') { if (isInitial) $('pumps').click(); return; }
    section.water = clamp(section.water - (isInitial ? .18 + .15 * strength : dt * (.34 + .5 * strength)), 0, 1);
    if (isInitial || Math.random() < dt * 7) addParticle(point.x, Math.min(0, point.y), 'splash', 5, .55);
    if (isInitial) playEffect('repair');
  } else if (tool === 'repair' || tool === 'patch' || tool === 'weld' || tool === 'foam' || tool === 'brace') {
    if (tool === 'weld' && section.water > .22) { if (isInitial) logEvent('Soudure impossible : compartiment trop inondé.'); return; }
    if (tool === 'foam') section.foam = clamp((section.foam ?? 0) + .36 + .42 * strength, 0, 1);
    if (tool === 'patch') section.foam = Math.max(section.foam ?? 0, .78);
    if (tool === 'brace') { hit.body.fatigue = Math.max(0, (hit.body.fatigue ?? 0) - .42); hit.body.strain = Math.max(0, (hit.body.strain ?? 0) - .3); section.bulkheadDamage = Math.max(0, section.bulkheadDamage - .48); }
    section.hole = clamp(section.hole - (tool === 'repair' ? (isInitial ? .40 + .28 * strength : dt * (.44 + .7 * strength)) : tool === 'patch' ? .58 : tool === 'weld' ? (isInitial ? .23 : dt * .34) : tool === 'foam' ? .08 : 0), 0, 1);
    if (section.hole < .015) section.hole = 0;
    if (section.breachProfiles?.length) for (const profile of section.breachProfiles) {
      profile.radius = clamp(profile.radius - (isInitial ? 2 + strength * 2.4 : dt * 4.5), 0, 18);
      profile.rx = profile.radius * (profile.kind === 'puncture' ? 1.08 : profile.kind === 'blast' ? 1.56 : 1.30);
      profile.ry = profile.radius * (profile.kind === 'puncture' ? .78 : profile.kind === 'blast' ? .72 : .43);
    }
    if (section.hole < .015) section.hole = 0;
    if (isInitial) {
      addParticle(point.x, point.y, 'repair', 13, .6);
      playEffect('repair');
    }
  } else if (tool === 'hose') {
    const hadFire = section.fire > .02;
    if (hadFire) section.fire = Math.max(0, section.fire - (isInitial ? .38 + strength * .38 : dt * (.7 + strength)));
    else section.water = clamp(section.water + (isInitial ? .035 : dt * .12), 0, 1);
    if (isInitial) addParticle(point.x, point.y, 'splash', 11, .8);
  } else if (tool === 'fire') {
    section.fire = clamp((section.fire ?? 0) + (isInitial ? .48 + strength * .35 : dt * .2), 0, 1);
    if (isInitial) logEvent(`Départ de feu au compartiment ${compartmentNumber(hit.index)}.`);
  } else if (tool === 'extinguisher') {
    section.fire = Math.max(0, (section.fire ?? 0) - (isInitial ? .35 + strength * .38 : dt * (.65 + strength)));
    if (section.fire < .02) section.fire = 0;
    if (isInitial) addParticle(point.x, point.y, 'smoke', 9, .45);
  } else if (isInitial && drag) {
    drag.body = hit.body;
    drag.offsetX = point.x - hit.body.x;
    drag.offsetY = point.y - hit.body.y;
  } else if (isInitial) {
    hit.body.vy -= 25 + strength * 60;
  }
}

function startScenario() {
  // Le scénario utilise le navire choisi dans la flotte.
  resetSimulation();
  setPaused(false);
  scenarioArmed = true;
  placeIce(HALF + 215, .9, true);
}

function waterLevels(body, index) {
  // Solve the free-surface height from the compartment's conserved fill volume.
  const fill = clamp(sections[index].water, 0, 1);
  const halfWidth = (boundary(index + 1) - boundary(index)) / 2;
  const slope = clamp(Math.tan(body.angle), -3.7, 3.7);
  const bottom = wellBottom(), depth = wellHeight();
  const tilt = Math.abs(slope * halfWidth);
  let low = wellTop - tilt, high = bottom + tilt;
  const areaAt = center => {
    let weightedDepth = 0;
    const intervals = 8;
    for (let sample = 0; sample <= intervals; sample++) {
      const t = -1 + sample * 2 / intervals;
      const surface = center - slope * halfWidth * t;
      const weight = sample === 0 || sample === intervals ? 1 : sample % 2 ? 4 : 2;
      weightedDepth += clamp((bottom - surface) / depth, 0, 1) * weight;
    }
    return weightedDepth / (3 * intervals);
  };
  for (let iteration = 0; iteration < 20; iteration++) {
    const middle = (low + high) / 2;
    if (areaAt(middle) > fill) low = middle;
    else high = middle;
  }
  const center = (low + high) / 2;
  return {left: center + slope * halfWidth, center, right: center - slope * halfWidth};
}

function flowAcrossBulkhead(body, edge, dt) {
  const left = sections[edge - 1], right = sections[edge];
  const leftLevel = waterLevels(body, edge - 1).right;
  const rightLevel = waterLevels(body, edge).left;
  const toRight = leftLevel < rightLevel;
  const donor = toRight ? left : right;
  const receiver = toRight ? right : left;
  const donorLevel = toRight ? leftLevel : rightLevel;
  const receiverLevel = toRight ? rightLevel : leftLevel;
  const donorCapacity = capacity(toRight ? edge - 1 : edge);
  const receiverCapacity = capacity(toRight ? edge : edge - 1);
  const headDifference = Math.max(0, receiverLevel - donorLevel);
  const depth = wellHeight();
  const widthScale = clamp(((boundary(edge) - boundary(edge - 1)) + (boundary(edge + 1) - boundary(edge))) / 120, .65, 1.4);
  const damage = clamp(Math.max(left.bulkheadDamage ?? 0, right.bulkheadDamage ?? 0), 0, 1);
  spillways[edge] = 0;
  spillwaySills[edge] = effectiveCrest(edge);
  if (headDifference <= .02 || donor.water <= 0 || receiver.water >= 1) return;

  let rate = 0;
  let displaySill = bulkheadCrest(edge);
  if (doorsClosed) {
    const crest = bulkheadCrest(edge);
    const upstreamDepth = Math.max(0, crest - donorLevel);
    const downstreamDepth = Math.max(0, crest - receiverLevel);
    const weirHead = Math.max(0, Math.pow(upstreamDepth, 1.5) - Math.pow(downstreamDepth, 1.5));
    rate = .04 * weirHead / Math.pow(depth, 1.5) * widthScale;

    if (damage > .01) {
      const damagedSill = lerp(wellBottom() - 3, crest, damage);
      const openingHeight = Math.max(1, wellBottom() - 2 - damagedSill);
      const wetted = clamp((wellBottom() - 2 - donorLevel) / openingHeight, 0, 1);
      const leakRate = .055 * Math.pow(damage, 1.65) * wetted
        * Math.sqrt(clamp(headDifference / depth, 0, 1.5)) * widthScale;
      rate += leakRate;
      if (leakRate > 0) displaySill = damagedSill;
    }
  } else {
    const openingHeight = 14;
    const doorTop = wellBottom() - 16;
    const wetted = clamp((wellBottom() - 2 - donorLevel) / openingHeight, 0, 1);
    rate = .095 * .72 * wetted * Math.sqrt(clamp(headDifference / depth, 0, 1.5)) * widthScale;
    displaySill = doorTop;
  }
  if (rate <= .00001) return;

  const volume = Math.min(donor.water * donorCapacity, (1 - receiver.water) * receiverCapacity, rate * dt);
  if (volume <= 0) return;
  donor.water -= volume / donorCapacity;
  receiver.water += volume / receiverCapacity;
  spillways[edge] = (toRight ? 1 : -1) * clamp(rate / .045, .05, 1);
  spillwaySills[edge] = displaySill;
}

function fullySubmerged(body) {
  const reach = (boundary(body.end) - boundary(body.start)) / 2;
  return body.y > 141 + Math.abs(Math.sin(body.angle)) * reach * .7;
}

function advance(dt) {
  simTime += dt;
  sceneShake = Math.max(0, sceneShake - dt * 1.75);
  if (drag && pointer) applyTool(pointer, false, dt);

  for (const wave of waves) {
    wave.x += wave.speed * dt;
    wave.life -= dt;
    wave.amp *= 1 - dt * .13;
  }
  waves = waves.filter(wave => wave.life > 0);

  for (const ice of icebergs) {
    ice.x += (ice.vx + seaCurrent * 8) * dt;
    if (ice.hit) continue;
    for (const body of bodies) {
      const localRight = boundary(body.end) - 5;
      const bow = worldPoint(body, localRight, 17);
      const stern = worldPoint(body, boundary(body.start) + 5, 17);
      if (ice.x - ice.size * .56 > Math.max(bow.x, stern.x) || ice.x + ice.size * .3 < Math.min(bow.x, stern.x) || Math.min(bow.y, stern.y) > 66) continue;
      const impact = hitHull({x: ice.x - ice.size * .5, y: 18}) ?? {index: body.end - 1};
      const width = ice.collision ? 5 : 2 + Math.floor(ice.size / 42);
      const start = clamp(impact.index - width + 1, body.start, body.end - 1);
      for (let i = start; i <= impact.index; i++) openBreach(i, 33 + (i % 2) * 9, ice.collision ? .98 : .56 + ice.size / 215);
      const impactSpeed = Math.abs(body.vx - ice.vx);
      body.vx -= clamp(impactSpeed * .24, 5, 28);
      body.av += clamp(impactSpeed * .0022, .06, .26);
      body.fatigue = Math.min(1.1, (body.fatigue ?? 0) + impactSpeed * .0015);
      sceneShake = 1.15;
      addParticle(ice.x - ice.size * .55, 0, 'splash', 42, 1.35);
      addParticle(ice.x - ice.size * .55, -4, 'spark', 16, .92);
      ice.vx *= .47;
      ice.hit = true;
      logEvent('Impact contre un iceberg.');
      scenarioArmed = false;
      playEffect('cut');
      break;
    }
  }
  icebergs = icebergs.filter(ice => Math.abs(ice.x) < 3400);

  let overloaded = null;
  for (const body of bodies) {
    for (let i = body.start; i < body.end; i++) updateCompartment(body, i, dt);
    spillways[body.start] = 0;
    for (let edge = body.start + 1; edge < body.end; edge++) flowAcrossBulkhead(body, edge, dt);
    updateHeel(body,dt);
    const loads = hydrostaticLoads(body);
    navigateBody(body, loads, dt);
    if (body.end - body.start === TOTAL && loads.water > .49 &&
      ((body.fatigue > .68 && Math.abs(body.angle) > .37) ||
      (loads.water > .58 && Math.abs(body.angle) > .49 && Math.abs(loads.moment) > .10))) {
      const edge = clamp(loads.weakest ?? 8, 5, TOTAL - 5);
      overloaded = {body, x: boundary(edge)};
    }
  }
  if (overloaded) splitBody(overloaded);
  updateEvacuation(dt);
  advanceSystems(dt);
  if (bodies.length && bodies.every(body => body.grounded)) stopSinkingMusic();

  for (const particle of particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += (particle.kind === 'bubble' ? -9 : 160) * dt;
    if (particle.kind === 'bubble' && particle.y < waterAt(particle.x) - 1) particle.life = 0;
  }
  particles = particles.filter(particle => particle.life > 0);
}

function resize() {
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  scale = Math.min(bounds.width / 940, bounds.height / 440);
  viewW = bounds.width / scale;
  viewH = bounds.height / scale;
}

function screenToWorld(x, y) {
  return {x: (x / scale - viewW / 2) / zoom + cameraX, y: (y / scale - originY()) / zoom + cameraY};
}

function findPointer(event) {
  const rect = canvas.getBoundingClientRect();
  if(overhead)return planPointer(event.clientX-rect.left,event.clientY-rect.top);
  return screenToWorld(event.clientX - rect.left, event.clientY - rect.top);
}

function hullSummary() {
  const biggest = bodies.reduce((largest, body) => (body.end - body.start > largest.end - largest.start ? body : largest));
  const flooded = sections.reduce((sum, section, i) => sum + section.water * (boundary(i + 1) - boundary(i)), 0) / LENGTH;
  const deepest = Math.max(...bodies.map(body => body.y));
  const underwater = bodies.every(fullySubmerged);
  const focus = underwater ? biggest : bodies.reduce((shallowest, body) => body.y < shallowest.y ? body : shallowest);
  const status = underwater ? ['Coulé', 'sunk'] : bodies.length > 1 ? ['Coque séparée', 'warning'] :
    flooded > .51 ? ['Naufrage en cours', 'warning'] : spillways.some(Boolean) ? ['Débordement', 'warning'] :
    sections.some(section => section.hole > .03) || flooded > .02 ? ['Inondation en cours', 'warning'] :
    scenarioArmed ? ['Iceberg en approche', 'warning'] : ['À flot', 'normal'];
  return {flooded, deepest, biggest, focus, status};
}

function updateHud() {
  const {flooded, focus, status} = hullSummary();
  const flood = Math.round(flooded * 100);
  const angle = Math.round(focus.angle * 180 / Math.PI);
  const depth = Math.round(Math.max(0, focus.y) * METERS);
  $('flood').innerHTML = `${flood} <small>%</small>`;
  $('flood-bar').style.width = `${flood}%`;
  $('angle').innerHTML = `${angle} <small>°</small>`;
  $('depth').innerHTML = `${depth.toLocaleString('fr-FR')} <small>m</small>`;
  $('elapsed').textContent = formatClock(simTime);
  const heelLabel = 'Gîte '+Math.round((focus.roll??0)*180/Math.PI)+'°';
  $('heel-label').textContent = heelLabel;
  $('bridge-heel-label').textContent = heelLabel;
  const heel = Math.round((focus.roll || 0) * 180 / Math.PI);
  $('dial-heel').textContent = heel+'°';
  $('dial-water').textContent = flood+' %';
  $('heel-needle').style.setProperty('--needle',clamp(heel*2,-80,80)+'deg');
  $('water-needle').style.setProperty('--needle',(-80+1.6*flood)+'deg');
  for(const lever of document.querySelectorAll('[data-link]')){
    const input=$(lever.dataset.link);
    lever.setAttribute('aria-pressed',String(input.type==='checkbox'?input.checked:input.value==='1'));
  }
  const load = Math.round(clamp(Math.max(...bodies.map(body => body.strain ?? 0)), 0, 1) * 100);
  $('hull-load').innerHTML = `${load} <small>%</small>`;
  $('load-bar').style.width = `${load}%`;
  if ($('state-label').textContent !== status[0]) $('state-label').textContent = status[0];
  $('ship-status').dataset.level = status[1];
  updateEvacuationHud();
  updateSystemsHud();
}
