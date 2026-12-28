{
const $=id=>document.getElementById(id), T=window.THREE;
const rnd=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY='biofighter-save-1';

// ---------- превращения и враги ----------
const POW=[
 {id:'giant',n:'Гигант',k:40,c:'#d9660b',drain:7,d:'Клетки растут — ты становишься огромным. Удары сильнее, прыжок бьёт по земле.',i:'M12 2l5 5h-3v10h3l-5 5-5-5h3V7H7z'},
 {id:'balloon',n:'Шар',k:90,c:'#0b8fa8',drain:6,d:'Набери воздуха и надуйся. Держи прыжок, чтобы лететь, а удар в воздухе рушит тебя вниз.',i:'M12 2a7.500 7.500 0 0 1 2 14.700l1 2.300H9l1-2.300A7.500 7.500 0 0 1 12 2zM11 20h2v3h-2z'},
 {id:'rubber',n:'Резина',k:150,c:'#d8324a',drain:6,d:'Эластин на максимум: руки тянутся через полгорода, а враги отскакивают.',i:'M2 14q3-12 6 0t6 0 6 0l2 1q-4 13-8 2-3 8-6 0-3 6-6 0z'},
 {id:'phage',n:'Фагоцит',k:210,c:'#7a3fd0',drain:8,d:'Стань клеткой-пожирателем. Поглощай бактерий и лечись.',i:'M12 2c3 0 4 3 7 3s3 4 2 7 1 5-2 7-5 0-7 3-5-2-7-2-4-3-2-6-2-5 0-7 4-1 9-5zM10 9a3.500 3.500 0 1 0 .1 0z'},
 {id:'spark',n:'Молния',k:280,c:'#b98500',drain:8,d:'Нервный импульс: ты быстрее всех, а молния скачет по врагам.',i:'M13 1L4 14h6l-1 9 10-13h-6z'},
 {id:'anti',n:'Антитела',k:350,c:'#0f8a4a',drain:8,d:'Стреляй антителами в форме Y. Они сами находят цель.',i:'M4 2l2-1 6 8 6-8 2 1-6.500 10V23h-3V12z'}];
const FOE=[
 {n:'Кокк',hp:22,sp:6,dmg:6,c:0xf04fa0,i:'Круглая бактерия. Самая простая форма, но их бывает много.'},
 {n:'Бацилла со жгутиком',hp:34,sp:9.5,dmg:8,c:0xff8a1f,i:'Жгутик крутится как винт, поэтому она плавает быстрее.'},
 {n:'Спирилла',hp:46,sp:10.5,dmg:10,c:0x9a55f0,i:'Извитая бактерия. Движется змейкой, попасть труднее.'},
 {n:'Бактерия в капсуле',hp:60,sp:7.5,dmg:12,c:0x27b8e8,sh:45,i:'Слизистая капсула прячет её от иммунитета. Сначала сбей капсулу.'},
 {n:'Делящаяся бактерия',hp:62,sp:8.5,dmg:12,c:0xe83a3a,i:'Бактерии размножаются делением. Из одной побеждённой выскочат две.'},
 {n:'Токсичная бактерия',hp:85,sp:7,dmg:14,c:0xd6c318,i:'Выделяет токсины — ядовитые вещества. Уклоняйся от капель.'},
 {n:'Супербактерия',hp:520,sp:6.5,dmg:20,c:0x6b1fb0,sh:140,i:'Устойчива к антибиотикам. Одолеть её помогут знания и превращения.'}];
const BOSS=6;

// ---------- сохранение ----------
const blank=()=>({k:0,wave:1,best:0,seen:0,mute:false,dna:0,wins:0,reb:0,world:0,gift:0,up:{book:0,hit:0,hp:0,en:0}});
let S=blank();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
// уровень L стоит 30+6*(L-1) знаний
const lvl=()=>1+Math.floor((-27+Math.sqrt(729+12*Math.floor(S.k)))/6), lvStart=l=>(l-1)*(27+3*(l-1)), maxHp=()=>100+(lvl()-1)*15+S.up.hp*20, maxEn=()=>100+(lvl()-1)*8+S.up.en*20, power=()=>(10+(lvl()-1)*2.5)*(1+S.up.hit*.15);
const rate=()=>(1+S.up.book)*(1+S.reb);
const short=n=>n>=1e6?(n/1e6).toFixed(1)+' млн':n>=1e4?(n/1e3).toFixed(1)+' тыс.':''+Math.floor(n);
const WORLD=[{n:'Город',best:0,m:1,hp:1,sky:[0xb3e6ff,0x126bed],g:['#22b455','#1ea44c','#2abd5e'],tree:0x149a43,d:'Дом, школа и первые микробы.'},
 {n:'Зима',best:5,m:2,hp:1.4,sky:[0xe6eefb,0x7ea3da],g:['#dfeaf8','#c6d6ec','#f1f7ff'],tree:0xc9dcf0,d:'Метель. Бактерии крепче, ДНК вдвое больше.'},
 {n:'Организм',best:10,m:3,hp:1.9,sky:[0xff9a94,0x8c1238],g:['#d9566a','#c44459','#e66d7e'],tree:0xff8fa3,d:'Ты внутри тела. Самые живучие враги, ДНК втрое больше.'}];

// ---------- звук ----------
let ac;
function snd(f,t=.12,type='square',to=f,v=.06){
  if(S.mute||!ac)return;
  const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;
  o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),n+t);
  g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0001,n+t);
  o.connect(g).connect(ac.destination);o.start();o.stop(n+t);
}
const tune=a=>a.forEach((f,i)=>setTimeout(()=>snd(f,.18,'triangle',f,.1),i*95));
function wakeAudio(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}}

function start(data){
try{S=Object.assign(blank(),JSON.parse(localStorage.getItem(KEY)||'null'))}catch(e){}
if(data&&data.k!=null)S=Object.assign(blank(),data);
let ren;
try{ren=new T.WebGLRenderer({canvas:$('c'),antialias:true})}catch(e){}
if(!ren){$('bStart').textContent='Нужен браузер с 3D (WebGL)';return}

// ---------- сцена ----------
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.1,500);
scene.fog=new T.Fog(0xa8dcff,110,260);
const skyU={a:{value:new T.Color()},b:{value:new T.Color()}};
const SKY=new T.Mesh(new T.SphereGeometry(240,24,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:skyU,
  vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 a;uniform vec3 b;varying vec3 p;void main(){float h=clamp(normalize(p).y*1.7,0.,1.);gl_FragColor=vec4(mix(a,b,h),1.);\n#include <colorspace_fragment>\n}'}));
scene.add(SKY);
scene.add(new T.HemisphereLight(0xf2f8ff,0x9fc4a2,2.5));
const sun=new T.DirectionalLight(0xfff3da,2.5);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;
Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:170});
scene.add(sun,sun.target);

const mats={};
const M=(c,o)=>{const k=c+JSON.stringify(o||'');return mats[k]||(mats[k]=new T.MeshStandardMaterial({color:c,roughness:.75,...o}))};
const BOX=new T.BoxGeometry(1,1,1),SPH=new T.SphereGeometry(1,24,16),CYL=new T.CylinderGeometry(1,1,1,16);
function mesh(g,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,par=scene,sh=true){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=o.receiveShadow=sh;par.add(o);return o}
const box=(c,x,y,z,sx,sy,sz,par,o)=>mesh(BOX,M(c,o),x,y,z,sx,sy,sz,par);
function canvasTex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}

