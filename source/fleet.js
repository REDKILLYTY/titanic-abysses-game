let overhead = false;
const profiles = {
  titanic: {name:'RMS Titanic',year:1912, family:'olympic', stacks:[-141,-51,39,129], beam:41, tiers:[272,247,224,199], color:'#d7a55d', slope:13, mast:286, stability:1},
  carpathia: {name:'RMS Carpathia',year:1903,family:'cargo', stacks:[12],beam:43,tiers:[275,205,165],color:'#ad5144',slope:12,mast:280,stability:.94},
  britannic: {name:'HMHS Britannic',year:1915,family:'olympic',stacks:[-141,-51,39,129],beam:43,tiers:[278,252,226,202],color:'#dcbd73',slope:13,mast:286,stability:1.13},
  lusitania: {name:'RMS Lusitania',year:1907,family:'cunard',stacks:[-145,-55,35,125],beam:43,tiers:[260,225,201,168],color:'#be5947',slope:10,mast:262,stability:.94},
  mauretania: {name:'RMS Mauretania',year:1907,family:'cunard',stacks:[-150,-63,26,115],beam:43,tiers:[274,240,185,152],color:'#bb513d',slope:15,mast:279,stability:.98},
  olympic: {name:'RMS Olympic',year:1911,family:'olympic',stacks:[-141,-51,39,129],beam:41,tiers:[271,248,226,196],color:'#d3a05a',slope:13,mast:285,stability:1.02},
  normandie: {name:'Normandie',year:1935,family:'streamline',stacks:[-120,-5,110],beam:45,tiers:[311,278,246,210,165],color:'#ce553e',slope:10,mast:235,stability:1.19},
  queenmary: {name:'RMS Queen Mary',year:1936,family:'royal',stacks:[-133,-10,116],beam:43,tiers:[297,267,239,199,145],color:'#b94d3d',slope:16,mast:256,stability:1.17}
};
for (const [id,p] of Object.entries(profiles)) {
  const liner = p.family === 'olympic';
  ships[id] ??= {name:p.name,zoom:liner ? 1 : p.year>1930 ? 1.08 : .95,
    widths:liner ? [...ships.titanic.widths] : p.family==='cunard' ? [35,46,56,54,58,60,72,80,69,64,55,52,46,38] : [36,44,46,51,54,58,59,64,66,66,60,57,56,49,43,37,31]};
  evacuationLayouts[id] ??= {stations:liner ? [-190,-157,-124,-91,75,108,141,174] : [-185,-145,-105,-65,65,105,145,185],y:liner?-78:-80,seats:6};
}
function installFleet(){
  $('fleet').replaceChildren(...Object.entries(profiles).map(([id,p])=>new Option(p.name+' · '+p.year,id)));
  $('fleet').onchange=()=>selectShip($('fleet').value);
  $('above').onclick=()=>{overhead=true; if(cutaway) toggleCutaway(); syncViews();};
  $('exterior').addEventListener('click',()=>{overhead=false;syncViews();});
}
function syncViews(){
  $('above').setAttribute('aria-pressed',String(overhead));
  $('exterior').setAttribute('aria-pressed',String(!overhead&&!cutaway));
}
function updateHeel(body,dt) {
  const p=profiles[shipId];
  let imbalance=0, freeWater=0;
  for(let i=body.start;i<body.end;i++){
    const s=sections[i], weight=(boundary(i+1)-boundary(i))/(boundary(body.end)-boundary(body.start));
    const entering=Math.max(0,s.water-(s.lastVolume??0));
    s.offset=clamp((s.offset??0)*Math.exp(-dt*(doorsClosed?.012:.075))+entering*(s.side??.65),-s.water,s.water);
    s.lastVolume=s.water;
    imbalance+=weight*s.offset;
    freeWater+=weight*4*s.water*(1-s.water);
  }
  const swell=weatherProfiles[weatherMode].swell/44;
  const drive=imbalance*3.4+swell*.18*Math.sin(simTime*1.08+body.x/135);
  const righting=p.stability*(1-.48*freeWater);
  body.rollRate=(body.rollRate??0)+(drive-righting*Math.sin(body.roll??0)*2.8-(body.rollRate??0)*.93)*dt;
  body.roll=clamp((body.roll??0)+body.rollRate*dt,-1.15,1.15);
}
function customDeck(){
  const p=profiles[shipId], modern=p.year>1930;
  drawMast(-p.mast,modern?-135:-167,-38,false);
  drawMast(p.mast,modern?-164:-189,-38,true);
  const roof=-32-p.tiers.length*12;
  for(const [i,x] of p.stacks.entries()){
    const width=modern?(shipId==='normandie'?48-i*3:43):31;
    const top=shipId==='normandie' ? -164+i*6 : modern?-151: -148+(shipId==='mauretania'?-8:0);
    const rake=p.slope;
    pathFill([[x-width/2,roof],[x-width/2-rake,top],[x+width/2-rake,top],[x+width/2,roof]],p.color,'#4e4c47',1);
    pathFill([[x-width/2-rake,top],[x+width/2-rake,top],[x+width/2-rake+2,top+10],[x-width/2-rake+2,top+10]],shipId==='britannic'?'#e4c780':'#172127');
    line(x-width/2-rake+4,top+12,x+width/2-rake-3,top+12,'#f1dfb393',1);
    ellipse(x-rake,top,width/2,2.7,'#313738');
    if(p.family==='cunard')for(const y of [top+22,top+31])line(x-width/2-rake+5,y,x+width/2-rake+5,y,'#432d29',1.8);
    if(shipId==='normandie')line(x-width/2,roof-4,x+width/2,roof-4,'#e1d5bc',1.1);
  }
  for(const [i,half] of p.tiers.entries()){
    const y=-44-i*12,shift=modern?i*4:0;
    const back=-half+shift,front=half+shift;
    const surface=modern?'#e7e1d0':shipId==='britannic'?'#e4e0ce':'#ede1c5';
    pathFill([[back,y+12],[back+(modern?10:1),y],[front-3,y],[front,y+12]],gradient([[0,surface],[.56,'#d7d0bc'],[1,'#a4a69e']],y,y+12));
    line(back,y+1,front,y+1,'#fff0ce',1.2);
    line(back+3,y+11,front-3,y+11,'#767a7469',.8);
    const openDeck=(shipId==='olympic'&&i===2)||(shipId==='titanic'&&i===2);
    for(let x=back+10;x<front-7;x+=modern?13:9){
      if(openDeck){
        rect(x,y+3,modern?7:4,7,'#263944');
        line(x-1,y+2,x+7,y+2,'#f1dbab',.8);
      }else{
        const w=modern?7:(shipId==='carpathia'?4:4.7);
        rect(x,y+3,w,7,'#59615c');
        rect(x+.7,y+3.4,w-1.4,5.3,lightsWorking()?'#e3bd7d':'#344853');
        rect(x+1,y+3.8,Math.max(1,w-2),.9,'#fff0bb8f');
      }
    }
    for(const x of [back+2,front-3])line(x,y+3,x,y+10,'#8e866f',.75);
  }
  const front=p.tiers.at(-1), lower=-32, upper=-32-p.tiers.length*12;
  // Bridge wings and the distinctive glazed bridge front.
  rect(front-37,upper-12,72,10,shipId==='normandie'?'#d8d0bb':'#ddd8c7');
  rect(front-34,upper-10,63,5,'#54646a');
  for(let x=front-31;x<front+27;x+=5){
    rect(x,upper-9,3.2,3.2,'#b5d5d4');
    line(x,upper-12,x,upper-4,'#b7b9aa78',.6);
  }
  rect(front+27,upper-15,7,18,'#d9d4c3');
  rect(front+32,upper-15,9,4,'#fff0d4');
  if(shipId==='normandie'){
    for(let i=0;i<5;i++){
      const y=upper-8+i*2.7,shrink=i*2.4;
      line(front-19+shrink,y,front+20-shrink,y,'#d9d3c4',1.6);
    }
    for(let x=-218;x<-146;x+=8)rect(x,-49,5,9,'#344654');
    rect(-215,-57,75,3,'#d6c6a9');
  }
  if(shipId==='queenmary'){
    for(let j=0;j<4;j++)rect(-294+j*12,-44-j*6,37,5,'#ecdfc0');
    for(let x=-187;x<145;x+=16){rect(x,-64,9,6,'#293a42');rect(x+1,-63,3,3,'#d1c5aa');}
  }
  if(shipId==='carpathia'){
    // Cargo derricks, guys and winch housings around the single funnel.
    for(const [x,tip] of [[-278,-164],[-181,-178],[153,-181],[286,-163]]){
      line(x,-43,x+6,tip,'#896d4a',2);
      line(x+6,tip,x+27,tip+5,'#a58a61',1);
      line(x+24,tip+5,x+24,-47,'#77796c',.75);
      rect(x-8,-53,18,8,'#565b56');
      rect(x-6,-51,14,2,'#d0bc91');
    }
    for(const x of [-243,-128,117,242])rect(x,-53,12,7,'#d3c4a4');
  }
  if(shipId==='britannic'){
    for(const x of [-182,-135,96,143]){
      line(x,-80,x,-107,'#ced2c5',3);
      line(x,-107,x+14,-98,'#ced2c5',2);
      line(x+14,-98,x+26,-99,'#d6d3c6',1);
    }
    for(let x=-235;x<240;x+=14)rect(x,-50,3,6,'#b7af9c');
  }
  if(shipId==='lusitania'||shipId==='mauretania'){
    // Ventilators and bridge awnings characteristic of the fast Cunard liners.
    for(const x of [-265,-211,-157,-21,81,197,256]){
      ellipse(x,-51,4.4,5,'#94866d');
      line(x,-55,x+4,-62,'#ddd1b3',1.2);
      ellipse(x+4,-62,2,1.3,'#766c59');
    }
  }
  drawLifeboats();
  for(const x of [-355,355]){
    const y=x<0?-49:-48;
    line(x,y,x+12,y-3,'#c5ad7f',1.1);
    ellipse(x+12,y-3,2,1.5,'#ddd0ae');
  }
  // Slim promenades, with separated boat stations visible along the upper deck.
  for(const [start,end,y] of [[-350,-205,-52],[-181,181,-88],[207,347,-44]]){
    line(start,y,end,y,'#857f70',.7);
    line(start,y-2,end,y-2,'#f4e3bf',1);
    for(let x=start+3;x<end;x+=7)line(x,y-2,x,y,'#676d66',.55);
  }
}

