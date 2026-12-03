// CLEAN THE PLANET - moteur de casse-briques réutilisable (4 niveaux + mur final)
const $=s=>document.querySelector(s);
const cv=$('#cv'),ctx=cv.getContext('2d'),W=960,H=560;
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
let paddle={x:W/2,w:120,h:14,y:H-34},ball={x:0,y:0,vx:0,vy:0,r:11,e:'🧴'};
let pollution={land:0,sea:0},pd=0,target=0,parts=[],keys={},last=0,fade=0;
let fallback={land:0,sea:0};

function lerp(a,b,t){return a+(b-a)*t}
function mix(c1,c2,t){const p=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const a=p(c1),b=p(c2);return'rgb('+a.map((v,i)=>Math.round(lerp(v,b[i],t))).join(',')+')';}

/* ---------- Mise en place d'un niveau ---------- */
function loadLevel(i){
  li=i;const L=LEVELS[i];lives=5;bricks=[];state='ready';pause=false;parts=[];
  const bw=(W-160)/L.cols,bh=56;
  for(let r=0;r<L.rows;r++)for(let c=0;c<L.cols;c++)
    bricks.push({x:80+c*bw,y:70+r*(bh+8),w:bw-8,h:bh,alive:true,
      e:L.mode==='wall'?['grass','dirt','stone'][r]:L.items[(r*3+c*2)%L.items.length],shake:Math.random()});
  total=left=bricks.length;
  // pollution de départ : niveaux 3/4 démarrent pollués, mur sans décor
  if(L.mode==='clean')pollution[L.env]=1;
  if(L.mode==='destroy')pollution[L.env]=0;
  pd=L.env==='wall'?0:pollution[L.env];target=pd;
  $('#hLevel').textContent=L.name;updateHud();
  resetBall();
  showOverlay(L.name+(L.mode==='wall'?'':''),
    L.mode==='destroy'?'Détruis toutes les briques. Amuse-toi !':
    L.mode==='clean'?'Ramasse tous les déchets avec ta balle recyclée ♻️':'Un dernier mur… Que cache-t-il ?',
    'Clique ou appuie sur Espace pour lancer',()=>{hideOverlay()});
  show('game');
}
function resetBall(){
  const L=LEVELS[li];paddle.x=W/2;ball.x=paddle.x;ball.y=paddle.y-ball.r-paddle.h/2;ball.vx=ball.vy=0;
  state='ready';newBallLook();
}
function newBallLook(){const b=LEVELS[li].balls;ball.e=b?b[Math.floor(Math.random()*b.length)]:'♻️';}
function launch(){
  if(state!=='ready'||pause)return;
  const s=LEVELS[li].speed;state='play';
  const a=-Math.PI/2+(Math.random()-.5)*.8;ball.vx=Math.cos(a)*s;ball.vy=Math.sin(a)*s;
}
function updateHud(){
  $('#hLives').textContent='❤️'.repeat(lives)+'🖤'.repeat(5-lives);
  $('#hBar').style.width=(100*(total-left)/total)+'%';
}

/* ---------- Overlay ---------- */
let ovAction=null;
function showOverlay(t,p,btn,fn,extra){
  const o=$('#ov');o.innerHTML='<h2>'+t+'</h2><p>'+p+'</p>'+(btn?'<button class="btn" id="ovBtn">'+btn+'</button>':'');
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
  pd+=(target-pd)*.04*dt;
  if(state==='ready'){ball.x=paddle.x;ball.y=paddle.y-ball.r-paddle.h/2;return;}
  if(state!=='play')return;
  ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
  if(ball.x<ball.r){ball.x=ball.r;ball.vx=Math.abs(ball.vx);}
  if(ball.x>W-ball.r){ball.x=W-ball.r;ball.vx=-Math.abs(ball.vx);}
  if(ball.y<ball.r){ball.y=ball.r;ball.vy=Math.abs(ball.vy);}
  // raquette
  if(ball.vy>0&&ball.y+ball.r>paddle.y-paddle.h/2&&ball.y<paddle.y+paddle.h&&Math.abs(ball.x-paddle.x)<paddle.w/2+ball.r){
    const k=(ball.x-paddle.x)/(paddle.w/2),s=Math.hypot(ball.vx,ball.vy),a=-Math.PI/2+k*1.0;
    ball.vx=Math.cos(a)*s;ball.vy=Math.sin(a)*s;ball.y=paddle.y-paddle.h/2-ball.r;
    if(!L.mode.startsWith('c'))newBallLook();
  }
  // briques
  for(const b of bricks){
    if(!b.alive)continue;
    const cx=Math.max(b.x,Math.min(ball.x,b.x+b.w)),cy=Math.max(b.y,Math.min(ball.y,b.y+b.h));
    const dx=ball.x-cx,dy=ball.y-cy;
    if(dx*dx+dy*dy<ball.r*ball.r){
      if(Math.abs(dx)>Math.abs(dy))ball.vx=dx>0?Math.abs(ball.vx):-Math.abs(ball.vx);
      else ball.vy=dy>0?Math.abs(ball.vy):-Math.abs(ball.vy);
      kill(b);break;
    }
  }
  // chute
  if(ball.y>H+20){
    lives--;updateHud();beep(160,.25,'triangle');
    if(lives<=0){state='over';showOverlay('Game Over','Tu as perdu tes 5 vies.','Recommencer le niveau',()=>loadLevel(li));}
    else resetBall();
  }
}
function kill(b){
  b.alive=false;left--;beep(520+Math.random()*120,.08,'triangle');
  const col=b.e==='grass'?'#4caf50':b.e==='dirt'?'#8d5a34':b.e==='stone'?'#8a8f96':'#ffffff';
  for(let i=0;i<10;i++)parts.push({x:b.x+b.w/2,y:b.y+b.h/2,vx:(Math.random()-.5)*7,vy:(Math.random()-.8)*6,life:1,c:col,s:4+Math.random()*6});
  const L=LEVELS[li];
  if(L.mode==='destroy')target=1-left/total;
  updateHud();
  if(left===0)finishLevel();
}