// земля с «шипами» как у конструктора
const studs=WORLD.map(w=>{const t=canvasTex(128,128,g=>{g.fillStyle=w.g[0];g.fillRect(0,0,128,128);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle=w.g[1];g.beginPath();g.arc(17+i*32,18+j*32,9,0,7);g.fill();g.fillStyle=w.g[2];g.beginPath();g.arc(16+i*32,16+j*32,8,0,7);g.fill()}});
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(55,55);return t});
const town=new T.Group();scene.add(town);
const ground=new T.Mesh(new T.PlaneGeometry(440,440),new T.MeshStandardMaterial({map:studs[0],roughness:.9}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
box(0x8d93a3,0,.03,8,130,.1,11,town);for(let x=-60;x<=60;x+=10)box(0xffffff,x,.09,8,5,.04,.5,town);

const solids=[],rects=[],LIM=62;
function tree(x,z,s=1,solid=true){box(0x7a4a2a,x,4*s,z,1.8*s,8*s,1.8*s);
  mesh(SPH,M(0x149a43),x,10*s,z,4.8*s);mesh(SPH,M(0x1cb353),x+2.6*s,8.600*s,z+1.6*s,3.1*s);mesh(SPH,M(0x128a3b),x-2.6*s,8.800*s,z-1*s,3.300*s);
  if(solid)solids.push([x,z,1.5*s])}
function house(x,z,c,roof,ry){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;town.add(g);
  box(c,0,6,0,20,12,16,g);
  const r=mesh(new T.CylinderGeometry(.1,13.500,8,4,1),M(roof),0,16,0,1,1,1,g);r.rotation.y=Math.PI/4;r.scale.set(1.15,1,1);
  box(0xfff7e4,0,3.500,8.1,4,7,.5,g);box(0x7b4a2b,0,3.300,8.300,3.200,6.400,.4,g);mesh(SPH,M(0xffd21f),1.1,3.300,8.600,.25,.25,.25,g);
  for(const s of[-6.2,6.2]){box(0xffffff,s,6.500,8.1,4.400,4.400,.4,g);box(0x8fd6ff,s,6.500,8.300,3.600,3.600,.3,g,{roughness:.2});box(0xffffff,s,6.500,8.500,.3,3.600,.2,g);box(0xffffff,s,6.500,8.500,3.600,.3,.2,g)}}
[[-58,82,0x16b7f2,0xe8823a,Math.PI],[-28,84,0xffd23f,0xc23a3a,Math.PI],[4,84,0xf26a8d,0x4c5b9c,Math.PI],[36,84,0xffffff,0x39a86b,Math.PI],[66,80,0xa783f0,0xf0a030,Math.PI],
 [-84,46,0xff8f5a,0x3f6fc0,Math.PI/2],[-84,12,0xffffff,0xd0454f,Math.PI/2],[-84,-24,0x5ad1c0,0x7d4fb0,Math.PI/2],
 [84,46,0x16b7f2,0xf0c030,-Math.PI/2],[84,12,0xffd23f,0x3f7fd0,-Math.PI/2],[84,-24,0xf26a8d,0x5c5c74,-Math.PI/2]].forEach(a=>house(...a));
[[-42,-10],[44,-14],[-46,38],[48,34],[-18,52],[22,54]].forEach(([x,z])=>tree(x,z,rnd(.85,1.1)));
for(let i=0;i<30;i++){const a=i/30*6.283;tree(Math.cos(a)*112,Math.sin(a)*112,rnd(1.3,2),false)}
const clouds=[];for(let i=0;i<9;i++){const g=new T.Group();g.position.set(rnd(-150,150),rnd(48,72),rnd(-150,150));scene.add(g);
  for(let j=0;j<4;j++)mesh(SPH,M(0xffffff,{emissive:0x9fb8d0,fog:false}),j*6-9,rnd(-1,1),rnd(-2,2),rnd(4,7),rnd(3,4.500),5,g,false);clouds.push(g)}

const snow=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0xffffff,size:.5,transparent:true,opacity:.9}));
{const a=new Float32Array(1500);for(let i=0;i<1500;i++)a[i]=rnd(-32,32);snow.geometry.setAttribute('position',new T.BufferAttribute(a,3));snow.frustumCulled=false;scene.add(snow)}
function setWorld(){const w=WORLD[S.world];skyU.a.value.set(w.sky[0]);skyU.b.value.set(w.sky[1]);scene.fog.color.set(w.sky[0]);scene.fog.near=S.world===1?50:110;ground.material.map=studs[S.world];town.visible=S.world<2;snow.visible=S.world===1;
  [0x149a43,0x1cb353,0x128a3b].forEach((c,i)=>M(c).color.set(S.world?w.tree:c).multiplyScalar(S.world?1-i*.08:1))}
setWorld();
// ---------- школа ----------
const DESK={x:0,z:-46};
box(0xc98d52,0,.1,-48.500,44,.3,27);for(let i=-20;i<=20;i+=4)box(0xb57b43,i,.27,-48.500,.15,.03,27);
box(0x1b49b8,0,8,-62,44,16,1);box(0xf7deb0,0,2.500,-61.400,44,5,.5);
for(const s of[-1,1]){box(0xf7deb0,s*22,2.500,-49,1,5,26);box(0x1b49b8,s*22,8,-55,1,6,14);rects.push([s*22,-49,.9,13.300])}
rects.push([0,-62.500,23,1.200]);
box(0xffffff,0,16.3,-62,45,.8,1.600);
const board=mesh(new T.PlaneGeometry(22,8),new T.MeshStandardMaterial({map:canvasTex(1024,372,(g,w,h)=>{
  g.fillStyle='#17553d';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.fillStyle='#fff';g.lineWidth=5;
  g.font='700 60px Montserrat,Arial';g.fillText('Биология',40,80);g.font='500 34px Montserrat,Arial';
  g.beginPath();g.ellipse(250,230,165,95,0,0,7);g.stroke();g.beginPath();g.arc(225,225,38,0,7);g.stroke();g.fillText('ядро',188,300);
  g.beginPath();g.ellipse(335,205,40,18,.4,0,7);g.stroke();g.fillText('клетка',470,240);g.beginPath();g.moveTo(460,230);g.lineTo(420,230);g.stroke();
  for(const p of[0,Math.PI]){g.beginPath();for(let x=0;x<=330;x+=6)g.lineTo(640+x,190+Math.sin(x/34+p)*70);g.stroke()}
  for(let x=20;x<330;x+=26){const s=Math.sin(x/34)*70;g.beginPath();g.moveTo(640+x,190+s);g.lineTo(640+x,190-s);g.stroke()}
  g.fillText('ДНК',770,320)}),roughness:.9}),0,9.500,-61.400);
box(0x8a5a30,0,5.300,-61,23,.5,1);box(0x8a5a30,0,13.700,-61.300,23,.5,.6);box(0x8a5a30,-11.300,9.500,-61.300,.5,8.500,.6);box(0x8a5a30,11.300,9.500,-61.300,.5,8.500,.6);
function desk(x,z,main){const c=main?0xffc21a:0xb06f3a;box(c,x,3,z-2.300,5,.4,2.600);for(const a of[-2.200,2.200])for(const b of[-3.300,-1.300])box(0x4a5268,x+a,1.500,z+b,.3,3,.3);
  box(0x2d63d8,x,1.850,z+.2,2.400,.3,2.200);box(0x2d63d8,x,3.400,z+1.350,2.400,2.200,.3);for(const a of[-1,1])for(const b of[-.7,1.200])box(0x4a5268,x+a,.9,z+b,.2,1.800,.2);
  box(0xffffff,x-.6,3.260,z-2.400,1.600,.1,1.500);box(0xffffff,x+.9,3.300,z-2.300,1.100,.18,1.500);box(0x2fae5e,x+.9,3.420,z-2.300,1.150,.08,1.550);
  solids.push([x,z-1,main?1.500:2.400])}
desk(0,DESK.z,true);[[-12,-42],[12,-42],[-12,-51],[12,-51]].forEach(a=>desk(...a));
const mark=new T.Group();mark.position.set(0,9.500,DESK.z);scene.add(mark);
{const c=mesh(new T.ConeGeometry(1.300,2.200,4),M(0xffd21f,{emissive:0xb98a00}),0,0,0,1,1,1,mark,false);c.rotation.x=Math.PI}
const ring=mesh(new T.TorusGeometry(4.600,.2,8,40),M(0xffd21f,{emissive:0xc09000}),0,.35,DESK.z,1,1,1,scene,false);ring.rotation.x=Math.PI/2;

