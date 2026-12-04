/*!
 * CLEAN THE PLANET — script autonome du jeu (v2)
 * -------------------------------------------------------------------------
 * Un seul fichier : il apporte ses styles, ses écrans, ses sons et sa
 * planète 3D. Rien d'autre à copier.
 *
 * UTILISATION MINIMALE
 *   <div id="jeu" style="width:100%;height:100vh"></div>
 *   <script src="clean-the-planet.js"></script>
 *   <script>CleanThePlanet.mount('#jeu');</script>
 *
 * OPTIONS (toutes facultatives)
 *   CleanThePlanet.mount('#jeu', {
 *     video: 'https://www.youtube.com/watch?v=XXXX',  // remplace VIDEO_URL
 *     onLevelComplete(info){ ... },                    // voir DEFI_PRINCIPAL
 *     onGameComplete(result){ ... }
 *   });
 *
 * Le jeu occupe 100 % de son conteneur : donne une taille au conteneur.
 * Tous les styles sont préfixés par « .ctp » : ils ne touchent pas la page hôte.
 */
(function(){
'use strict';

/* ====================================================================
   1. RÉGLAGE RAPIDE : LA VIDÉO
   --------------------------------------------------------------------
   Laisse "" tant que la vidéo n'est pas prête : un emplacement animé
   s'affiche à la place. Quand elle est prête, colle son lien ici :
     - lien YouTube :  "https://www.youtube.com/watch?v=XXXXXXXXXXX"
     - fichier vidéo : "videos/pollution.mp4"
   ==================================================================== */
const VIDEO_URL = "";

/* ====================================================================
   2. POINT D'INTÉGRATION — DÉFI PRINCIPAL  (vide pour l'instant)
   --------------------------------------------------------------------
   Ces fonctions sont appelées automatiquement par le jeu. Elles ne font
   rien aujourd'hui : c'est ici (ou via les options de mount) que le
   défi principal viendra se brancher plus tard.

   onLevelComplete(info)   → à la fin de chaque niveau réussi
       info = { level: 1..5, name: "Niveau 1", livesLeft: 0..5 }

   onGameComplete(result)  → quand le dernier mur est cassé et que
                             la planète est révélée (fin du jeu)
       result = { completed: true, durationSeconds: 312 }

   Le jeu émet aussi deux événements DOM sur son conteneur, pour ceux
   qui préfèrent écouter : "ctp:levelcomplete" et "ctp:complete"
   (les données sont dans event.detail).
   ==================================================================== */
const DEFI_PRINCIPAL = {
  onLevelComplete(info){
    // À compléter plus tard (ex. : débloquer une étape du défi principal).
  },
  onGameComplete(result){
    // À compléter plus tard (ex. : valider le défi, afficher un code, passer à la suite).
  }
};

/* ====================================================================
   3. RESSOURCES EXTERNES (facultatives : le jeu marche sans elles)
   ==================================================================== */
const THREE_URL='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const FONTS_URL='https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@500;700;800;900&display=swap';
let threeReady=null;
function loadThree(){
  if(window.THREE)return Promise.resolve(true);
  if(!threeReady)threeReady=new Promise(res=>{const s=document.createElement('script');s.src=THREE_URL;s.async=true;
    s.onload=()=>res(!!window.THREE);s.onerror=()=>res(false);document.head.appendChild(s);});
  return threeReady;
}
function injectOnce(id,make){if(!document.getElementById(id)){const el=make();el.id=id;document.head.appendChild(el);}}

/* ====================================================================
   STYLES (injectés automatiquement, tous préfixés par .ctp)
   ==================================================================== */
const CSS=`
.ctp{position:relative;width:100%;height:100%;overflow:hidden;container-type:size;isolation:isolate}
.ctp{font-family:'Nunito',system-ui,sans-serif;color:var(--ink);font-size:16px;line-height:normal;text-align:left;
 background:radial-gradient(1200px 700px at 80% -10%,#0f4a5c 0,transparent 60%),
            radial-gradient(900px 600px at -10% 110%,#0e4a35 0,transparent 60%),
            linear-gradient(160deg,#061a2b,#04101b 60%,#03101a)}
.ctp{--night:#051320;--deep:#0a2436;--leaf:#3ddc84;--leaf-d:#17a35e;--leaf-dd:#0d6b3c;
 --aqua:#4cc9f0;--sun:#ffd166;--ink:#eaf7f0;--muted:#a9c6bb;
 --glass:rgba(255,255,255,.07);--line:rgba(255,255,255,.14);
 --disp:'Fredoka','Nunito',system-ui,sans-serif;}
.ctp,.ctp *{box-sizing:border-box;margin:0}
.ctp::before,.ctp::after{content:'';position:absolute;pointer-events:none;border-radius:50%;filter:blur(70px);opacity:.45;z-index:0}
.ctp::before{width:55vw;height:40vw;left:-10vw;top:-12vw;background:radial-gradient(#2ee59d,transparent 65%);animation:ctp-drift 18s ease-in-out infinite alternate}
.ctp::after{width:50vw;height:40vw;right:-12vw;bottom:-14vw;background:radial-gradient(#2fa8ff,transparent 65%);animation:ctp-drift 22s ease-in-out infinite alternate-reverse}
@keyframes ctp-drift{to{transform:translate(8vw,6vw) scale(1.15)}}
.ctp .stars{position:absolute;inset:0;pointer-events:none;z-index:0;
 background-image:radial-gradient(1.5px 1.5px at 12% 22%,#fff9,transparent),radial-gradient(1px 1px at 32% 72%,#fff8,transparent),
 radial-gradient(1.5px 1.5px at 68% 18%,#fffa,transparent),radial-gradient(1px 1px at 84% 64%,#fff7,transparent),
 radial-gradient(1px 1px at 48% 42%,#fff6,transparent),radial-gradient(1.5px 1.5px at 92% 32%,#fff8,transparent),
 radial-gradient(1px 1px at 22% 88%,#fff6,transparent),radial-gradient(1px 1px at 58% 92%,#fff7,transparent);
 animation:ctp-twinkle 6s ease-in-out infinite alternate}
@keyframes ctp-twinkle{from{opacity:.5}to{opacity:1}}
.ctp .screen{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:20px;z-index:1;
 opacity:0;visibility:hidden;transform:scale(1.03);transition:opacity .55s ease,transform .7s cubic-bezier(.2,.8,.2,1),visibility 0s .55s}
.ctp .screen.on{opacity:1;visibility:visible;transform:none;transition:opacity .55s ease,transform .7s cubic-bezier(.2,.8,.2,1)}
.ctp .screen.on .card,.ctp .screen.on .hero{animation:ctp-rise .8s cubic-bezier(.2,.8,.2,1) both}
@keyframes ctp-rise{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
.ctp .btn{position:relative;overflow:hidden;font:600 1.12rem var(--disp);letter-spacing:.3px;border:0;border-radius:999px;padding:14px 34px;margin:6px;cursor:pointer;color:#04230f;
 background:linear-gradient(180deg,#6ff2a6,var(--leaf) 45%,var(--leaf-d));
 box-shadow:0 1px 0 #ffffff80 inset,0 -3px 0 #0b6b3a inset,0 10px 28px -6px #3ddc8499,0 2px 6px #0006;
 transition:transform .18s cubic-bezier(.2,.8,.2,1),box-shadow .2s,filter .2s}
.ctp .btn::after{content:'';position:absolute;top:0;left:-60%;width:40%;height:100%;transform:skewX(-20deg);
 background:linear-gradient(90deg,transparent,#ffffff8c,transparent);transition:left .6s}
.ctp .btn:hover{transform:translateY(-2px);filter:brightness(1.06);box-shadow:0 1px 0 #ffffff80 inset,0 -3px 0 #0b6b3a inset,0 16px 34px -6px #3ddc84bb,0 2px 6px #0006}
.ctp .btn:hover::after{left:130%}
.ctp .btn:active{transform:translateY(1px) scale(.98)}
.ctp .btn:focus-visible,.ctp .round:focus-visible{outline:3px solid var(--sun);outline-offset:3px}
.ctp .btn.ghost{color:var(--ink);background:var(--glass);box-shadow:0 0 0 1.5px var(--line) inset,0 8px 22px -8px #0008;backdrop-filter:blur(6px)}
.ctp .btn.ghost:hover{box-shadow:0 0 0 1.5px var(--leaf) inset,0 12px 26px -8px #3ddc8466}
.ctp .round{border:0;border-radius:50%;width:42px;height:42px;font-size:1rem;cursor:pointer;color:var(--ink);
 background:var(--glass);box-shadow:0 0 0 1.5px var(--line) inset;backdrop-filter:blur(6px);transition:transform .15s,box-shadow .2s}
.ctp .round:hover{transform:scale(1.08);box-shadow:0 0 0 1.5px var(--leaf) inset}
.ctp .mute{position:absolute;top:16px;right:16px;z-index:20}
.ctp #home{gap:6vw;flex-wrap:wrap}
.ctp .hero{max-width:480px;position:relative}
.ctp .tag{display:inline-block;font:600 .8rem var(--disp);letter-spacing:2px;text-transform:uppercase;color:var(--leaf);
 padding:6px 14px;border-radius:99px;background:#3ddc841a;box-shadow:0 0 0 1px #3ddc8455 inset;margin-bottom:16px}
.ctp .hero h1{font:700 clamp(3rem,7.5vw,5.4rem)/.92 var(--disp);color:#fff;letter-spacing:-1px;text-shadow:0 6px 30px #0008}
.ctp .hero h1 span{background:linear-gradient(90deg,#6ff2a6,#4cc9f0,#6ff2a6);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 4px 18px #3ddc8455);animation:ctp-shine 6s linear infinite}
@keyframes ctp-shine{to{background-position:-200% 0}}
.ctp .hero p{margin:20px 0 26px;font-size:1.15rem;font-weight:700;color:var(--muted);line-height:1.5}
.ctp .earthWrap{position:relative;width:min(60vw,420px);aspect-ratio:1;display:grid;place-items:center}
.ctp .earthWrap::before{content:'';position:absolute;inset:-14%;border-radius:50%;border:1px dashed #ffffff26;animation:ctp-orbit 40s linear infinite}
.ctp .orbiter{position:absolute;inset:-14%;border-radius:50%;animation:ctp-orbit 16s linear infinite;pointer-events:none}
.ctp .orbiter::before{content:'🌱';position:absolute;top:-16px;left:calc(50% - 16px);font-size:1.6rem;filter:drop-shadow(0 0 8px #3ddc84)}
@keyframes ctp-orbit{to{transform:rotate(360deg)}}
.ctp .earth{width:100%;aspect-ratio:1;border-radius:50%;position:relative;
 background:
  radial-gradient(circle at 32% 30%,#fff5 0,#fff0 25%),
  radial-gradient(ellipse 10% 15% at 25% 35%,#5fc15a 98%,#0000),
  radial-gradient(ellipse 8% 20% at 40% 70%,#4aa84c 98%,#0000),
  radial-gradient(ellipse 12% 12% at 70% 30%,#6bc95e 98%,#0000),
  radial-gradient(ellipse 7% 17% at 80% 65%,#4aa84c 98%,#0000),
  radial-gradient(ellipse 6% 9% at 58% 52%,#8fd36b 98%,#0000),
  radial-gradient(circle at 50% 50%,#2fa6ec,#1c6fc0);
 background-size:100% 100%,200% 100%,200% 100%,200% 100%,200% 100%,200% 100%,100% 100%;
 box-shadow:inset -46px -34px 80px #031a4acc,inset 10px 8px 30px #ffffff30,0 0 0 2px #7cd0ff33,0 0 70px #4cc9f088,0 0 140px #3ddc8433;
 --spin:28s}
.ctp .earth{animation:ctp-spin var(--ctp-spin) linear infinite,ctp-float 6s ease-in-out infinite}
.ctp .earth::after{content:'';position:absolute;inset:0;border-radius:50%;opacity:.55;   
 background:radial-gradient(ellipse 9% 4% at 30% 25%,#fff 60%,#0000),radial-gradient(ellipse 11% 3% at 65% 58%,#fff 60%,#0000),
  radial-gradient(ellipse 7% 3% at 45% 80%,#fff 60%,#0000),radial-gradient(ellipse 8% 3% at 80% 40%,#fff 60%,#0000);
 background-size:200% 100%;animation:ctp-clouds 40s linear infinite}
@keyframes ctp-spin{to{background-position:0 0,-200% 0,-200% 0,-200% 0,-200% 0,-200% 0,0 0}}
@keyframes ctp-clouds{to{background-position:-200% 0}}
@keyframes ctp-float{50%{translate:0 -12px}}
.ctp .card{position:relative;background:linear-gradient(180deg,#ffffff14,#ffffff08);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);
 border-radius:28px;padding:36px 42px;max-width:580px;text-align:center;
 box-shadow:0 0 0 1px var(--line) inset,0 30px 80px -20px #000c}
.ctp .card.wide{max-width:800px;width:100%}
.ctp .card h2{font:700 2.1rem var(--disp);margin-bottom:14px;color:#fff}
.ctp .card>p{color:var(--muted);font-weight:700;line-height:1.5}
.ctp .rules{list-style:none;padding:0;text-align:left;margin:16px 0;display:grid;gap:10px}
.ctp .rules li{display:flex;align-items:center;gap:14px;padding:10px 14px;border-radius:16px;background:#ffffff0a;box-shadow:0 0 0 1px #ffffff12 inset;font-weight:700;font-size:1.08rem}
.ctp .rules b{display:grid;place-items:center;flex:none;width:42px;height:42px;border-radius:12px;background:linear-gradient(135deg,#3ddc8433,#4cc9f033);font-size:1.3rem}
.ctp .keys{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:14px 0}
.ctp .keys span{background:#ffffff0f;box-shadow:0 0 0 1px #ffffff1f inset;border-radius:12px;padding:8px 14px;font-weight:700}
.ctp .small{font-size:.92rem;margin-bottom:12px;color:var(--muted)}
.ctp .slot{margin:20px 0;aspect-ratio:16/9;border-radius:20px;background:#0a2030;color:#cfe;display:grid;place-items:center;font-weight:700;font-size:1.2rem;overflow:hidden;box-shadow:0 0 0 1px var(--line) inset,0 20px 50px -20px #000}
.ctp .slot iframe,.ctp .slot video{width:100%;height:100%;border:0;border-radius:20px;display:block}
.ctp .vph{position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;overflow:hidden;
 background:linear-gradient(120deg,#063a5c,#0a5a6e,#0b3d4f,#0e5a46);background-size:300% 300%;animation:ctp-ocean 14s ease-in-out infinite}
.ctp .vph::before{content:'';position:absolute;inset:-50%;background:repeating-linear-gradient(100deg,transparent 0 60px,#ffffff0d 60px 90px);animation:ctp-rays 18s linear infinite}
.ctp .vph::after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,#ffffff14 50%,transparent 70%);background-size:250% 100%;animation:ctp-shimmer 4s ease-in-out infinite}
.ctp .vph b{position:relative;z-index:1;font:600 clamp(1.1rem,2.6vw,1.6rem) var(--disp);color:#fff}
.ctp .vph small{position:relative;z-index:1;font-weight:700;color:var(--muted);letter-spacing:1px;text-transform:uppercase;font-size:.78rem}
.ctp .vph-play{position:relative;z-index:1;width:84px;height:84px;border-radius:50%;display:grid;place-items:center;margin-bottom:6px;
 background:linear-gradient(180deg,#ffffff30,#ffffff10);box-shadow:0 0 0 1.5px #ffffff55 inset,0 10px 30px #0006;backdrop-filter:blur(6px)}
.ctp .vph-play span{font-size:1.9rem;color:#fff;margin-left:6px}
.ctp .vph-play::before,.ctp .vph-play::after{content:'';position:absolute;inset:0;border-radius:50%;border:2px solid #3ddc84aa;animation:ctp-ring 2.4s ease-out infinite}
.ctp .vph-play::after{animation-delay:1.2s}
.ctp .vb{position:absolute;bottom:-20px;width:12px;height:12px;border-radius:50%;border:1.5px solid #ffffff70;animation:ctp-bubble 7s linear infinite}
.ctp .b1{left:14%}
.ctp .b2{left:36%;width:8px;height:8px;animation-delay:2s;animation-duration:9s}
.ctp .b3{left:68%;animation-delay:4s}
.ctp .b4{left:86%;width:18px;height:18px;animation-delay:1s;animation-duration:10s}
@keyframes ctp-ocean{50%{background-position:100% 50%}}
@keyframes ctp-rays{to{transform:translateX(90px)}}
@keyframes ctp-shimmer{0%{background-position:150% 0}100%{background-position:-50% 0}}
@keyframes ctp-ring{from{transform:scale(1);opacity:1}to{transform:scale(1.7);opacity:0}}
@keyframes ctp-bubble{from{transform:translateY(0)}to{transform:translateY(-520px) translateX(20px)}}
.ctp #game{flex-direction:column;gap:12px}
.ctp .hud{width:min(960px,96vw);display:flex;align-items:center;gap:16px;color:#fff;font-weight:900;
 padding:8px 10px 8px 8px;border-radius:999px;background:#ffffff0d;box-shadow:0 0 0 1px var(--line) inset;backdrop-filter:blur(10px)}
.ctp #hLevel{font:600 1rem var(--disp);background:linear-gradient(180deg,var(--leaf),var(--leaf-d));color:#04230f;padding:8px 18px;border-radius:99px;white-space:nowrap;box-shadow:0 4px 14px -4px #3ddc8499}
.ctp #hLives{display:flex;align-items:center;white-space:nowrap}
.ctp .gauge{flex:1;height:14px;background:#00000055;border-radius:10px;overflow:hidden;box-shadow:0 0 0 1px #ffffff1a inset}
.ctp .gauge i{position:relative;display:block;height:100%;width:0;border-radius:10px;background:linear-gradient(90deg,#4cc9f0,#3ddc84 60%,#b5f56a);
 box-shadow:0 0 12px #3ddc84aa;transition:width .45s cubic-bezier(.2,.8,.2,1);overflow:hidden}
.ctp .gauge i::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,#ffffff80,transparent);background-size:60px 100%;background-repeat:no-repeat;animation:ctp-sweep 1.8s linear infinite}
@keyframes ctp-sweep{from{background-position:-60px 0}to{background-position:calc(100% + 60px) 0}}
.ctp #cv{width:min(960px,96vw,calc((100cqh - 110px)*960/560));aspect-ratio:960/560;border-radius:22px;touch-action:none;cursor:none;
 box-shadow:0 0 0 1px #ffffff1f,0 0 0 6px #ffffff08,0 30px 80px -10px #000d,0 0 120px -30px #3ddc8466}
.ctp .hud{width:min(960px,96vw,calc((100cqh - 110px)*960/560))}
.ctp .overlay{position:absolute;inset:0;display:flex;opacity:0;visibility:hidden;transition:opacity .35s,visibility 0s .35s;align-items:center;justify-content:center;flex-direction:column;text-align:center;color:#fff;
 background:radial-gradient(circle at 50% 45%,#0a2a3acc,#020a12ee);backdrop-filter:blur(4px);padding:20px;z-index:3}
.ctp .overlay.on{opacity:1;visibility:visible;transition:opacity .35s}
.ctp .overlay.on .ovIn>*{animation:ctp-rise .6s cubic-bezier(.2,.8,.2,1) both}
.ctp .overlay.on .ovIn>*:nth-child(2){animation-delay:.1s}
.ctp .overlay.on .ovIn>*:nth-child(3){animation-delay:.2s}
.ctp .overlay.on .ovIn>*:nth-child(4){animation-delay:.3s}
.ctp .ovIn{display:flex;flex-direction:column;align-items:center;max-width:600px}
.ctp .overlay h2{font:700 clamp(2rem,5vw,3rem) var(--disp);margin-bottom:10px;text-shadow:0 4px 24px #000a}
.ctp .overlay p{max-width:540px;margin-bottom:16px;font-size:1.15rem;font-weight:700;color:#d6ece2;line-height:1.5}
.ctp .fact{display:flex;flex-direction:column;gap:4px;text-align:left;max-width:520px;margin:2px 0 18px;padding:14px 18px;border-radius:16px;
 background:linear-gradient(135deg,#3ddc8422,#4cc9f018);box-shadow:0 0 0 1px #3ddc8455 inset;font-weight:700;line-height:1.45;color:#e4f7ec;text-shadow:none}
.ctp .fact b{font:600 .85rem var(--disp);letter-spacing:1px;text-transform:uppercase;color:var(--leaf)}
.ctp .finalText .fact{font-size:1rem}
.ctp #hEarth{width:38px;height:38px;flex:none;border-radius:50%;transition:filter .4s}
.ctp #hEarth.heal{animation:ctp-heal .6s cubic-bezier(.2,.8,.2,1)}
@keyframes ctp-heal{40%{transform:scale(1.25)}}
.ctp .hrt{display:inline-block;width:20px;height:18px;margin-right:4px;background:linear-gradient(180deg,#ff8fa3,#ff3d5e 60%,#d81e45);
 clip-path:path('M10 18 1.5 9.5C-1 7 0 2 4.5 1.2 7 .8 9 2.5 10 4c1-1.5 3-3.2 5.5-2.8C20 2 21 7 18.5 9.5Z');filter:drop-shadow(0 0 4px #ff3d5e);animation:ctp-beat 1.6s ease-in-out infinite}
.ctp .hrt:nth-child(2){animation-delay:.1s}
.ctp .hrt:nth-child(3){animation-delay:.2s}
.ctp .hrt:nth-child(4){animation-delay:.3s}
.ctp .hrt:nth-child(5){animation-delay:.4s}
.ctp .hrt.off{background:#ffffff26;filter:none;animation:none}
.ctp #hLives.hit{animation:ctp-hit .5s}
@keyframes ctp-beat{0%,70%,100%{transform:scale(1)}80%{transform:scale(1.18)}}
@keyframes ctp-hit{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.ctp #final{background:radial-gradient(circle at 70% 50%,#0b2a4a,#020814 70%);padding:0}
.ctp .finalEarth{display:none;position:absolute;width:min(42cqw,520px);right:8%;top:calc(50% - min(21cqw,260px))}
.ctp #final.no3d .finalEarth{display:block}
.ctp #final.no3d #c3d{display:none}
.ctp #c3d{position:absolute;inset:0;width:100%;height:100%}
.ctp .finalText{position:absolute;left:6vw;top:50%;transform:translateY(-50%);max-width:460px;color:#fff;text-shadow:0 2px 16px #000}
.ctp .finalText h2{font:700 clamp(1.8rem,3.4vw,2.6rem)/1.15 var(--disp);margin-bottom:12px}
.ctp .finalText p{font-size:1.3rem;font-weight:800;margin-bottom:18px;color:var(--leaf)}
.ctp #final.on .finalText>*{animation:ctp-rise 1s cubic-bezier(.2,.8,.2,1) both}
.ctp #final.on .finalText>*:nth-child(2){animation-delay:.25s}
.ctp #final.on .finalText>*:nth-child(n+3){animation-delay:.5s}
.ctp #final.on{animation:ctp-flash 2s ease-out}
@keyframes ctp-flash{from{filter:brightness(6)}to{filter:none}}
@media(max-width:700px){.ctp .finalText{top:auto;bottom:6vh;transform:none;left:5vw;right:5vw}
.ctp .card{padding:26px 22px}
.ctp .hud{gap:8px}}
@media(prefers-reduced-motion:reduce){.ctp,.ctp *,.ctp *::before,.ctp *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
@container (max-width:620px){
 .ctp .hud{gap:8px;padding:6px}
 .ctp #hLevel{font-size:.8rem;padding:6px 10px}
 .ctp #hLives{zoom:.7}
 .ctp #hEarth{width:28px;height:28px}
 .ctp .gauge{min-width:40px}
 .ctp .finalText{bottom:4cqh}
}
`;

/* ====================================================================
   ÉCRANS (HTML injecté dans le conteneur)
   ==================================================================== */
const HTML=`
<div class="stars"></div>
<button id="btnMute" class="round mute" aria-label="Son">🔊</button>

<!-- PAGE 1 : ACCUEIL -->
<section id="home" class="screen on">
  <div class="hero">
    <span class="tag">🌍 Jeu éducatif</span>
    <h1>CLEAN THE<br><span>PLANET</span></h1>
    <p>Un casse-briques pour comprendre ce que nos gestes font à notre planète.</p>
    <button class="btn" id="btnPlay">▶ Jouer</button>
    <button class="btn ghost" id="btnHow">📖 Comment jouer ?</button>
  </div>
  <div class="earthWrap"><div class="orbiter"></div><div class="earth"></div></div>
</section>

<!-- PAGE 2 : COMMENT JOUER -->
<section id="how" class="screen">
  <div class="card">
    <h2>Comment jouer ?</h2>
    <ul class="rules">
      <li><b>🏓</b> Déplace la raquette</li>
      <li><b>⚪</b> Fais rebondir la balle</li>
      <li><b>🧱</b> Détruis toutes les briques</li>
      <li><b>❤️</b> Tu as 5 vies : ne laisse pas tomber la balle</li>
    </ul>
    <div class="keys">
      <span>⌨️ Flèches ← →</span><span>🖱️ Souris</span><span>👆 Tactile</span>
    </div>
    <p class="small">Espace, clic ou toucher : lancer la balle.</p>
    <button class="btn" id="btnStart">Commencer la partie</button>
  </div>
</section>

<!-- JEU (niveaux 1 à 4 + mur) -->
<section id="game" class="screen">
  <div class="hud">
    <span id="hLevel">Niveau 1</span>
    <span id="hLives"></span>
    <canvas id="hEarth" width="38" height="38" aria-label="État de la planète"></canvas>
    <div class="gauge"><i id="hBar"></i></div>
    <button id="hPause" class="round" aria-label="Pause">⏸</button>
  </div>
  <canvas id="cv" width="960" height="560"></canvas>
  <div id="ov" class="overlay"></div>
</section>

<!-- PAGE VIDEO -->
<section id="video" class="screen">
  <div class="card wide">
    <h2>Les dangers de la pollution</h2>
    <p>Regarde ce que deviennent nos déchets, et ce qu'ils font aux animaux et aux océans.</p>
    <!-- EMPLACEMENT VIDÉO : rempli automatiquement (voir VIDEO_URL en haut du script) -->
    <div class="slot" id="videoSlot">
      <div class="vph">
        <i class="vb b1"></i><i class="vb b2"></i><i class="vb b3"></i><i class="vb b4"></i>
        <div class="vph-play"><span>▶</span></div>
        <b>Vidéo bientôt disponible</b>
        <small>Les dangers de la pollution</small>
      </div>
    </div>
    <button class="btn" id="btnVideoNext">Continuer</button>
  </div>
</section>

<!-- REVELATION FINALE -->
<section id="final" class="screen">
  <canvas id="c3d"></canvas>
  <div class="earth finalEarth" aria-hidden="true"></div>
  <div class="finalText">
    <h2>La Terre de demain dépend de nos actions d'aujourd'hui.</h2>
    <p>Protégeons-la ensemble !</p>
    <div class="fact"><b>🌱 Le savais-tu ?</b><span>Le meilleur déchet est celui qu'on ne produit pas : réduire, réutiliser, puis recycler.</span></div>
    <button class="btn" id="btnReplay">🔄 Rejouer</button>
    <button class="btn ghost" id="btnHome">🏠 Accueil</button>
  </div>
</section>
`;

/* ====================================================================
   PLANÈTE 3D FINALE (Three.js, chargé à la demande)
   ==================================================================== */
// Scène 3D indépendante : la planète finale (Three.js)
const Planet3D=(()=>{
  let renderer,scene,cam,earth,clouds,raf=0,running=false,canvas;
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

  function earthTexture(){
    const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');
    let g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#1c6fc0');g.addColorStop(.5,'#2a9be0');g.addColorStop(1,'#1c6fc0');
    x.fillStyle=g;x.fillRect(0,0,1024,512);
    // continents : amas de cercles
    for(let k=0;k<9;k++){
      const cx=rnd()*1024,cy=110+rnd()*290;
      for(let i=0;i<70;i++){
        const a=rnd()*6.28,d=rnd()*90,r=14+rnd()*30;
        const px=cx+Math.cos(a)*d*1.5,py=cy+Math.sin(a)*d*.8;
        x.fillStyle=['#2f8f3a','#3da34a','#4fb35a','#5b8f3a'][i%4];
        x.beginPath();x.arc(px,py,r,0,7);x.fill();
        if(i%9===0){x.fillStyle='#8a7d5a';x.beginPath();x.arc(px,py,r*.5,0,7);x.fill();} // montagnes
      }
    }
    x.fillStyle='#f4fbff';x.fillRect(0,0,1024,26);x.fillRect(0,486,1024,26); // glaciers
    const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;return t;
  }
  function cloudTexture(){
    const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');
    for(let i=0;i<120;i++){x.fillStyle='rgba(255,255,255,'+(.15+rnd()*.3)+')';
      x.beginPath();x.ellipse(rnd()*1024,40+rnd()*430,20+rnd()*60,6+rnd()*14,0,0,7);x.fill();}
    return new THREE.CanvasTexture(c);
  }
  function init(cv){
    canvas=cv;
    renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    scene=new THREE.Scene();
    cam=new THREE.PerspectiveCamera(40,1,.1,100);cam.position.z=6;
    earth=new THREE.Mesh(new THREE.SphereGeometry(2,64,64),new THREE.MeshPhongMaterial({map:earthTexture(),shininess:18}));
    clouds=new THREE.Mesh(new THREE.SphereGeometry(2.04,48,48),new THREE.MeshPhongMaterial({map:cloudTexture(),transparent:true,depthWrite:false}));
    const glow=new THREE.Mesh(new THREE.SphereGeometry(2.25,48,48),new THREE.ShaderMaterial({
      transparent:true,side:THREE.BackSide,blending:THREE.AdditiveBlending,
      vertexShader:'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec3 n;void main(){float i=pow(.72-dot(n,vec3(0,0,1.)),3.);gl_FragColor=vec4(.35,.7,1.,1.)*i*1.6;}'}));
    scene.add(earth,clouds,glow);
    scene.add(new THREE.AmbientLight(0x6688aa,.7));
    const sun=new THREE.DirectionalLight(0xffffff,1.1);sun.position.set(5,2,5);scene.add(sun);
    const p=[];for(let i=0;i<700;i++){const v=new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize().multiplyScalar(30+rnd()*20);p.push(v.x,v.y,v.z);}
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:.12})));
    addEventListener('resize',resize);
  }
  function resize(){
    if(!renderer)return;const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setSize(w,h,false);cam.aspect=w/h;
    cam.updateProjectionMatrix();
  }
  function loop(){
    if(!running)return;raf=requestAnimationFrame(loop);
    earth.rotation.y+=.0018;clouds.rotation.y+=.0025;
    renderer.render(scene,cam);
  }
  return{
    start(cv){if(!renderer)init(cv);running=true;resize();const wide=cv.clientWidth>cv.clientHeight;cam.position.set(0,0,wide?9:10.5);
      cam.position.x=0;cam.lookAt(0,0,0);earth.position.x=clouds.position.x=scene.children[2].position.x=wide?2.5:0;earth.position.y=clouds.position.y=scene.children[2].position.y=wide?0:1.6;
      cancelAnimationFrame(raf);loop();},
    stop(){running=false;cancelAnimationFrame(raf);}
  };
})();