/* ---------- Fin de niveau ---------- */
function finishLevel(){
  const L=LEVELS[li];state='done';beep(660,.3);setTimeout(()=>beep(880,.4),180);
  if(L.mode==='destroy'){
    pollution[L.env]=1;target=1;
    setTimeout(()=>showOverlay(L.end[0],L.end[1],'Continuer',()=>{hideOverlay();next();}),1500);
  }else if(L.mode==='clean'){
    target=0;pollution[L.env]=0;      // animation de restauration
    setTimeout(()=>showOverlay(L.end[0],L.end[1],'Continuer',()=>{hideOverlay();next();}),3200);
  }else{                            // mur : explosion puis planète 3D
    bricks.forEach(b=>{for(let i=0;i<4;i++)parts.push({x:b.x+Math.random()*b.w,y:b.y+Math.random()*b.h,vx:(Math.random()-.5)*14,vy:(Math.random()-.7)*12,life:1.4,c:['#4caf50','#8d5a34','#8a8f96'][Math.floor(Math.random()*3)],s:6+Math.random()*10});});
    fade=1;setTimeout(()=>show('final'),1600);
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
  // coraux / algues décoratifs (se ternissent)
  for(let i=0;i<12;i++){const x=40+i*80;ctx.fillStyle=mix(['#ff6b8a','#ffa94d','#7ed957'][i%3],'#5a5f55',p);
    ctx.beginPath();ctx.ellipse(x,H-14,12,28+(i%3)*10,Math.sin(Date.now()/700+i)*.15,0,7);ctx.fill();}
}
function bgWall(){
  let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#16202b');g.addColorStop(1,'#0b1118');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function drawBrick(b,L){
  const sh=Math.sin(Date.now()/600+b.shake*9)*1.5;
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
function draw(){
  const L=LEVELS[li];
  if(L.env==='land')bgLand(pd);else if(L.env==='sea')bgSea(pd);else bgWall();
  bricks.forEach(b=>b.alive&&drawBrick(b,L));
  // raquette
  ctx.fillStyle='#e8f1ee';ctx.beginPath();ctx.roundRect(paddle.x-paddle.w/2,paddle.y-paddle.h/2,paddle.w,paddle.h,8);ctx.fill();
  ctx.strokeStyle='#2e9b3f';ctx.lineWidth=3;ctx.stroke();
  // balle
  if(state!=='done'||L.mode!=='wall'){
    if(L.balls){ctx.font='26px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ball.e,ball.x,ball.y);}
    else{ctx.fillStyle='#2e9b3f';ctx.beginPath();ctx.arc(ball.x,ball.y,ball.r+3,0,7);ctx.fill();
      ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.font='14px serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('♻️',ball.x,ball.y+1);}
  }
  // particules
  for(const p of parts){ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,p.s,p.s);}
  ctx.globalAlpha=1;
  if(fade>0){ctx.fillStyle='rgba(255,255,255,'+Math.max(0,fade-.4)+')';ctx.fillRect(0,0,W,H);}
}
function frame(t){
  const dt=Math.min(2,(t-last)/16.67||1);last=t;
  if(!pause&&$('#game').classList.contains('on')){
    step(dt);
    parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.25*dt;p.life-=.02*dt;});
    parts=parts.filter(p=>p.life>0);
    if(fade>0&&state==='done'&&li===4)fade=Math.min(1.6,fade+.012*dt);
    draw();
  }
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
