const evacuationLayouts = {
  titanic: {stations: [-186, -156, -126, -95, 82, 112, 142, 172], y: -77.5, seats: 6},
  carpathia: {stations: [-192, -146, -93, 22, 59, 101, 199, 240, 277], y: -44, seats: 6}
};
const passengerCoats = ['#ddb282', '#9bb8a5', '#b7988a', '#94b1c7', '#c6bf96'];
let lifeboats = [], passengers = [], alarmAt = null;

function resetEvacuation() {
  const {stations, y, seats} = evacuationLayouts[shipId];
  alarmAt = null;
  lifeboats = stations.map((x, index) => ({index, x, y, seats, party: [], state: 'ready', drop: 0, direction: x < 0 ? -1 : 1}));
  passengers = lifeboats.flatMap(boat => Array.from({length: seats}, (_, group) => {
    const id = boat.index * seats + group;
    const offset = (group - 2.5) * 12 + (boat.x < 0 ? -18 : 18);
    return {id, x: boat.x + offset, wake: .35 + (id * .947 % 7), pace: 12 + id * 13 % 11,
      lane: (id % 3) * 2, color: passengerCoats[id % passengerCoats.length], target: null, state: 'deck'};
  }));
}

function deckBody(x) {
  return bodies.find(body => x >= boundary(body.start) && x < boundary(body.end));
}

function davitPoint(boat, body = deckBody(boat.x)) {
  return body ? worldPoint(body, boat.x, boat.y) : null;
}

function deckHeight(x) {
  if (shipId === 'carpathia') return -35 + clamp((Math.abs(x) - 167) * .065, -2, 5);
  const {y} = evacuationLayouts[shipId];
  return y + clamp((Math.abs(x) - 167) * .20, -2, 20);
}

function boatCanLower(boat) {
  if (alarmAt === null || boat.state !== 'ready') return false;
  const anchor = davitPoint(boat);
  return anchor !== null && anchor.y < waterAt(anchor.x) - 4;
}

function startLowering(boat) {
  if (!boat || !boatCanLower(boat)) return false;
  boat.state = 'lowering';
  boat.drop = 0;
  logEvent(`Mise à l’eau du canot ${boat.index + 1} (${boat.party.length} à bord).`);
  for (const passenger of passengers) if (passenger.target === boat && passenger.state === 'deck') passenger.target = null;
  updateEvacuationHud();
  return true;
}

function launchReadyBoat() {
  const loaded = lifeboats.filter(boat => boat.party.length > 0 && boatCanLower(boat));
  loaded.sort((a, b) => b.party.length - a.party.length || davitPoint(b).y - davitPoint(a).y);
  return startLowering(loaded[0]);
}

function lifeboatAt(point) {
  let best = null, distance = Infinity;
  for (const boat of lifeboats) {
    if (boat.state !== 'ready') continue;
    const anchor = davitPoint(boat);
    if (!anchor) continue;
    const delta = Math.hypot(anchor.x - point.x, anchor.y - point.y);
    if (delta < distance && delta < 18 / Math.sqrt(zoom)) {
      best = boat;
      distance = delta;
    }
  }
  return best;
}