/* ====================================================================
   JEU
   ==================================================================== */
/* ---------- Son : tout est synthétisé avec la Web Audio API (aucun fichier) ---------- */
const Sound=(()=>{
  const AC=window.AudioContext||window.webkitAudioContext;
  let ac=null,master,sfx,mus,comp,noiseBuf,muted=false,musicWanted=false,timer=0,nextT=0,beat=0;
  try{muted=localStorage.getItem('ctp-muted')==='1';}catch(e){}
  function init(){
    if(!AC)return null;
    if(!ac){
      ac=new AC();
      comp=ac.createDynamicsCompressor();comp.connect(ac.destination);
      master=ac.createGain();master.gain.value=muted?0:1;master.connect(comp);
      sfx=ac.createGain();sfx.gain.value=.8;sfx.connect(master);
      mus=ac.createGain();mus.gain.value=0;mus.connect(master);
      noiseBuf=ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate);
      const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    }
    if(ac.state==='suspended')ac.resume();
    return ac;
  }
  // note simple avec enveloppe
  function tone(f,d,{type='sine',v=.08,at=0,slide=0,att=.005,out}={}){
    if(!init())return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(g).connect(out||sfx);o.start(t);o.stop(t+d+.05);
  }
  // bruit filtré (craquement, explosion)
  function noise(d,{v=.15,f=2000,q=1,type='bandpass',at=0,slide=0}={}){
    if(!init())return;const t=ac.currentTime+at,s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();
    s.buffer=noiseBuf;fl.type=type;fl.frequency.setValueAtTime(f,t);fl.Q.value=q;if(slide)fl.frequency.exponentialRampToValueAtTime(slide,t+d);
    g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    s.connect(fl).connect(g).connect(sfx);s.start(t);s.stop(t+d+.05);
  }
  const PENTA=[523.25,587.33,659.25,783.99,880,1046.5,1174.7,1318.5,1568,1760];
  /* --- musique d'ambiance légère, générée en continu --- */
  const CHORDS=[[261.63,329.63,392,493.88],[220,261.63,329.63,392],[174.61,220,261.63,329.63],[196,246.94,293.66,392]];
  const BEAT=60/92/2; // croches à 92 BPM
  function schedule(){
    if(!ac)return;
    while(nextT<ac.currentTime+.25){
      const bar=Math.floor(beat/8)%4,pos=beat%8,ch=CHORDS[bar];
      if(pos===0){                                   // nappe douce + basse
        ch.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=i%2?'triangle':'sine';o.frequency.value=f/2;o.detune.value=(i-1.5)*4;
          g.gain.setValueAtTime(0,nextT);g.gain.linearRampToValueAtTime(.022,nextT+.6);g.gain.linearRampToValueAtTime(0,nextT+BEAT*8+.2);
          o.connect(g).connect(mus);o.start(nextT);o.stop(nextT+BEAT*8+.3);});
        const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=ch[0]/4;
        g.gain.setValueAtTime(.07,nextT);g.gain.exponentialRampToValueAtTime(.001,nextT+BEAT*4);o.connect(g).connect(mus);o.start(nextT);o.stop(nextT+BEAT*4+.1);
      }
      if([0,3,5,6].includes(pos)||(pos===7&&bar%2)){   // petit arpège « goutte d'eau »
        const f=ch[(pos+bar)%4]*2,o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=f;
        g.gain.setValueAtTime(0,nextT);g.gain.linearRampToValueAtTime(.03,nextT+.01);g.gain.exponentialRampToValueAtTime(.001,nextT+.5);
        o.connect(g).connect(mus);o.start(nextT);o.stop(nextT+.55);
      }
      nextT+=BEAT;beat++;
    }
  }
  function startMusic(){musicWanted=true;if(!init())return;
    if(!timer){nextT=ac.currentTime+.1;timer=setInterval(schedule,90);}
    mus.gain.cancelScheduledValues(ac.currentTime);mus.gain.setTargetAtTime(.9,ac.currentTime,.8);}
  function duck(on){if(ac)mus.gain.setTargetAtTime(on?.35:.9,ac.currentTime,.3);}
  function setMuted(m){muted=m;try{localStorage.setItem('ctp-muted',m?'1':'0');}catch(e){}
    if(ac)master.gain.setTargetAtTime(m?0:1,ac.currentTime,.05);
    if(!m&&musicWanted)startMusic();}
  return{
    unlock(){init();if(!musicWanted)startMusic();},
    get muted(){return muted},toggle(){setMuted(!muted);return muted;},duck,
    paddle(k){tone(392+Math.abs(k)*196,.12,{type:'sine',v:.12,slide:300});tone(1200,.03,{type:'triangle',v:.03});},
    wall(){tone(880,.04,{type:'triangle',v:.025});},
    crack(){noise(.05,{v:.12,f:3500,q:2});},
    brick(combo,stone){const f=PENTA[Math.min(combo,PENTA.length-1)];
      if(stone){noise(.18,{v:.25,f:900,q:.8,type:'lowpass',slide:200});tone(110,.15,{type:'sine',v:.15,slide:60});}
      else{noise(.12,{v:.12,f:2500,q:1.2,slide:800});}
      tone(f,.18,{type:'triangle',v:.07});tone(f*2,.08,{type:'sine',v:.03,at:.02});},
    bonus(){[0,2,4,5].forEach((n,i)=>tone(PENTA[n]*(i>2?2:1),.25,{type:'triangle',v:.08,at:i*.06}));tone(2093,.4,{type:'sine',v:.03,at:.24});},
    bonusOff(){tone(660,.15,{type:'sine',v:.05,slide:440});},
    lose(){tone(440,.5,{type:'sawtooth',v:.05,slide:110});noise(.3,{v:.15,f:400,type:'lowpass'});},
    gameOver(){[392,349.23,311.13,261.63].forEach((f,i)=>tone(f,.45,{type:'triangle',v:.08,at:i*.22}));},
    win(){[523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,.35,{type:'triangle',v:.09,at:i*.11}));
      [523.25,659.25,783.99].forEach(f=>tone(f,1.4,{type:'sine',v:.06,at:.5,att:.05}));},
    boom(){noise(1.6,{v:.5,f:1200,type:'lowpass',slide:60});tone(80,1.2,{type:'sine',v:.3,slide:30});
      [1046.5,1318.5,1568,2093].forEach((f,i)=>tone(f,1.5,{type:'sine',v:.04,at:.6+i*.15,att:.1}));},
    click(){tone(1400,.05,{type:'sine',v:.04});},
    combo(n){tone(PENTA[Math.min(n,9)]*2,.15,{type:'sine',v:.05});}
  };
})();


