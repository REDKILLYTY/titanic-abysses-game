function updateCompartment(body, index, dt) {
  const section = sections[index];
  const x = centerOf(index);
  const breach = worldPoint(body, x, section.breachY);
  const deck = worldPoint(body, x, hullTop(x) + 5);
  const heelDepth=Math.sin(body.roll??0)*profiles[shipId].beam*(section.side??.65);
  const externalHead = Math.max(0, breach.y + heelDepth - waterAt(breach.x));
  const internalSurface = worldPoint(body, x, waterLevels(body, index).center).y;
  const internalHead = section.water > .001 ? Math.max(0, breach.y - internalSurface) : 0;
  section.pressure = externalHead - internalHead;
  const openingArea = (section.breachProfiles ?? []).reduce((sum, profile) => sum + breachArea(profile), 0);
  const aperture = clamp(Math.max(section.hole * .72, openingArea / 950), 0, 1.15) * (1 - .86 * (section.foam ?? 0));
  const rate = aperture * Math.sign(section.pressure) * Math.min(.024, Math.sqrt(Math.abs(section.pressure)) * .0016);
  section.stream = Math.abs(rate) > .0001 ? Math.sign(rate) * clamp(Math.abs(rate) * 85, .12, 1) : 0;
  section.water += rate * dt / capacity(index);
  if (section.stream > 0 && Math.random() < dt * section.stream * 4) addParticle(breach.x, breach.y, 'bubble', 1, .36);
  if (section.stream < 0 && breach.y < waterAt(breach.x) && Math.random() < dt * -section.stream * 5) addParticle(breach.x, breach.y, 'drain', 1, .36);
  const overtopping = deck.y + Math.abs(Math.sin(body.roll??0))*profiles[shipId].beam - waterAt(deck.x) - 8;
  if (overtopping > 0) section.water += Math.min(.029, overtopping * (body.sinking ? .00026 : .000064)) * dt;
  section.foam = Math.max(0, (section.foam ?? 0) - dt * .0015);
  if (bilgeOn && generatorOK && !body.sinking) section.water -= dt * .0065;
  section.water = clamp(section.water, 0, 1);
}

function displacedDepth(body, x) {
  const reserveDeck = hullTop(x) - 30;
  const top = worldPoint(body, x, reserveDeck);
  const bottom = worldPoint(body, x, hullBottom(x));
  const surface = waterAt((top.x + bottom.x) / 2);
  const height = Math.max(.01, bottom.y - top.y);
  return clamp((bottom.y - surface) / height, 0, 1) * (hullBottom(x) - reserveDeck);
}

function hydrostaticLoads(body) {
  const span = boundary(body.end) - boundary(body.start);
  let water = 0, heave = 0, trim = 0, moment = 0, shear = 0, peak = 0, weakest = null;
  const forces = [];
  for (let index = body.start; index < body.end; index++) {
    const first = boundary(index), width = boundary(index + 1) - first;
    const weight = width / span;
    const fill = sections[index].water;
    const localX = centerOf(index);
    const lever = (localX - midpoint(body)) / (span / 2);
    let extraLift = 0;
    for (const offset of [.21, .5, .79]) {
      const x = first + offset * width;
      const dry = Math.max(0, hullBottom(x) + INITIAL_Y);
      extraLift += (displacedDepth(body, x) - dry) / 3;
    }
    const load = fill * (body.end - body.start === TOTAL ? 107 : 114);
    const net = load - extraLift;
    water += fill * weight;
    heave += net * weight;
    trim += (load - extraLift * .58) * lever * weight;
    moment += fill * lever * weight;
    forces.push({net, weight});
  }
  let bending = 0;
  for (const [offset, {net, weight}] of forces.entries()) {
    shear += (net - heave) * weight;
    bending += shear * weight;
    const edge = body.start + offset + 1;
    if (edge >= body.end || Math.abs(bending) <= peak) continue;
    peak = Math.abs(bending);
    weakest = edge;
  }
  return {water, heave, trim, moment, peak, weakest};
}