function updateEvacuation(dt) {
  if (alarmAt === null && (sections.some(section => section.water > .045) || bodies.length > 1)) alarmAt = simTime;
  if (alarmAt === null) return;

  for (const boat of lifeboats) {
    if (boat.state === 'afloat') {
      boat.position.x += (boat.direction * boat.speed + seaCurrent * 8) * dt;
      boat.speed = lerp(boat.speed, 7, dt * .08);
      boat.position.y = waterAt(boat.position.x) - 1;
      continue;
    }
    if (boat.state === 'closed') continue;
    const anchor = davitPoint(boat);
    if (!anchor) continue;
    if (boat.state === 'ready') {
      if (anchor.y >= waterAt(anchor.x) - 1) {
        boat.state = 'closed';
        for (const passenger of boat.party) {
          passenger.state = 'deck';
          passenger.target = null;
          passenger.x = boat.x;
        }
        boat.party = [];
      }
      continue;
    }
    boat.drop += (13 + boat.party.length * .65) * dt;
    const x = anchor.x + boat.direction * Math.min(boat.drop * .18, 21);
    const water = waterAt(x);
    boat.position = {x, y: Math.min(water - 1, anchor.y + boat.drop)};
    if (boat.position.y >= water - 1) {
      boat.state = 'afloat';
      boat.speed = 14;
      for (const passenger of boat.party) passenger.state = 'safe';
      addParticle(x, water, 'splash', 12, .55);
    }
  }

  const booked = lifeboats.map(boat => boat.party.length);
  for (const passenger of passengers) {
    if (passenger.state === 'deck' && passenger.target) booked[passenger.target.index]++;
  }
  for (const passenger of passengers) {
    if (passenger.state !== 'deck' || simTime < alarmAt + passenger.wake) continue;
    const body = deckBody(passenger.x);
    if (!body) continue;
    let target = passenger.target;
    if (target && (target.state !== 'ready' || deckBody(target.x) !== body)) {
      booked[target.index]--;
      passenger.target = target = null;
    }
    if (!target) {
      for (const boat of lifeboats) {
        if (booked[boat.index] >= boat.seats || deckBody(boat.x) !== body || !boatCanLower(boat)) continue;
        if (!target || Math.abs(boat.x - passenger.x) < Math.abs(target.x - passenger.x)) target = boat;
      }
      if (!target) continue;
      passenger.target = target;
      booked[target.index]++;
    }
    const deck = worldPoint(body, passenger.x, deckHeight(passenger.x));
    if (deck.y > waterAt(deck.x) + 8) continue;
    const distance = target.x - passenger.x;
    passenger.x += clamp(distance, -passenger.pace * dt, passenger.pace * dt);
    if (Math.abs(target.x - passenger.x) < 1.2 && target.party.length < target.seats) {
      passenger.state = 'aboard';
      passenger.target = null;
      target.party.push(passenger);
    }
  }
}

function updateEvacuationHud() {
  const safe = passengers.filter(passenger => passenger.state === 'safe').length;
  const launched = lifeboats.filter(boat => boat.state === 'afloat').length;
  const ready = lifeboats.filter(boat => boat.party.length > 0 && boatCanLower(boat)).length;
  const lowering = lifeboats.some(boat => boat.state === 'lowering');
  const status = safe === passengers.length ? 'Évacuation terminée' : alarmAt === null ? 'En attente' :
    ready ? `${ready} canot${ready > 1 ? 's prêts' : ' prêt'}` : lowering ? 'Mise à l’eau en cours' :
    lifeboats.some(boatCanLower) ? 'Embarquement' : 'Aucun canot disponible';
  if ($('evac-status').textContent !== status) $('evac-status').textContent = status;
  $('evac-safe').textContent = `${safe}/${passengers.length}`;
  $('evac-launched').textContent = `${launched}/${lifeboats.length}`;
  $('launch-boat').disabled = ready === 0;
}

function drawPassenger(passenger, x, y, scale = 1, walking = false) {
  const stride = walking ? Math.sin(simTime * 15 + passenger.id) * 2.4 : 0;
  line(x - .8 * scale, y - 3.9 * scale, x - (1.45 + stride) * scale, y, '#263538', 1.2 * scale);
  line(x + .65 * scale, y - 3.9 * scale, x + (1.45 + stride) * scale, y, '#263538', 1.2 * scale);
  line(x, y - 4.4 * scale, x, y - 8.8 * scale, passenger.color, 3.5 * scale);
  if (alarmAt !== null) rect(x - 1.55 * scale, y - 7.8 * scale, 3.1 * scale, 2.7 * scale, '#ef9e52');
  ellipse(x, y - 10.7 * scale, 1.5 * scale, 1.65 * scale, '#eee0c7');
}