// ---------- герой ----------
const SKIN=0xe0a878,HOOD=0x45422f,HOOD2=0x37351f,PANTS=0x23262f,HAIR=0x14131a;
const hero=new T.Group();scene.add(hero);
const H={};
{
 const camo=canvasTex(256,256,(g)=>{g.fillStyle='#45422f';g.fillRect(0,0,256,256);
  g.strokeStyle='#37351f';g.lineWidth=5;g.beginPath();g.moveTo(52,150);g.lineTo(36,216);g.lineTo(220,216);g.lineTo(204,150);g.closePath();g.stroke();
  g.fillStyle='#2b2917';g.fillRect(0,240,256,16);
  g.lineWidth=20;g.lineCap='round';['#6d7350','#23281c'].forEach((c,i)=>{g.strokeStyle=c;g.beginPath();g.moveTo(66+i*7,122+i*6);g.lineTo(86+i*7,84+i*6);g.lineTo(106+i*7,122+i*6);g.stroke()});
  g.fillStyle='#12402c';g.beginPath();g.moveTo(92,0);g.lineTo(164,0);g.lineTo(128,40);g.fill();
  g.lineCap='round';g.strokeStyle='#8a8663';g.lineWidth=6;for(const x of[104,152]){g.beginPath();g.moveTo(x,28);g.lineTo(x+(x<128?-6:6),112);g.stroke()}
  g.fillStyle='#11131a';for(const x of[104,152]){g.beginPath();g.arc(x,28,8,0,7);g.fill()}});
 const hm=M(HOOD,{roughness:.9}),front=new T.MeshStandardMaterial({map:camo,roughness:.9});
 H.torso=mesh(BOX,[hm,hm,hm,hm,front,hm],0,3,0,2,2,1,hero);
 H.ball=mesh(SPH,M(HOOD,{roughness:.45}),0,2.900,0,.01,.01,.01,hero);
 H.head=new T.Group();H.head.position.y=4;hero.add(H.head);
 const pts=[[0,0],[.42,0],[.56,.05],[.64,.18],[.64,1.020],[.56,1.150],[.42,1.200],[0,1.200]].map(p=>new T.Vector2(...p));
 mesh(new T.LatheGeometry(pts,28),M(SKIN,{roughness:.6}),0,0,0,1,1,1,H.head);
 const faceTex=mood=>canvasTex(512,512,(g)=>{ // брови, веснушки, спокойная улыбка
  g.fillStyle='#e8957f55';for(const x of[120,392]){g.beginPath();g.ellipse(x,318,52,34,0,0,7);g.fill()}
  g.fillStyle='#15120f';for(const x of[172,340]){g.beginPath();g.ellipse(x,238,23,36,0,0,7);g.fill()}
  g.fillStyle='#fff';for(const x of[180,348]){g.beginPath();g.arc(x,224,8,0,7);g.fill()}
  g.strokeStyle='#1d1612';g.lineCap='round';g.lineWidth=20;const d=mood?22:0;
  g.beginPath();g.moveTo(122,178-d/2);g.quadraticCurveTo(168,150+d/2,212,170+d);g.stroke();g.beginPath();g.moveTo(390,170-d/2);g.quadraticCurveTo(344,142+d/2,300,166+d);g.stroke();
  g.fillStyle='#a8663f';[[98,296],[118,310],[138,298],[128,326],[104,332],[152,316],[168,304],[346,304],[364,316],[382,298],[398,314],[376,330],[412,296],[404,334],[356,330]].forEach(([x,y],i)=>{g.beginPath();g.arc(x,y,4+i%3,0,7);g.fill()});
  g.strokeStyle='#5d2b20';g.lineWidth=11;g.beginPath();if(mood){g.moveTo(206,378);g.quadraticCurveTo(256,364,306,378)}else{g.moveTo(196,360);g.quadraticCurveTo(256,398,322,352)}g.stroke()});
 H.faces=[faceTex(0),faceTex(1)];
 H.face=mesh(new T.CylinderGeometry(.650,.650,1.100,24,1,true,-1.05,2.100),new T.MeshStandardMaterial({map:H.faces[0],transparent:true,roughness:.6}),0,.560,0,1,1,1,H.head,false);
 for(const s of[-1,1])mesh(SPH,M(SKIN,{roughness:.6}),s*.670,.580,-.02,.1,.2,.150,H.head);
 const hair=new T.Group();H.head.add(hair);const hmat=M(HAIR,{roughness:.55});
 mesh(new T.SphereGeometry(.74,24,12,0,6.300,0,1.500),hmat,0,.840,-.05,1,.72,1,hair);
 mesh(new T.CylinderGeometry(.700,.690,.62,24,1,true,Math.PI/2+.12,Math.PI-.24),new T.MeshStandardMaterial({color:HAIR,roughness:.6,side:T.DoubleSide}),0,.640,-.03,1,1,1,hair);
 for(let i=0;i<9;i++){const a=(i-4)*.27,o=mesh(new T.ConeGeometry(.13,.34,4),hmat,Math.sin(a)*.62,1.020-Math.abs(i-4)*.012,Math.cos(a)*.62,1,1,1,hair);o.rotation.set(Math.PI-.15,a,(i%2?.22:-.15))}
 for(let i=0;i<26;i++){const a=i*2.400,r=.08+.52*Math.sqrt(i/26),o=mesh(new T.ConeGeometry(.12,.26,4),hmat,Math.cos(a)*r,1.370-r*r*.620,Math.sin(a)*r-.05,1,1,1,hair);o.rotation.set(Math.sin(a)*r+.35,a,-Math.cos(a)*r)}
 const hood=mesh(new T.TorusGeometry(.66,.2,8,20,Math.PI*1.500),hm,0,4.030,-.1,1,1,1,hero);hood.rotation.set(Math.PI/2,0,Math.PI*.750+Math.PI);H.hood=hood;
 H.neck=mesh(CYL,M(SKIN),0,4,0,.35,.01,.35,hero);
 const limb=(x,y,c,hand,l)=>{const p=new T.Group();p.position.set(x,y,0);hero.add(p);
  p.sl=mesh(BOX,M(c,{roughness:.9}),0,-l/2,0,.98,l,.98,p);p.hand=mesh(BOX,M(hand,{roughness:.6}),0,-l-.24,0,.9,.480,.9,p);p.l=l;
  p.len=k=>{p.sl.scale.y=k;p.sl.position.y=-k/2;p.hand.position.y=-k-.24};return p};
 H.aL=limb(1.500,4,HOOD,SKIN,1.520);H.aR=limb(-1.500,4,HOOD,SKIN,1.520);
 H.lL=limb(.5,2,PANTS,0xf1f1f1,1.520);H.lR=limb(-.5,2,PANTS,0xf1f1f1,1.520);
 for(const a of[H.aL,H.aR]){a.position.y=3.980;a.sl.geometry=BOX}
}
// оболочка фагоцита
const blob=new T.Group();hero.add(blob);
{const m=new T.MeshStandardMaterial({color:0xc9a6ff,transparent:true,opacity:.42,roughness:.15,depthWrite:false});
 mesh(SPH,m,0,0,0,3.700,3.300,3.700,blob,false);blob.pods=[];for(let i=0;i<7;i++){const a=i/7*6.283;blob.pods.push(mesh(SPH,m,Math.cos(a)*3.100,-1.200,Math.sin(a)*3.100,1.300,1.300,1.300,blob,false))}
 mesh(SPH,M(0x6a2fc0),-1.500,1.300,-1.700,.9,.9,.9,blob,false);blob.position.y=3;blob.visible=false}
const yMesh=(c,s=1)=>{const g=new T.Group();box(c,0,-.6,0,.32,1.300,.32,g);for(const k of[-1,1]){const b=box(c,k*.42,.420,0,.32,1.200,.32,g);b.rotation.z=-k*.75;box(0xffd21f,k*.86,.86,0,.4,.4,.4,g)}g.scale.setScalar(s);return g};
const orbit=new T.Group();hero.add(orbit);for(let i=0;i<4;i++){const y=yMesh(0x1fd07a,.8);y.position.set(Math.cos(i*1.571)*2.800,3.200,Math.sin(i*1.571)*2.800);orbit.add(y)}orbit.visible=false;

const P={x:0,y:0,z:-26,vy:0,dir:0,hp:100,en:60,pw:null,cd:0,inv:0,punch:0,arm:0,reach:1.520,walk:0,size:1,infl:0,rub:0,slam:false,air:false,sit:false,kx:0,kz:0};

// ---------- бактерии ----------
const foes=[],shots=[],orbs=[],parts=[],bolts=[];
const eyeW=M(0xffffff,{roughness:.3}),eyeB=M(0x111111,{roughness:.3});
const CAPS=new T.CapsuleGeometry(1,1.700,8,18);
function build(t,scale){
  const g=new T.Group(),b=new T.Group();g.add(b);const c=FOE[t].c,m=new T.MeshStandardMaterial({color:c,roughness:.35}),d=M(new T.Color(c).multiplyScalar(.55).getHex(),{roughness:.5});
  g.m=m;g.tail=[];g.seg=[];let fz=1.400,ey=.45;
  if(t===0){mesh(SPH,m,0,0,0,1.500,1.500,1.500,b)}
  else if(t===2){for(let i=0;i<5;i++)g.seg.push(mesh(SPH,m,0,0,1.500-i*1.050,1.150-i*.1,1.150-i*.1,1.150-i*.1,b));fz=2.500}
  else if(t===BOSS){for(let i=0;i<11;i++){const a=i*2.400,r=i?1.300:0;mesh(SPH,m,Math.cos(a)*r,Math.sin(i*1.700)*.7,Math.sin(a)*r,i?1:1.700,i?1:1.700,i?1:1.700,b)}fz=2.100;ey=.6}
  else{const o=mesh(CAPS,m,0,0,0,1.150,1.150,1.150,b);o.rotation.x=Math.PI/2;fz=2;
    if(t===4){mesh(new T.TorusGeometry(1.260,.16,8,24),d,0,0,0,1,1,1,b);mesh(new T.TorusGeometry(.5,.13,8,20),M(0xffe35a,{emissive:0x806000}),0,1.700,-.2,1,1,1,b)}
    if(t===5)for(let i=0;i<6;i++){const a=i*2.100;mesh(SPH,M(0x7de01c,{emissive:0x2c5a00}),Math.cos(a)*.95,.75,(i-2.500)*.62,.36,.36,.36,b)}}
  // пили и жгутик
  const n=t===0?14:t===2?0:18;for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,a=i*2.400,r=Math.sqrt(1-y*y),v=new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);if(v.z>.6)continue;
    const L=t===0?1.550:t===BOSS?2.300:1.250,p=mesh(CYL,d,v.x*L,v.y*L,v.z*(L+(t&&t!==BOSS?.8:0)),.08,.6,.08,b);p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v)}
  if(t===1||t>=3)for(let k=0;k<(t===BOSS?3:1);k++)for(let i=0;i<8;i++){const o=mesh(BOX,d,0,0,-2-i*.42,.26-.02*i,.26-.02*i,.46,b);o.k=(k-1)*(t===BOSS?1:0);g.tail.push(o)}
  for(const s of[-1,1]){const e=mesh(SPH,eyeW,s*.5,ey,fz-.250,.42,.5,.3,b,false);mesh(SPH,eyeB,s*.46,ey-.04,fz+.02,.2,.26,.1,b,false);
    const br=mesh(BOX,eyeB,s*.52,ey+.5,fz-.02,.8,.2,.25,b,false);br.rotation.z=s*.45}
  const mo=mesh(BOX,eyeB,0,ey-.85,fz-.12,.9,.26,.3,b,false);for(const s of[-.25,.25])mesh(BOX,eyeW,s,ey-.78,fz-.02,.18,.2,.2,b,false);
  if(FOE[t].sh){g.shell=mesh(t===BOSS?SPH:CAPS,new T.MeshStandardMaterial({color:0xd4f6ff,transparent:true,opacity:.38,roughness:.1,depthWrite:false}),0,0,0,t===BOSS?3.100:1.650,t===BOSS?3.100:1.500,t===BOSS?3.100:1.650,b,false);if(t!==BOSS)g.shell.rotation.x=Math.PI/2}
  g.body=b;g.scale.setScalar(scale);scene.add(g);return g}