/* ---------- Installation du jeu dans un conteneur ---------- */
function mount(container,opts){
  opts=opts||{};
  const host=typeof container==='string'?document.querySelector(container):container;
  if(!host)throw new Error('CleanThePlanet.mount : conteneur introuvable ('+container+')');
  injectOnce('ctp-fonts',()=>{const l=document.createElement('link');l.rel='stylesheet';l.href=FONTS_URL;return l;});
  injectOnce('ctp-style',()=>{const st=document.createElement('style');st.textContent=CSS;return st;});
  const root=document.createElement('div');root.className='ctp';root.innerHTML=HTML;host.appendChild(root);
  const hooks={
    onLevelComplete:opts.onLevelComplete||DEFI_PRINCIPAL.onLevelComplete,
    onGameComplete:opts.onGameComplete||DEFI_PRINCIPAL.onGameComplete
  };
  const videoUrl=opts.video!==undefined?opts.video:VIDEO_URL;
  loadThree();                                        // préchargement discret de la 3D
  const listeners=[];function on(t,ev,fn,o){t.addEventListener(ev,fn,o);listeners.push([t,ev,fn,o]);}
  const $=s=>root.querySelector(s);
  let raf=0,dead=false,startedAt=Date.now();

// CLEAN THE PLANET - moteur de casse-briques réutilisable (4 niveaux + mur final)
const cv=$('#cv'),ctx=cv.getContext('2d'),W=960,H=560;
const DPR=Math.min(2,window.devicePixelRatio||1);
cv.width=W*DPR;cv.height=H*DPR;                      // rendu net sur écrans HiDPI
const screens=['home','how','game','video','final'];
function show(id){screens.forEach(s=>$('#'+s).classList.toggle('on',s===id));
  if(id==='final')startPlanet();else Planet3D.stop();
  Sound.duck(id==='video');
  if(id!=='video')stopVideo();}
function startPlanet(){
  loadThree().then(ok=>{if(dead||!$('#final').classList.contains('on'))return;
    if(ok){try{Planet3D.start($('#c3d'));return;}catch(e){}}
    $('#final').classList.add('no3d');});               // sans Three.js : planète CSS
}
/* ---------- Vidéo : emplacement animé ou vraie vidéo (voir VIDEO_URL) ---------- */
function setupVideo(url){
  if(!url)return;                                       // pas de vidéo : on garde l'emplacement animé
  const slot=$('#videoSlot'),yt=url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if(yt){slot.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+yt[1]+'?rel=0" title="Vidéo : les dangers de la pollution" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';}
  else{const v=document.createElement('video');v.src=url;v.controls=true;v.playsInline=true;v.preload='metadata';slot.innerHTML='';slot.appendChild(v);}
}
function stopVideo(){
  const v=$('#videoSlot video');if(v&&!v.paused)v.pause();
  const f=$('#videoSlot iframe');if(f&&$('#videoSlot').dataset.played){const src=f.src;f.src=src;}   // recharge = stop
}
function emit(name,detail){try{root.dispatchEvent(new CustomEvent(name,{detail,bubbles:true}));}catch(e){}}
function levelDone(){
  const info={level:li+1,name:LEVELS[li].name,livesLeft:lives};
  try{hooks.onLevelComplete(info);}catch(e){console.error(e);}emit('ctp:levelcomplete',info);
}
function gameDone(){
  const result={completed:true,durationSeconds:Math.round((Date.now()-startedAt)/1000)};
  try{hooks.onGameComplete(result);}catch(e){console.error(e);}emit('ctp:complete',result);
}

/* ---------- Configuration des niveaux ---------- */
const TRASH=['🧴','🥫','🛍️','💨','📦'];
const SEATRASH=['🧴','🥫','🛍️','🕸️','📦'];
const LEVELS=[
 {name:'Niveau 1',env:'land',mode:'destroy',items:['🌲','🌳','🦌','🐻','🦊','🐧','🌴'],cols:7,rows:3,balls:TRASH,speed:5.6,
  end:['Regarde ce qu\'il reste…','Les déchets ont recouvert la Terre. Les forêts ont disparu.'],
  fact:'Le plastique abandonné dans la nature ne disparaît pas : il se fragmente en microplastiques qui restent très longtemps dans les sols et dans l\'eau.'},
 {name:'Niveau 2',env:'sea',mode:'destroy',items:['🐟','🐢','🐬','🪸','🪼','⭐','🦀'],cols:7,rows:3,balls:SEATRASH,speed:5.9,
  end:['Regarde ce qu\'il reste…','Les déchets ont étouffé l\'océan. La vie marine a disparu.'],
  fact:'Les tortues marines peuvent confondre un sac plastique avec une méduse, leur nourriture, et s\'étouffer en l\'avalant.'},
 {name:'Niveau 3',env:'land',mode:'clean',items:['🧴','🥫','🛍️','🛞','📦'],cols:7,rows:3,speed:6.2,
  end:['La Terre respire à nouveau !','Chaque déchet ramassé compte.'],
  fact:'Trier ses déchets permet de recycler des matériaux comme le verre, le métal ou le papier, et d\'économiser des ressources naturelles.'},
 {name:'Niveau 4',env:'sea',mode:'clean',items:['🧴','🛍️','🥫','🕸️','🛞','📦'],cols:7,rows:3,speed:6.4,
  end:['L\'océan est vivant !','L\'eau est claire, les coraux ont retrouvé leurs couleurs.'],
  fact:'Une grande partie des déchets retrouvés en mer vient de la terre : le vent, la pluie et les rivières les emportent jusqu\'à l\'océan.'},
 {name:'Le dernier mur',env:'wall',mode:'wall',cols:8,rows:3,speed:6.6}
];

/* ---------- État ---------- */
let li=0,lives=5,bricks=[],total=0,left=0,state='ready',pause=false;
let paddle={x:W/2,w:120,h:16,y:H-34,squash:0};
let balls=[];                                   // plusieurs balles possibles (bonus)
let pollution={land:0,sea:0},pd=0,target=0,keys={},last=0,fade=0;
/* effets visuels */
let parts=[],texts=[],shake=0,combo=0,intro=0,time=0;
/* bonus : capsules qui tombent + effets temporaires (en frames à 60 i/s) */
let drops=[],fx={wide:0,fire:0};
const BONUS={
  multi:{label:'Multi-balles !',icon:'✦×3',c1:'#7cc8ff',c2:'#2b6fd6'},
  wide :{label:'Raquette large !',icon:'⟷',c1:'#7ff0b0',c2:'#17a35e'},
  fire :{label:'Balle de feu !',icon:'🔥',c1:'#ffc46b',c2:'#e8590c'}
};
const BONUS_CHANCE=.16,WIDE_TIME=60*12,FIRE_TIME=60*8;

function lerp(a,b,t){return a+(b-a)*t}
function mix(c1,c2,t){const p=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const a=p(c1),b=p(c2);return'rgb('+a.map((v,i)=>Math.round(lerp(v,b[i],t))).join(',')+')';}
const rand=(a,b)=>a+Math.random()*(b-a);

/* ---------- Mise en place d'un niveau ---------- */
function loadLevel(i){
  Sound.duck(false);if(i===0)startedAt=Date.now();
  li=i;const L=LEVELS[i];lives=5;bricks=[];state='ready';pause=false;parts=[];texts=[];combo=0;shake=0;drops=[];fx={wide:0,fire:0};paddle.w=120;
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
function resetBall(){paddle.x=W/2;balls=[newBall()];state='ready';combo=0;drops=[];fx.fire=0;fx.wide=0;}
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
  paddle.w+=((fx.wide>0?184:120)-paddle.w)*.15*dt;
  if(state==='ready'){const b=balls[0];b.x=paddle.x;b.y=paddle.y-b.r-paddle.h/2;b.trail.length=0;return;}
  if(state!=='play')return;
  for(const b of balls){b.fire=fx.fire>0;moveBall(b,dt,L);}
  updateDrops(dt);
  if(fx.wide>0&&(fx.wide-=dt)<=0)Sound.bonusOff();
  if(fx.fire>0&&(fx.fire-=dt)<=0)Sound.bonusOff();
  // chute : on retire les balles perdues
  balls=balls.filter(b=>b.y<=H+20);
  if(!balls.length){
    lives--;updateHud();shake=10;flashHud();
    if(lives<=0){state='over';Sound.gameOver();Sound.duck(true);showOverlay('Game Over','Tu as perdu tes 5 vies.','Recommencer le niveau',()=>loadLevel(li));}
    else{Sound.lose();resetBall();}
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
      paddle.squash=1;combo=0;Sound.paddle(k);
      for(let i=0;i<6;i++)parts.push({x:ball.x,y:paddle.y-paddle.h/2,vx:rand(-2,2),vy:rand(-3,-1),life:1,decay:.05,c:'#bff7d0',s:rand(2,4),g:.1,t:'dot'});
    }
    // briques
    for(const b of bricks){
      if(!b.alive)continue;
      const cx=Math.max(b.x,Math.min(ball.x,b.x+b.w)),cy=Math.max(b.y,Math.min(ball.y,b.y+b.h));
      const dx=ball.x-cx,dy=ball.y-cy;
      if(dx*dx+dy*dy<ball.r*ball.r){
        if(!ball.fire){                         // la balle de feu traverse les briques
          if(Math.abs(dx)>Math.abs(dy))ball.vx=dx>0?Math.abs(ball.vx):-Math.abs(ball.vx);
          else ball.vy=dy>0?Math.abs(ball.vy):-Math.abs(ball.vy);
        }
        kill(b,cx,cy);if(!ball.fire)break;
      }
    }
  }
}
function updateDrops(dt){
  for(const d of drops){d.y+=2.4*dt;d.t+=dt;
    if(d.y>paddle.y-paddle.h/2-10&&d.y<paddle.y+paddle.h&&Math.abs(d.x-paddle.x)<paddle.w/2+22){d.got=true;applyBonus(d);}}
  drops=drops.filter(d=>!d.got&&d.y<H+30);
}
function applyBonus(d){
  const B=BONUS[d.k];Sound.bonus();paddle.squash=1;
  texts.push({x:d.x,y:paddle.y-40,t:B.label,sub:'',life:1,s:1,c:B.c1});
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2;parts.push({x:d.x,y:paddle.y-10,vx:Math.cos(a)*rand(2,4),vy:Math.sin(a)*rand(2,4),life:1,decay:.035,c:i%2?B.c1:'#ffffff',s:rand(2,3.5),g:0,t:'glow'});}
  if(d.k==='wide')fx.wide=WIDE_TIME;
  if(d.k==='fire')fx.fire=FIRE_TIME;
  if(d.k==='multi'){const src=balls[0]||newBall();const sp=Math.max(LEVELS[li].speed,Math.hypot(src.vx,src.vy));
    for(const da of [-.45,.45]){const a=Math.atan2(src.vy||-1,src.vx)+da,nb=newBall();
      nb.x=src.x;nb.y=src.y;nb.e=src.e;nb.vx=Math.cos(a)*sp;nb.vy=-Math.abs(Math.sin(a)*sp);balls.push(nb);}}
}
function drawDrops(){
  for(const d of drops){const B=BONUS[d.k],w=58,h=24,x=d.x-w/2,y=d.y-h/2+Math.sin(d.t*.15)*1.5;
    ctx.save();ctx.shadowColor=B.c1;ctx.shadowBlur=16;
    const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,B.c1);g.addColorStop(1,B.c2);ctx.fillStyle=g;rr(ctx,x,y,w,h,h/2);ctx.fill();ctx.restore();
    ctx.fillStyle='rgba(255,255,255,.45)';rr(ctx,x+5,y+2,w-10,h*.35,6);ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=1.5;rr(ctx,x,y,w,h,h/2);ctx.stroke();
    ctx.font='900 15px Nunito, '+EMOJI_FONT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';
    ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=3;ctx.strokeText(B.icon,d.x,y+h/2+1);ctx.fillText(B.icon,d.x,y+h/2+1);}
}
function drawEffects(){       // jauges des bonus actifs, en bas à gauche
  let y=H-22;
  for(const [k,max] of [['wide',WIDE_TIME],['fire',FIRE_TIME]]){if(fx[k]<=0)continue;const B=BONUS[k];
    ctx.fillStyle='rgba(0,0,0,.4)';rr(ctx,14,y-10,120,20,10);ctx.fill();
    ctx.fillStyle=B.c2;rr(ctx,14,y-10,120*fx[k]/max,20,10);ctx.fill();
    ctx.font='800 12px Nunito, '+EMOJI_FONT;ctx.fillStyle='#fff';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(B.icon+' '+B.label.replace(' !',''),22,y+1);
    y-=26;}
}
function wallHit(b){Sound.wall();for(let i=0;i<3;i++)parts.push({x:b.x,y:b.y,vx:rand(-1.5,1.5),vy:rand(-1.5,1.5),life:.7,decay:.05,c:'#ffffff',s:2,g:0,t:'dot'});}
function flashHud(){const h=$('#hLives');h.classList.remove('hit');void h.offsetWidth;h.classList.add('hit');}

