const seaRandom = seeded(14041912);
const skyWisps = Array.from({length: 53}, () => [seaRandom(), seaRandom(), seaRandom(), seaRandom()]);
const seaGrain = Array.from({length: 170}, () => [seaRandom(), seaRandom(), seaRandom()]);
const rainDrops = Array.from({length: 118}, () => [seaRandom(), seaRandom(), seaRandom()]);
const moonDetails = seaGrain.slice(0,38);
const cloudTexture = makeCloudTexture();
const cumulus = Array.from({length: 3}, (_,variant) => {
  const tile = document.createElement('canvas');
  tile.width = 400; tile.height = 145;
  const g = tile.getContext('2d'), random = seeded(1912 + variant);
  const grain=Array.from({length:4096},()=>random());
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
    const u=a*a*(3-2*a),v=b*b*(3-2*b);
    const at=(dx,dy)=>grain[((i+dx)&63)+64*((j+dy)&63)];
    return lerp(lerp(at(0,0),at(1,0),u),lerp(at(0,1),at(1,1),u),v);
  }
  const pixels=g.createImageData(400,145);
  for(let x=0;x<400;x++)for(let y=0;y<145;y++){
    const n=noise(x/40,y/35)*.5+noise(x/16,y/14)*.28+noise(x/6,y/6)*.15+noise(x/2,y/2)*.07;
    const envelope=Math.max(0,Math.sin(Math.PI*x/400))**.58;
    const top=105-envelope*(45+23*Math.sin(x*.035+variant)+22*Math.sin(x*.009));
    const bottom=106+envelope*(10+6*Math.sin(x*.025));
    const density=Math.min(y-top,bottom-y)+(n-.5)*49;
    const alpha=clamp(density/7,0,1);
    const shade=clamp(.95-.46*(y-top)/Math.max(1,bottom-top)+(n-.5)*1.4,0,1);
    const i=(y*400+x)*4;
    pixels.data[i]=166+88*shade; pixels.data[i+1]=201+53*shade;
    pixels.data[i+2]=226+29*shade; pixels.data[i+3]=255*alpha*clamp(envelope*3,0,1);
  }
  g.putImageData(pixels,0,0);
  return tile;
});
const sceneColors = {
  night: {sky: ['#080e20', '#10283d', '#20465b', '#5d7889'], halo: '#89b9e077', light: '#e7ecdb', water: ['#316682', '#0e425f', '#102a42', '#030b17'], horizon: '#b2d6e4'},
  dawn: {sky: ['#171a35', '#35435f', '#845b69', '#e7a778'], halo: '#ffaf6d9c', light: '#ffdfa8', water: ['#7d727e', '#3f566d', '#1a2e46', '#080e1c'], horizon: '#ffe0ac'},
  day: {sky: ['#258ed5', '#49adeb', '#7ac7f2', '#abdff7'], halo: '#fff5caa1', light: '#fff6d4', water: ['#1588c5', '#08629b', '#06416c', '#051b32'], horizon: '#e4f8f1'}
};

function makeCloudTexture() {
  const texture = document.createElement('canvas');
  texture.width = 480;
  texture.height = 180;
  const paint = texture.getContext('2d');
  const pixels = paint.createImageData(texture.width,texture.height);
  const hash = (x,y) => {
    const n = Math.imul(x+21,374761393) ^ Math.imul(y+47,668265263);
    return (Math.imul(n ^ (n >>> 13),1274126177) >>> 0) / 4294967295;
  };
  const sample = (x,y) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    const rx = x-ix, ry = y-iy;
    const u = rx*rx*(3-2*rx), v = ry*ry*(3-2*ry);
    return lerp(lerp(hash(ix,iy),hash(ix+1,iy),u),lerp(hash(ix,iy+1),hash(ix+1,iy+1),u),v);
  };
  for (let y=0;y<texture.height;y++) for (let x=0;x<texture.width;x++) {
    const u=x/texture.width, v=y/texture.height;
    const layers = sample(u*8,v*5)*.56 + sample(u*19,v*12)*.30 + sample(u*42,v*27)*.14;
    const mass = clamp((layers-.38)*2.34,0,1);
    const edge = Math.sin(v*Math.PI)**.82;
    const p = (y*texture.width+x)*4;
    pixels.data[p] = 143 + mass*44;
    pixels.data[p+1] = 173 + mass*33;
    pixels.data[p+2] = 193 + mass*34;
    pixels.data[p+3] = mass*edge*166;
  }
  paint.putImageData(pixels,0,0);
  return texture;
}

