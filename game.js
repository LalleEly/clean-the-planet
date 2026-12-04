// CLEAN THE PLANET - moteur de casse-briques réutilisable (4 niveaux + mur final)
const $=s=>document.querySelector(s);
const cv=$('#cv'),ctx=cv.getContext('2d'),W=960,H=560;
const DPR=Math.min(2,window.devicePixelRatio||1);
cv.width=W*DPR;cv.height=H*DPR;                      // rendu net sur écrans HiDPI
const screens=['home','how','game','video','final'];
function show(id){screens.forEach(s=>$('#'+s).classList.toggle('on',s===id));
  id==='final'?Planet3D.start($('#c3d')):Planet3D.stop();}

/* ---------- Sons (très discrets) ---------- */
let ac;
function beep(f,d=.12,type='sine',v=.06){
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();
  const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);
  o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d);}catch(e){}
}

/* ---------- Configuration des niveaux ---------- */
const TRASH=['🧴','🥫','🛍️','💨','📦'];
const SEATRASH=['🧴','🥫','🛍️','🕸️','📦'];
const LEVELS=[
 {name:'Niveau 1',env:'land',mode:'destroy',items:['🌲','🌳','🦌','🐻','🦊','🐧','🌴'],cols:7,rows:3,balls:TRASH,speed:5.6,
  end:['Regarde ce qu\'il reste…','Les déchets ont recouvert la Terre. Les forêts ont disparu.']},
 {name:'Niveau 2',env:'sea',mode:'destroy',items:['🐟','🐢','🐬','🪸','🪼','⭐','🦀'],cols:7,rows:3,balls:SEATRASH,speed:5.9,
  end:['Regarde ce qu\'il reste…','Les déchets ont étouffé l\'océan. La vie marine a disparu.']},
 {name:'Niveau 3',env:'land',mode:'clean',items:['🧴','🥫','🛍️','🛞','📦'],cols:7,rows:3,speed:6.2,
  end:['La Terre respire à nouveau !','Chaque déchet ramassé compte.']},
 {name:'Niveau 4',env:'sea',mode:'clean',items:['🧴','🛍️','🥫','🕸️','🛞','📦'],cols:7,rows:3,speed:6.4,
  end:['L\'océan est vivant !','L\'eau est claire, les coraux ont retrouvé leurs couleurs.']},
 {name:'Le dernier mur',env:'wall',mode:'wall',cols:8,rows:3,speed:6.6}
];

/* ---------- État ---------- */
let li=0,lives=5,bricks=[],total=0,left=0,state='ready',pause=false;
let paddle={x:W/2,w:120,h:16,y:H-34,squash:0};
let balls=[];                                   // plusieurs balles possibles (bonus)
let pollution={land:0,sea:0},pd=0,target=0,keys={},last=0,fade=0;
/* effets visuels */
let parts=[],texts=[],shake=0,combo=0,intro=0,time=0;

function lerp(a,b,t){return a+(b-a)*t}
function mix(c1,c2,t){const p=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const a=p(c1),b=p(c2);return'rgb('+a.map((v,i)=>Math.round(lerp(v,b[i],t))).join(',')+')';}
const rand=(a,b)=>a+Math.random()*(b-a);