/* ---------- Brique touchée : fissure puis éclat ---------- */
function kill(b,ix,iy){
  b.alive=false;b.dying=0;left--;Sound.crack();
  b.ix=ix;b.iy=iy;b.cracks=makeCracks(b,ix,iy);
  combo++;shake=Math.max(shake,3+Math.min(combo,6)*.5);
  if(left>0&&drops.length<2&&Math.random()<BONUS_CHANCE){const k=Object.keys(BONUS);drops.push({x:b.x+b.w/2,y:b.y+b.h/2,k:k[Math.floor(Math.random()*k.length)],t:0});}
  if(combo>=2)comboText(b.x+b.w/2,b.y+b.h/2);
  const L=LEVELS[li];
  if(L.mode==='destroy')target=1-left/total;
  // la Terre devient plus propre à chaque déchet ramassé
  if(L.mode==='clean'){target=left/total;
    parts.push({x:b.x+b.w/2,y:b.y+b.h/2,vx:0,vy:-1.4,life:1,decay:.018,g:0,t:'emoji',e:'🌱',rot:0,vr:0});
    const e=$('#hEarth');e.classList.remove('heal');void e.offsetWidth;e.classList.add('heal');}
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
  return THEMES[themeOf(LEVELS[li])].shard;
}
function shatter(b){
  Sound.brick(combo,LEVELS[li].mode==='wall');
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
  texts=texts.filter(t=>!t.combo);   // un seul texte de combo à la fois
  texts.push({x,y,t:'Combo x'+combo,sub:COMBO_WORDS[combo]||'',life:1,s:1+Math.min(combo,10)*.06,combo:true});
}