function drawLifeboats(){
  // Carpathia boats are rendered from the evacuation stations so each one
  // can lower away from its own visible davits.
  if(shipId==='carpathia')return;
  const layouts={
    titanic:[-350,-323,-296,-267,-238,-207,-185,-97,-70,-43,-16,11,166,193,220,247,276,305,333,355],
    olympic:[-351,-323,-295,-267,-239,-211,-185,-98,-70,-42,-14,14,168,196,224,252,280,308,334,355],
    britannic:[-350,-323,-296,-267,-238,-207,-185,-97,-70,-43,-16,11,166,193,220,247,276,305,333,355],
    lusitania:[-350,-320,-290,-260,-230,-200,-170,-95,-65,-35,-5,25,165,195,225,255,285,315,340,360],
    mauretania:[-350,-320,-290,-260,-230,-200,-170,-95,-65,-35,-5,25,165,195,225,255,285,315,340,360],
    normandie:[-355,-324,-293,-262,-231,-200,-169,-98,-67,-36,-5,26,158,189,220,251,282,313,342,360],
    queenmary:[-355,-324,-293,-262,-231,-200,-169,-98,-67,-36,-5,26,158,189,220,251,282,313,342,360],
    carpathia:[-348,-309,-269,-226,-181,-100,-58,22,125,179,238,311,350]
  };
  const xs=(layouts[shipId]??layouts.titanic).filter(x=>!profiles[shipId].stacks.some(stack=>Math.abs(x-stack)<23));
  const carpathia=shipId==='carpathia';
  const baseY=shipId==='titanic'||shipId==='britannic'||shipId==='olympic'
    ? -108 : shipId==='carpathia' ? -99 : -37-profiles[shipId].tiers.length*12;
  for(let i=0;i<xs.length;i++){
    const x=xs[i],y=baseY+(i%3===1?2:0),w=carpathia?9:10;
    ctx.beginPath();ctx.moveTo(x-w,y+2);ctx.quadraticCurveTo(x-w*.75,y+5,x,y+5.4);ctx.quadraticCurveTo(x+w*.78,y+5,x+w,y+2);ctx.lineTo(x+w*.64,y);ctx.lineTo(x-w*.58,y);ctx.closePath();
    ctx.fillStyle=i%4===0?'#eadbbb':'#f0e2c4';ctx.fill();
    ctx.lineWidth=.65;ctx.strokeStyle='#9c9078';ctx.stroke();
    line(x-w*.42,y+1,x+w*.42,y+1,'#a8754d',1);
    line(x-w*.64,y-1,x-w*.84,y-7,'#b4aa92',.6);
    line(x+w*.64,y-1,x+w*.84,y-7,'#b4aa92',.6);
    line(x-w*.84,y-7,x+w*.84,y-7,'#b4aa926b',.5);
    for(let n=-1;n<=1;n++)line(x+n*4,y,x+n*4,y+3,'#9b8c70',.4);
  }
  for(const x of xs.filter((_,i)=>i%2===0)){
    line(x-11,baseY-1,x-14,baseY+8,'#827765',.68);
    line(x+11,baseY-1,x+14,baseY+8,'#827765',.68);
  }
}