/* ---------- Mise en place d'un niveau ---------- */
function loadLevel(i){
  li=i;const L=LEVELS[i];lives=5;bricks=[];state='ready';pause=false;parts=[];texts=[];combo=0;shake=0;
  const bw=(W-160)/L.cols,bh=56;
  for(let r=0;r<L.rows;r++)for(let c=0;c<L.cols;c++)
    bricks.push({x:80+c*bw,y:70+r*(bh+8),w:bw-8,h:bh,alive:true,dying:-1,cracks:null,
      e:L.mode==='wall'?['grass','dirt','stone'][r]:L.items[(r*3+c*2)%L.items.length],shake:Math.random(),
      pop:0,delay:(r*L.cols+c)*.035});        // apparition en cascade
  total=left=bricks.length;
  // pollution de départ : niveaux 3/4 démarrent pollués, mur sans décor
  if(L.mode==='clean')pollution[L.env]=1;
  if(L.mode==='destroy')pollution[L.env]=0;
  pd=L.env==='wall'?0:pollution[L.env];target=pd;fade=0;intro=1;
  $('#hLevel').textContent=L.name;updateHud();
  resetBall();
  showOverlay(L.name,
    L.mode==='destroy'?'Détruis toutes les briques. Amuse-toi !':
    L.mode==='clean'?'Ramasse tous les déchets avec ta balle recyclée ♻️':'Un dernier mur… Que cache-t-il ?',
    'Clique ou appuie sur Espace pour lancer',()=>{hideOverlay()});
  show('game');
}
function newBall(){return{x:paddle.x,y:paddle.y-11-paddle.h/2,vx:0,vy:0,r:11,e:ballLook(),trail:[],spin:0};}
function resetBall(){paddle.x=W/2;balls=[newBall()];state='ready';combo=0;}
function ballLook(){const b=LEVELS[li].balls;return b?b[Math.floor(Math.random()*b.length)]:'♻️';}
function launch(){
  if(state!=='ready'||pause)return;
  const s=LEVELS[li].speed;state='play';
  const a=-Math.PI/2+(Math.random()-.5)*.8,b=balls[0];b.vx=Math.cos(a)*s;b.vy=Math.sin(a)*s;
  paddle.squash=1;
}
function updateHud(){
  $('#hLives').innerHTML='<i class="hrt"></i>'.repeat(lives)+'<i class="hrt off"></i>'.repeat(5-lives);
  $('#hBar').style.width=(100*(total-left)/total)+'%';
}

/* ---------- Overlay ---------- */
let ovAction=null;
function showOverlay(t,p,btn,fn,extra){
  const o=$('#ov');o.innerHTML='<div class="ovIn"><h2>'+t+'</h2><p>'+p+'</p>'+(extra||'')+(btn?'<button class="btn" id="ovBtn">'+btn+'</button>':'')+'</div>';
  o.classList.add('on');ovAction=fn;
  const b=$('#ovBtn');if(b)b.onclick=e=>{e.stopPropagation();fn&&fn();};
}
function hideOverlay(){$('#ov').classList.remove('on');ovAction=null;}