/* ---------- Fin de niveau ---------- */
function factHtml(L){return L.fact?'<div class="fact"><b>🌱 Le savais-tu ?</b><span>'+L.fact+'</span></div>':'';}
function finishLevel(){
  const L=LEVELS[li];state='done';if(L.mode!=='wall')Sound.win();levelDone();
  if(L.mode==='destroy'){
    pollution[L.env]=1;target=1;
    setTimeout(()=>showOverlay(L.end[0],L.end[1],'Continuer',()=>{hideOverlay();next();},factHtml(L)),1500);
  }else if(L.mode==='clean'){
    target=0;pollution[L.env]=0;      // animation de restauration
    for(let i=0;i<60;i++)parts.push({x:rand(0,W),y:rand(H*.3,H),vx:rand(-.4,.4),vy:rand(-1.6,-.5),life:1,decay:rand(.006,.012),c:i%2?'#c8ffb0':'#fff7b0',s:rand(2,4),g:-.005,t:'glow'});
    setTimeout(()=>showOverlay(L.end[0],L.end[1],'Continuer',()=>{hideOverlay();next();},factHtml(L)),3200);
  }else{                            // mur : explosion puis planète 3D
    bricks.forEach(b=>{for(let i=0;i<4;i++)parts.push({x:b.x+Math.random()*b.w,y:b.y+Math.random()*b.h,vx:(Math.random()-.5)*14,vy:(Math.random()-.7)*12,life:1.4,decay:.02,g:.25,t:'sq',c:['#4caf50','#8d5a34','#8a8f96'][Math.floor(Math.random()*3)],s:6+Math.random()*10});});
    Sound.boom();shake=16;fade=1;setTimeout(()=>{if(dead)return;show('final');gameDone();},1600);
  }
}
function next(){ if(li===1)show('video'); else loadLevel(li+1); }

