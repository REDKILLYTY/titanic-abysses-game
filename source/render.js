function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const sceneUnderlay = document.createElement('canvas');
const sceneUnderlayCtx = sceneUnderlay.getContext('2d');
function snapshotSceneUnderlay() {
  if (sceneUnderlay.width !== canvas.width || sceneUnderlay.height !== canvas.height) {
    sceneUnderlay.width = canvas.width;
    sceneUnderlay.height = canvas.height;
  }
  sceneUnderlayCtx.setTransform(1, 0, 0, 1, 0, 0);
  sceneUnderlayCtx.clearRect(0, 0, sceneUnderlay.width, sceneUnderlay.height);
  sceneUnderlayCtx.drawImage(canvas, 0, 0);
}

const randomSky = seeded(1912);
const carpathiaReferenceImage = new Image();
carpathiaReferenceImage.src = '@@CARPATHIA_IMAGE@@';
let carpathiaEmptyBoatImage = null;
carpathiaReferenceImage.addEventListener('load', () => {
  try {
    const width = carpathiaReferenceImage.naturalWidth;
    const height = carpathiaReferenceImage.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const patchCtx = canvas.getContext('2d', {willReadFrequently: true});
    patchCtx.drawImage(carpathiaReferenceImage, 0, 0);
    const image = patchCtx.getImageData(0, 0, width, height);
    const pixels = image.data;
    const scale = width / LENGTH;
    const patchWidth = 35, patchHeight = 12;
    const boatY = evacuationLayouts.carpathia.y;
    for (const x of evacuationLayouts.carpathia.stations) {
      const x0 = Math.max(0, Math.round((x + HALF - patchWidth / 2) * scale));
      const x1 = Math.min(width, Math.round((x + HALF + patchWidth / 2) * scale));
      const y0 = Math.max(0, Math.round((boatY - patchHeight / 2 + 177.6) * scale));
      const y1 = Math.min(height, Math.round((boatY + patchHeight / 2 + 177.6) * scale));
      for (let y = y0; y < y1; y++) {
        const left = [0, 0, 0, 0], right = [0, 0, 0, 0];
        for (let sample = 0; sample < 4; sample++) {
          const lx = Math.max(0, x0 - 5 + sample), rx = Math.min(width - 1, x1 + sample);
          for (let channel = 0; channel < 4; channel++) {
            left[channel] += pixels[(y * width + lx) * 4 + channel] / 4;
            right[channel] += pixels[(y * width + rx) * 4 + channel] / 4;
          }
        }
        for (let xPixel = x0; xPixel < x1; xPixel++) {
          const amount = (xPixel - x0) / Math.max(1, x1 - x0 - 1);
          const offset = (y * width + xPixel) * 4;
          for (let channel = 0; channel < 4; channel++) {
            pixels[offset + channel] = left[channel] * (1 - amount) + right[channel] * amount;
          }
        }
      }
    }
    patchCtx.putImageData(image, 0, 0);
    carpathiaEmptyBoatImage = canvas;
  } catch (error) {
    console.warn('Le fond des bossoirs du Carpathia n’a pas pu être préparé.', error);
  }
});
const stars = Array.from({length: 150}, () => [randomSky(), randomSky(), randomSky(), randomSky()]);
const ripples = Array.from({length: 210}, () => [randomSky(), randomSky(), randomSky(), randomSky()]);
const seabed = Array.from({length: 43}, (_, i) => [-1440 + i * 69, 3 + randomSky() * 24]);
const fullHull = new Path2D();
fullHull.moveTo(-384, -39);
fullHull.bezierCurveTo(-377, -4, -358, 25, -327, 44);
fullHull.quadraticCurveTo(-308, 55, -280, 55);
fullHull.lineTo(303, 55);
fullHull.bezierCurveTo(348, 55, 365, 26, 371, 6);
fullHull.lineTo(384, -39);
fullHull.quadraticCurveTo(333, -29, 263, -31);
fullHull.lineTo(-269, -31);
fullHull.quadraticCurveTo(-330, -31, -384, -39);
fullHull.closePath();

const carpathiaHull = new Path2D('M-384 -32 Q-383 -7 -381 18 L-379 24 Q-377 26 -360 26 H312 Q347 26 365 15 Q380 4 383 -13 L384 -32 Q350 -27 310 -27 H-266 Q-329 -28 -384 -32Z');
const extraHulls = {
  titanic: new Path2D('M-384 -41 Q-382 -20 -357 -12 Q-345 -9 -345 6 L-351 18 Q-343 28 -335 44 Q-329 54 -311 55 H300 Q344 55 363 39 Q374 29 377 10 L384 -43 Q336 -32 267 -31 H-268 Q-331 -31 -384 -41Z'),
  carpathia: carpathiaHull,
  britannic: new Path2D('M-384 -42 Q-380 -18 -355 -10 Q-339 -5 -342 13 Q-337 34 -322 48 Q-310 56 -284 56 H299 Q347 55 366 37 Q378 22 380 2 L384 -42 Q334 -30 253 -31 H-254 Q-326 -32 -384 -42Z'),
  lusitania: new Path2D('M-384 -40 Q-380 -15 -358 -4 Q-341 3 -345 19 Q-333 43 -305 53 Q-291 57 -267 54 H306 Q351 52 371 24 Q381 7 384 -43 Q325 -28 240 -31 H-238 Q-321 -32 -384 -40Z'),
  mauretania: new Path2D('M-384 -42 Q-376 -17 -354 -6 Q-340 0 -343 18 Q-330 42 -300 53 Q-282 58 -260 54 H308 Q353 54 373 27 Q382 11 384 -44 Q324 -29 245 -31 H-244 Q-322 -32 -384 -42Z'),
  olympic: new Path2D('M-384 -40 Q-381 -16 -358 -7 Q-341 -3 -345 14 L-350 24 Q-337 43 -324 51 Q-312 56 -285 55 H304 Q350 54 370 31 Q379 16 384 -43 Q331 -31 260 -31 H-260 Q-326 -31 -384 -40Z'),
  normandie: new Path2D('M-384 -34 Q-380 -12 -357 -3 Q-340 4 -347 22 Q-332 45 -301 54 Q-278 59 -250 55 H306 Q346 53 367 34 Q377 22 378 9 L384 -47 Q330 -30 250 -32 H-246 Q-324 -31 -384 -34Z'),
  queenmary: new Path2D('M-384 -40 Q-380 -14 -356 -5 Q-338 1 -345 19 Q-333 43 -307 53 Q-289 57 -260 54 H306 Q351 53 372 25 Q381 8 384 -44 Q326 -30 244 -32 H-243 Q-323 -32 -384 -40Z')
};
const hullOutline = () => extraHulls[shipId] ?? (shipId === 'carpathia' ? carpathiaHull : fullHull);