/* ---------- Mise à jour ---------- */
function step(dt){
  const L=LEVELS[li];
  // raquette clavier
  if(keys.ArrowLeft)paddle.x-=9*dt;if(keys.ArrowRight)paddle.x+=9*dt;
  paddle.x=Math.max(paddle.w/2,Math.min(W-paddle.w/2,paddle.x));
  paddle.squash=Math.max(0,paddle.squash-.08*dt);
  pd+=(target-pd)*.04*dt;
  if(state==='ready'){const b=balls[0];b.x=paddle.x;b.y=paddle.y-b.r-paddle.h/2;b.trail.length=0;return;}
  if(state!=='play')return;
  for(const b of balls)moveBall(b,dt,L);
  // chute : on retire les balles perdues
  balls=balls.filter(b=>b.y<=H+20);
  if(!balls.length){
    lives--;updateHud();beep(160,.25,'triangle');shake=10;flashHud();
    if(lives<=0){state='over';showOverlay('Game Over','Tu as perdu tes 5 vies.','Recommencer le niveau',()=>loadLevel(li));}
    else resetBall();
  }
}
function moveBall(ball,dt,L){
  // traînée
  ball.trail.push({x:ball.x,y:ball.y});if(ball.trail.length>14)ball.trail.shift();
  ball.spin+=ball.vx*.02*dt;
  // sous-pas pour éviter de traverser les briques à grande vitesse
  const n=Math.ceil(Math.hypot(ball.vx,ball.vy)*dt/6);
  for(let s=0;s<n;s++){
    ball.x+=ball.vx*dt/n;ball.y+=ball.vy*dt/n;
    if(ball.x<ball.r){ball.x=ball.r;ball.vx=Math.abs(ball.vx);wallHit(ball);}
    if(ball.x>W-ball.r){ball.x=W-ball.r;ball.vx=-Math.abs(ball.vx);wallHit(ball);}
    if(ball.y<ball.r){ball.y=ball.r;ball.vy=Math.abs(ball.vy);wallHit(ball);}
    // raquette
    if(ball.vy>0&&ball.y+ball.r>paddle.y-paddle.h/2&&ball.y<paddle.y+paddle.h&&Math.abs(ball.x-paddle.x)<paddle.w/2+ball.r){
      const k=(ball.x-paddle.x)/(paddle.w/2),sp=Math.hypot(ball.vx,ball.vy),a=-Math.PI/2+k*1.0;
      ball.vx=Math.cos(a)*sp;ball.vy=Math.sin(a)*sp;ball.y=paddle.y-paddle.h/2-ball.r;
      if(!L.mode.startsWith('c'))ball.e=ballLook();
      paddle.squash=1;combo=0;beep(300+Math.abs(k)*120,.06,'sine',.05);
      for(let i=0;i<6;i++)parts.push({x:ball.x,y:paddle.y-paddle.h/2,vx:rand(-2,2),vy:rand(-3,-1),life:1,decay:.05,c:'#bff7d0',s:rand(2,4),g:.1,t:'dot'});
    }
    // briques
    for(const b of bricks){
      if(!b.alive)continue;
      const cx=Math.max(b.x,Math.min(ball.x,b.x+b.w)),cy=Math.max(b.y,Math.min(ball.y,b.y+b.h));
      const dx=ball.x-cx,dy=ball.y-cy;
      if(dx*dx+dy*dy<ball.r*ball.r){
        if(Math.abs(dx)>Math.abs(dy))ball.vx=dx>0?Math.abs(ball.vx):-Math.abs(ball.vx);
        else ball.vy=dy>0?Math.abs(ball.vy):-Math.abs(ball.vy);
        kill(b,cx,cy);break;
      }
    }
  }
}
function wallHit(b){for(let i=0;i<3;i++)parts.push({x:b.x,y:b.y,vx:rand(-1.5,1.5),vy:rand(-1.5,1.5),life:.7,decay:.05,c:'#ffffff',s:2,g:0,t:'dot'});}
function flashHud(){const h=$('#hLives');h.classList.remove('hit');void h.offsetWidth;h.classList.add('hit');}