function drop(g){scene.remove(g);g.m&&g.m.dispose();g.shell&&g.shell.material.dispose()}
function spawn(t,x,z,small){
  const d=FOE[t],mul=(1+Math.max(0,wave-1)*.13)*WORLD[S.world].hp,sc=t===BOSS?2+Math.min(1,wave/20):small?.65:1;
  const e={t,x,z,y:0,small,sc,r:(t===BOSS?2.300:1.500)*sc,hp:d.hp*mul*(small?.4:1),sh:(d.sh||0)*mul,sp:d.sp*rnd(.9,1.1)+Math.min(3,wave*.12),dmg:d.dmg*(1+wave*.04)*(small?.6:1),ph:rnd(0,9),age:rnd(-4,3),cd:0,fire:rnd(2,4),kx:0,kz:0,hit:0,born:0,dir:0,g:build(t,sc)};
  e.max=e.hp;e.g.position.set(x,0,z);foes.push(e);return e}
function evolve(e){
  e.t++;const d=FOE[e.t],mul=(1+(wave-1)*.13)*WORLD[S.world].hp,k=e.hp/e.max;drop(e.g);e.g=build(e.t,e.sc);e.max=d.hp*mul*(e.small?.5:1);e.hp=Math.max(e.max*.6,e.max*k);e.sh=(d.sh||0)*mul;e.sp=d.sp;e.dmg=d.dmg*(1+wave*.04);e.age=0;e.born=0;
  burst(e.x,2,e.z,0xffffff,14);snd(220,.5,'sawtooth',880,.05);cap('Бактерия эволюционировала!',1.500);
  if(!(S.seen>>e.t&1))intro(e.t)}
function intro(t){S.seen|=1<<t;info(FOE[t].n,FOE[t].i)}

function burst(x,y,z,c,n=10){for(let i=0;i<n&&parts.length<140;i++){const s=rnd(.2,.55),o=mesh(BOX,M(c),x,y,z,s,s,s,scene,false);parts.push({o,vx:rnd(-13,13),vy:rnd(5,18),vz:rnd(-13,13),t:rnd(.4,.8),s})}}
function shock(x,z,r,c){const o=mesh(new T.TorusGeometry(1,.09,6,40),new T.MeshBasicMaterial({color:c,transparent:true}),x,.5,z,1,1,1,scene,false);o.rotation.x=Math.PI/2;parts.push({o,wave:r,t:.4})}
function bolt(a,b){let p=a;for(let i=1;i<=6;i++){const k=i/6,q=new T.Vector3().lerpVectors(a,b,k);if(i<6)q.add(new T.Vector3(rnd(-.8,.8),rnd(-.8,.8),rnd(-.8,.8)));
  const o=new T.Mesh(BOX,BOLT);o.position.copy(p).add(q).multiplyScalar(.5);o.scale.set(.22,.22,p.distanceTo(q));o.lookAt(q);scene.add(o);bolts.push({o,t:.14});p=q}}
const BOLT=new T.MeshBasicMaterial({color:0xfff27a});

// ---------- надписи ----------
let capT,infoT;
function cap(t,s=1.800){const c=$('cap');c.textContent=t;c.classList.remove('on');void c.offsetWidth;c.classList.add('on');clearTimeout(capT);capT=setTimeout(()=>c.classList.remove('on'),s*1000)}
function info(h,t,s=5){$('hud').classList.add('busy');const c=$('info');c.innerHTML='<b></b><span></span>';c.firstChild.textContent=h;c.lastChild.textContent=t;c.classList.add('on');clearTimeout(infoT);infoT=setTimeout(()=>{c.classList.remove('on');$('hud').classList.remove('busy')},s*1000)}
const nums=[];for(let i=0;i<22;i++){const b=document.createElement('b');$('nums').append(b);nums.push({b,t:0,p:new T.Vector3()})}
let ni=0;function num(x,y,z,t,c='#fff'){const n=nums[ni++%nums.length];n.p.set(x+rnd(-.6,.6),y,z);n.t=.8;n.b.textContent=t;n.b.style.color=c}

// ---------- бой ----------
let mode='title',wave=S.wave,fight=false,queue=[],qT=0,shake=0,time=0,hitStop=0;
function harm(e,d,kx=0,kz=0){
  if(e.dead)return;d=Math.round(d*rnd(.9,1.12));e.hit=.12;const w=e.t===BOSS?.2:1;e.kx+=kx*w;e.kz+=kz*w;
  if(e.sh>0){e.sh-=d;num(e.x,4*e.sc+1,e.z,d,'#9fe9ff');snd(500,.08,'triangle',300);if(e.sh<=0){e.g.shell.visible=false;burst(e.x,2,e.z,0xd4f6ff,14);snd(900,.25,'square',200);cap('Капсула разбита!',1)}return}
  e.hp-=d;num(e.x,4*e.sc+1,e.z,d);
  if(e.hp<=0){e.dead=true;burst(e.x,2,e.z,FOE[e.t].c,e.t===BOSS?40:14);snd(300,.2,'square',60,.07);
    const c=(e.t===BOSS?25:e.small?1:e.t+1)*WORLD[S.world].m;S.dna+=c;num(e.x,6*e.sc+1,e.z,'+'+c+' ДНК','#7dffb0');const n=e.t===BOSS?8:e.small?1:2;for(let i=0;i<n;i++){const o=mesh(SPH,M(0x3fa2ff,{emissive:0x0c4db0}),e.x,1.500,e.z,.45,.45,.45);orbs.push({o,vx:rnd(-6,6),vz:rnd(-6,6),t:14})}
    if(e.t===4&&!e.small){for(const s of[-1,1])spawn(4,e.x+s*2.200,e.z,true)}
  }else snd(180,.07,'square',110)}
function area(x,z,r,d,push=18){for(const e of [...foes]){const dx=e.x-x,dz=e.z-z,l=Math.hypot(dx,dz)||1;if(l<r+e.r)harm(e,d,dx/l*push,dz/l*push)}}
const near=(r,x=P.x,z=P.z,not)=>{let b=null,bd=r;for(const e of foes){if(e.dead||not&&not.includes(e))continue;const d=Math.hypot(e.x-x,e.z-z)-e.r;if(d<bd){bd=d;b=e}}return b};
function attack(){
  if(mode!=='play'||P.cd>0)return;const pw=P.pw,d=power();
  if(pw==='balloon'&&P.y>2.500){P.slam=true;P.vy=-60;P.cd=.6;snd(700,.3,'sine',120);return}
  P.arm^=1;P.punch=.28;P.cd=.34;snd(260,.06,'triangle',160,.05);
  let R=pw==='giant'?10:pw==='rubber'?21:4.800;
  const tg=near(pw==='spark'?15:pw==='anti'?40:R+1.500);if(tg)P.dir=Math.atan2(tg.x-P.x,tg.z-P.z);
  const fx=Math.sin(P.dir),fz=Math.cos(P.dir);
  if(pw==='balloon'){shock(P.x,P.z,10,0xffffff);area(P.x,P.z,9,d*1.100,34);P.cd=.55;return}
  if(pw==='spark'){let from=new T.Vector3(P.x,P.y+3.500,P.z),got=[],e=tg;for(let i=0;i<5&&e;i++){const to=new T.Vector3(e.x,2*e.sc,e.z);bolt(from,to);got.push(e);harm(e,d*1.500,fx*8,fz*8);from=to;e=near(13,e.x,e.z,got)}snd(1400,.12,'sawtooth',200,.05);return}
  if(pw==='anti'){for(let i=-1;i<=1;i++){const g=yMesh(0x1fd07a,.9);g.position.set(P.x,P.y+3.200,P.z);scene.add(g);shots.push({g,own:true,vx:Math.sin(P.dir+i*.5)*26,vz:Math.cos(P.dir+i*.5)*26,t:2.200,d:d*1.100})}snd(620,.12,'triangle',980);return}
  if(pw==='phage'){R=6.500;const e=near(R);if(e){harm(e,d*2.600,-fx*10,-fz*10);heal(5);burst(e.x,2,e.z,0xc9a6ff,6)}return}
  P.reach=pw==='rubber'?clamp(tg?Math.hypot(tg.x-P.x,tg.z-P.z)-.8:17,3,20):1.520;
  const mul=pw==='giant'?2.600:pw==='rubber'?1.700:1;let any=false;
  for(const e of [...foes]){const dx=e.x-P.x,dz=e.z-P.z,a=dx*fx+dz*fz,s=Math.abs(dx*fz-dz*fx);if(a>-1&&a<R+e.r&&s<(pw==='giant'?5:2)+e.r&&Math.abs(e.y-P.y)<6){harm(e,d*mul,fx*22,fz*22);any=true}}
  if(any){hitStop=.03;if(pw==='giant')shake=.4}}