function paintSky(left, right, top, bottom) {
  const {sky, halo, light} = sceneColors[lightMode];
  const width = right - left;
  const h = Math.min(640, Math.max(170, -top));
  const storm = weatherMode === 'storm';
  const fog = weatherMode === 'fog';
  const palette = storm ? ['#080e1e','#162438','#3e4d62','#69727b'] : sky;
  rect(left, top, width, bottom - top, gradient(palette.map((color, i) => [[0,.44,.78,1][i],color]), -h, 14));
  if (top > 0) return left + width * .78;
  const x = left + width * .81;
  const y = -h * (lightMode === 'dawn' ? .23 : .68);
  if (!storm && !fog) {
    const radius = lightMode === 'night' ? 147 : 210;
    const glow = ctx.createRadialGradient(x, y, 6, x, y, radius);
    glow.addColorStop(0, halo);
    glow.addColorStop(.23, `${light}32`);
    glow.addColorStop(1, `${light}00`);
    rect(x-radius,y-radius,radius*2,radius*2,glow);
  }
  if (lightMode === 'night' && !storm) {
    for (const [px,py,size,brightness] of stars) {
      const opacity = (.19 + brightness * .71) * (.22 + py * .78) * (fog ? .29 : 1);
      ellipse(left + px * width, -h * (py * .88 + .08), .39 + size * .67, .39 + size * .67, `rgba(203,225,245,${opacity})`);
    }
  }
  if (!storm && !fog) {
    ellipse(x,y, lightMode === 'night' ? 20 : 26, lightMode === 'night' ? 20 : 26, light);
    if (lightMode === 'night') {
      ctx.save();
      ctx.beginPath(); ctx.arc(x,y,20,0,Math.PI*2); ctx.clip();
      for (const [a,b,size] of moonDetails) ellipse(x-20+a*40,y-20+b*40,1+size*6,1+size*3,`rgba(99,124,139,${.05+size*.17})`,.7);
      ellipse(x-7,y+3,8,5,'#829aa636',-.6);
      ctx.restore();
    }
  }
  ctx.save();
  ctx.globalAlpha = storm ? .85 : lightMode === 'day' ? .61 : .35;
  ctx.drawImage(cloudTexture,left - ((simTime * 1.6) % 70),-h*.94,width+72,h*.95);
  ctx.restore();
  if(lightMode==='day' && !storm && !fog){
    const drift=(simTime*.0008)%1;
    for(const [i,offset,height,size] of [[0,.04,.64,.36],[1,.60,.99,.48],[2,.39,.45,.25]]){
      const w=width*size, px=left+((offset+drift)%1)*width;
      for(const start of [px-width,px])ctx.drawImage(cumulus[i],start,-h*height,w,w*.34);
    }
  }
  for (const [a,b,c,d] of skyWisps) {
    const px = left + ((a + simTime * (storm ? .005 : .0008)) % 1) * width;
    const py = -h * (storm ? b * .76 : b * b * .73) - 2;
    const wide = 24 + c * (storm ? 310 : 210);
    const tall = storm ? 5 + c * (9 + b * 17) : 1.2 + b * (5 + c*8);
    const cloud = ctx.createRadialGradient(px,py,0,px,py,wide);
    const alpha = storm ? .12 : lightMode === 'day' ? .08 + d*.15 : .025 + d*.09;
    const rgb = storm ? (d > .4 ? '76,91,108' : '6,12,24') : lightMode === 'day' ? '237,246,246' : lightMode === 'dawn' ? '240,163,133' : '130,161,181';
    cloud.addColorStop(0, `rgba(${rgb},${alpha})`);
    cloud.addColorStop(1, `rgba(${rgb},0)`);
    ellipse(px,py,wide,tall,cloud,-.028);
  }
  const mist = gradient([[0,'#89adcc00'],[1,storm ? '#9eb7c23d' : lightMode === 'dawn' ? '#ffbb8552' : '#99c1d744']],-48,1);
  rect(left,-48,width,50,mist);
  return x;
}