/* ---------- Brique touchée : fissure puis éclat ---------- */
function kill(b,ix,iy){
  b.alive=false;b.dying=0;left--;beep(520+Math.random()*120,.08,'triangle');
  b.ix=ix;b.iy=iy;b.cracks=makeCracks(b,ix,iy);
  combo++;shake=Math.max(shake,3+Math.min(combo,6)*.5);
  if(combo>=2)comboText(b.x+b.w/2,b.y+b.h/2);
  const L=LEVELS[li];
  if(L.mode==='destroy')target=1-left/total;
  updateHud();
  if(left===0)finishLevel();
}
function makeCracks(b,ix,iy){
  const out=[];
  for(let k=0;k<6;k++){
    const a=k/6*Math.PI*2+rand(-.4,.4);let x=ix,y=iy;const pts=[[x,y]];
    for(let j=0;j<4;j++){x+=Math.cos(a+rand(-.6,.6))*rand(8,18);y+=Math.sin(a+rand(-.6,.6))*rand(6,12);pts.push([x,y]);}
    out.push(pts);
  }
  return out;
}
function brickColor(b){
  if(b.e==='grass')return'#4caf50';if(b.e==='dirt')return'#8d5a34';if(b.e==='stone')return'#8a8f96';
  const L=LEVELS[li];return L.mode==='clean'?'#9aa39b':L.env==='sea'?'#5fd4ff':'#7ed957';
}
function shatter(b){
  const col=brickColor(b),cols=4,rows=2,sw=b.w/cols,shh=b.h/rows;
  for(let c=0;c<cols;c++)for(let r=0;r<rows;r++){         // éclats triangulaires
    const x=b.x+c*sw,y=b.y+r*shh,cx=x+sw/2,cy=y+shh/2,away=Math.atan2(cy-b.iy,cx-b.ix);
    for(const tri of [[[0,0],[sw,0],[0,shh]],[[sw,0],[sw,shh],[0,shh]]]){
      parts.push({x:cx,y:cy,vx:Math.cos(away)*rand(1.5,5),vy:Math.sin(away)*rand(1.5,4)-2,life:1,decay:rand(.018,.03),
        c:col,g:.28,t:'shard',rot:0,vr:rand(-.25,.25),pts:tri.map(([px,py])=>[px-sw/2,py-shh/2])});
    }
  }
  for(let i=0;i<14;i++)parts.push({x:b.ix,y:b.iy,vx:rand(-4,4),vy:rand(-5,2),life:1,decay:rand(.02,.04),c:i%3?col:'#ffffff',s:rand(2,5),g:.2,t:'dot'});
  if(LEVELS[li].mode!=='wall')parts.push({x:b.x+b.w/2,y:b.y+b.h/2,vx:rand(-1,1),vy:-2.2,life:1,decay:.022,g:.05,t:'emoji',e:b.e,rot:0,vr:rand(-.06,.06)});
}
const COMBO_WORDS={3:'Super !',5:'Génial !',8:'Incroyable !',12:'Légendaire !'};
function comboText(x,y){
  texts.push({x,y,t:'Combo x'+combo,sub:COMBO_WORDS[combo]||'',life:1,s:1+Math.min(combo,10)*.06});
  beep(700+combo*60,.07,'sine',.04);
}

/* ---------- Fin de niveau ---------- */
function finishLevel(){
  const L=LEVELS[li];state='done';beep(660,.3);setTimeout(()=>beep(880,.4),180);
  if(L.mode==='destroy'){
    pollution[L.env]=1;target=1;
    setTimeout(()=>showOverlay(L.end[0],L.end[1],'Continuer',()=>{hideOverlay();next();}),1500);
  }else if(L.mode==='clean'){
    target=0;pollution[L.env]=0;      // animation de restauration
    for(let i=0;i<60;i++)parts.push({x:rand(0,W),y:rand(H*.3,H),vx:rand(-.4,.4),vy:rand(-1.6,-.5),life:1,decay:rand(.006,.012),c:i%2?'#c8ffb0':'#fff7b0',s:rand(2,4),g:-.005,t:'glow'});
    setTimeout(()=>showOverlay(L.end[0],L.end[1],'Continuer',()=>{hideOverlay();next();}),3200);
  }else{                            // mur : explosion puis planète 3D
    bricks.forEach(b=>{for(let i=0;i<4;i++)parts.push({x:b.x+Math.random()*b.w,y:b.y+Math.random()*b.h,vx:(Math.random()-.5)*14,vy:(Math.random()-.7)*12,life:1.4,decay:.02,g:.25,t:'sq',c:['#4caf50','#8d5a34','#8a8f96'][Math.floor(Math.random()*3)],s:6+Math.random()*10});});
    shake=16;fade=1;setTimeout(()=>show('final'),1600);
  }
}
function next(){ if(li===1)show('video'); else loadLevel(li+1); }