function heal(n){P.hp=Math.min(maxHp(),P.hp+n)}
function hurt(d,fx,fz){if(P.inv>0||mode!=='play')return;if(P.pw==='giant')d*=.5;if(P.pw==='phage')d*=.6;d=Math.round(d);P.hp-=d;P.inv=P.bl=.6;P.kx=fx*18;P.kz=fz*18;shake=.35;num(P.x,P.y+6,P.z,'−'+d,'#ff7a86');snd(140,.2,'sawtooth',60,.08);if(P.hp<=0)die()}
function setPow(id){
  if(mode!=='play')return;const p=POW.find(p=>p.id===id);
  if(id&&S.k<p.k){cap('Нужно '+p.k+' знаний',1.200);snd(150,.15);return}
  if(id&&P.pw!==id&&P.en<12){cap('Мало энергии АТФ',1.200);snd(150,.15);return}
  P.pw=P.pw===id?null:id;P.slam=false;burst(P.x,P.y+3,P.z,0xffffff,8);if(P.pw){cap(p.n+'!',.9);snd(200,.3,'triangle',800,.1)}else snd(700,.2,'triangle',250);hud()}
function jump(){if(mode!=='play'||P.air)return;P.air=true;P.vy=P.pw==='balloon'?17:P.pw==='giant'?32:P.pw==='rubber'?34:25;snd(300,.15,'sine',560)}

function startWave(){
  if(mode==='study')closeStudy();
  if(fight||mode!=='play')return;fight=true;queue=[];const boss=wave%5===0,top=Math.min(5,wave-1),n=Math.min(24,4+Math.floor(wave*1.5))-(boss?4:0);
  for(let i=0;i<n;i++)queue.push(i===0?top:Math.max(0,top-Math.floor(Math.pow(Math.random(),1.300)*3.200)));
  if(boss)queue.unshift(BOSS);qT=.5;cap(boss?'Супербактерия!':'Волна '+wave,1.600);tune(boss?[196,185,175,130]:[330,440,550]);
  const nt=boss?BOSS:top;if(!(S.seen>>nt&1))setTimeout(()=>mode==='play'&&intro(nt),1500);hud()}
function endWave(){fight=false;S.best=Math.max(S.best,wave);const was=wave;S.wins++;S.dna+=(5+wave)*WORLD[S.world].m;wave++;S.wave=wave;save();heal(maxHp()*.4);P.en=maxEn();tune([523,659,784,1047]);
  cap(was%5===0?'Супербактерия побеждена!':'Волна '+was+' пройдена!',1.800);
  const nx=wave%5===0?BOSS:Math.min(5,wave-1);setTimeout(()=>{if(!fight&&mode==='play')info('Бактерии эволюционируют',(S.seen>>nx&1)?'Следующая волна крепче. Посиди за партой, чтобы стать сильнее.':'Дальше появится '+FOE[nx].n.toLowerCase()+'. Подготовься за партой.')},1900);hud()}
function clearField(){foes.forEach(e=>drop(e.g));foes.length=0;shots.forEach(s=>scene.remove(s.g));shots.length=0;queue=[];fight=false}
function home(){Object.assign(P,{x:0,y:0,z:-29,vy:0,dir:0,air:false,slam:false,kx:0,kz:0,inv:1});yaw=0;pitch=.3}
function die(){P.hp=0;P.pw=null;mode='dead';snd(400,.7,'sawtooth',50,.09);
  modal('Бактерии победили','Волна '+wave+' начнётся заново, а знания остались. Посиди за партой и стань сильнее.',[['Учиться','go',()=>{revive();openStudy()}],['Ещё раз','soft',()=>{revive();startWave()}]])}
function revive(){clearField();home();P.hp=maxHp();P.en=maxEn();mode='play';hud()}
function modal(h,t,bs){$('mBody').innerHTML='<h2></h2><p></p><div class="row"></div>';const m=$('mBody');m.children[0].textContent=h;m.children[1].textContent=t;
  bs.forEach(([l,c,f])=>{const b=document.createElement('button');b.className=c;b.textContent=l;b.onclick=()=>{$('modal').hidden=true;last=performance.now();f()};m.children[2].append(b)});$('modal').hidden=false;m.querySelector('button').focus({preventScroll:true})}
function pause(){if(mode==='play'){mode='pause';modal('Пауза','Волна '+wave+', знаний: '+S.k+'.',[['Играть','go',()=>mode='play']])}}

// ---------- учёба: знания капают сами ----------
const canStudy=()=>mode==='play'&&(!fight||Math.hypot(P.x-DESK.x,P.z-DESK.z)<6.500);
let tick=0,factT=0,factN=Math.floor(Math.random()*24);
const POOL=LESSONS.flatMap(L=>L.f.map(f=>[L.t,f]));
function nextFact(){const[a,b]=POOL[factN++%POOL.length],e=$('fact').children;e[0].textContent=a;e[1].textContent=b;factT=8}
function openStudy(){if(!canStudy())return;mode='study';P.pw=null;P.sit=true;Object.assign(P,{x:DESK.x,z:DESK.z+.1,y:0,vy:0,air:false,dir:Math.PI,kx:0,kz:0,punch:0,inv:0});tick=0;$('hud').classList.add('sit');$('hud').classList.remove('busy');$('cap').classList.remove('on');$('info').classList.remove('on');nextFact();hud()}
function closeStudy(){P.sit=false;P.z=DESK.z+5.500;P.dir=0;P.inv=2;yaw=0;hold=jumpHold=false;$('hud').classList.remove('sit');mode='play';save();hud()}
function gain(n){const k0=S.k,l0=lvl();S.k+=n;
  const p=POW.find(p=>k0<p.k&&S.k>=p.k);
  if(p){cap('Открыто: '+p.n+'!',2.200);tune([523,659,784,1047])}
  else if(lvl()>l0){cap('Уровень '+lvl()+'!',1.300);tune([660,880])}}
function study(dt){
  tick+=dt;factT-=dt;if(factT<=0)nextFact();
  if(tick>=1){tick-=1;const n=rate();gain(n);num(P.x+rnd(-2,2),4.600,P.z,'+'+short(n),'#7fe6ff');snd(720,.06,'triangle',900,.03);
    heal(maxHp()*.06);P.en=Math.min(maxEn(),P.en+maxEn()*.06);save()}}

