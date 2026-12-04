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
    start(cv){if(!renderer)init(cv);running=true;resize();cam.position.set(0,0,innerWidth>innerHeight?7.4:8.5);
      cam.position.x=0;cam.lookAt(0,0,0);earth.position.x=clouds.position.x=scene.children[2].position.x=innerWidth>innerHeight?2.1:0;
      cancelAnimationFrame(raf);loop();},
    stop(){running=false;cancelAnimationFrame(raf);}
  };
})();