/* ---------- Dessin ---------- */
function bgLand(p){
  let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,mix('#8fd3ff','#7b7266',p));g.addColorStop(1,mix('#e6f6ff','#b8a88e',p));
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.beginPath();ctx.arc(W/2,H+330,620,0,7);ctx.clip();
  ctx.fillStyle=mix('#2a8fd6','#4b5040',p);ctx.fillRect(0,0,W,H*2);
  const lands=[[300,260,200,60],[560,300,230,70],[760,280,140,50],[430,360,180,50]];
  lands.forEach(([x,y,w,h],i)=>{ctx.fillStyle=mix(i%2?'#3da34a':'#52b85a','#8a6a3c',p);
    ctx.beginPath();ctx.ellipse(x,y+50,w,h,0,0,7);ctx.fill();
    ctx.fillStyle=mix('#8c8f8a','#6f6256',p);ctx.beginPath();ctx.moveTo(x-40,y+40);ctx.lineTo(x,y-5);ctx.lineTo(x+40,y+40);ctx.fill();
    ctx.fillStyle=mix('#ffffff','#9a9288',p);ctx.beginPath();ctx.moveTo(x-12,y+10);ctx.lineTo(x,y-5);ctx.lineTo(x+12,y+10);ctx.fill();});
  ctx.fillStyle=mix('#f4fbff','#9b9484',p);ctx.fillRect(W/2-120,H-5,240,10);
  ctx.restore();
  ctx.fillStyle='rgba(60,50,40,'+(p*.28)+')';ctx.fillRect(0,0,W,H);   // brume de pollution
}
function bgSea(p){
  let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,mix('#43cfe8','#44503f',p));g.addColorStop(1,mix('#0a5d92','#161b17',p));
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(255,255,255,'+(.08*(1-p))+')';
  for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(100+i*200,0);ctx.lineTo(180+i*200,0);ctx.lineTo(60+i*200,H);ctx.lineTo(i*200-20,H);ctx.fill();}
  ctx.fillStyle=mix('#e8d59a','#5b5240',p);ctx.beginPath();ctx.ellipse(W/2,H+30,W*.7,70,0,0,7);ctx.fill();
  for(let i=0;i<12;i++){const x=40+i*80;ctx.fillStyle=mix(['#ff6b8a','#ffa94d','#7ed957'][i%3],'#5a5f55',p);
    ctx.beginPath();ctx.ellipse(x,H-14,12,28+(i%3)*10,Math.sin(time/700+i)*.15,0,7);ctx.fill();}
}
function bgWall(){
  let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#16202b');g.addColorStop(1,'#0b1118');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function drawBrick(b,L){
  const sh=Math.sin(time/600+b.shake*9)*1.5;
  if(L.mode==='wall'){
    ctx.fillStyle=b.e==='grass'?'#4fae3a':b.e==='dirt'?'#8d5a34':'#8a8f96';ctx.fillRect(b.x,b.y,b.w,b.h);
    if(b.e==='grass'){ctx.fillStyle='#6fcf4f';ctx.fillRect(b.x,b.y,b.w,14);}
    ctx.fillStyle='rgba(0,0,0,.18)';
    for(let i=0;i<6;i++)ctx.fillRect(b.x+((i*37+b.shake*50)%(b.w-8)),b.y+((i*23+b.shake*30)%(b.h-8)),8,8);
    ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=3;ctx.strokeRect(b.x,b.y,b.w,b.h);
    return;
  }
  ctx.fillStyle='rgba(255,255,255,.28)';ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,b.h,16);ctx.fill();
  ctx.font='38px serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(b.e,b.x+b.w/2,b.y+b.h/2+sh);
}
function drawBrickAnimated(b,L){
  // apparition en cascade au début du niveau
  const a=Math.min(1,Math.max(0,b.pop));
  if(b.dying<0&&a>=1){drawBrick(b,L);return;}
  ctx.save();
  const cx=b.x+b.w/2,cy=b.y+b.h/2;
  if(b.dying>=0){                                  // fissure : légère vibration + flash
    ctx.translate(cx+rand(-1.5,1.5),cy+rand(-1,1));ctx.translate(-cx,-cy);
    drawBrick(b,L);
    ctx.fillStyle='rgba(255,255,255,'+(.45*(1-b.dying))+')';ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,b.h,L.mode==='wall'?0:16);ctx.fill();
    ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,b.h,L.mode==='wall'?0:16);ctx.clip();
    ctx.strokeStyle='rgba(20,20,20,.85)';ctx.lineWidth=2;ctx.lineCap='round';
    const n=Math.ceil(b.dying*4);
    for(const pts of b.cracks){ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let j=1;j<=n&&j<pts.length;j++)ctx.lineTo(pts[j][0],pts[j][1]);ctx.stroke();}
  }else{
    const e=1-Math.pow(1-a,3),s=.6+.4*e+Math.sin(a*Math.PI)*.08;
    ctx.globalAlpha=a;ctx.translate(cx,cy);ctx.scale(s,s);ctx.translate(-cx,-cy);drawBrick(b,L);
  }
  ctx.restore();
}
function drawPaddle(){
  const s=paddle.squash,w=paddle.w*(1+s*.12),h=paddle.h*(1-s*.3),y=paddle.y+s*3;
  ctx.fillStyle='#e8f1ee';ctx.beginPath();ctx.roundRect(paddle.x-w/2,y-h/2,w,h,8);ctx.fill();
  ctx.strokeStyle='#2e9b3f';ctx.lineWidth=3;ctx.stroke();
}
function drawBall(b,L){
  // traînée
  const tc=L.balls?'255,255,255':'110,231,140';
  for(let i=0;i<b.trail.length;i++){const p=b.trail[i],k=i/b.trail.length;
    ctx.fillStyle='rgba('+tc+','+(k*.35)+')';ctx.beginPath();ctx.arc(p.x,p.y,b.r*k*.9,0,7);ctx.fill();}
  if(L.balls){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.spin);ctx.font='26px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(b.e,0,0);ctx.restore();}
  else{ctx.fillStyle='#2e9b3f';ctx.beginPath();ctx.arc(b.x,b.y,b.r+3,0,7);ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.font='14px serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('♻️',b.x,b.y+1);}
}
function drawParts(){
  for(const p of parts){
    ctx.globalAlpha=Math.max(0,Math.min(1,p.life));
    if(p.t==='shard'){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.c;ctx.beginPath();
      ctx.moveTo(p.pts[0][0],p.pts[0][1]);ctx.lineTo(p.pts[1][0],p.pts[1][1]);ctx.lineTo(p.pts[2][0],p.pts[2][1]);ctx.closePath();ctx.fill();
      ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=1;ctx.stroke();ctx.restore();}
    else if(p.t==='emoji'){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);const s=1+(1-p.life)*.6;ctx.scale(s,s);
      ctx.font='34px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.e,0,0);ctx.restore();}
    else if(p.t==='dot'||p.t==='glow'){ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,7);ctx.fill();}
    else{ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,p.s,p.s);}
  }
  ctx.globalAlpha=1;
}
function drawTexts(){
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const t of texts){
    const a=Math.min(1,t.life*2),pop=1+Math.max(0,(t.life-.85))*4;
    ctx.save();ctx.globalAlpha=a;ctx.translate(t.x,t.y);ctx.scale(t.s*pop,t.s*pop);
    ctx.font='900 26px Nunito, sans-serif';ctx.lineWidth=6;ctx.strokeStyle='rgba(10,30,20,.75)';ctx.strokeText(t.t,0,0);
    ctx.fillStyle='#fff36b';ctx.fillText(t.t,0,0);
    if(t.sub){ctx.font='900 16px Nunito, sans-serif';ctx.lineWidth=5;ctx.strokeText(t.sub,0,22);ctx.fillStyle='#ffffff';ctx.fillText(t.sub,0,22);}
    ctx.restore();
  }
}
function draw(){
  const L=LEVELS[li];
  ctx.setTransform(DPR,0,0,DPR,0,0);
  if(shake>.2)ctx.translate(rand(-shake,shake),rand(-shake,shake));   // secousse légère
  if(L.env==='land')bgLand(pd);else if(L.env==='sea')bgSea(pd);else bgWall();
  bricks.forEach(b=>(b.alive||b.dying>=0)&&drawBrickAnimated(b,L));
  drawPaddle();
  if(state!=='done'||L.mode!=='wall')balls.forEach(b=>drawBall(b,L));
  drawParts();drawTexts();
  if(intro>0){ctx.fillStyle='rgba(5,12,20,'+intro+')';ctx.fillRect(-20,-20,W+40,H+40);}
  if(fade>0){ctx.fillStyle='rgba(255,255,255,'+Math.max(0,fade-.4)+')';ctx.fillRect(-20,-20,W+40,H+40);}
}
function update(dt){
  step(dt);
  for(const b of bricks){
    if(b.pop<1)b.pop+= (b.delay>0?(b.delay-=dt/60,0):.07*dt);
    if(b.dying>=0){b.dying+=dt/7;if(b.dying>=1){b.dying=-1;shatter(b);}}
  }
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.g??.25)*dt;p.life-=(p.decay||.02)*dt;if(p.vr)p.rot+=p.vr*dt;}
  parts=parts.filter(p=>p.life>0);if(parts.length>700)parts.splice(0,parts.length-700);
  for(const t of texts){t.y-=.7*dt;t.life-=.018*dt;}texts=texts.filter(t=>t.life>0);
  shake*=Math.pow(.85,dt);intro=Math.max(0,intro-.03*dt);
  if(fade>0&&state==='done'&&li===4)fade=Math.min(1.6,fade+.012*dt);
}
function frame(t){
  const dt=Math.min(2,(t-last)/16.67||1);last=t;time=t;
  if(!pause&&$('#game').classList.contains('on')){update(dt);draw();}
  requestAnimationFrame(frame);
}