// ---------- меню ----------
let from='play',tab=null;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const GIFT=180e3,giftIn=()=>Math.max(0,S.gift+GIFT-Date.now()),need=()=>500*(S.reb+1);
const clock=ms=>{const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const UP=[['book','Умная книга','book','+1 знание в секунду',15],['hit','Сильный кулак','fist','+15% к удару',20],['hp','Крепкое сердце','heart','+20 здоровья',20],['en','Запас АТФ','bolt','+20 энергии',20]];
const cost=u=>Math.round(u[4]*Math.pow(1.6,S.up[u[0]]));
const go=(x,z)=>()=>{shut();if(mode==='study')closeStudy();Object.assign(P,{x,z,y:0,vy:0,kx:0,kz:0,inv:1.500});burst(x,3,z,0xc06bff,14);snd(300,.3,'sine',1200)};
// строка: [иконка или null, цвет, название, описание, кнопка, доступна, действие]
const TABS={
 shop:{n:'Магазин',c:'#f0245c',rows:()=>UP.map(u=>[u[2],'#f0245c',u[1]+' '+(S.up[u[0]]+1),u[3],cost(u)+' ДНК',S.dna>=cost(u),()=>{S.dna-=cost(u);S.up[u[0]]++;tune([523,784]);save();fill()}])},
 bag:{n:'Рюкзак',c:'#f08a12',rows:()=>POW.map(p=>[p,p.c,p.n,p.d,S.k<p.k?p.k+' знаний':P.pw===p.id?'Выключить':'Включить',S.k>=p.k,()=>{shut();if(mode==='study')closeStudy();setPow(p.id)}])},
 re:{n:'Возрождение',c:'#1aa9e6',rows:()=>[['re','#1aa9e6','Знания ×'+(S.reb+2),'Знания и волны начнутся с нуля, зато учиться будешь быстрее навсегда. ДНК, улучшения и миры останутся.',S.k>=need()?'Возродиться':Math.floor(S.k)+' / '+need(),S.k>=need(),()=>{S.reb++;S.k=0;wave=S.wave=1;clearField();P.pw=null;P.hp=maxHp();P.en=maxEn();save();shut();if(mode==='study')closeStudy();home();cap('Возрождение! Знания ×'+(S.reb+1),2.500);tune([392,523,659,784,1047])}]]},
 tp:{n:'Телепортация',c:'#b023e6',rows:()=>[['book','#1447c8','Школа','К парте, где растут знания','Туда',true,go(0,-38)],['tp','#b023e6','Центр','На дорогу, в самую гущу','Туда',true,go(0,8)],['world','#1fae55','Парк','К деревьям на окраине','Туда',true,go(0,46)]]},
 world:{n:'Миры',c:'#16b85a',rows:()=>WORLD.map((w,i)=>['world',w.g[1],w.n,w.d,S.world===i?'Ты здесь':S.best>=w.best?'Войти':'Пройди волну '+w.best,S.world!==i&&S.best>=w.best,()=>{S.world=i;setWorld();clearField();P.pw=null;save();shut();if(mode==='study')closeStudy();home();cap(w.n,1.800);tune([392,523,659])}])},
 gift:{n:'Награды',c:'#f2b90c',rows:()=>{const d=10+lvl()*5,k=rate()*15,w=giftIn();return[['gift','#f2b90c','Подарок','+'+d+' ДНК и +'+k+' знаний. Новый каждые 3 минуты.',w?clock(w):'Забрать',!w,()=>{S.gift=Date.now();S.dna+=d;shut();gain(k);save();cap('+'+d+' ДНК!',1.500);tune([523,659,784])}]]}}};
function fill(){const t=TABS[tab],b=$('shBody'),y=$('shop').scrollTop;$('shop').style.setProperty('--c',t.c);$('shTitle').textContent=t.n;b.textContent='';
  b.append(el('p','have','У тебя: '+short(S.dna)+' ДНК, '+short(S.k)+' знаний'));
  t.rows().forEach(([ic,c,n,d,l,ok,f],i)=>{const r=el('div','item'),p=el('div','pic stud'),x=el('div'),a=el('button','stud '+(ok?'green':'grey'),l);p.style.setProperty('--c',c);
    p.innerHTML=typeof ic==='string'?`<svg viewBox="0 0 48 48"><use href="#i-${ic}"/></svg>`:`<svg class="pw" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${ic.i}"/></svg>`;
    x.append(el('b','',n),el('span','',d));a.id='do'+i;a.disabled=!ok;a.onclick=f;r.append(p,x,a);b.append(r)});$('shop').scrollTop=y}
function openTab(t){if(mode!=='play'&&mode!=='study')return;from=mode;mode='menu';tab=t;letGo();fill();$('shop').hidden=false;snd(500,.08,'triangle',800)}
function shut(){if(mode!=='menu')return;$('shop').hidden=true;mode=from;hud()}
$('shX').onclick=shut;

// ---------- интерфейс ----------
$('powers').innerHTML=POW.map((p,i)=>`<button class="stud" id="p-${p.id}" style="--c:${p.c}"><svg class="pw" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${p.i}"/></svg><span></span></button>`).join('');
$('menu').innerHTML=[['shop','shop'],['bag','bag'],['re','re'],['tp','tp'],['world','world'],['gift','gift']].map(([t,i])=>`<button class="stud" id="m-${t}" style="--c:${TABS[t].c}"><svg viewBox="0 0 48 48"><use href="#i-${i}"/></svg><span>${TABS[t].n}</span></button>`).join('');
const tap=(id,f)=>$(id).addEventListener('click',e=>{f();e.currentTarget.blur()});
POW.forEach(p=>tap('p-'+p.id,()=>setPow(p.id)));for(const t in TABS)tap('m-'+t,()=>openTab(t));
const txt=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t};
const show=(id,v)=>{if($(id).hidden===v)$(id).hidden=!v};
function hud(){
  const mh=maxHp(),me=maxEn(),L=lvl(),a=lvStart(L),need1=lvStart(L+1)-a,sit=mode==='study'||mode==='menu'&&from==='study';
  $('hpFill').style.transform=`scaleX(${clamp(P.hp/mh,0,1)})`;txt('hpTxt','Здоровье '+Math.max(0,Math.ceil(P.hp)));
  $('enFill').style.transform=`scaleX(${clamp(P.en/me,0,1)})`;txt('enTxt','АТФ '+Math.floor(P.en));
  $('knFill').style.transform=`scaleX(${clamp((S.k-a)/need1,0,1)})`;txt('knTxt','Знания: '+short(S.k));txt('lvTxt','Уровень '+L);txt('lvNum',Math.floor(S.k-a)+'/'+need1);
  txt('cDna',short(S.dna));txt('cWin',short(S.wins));txt('rateN',short(rate()));
  txt('hint',sit?'Знания растут сами!':fight?'Волна '+wave+': бактерий '+(foes.length+queue.length):S.k<40?'Сядь за парту!':'Волна '+wave+' ждёт тебя!');
  POW.forEach(p=>{const b=$('p-'+p.id),lk=S.k<p.k,s=b.lastChild,t=lk?p.k+' зн.':p.n,c='stud '+(lk?'locked':P.pw===p.id?'on':P.en<12?'low':'');if(b.className!==c)b.className=c;if(s.textContent!==t){s.textContent=t;b.setAttribute('aria-label',p.n+(lk?', нужно знаний: '+p.k:''))}});
  txt('bDesk',sit?'Встать':'Учиться');show('bDesk',sit||!fight||Math.hypot(P.x-DESK.x,P.z-DESK.z)<6.500);
  txt('bWave','Волна '+wave);show('bWave',!fight);$('hud').classList.toggle('fight',fight&&!sit);$('m-gift').classList.toggle('new',!giftIn());$('m-re').classList.toggle('new',S.k>=need());
  const b=foes.find(e=>e.t===BOSS);show('bossBar',!!b&&!sit&&!$('info').classList.contains('on'));if(b)$('bossFill').style.transform=`scaleX(${clamp(b.hp/b.max,0,1)})`}
tap('bDesk',()=>mode==='study'?closeStudy():openStudy());tap('bWave',startWave);tap('bPause',pause);
const mute=()=>$('bSound').classList.toggle('muted',S.mute);tap('bSound',()=>{S.mute=!S.mute;mute();save()});mute();

// ---------- управление ----------
const keys={},stick={x:0,y:0,id:null};let yaw=0,pitch=.3,look=null,lookT=0,hold=false,jumpHold=false;
const map={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
addEventListener('keydown',e=>{if(mode==='menu'){if(e.code==='Escape')shut();return}if(mode==='study'){if(map[e.code]||e.code==='Space'||e.code==='KeyE'){closeStudy();e.preventDefault()}return}if(mode!=='play')return;if(map[e.code])keys[map[e.code]]=1;else if(e.code==='Space'){jumpHold=true;jump()}else if(e.code==='KeyF')hold=true;else if(e.code==='KeyE')openStudy();else if(e.code==='Escape')pause();else if(e.code==='Enter')startWave();else if(/^Digit[1-6]$/.test(e.code)&&!e.repeat)setPow(POW[e.code[5]-1].id);else return;e.preventDefault()});
addEventListener('keyup',e=>{if(map[e.code])keys[map[e.code]]=0;if(e.code==='Space')jumpHold=false;if(e.code==='KeyF')hold=false});
const letGo=()=>{for(const k in keys)keys[k]=0;hold=jumpHold=false;stick.x=stick.y=0;stick.id=null;look=null;$('stick').firstElementChild.style.transform=''};
addEventListener('blur',letGo);document.addEventListener('visibilitychange',()=>{if(document.hidden){letGo();pause();if(mode!=='title')save()}});
document.addEventListener('contextmenu',e=>e.preventDefault());
const st=$('stick');
const mv=e=>{if(e.pointerId!==stick.id)return;const r=st.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/46,y=(e.clientY-r.top-r.height/2)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick.x=x;stick.y=y;st.firstElementChild.style.transform=`translate(${x*46}px,${y*46}px)`};
st.addEventListener('pointerdown',e=>{stick.id=e.pointerId;st.setPointerCapture(e.pointerId);mv(e)});st.addEventListener('pointermove',mv);
const se=e=>{if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0;st.firstElementChild.style.transform=''}};st.addEventListener('pointerup',se);st.addEventListener('pointercancel',se);
const press=(id,on,off)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);on()});for(const t of['pointerup','pointercancel'])b.addEventListener(t,off)};
press('bHit',()=>hold=true,()=>hold=false);press('bJump',()=>{jumpHold=true;jump()},()=>jumpHold=false);
const cv=$('c');
cv.addEventListener('pointerdown',e=>{if(look)return;look={id:e.pointerId,x:e.clientX,y:e.clientY,m:0};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!look||look.id!==e.pointerId)return;const dx=e.clientX-look.x,dy=e.clientY-look.y;look.x=e.clientX;look.y=e.clientY;look.m+=Math.abs(dx)+Math.abs(dy);yaw-=dx*.0065;pitch=clamp(pitch+dy*.004,.05,1.100);lookT=1.500});
const le=e=>{if(look&&look.id===e.pointerId){if(look.m<8&&e.type==='pointerup'&&e.pointerType==='mouse')attack();look=null}};cv.addEventListener('pointerup',le);cv.addEventListener('pointercancel',le);

// ---------- физика ----------
function block(o,r){
  for(const[x,z,s]of solids){const dx=o.x-x,dz=o.z-z,l=Math.hypot(dx,dz),m=s+r;if(l<m&&l>.001){o.x=x+dx/l*m;o.z=z+dz/l*m}}
  for(const[x,z,w,d]of rects){const px=w+r-Math.abs(o.x-x),pz=d+r-Math.abs(o.z-z);if(px>0&&pz>0){if(px<pz)o.x+=Math.sign(o.x-x||1)*px;else o.z+=Math.sign(o.z-z||1)*pz}}
  o.x=clamp(o.x,-LIM,LIM);o.z=clamp(o.z,-LIM,LIM)}
const turn=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;