function drawCarpathiaDavits(){
  const {stations,y}=evacuationLayouts.carpathia;
  for(const x of stations){
    for(const side of [-1,1]){
      const footX=x+side*12,headX=x+side*18;
      const footY=y+18,headY=y-18;
      ctx.beginPath();
      ctx.moveTo(footX,footY);
      ctx.quadraticCurveTo(footX+side*3,y+4,headX,headY);
      ctx.lineTo(headX+side*2.2,headY+1.8);
      ctx.strokeStyle='#4d463a';ctx.lineWidth=2.15;ctx.stroke();
      line(footX+side*.7,footY-2,headX+side*.5,headY+3,'#d8c49b',.72);
      line(footX,footY-1,x+side*5,y+3,'#80725a',.8);
      rect(footX-2.5,footY-1,5,2.4,'#605b4e');
      ellipse(headX,headY,1.7,1.7,'#cdbb93');
    }
  }
}

function titanicDetail(){
  // Open promenade aft, enclosed windows forward.
  rect(-208,-60,394,7,'#394950');
  for(let x=-208;x<186;x+=8){rect(x,-60,1.5,7,'#e1d9c3');if(x>44)rect(x+2,-59,4,4,'#b6c9bf');}
  for(const x of [-258,259]){line(x,-34,x-2,-57,'#ba9e75',2);line(x-2,-54,x+29,-35,'#a8a895',1);}
  for(const [start,end,y] of [[-361,-273,-42],[265,368,-42],[-188,182,-77]]){
    for(let x=start;x<end;x+=5)line(x,y,x,y-4,'#716d60',.65);
    line(start,y-4,end,y-4,'#eee6cf',1);line(start,y-2,end,y-2,'#aaa899',.55);
  }
  ellipse(55,-89,7,4,'#b6c5b9');
  rect(-342,-48,32,3,'#d4c4a2');line(-337,-47,-337,-37,'#bfc5b2',1);line(-317,-47,-317,-37,'#bfc5b2',1);
  for(const x of [-102,-14,80]){rect(x,-86,4,8,'#c7bba1');ellipse(x+3,-87,4,2.4,'#d6c8a9');}
}
function planBeam(x){
  const u=x/HALF;
  return profiles[shipId].beam*Math.sqrt(Math.max(0,1-Math.pow(Math.abs(u),4)))*(u>.54?1-.92*(u-.54)/.46:1);
}
function planBoatY(b){return (b.index%2?1:-1)*(profiles[shipId].beam-5);}
function drawOverhead(){
  const p=profiles[shipId];
  const colors={
    titanic:['#172733','#e6dfc9','#ccb891'],olympic:['#1b2b35','#ded8c4','#c4b598'],
    britannic:['#ece7d7','#f4f0e2','#d5d0bf'],carpathia:['#293138','#aaa38e','#706958'],
    lusitania:['#1b2933','#e5ddc8','#c3ae8e'],mauretania:['#1b2933','#e8deca','#c2ad8b'],
    normandie:['#152835','#e1d8c6','#b9ac92'],queenmary:['#1c2934','#e5dece','#c6b59b']
  }[shipId];
  ctx.setTransform(pixelRatio*scale,0,0,pixelRatio*scale,0,0);
  rect(0,0,viewW,viewH,gradient([[0,'#1a5473'],[.46,'#24627a'],[1,'#0b263e']],0,viewH));
  for(const [a,b,c] of seaGrain){
    const x=(a*viewW+simTime*(2+c))%viewW;
    line(x,b*viewH,x+6+c*29,b*viewH-1,'#a6d9d830',.65+c*.4);
  }
  ctx.save();ctx.translate(viewW/2,viewH*.5);ctx.scale(zoom,zoom);ctx.translate(-cameraX,0);
  for(const ice of icebergs){ellipse(ice.x,-8,ice.size*.5,ice.size*.32,'#8cbcc4');ellipse(ice.x-6,-10,ice.size*.34,ice.size*.22,'#d1e4df');}
  for(const wave of waves){ctx.beginPath();ctx.ellipse(wave.x,0,wave.width,85,0,0,Math.PI*2);ctx.strokeStyle='#c5e5e960';ctx.stroke();}
  for(const body of bodies){
    const outline=new Path2D();
    for(let i=0;i<=128;i++){
      const x=-HALF+i*6;
      if(!i)outline.moveTo(x,-planBeam(x));else outline.lineTo(x,-planBeam(x));
    }
    for(let i=128;i>=0;i--){
      const x=-HALF+i*6;
      outline.lineTo(x,planBeam(x));
    }
    outline.closePath();
    ctx.save();ctx.translate(body.x,0);ctx.scale(Math.max(.09,Math.cos(body.angle)),Math.max(.45,Math.cos(body.roll??0)));ctx.translate(-midpoint(body),0);
    ctx.beginPath();ctx.rect(boundary(body.start),-80,boundary(body.end)-boundary(body.start),160);ctx.clip();
    ctx.globalAlpha=clamp(1-Math.max(0,body.y-10)/360,.16,1);
    ctx.fillStyle=colors[0];ctx.fill(outline);ctx.strokeStyle='#d5c9ad';ctx.lineWidth=1.5;ctx.stroke(outline);ctx.clip(outline);
    for(let y=-45;y<46;y+=3){
      line(-384,y,384,y,y>34?'#a667555d':'#89939b42',.58);
    }
    if(shipId==='britannic'){
      rect(-384,-3,768,4,'#28634e');
      for(const x of [-282,-151,-20,111,242])rect(x-5,-16,10,3,'#b84c43');
    }
    for(const [n,t] of p.tiers.entries()){
      const breadth=p.beam*(.77-n*.095);
      const deckColor=n===0?colors[2]:colors[1];
      ctx.fillStyle=deckColor;
      ctx.beginPath();ctx.roundRect(-t,-breadth,t*2,breadth*2,p.year>1930?9:4);ctx.fill();
      line(-t+4,-breadth+2,t-4,-breadth+2,'#fff2d5b5',1);
      line(-t+4,breadth-2,t-4,breadth-2,'#776d5d8c',.75);
      for(const side of [-1,1]){
        const y=side*(breadth-3);
        for(let x=-t+7;x<t-5;x+=shipId==='normandie'||shipId==='queenmary'?11:8){
          const windowColor=lightsWorking()&&lightMode!=='day'&&Math.abs(x)%5<1?'#ffd88e':'#58625d';
          rect(x,y-1.1,shipId==='normandie'||shipId==='queenmary'?6:4,2.2,windowColor);
        }
      }
      if(p.family==='cargo'&&n===0){
        for(const x of [-268,-201,-130,150,218,285]){
          rect(x-19,-breadth*.63,38,breadth*1.26,'#786d59');
          line(x-16,-breadth*.57,x+16,-breadth*.57,'#c7af84',1);
        }
      }
    }
    const reach=p.tiers.at(-1), breadth=p.beam*.32;
    rect(-reach,-breadth,reach*2,breadth*2,colors[2]);
    for(let y=-breadth+2;y<breadth;y+=2.6)line(-reach,y,reach,y,'#f1e4c47a',.6);
    rect(reach-30,-p.beam*.66,20,p.beam*1.32,'#8a816e');
    rect(reach-22,-p.beam*.48,28,p.beam*.96,'#ddd6c3');
    for(let y=-p.beam*.43;y<p.beam*.45;y+=5){line(reach-20,y,reach+3,y,'#56646a',.9);}
    for(const x of p.stacks){
      const size=p.year>1930?12:9;
      ellipse(x+4,2,size+3,size*.72,'#665b4c');
      ellipse(x,0,size+2,size*.72,shipId==='normandie'?'#d44e3c':p.color);
      ellipse(x,0,size,size*.59,'#22292b');
      ellipse(x-2,-2,size*.63,size*.36,'#384144');
      line(x-size*.54,0,x+size*.54,0,'#8e918b82',.55);
    }
    const mastXs=shipId==='carpathia'?[-277,-176,148,285]:[-p.mast,p.mast];
    for(const x of mastXs){
      ellipse(x,0,4,4,'#69583e');line(x,-p.beam*.63,x,p.beam*.63,'#b29d77',1.25);
      for(const side of [-1,1])line(x,side*p.beam*.63,x+(x<0?22:-22),side*p.beam*.85,'#bac0b480',.7);
    }
    for(const x of [-307,290]){
      rect(x-17,-12,34,24,'#9e835e');rect(x-14,-9,28,18,'#c7b393');
    }
    if(shipId==='titanic'||shipId==='olympic'||shipId==='britannic'){
      for(const x of [-82,76]){rect(x-8,-6,16,12,'#879389');for(let j=-6;j<8;j+=4)line(x+j,-5,x+j,5,'#d7dcca');}
    }
    for(let i=body.start;i<body.end;i++)if(sections[i].water>.015){
      const y=sections[i].side<0?-p.beam:0;
      rect(boundary(i),y,boundary(i+1)-boundary(i),p.beam,'rgba(25,119,158,'+Math.min(.85,sections[i].water)+')');
    }
    for(const b of lifeboats){
      if(b.state==='ready'&&deckBody(b.x)===body){
        const x=b.x,side=b.index%2?1:-1,y=side*(p.beam-5);
        if(shipId==='carpathia'){
          line(x-18,y-side*4,x-13,y,'#b6a17b',1.1);
          line(x+18,y-side*4,x+13,y,'#b6a17b',1.1);
          ellipse(x-13,y,1.8,1.6,'#d7c6a1');
          ellipse(x+13,y,1.8,1.6,'#d7c6a1');
        }
        ellipse(x,y,10,3.8,'#f1e2c6');ellipse(x,y,7.4,2.35,'#aa8c65');
        line(x-7,y-1.4,x+7,y-1.4,'#f6ead3',.65);
      }
    }
    for(const person of passengers)if(person.state==='deck'&&deckBody(person.x)===body){
      ellipse(person.x,(person.id%2?1:-1)*(p.beam-10-person.lane),1.35,1.35,person.color);
    }
    ctx.restore();
  }
  for(const b of lifeboats)if(b.position&&(b.state==='afloat'||b.state==='lowering'))
    ellipse(b.position.x,planBoatY(b)*1.7,10,3.7,'#efdcba');
  ctx.restore();
}

function planPointer(px,py){
  const x=(px/scale-viewW/2)/zoom+cameraX, across=(py/scale-viewH*.5)/zoom;
  for(const body of bodies){const local=midpoint(body)+(x-body.x)/Math.max(.09,Math.cos(body.angle));
    if(local<boundary(body.start)||local>=boundary(body.end)||Math.abs(across)>planBeam(local)+3)continue;
    if(tools[selected]?.[0]==='boat'){const b=lifeboats.find(b=>b.state==='ready'&&Math.abs(b.x-local)<14&&Math.abs(across-planBoatY(b))<14);if(b)return davitPoint(b);}
    return {...worldPoint(body,local,22),side:across<0?-1:1};
  }
  return {x,y:-500};
}