function drawMarineLight(left, right, bottom, sunX, shape) {
  if (cameraY > 760) return;
  const {light, horizon} = sceneColors[lightMode];
  const width = right - left;
  const active = weatherMode !== 'storm' && weatherMode !== 'fog';
  ctx.save();
  ctx.clip(shape);
  if (active) {
    const shine = ctx.createRadialGradient(sunX, 0, 1, sunX, 0, 193);
    shine.addColorStop(0, `${light}4a`);
    shine.addColorStop(.4, `${light}13`);
    shine.addColorStop(1, `${light}00`);
    ellipse(sunX, 10, 185, 116, shine);
    for (const [a,b,c] of seaGrain) {
      const y = 3 + b*b * 147;
      const span = 10 + y * .76;
      const x = sunX + (a*2-1)*span + Math.sin(simTime*1.4 + b*46)*7;
      const len = 1 + c * (4 + y*.17);
      const fade = Math.round(clamp((1-b) * (12 + c*104), 0, 255)).toString(16).padStart(2,'0');
      line(x-len,y,x+len,y,`${horizon}${fade}`, c>.86 ? 1.32 : .83);
    }
  }
  if (active) for (let i=0;i<7;i++) {
    const x = sunX-143+i*30;
    const sway = Math.sin(simTime*.36+i)*16;
    ctx.save();
    ctx.translate(x,5);
    ctx.rotate(-.14+ sway*.008);
    ctx.scale(1,4.2);
    const ray = ctx.createRadialGradient(0,0,1,0,0,48);
    ray.addColorStop(0, `${light}18`);
    ray.addColorStop(1, `${light}00`);
    ellipse(0,0,48,48,ray);
    ctx.restore();
  }
  const haze = gradient([[0,'#afd6e326'],[.23,'#71b1d023'],[1,'#14416b00']],0,260);
  rect(left,-4,width,Math.min(bottom+4,266),haze);
  ctx.restore();
}

function drawWeatherEffects(left, right, top, bottom) {
  if (top > 30 || weatherMode === 'calm' || weatherMode === 'swell') return;
  const width = right - left;
  if (weatherMode === 'fog') {
    ctx.fillStyle = gradient([[0,'#a8bfd000'],[.56,'#9aafbd82'],[.76,'#adc9d070'],[1,'#91b2c200']],-155,45);
    ctx.fillRect(left,-155,width,200);
    return;
  }
  const height = -top + 30;
  for (const [a,b,c] of rainDrops) {
    const x = left + ((a + simTime * .037) % 1) * width;
    const y = top + ((b + simTime * (.32 + c*.25)) % 1) * height;
    line(x,y,x-4-c*6,y-10-c*14,`rgba(173,216,232,${.08+c*.28})`,.75+c*.65);
  }
  const cycle = simTime % 18.4;
  if (cycle > 15.6 && cycle < 15.81) rect(left,top,width,bottom-top,`rgba(202,227,254,${.27*(1-(cycle-15.6)/.21)})`);
}

function drawWake(body, shape) {
  const pace = Math.abs(body.vx);
  if (pace < 2 || body.y > 6 || body.end - body.start < TOTAL) return;
  const dir = body.vx > 0 ? -1 : 1;
  const tail = worldPoint(body, dir * 352, 20);
  ctx.save();
  ctx.clip(shape);
  for (let i=0;i<28;i++) {
    const t = (i/28 + simTime * .4) % 1;
    const x = tail.x + dir * t * (110 + pace * 4);
    const y = waterAt(x) + 3 + t*8;
    line(x,y,x+dir*(3+t*29),y+1.2,`rgba(201,229,226,${(1-t)*.38})`,1.15);
  }
  ctx.restore();
}