const deckBlocks = [
  [-284, -42, 573, 15, '#bbc1b3', '#bfc5b4'],
  [-253, -62, 494, 21, '#dbdcd4', '#f2eee1'],
  [-231, -76, 446, 16, '#e1d9bb', '#eee2bd'],
  [-198, -91, 401, 15, '#e5e3d8', '#fff6df'],
  [-174, -103, 341, 12, '#e6dab8', '#f2e3ba'],
  [170, -109, 78, 25, '#e7dcc0', '#f9e9c9'],
  [201, -88, 46, 29, '#b7b7a5', '#e7d6a9'],
  [-260, -71, 35, 11, '#c8c7ad', '#dfd6b4'],
  [-314, -48, 36, 10, '#cec1a0', '#e8d9af'],
  [282, -48, 46, 13, '#c8b898', '#e7d7ab']
];
const funnels = [-141, -51, 39, 129];
const carpathiaDeck = [
  [-318, -45, 636, 15, '#454d4a', '#c9bea4'],
  [-238, -60, 476, 16, '#d1cdbb', '#eee3cb'],
  [-184, -77, 368, 17, '#d0c9b5', '#ebdec0'],
  [-138, -91, 276, 14, '#c9c2ad', '#ebdec0'],
  [-132, -104, 78, 27, '#ded8c4', '#f4e8cc']
];