function play(dt){
  let ix=stick.x+(keys.r||0)-(keys.l||0),iy=-stick.y+(keys.u||0)-(keys.d||0);const il=Math.hypot(ix,iy);if(il>1){ix/=il;iy/=il}const mov=Math.min(1,il);
  const sp=P.pw==='spark'?31:P.pw==='giant'?20:P.pw==='balloon'?13:17;
  const sn=Math.sin(yaw),cs=Math.cos(yaw),mx=sn*iy-cs*ix,mz=cs*iy+sn*ix;
  P.x+=(mx*sp+P.kx)*dt;P.z+=(mz*sp+P.kz)*dt;const f=Math.exp(-7*dt);P.kx*=f;P.kz*=f;
  if(mov>.1){if(P.punch<=0)P.dir=turn(P.dir,Math.atan2(mx,mz),1-Math.exp(-14*dt));P.walk+=dt*sp*.72/P.size;if(lookT<=0)yaw-=ix*dt*.9}
  lookT-=dt;P.mov=mov;
  const bal=P.pw==='balloon'&&!P.slam;P.vy-=(bal?20:P.pw==='giant'?75:62)*dt;if(bal&&jumpHold&&P.y<14)P.vy=Math.min(9,P.vy+48*dt);if(bal)P.vy=Math.max(P.vy,-7);
  P.y+=P.vy*dt;if(P.y<=0){if(P.air&&(P.slam||P.pw==='giant')){const g=P.pw==='giant';shock(P.x,P.z,g?13:12,0xffffff);area(P.x,P.z,g?11:10,power()*(P.slam?3:1.800),30);shake=.7;snd(110,.35,'sawtooth',35,.12)}P.y=0;P.vy=0;P.air=false;P.slam=false}else P.air=true;
  block(P,.9);P.cd-=dt;P.inv-=dt;P.bl-=dt;P.punch-=dt;if(hold)attack();
  if(P.pw){P.en-=POW.find(p=>p.id===P.pw).drain*dt;if(P.en<=0){P.en=0;P.pw=null;burst(P.x,P.y+3,P.z,0xffffff,8);cap('АТФ закончилась',1)}}else P.en=Math.min(maxEn(),P.en+6*dt);

  if(fight){qT-=dt;if(queue.length&&qT<=0&&foes.length<12){const t=queue.shift();let x,z,k=0;do{x=rnd(-52,52);z=rnd(-18,56)}while(Math.hypot(x-P.x,z-P.z)<22&&k++<20);spawn(t,x,z);qT=.6}}
  for(let i=foes.length-1;i>=0;i--){const e=foes[i];if(e.dead){drop(e.g);foes.splice(i,1);continue}
    e.age+=dt;e.born=Math.min(1,e.born+dt*3);e.cd-=dt;e.hit-=dt;e.ph+=dt*(e.t===1?16:9);
    const dx=P.x-e.x,dz=P.z-e.z,l=Math.hypot(dx,dz)||1;let a=Math.atan2(dx,dz);
    if(e.t===2)a+=Math.sin(e.ph*.5)*.9;
    let v=e.sp;if(e.t===5&&l<18)v=l<11?-e.sp*.5:0;
    if(e.t===5||e.t===BOSS){e.fire-=dt;if(e.fire<=0&&l<42){e.fire=e.t===BOSS?2.600:2.900;const n=e.t===BOSS?2:0;for(let k=-n;k<=n;k++){const b=Math.atan2(dx,dz)+k*.3,g=mesh(SPH,M(0x8cf02a,{emissive:0x3d7a00}),e.x,3,e.z,.65,.65,.65);shots.push({g,vx:Math.sin(b)*19,vz:Math.cos(b)*19,t:2.600,d:e.dmg*.8})}snd(420,.2,'sine',150)}}
    e.dir=turn(e.dir,a,1-Math.exp(-6*dt));e.x+=(Math.sin(e.dir)*v+e.kx)*dt;e.z+=(Math.cos(e.dir)*v+e.kz)*dt;const q=Math.exp(-6*dt);e.kx*=q;e.kz*=q;
    for(const o of foes)if(o!==e){const ax=e.x-o.x,az=e.z-o.z,al=Math.hypot(ax,az),m=e.r+o.r;if(al<m&&al>.01){const s=(m-al)*.5*(e.t===BOSS?.1:1);e.x+=ax/al*s;e.z+=az/al*s}}
    block(e,e.r*.8);
    const pr=P.pw==='giant'?2.300:P.pw==='balloon'?2.700:P.pw==='phage'?3.500:1;
    if(l<e.r+pr+.3&&P.y<4*e.sc){
      if(P.pw==='phage'&&e.cd<=0){harm(e,power()*1.200,0,0);heal(2);e.cd=.35;hurt(e.dmg*.5,0,0)}
      else if((P.pw==='rubber'||P.pw==='balloon')&&e.cd<=0){harm(e,power()*.7,-dx/l*34,-dz/l*34);e.cd=.5;snd(240,.18,'sine',620,.09)}
      else if(e.cd<=0){hurt(e.dmg,dx/l,dz/l);e.cd=.9}}
    if(!e.small&&e.t<5&&e.t<wave+1&&e.age>13)evolve(e)}
  if(fight&&!queue.length&&!foes.length&&mode==='play')endWave();
  for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.t-=dt;let gone=s.t<=0;
    if(s.own){const e=near(45,s.g.position.x,s.g.position.z);if(e){const a=Math.atan2(e.x-s.g.position.x,e.z-s.g.position.z),k=1-Math.exp(-7*dt);s.vx=lerp(s.vx,Math.sin(a)*34,k);s.vz=lerp(s.vz,Math.cos(a)*34,k);s.g.position.y=lerp(s.g.position.y,2*e.sc,k);if(Math.hypot(e.x-s.g.position.x,e.z-s.g.position.z)<e.r+.8){harm(e,s.d,s.vx*.3,s.vz*.3);gone=true}}s.g.rotation.y+=dt*9}
    else if(Math.hypot(P.x-s.g.position.x,P.z-s.g.position.z)<1.500*Math.min(P.size,1.700)&&s.g.position.y<P.y+5.500*P.size&&s.g.position.y>P.y-1){gone=true;if(P.pw==='rubber'){snd(240,.18,'sine',620);const e=near(40);if(e)harm(e,power()*2)}else hurt(s.d,s.vx/19,s.vz/19)}
    s.g.position.x+=s.vx*dt;s.g.position.z+=s.vz*dt;if(gone){if(!s.own)burst(s.g.position.x,s.g.position.y,s.g.position.z,0x8cf02a,5);scene.remove(s.g);shots.splice(i,1)}}
  for(let i=orbs.length-1;i>=0;i--){const o=orbs[i],p=o.o.position;o.t-=dt;const dx=P.x-p.x,dz=P.z-p.z,l=Math.hypot(dx,dz)||1;p.x+=o.vx*dt;p.z+=o.vz*dt;o.vx*=1-3*dt;o.vz*=1-3*dt;p.y=1.300+Math.sin(time*4+i)*.3;if(l<11){p.x+=dx/l*28*dt;p.z+=dz/l*28*dt}if(l<1.800||o.t<0){if(o.t>0){P.en=Math.min(maxEn(),P.en+9);heal(3);snd(880,.08,'triangle',1320,.05)}scene.remove(o.o);orbs.splice(i,1)}}
}