/* ---------- Commandes ---------- */
addEventListener('keydown',e=>{keys[e.key]=true;
  if(e.code==='Space'){e.preventDefault();$('#ov').classList.contains('on')?(ovAction&&ovAction()):launch();}
  if(e.key==='p'||e.key==='P')togglePause();});
addEventListener('keyup',e=>keys[e.key]=false);
function pointer(cx){const r=cv.getBoundingClientRect();paddle.x=(cx-r.left)/r.width*W;}
cv.addEventListener('mousemove',e=>pointer(e.clientX));
cv.addEventListener('touchmove',e=>{e.preventDefault();pointer(e.touches[0].clientX);},{passive:false});
cv.addEventListener('touchstart',e=>{pointer(e.touches[0].clientX);});
$('#game').addEventListener('click',()=>{ if(ovAction&&!$('#ovBtn'))ovAction(); else if($('#ov').classList.contains('on')&&ovAction&&LEVELS[li]&&state==='ready')ovAction(); else launch();});
$('#game').addEventListener('touchend',()=>{if(state==='ready'&&!$('#ov').classList.contains('on'))launch();});
function togglePause(){
  if(state==='over'||state==='done')return;
  pause=!pause;
  if(pause)showOverlay('Pause','La partie est en pause.','Reprendre',()=>{pause=false;hideOverlay();});
  else hideOverlay();
}
$('#hPause').onclick=e=>{e.stopPropagation();togglePause();};

/* ---------- Navigation ---------- */
$('#btnPlay').onclick=()=>loadLevel(0);
$('#btnHow').onclick=()=>show('how');
$('#btnStart').onclick=()=>loadLevel(0);
$('#btnVideoNext').onclick=()=>loadLevel(2);
$('#btnReplay').onclick=()=>{pollution={land:0,sea:0};loadLevel(0);};
$('#btnHome').onclick=()=>show('home');
requestAnimationFrame(frame);