function rect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function line(x1, y1, x2, y2, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function ellipse(x, y, rx, ry, color, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function pathFill(points, fill, stroke, width = 1) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function gradient(stops, top, bottom) {
  const paint = ctx.createLinearGradient(0, top, 0, Math.max(top + .01, bottom));
  for (const [offset, color] of stops) paint.addColorStop(offset, color);
  return paint;
}

function oceanShape(left, right, bottom) {
  const shape = new Path2D();
  shape.moveTo(left, waterAt(left));
  for (let x = left + 6; x < right; x += 6) shape.lineTo(x, waterAt(x));
  shape.lineTo(right, waterAt(right));
  shape.lineTo(right, bottom);
  shape.lineTo(left, bottom);
  shape.closePath();
  return shape;
}

function drawOcean(left, right, top, bottom, moonX, shape) {
  const w = right - left;
  ctx.save();
  ctx.clip(shape);
  const colors = sceneColors[lightMode].water;
  rect(left, Math.max(-130, top), w, bottom - Math.max(-130, top), gradient([[0,colors[0]],[.17,colors[1]],[.43,colors[2]],[1,colors[3]]], -83, 860));
  const light = ctx.createRadialGradient(moonX, 0, 5, moonX, 3, 190);
  light.addColorStop(0, '#8baea34a');
  light.addColorStop(1, '#8baea300');
  rect(left, -115, w, 315, light);
  for (const [x, d, length, opacity] of ripples) {
    const drift = Math.sin(simTime * .27 + x * 33) * (5 + 13 * d);
    const px = left + x * w + drift;
    const y = cameraY > 380 ? top + d * (bottom - top) : 2 + d * d * 405;
    const distance = Math.abs(px - moonX);
    const bright = distance < 35 + y * .25 && d < .61;
    const halfLen = 3 + length * (13 + y * .12);
    const alpha = (.055 + opacity * .14) * (1 - d * .65);
    if (cameraY > 380) {
      ellipse(px, y + Math.sin(simTime * .28 + x * 28) * 10, .45 + length * 1.5, .6, `rgba(110,174,184,${alpha})`);
    } else {
      line(px - halfLen, y, px + halfLen, y + Math.sin(x * 19) * 1.8,
        bright ? `rgba(197,221,169,${alpha * 2.2})` : `rgba(111,179,179,${alpha})`, d < .26 ? 1.16 : .65);
    }
  }
  const interval = (zoom < 1 ? 50 : 25) / METERS;
  const firstTick = Math.max(1, Math.ceil(top / interval));
  for (let y = firstTick * interval; y < Math.min(bottom, FLOOR); y += interval) {
    ctx.setLineDash([2, 8]);
    line(left, y, right, y, '#81afb617', .75);
    ctx.setLineDash([]);
    const x = right - 40 / zoom;
    line(x - 8 / zoom, y, x, y, '#7daabd67', 1 / zoom);
    ctx.font = `${10 / zoom}px ui-monospace, monospace`;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#a4c4cb9b';
    ctx.fillText(`${Math.round(y * METERS)} m`, x - 12 / zoom, y - 4 / zoom);
    ctx.textAlign = 'start';
  }
  if (bottom > FLOOR - 30) {
    const points = Array.from({length: Math.ceil(w / 32) + 2}, (_, i) => { const x = left - 32 + i * 32; return [x, seabedHeight(x)]; });
    points.push([right + 1550, Math.max(bottom + 100, FLOOR + 200)], [left - 1550, Math.max(bottom + 100, FLOOR + 200)]);
    pathFill(points, gradient([[0, '#102c37'], [1, '#081720']], FLOOR - 25, FLOOR + 145), '#4b6d713d');
    for (const [x, z] of seabed) {
      if (x < left - 35 || x > right + 35) continue;
      ellipse(x + 16, FLOOR + z * 1.2, 7 + z * .72, 2 + z * .26, '#2c4c574c', -.09);
      ellipse(x + 17, FLOOR + z * 1.2 - 2, 5 + z * .68, 1 + z * .2, '#42646a44', -.09);
    }
  }
  ctx.restore();
}

function drawReflection(body, water) {
  if (cutaway || !lightsWorking() || lightMode === 'day' || body.y < -38 || body.y > 14 || Math.abs(body.angle) > .22) return;
  const raw = .16 * (1 - Math.abs(body.angle) * 3);
  ctx.save();
  ctx.clip(water);
  for (let x = boundary(body.start) + 28; x < boundary(body.end) - 18; x += 14) {
    const spot = worldPoint(body, x, 0);
    const shimmer = .52 + Math.sin(simTime * 3 + x / 13) * .38;
    const height = 15 + shimmer * 21;
    const gold = gradient([[0, `rgba(246,190,119,${raw * shimmer})`], [1, '#dcaf7a00']], 0, height);
    ellipse(spot.x, height * .45, 3.6 + shimmer * 2, height * .6, gold, -.035);
  }
  ctx.restore();
}

function drawMast(x, top, base, forward) {
  const mastX = x - 9;
  line(x, base, mastX, top, '#ac8457', 3.4);
  line(x + 1, base, mastX + 1, top, '#edd096', .9);
  line(mastX - 13, top + 32, mastX + 13, top + 32, '#b8a380', 1.5);
  line(mastX, top + 29, x - 30, base, '#bfc7b678', .65);
  line(mastX + 1, top + 30, x + 26, base, '#bfc7b678', .65);
  line(mastX, top, forward ? 349 : -366, -42, '#a3bab76d', .75);
  ellipse(mastX, top + 1, 1.5, 1.5, '#fff1b7');
  if (forward) pathFill([[mastX, top + 3], [mastX - 21, top + 4], [mastX - 16, top + 9], [mastX, top + 9]], '#b55d48');
}

function drawFunnel(x, i, carpathia = false) {
  const palette = shipId === 'carpathia'
    ? ['#6b2825','#a93b32','#cc5a45','#762722']
    : shipId==='normandie'
      ? ['#8a3028','#ad3c30','#d34a37','#78312d']
      : ['#765034','#b67a43','#e4b46a','#885a36'];
  const top = shipId === 'carpathia' ? -151 : -166 + (i === 0 ? 4 : i === 3 ? 3 : 0);
  const base = shipId === 'carpathia' ? -87 : -101;
  const lean = shipId === 'normandie' ? -10 : -14;
  const body = ctx.createLinearGradient(x + lean, 0, x + 37, 0);
  palette.forEach((color,index)=>body.addColorStop(index/3,color));
  const funnelsInUse = profiles[shipId].stacks.length;
  if (i !== 0 || carpathia || shipId==='normandie') {
    for (let j = 7; j >= 0; j--) {
      const t = (j + simTime * (i === 3 ? .35 : .71)) % 8;
      const sx = x + 9 - t * (10 + i) + Math.sin(t + i) * 4;
      const sy = top - 3 - t * 5.8;
      const a = (1 - t / 8) * (i === funnelsInUse-1 ? .1 : .22);
      const r = 7 + t * 3.25;
      const smoke = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      smoke.addColorStop(0, `rgba(10,20,26,${a})`);
      smoke.addColorStop(1, '#15273200');
      ellipse(sx, sy, r, r * .64, smoke, -.2);
    }
  }
  line(x + lean, top + 18, x - 37, base + 6, '#52636a66', .75);
  line(x + lean + 35, top + 18, x + 55, base + 5, '#52636a66', .75);
  pathFill([[x, base], [x + lean, top + 7], [x + lean + 33, top + 7], [x + 35, base]], body, '#604c3e', .9);
  pathFill([[x + lean, top + 11], [x + lean - 2, top], [x + lean + 33, top], [x + lean + 36, top + 11]], '#172127', '#77837c', .8);
  ellipse(x + lean + 15, top + .4, 17.5, 2.3, '#343c3c');
  ellipse(x + lean + 15, top - .4, 15.8, 1.3, '#10181b');
  for(const fraction of [.22,.49,.76]){
    const y=top+(base-top)*fraction,dx=lean*(1-fraction);
    line(x+dx,y,x+dx+33,y,fraction<.3?'#ead9b784':'#60483573',.72);
  }
  if(shipId==='lusitania'||shipId==='mauretania'||shipId==='normandie'||shipId==='queenmary'){
    rect(x+lean-1,top+14,34,2,'#242b2c');
    rect(x+lean+4,top+17,25,1,'#eed0a3ab');
  }
  line(x - 1, base - 4, x + 36, base - 4, '#685743', 2.1);
  if (carpathia) {
    for (const y of [top + 27, top + 40]) {
      const shift = lean * (base - y) / (base - top);
      line(x + shift, y, x + shift + 33, y, '#421f20', 2.3);
    }
  }
}

function drawDeckDetails() {
  if(shipId!=='titanic' && shipId!=='carpathia'){customDeck();return;}
  const carpathia = shipId === 'carpathia';
  const lit = lightsWorking() && lightMode !== 'day';
  ctx.save();
  ctx.translate(0, -33);
  ctx.scale(1, carpathia ? .86 : .78);
  ctx.translate(0, 33);
  if(!carpathia){
    // The aerial hangs between the mastheads, above the funnel stays.
    ctx.beginPath();ctx.moveTo(-287,-184);ctx.quadraticCurveTo(8,-141,287,-205);
    ctx.lineWidth=.95;ctx.strokeStyle='#343d40';ctx.stroke();
    for(const [mast,top,foot] of [[-287,-184,-218],[-287,-154,-370],[287,-205,367],[287,-172,215]]){
      line(mast,top,foot,-42,'#424640',.78);
    }
  }
  if (carpathia) {
    for (const [x, y] of [[-277, -166], [-176, -183], [148, -194], [285, -189]]) drawMast(x, y, -39, x > 0);
    ctx.beginPath();
    ctx.moveTo(-277, -166);
    ctx.quadraticCurveTo(-220, -144, -176, -183);
    ctx.quadraticCurveTo(-20, -145, 148, -194);
    ctx.quadraticCurveTo(227, -166, 285, -189);
    ctx.strokeStyle = '#343b3c9c';
    ctx.lineWidth = .85;
    ctx.stroke();
    for(const [x,tip] of [[-277,-166],[-176,-183],[148,-194],[285,-189]]){
      line(x,-43,x+12,tip,'#826b4c',2);
      line(x+12,tip,x+32,tip+6,'#ad8d5f',1);
      line(x+28,tip+6,x+28,-48,'#73756b',.72);
      rect(x-5,-54,17,8,'#505956');
      rect(x-3,-52,13,2,'#d0bc91');
    }
    drawFunnel(12, 0, true);
  } else {
    line(-286, -178, 287, -198, '#abbfb846', .55);
    drawMast(-278, -184, -37, false);
    drawMast(296, -205, -37, true);
    for (const [i,x] of profiles[shipId].stacks.entries()) drawFunnel(x,i);
  }

  for (const [x, y, w, h, color, top] of carpathia ? carpathiaDeck : deckBlocks) {
    rect(x, y, w, h, gradient([[0,top],[.48,color],[1,'#777c74']],y,y+h));
    rect(x, y, w, 2.1, top);
    rect(x, y + h - 2.5, w, 2.5, '#6668619c');
    rect(x + w - 3, y + 2, 3, h - 2, '#63737065');
    for (let p = x + 7; p < x + w - 6; p += h > 20 ? 10.7 : 9.5) {
      const shade = Math.round(p + y) % 8;
      rect(p, y + 4.1, h > 20 ? 5.2 : 3.8, h > 15 ? 6.6 : 3.9, shade < 2 ? '#30474c' : '#59615a');
      if (lit && shade !== 1 && shade !== 3) rect(p + .7, y + 4.5, h > 20 ? 3.7 : 2.5, h > 15 ? 4.4 : 2.8, shade < 4 ? '#f1c875' : '#e6aa66');
    }
    drawDeckCraft(x,y,w,h,carpathia);
  }
  if(carpathia){
    rect(-134,-109,82,3,'#8e826c');
    rect(-130,-106,73,6,'#46565b');
    for(let x=-126;x<-60;x+=8){
      rect(x,-104.5,4.4,2.7,'#bed1c8');
      line(x-.7,-106,x-.7,-98,'#bbb49f',.55);
    }
    line(-139,-98,-54,-98,'#eee2c5',1.1);
    rect(-130,-96,73,2,'#90866f');
  }
  drawLifeboats();
  if (carpathia) drawCarpathiaDavits();
  for (const x of [-347,-326,271,327]) {
    rect(x-6,-43,12,4,'#807462');
    rect(x-3,-49,6,6,'#4f5150');
    ellipse(x,-49,4,1.4,'#b2a588');
  }
  if (!carpathia) {
    rect(169, -112, 83, 4, '#f2e3ba');
    for (let x = 174; x < 244; x += 9) rect(x, -104, 5.1, 5, '#30474c');
    for (const x of [-210, -60, 30, 139]) {
      line(x, -64, x + 13, -45, '#827c6f', 1.15);
      for (let y = 0; y < 5; y++) line(x + y * 2.6 - 3, -63 + y * 3.6, x + y * 2.6 + 4, -63 + y * 3.6, '#a09781', .65);
    }
  }
  const deckRail = [[-382, -42], [-321, -37], [-266, -34], [271, -34], [330, -36], [383, -42]];
  for (let i = 1; i < deckRail.length; i++) {
    const [a, ay] = deckRail[i - 1], [b, by] = deckRail[i];
    line(a, ay, b, by, '#ecdfba', 1.4);
    line(a, ay - 4, b, by - 4, '#d6d1acac', .65);
    for (let x = a + 3; x < b; x += 8) {
      const y = lerp(ay, by, (x - a) / (b - a));
      line(x, y - 4, x, y, '#d5c694be', .65);
    }
  }
  line(-367, -69, -367, -41, '#c6b085', 1.1);
  pathFill([[-367, -67], [-388, -69], [-386, -59], [-367, -60]], '#8f3a36');
  rect(-386, -66, 7, 3, '#d8b79b');
  ctx.restore();
}

function drawNormalHull() {
  const outline = hullOutline();
  const lit = lightsWorking() && lightMode !== 'day';
  ctx.save();
  ctx.clip(outline);
  const bottomPaint=shipId==='britannic'?'#873f3b':shipId==='carpathia'?'#763b39':'#873f3a';
  const hullStops=shipId==='carpathia'
    ? [[0,'#444a4d'],[.08,'#2a3033'],[.30,'#20262a'],[.78,'#171c20'],[.92,'#151a1e'],[1,'#25272a']]
    : [[0,'#66727a'],[.08,'#353f49'],[.24,'#1c2630'],[.53,'#0b111a'],[.555,'#11161d'],[.57,'#b26348'],[.78,bottomPaint],[1,'#392831']];
  rect(-HALF,-45,LENGTH,104,gradient(hullStops,-43,58));
  if (shipId === 'titanic') {
    rect(-HALF, -31, LENGTH, 2.4, '#d8b978');
    rect(-HALF, -28.2, LENGTH, .8, '#9e8251');
  } else {
    rect(-HALF, -32, LENGTH, 2.6, '#d3cab3');
    rect(-HALF, -29.4, LENGTH, .8, '#9e9b88');
  }
  rect(-HALF, 11.4, LENGTH, 1.3, '#e795658f');
  rect(-HALF, 46, LENGTH, 1.5, '#d7955a33');
  rect(-HALF, 51, LENGTH, 3, '#211f245e');
  if(shipId==='britannic'){
    rect(-384,-43,768,71,gradient([[0,'#f0eddd'],[.48,'#dedccb'],[.78,'#d6d4c3'],[1,'#a49d8b']],-43,28));
    rect(-384,-9,768,2.5,'#477b61');
    rect(-384,-6,768,4,'#275e49');
    rect(-384,-2,768,1,'#f2eddb');
    rect(-384,27,768,2,'#a75645');
    for(const x of [-282,-151,-20,111,242]){
      rect(x-8,-27,16,4.2,'#ad443d');
      rect(x-2.1,-33,4.2,16,'#ad443d');
      rect(x-5,-26,10,1.3,'#f5e9d8');
      rect(x-.65,-31.5,1.3,13,'#f5e9d8');
    }
  }
  drawHullTexture();
  if(shipId==='carpathia'){
    rect(-HALF,32.5,LENGTH,1.35,'#171b1d');
    rect(-HALF,33.85,LENGTH,9.3,gradient([[0,'#a14234'],[.45,'#c24b39'],[1,'#782d29']],33.85,44));
    rect(-HALF,42.7,LENGTH,.9,'#d58d70');
  }
  if(shipId==='britannic'){
    for(const x of [-282,-151,-20,111,242]){
      rect(x-8,-27,16,4.2,'#b3423f');
      rect(x-2.1,-33,4.2,16,'#b3423f');
    }
  }
  // Portholes, anchor recesses and the belt of light that catches the sheer.
  ctx.fillStyle='#dbc485';
  ctx.font=shipId==='titanic'||shipId==='britannic'?'bold 8px Georgia, serif':'bold 7px sans-serif';
  ctx.letterSpacing='1px';
  if(shipId==='carpathia')ctx.fillText('CARPATHIA',-328,-22);
  else {ctx.fillText(shipId.toUpperCase(),320,-22);ctx.fillText(shipId.toUpperCase(),-365,-22);}
  ctx.letterSpacing='0px';
  // Anchor chain descends from the hawse pipe to the waterline.
  for(const x of [-354,350]){
    ctx.beginPath();ctx.moveTo(x,-27);ctx.quadraticCurveTo(x+(x<0?5:-5),-20,x+(x<0?9:-9),-8);
    ctx.strokeStyle='#20272a';ctx.lineWidth=1.3;ctx.stroke();
    line(x+(x<0?9:-9),-8,x+(x<0?11:-11),-1,'#51534a',.8);
  }
  line(352,-14,346,-2,'#95856d',1.1);
  ellipse(347,-2,3,2.4,'#080e10');
  ctx.restore();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#99876c8c';
  ctx.stroke(outline);
}

function drawCompartments(body) {
  ctx.save();
  const outline = hullOutline();
  ctx.clip(outline);
  rect(-HALF, -44, LENGTH, 102, '#10232c');
  const titanic = shipId === 'titanic';
  const floor = wellBottom();
  const levels = titanic ? [-20, -3, 5, 18, 32, 49] : [-20, -3, 5, 18, floor - 1];
  for (const y of levels) line(-HALF, y, HALF, y, '#5571716a', y >= floor - 1 ? 1.5 : .65);
  for (let i = body.start; i < body.end; i++) {
    const x = boundary(i);
    const end = boundary(i + 1);
    const width = end - x;
    if (i === inspected) rect(x + 1,-29,width-2,81,'#e9cf7846');
    const section = sections[i];
    const fill = section.water;
    rect(x + 1, -28, width - 2, floor + 29, i % 2 ? '#61847810' : '#6e998018');
    if (titanic && i >= 6 && i <= 11) {
      for (const offset of [-.20, .20]) {
        const px = centerOf(i) + width * offset;
        rect(px - 4, 18, 8, 27, '#6f746160');
        ellipse(px, 37, width * .15, 9.5, '#7279628f');
        ellipse(px, 37, width * .1, 5.4, '#253b41');
      }
    }
    if (fill > .001) {
      const level = waterLevels(body, i);
      const lx = x + .9, rx = end - .9;
      const turbulence = clamp(Math.abs(section.stream) * .42 + Math.abs(spillways[i] ?? 0) * .62
        + Math.abs(spillways[i + 1] ?? 0) * .62, 0, 1.4);
      const amplitude = .28 + fill * (1 - fill) * 1.15 + turbulence * 1.65;
      const surfaceAt = t => {
        const base = lerp(level.left, level.right, t);
        const swell = Math.sin(t * Math.PI * 3.2 + simTime * (2.1 + turbulence * 2.4) + i * 1.7) * .68
          + Math.sin(t * Math.PI * 7.1 - simTime * 1.55 + i * 2.4) * .22;
        return base + swell * amplitude * Math.sin(Math.PI * t);
      };
      ctx.save();
      ctx.beginPath();
      ctx.rect(lx, wellTop, rx - lx, wellHeight() + 1);
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(lx, surfaceAt(0));
      for (let sample = 1; sample <= 20; sample++) {
        const t = sample / 20;
        ctx.lineTo(lerp(lx, rx, t), surfaceAt(t));
      }
      ctx.lineTo(rx, floor + 1);
      ctx.lineTo(lx, floor + 1);
      ctx.closePath();
      ctx.fillStyle = gradient([
        [0, '#7fd8d0e8'], [.08, '#50b7c9ed'], [.36, '#247f9ce8'], [1, '#103a53f2']
      ], Math.min(level.left, level.right) - amplitude, floor + 1);
      ctx.fill();

      ctx.beginPath();
      for (let sample = 0; sample <= 20; sample++) {
        const t = sample / 20;
        if (sample === 0) ctx.moveTo(lx, surfaceAt(t) + 1.1);
        else ctx.lineTo(lerp(lx, rx, t), surfaceAt(t) + 1.1);
      }
      ctx.strokeStyle = '#082f40a8';
      ctx.lineWidth = 2.1;
      ctx.stroke();
      ctx.beginPath();
      for (let sample = 0; sample <= 20; sample++) {
        const t = sample / 20;
        if (sample === 0) ctx.moveTo(lx, surfaceAt(t));
        else ctx.lineTo(lerp(lx, rx, t), surfaceAt(t));
      }
      ctx.strokeStyle = '#c3f5e8d9';
      ctx.lineWidth = .78 + turbulence * .3;
      ctx.lineCap = 'round';
      ctx.stroke();

      for (let ripple = 0; ripple < 3; ripple++) {
        const drift = ((simTime * (.035 + ripple * .012) + i * .17 + ripple * .31) % .55);
        const start = lx + (rx - lx) * (.08 + drift);
        const length = Math.min((rx - lx) * (.34 + ripple * .08), 40 + ripple * 9);
        const endRipple = Math.min(rx - 2, start + length);
        if (endRipple <= start + 3) continue;
        ctx.beginPath();
        for (let point = 0; point <= 7; point++) {
          const px = lerp(start, endRipple, point / 7);
          const t = clamp((px - lx) / (rx - lx), 0, 1);
          const py = surfaceAt(t) + 5 + ripple * 4
            + Math.sin(point * .86 + simTime * 2 + i + ripple) * (.55 + turbulence * .8);
          if (point === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = ripple === 0 ? '#b9eee437' : '#8be1e22a';
        ctx.lineWidth = ripple === 0 ? 1.05 : .72;
        ctx.stroke();
      }
      ctx.restore();
    }
    if (section.fire > .02) {
      const fire = section.fire, flicker = .82 + Math.sin(simTime * 13 + i * 4) * .18;
      for (let f=0;f<3;f++) {
        const fx=centerOf(i)+(f-1)*Math.min(11,width*.19), fy=wellBottom()-9-fire*16-flicker*f*2;
        ellipse(fx,fy,3.8+fire*4,5+fire*7,'#ff76248a',-.16+f*.13);
        ellipse(fx,fy+2,1.8+fire*2,3+fire*4,'#ffe79ac9',-.16+f*.13);
      }
    }
    ctx.fillStyle = '#d5e9de';
    ctx.font = 'bold 9px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(titanic ? TOTAL - i : i + 1).padStart(2, '0'), centerOf(i), -16);
    ctx.textAlign = 'start';
  }
  for (let i = body.start + 1; i < body.end; i++) {
    const x = boundary(i), crest = bulkheadCrest(i);
    const damage = clamp(Math.max(sections[i-1].bulkheadDamage ?? 0, sections[i].bulkheadDamage ?? 0), 0, 1);
    const openingTop = doorsClosed ? lerp(wellBottom() - 3, crest, damage) : wellBottom() - 16;
    const openingBottom = wellBottom() - 2;
    const wallColor = damage > .35 ? '#c8805e' : '#99b3a5';
    const wallWidth = 2.5 - damage * .7;
    if (doorsClosed && damage < .045) {
      line(x, crest, x, wellBottom(), wallColor, wallWidth);
    } else {
      line(x, crest, x, openingTop, wallColor, wallWidth);
      line(x, openingBottom, x, wellBottom(), wallColor, wallWidth);
      rect(x - 1.15, openingTop + .6, 2.3, Math.max(.8, openingBottom - openingTop - 1.2), '#06131a');
      line(x - 1.8, openingTop, x - 2.2, openingTop + 3, damage > .04 ? '#ce8664' : '#cbbd9d', .8);
      line(x + 1.8, openingTop, x + 2.1, openingTop + 4, damage > .04 ? '#92674f' : '#cbbd9d', .8);
      if (!doorsClosed) line(x - 2.9, openingTop + 1.5, x - 2.9, openingBottom - 1, '#a9987a', 1.1);
    }
    if (damage > .28) {
      line(x-4,crest+10,x+3,crest+20,'#df8a63',.8);
      line(x+3,crest+20,x-2,crest+34,'#df8a63',.8);
    }
    line(x - 3.5, crest, x + 3.5, crest, '#d8d9ae', 1.9);
    if (titanic) {
      ctx.font = '7px ui-monospace, monospace';
      ctx.fillStyle = '#d9d8b2';
      ctx.fillText(titanicLabels[i - 1], x + 2.5, crest - 3);
    }
    const spill = spillways[i];
    if (!spill) continue;
    const direction = Math.sign(spill);
    const receiver = direction > 0 ? i : i - 1;
    const receivingLevel = waterLevels(body, receiver)[direction > 0 ? 'left' : 'right'];
    const sill = spillwaySills[i] ?? effectiveCrest(i);
    const amount = Math.abs(spill);
    const endY = clamp(Math.max(sill + 2, receivingLevel), sill + 2, wellBottom() - 1);
    const fall = endY - sill;
    const halfWidth = .7 + amount * 2.8 * (.78 + .22 * Math.sin(simTime * 7 + i));
    ctx.beginPath();
    ctx.moveTo(x - direction * halfWidth, sill - 1);
    ctx.quadraticCurveTo(x + direction * halfWidth, sill + 1.5, x + direction * halfWidth * .72, endY);
    ctx.lineTo(x - direction * halfWidth * .72, endY);
    ctx.quadraticCurveTo(x - direction * halfWidth, sill + 1.5, x - direction * halfWidth, sill - 1);
    ctx.closePath();
    ctx.fillStyle = 'rgba(91, 190, 207,' + (.28 + amount * .3) + ')';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - direction * .22, sill);
    ctx.quadraticCurveTo(x + direction * .72, sill + fall * .38, x + direction * .12, endY);
    ctx.strokeStyle = 'rgba(215, 255, 242,' + (.28 + amount * .52) + ')';
    ctx.lineWidth = .55 + amount * .9;
    ctx.stroke();
    if (fall > 4) {
      for (let drop = 0; drop < 4; drop++) {
        const phase = ((simTime * (1.45 + amount) + drop * .27 + i * .13) % 1);
        const dy = sill + 2 + phase * (fall - 2);
        const dx = x + direction * (halfWidth * .3 + Math.sin(phase * 9 + i) * halfWidth * .36);
        ellipse(dx, dy, .65 + amount * .72, 1.1 + amount * 1.25, '#d6fff1ad', -.2);
      }
    }
    const foamX = x + direction * 3;
    ellipse(foamX, endY, 2.2 + amount * 3.2, .8 + amount * 1.1, '#ccf8e874');
    ellipse(foamX - direction * 2.5, endY + 1.4, 1.8 + amount * 1.6, .65, '#d9fff06a');
  }
  ctx.restore();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#88b5aa';
  ctx.stroke(outline);
}

function drawBreach(i) {
  const section = sections[i];
  if (section.hole < .025) return;
  const profiles = section.breachProfiles?.length ? section.breachProfiles : [{x:centerOf(i),y:section.breachY,radius:3+section.hole*4,seed:i*17,kind:'tear'}];
  for (const profile of profiles) {
    if (profile.radius < 1.5) continue;
    const {rx, ry} = breachDimensions(profile);
    const puncture = profile.kind === 'puncture';
    const jaggedness = puncture ? .055 : profile.kind === 'blast' ? .22 : .14;
    const count = puncture ? 16 : profile.kind === 'blast' ? 12 : 10;
    const points = [];
    for (let n = 0; n < count; n++) {
      const angle = n * Math.PI * 2 / count;
      const edge = 1 + jaggedness * (Math.sin(n * 2.73 + profile.seed) * .68 + Math.sin(n * 5.17 + profile.seed * .8) * .32);
      points.push([Math.cos(angle) * rx * edge, Math.sin(angle) * ry * edge]);
    }
    ctx.save();
    ctx.translate(profile.x, profile.y);
    ctx.rotate(profile.angle ?? 0);

    // Close contact shadow, followed by a narrow exposed-metal edge.
    ctx.beginPath();
    ctx.moveTo(points[0][0] * 1.24, points[0][1] * 1.24);
    for (const [px, py] of points.slice(1)) ctx.lineTo(px * 1.24, py * 1.24);
    ctx.closePath();
    ctx.fillStyle = '#0206089e';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(points[0][0] * 1.06, points[0][1] * 1.06);
    for (const [px, py] of points.slice(1)) ctx.lineTo(px * 1.06, py * 1.06);
    ctx.closePath();
    const rim = ctx.createLinearGradient(-rx, -ry, rx, ry);
    rim.addColorStop(0, '#8e8d80');
    rim.addColorStop(.26, '#414746');
    rim.addColorStop(.67, '#252d30');
    rim.addColorStop(1, '#726e5e');
    ctx.fillStyle = rim;
    ctx.fill();
    ctx.lineJoin = 'bevel';
    ctx.lineWidth = puncture ? .7 : 1;
    ctx.strokeStyle = '#9b9279';
    ctx.stroke();

    const inner = points.map(([px, py], n) => {
      const scale = puncture ? .78 + .018 * Math.sin(n * 2 + profile.seed) : .78 + .045 * Math.sin(n * 2.7 + profile.seed);
      return [px * scale + rx * .025, py * scale + ry * .04];
    });
    ctx.beginPath();
    ctx.moveTo(inner[0][0], inner[0][1]);
    for (const point of inner.slice(1)) ctx.lineTo(point[0], point[1]);
    ctx.closePath();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(inner[0][0], inner[0][1]);
    for (const point of inner.slice(1)) ctx.lineTo(point[0], point[1]);
    ctx.closePath();
    ctx.clip();
    if (!cutaway && sceneUnderlay.width === canvas.width && sceneUnderlay.height === canvas.height) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(sceneUnderlay, 0, 0);
    } else {
      const voidFill = ctx.createLinearGradient(0, -ry, 0, ry);
      voidFill.addColorStop(0, '#030708');
      voidFill.addColorStop(.55, '#080d0f');
      voidFill.addColorStop(1, sections[i].water > .03 ? '#173640' : '#151a19');
      ctx.fillStyle = voidFill;
      ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(inner[0][0], inner[0][1]);
    for (const point of inner.slice(1)) ctx.lineTo(point[0], point[1]);
    ctx.closePath();
    ctx.strokeStyle = '#101719';
    ctx.lineWidth = .65;
    ctx.stroke();

    if (!puncture) {
      // One curled plate lip gives the tear depth without a glowing ring.
      ctx.beginPath();
      ctx.moveTo(-rx * .66, -ry * .23);
      ctx.quadraticCurveTo(-rx * .91, -ry * .65, -rx * 1.02, -ry * .17);
      ctx.lineTo(-rx * .72, ry * .16);
      ctx.quadraticCurveTo(-rx * .48, ry * .09, -rx * .46, -ry * .02);
      ctx.closePath();
      const flap = ctx.createLinearGradient(-rx, -ry, -rx * .35, ry * .2);
      flap.addColorStop(0, '#777467');
      flap.addColorStop(.5, '#464a47');
      flap.addColorStop(1, '#252b2b');
      ctx.fillStyle = flap;
      ctx.fill();
      ctx.strokeStyle = '#9b8d72';
      ctx.lineWidth = .65;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx * .37, ry * .47);
      ctx.quadraticCurveTo(rx * .63, ry * .65, rx * .9, ry * .27);
      ctx.strokeStyle = '#857e69';
      ctx.lineWidth = .7;
      ctx.stroke();
    }

    if (profile.kind === 'blast') {
      for (const crack of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(crack * rx * .72, -ry * .18);
        ctx.lineTo(crack * rx * 1.18, -ry * .52);
        ctx.lineTo(crack * rx * 1.31, -ry * .41);
        ctx.strokeStyle = '#343a38b8';
        ctx.lineWidth = .8;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawBreachFlow(body, index, opening) {
  const section = sections[index];
  const force = clamp(Math.abs(section.stream), 0, 1);
  if (force < .08 || Math.abs(section.pressure) < .35) return;
  const point = worldPoint(body, opening.x, opening.y);
  const surfaceWorld = waterAt(point.x);
  const cosine = Math.max(.08, Math.cos(body.angle));
  const localSurface = (surfaceWorld - body.y - (opening.x - midpoint(body)) * Math.sin(body.angle)) / cosine;
  const {rx, ry} = breachDimensions(opening);
  if (section.pressure > 0 && cutaway) {
    const level = waterLevels(body, index).center;
    const landing = Math.min(wellBottom() - 1, Math.max(opening.y + 3, level));
    const travel = landing - opening.y;
    const side = section.side < 0 ? -1 : 1;
    const reach = 2 + force * 5;
    const width = .28 + force * .62;
    ctx.save();
    ctx.beginPath();
    ctx.rect(boundary(index), wellTop, boundary(index + 1) - boundary(index), wellHeight() + 1);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(opening.x - width, opening.y);
    ctx.quadraticCurveTo(opening.x + side * reach * .35, opening.y + travel * .48,
      opening.x + side * reach, landing);
    ctx.quadraticCurveTo(opening.x + side * reach * .2, landing + width,
      opening.x + side * reach * .18, landing);
    ctx.quadraticCurveTo(opening.x - side * reach * .1, opening.y + travel * .38,
      opening.x + width, opening.y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(77, 183, 207,' + (.14 + force * .22) + ')';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(opening.x, opening.y + 1);
    ctx.quadraticCurveTo(opening.x + side * reach * .42, opening.y + travel * .53,
      opening.x + side * reach * .38, landing - .5);
    ctx.strokeStyle = '#d5fff0b5';
    ctx.lineWidth = .35 + force * .5;
    ctx.stroke();
    ellipse(opening.x + side * reach * .55, landing, .8 + force * 1.4, .45 + force * .5, '#d0fff17e');
    ctx.restore();
  }
  if (section.pressure > 0 && opening.y > localSurface) {
    const distance = opening.y - localSurface;
    const count = Math.min(13, 5 + Math.ceil(force * 8));
    for (let bubble = 0; bubble < count; bubble++) {
      const phase = ((simTime * (1.25 + force * .8) + bubble / count + (opening.seed ?? 0) * .001) % 1);
      const wobble = Math.sin(phase * 13 + simTime * 3.2 + bubble) * rx * .48;
      const bx = opening.x + wobble;
      const by = opening.y - phase * distance;
      const radius = .55 + force * (.45 + .8 * ((bubble % 3) / 2));
      ctx.beginPath();
      ctx.arc(bx, by, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#c9f3e997';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx - radius * .22, by - radius * .28, radius * .62, Math.PI * 1.05, Math.PI * 1.8);
      ctx.strokeStyle = '#f0fff2c9';
      ctx.lineWidth = .45;
      ctx.stroke();
    }
  } else if (section.pressure < 0) {
    const side = section.side < 0 ? -1 : 1;
    for (let drop = 0; drop < 6; drop++) {
      const phase = ((simTime * (1.8 + force) + drop * .19 + (opening.seed ?? 0) * .002) % 1);
      const dx = side * (rx * .7 + phase * (4 + force * 8));
      const dy = ry * .24 + Math.sin(phase * 5 + drop) * 2;
      ellipse(opening.x + dx, opening.y + dy, .55 + force * .7, .85 + force, '#b8ede2a2', -.25);
    }
  }
}

function drawCarpathiaReference(upperOnly = false) {
  if (!carpathiaReferenceImage.complete || !carpathiaReferenceImage.naturalWidth) return false;
  const height = LENGTH * carpathiaReferenceImage.naturalHeight / carpathiaReferenceImage.naturalWidth;
  ctx.save();
  if (upperOnly) {
    ctx.beginPath();
    ctx.rect(-HALF, -250, LENGTH, 218);
    ctx.clip();
  }
  ctx.drawImage(carpathiaReferenceImage, -HALF, -177.6, LENGTH, height);
  ctx.restore();
  return true;
}

function drawCarpathiaMissingBoats(body) {
  for (const boat of lifeboats) {
    if (boat.state === 'ready' || boat.x < boundary(body.start) || boat.x >= boundary(body.end)) continue;
    if (carpathiaEmptyBoatImage) {
      const scale = carpathiaEmptyBoatImage.width / LENGTH;
      const sx = (boat.x + HALF - 17.5) * scale;
      const sy = (boat.y + 177.6 - 6) * scale;
      ctx.drawImage(carpathiaEmptyBoatImage, sx, sy, 35 * scale, 12 * scale, boat.x - 17.5, boat.y - 6, 35, 12);
    } else {
      const patch = ctx.createLinearGradient(boat.x, boat.y - 6, boat.x, boat.y + 6);
      patch.addColorStop(0, '#e8e4da');
      patch.addColorStop(.52, '#d6d3c9');
      patch.addColorStop(1, '#bbb9b0');
      ctx.fillStyle = patch;
      ctx.beginPath();
      ctx.moveTo(boat.x - 16, boat.y - 2);
      ctx.quadraticCurveTo(boat.x - 10, boat.y - 5, boat.x, boat.y - 5);
      ctx.quadraticCurveTo(boat.x + 11, boat.y - 5, boat.x + 16, boat.y - 2);
      ctx.lineTo(boat.x + 13, boat.y + 2);
      ctx.quadraticCurveTo(boat.x, boat.y + 4, boat.x - 13, boat.y + 2);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawBody(body) {
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(body.angle);
  ctx.translate(-midpoint(body), 0);
  const start = boundary(body.start), end = boundary(body.end);
  if (bodies.length > 1) {
    ctx.beginPath();
    ctx.rect(start - (body.start === 0 ? 37 : 0), -270, end - start + (body.start === 0 || body.end === TOTAL ? 37 : 0), 395);
    ctx.clip();
  }
  const carpathia = shipId === 'carpathia';
  const useCarpathiaReference = carpathia && carpathiaReferenceImage.complete && carpathiaReferenceImage.naturalWidth > 0;
  if (!useCarpathiaReference) drawDeckDetails();
  if(shipId==='titanic'||shipId==='olympic'||shipId==='britannic') titanicDetail();
  if (!useCarpathiaReference) drawPropulsion(body);
  if (cutaway) {
    drawCompartments(body);
    if (useCarpathiaReference) drawCarpathiaReference(true);
  } else if (useCarpathiaReference) drawCarpathiaReference();
  else drawNormalHull();
  if (useCarpathiaReference) drawCarpathiaMissingBoats(body);
  ctx.save();
  ctx.clip(hullOutline());
  for (let i = body.start; i < body.end; i++) drawBreach(i);
  if (body.end < TOTAL) {
    pathFill([[end - 10, -33], [end, -32], [end - 3, -18], [end, -5], [end - 8, 5], [end - 2, 23], [end - 7, 32], [end, 52], [end - 9, 56]], '#13272d', '#d4986f', 1.4);
  }
  if (body.start > 0) {
    pathFill([[start, -32], [start + 7, -32], [start + 4, -15], [start + 10, -3], [start + 2, 14], [start + 5, 25], [start + 2, 40], [start + 8, 53], [start, 53]], '#13272d', '#d4986f', 1.4);
  }
  ctx.restore();
  for (let i = body.start; i < body.end; i++) {
    const section=sections[i];
    if(section.hole<.025)continue;
    const openings=section.breachProfiles?.length?section.breachProfiles:[{x:centerOf(i),y:section.breachY,radius:3+section.hole*4,seed:i*17,kind:'tear'}];
    for(const opening of openings)drawBreachFlow(body,i,opening);
  }
  for(let i=body.start;i<body.end;i++)if(sections[i].fire>.04){
    const power=sections[i].fire, x=centerOf(i), flicker=.8+Math.sin(simTime*12+i*3)*.2;
    ellipse(x,-60-power*5,3+power*4,5+power*6,'#ff762477',-.18);
    ellipse(x,-62-power*5,1.3+power*2,3+power*4,'#ffe79ac9',-.14);
    if(power>.3)ellipse(x-4,-75-power*7,4+power*5,6+power*5,'#71808a40',-.1);
  }
  ctx.restore();
}

function drawIceberg(ice) {
  ctx.save();
  ctx.translate(ice.x, waterAt(ice.x));
  ctx.scale(ice.size, ice.size);
  const silhouette = [[-.69, .06], [-.52, -.2], [-.33, -.32], [-.14, -.69], [.08, -.58], [.21, -.39], [.37, -.42], [.65, .01], [.57, .36], [.35, .63], [-.12, .7], [-.53, .5]];
  pathFill(silhouette, '#75a4aa', '#bfe3dc', .018);
  pathFill([[-.69, .06], [-.52, -.2], [-.33, -.32], [-.14, -.69], [-.02, -.29], [-.27, .04]], '#c0ded7');
  pathFill([[-.14, -.69], [.08, -.58], [.21, -.39], [.37, -.42], [.65, .01], [.21, -.06], [-.02, -.29]], '#86b9be');
  pathFill([[-.52, -.2], [-.2, -.23], [-.14, -.69], [-.33, -.32]], '#e2efdd');
  pathFill([[-.27, .04], [-.02, -.29], [.21, -.06], [.35, .63], [-.12, .7], [-.53, .5]], '#5b929f');
  pathFill([[.21, -.06], [.65, .01], [.57, .36], [.35, .63]], '#427b8c');
  ctx.restore();
}

function drawWaterline(left, right) {
  for (let layer = 0; layer < 2; layer++) {
    ctx.beginPath();
    ctx.moveTo(left, waterAt(left) + layer * 4);
    for (let x = left + 5; x < right + 5; x += 5) ctx.lineTo(x, waterAt(x) + layer * 4 + Math.sin(x / 37 + simTime) * layer);
    ctx.lineWidth = layer === 0 ? 1.36 : .62;
    ctx.strokeStyle = layer === 0 ? `${sceneColors[lightMode].horizon}9f` : '#89c6d450';
    ctx.stroke();
  }
}

function drawParticles() {
  for (const p of particles) {
    ctx.globalAlpha = p.life / p.max;
    if (p.kind === 'smoke') {
      const radius=p.size*(.8+(1-p.life/p.max)*2.8);
      ellipse(p.x,p.y,radius*1.3,radius,'#84939a48',-.2);
    } else if (p.kind === 'bubble') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * .75, 0, Math.PI * 2);
      ctx.strokeStyle = '#b7ede4';
      ctx.lineWidth = .72;
      ctx.stroke();
    } else if (p.kind === 'splash' || p.kind === 'drain') {
      ellipse(p.x, p.y, p.size * .54, p.size * 1.2, '#c1e6dfa9', -.3);
    } else {
      line(p.x, p.y, p.x + p.vx * .034, p.y + p.vy * .03, p.kind === 'repair' ? '#def299' : '#fac48b', p.size * .65);
    }
  }
  ctx.globalAlpha = 1;
}

function drawTarget() {
  const aim = keyboardAim ?? pointer;
  if (!aim) return;
  if (drag?.body) {
    ctx.setLineDash([4, 5]);
    line(drag.body.x, drag.body.y, aim.x, aim.y, '#e2eea7', 1.35 / zoom);
    ctx.setLineDash([]);
  }
  const tool = tools[selected][0];
  const boat = tool === 'boat' ? lifeboatAt(aim) : null;
  const usable = tool === 'boat' ? boat && boatCanLower(boat) : tool === 'ice' || tool === 'wave' || hitHull(aim);
  const radius = (7 + strength * 12) / zoom;
  ctx.beginPath();
  ctx.arc(aim.x, aim.y, radius, 0, Math.PI * 2);
  ctx.lineWidth = 1.2 / zoom;
  ctx.strokeStyle = usable ? '#edf5ab' : '#dce5dfa1';
  ctx.stroke();
  line(aim.x - radius - 5, aim.y, aim.x - radius + 4, aim.y, ctx.strokeStyle);
  line(aim.x + radius - 4, aim.y, aim.x + radius + 5, aim.y, ctx.strokeStyle);
  line(aim.x, aim.y - radius - 5, aim.x, aim.y - radius + 4, ctx.strokeStyle);
  line(aim.x, aim.y + radius - 4, aim.x, aim.y + radius + 5, ctx.strokeStyle);
}

function drawFrame(realDt) {
  const {focus} = hullSummary();
  const easing = 1 - Math.exp(-realDt * 4.5);
  cameraY = lerp(cameraY, cameraFollow ? clamp(focus.y - 72, 0, FLOOR - 45) : 0, easing);
  cameraX = lerp(cameraX, cameraFollow ? focus.x : 0, easing);
  if (!canvas.width || !canvas.height) return;
  if(overhead){drawOverhead();return;}
  ctx.setTransform(pixelRatio * scale, 0, 0, pixelRatio * scale, 0, 0);
  ctx.clearRect(0, 0, viewW + 1, viewH + 1);
  ctx.save();
  const shake = sceneShake > .01 ? Math.sin(simTime * 65) * sceneShake * 2.1 : 0;
  ctx.translate(viewW / 2 + shake, originY());
  ctx.scale(zoom, zoom);
  ctx.translate(-cameraX, -cameraY);
  const left = cameraX - viewW / (2 * zoom) - 9, right = cameraX + viewW / (2 * zoom) + 9;
  const top = cameraY - originY() / zoom - 10, bottom = cameraY + (viewH - originY()) / zoom + 10;
  const moonX = paintSky(left, right, top, bottom);
  const water = oceanShape(left, right, Math.max(bottom, 1));
  drawOcean(left, right, top, bottom, moonX, water);
  drawMarineLight(left, right, bottom, moonX, water);
  if (cameraY > 380) {
    const glow = ctx.createRadialGradient(cameraX, cameraY + 50, 15, cameraX, cameraY + 50, 530);
    glow.addColorStop(0, '#1b526862');
    glow.addColorStop(1, '#14334400');
    rect(left, top, right - left, bottom - top, glow);
  }
  for (const body of bodies) { drawReflection(body, water); drawWake(body, water); }
  for (const ice of icebergs) drawIceberg(ice);
  if (sections.some(section => section.hole > .025)) snapshotSceneUnderlay();
  for (const body of bodies) drawBody(body);
  drawEvacuation();
  ctx.save();
  ctx.clip(water);
  const tint = cutaway ? '#22628216' : gradient([[0, '#2c87923d'], [.20, '#155d785e'], [1, '#0d273b94']], -75, 950);
  rect(left, Math.max(-120, top), right - left, bottom - Math.max(-120, top), tint);
  ctx.restore();
  drawWaterline(left, right);
  drawParticles();
  drawWeatherEffects(left, right, top, bottom);
  drawTarget();
  ctx.restore();
  const vignette = ctx.createRadialGradient(viewW * .51, viewH * .44, viewW * .17, viewW * .51, viewH * .44, Math.hypot(viewW, viewH) * .60);
  vignette.addColorStop(0, '#06152400');
  vignette.addColorStop(1, '#06152485');
  rect(0, 0, viewW, viewH, vignette);
}