/* ---------- Dessin ---------- */
const EMOJI_FONT='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",serif';
/* sprites pré-rendus (briques, emojis, vignette) : gros gain de performance */
const spriteCache={};
function sprite(key,w,h,paint){
  let s=spriteCache[key];
  if(!s){s=document.createElement('canvas');s.width=Math.ceil(w*DPR);s.height=Math.ceil(h*DPR);
    const c=s.getContext('2d');c.scale(DPR,DPR);paint(c,w,h);spriteCache[key]=s;}
  return s;
}
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r);}
/* thèmes de briques : contraste fort avec chaque décor */
const THEMES={
  land :{top:'#47c06f',bot:'#1c7440',rim:'#c9ffd8',edge:'#0f4a29',glow:'rgba(255,255,255,.22)',shard:'#3fae62'},
  sea  :{top:'#1a78b4',bot:'#082f58',rim:'#8ff0ff',edge:'#041b33',glow:'rgba(160,240,255,.35)',shard:'#2a8fd0'},
  trash:{top:'#857a66',bot:'#4a4236',rim:'#f2c14e',edge:'#241f19',glow:'rgba(255,220,150,.18)',shard:'#8a7f6a'}
};
function themeOf(L){return L.mode==='wall'?'wall':L.mode==='clean'?'trash':L.env==='sea'?'sea':'land';}
const PAD=8,BR=14;
function paintTile(c,w,h,th,kind){
  const T=THEMES[th],x=PAD,y=PAD,bw=w-PAD*2,bh=h-PAD*2;
  c.save();c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=10;c.shadowOffsetY=5;
  const g=c.createLinearGradient(0,y,0,y+bh);g.addColorStop(0,T.top);g.addColorStop(1,T.bot);
  c.fillStyle=g;rr(c,x,y,bw,bh,BR);c.fill();c.restore();
  c.save();rr(c,x,y,bw,bh,BR);c.clip();
  // motifs
  let s=kind*97+13;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  if(th==='land'){c.fillStyle='rgba(255,255,255,.08)';
    for(let i=0;i<7;i++){c.save();c.translate(x+r()*bw,y+r()*bh);c.rotate(r()*6);c.beginPath();c.ellipse(0,0,7,3,0,0,7);c.fill();c.restore();}}
  if(th==='sea'){c.strokeStyle='rgba(143,240,255,.18)';c.lineWidth=1.5;
    for(let i=0;i<6;i++){c.beginPath();c.arc(x+r()*bw,y+r()*bh,2+r()*4,0,7);c.stroke();}
    c.strokeStyle='rgba(143,240,255,.14)';c.lineWidth=2;c.beginPath();
    for(let px=0;px<=bw;px+=4)c.lineTo(x+px,y+bh-10+Math.sin(px/9)*2.5);c.stroke();}
  if(th==='trash'){c.fillStyle='rgba(30,22,10,.25)';
    for(let i=0;i<5;i++){c.beginPath();c.ellipse(x+r()*bw,y+r()*bh,6+r()*10,4+r()*6,r()*3,0,7);c.fill();}
    c.fillStyle='rgba(242,193,78,.22)';for(let i=-2;i<bw/10;i++){c.beginPath();c.moveTo(x+i*14,y+bh);c.lineTo(x+i*14+7,y+bh);c.lineTo(x+i*14+13,y+bh-6);c.lineTo(x+i*14+6,y+bh-6);c.fill();}}
  // halo derrière l'emoji (lisibilité)
  const rg=c.createRadialGradient(x+bw/2,y+bh/2,2,x+bw/2,y+bh/2,bh*.62);rg.addColorStop(0,T.glow);rg.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=rg;c.fillRect(x,y,bw,bh);
  // reflet + biseau
  const gl=c.createLinearGradient(0,y,0,y+bh*.55);gl.addColorStop(0,'rgba(255,255,255,.32)');gl.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=gl;rr(c,x+3,y+2,bw-6,bh*.5,BR-3);c.fill();
  c.fillStyle='rgba(0,0,0,.22)';c.fillRect(x,y+bh-5,bw,5);
  c.restore();
  c.strokeStyle=T.edge;c.lineWidth=2;rr(c,x+1,y+1,bw-2,bh-2,BR-1);c.stroke();
  c.strokeStyle=T.rim;c.globalAlpha=.55;c.lineWidth=1.2;rr(c,x+3,y+3,bw-6,bh-6,BR-3);c.stroke();c.globalAlpha=1;
}
function paintWall(c,w,h,kind,seed){
  const x=PAD,y=PAD,bw=w-PAD*2,bh=h-PAD*2;let s=seed*7919+1;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const base={grass:['#8a5a34','#6e4325'],dirt:['#8d5a34','#62391f'],stone:['#9aa0a8','#6b7078']}[kind];
  c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=10;c.shadowOffsetY=5;
  const g=c.createLinearGradient(0,y,0,y+bh);g.addColorStop(0,base[0]);g.addColorStop(1,base[1]);c.fillStyle=g;rr(c,x,y,bw,bh,4);c.fill();c.restore();
  c.save();rr(c,x,y,bw,bh,4);c.clip();
  // pixels / cailloux
  for(let i=0;i<26;i++){const px=x+r()*bw,py=y+r()*bh,sz=3+r()*5;
    c.fillStyle=kind==='stone'?(r()<.5?'rgba(255,255,255,.12)':'rgba(0,0,0,.18)'):(r()<.5?'rgba(255,220,170,.12)':'rgba(0,0,0,.2)');c.fillRect(px,py,sz,sz);}
  if(kind==='stone'){c.strokeStyle='rgba(30,32,36,.45)';c.lineWidth=1.5;for(let k=0;k<2;k++){c.beginPath();let px=x+r()*bw,py=y;c.moveTo(px,py);
    for(let j=0;j<4;j++){px+=(r()-.5)*18;py+=bh/4;c.lineTo(px,py);}c.stroke();}}
  if(kind==='grass'){const gg=c.createLinearGradient(0,y,0,y+18);gg.addColorStop(0,'#7ee05a');gg.addColorStop(1,'#3f9e2e');c.fillStyle=gg;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+bw,y);c.lineTo(x+bw,y+14);
    for(let px=bw;px>=0;px-=6)c.lineTo(x+px,y+14+(px/6%2?6:0));c.closePath();c.fill();
    c.fillStyle='#9ef07a';for(let px=4;px<bw;px+=9)c.fillRect(x+px,y,2,4);}
  c.fillStyle='rgba(255,255,255,.18)';c.fillRect(x,y,bw,2);c.fillStyle='rgba(0,0,0,.3)';c.fillRect(x,y+bh-4,bw,4);
  c.restore();c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=2;rr(c,x+1,y+1,bw-2,bh-2,4);c.stroke();
}
function emojiSprite(e,size){
  return sprite('e'+e+size,size*1.5,size*1.5,(c,w,h)=>{c.font=size+'px '+EMOJI_FONT;c.textAlign='center';c.textBaseline='middle';
    c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=6;c.shadowOffsetY=3;c.fillText(e,w/2,h/2+2);});
}
function vignette(){return sprite('vig',W,H,(c)=>{const g=c.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,W*.68);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,10,20,.55)');c.fillStyle=g;c.fillRect(0,0,W,H);});}

/* éléments vivants du décor (générés une fois) */
const clouds=Array.from({length:6},(_,i)=>({x:i*190+rand(0,80),y:rand(40,180),s:rand(.6,1.2),v:rand(.08,.2)}));
const fishes=Array.from({length:9},(_,i)=>({y:rand(140,440),v:rand(.35,.9)*(i%2?1:-1),o:rand(0,W+200),s:rand(.6,1.2),c:['#ffb703','#fb8500','#ff6b8a','#8ecae6','#ffd166','#f4a261'][i%6],ph:rand(0,6)}));
const bubbles=Array.from({length:28},()=>({x:rand(0,W),y:rand(0,H),r:rand(1.5,5),v:rand(.3,1),ph:rand(0,6)}));
const motes=Array.from({length:40},()=>({x:rand(0,W),y:rand(0,H),r:rand(.6,2),v:rand(.1,.4),ph:rand(0,6)}));
const birds=Array.from({length:4},(_,i)=>({o:i*240,y:rand(60,150),v:rand(.5,.8)}));

function bgLand(p){
  const t=time/1000;
  let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,mix('#5fb8f5','#6d655a',p));g.addColorStop(.6,mix('#bfe6ff','#a69479',p));g.addColorStop(1,mix('#e9f8ff','#c2ab86',p));
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // soleil
  const sx=820,sy=90,sg=ctx.createRadialGradient(sx,sy,10,sx,sy,170);
  sg.addColorStop(0,p<.5?'rgba(255,250,210,.95)':'rgba(230,200,150,.7)');sg.addColorStop(.25,'rgba(255,220,120,'+(.35*(1-p*.6))+')');sg.addColorStop(1,'rgba(255,220,120,0)');
  ctx.fillStyle=sg;ctx.fillRect(sx-170,sy-170,340,340);
  ctx.fillStyle=mix('#fff6c2','#d8c39a',p);ctx.beginPath();ctx.arc(sx,sy,34,0,7);ctx.fill();
  // nuages (deviennent fumée grise)
  for(const c of clouds){const x=((c.x+t*c.v*60)%(W+260))-130;ctx.fillStyle=p<.01?'rgba(255,255,255,.9)':mix('#ffffff','#5d5448',p);ctx.globalAlpha=.85;
    for(const [dx,dy,r] of [[0,0,26],[24,-10,30],[52,0,24],[26,8,24]]){ctx.beginPath();ctx.arc(x+dx*c.s,c.y+dy*c.s,r*c.s,0,7);ctx.fill();}}
  ctx.globalAlpha=1;
  // oiseaux quand l'air est pur
  if(p<.6){ctx.strokeStyle='rgba(30,50,70,'+(.6*(1-p/.6))+')';ctx.lineWidth=2;
    for(const b of birds){const x=((b.o+t*b.v*60)%(W+100))-50,y=b.y+Math.sin(t*2+b.o)*6,f=Math.sin(t*10+b.o)*4;
      ctx.beginPath();ctx.moveTo(x-8,y-f);ctx.quadraticCurveTo(x-3,y-2,x,y);ctx.quadraticCurveTo(x+3,y-2,x+8,y-f);ctx.stroke();}}
  // planète
  ctx.save();ctx.shadowColor=p<.5?'rgba(120,210,255,.9)':'rgba(120,100,80,.6)';ctx.shadowBlur=30;
  ctx.fillStyle=mix('#2a8fd6','#4b5040',p);ctx.beginPath();ctx.arc(W/2,H+330,620,0,7);ctx.fill();ctx.restore();
  ctx.save();ctx.beginPath();ctx.arc(W/2,H+330,620,0,7);ctx.clip();
  const lands=[[300,260,200,60],[560,300,230,70],[760,280,140,50],[430,360,180,50]];
  lands.forEach(([x,y,w,h],i)=>{ctx.fillStyle=mix(i%2?'#3da34a':'#52b85a','#8a6a3c',p);
    ctx.beginPath();ctx.ellipse(x,y+50,w,h,0,0,7);ctx.fill();
    ctx.fillStyle=mix('#8c8f8a','#6f6256',p);ctx.beginPath();ctx.moveTo(x-40,y+40);ctx.lineTo(x,y-5);ctx.lineTo(x+40,y+40);ctx.fill();
    ctx.fillStyle=mix('#ffffff','#9a9288',p);ctx.beginPath();ctx.moveTo(x-12,y+10);ctx.lineTo(x,y-5);ctx.lineTo(x+12,y+10);ctx.fill();
    // petits arbres (deviennent des souches)
    for(let k=0;k<4;k++){const tx=x-w*.6+k*w*.38+20,ty=y+50+Math.sin(k*2+i)*h*.3;
      ctx.fillStyle=mix('#6b4a2b','#4a3a2a',p);ctx.fillRect(tx-1.5,ty-4,3,8);
      if(p<.95){ctx.fillStyle=mix('#2f8f3a','#6b5a3a',p);ctx.globalAlpha=1-p*.9;ctx.beginPath();ctx.moveTo(tx-8,ty-2);ctx.lineTo(tx,ty-20);ctx.lineTo(tx+8,ty-2);ctx.fill();ctx.globalAlpha=1;}}});
  // reflet atmosphère
  const ag=ctx.createRadialGradient(W/2,H+330,560,W/2,H+330,620);ag.addColorStop(0,'rgba(255,255,255,0)');ag.addColorStop(1,'rgba(200,240,255,'+(.45*(1-p))+')');
  ctx.fillStyle=ag;ctx.fillRect(0,0,W,H);
  ctx.restore();
  // brume de pollution
  const hz=ctx.createLinearGradient(0,0,0,H);hz.addColorStop(0,'rgba(70,58,44,'+(p*.15)+')');hz.addColorStop(1,'rgba(70,58,44,'+(p*.45)+')');
  ctx.fillStyle=hz;ctx.fillRect(0,0,W,H);
}
function drawFish(f,x,y,t,a){
  const dir=f.v>0?1:-1,w=Math.sin(t*8+f.ph)*4;
  ctx.save();ctx.translate(x,y);ctx.scale(dir*f.s,f.s);ctx.globalAlpha=a;
  ctx.fillStyle=f.c;ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(-26,-9+w*.4);ctx.lineTo(-26,9+w*.4);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.ellipse(0,0,17,9,0,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.ellipse(2,-3,10,3,0,0,7);ctx.fill();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(9,-2,3,0,7);ctx.fill();ctx.fillStyle='#102030';ctx.beginPath();ctx.arc(10,-2,1.6,0,7);ctx.fill();
  ctx.restore();
}
function bgSea(p){
  const t=time/1000;
  let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,mix('#3fd0ec','#4a5642',p));g.addColorStop(.5,mix('#1689c4','#2c3427',p));g.addColorStop(1,mix('#063f6e','#141914',p));
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // rayons de lumière
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<6;i++){const bx=60+i*170+Math.sin(t*.4+i)*40,sw=50+Math.sin(t*.7+i*2)*18;
    const lg=ctx.createLinearGradient(0,0,0,H*.9);lg.addColorStop(0,'rgba(220,250,255,'+(.16*(1-p))+')');lg.addColorStop(1,'rgba(220,250,255,0)');
    ctx.fillStyle=lg;ctx.beginPath();ctx.moveTo(bx,0);ctx.lineTo(bx+sw,0);ctx.lineTo(bx+sw*.2-120,H*.9);ctx.lineTo(bx-sw*1.6-120,H*.9);ctx.fill();}
  ctx.restore();
  // surface ondulante
  ctx.fillStyle='rgba(255,255,255,'+(.25*(1-p)+.05)+')';ctx.beginPath();ctx.moveTo(0,0);
  for(let x=0;x<=W;x+=16)ctx.lineTo(x,6+Math.sin(x/40+t*2)*4);ctx.lineTo(W,0);ctx.fill();
  // poissons (disparaissent avec la pollution)
  if(p<.98)for(const f of fishes){const x=((f.o+t*f.v*60)%(W+200)+W+200)%(W+200)-100,y=f.y+Math.sin(t*1.5+f.ph)*10;drawFish(f,x,y,t,(1-p)*.85);}
  // bulles
  ctx.strokeStyle='rgba(255,255,255,'+(.55*(1-p*.7))+')';ctx.lineWidth=1.3;
  for(const b of bubbles){const y=((b.y-t*b.v*60)%H+H)%H,x=b.x+Math.sin(t*2+b.ph)*6;
    ctx.beginPath();ctx.arc(x,y,b.r,0,7);ctx.stroke();ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(x-b.r*.35,y-b.r*.35,b.r*.3,0,7);ctx.fill();}
  // particules troubles
  if(p>.05){ctx.fillStyle='rgba(90,80,60,'+(p*.5)+')';for(const m of motes){const x=(m.x+Math.sin(t+m.ph)*20),y=((m.y+t*m.v*30)%H);ctx.fillRect(x,y,m.r*2,m.r*2);}}
  // fond : sable, algues et coraux
  ctx.fillStyle=mix('#e8d59a','#5b5240',p);ctx.beginPath();ctx.ellipse(W/2,H+30,W*.7,70,0,0,7);ctx.fill();
  ctx.fillStyle=mix('#d4bf82','#4d4535',p);for(let i=0;i<9;i++){ctx.beginPath();ctx.ellipse(120+i*90,H-8+Math.sin(i)*3,18,3,0,0,7);ctx.fill();}
  ctx.lineCap='round';
  for(let i=0;i<10;i++){const x=30+i*100+(i%3)*14,hh=60+(i%4)*22;ctx.strokeStyle=mix('#2fbf71','#4d5345',p);ctx.lineWidth=5;
    ctx.beginPath();ctx.moveTo(x,H);ctx.quadraticCurveTo(x+Math.sin(t*1.2+i)*18,H-hh/2,x+Math.sin(t*1.2+i+1)*12,H-hh);ctx.stroke();}
  for(let i=0;i<12;i++){const x=40+i*80;ctx.fillStyle=mix(['#ff6b8a','#ffa94d','#c77dff'][i%3],'#5a5f55',p);
    ctx.beginPath();ctx.ellipse(x,H-14,12,28+(i%3)*10,Math.sin(t*1.4+i)*.15,0,7);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,'+(.25*(1-p))+')';ctx.beginPath();ctx.arc(x-3,H-30-(i%3)*8,3,0,7);ctx.fill();}
}
function bgWall(){
  const t=time/1000;
  let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#16202b');g.addColorStop(1,'#070b10');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // lumière mystérieuse derrière le mur
  const pulse=.5+Math.sin(t*1.5)*.15,lg=ctx.createRadialGradient(W/2,150,10,W/2,150,420);
  lg.addColorStop(0,'rgba(120,220,255,'+(.35*pulse)+')');lg.addColorStop(.5,'rgba(61,220,132,'+(.12*pulse)+')');lg.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=lg;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(200,240,255,.5)';for(const m of motes){const x=m.x+Math.sin(t*.6+m.ph)*14,y=((m.y-t*m.v*20)%H+H)%H;ctx.globalAlpha=.3+Math.sin(t*2+m.ph)*.25;ctx.beginPath();ctx.arc(x,y,m.r,0,7);ctx.fill();}
  ctx.globalAlpha=1;
}
function drawBrick(b,L){
  const th=themeOf(L),sw=b.w+PAD*2,sh=b.h+PAD*2;
  if(th==='wall'){const k=b.e+((b.shake*5)|0);ctx.drawImage(sprite('w'+k+b.w,sw,sh,(c,w,h)=>paintWall(c,w,h,b.e,(b.shake*5)|0)),b.x-PAD,b.y-PAD,sw,sh);return;}
  const kind=(b.shake*3)|0;
  ctx.drawImage(sprite(th+kind+b.w,sw,sh,(c,w,h)=>paintTile(c,w,h,th,kind)),b.x-PAD,b.y-PAD,sw,sh);
  const bob=Math.sin(time/600+b.shake*9)*1.5,es=emojiSprite(b.e,36);
  ctx.drawImage(es,b.x+b.w/2-27,b.y+b.h/2-27+bob,54,54);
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
    ctx.fillStyle='rgba(255,255,255,'+(.45*(1-b.dying))+')';ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,b.h,L.mode==='wall'?4:14);ctx.fill();
    ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,b.h,L.mode==='wall'?4:14);ctx.clip();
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
  const s=paddle.squash,w=paddle.w*(1+s*.12),h=paddle.h*(1-s*.3),y=paddle.y+s*3,x=paddle.x-w/2,top=y-h/2;
  // ombre portée + halo
  ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(paddle.x,y+h/2+6,w*.45,4,0,0,7);ctx.fill();
  ctx.save();ctx.shadowColor='rgba(61,220,132,.75)';ctx.shadowBlur=18+s*14;
  const g=ctx.createLinearGradient(0,top,0,top+h);g.addColorStop(0,'#ffffff');g.addColorStop(.55,'#d8f6e6');g.addColorStop(1,'#86d3a8');
  ctx.fillStyle=g;rr(ctx,x,top,w,h,h/2);ctx.fill();ctx.restore();
  // embouts verts
  ctx.save();rr(ctx,x,top,w,h,h/2);ctx.clip();
  const eg=ctx.createLinearGradient(0,top,0,top+h);eg.addColorStop(0,'#5ef0a0');eg.addColorStop(1,'#139152');ctx.fillStyle=eg;
  ctx.fillRect(x,top,16,h);ctx.fillRect(x+w-16,top,16,h);
  // bande lumineuse centrale
  const cg=ctx.createLinearGradient(x,0,x+w,0);cg.addColorStop(0,'rgba(61,220,132,0)');cg.addColorStop(.5,'rgba(61,220,132,'+(.8+s*.2)+')');cg.addColorStop(1,'rgba(61,220,132,0)');
  ctx.fillStyle=cg;ctx.fillRect(x+16,y-1.5,w-32,3);
  ctx.fillStyle='rgba(255,255,255,.7)';ctx.fillRect(x+10,top+2,w-20,2);
  ctx.restore();
  ctx.strokeStyle='rgba(10,70,40,.6)';ctx.lineWidth=1.5;rr(ctx,x,top,w,h,h/2);ctx.stroke();
}
function drawBall(b,L){
  // traînée
  const tc=b.fire?'255,140,40':L.balls?'255,255,255':'110,231,140';
  for(let i=0;i<b.trail.length;i++){const p=b.trail[i],k=i/b.trail.length;
    ctx.fillStyle='rgba('+tc+','+(k*(b.fire?.6:.35))+')';ctx.beginPath();ctx.arc(p.x,p.y,b.r*k*(b.fire?1.2:.9),0,7);ctx.fill();}
  if(L.balls){
    const hg=ctx.createRadialGradient(b.x,b.y,2,b.x,b.y,b.r*2);hg.addColorStop(0,'rgba(255,255,255,.55)');hg.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=hg;ctx.beginPath();ctx.arc(b.x,b.y,b.r*2,0,7);ctx.fill();
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.spin);ctx.drawImage(emojiSprite(b.e,26),-19.5,-19.5,39,39);ctx.restore();
  }else{
    const hg=ctx.createRadialGradient(b.x,b.y,b.r,b.x,b.y,b.r*2.4);hg.addColorStop(0,'rgba(61,220,132,.5)');hg.addColorStop(1,'rgba(61,220,132,0)');
    ctx.fillStyle=hg;ctx.beginPath();ctx.arc(b.x,b.y,b.r*2.4,0,7);ctx.fill();
    const sg=ctx.createRadialGradient(b.x-4,b.y-5,1,b.x,b.y,b.r+3);sg.addColorStop(0,'#c9ffe0');sg.addColorStop(.35,'#3ddc84');sg.addColorStop(1,'#0d7a43');
    ctx.fillStyle=sg;ctx.beginPath();ctx.arc(b.x,b.y,b.r+3,0,7);ctx.fill();
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.spin);ctx.font='bold 16px '+EMOJI_FONT;ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('♻',0,1);ctx.restore();
  }
  if(b.fire){const fg=ctx.createRadialGradient(b.x,b.y,2,b.x,b.y,b.r*2.6);fg.addColorStop(0,'rgba(255,240,180,.9)');fg.addColorStop(.4,'rgba(255,120,30,.6)');fg.addColorStop(1,'rgba(255,60,0,0)');
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=fg;ctx.beginPath();ctx.arc(b.x,b.y,b.r*2.6,0,7);ctx.fill();ctx.restore();}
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
    ctx.fillStyle=t.c||'#fff36b';ctx.fillText(t.t,0,0);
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
  drawDrops();drawPaddle();
  if(state!=='done'||L.mode!=='wall')balls.forEach(b=>drawBall(b,L));
  drawParts();drawTexts();
  ctx.drawImage(vignette(),0,0,W,H);
  drawEffects();drawMiniEarth();
  if(intro>0){ctx.fillStyle='rgba(5,12,20,'+intro+')';ctx.fillRect(-20,-20,W+40,H+40);}
  if(fade>0){ctx.fillStyle='rgba(255,255,255,'+Math.max(0,fade-.4)+')';ctx.fillRect(-20,-20,W+40,H+40);}
}
const mini=$('#hEarth'),mctx=mini.getContext('2d');let miniP=-1;
function drawMiniEarth(){
  const L=LEVELS[li],p=L.env==='wall'?0:pd;if(Math.abs(p-miniP)<.004)return;miniP=p;
  const S=mini.width=mini.height=Math.round(38*DPR),c=mctx,r=S/2-2;c.clearRect(0,0,S,S);
  c.save();c.beginPath();c.arc(S/2,S/2,r,0,7);c.clip();
  c.fillStyle=mix('#2a8fd6','#4b5040',p);c.fillRect(0,0,S,S);
  c.fillStyle=mix('#52c35a','#8a6a3c',p);
  for(const [x,y,w,h] of [[.3,.32,.22,.14],[.62,.55,.2,.2],[.4,.72,.15,.1],[.75,.28,.1,.08]]){c.beginPath();c.ellipse(x*S,y*S,w*S,h*S,.4,0,7);c.fill();}
  c.fillStyle='rgba(70,58,44,'+(p*.45)+')';c.fillRect(0,0,S,S);
  const g=c.createRadialGradient(S*.35,S*.3,1,S/2,S/2,r);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(.6,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,30,.45)');
  c.fillStyle=g;c.fillRect(0,0,S,S);c.restore();
  mini.style.filter='drop-shadow(0 0 '+(8*(1-p))+'px rgba(76,201,240,.9))';
  mini.title='État de la planète : '+(p<.15?'propre':p<.6?'abîmée':'très polluée');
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
  if(dead)return;
  if(!pause&&$('#game').classList.contains('on')){update(dt);draw();}
  raf=requestAnimationFrame(frame);
}