function navigateBody(body, loads, dt) {
  const {water, heave, trim, peak} = loads;
  const isGrabbed = drag?.body === body && pointer;
  const span = boundary(body.end) - boundary(body.start);
  const movingWater = body.grounded ? 0 : seaCurrent * (body.y > 110 ? 2.4 : 7.2);
  const mass = (1 + water * .90) * profiles[shipId].stability;
  if (!body.sinking && water > .65 && fullySubmerged(body)) {
    body.sinking = true;
    body.landingX = clamp(body.x + (body.spread ?? 0) * 85, -2400, 2400);
  }
  if (!body.musicCuePlayed && (body.sinking || (water > .24 && (Math.abs(body.angle) > .18 || body.y > 20)))) {
    body.musicCuePlayed = true;
    startSinkingMusic();
    logEvent('Le naufrage devient critique.');
  }
  const demand = clamp(peak / 13 + Math.max(0, Math.abs(body.angle) - .19) * .80, 0, 1.3);
  body.strain = lerp(body.strain ?? 0, demand, Math.min(1, dt * .29));
  body.fatigue = clamp((body.fatigue ?? 0) + (demand > .67 ? (demand - .67) * .041 : -.018) * dt, 0, 1.1);

  const righting = body.angle * (2.35 + 18 * body.angle * body.angle) * (1 - Math.min(.72, water * .88));
  const torque = body.sinking ? -body.angle * 1.5 : clamp(trim * .22 * (LENGTH / Math.max(275, span)) - righting + rudder * Math.min(.55, Math.abs(body.vx) * .026), -4.3, 4.3);
  body.av += (torque / mass - body.av * (body.sinking ? 1.36 : 1.69)) * dt;
  body.angle = clamp(body.angle + body.av * dt, -1.485, 1.485);
  if (Math.abs(body.angle) >= 1.485 && Math.sign(body.angle) === Math.sign(body.av)) body.av *= -.20;
  if (isGrabbed) {
    body.vx += ((pointer.x - drag.offsetX - body.x) * (8 + 14 * strength) - body.vx * 5.8) * dt;
    body.vy += ((pointer.y - drag.offsetY - body.y) * (8 + 14 * strength) - body.vy * 5.8) * dt;
  } else {
    const dragX = body.vx - movingWater;
    const propulsion = generatorOK && body.end - body.start === TOTAL && !body.sinking ? throttle * (22 - 16 * water) : 0;
    const drift = body.sinking && !body.grounded ? clamp((body.landingX - body.x) * .027, -2.5, 2.5) : 0;
    const anchorBrake = anchored && !body.sinking ? -body.vx * 1.25 : 0;
    body.vx += (propulsion + drift + anchorBrake - dragX * (.70 + .006 * Math.abs(dragX))) * dt;
    const downward = body.sinking ? 199 + 25 * water : clamp(heave * 3.05, -90, 95) / mass;
    const resistance = body.sinking ? .94 + Math.abs(body.vy) * .009 : 2.15 + .013 * Math.abs(body.vy);
    body.vy += (downward - resistance * body.vy) * dt;
  }
  body.y += body.vy * dt;
  body.x = clamp(body.x + body.vx * dt, -2400, 2400);
  if (Math.abs(body.x) === 2400 && Math.sign(body.x) === Math.sign(body.vx)) body.vx = 0;
  if (body.y > FLOOR - span / 2 - 62) settleOnSeabed(body);
}

function settleOnSeabed(body) {
  const start = boundary(body.start), end = boundary(body.end);
  let contact = 0, at = midpoint(body);
  for (let sample = 0; sample <= 16; sample++) {
    const x = lerp(start, end, sample / 16);
    for (const height of [hullBottom(x), hullTop(x)]) {
      const point = worldPoint(body, x, height);
      const penetration = point.y - seabedHeight(point.x);
      if (penetration > contact) { contact = penetration; at = x; }
    }
  }
  if (!contact) return;
  body.y -= contact;
  if (body.vy > 0) {
    const lever = (at - midpoint(body)) / Math.max(100, end - start);
    body.av -= clamp(body.vy * lever * .006, -.45, .45);
    body.vy *= -.10;
    body.vx *= .89;
  }
  if (!body.grounded) logEvent('Un morceau de coque a atteint le fond.');
  body.grounded = true;
}

function seabedHeight(x) {
  return FLOOR + Math.sin(x / 126) * 9 + Math.sin(x / 48) * 3;
}