function drawHullTexture() {
  const vessel=shipId;
  const traditional=['titanic','olympic','britannic','carpathia','lusitania','mauretania'].includes(vessel);
  const plateColor=vessel==='britannic'?'#777c714c':'#9eacb140';
  const plateSpacing=vessel==='carpathia'?46:34;
  for(let row=0;row<8;row++){
    const y=-25+row*10.4;
    line(-382,y,-369,y+1,plateColor,.65);
    line(-369,y+1,366,y+1,plateColor,.68);
    line(366,y+1,382,y,plateColor,.65);
    line(-382,y+2,382,y+2,'#121b1f26',.48);
    const stagger=row%2?17:0;
    for(let x=-354+stagger;x<364;x+=plateSpacing){
      line(x,y+2,x,y+10.2,vessel==='britannic'?'#6a71635c':'#090f1680',.7);
      ellipse(x+1.6,y+3,.52,.52,'#d7c8a05b');
      ellipse(x+1.6,y+8.9,.52,.52,'#050b116e');
    }
  }
  // Hull openings follow the paint scheme and get smaller towards the fine ends.
  const lamps=lightsWorking()&&lightMode!=='day';
  const portholeRows=vessel==='carpathia'?1:(traditional?2:1);
  for(let row=0;row<portholeRows;row++){
    const y=traditional?-12+row*13:-11+row*12;
    for(let x=-333+(row?9:0);x<345;x+=vessel==='carpathia'?19:vessel==='britannic'?16:14.5){
      const taper=Math.abs(x)/384;
      if(taper>.85 && (x%3)>0)continue;
      const radius=traditional?1.55:1.75;
      const glowing=lamps&&((Math.floor((x+420)/21)+row*3)%7<2);
      if(vessel==='normandie'||vessel==='queenmary'){
        rect(x-2.7,y-1.1,5.4,2.4,glowing?'#ffd896':'#080f17');
        rect(x-2.1,y-.8,4.2,.7,glowing?'#fff0c4':'#c7d1cb66');
      }else{
        ellipse(x,y,radius+1,radius+1,'#b9b1a2');
        ellipse(x,y,radius,radius,glowing?'#ffd896':'#09131d');
        ellipse(x-.45,y-.45,.47,.42,'#e2d5be7d');
      }
    }
  }
  // Strong keel bands and the pale boot topping visible at the waterline.
  for(const [y,color,width] of [[-30,'#f1dfb8ad',1.25],[-27,'#87785f7c',.72],[14,'#dc86626f',1.15],[17,'#5d31365d',.8],[45,'#d19a7054',.9]]){
    line(-375,y,375,y,color,width);
  }
  // Fine anchor sockets near the stem.
  for(const x of [-354,350]){
    ellipse(x,-27,4.2,2.3,'#101820');
    ellipse(x,-27,2.5,1.3,'#67736f');
    line(x-2,-30,x+1,-25,'#d1c7ac',.75);
  }
  for(const [a,b,c] of seaGrain){
    const x=-383+a*766,y=-30+b*88;
    line(x,y,x+(1+c*7),y+.39,y>11?'#ff9a6130':'#acced249',c>.86?.73:.42);
  }
}

function drawDeckCraft(x, y, width, height, isCarpathia) {
  const lit = lightsWorking() && lightMode !== 'day';
  line(x+2,y+height,x+width-2,y+height,'#253642b0',1.35);
  for (let n=x+5;n<x+width-5;n+=8) {
    const px = n+1;
    if (height >= 17) line(px,y+height*.62,px,y+height-.9,'#78837daf',.66);
    if (lit && height > 13 && Math.floor(px)%7 < 5) {
      ellipse(px,y+7,4.8,4.4,'#ffd59023');
      rect(px-1,y+5.8,2,1.8,'#ffe2aa');
    }
  }
  if (isCarpathia && height > 15) line(x,y+2,x+width,y+2,'#d2c595',.7);
}

function drawPropulsion(body) {
  if (body.start !== 0 || cutaway) return;
  const running = generatorOK && throttle !== 0 && body.end === TOTAL && !body.sinking;
  const phasing = running ? Math.sin(simTime*15*throttle)*.78 : .76;
  pathFill([[-338,41],[-317,47],[-315,61],[-327,66],[-337,60]],'#653b36','#b47761',1);
  line(-342,47,-317,49,'#a2775b',3.2);
  for (const turn of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) {
    const a = turn + phasing;
    const px = -343 + Math.cos(a)*4.3;
    const py = 49 + Math.sin(a)*7;
    ellipse(px,py,2.2,4.2,'#9d7751',-a);
  }
  ellipse(-343,49,2.8,2.9,'#bc9864');
}