/* ---------- Commandes ---------- */
const gameOn=()=>$('#game').classList.contains('on');
on(window,'keydown',e=>{keys[e.key]=true;if(!gameOn())return;
  if(e.code==='Space'||e.key==='ArrowLeft'||e.key==='ArrowRight')e.preventDefault();
  if(e.code==='Space'){$('#ov').classList.contains('on')?(ovAction&&ovAction()):launch();}
  if(e.key==='p'||e.key==='P')togglePause();});
on(window,'keyup',e=>keys[e.key]=false);
on(window,'blur',()=>{keys={};});
function pointer(cx){const r=cv.getBoundingClientRect();paddle.x=(cx-r.left)/r.width*W;}
cv.addEventListener('mousemove',e=>pointer(e.clientX));
cv.addEventListener('touchmove',e=>{e.preventDefault();pointer(e.touches[0].clientX);},{passive:false});
cv.addEventListener('touchstart',e=>{pointer(e.touches[0].clientX);});
$('#game').addEventListener('click',()=>{ if(ovAction&&!$('#ovBtn'))ovAction(); else if($('#ov').classList.contains('on')&&ovAction&&LEVELS[li]&&state==='ready')ovAction(); else launch();});
$('#game').addEventListener('touchend',()=>{if(state==='ready'&&!$('#ov').classList.contains('on'))launch();});
function togglePause(){
  if(state==='over'||state==='done')return;
  pause=!pause;
  Sound.duck(pause);
  if(pause)showOverlay('Pause','La partie est en pause.','Reprendre',()=>{pause=false;Sound.duck(false);hideOverlay();});
  else hideOverlay();
}
$('#hPause').onclick=e=>{e.stopPropagation();togglePause();};