// ---------- анимация ----------
function pose(dt){
  const k=1-Math.exp(-9*dt),big=P.pw==='giant'?2.300:1;P.size=lerp(P.size,big,k);P.infl=lerp(P.infl,P.pw==='balloon'?1:0,k);P.rub=lerp(P.rub,P.pw==='rubber'?1:0,k);
  const b=P.infl,w=P.rub,mv=mode==='play'?P.mov||0:0,s=Math.sin(P.walk)*mv,wob=Math.sin(time*13)*.07*w;
  hero.position.set(P.x,P.y+(P.sit?.05:0),P.z);hero.rotation.y=P.dir;hero.scale.set(P.size*(1+wob),P.size*(1-wob)*(P.slam?1.200:1),P.size*(1+wob));
  hero.visible=!(P.bl>0&&mode==='play'&&Math.floor(time*14)%2);
  H.ball.visible=b>.03;const br=2.150*b*(1+Math.sin(time*4)*.03);H.ball.scale.set(br,br*.95,br*.95);H.torso.visible=b<.8;
  const neck=w*(.7+Math.sin(time*7)*.25);H.head.position.y=4+b*.9+neck;H.neck.scale.y=Math.max(.01,neck+.2);H.neck.position.y=4+neck/2;H.hood.visible=b<.5;
  H.head.rotation.set(P.sit?.28+Math.sin(time*1.200)*.05:0,0,Math.sin(time*7)*.12*w);H.head.scale.setScalar(1+b*.1);
  H.aL.position.x=1.500+b*.55;H.aR.position.x=-1.500-b*.55;H.aL.position.y=H.aR.position.y=3.980-b*.45;
  let al=s*.95,ar=-s*.95,zl=b*1.100,zr=-b*1.100;if(P.air&&!P.sit){al=ar=-2.700+b*2.200}
  if(P.sit){al=-1.150+Math.sin(time*2)*.03;ar=-1.150+Math.sin(time*9)*.05}
  if(mode==='title'){al=.05;ar=-2.800;zr=-.25+Math.sin(time*5)*.3}
  let ll=1.520+w*.25,lr=ll;
  if(P.punch>0){const q=Math.sin((1-P.punch/.28)*Math.PI),e=ll+(P.reach-ll)*Math.max(0,q);if(P.arm){al=-1.570;zl*=.2;ll=Math.max(ll,e)}else{ar=-1.570;zr*=.2;lr=Math.max(lr,e)}H.torso.rotation.y=(P.arm?-1:1)*q*.35}else H.torso.rotation.y=0;
  const kk=P.punch>0?1:1-Math.exp(-20*dt);H.aL.rotation.x=lerp(H.aL.rotation.x,al,kk);H.aR.rotation.x=lerp(H.aR.rotation.x,ar,kk);H.aL.rotation.z=lerp(H.aL.rotation.z,zl,kk);H.aR.rotation.z=lerp(H.aR.rotation.z,zr,kk);H.aL.len(ll);H.aR.len(lr);
  H.lL.rotation.x=P.sit?-1.570:P.air?.35:-s*.95;H.lR.rotation.x=P.sit?-1.570:P.air?-.35:s*.95;
  const face=H.faces[fight&&mode==='play'?1:0];if(H.face.material.map!==face){H.face.material.map=face}
  blob.visible=P.pw==='phage';if(blob.visible){blob.scale.set(1+Math.sin(time*5)*.05,1+Math.cos(time*5)*.05,1+Math.sin(time*5+1)*.05);blob.pods.forEach((p,i)=>p.scale.setScalar(1.200+Math.sin(time*6+i*2)*.4))}
  orbit.visible=P.pw==='anti';orbit.rotation.y=time*2.500;
  if(P.pw==='spark'&&Math.random()<dt*22){const a=new T.Vector3(P.x+rnd(-1.500,1.500),P.y+rnd(1,5),P.z+rnd(-1.500,1.500));bolt(a,a.clone().add(new T.Vector3(rnd(-2,2),rnd(-2,2),rnd(-2,2))))}
  for(const e of foes){const g=e.g,q=Math.abs(Math.sin(e.ph*.5));g.position.set(e.x,(1.900+(e.t===BOSS?.8:0)+q*.7)*e.sc,e.z);g.rotation.y=e.dir;const z=e.sc*e.born*(1+(e.hit>0?.18:0));g.scale.set(z*(1.080-q*.12),z*(.9+q*.16),z*(1.080-q*.12));
    g.m.emissive.setHex(e.hit>0?0xffffff:e.age>10&&e.t<5&&!e.small&&Math.floor(time*8)%2?0x777777:0);
    g.tail.forEach((o,i)=>{const n=i%8;o.position.x=Math.sin(e.ph*1.500-n*.8)*.12*n+o.k;o.position.y=Math.cos(e.ph*1.500-n*.8)*.12*n});
    g.seg.forEach((o,i)=>{o.position.x=i?Math.sin(e.ph-i*1.300)*.7:0;o.position.y=i?Math.cos(e.ph-i*1.300)*.35:0})}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t-=dt;if(p.wave){const q=1-p.t/.4;p.o.scale.setScalar(Math.max(.1,p.wave*q));p.o.material.opacity=clamp(1-q,0,1)}else{p.vy-=45*dt;p.o.position.x+=p.vx*dt;p.o.position.y=Math.max(.2,p.o.position.y+p.vy*dt);p.o.position.z+=p.vz*dt;p.o.rotation.x+=dt*9;p.o.scale.setScalar(p.s*clamp(p.t*3,0.01,1))}if(p.t<=0){scene.remove(p.o);if(p.wave){p.o.geometry.dispose();p.o.material.dispose()}parts.splice(i,1)}}
  for(let i=bolts.length-1;i>=0;i--){bolts[i].t-=dt;if(bolts[i].t<=0){scene.remove(bolts[i].o);bolts.splice(i,1)}}
  mark.position.y=9.500+Math.sin(time*3)*.5;mark.rotation.y=time*1.500;mark.visible=ring.visible=mode==='play'&&Math.hypot(P.x-DESK.x,P.z-DESK.z)>13;clouds.forEach((c,i)=>{c.position.x+=dt*(.6+i*.1);if(c.position.x>170)c.position.x=-170})}

const eye=new T.Vector3(0,6,-10),tgt=new T.Vector3(),lk=new T.Vector3(0,4,-26);let W=0,Hh=0,offs='';
function camera(dt){
  const w=innerWidth,h=innerHeight,port=h>w;if(w!==W||h!==Hh){W=w;Hh=h;ren.setPixelRatio(Math.min(devicePixelRatio||1,port?1.750:1.500));ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=port?68:58;cam.updateProjectionMatrix();offs=''}
  let want=new T.Vector3(),k=1-Math.exp(-10*dt),o='';
  if(mode==='title'){const a=.35+Math.sin(time*.3)*.25;want.set(P.x+Math.sin(a)*8.500,4.200,P.z+Math.cos(a)*8.500);tgt.set(P.x,port?3.700:2.900,P.z);if(calm)k=1}
  else if(mode==='study'||mode==='menu'&&from==='study'){want.set(DESK.x+3,6.600,DESK.z-(port?11.500:11));tgt.set(DESK.x,3.900,DESK.z);o='p'}
  else{const D=(port?16.500:15)+(P.size-1)*9+(P.pw==='phage'||P.pw==='balloon'?3:0),c=Math.cos(pitch);tgt.set(P.x,P.y+4.400*P.size*.95,P.z);want.set(P.x-Math.sin(yaw)*c*D,tgt.y+Math.sin(pitch)*D,P.z-Math.cos(yaw)*c*D);want.x=clamp(want.x,-70,70);want.z=clamp(want.z,-60,70);want.y=Math.max(1,want.y);o='h'}
  eye.lerp(want,k);lk.lerp(tgt,mode==='play'?1-Math.exp(-18*dt):k);cam.position.copy(eye);if(shake>0&&!calm){shake-=dt;cam.position.x+=rnd(-1,1)*shake;cam.position.y+=rnd(-1,1)*shake}cam.lookAt(lk);
  if(o!==offs){offs=o;if(o==='p')cam.setViewOffset(w,h,0,h*(port?.1:.13),w,h);else if(o==='h')cam.setViewOffset(w,h,0,h*(port?.09:.07),w,h);else cam.clearViewOffset()}
  SKY.position.copy(cam.position);if(snow.visible){snow.position.copy(cam.position);const a=snow.geometry.attributes.position;for(let i=1;i<a.array.length;i+=3){a.array[i]-=dt*11;if(a.array[i]<-32)a.array[i]+=64}a.needsUpdate=true}const cx=Math.round(P.x/2)*2,cz=Math.round(P.z/2)*2;sun.position.set(cx+36,60,cz-14);sun.target.position.set(cx,0,cz)}
const v3=new T.Vector3();
let last=performance.now(),hT=0;
function frame(n){
  requestAnimationFrame(frame);let dt=clamp((n-last)/1000,0,.05);last=n;
  if(mode!=='pause'){time+=dt;if(hitStop>0)hitStop-=dt;else{if(mode==='play')play(dt);else if(mode==='study'||mode==='menu'&&from==='study')study(dt);if(mode!=='menu'||from==='study')pose(dt)}camera(dt)}
  ren.render(scene,cam);
  for(const m of nums)if(m.t>0){m.t-=dt;m.p.y+=dt*4;v3.copy(m.p).project(cam);const on=v3.z<1&&m.t>0;m.b.style.opacity=on?Math.min(1,m.t*3):0;if(on)m.b.style.transform=`translate(${(v3.x+1)/2*W}px,${(1-v3.y)/2*Hh}px) translate(-50%,-50%)`}
  if((hT-=dt)<0&&(mode==='play'||mode==='study'||mode==='menu')){hT=.1;hud();if(tab==='gift'&&mode==='menu'){const w=giftIn(),t=w?clock(w):'Забрать';if($('do0').textContent!==t)w?txt('do0',t):fill()}}}

// ---------- старт ----------
P.hp=maxHp();const old=S.k>0||S.wave>1||S.dna>0||S.reb>0;
$('bStart').disabled=false;$('bStart').textContent=old?'Продолжить':'Играть';$('bReset').hidden=!old;
function begin(){wakeAudio();$('title').hidden=true;$('hud').hidden=false;wave=S.wave;home();P.hp=maxHp();P.en=maxEn();mode='play';hud();document.activeElement?.blur();
  if(S.k===0)info('Сначала за парту','Знания прибавляются сами, пока сидишь. На 40 знаниях откроется «Гигант».',7);else cap('Волна '+wave,1.500)}
$('bStart').onclick=begin;
$('bReset').onclick=()=>modal('Начать заново?','Знания, ДНК, улучшения и волны обнулятся.',[['Оставить','go',()=>{}],['Обнулить','soft',()=>{S=blank();save();mute();setWorld();begin()}]]);
window.claude?.hot?.snapshot?.(()=>S);
requestAnimationFrame(frame);
/*TEST*/
}
if(!T)$('bStart').textContent='Не загрузилась 3D-графика. Обнови страницу';
else if(window.claude?.hot?.ready)window.claude.hot.ready(start);else start(window.claude?.hot?.data);
}