function drawLifeboat(boat, point, angle) {
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.rotate(angle);
  const carpathia = shipId === 'carpathia';
  const half = carpathia ? 18 : 11;
  if (boat.state === 'afloat') {
    line(-half - 4, 1, half + 4, 1, '#a5e2dc7a', .9);
    const stroke = Math.sin(simTime * 3.2 + boat.index) * 4;
    line(-4, -3, -10 - stroke, 5, '#d2b789', 1.05);
    line(5, -3, 12 + stroke, 5, '#d2b789', 1.05);
  }
  if (carpathia) {
    pathFill([[-half, -4], [half, -4], [half - 3, 0], [half - 8, 2], [-half + 5, 2], [-half + 2, 0]], '#d8d1bd', '#625d51', 1);
    pathFill([[-10, -4], [-7, -7], [8, -7], [11, -4]], '#b6ad98', '#827864', .7);
    line(-14, -3, 14, -3, '#f4e9d1', 1);
    line(-13, -.1, 13, -.1, '#8e8169', .65);
    for (const x of [-9, -4.5, 0, 4.5, 9]) line(x, -3, x + .5, 1, '#9b8c71', .45);
  } else {
    pathFill([[-11, -4], [11, -4], [8, 2], [-7, 2]], '#ded8b7', '#746752', .9);
    line(-9, -2, 9, -2, '#fbefc9', 1.1);
  }
  for (const [index, passenger] of boat.party.entries()) {
    const x = -7 + index * 2.7;
    rect(x - .7, -6, 1.4, 2.4, '#ed9b57');
    ellipse(x, -6.85, .85, .9, passenger.color);
  }
  if (boat.state === 'ready' && boatCanLower(boat) && (tools[selected]?.[0] === 'boat' || boat.party.length > 0)) {
    const color = boat.party.length === boat.seats ? '#eaf4a2' : '#b9d6c8';
    line(-8, -13, 8, -13, color, 1);
    if (boat.party.length > 0) {
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = color;
      ctx.fillText(`${boat.party.length}/${boat.seats}`, 0, -17);
      ctx.textAlign = 'start';
    }
  }
  ctx.restore();
}

function drawEvacuation() {
  for (const passenger of passengers) {
    if (passenger.state !== 'deck') continue;
    const body = deckBody(passenger.x);
    if (!body) continue;
    const point = worldPoint(body, passenger.x, deckHeight(passenger.x) - passenger.lane);
    if (point.y < waterAt(point.x) + 9) drawPassenger(passenger, point.x, point.y, .8, passenger.target !== null);
  }
  for (const boat of lifeboats) {
    if (boat.state === 'closed') continue;
    const body = deckBody(boat.x);
    const anchor = davitPoint(boat, body);
    if (!anchor) continue;
    if (boat.state !== 'afloat') {
      const span = shipId === 'carpathia' ? 14 : 9;
      const left = worldPoint(body, boat.x - span, boat.y - 8);
      const right = worldPoint(body, boat.x + span, boat.y - 8);
      const point = boat.position ?? anchor;
      if (boat.state === 'lowering') {
        line(left.x, left.y, point.x - 8, point.y - 4, '#332d2b', 2.2);
        line(right.x, right.y, point.x + 8, point.y - 4, '#332d2b', 2.2);
      }
      line(left.x, left.y, point.x - 8, point.y - 4, '#e0ceac', .95);
      line(right.x, right.y, point.x + 8, point.y - 4, '#e0ceac', .95);
    }
    const point = boat.position ?? anchor;
    const angle = boat.state === 'ready' ? body.angle : boat.state === 'afloat' ? Math.sin(simTime * 2.2 + boat.x) * .075 : 0;
    if (shipId === 'carpathia' && boat.state === 'ready') {
      if (boat.party.length) {
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#eaf4a2';
        ctx.fillText(`${boat.party.length}/${boat.seats}`, point.x, point.y - 13);
        ctx.textAlign = 'start';
      }
    } else drawLifeboat(boat, point, angle);
  }
}