/* ---------- Audio : déblocage au premier geste + bouton muet ---------- */
['pointerdown','keydown','touchstart'].forEach(ev=>on(root,ev,()=>Sound.unlock(),{once:true,passive:true}));
on(window,'keydown',()=>{if(gameOn())Sound.unlock();});
function refreshMute(){const m=Sound.muted,b=$('#btnMute');b.textContent=m?'🔇':'🔊';b.setAttribute('aria-pressed',m);b.title=m?'Activer le son (M)':'Couper le son (M)';}
$('#btnMute').onclick=e=>{e.stopPropagation();Sound.unlock();Sound.toggle();refreshMute();};
on(window,'keydown',e=>{if((e.key==='m'||e.key==='M')&&root.isConnected&&!/INPUT|TEXTAREA/.test((e.target||{}).tagName||'')){Sound.toggle();refreshMute();}});
root.querySelectorAll('.btn').forEach(b=>b.addEventListener('click',()=>Sound.click()));
refreshMute();

/* ---------- Navigation ---------- */
$('#btnPlay').onclick=()=>loadLevel(0);
$('#btnHow').onclick=()=>show('how');
$('#btnStart').onclick=()=>loadLevel(0);
$('#btnVideoNext').onclick=()=>loadLevel(2);
$('#btnReplay').onclick=()=>{pollution={land:0,sea:0};loadLevel(0);};
$('#btnHome').onclick=()=>show('home');
$('#videoSlot').addEventListener('pointerdown',()=>{$('#videoSlot').dataset.played='1';});
setupVideo(videoUrl);
raf=requestAnimationFrame(frame);

/* ---------- API publique de cette instance ---------- */
const api={
  root,
  show,                                   // show('home'|'how'|'game'|'video'|'final')
  start(){loadLevel(0);},                 // lance directement le niveau 1
  destroy(){dead=true;cancelAnimationFrame(raf);Planet3D.stop();
    listeners.forEach(([t,ev,fn,o])=>t.removeEventListener(ev,fn,o));root.remove();},
  debug:{                                 // aides pour tester rapidement
    loadLevel,
    winLevel(){bricks.forEach(b=>{if(b.alive)kill(b,b.x+b.w/2,b.y+b.h/2);});},
    bonus(k){applyBonus({x:paddle.x,k});},
    autoplay(on){clearInterval(api._ap);if(on)api._ap=setInterval(()=>{if(balls[0])paddle.x=balls[0].x+8;},5);},
    get state(){return{level:li+1,lives,left,state,balls:balls.length,pollution:+pd.toFixed(2),fx:{...fx}};}
  }
};
return api;
}

window.CleanThePlanet={mount,version:'2.0'};
})();
