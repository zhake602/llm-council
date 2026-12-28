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
// книги за победы: [название, цена, множитель знаний, цвет]
const BOOKS=[['Букварь клетки',0,1,0x2fae5e],['Анатомия',5,2,0xe8333f],['Микробиология',15,3,0x2f82f0],['Генетика',40,5,0x9a55f0],['Нейронаука',100,8,0xff6fb8],['Атлас эволюции',250,12,0xff8a1f],['Нобелевская книга',600,20,0xffcf2e]];
const LOOK=['Обычный вид','Умные очки','Лабораторный халат','Стетоскоп и перчатки','Шапочка академика','Крылья из ДНК','Золотая корона'];

// ---------- сохранение ----------
const blank=()=>({k:0,wave:1,best:0,seen:0,mute:false,dna:0,wins:0,reb:0,world:0,gift:0,wheel:0,won:0,bk:0,pets:{},eq:[],up:{book:0,coach:0,hit:0,hp:0,en:0},tr:{run:0,hit:0,hp:0,jump:0,def:0,en:0}});
const merge=o=>{const b=blank();o=o||{};return{...b,...o,won:o.won??o.wins??0,up:{...b.up,...o.up},tr:{...b.tr,...o.tr}}};
let S=blank();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
// уровень L стоит 30+6*(L-1) знаний
const lvl=()=>1+Math.floor((-27+Math.sqrt(729+12*Math.floor(S.k)))/6), lvStart=l=>(l-1)*(27+3*(l-1)), maxHp=()=>100+(lvl()-1)*15+S.up.hp*20+tl('hp')*8, maxEn=()=>100+(lvl()-1)*8+S.up.en*20+tl('en')*6, power=()=>(10+(lvl()-1)*2.5)*(1+S.up.hit*.15+tl('hit')*.06);
// навыки с тренажёров: уровень t требует 8*t*t очков
const tl=k=>Math.floor(Math.sqrt(S.tr[k]/8)), trRate=()=>(1+S.up.coach)*(1+S.reb);
const STAT={run:['Скорость','+2% к бегу за уровень'],hit:['Сила','+6% к удару за уровень'],hp:['Выносливость','+8 здоровья за уровень'],jump:['Прыжок','+3% к прыжку за уровень'],def:['Защита','−2% урона за уровень'],en:['Энергия','+6 АТФ за уровень'],kn:['Знания','открывают превращения'],dna:['ДНК','на улучшения в магазине']};
const rate=()=>(1+S.up.book)*BOOKS[S.bk][2]*(1+S.reb);
const petPow=id=>PETS[id].m*(1+.25*(S.pets[id]-1));
const ck=()=>Math.floor((S.wave-1)/5)*5+1;               // поле начинается с последнего пройденного босса
const short=n=>n>=1e6?(n/1e6).toFixed(1)+' млн':n>=1e4?(n/1e3).toFixed(1)+' тыс.':''+Math.floor(n);
const WORLD=[{n:'Город',best:0,m:1,hp:1,sky:[0xb3e6ff,0x126bed],g:['#22b455','#1ea44c','#2abd5e'],tree:0x149a43,d:'Дом, школа и первые микробы.'},
 {n:'Зима',best:5,m:2,hp:1.4,sky:[0xe6eefb,0x7ea3da],g:['#dfeaf8','#c6d6ec','#f1f7ff'],tree:0xc9dcf0,d:'Метель. Бактерии крепче, ДНК вдвое больше.'},
 {n:'Организм',best:10,m:3,hp:1.9,sky:[0xff9a94,0x8c1238],g:['#d9566a','#c44459','#e66d7e'],tree:0xff8fa3,d:'Ты внутри тела. Самые живучие враги, ДНК втрое больше.'}];

// что даёт каждый тренажёр, простыми словами
const DOES={run:'бегаешь быстрее',hit:'бьёшь сильнее',hp:'больше здоровья',jump:'прыгаешь выше',def:'враги ранят слабее',en:'превращения держатся дольше',kn:'растёт уровень, открываются превращения',dna:'копится на улучшения в магазине'};
const does=s=>STAT[s.stat][0]+(s.m>1?' ×'+s.m:'')+': '+DOES[s.stat];

// ---------- звук ----------
let ac;
function snd(f,t=.12,type='square',to=f,v=.06){
  if(S.mute||!ac)return;
  const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;
  o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),n+t);
  g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0001,n+t);
  o.connect(g).connect(ac.destination);o.start();o.stop(n+t);
}
let noise;
function thump(v=.25,f=420){if(S.mute||!ac)return;if(!noise){noise=ac.createBuffer(1,ac.sampleRate*.2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)}
  const s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;q.type='lowpass';q.frequency.value=f*3;g.gain.value=v;s.connect(q).connect(g).connect(ac.destination);s.start();snd(f*.45,.16,'sine',38,v*.8)}
const tune=a=>a.forEach((f,i)=>setTimeout(()=>snd(f,.18,'triangle',f,.1),i*95));
function wakeAudio(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}}

function start(data){
try{S=merge(JSON.parse(localStorage.getItem(KEY)||'null'))}catch(e){}
if(data&&data.k!=null)S=merge(data);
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
scene.add(new T.HemisphereLight(0xeaf4ff,0x8fb08a,1.75));
const sun=new T.DirectionalLight(0xfff0cf,2.9);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;
Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:170});
scene.add(sun,sun.target);

const mats={};
const M=(c,o)=>{const k=c+JSON.stringify(o||'');return mats[k]||(mats[k]=new T.MeshStandardMaterial({color:c,roughness:.6,envMapIntensity:.55,...o}))};
const BOX=new T.BoxGeometry(1,1,1),SPH=new T.SphereGeometry(1,24,16),CYL=new T.CylinderGeometry(1,1,1,16);
function mesh(g,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,par=scene,sh=true){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=o.receiveShadow=sh;par.add(o);return o}
const box=(c,x,y,z,sx,sy,sz,par,o)=>mesh(BOX,M(c,o),x,y,z,sx,sy,sz,par);
function canvasTex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}

// отражения: небо и солнце запекаются в карту окружения
{const e=new T.Scene();e.add(new T.Mesh(new T.SphereGeometry(50,16,8),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){vec3 n=normalize(p);vec3 c=n.y>0.?mix(vec3(.75,.9,1.),vec3(.2,.5,1.),n.y):vec3(.35,.5,.35);c+=vec3(5.)*smoothstep(.93,.98,dot(n,normalize(vec3(.5,.8,-.2))));gl_FragColor=vec4(c,1.);}'})));
 const g=new T.PMREMGenerator(ren);scene.environment=g.fromScene(e,.02).texture;g.dispose()}
const W3=makeWorld({T,scene,ren,M,rnd,POW,FOE,WORLD}),{solids,rects,LIM,DESK,ST,PADS,PRIZE,parts:GEAR,rbox}=W3;
const clouds=[];for(let i=0;i<9;i++){const g=new T.Group();g.position.set(rnd(-150,150),rnd(48,72),rnd(-150,150));scene.add(g);
  for(let j=0;j<4;j++)mesh(SPH,M(0xffffff,{emissive:0x9fb8d0,fog:false}),j*6-9,rnd(-1,1),rnd(-2,2),rnd(4,7),rnd(3,4.500),5,g,false);clouds.push(g)}

const FD=makeField({T,scene,M,rnd,W3});
const snow=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0xffffff,size:.5,transparent:true,opacity:.9}));
{const a=new Float32Array(1500);for(let i=0;i<1500;i++)a[i]=rnd(-32,32);snow.geometry.setAttribute('position',new T.BufferAttribute(a,3));snow.frustumCulled=false;scene.add(snow)}
function setWorld(){const w=WORLD[S.world];skyU.a.value.set(w.sky[0]);skyU.b.value.set(w.sky[1]);scene.fog.color.set(w.sky[0]);scene.fog.near=S.world===1?50:110;snow.visible=S.world===1;scene.fog.far=260;W3.visible(true);W3.theme(S.world)}
setWorld();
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
 H.torso=mesh(rbox(1,1,1,.05),[hm,hm,hm,hm,front,hm],0,3,0,2,2,1,hero);
 H.ball=mesh(SPH,new T.MeshStandardMaterial({color:HOOD,roughness:.45}),0,2.900,0,.01,.01,.01,hero);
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
 const LIMB=rbox(1,1,1,.07);
 // у каждой руки и ноги два звена с суставом: локоть и колено
 const limb=(x,y,c,hand,l)=>{const p=new T.Group();p.position.set(x,y,0);hero.add(p);const cm=new T.MeshStandardMaterial({color:c,roughness:.85,envMapIntensity:.5}),hd=new T.MeshStandardMaterial({color:hand,roughness:.6,envMapIntensity:.5});
  p.cloth=cm;p.skin=hd;p.up=mesh(LIMB,cm,0,0,0,.98,1,.98,p);p.el=new T.Group();p.add(p.el);const j=mesh(CYL,cm,0,0,0,.47,.94,.47,p.el);j.rotation.z=Math.PI/2;
  p.fo=mesh(LIMB,cm,0,0,0,.96,1,.96,p.el);p.hand=mesh(LIMB,hd,0,0,0,.92,.480,.92,p.el);const arm=hand===SKIN;p.cuff=box(arm?HOOD2:0xd8262f,0,arm?.62:-.32,0,arm?1.100:1.080,arm?.42:.26,arm?1.100:1.120,p.hand);if(!arm)box(0xffffff,0,.3,.52,.5,.3,.12,p.hand);
  p.len=k=>{const h=k/2;p.up.scale.y=h+.06;p.up.position.y=-h/2;p.el.position.y=-h;p.fo.scale.y=h;p.fo.position.y=-h/2;p.hand.position.y=-h-.24};p.len(l);return p};
 H.aL=limb(1.500,3.980,HOOD,SKIN,1.520);H.aR=limb(-1.500,3.980,HOOD,SKIN,1.520);
 H.lL=limb(.5,2,PANTS,0xf1f1f1,1.520);H.lR=limb(-.5,2,PANTS,0xf1f1f1,1.520);
 // ---- облик после возрождений
 hero.rotation.order='YXZ';const GOLD={metalness:.65,roughness:.2,emissive:0x7a4a00},G=(par)=>{const g=new T.Group();par.add(g);return g},W=M(0xf6f8ff,{roughness:.8});
 const gl=H.glasses=G(H.head);for(const s of[-1,1]){mesh(new T.TorusGeometry(.2,.045,8,24),M(0x15151d,{roughness:.2}),s*.24,.6,.68,1,1,1,gl,false).rotation.y=s*.25;const q=mesh(new T.CircleGeometry(.19,20),new T.MeshStandardMaterial({color:0xaee6ff,transparent:true,opacity:.35,roughness:.02}),s*.24,.6,.685,1,1,1,gl,false);q.rotation.y=s*.25;const a=box(0x15151d,s*.6,.63,.32,.05,.06,.62,gl);a.rotation.y=-s*.35}box(0x15151d,0,.63,.7,.12,.05,.05,gl);
 const co=H.coat=G(hero);co.position.y=3;const cb=(x,y,z,a,b,c)=>mesh(rbox(a,b,c,.05),W,x,y,z,1,1,1,co);
 cb(0,0,-.54,2.180,2.080,.14);for(const s of[-1,1]){cb(s*1.030,0,0,.12,2.080,1.120);cb(s*.75,0,.55,.68,2.080,.14);const l=cb(s*.52,.62,.64,.3,.85,.1);l.rotation.z=s*.28;for(let i=0;i<3;i++)mesh(SPH,M(0x9aa8c4),s*.48,.1-i*.5,.64,.06,.06,.04,co,false)}
 box(0xdfe6f5,.78,.3,.63,.46,.46,.06,co);box(0xe8333f,.7,.55,.66,.07,.3,.06,co);box(0x2f82f0,.86,.55,.66,.07,.3,.06,co);
 H.skirt=[-1,1].map(s=>{const g=G(co);g.position.set(s*.54,-1,0);mesh(rbox(1.090,1.150,.12,.04),W,0,-.5,-.56,1,1,1,g);mesh(rbox(.12,1.150,1.140,.04),W,s*.52,-.5,0,1,1,1,g);mesh(rbox(.66,1.150,.12,.04),W,s*.21,-.5,.57,1,1,1,g);return g});
 const ste=H.steth=G(hero);mesh(new T.TorusGeometry(.72,.07,8,24,Math.PI*1.300),M(0x1f6fe0),0,4,.02,1,1,1,ste).rotation.set(Math.PI/2,0,-Math.PI*.15);for(const s of[-1,1]){const t=mesh(CYL,M(0x1f6fe0),s*.42,3.500,.7,.06,.85,.06,ste);t.rotation.z=s*-.42}mesh(CYL,M(0xdfe6f5,{metalness:.8,roughness:.2}),.1,3,.76,.22,.12,.22,ste).rotation.x=Math.PI/2;
 const cp=H.cap=G(H.head);mesh(CYL,M(0x1b2250),0,1.350,0,.72,.4,.72,cp);box(0x232c68,0,1.600,0,2.100,.12,2.100,cp).rotation.y=Math.PI/4;mesh(SPH,M(0xffc31f,GOLD),0,1.700,0,.12,.1,.12,cp);const ts=mesh(CYL,M(0xffc31f,GOLD),.95,1.350,.35,.05,.6,.05,cp);mesh(SPH,M(0xffc31f,GOLD),.95,1,.35,.12,.2,.12,cp);
 H.wings=[-1,1].map(s=>{const g=G(hero);g.position.set(s*.4,3.500,-.7);for(let i=0;i<11;i++){const a=i*.62,x=s*(.4+i*.33),y=Math.sin(i*.28)*1.900-.2,z=-i*.08;const p=[x,y+Math.sin(a)*.42,z+Math.cos(a)*.3],q=[x,y-Math.sin(a)*.42,z-Math.cos(a)*.3];mesh(SPH,M(0x35e0ff,{emissive:0x18a8e0}),...p,.19,.19,.19,g,false);mesh(SPH,M(0xff5fd0,{emissive:0xd02890}),...q,.19,.19,.19,g,false);const v=new T.Vector3(...q).sub(new T.Vector3(...p)),r=mesh(CYL,M(0xffffff,{emissive:0x8090a0}),(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,.05,v.length(),.05,g,false);r.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())}g.s=s;return g});
 const cr=H.crown=G(H.head);mesh(new T.CylinderGeometry(.74,.68,.34,20,1,true),new T.MeshStandardMaterial({color:0xffc31f,side:T.DoubleSide,...GOLD}),0,1.320,0,1,1,1,cr);for(let i=0;i<7;i++){const a=i*.898;mesh(new T.ConeGeometry(.17,.55,4),M(0xffc31f,GOLD),Math.cos(a)*.7,1.650,Math.sin(a)*.7,1,1,1,cr);mesh(SPH,M([0xf03e56,0x2f82f0,0x31c063][i%3],{emissive:0x301010}),Math.cos(a)*.73,1.320,Math.sin(a)*.73,.09,.09,.09,cr,false)}
}
function dress(){const n=S.reb;H.glasses.visible=n>=1;H.coat.visible=n>=2;H.steth.visible=n>=3;H.cap.visible=n>=4&&n<6;H.wings.forEach(w=>w.visible=n>=5);H.crown.visible=n>=6;
  for(const a of[H.aL,H.aR]){a.cloth.color.set(n>=2?0xf6f8ff:HOOD);a.skin.color.set(n>=3?0x35c8e8:SKIN);a.cuff.visible=n<2}H.ball.material.color.set(n>=2?0xf6f8ff:HOOD);W3.book.material.color.set(BOOKS[S.bk][3])}
// оболочка фагоцита
const blob=new T.Group();hero.add(blob);
{const m=new T.MeshStandardMaterial({color:0xc9a6ff,transparent:true,opacity:.42,roughness:.15,depthWrite:false});
 mesh(SPH,m,0,0,0,3.700,3.300,3.700,blob,false);blob.pods=[];for(let i=0;i<7;i++){const a=i/7*6.283;blob.pods.push(mesh(SPH,m,Math.cos(a)*3.100,-1.200,Math.sin(a)*3.100,1.300,1.300,1.300,blob,false))}
 mesh(SPH,M(0x6a2fc0),-1.500,1.300,-1.700,.9,.9,.9,blob,false);blob.position.y=3;blob.visible=false}
const yMesh=(c,s=1)=>{const g=new T.Group();box(c,0,-.6,0,.32,1.300,.32,g);for(const k of[-1,1]){const b=box(c,k*.42,.420,0,.32,1.200,.32,g);b.rotation.z=-k*.75;box(0xffd21f,k*.86,.86,0,.4,.4,.4,g)}g.scale.setScalar(s);return g};
const orbit=new T.Group();hero.add(orbit);for(let i=0;i<4;i++){const y=yMesh(0x1fd07a,.8);y.position.set(Math.cos(i*1.571)*2.800,3.200,Math.sin(i*1.571)*2.800);orbit.add(y)}orbit.visible=false;

const P={x:0,y:0,z:-26,vy:0,dir:0,hp:100,en:60,pw:null,cd:0,inv:0,punch:0,arm:0,reach:1.520,walk:0,size:1,infl:0,rub:0,slam:false,air:false,sit:false,at:null,armed:true,bl:0,mv:0,dur:.3,combo:0,last:0,hitT:0,hitFn:null,hits:0,hitsT:0,kx:0,kz:0};

// ---------- бактерии ----------
const foes=[],shots=[],orbs=[],parts=[],bolts=[];
const eyeW=M(0xffffff,{roughness:.3}),eyeB=M(0x111111,{roughness:.3});
const CAPS=new T.CapsuleGeometry(1,1.700,8,18);
function build(t,scale){
  const g=new T.Group(),b=new T.Group();g.add(b);const c=FOE[t].c,m=new T.MeshStandardMaterial({color:c,roughness:.22,envMapIntensity:.9}),d=M(new T.Color(c).multiplyScalar(.55).getHex(),{roughness:.5});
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
  const d=FOE[t],mul=(1+Math.max(0,wave-1)*.13+wave*wave*.004)*WORLD[S.world].hp,sc=t===BOSS?2+Math.min(1,wave/20):small?.65:1;
  const e={t,x,z,y:0,small,sc,r:(t===BOSS?2.300:1.500)*sc,hp:d.hp*mul*(small?.4:1),sh:(d.sh||0)*mul,sp:d.sp*rnd(.9,1.1)+Math.min(3,wave*.12),dmg:d.dmg*(1+wave*.04)*(small?.6:1),ph:rnd(0,9),age:rnd(-4,3),cd:0,fire:rnd(2,4),kx:0,kz:0,vy:0,wu:0,lu:0,hit:0,born:0,dir:0,g:build(t,sc)};
  e.max=e.hp;e.g.position.set(x,0,z);foes.push(e);return e}
function evolve(e){
  e.t++;const d=FOE[e.t],mul=(1+(wave-1)*.13+wave*wave*.004)*WORLD[S.world].hp,k=e.hp/e.max;drop(e.g);e.g=build(e.t,e.sc);e.max=d.hp*mul*(e.small?.5:1);e.hp=Math.max(e.max*.6,e.max*k);e.sh=(d.sh||0)*mul;e.sp=d.sp;e.dmg=d.dmg*(1+wave*.04);e.age=0;e.born=0;
  burst(e.x,2,e.z,0xffffff,14);snd(220,.5,'sawtooth',880,.05);num(e.x,7,e.z,'Эволюция!','#ffd83a');
  if(!(S.seen>>e.t&1))intro(e.t)}
function intro(t){S.seen|=1<<t;info(FOE[t].n,FOE[t].i)}

function burst(x,y,z,c,n=10){for(let i=0;i<n&&parts.length<140;i++){const s=rnd(.2,.55),o=mesh(BOX,M(c),x,y,z,s,s,s,scene,false);parts.push({o,vx:rnd(-13,13),vy:rnd(5,18),vz:rnd(-13,13),t:rnd(.4,.8),s})}}
function shock(x,z,r,c){const o=mesh(new T.TorusGeometry(1,.09,6,40),new T.MeshBasicMaterial({color:c,transparent:true}),x,.5,z,1,1,1,scene,false);o.rotation.x=Math.PI/2;parts.push({o,wave:r,t:.4})}
function bolt(a,b){let p=a;for(let i=1;i<=6;i++){const k=i/6,q=new T.Vector3().lerpVectors(a,b,k);if(i<6)q.add(new T.Vector3(rnd(-.8,.8),rnd(-.8,.8),rnd(-.8,.8)));
  const o=new T.Mesh(BOX,BOLT);o.position.copy(p).add(q).multiplyScalar(.5);o.scale.set(.22,.22,p.distanceTo(q));o.lookAt(q);scene.add(o);bolts.push({o,t:.14});p=q}}
const BOLT=new T.MeshBasicMaterial({color:0xfff27a});

// вспышки, волны и дуги ударов
const fxs=[],fly=[];const ADD={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending};
const STAR=canvasTex(128,128,g=>{g.translate(64,64);g.fillStyle='#fff';g.beginPath();for(let i=0;i<20;i++){const r=i%2?16:i%4?62:44,a=i*Math.PI/10;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill()});
const RG=new T.RingGeometry(.72,1,40),ARC=new T.RingGeometry(.55,1,40,1,0,3.700),CONE=new T.ConeGeometry(1,1,20,1,true);
function fx(g,c,x,y,z,s0,s1,t,set){const o=new T.Mesh(g,new T.MeshBasicMaterial({color:c,...ADD}));o.position.set(x,y,z);set&&set(o);o.scale.setScalar(s0);scene.add(o);const f={o,s0,s1,t,T:t};fxs.push(f);return f}
function impact(x,y,z,s=1,c=0xfff0a0){const o=new T.Sprite(new T.SpriteMaterial({map:STAR,color:c,transparent:true,depthTest:false,blending:T.AdditiveBlending,rotation:rnd(0,6)}));o.position.set(x,y,z);scene.add(o);fxs.push({o,s0:2.500*s,s1:6.500*s,t:.16,T:.16});burst(x,y,z,c,Math.round(5*s))}

// ---------- надписи ----------
let capT,infoT;
function cap(t,s=1.800){const c=$('cap');c.textContent=t;c.classList.remove('on');void c.offsetWidth;c.classList.add('on');clearTimeout(capT);capT=setTimeout(()=>c.classList.remove('on'),s*1000)}
function info(h,t,s=3.500){$('hud').classList.add('busy');const c=$('info');c.innerHTML='<b></b><span></span>';c.firstChild.textContent=h;c.lastChild.textContent=t;c.classList.add('on');clearTimeout(infoT);infoT=setTimeout(()=>{c.classList.remove('on');$('hud').classList.remove('busy')},s*1000)}
const nums=[];for(let i=0;i<30;i++){const b=document.createElement('b');$('nums').append(b);nums.push({b,t:0,p:new T.Vector3()})}
let ni=0;function num(x,y,z,t,c='#fff'){const n=nums[ni++%nums.length];n.p.set(x+rnd(-.6,.6),y,z);n.t=.8;n.b.textContent=t;n.b.style.color=c}

// ---------- бой ----------
let mode='title',wave=S.wave,fight=false,queue=[],qT=0,shake=0,time=0,hitStop=0,slo=0,kick=0;
function harm(e,d,kx=0,kz=0,up=0,crit=0){
  if(e.dead)return;if(up)e.vy=Math.max(e.vy,up*(e.t===BOSS?.35:1));d=Math.round(d*rnd(.9,1.12));e.hit=.12;const w=e.t===BOSS?.2:1;e.kx+=kx*w;e.kz+=kz*w;
  if(e.sh>0){e.sh-=d;num(e.x,4*e.sc+1,e.z,d,'#9fe9ff');snd(500,.08,'triangle',300);if(e.sh<=0){e.g.shell.visible=false;burst(e.x,2,e.z,0xd4f6ff,14);snd(900,.25,'square',200);num(e.x,7,e.z,'Капсула разбита!','#9fe9ff')}return}
  e.hp-=d;num(e.x,e.y+4*e.sc+1,e.z,crit?d+'!':d,crit?'#ffb01f':'#fff');
  if(e.hp<=0){e.dead=true;thump(.3,300);if(e.t===BOSS)slo=1.200;
    const c=(e.t===BOSS?25:e.small?1:e.t+1)*WORLD[S.world].m;S.dna+=c;num(e.x,6*e.sc+1,e.z,'+'+c+' ДНК','#7dffb0');const n=e.t===BOSS?8:e.small?1:2;for(let i=0;i<n;i++){const o=mesh(SPH,M(0x3fa2ff,{emissive:0x0c4db0}),e.x,1.500,e.z,.45,.45,.45);orbs.push({o,vx:rnd(-6,6),vz:rnd(-6,6),t:14})}
    if(e.t===4&&!e.small){for(const s of[-1,1])spawn(4,e.x+s*2.200,e.z,true)}
  }else snd(180,.07,'square',110)}
function area(x,z,r,d,push=18){for(const e of [...foes]){const dx=e.x-x,dz=e.z-z,l=Math.hypot(dx,dz)||1;if(l<r+e.r)harm(e,d,dx/l*push,dz/l*push)}}
const near=(r,x=P.x,z=P.z,not)=>{let b=null,bd=r;for(const e of foes){if(e.dead||not&&not.includes(e))continue;const d=Math.hypot(e.x-x,e.z-z)-e.r;if(d<bd){bd=d;b=e}}return b};
function attack(){
  if(mode!=='play'||P.cd>0)return;const pw=P.pw,d=power();
  if(pw==='balloon'&&P.y>2.500){P.slam=true;P.vy=-60;P.cd=.6;snd(700,.3,'sine',120);return}
  // серия из четырёх ударов: джеб, кросс, удар ногой с разворота, удар по земле
  if(time-P.last>1.100)P.combo=0;P.last=time;const melee=!pw||pw==='giant',mv=melee?P.combo%4:P.combo%2;P.combo++;P.mv=mv;P.dur=[.3,.3,.44,.58][mv];P.punch=P.dur;P.cd=P.dur+.02;
  let R=pw==='giant'?10:pw==='rubber'?21:4.800;
  const tg=near(pw==='spark'?15:pw==='anti'?40:R+3.500);if(tg)P.dir=Math.atan2(tg.x-P.x,tg.z-P.z);
  const fx0=Math.sin(P.dir),fz=Math.cos(P.dir);
  if(melee){const gap=tg?clamp(Math.hypot(tg.x-P.x,tg.z-P.z)-tg.r-1.800*P.size,0,4.500):.5;P.kx+=fx0*gap*8;P.kz+=fz*gap*8}
  snd(mv>1?420:320,.12,'sine',120,.05);
  if(pw==='balloon'){shock(P.x,P.z,10,0xffffff);area(P.x,P.z,9,d*1.100,34);P.cd=.55;return}
  if(pw==='spark'){let from=new T.Vector3(P.x,P.y+3.500,P.z),got=[],e=tg;for(let i=0;i<5&&e;i++){const to=new T.Vector3(e.x,2*e.sc,e.z);bolt(from,to);got.push(e);harm(e,d*1.500,fx0*8,fz*8,6);impact(e.x,2.500,e.z,.8,0xfff27a);from=to;e=near(13,e.x,e.z,got)}snd(1400,.12,'sawtooth',200,.05);return}
  if(pw==='anti'){for(let i=-1;i<=1;i++){const g=yMesh(0x1fd07a,.9);g.position.set(P.x,P.y+3.200,P.z);scene.add(g);shots.push({g,own:true,vx:Math.sin(P.dir+i*.5)*26,vz:Math.cos(P.dir+i*.5)*26,t:2.200,d:d*1.100})}snd(620,.12,'triangle',980);return}
  if(pw==='phage'){const e=near(6.500);if(e){harm(e,d*2.600,-fx0*10,-fz*10);heal(5);burst(e.x,2,e.z,0xc9a6ff,6)}return}
  P.reach=pw==='rubber'?clamp(tg?Math.hypot(tg.x-P.x,tg.z-P.z)-.8:17,3,20):1.800;
  P.hitT=P.dur*[.34,.34,.42,.56][mv];P.hitFn=()=>strike(mv,pw,R,d,fx0,fz)}
function strike(mv,pw,R,d,fx0,fz){const s=P.size,big=pw==='giant',base=big?2.600:pw==='rubber'?1.700:1,hit=[];
  const px=P.x+fx0*2.600*s,pz=P.z+fz*2.600*s,py=P.y+3.400*s;
  const go=(e,m,push,up)=>{const crit=Math.random()<.12,dx=e.x-P.x,dz=e.z-P.z,l=Math.hypot(dx,dz)||1,kx=mv>1?dx/l:fx0,kz=mv>1?dz/l:fz;harm(e,d*base*m*(crit?2:1),kx*push,kz*push,up,crit);impact(e.x-kx*e.r*.4,e.y+2.200*e.sc,e.z-kz*e.r*.4,(mv>1?1:.75)*(crit?1.400:1)*Math.min(1.600,s),crit?0xffa020:0xfff0a0);hit.push(e)};
  if(mv<2){fx(CONE,0x5fb8e8,P.x+fx0*(pw==='rubber'?P.reach*.6:2.600*s),py,P.z+fz*(pw==='rubber'?P.reach*.6:2.600*s),1.100*s,1.900*s,.14,o=>{o.rotation.order='YXZ';o.rotation.set(-Math.PI/2,P.dir,0)});fx(RG,0x9fd0ff,px,py,pz,.4*s,2*s,.16,o=>o.rotation.y=P.dir);
    for(const e of[...foes]){const dx=e.x-P.x,dz=e.z-P.z,a=dx*fx0+dz*fz,w=Math.abs(dx*fz-dz*fx0);if(a>-1&&a<R+e.r&&w<(big?5:2)+e.r&&Math.abs(e.y-P.y)<8)go(e,1,20,mv?7:0)}}
  else if(mv===2){fx(ARC,0x8fe0ff,P.x,P.y+2.400*s,P.z,3*s,6.200*s,.26,o=>o.rotation.x=-Math.PI/2).spin=-14;for(const e of[...foes])if(Math.hypot(e.x-P.x,e.z-P.z)<6*s+e.r)go(e,1.600,38,13)}
  else{shock(P.x+fx0*2*s,P.z+fz*2*s,11*s,0xffd060);fx(RG,0xffa030,P.x+fx0*2*s,.4,P.z+fz*2*s,1,10*s,.3,o=>o.rotation.x=-Math.PI/2);burst(P.x+fx0*2,.5,P.z+fz*2,0xd8c0a0,14);for(const e of[...foes])if(Math.hypot(e.x-P.x-fx0*2,e.z-P.z-fz*2)<7.500*s+e.r)go(e,2.200,26,22);thump(.4,200);shake=Math.max(shake,.45)}
  if(hit.length){thump(mv>1?.4:.28,mv>1?260:420);hitStop=mv>1?.09:.045;shake=Math.max(shake,mv>1?.5:.18);kick=mv>1?5:2;P.hits+=hit.length;P.hitsT=2;const c=$('combo');if(P.hits>2){c.textContent='×'+P.hits;c.classList.remove('on');void c.offsetWidth;c.classList.add('on')}}}
function heal(n){P.hp=Math.min(maxHp(),P.hp+n)}
function hurt(d,fx,fz){if(P.inv>0||mode!=='play')return;d*=1-Math.min(.5,tl('def')*.02);if(P.pw==='giant')d*=.5;if(P.pw==='phage')d*=.6;d=Math.round(d);P.hp-=d;P.inv=P.bl=.6;P.kx=fx*18;P.kz=fz*18;shake=.35;P.hits=0;$('combo').classList.remove('on');num(P.x,P.y+6,P.z,'−'+d,'#ff7a86');snd(140,.2,'sawtooth',60,.08);if(P.hp<=0)die()}
function setPow(id){
  if(mode!=='play')return;const p=POW.find(p=>p.id===id);
  if(id&&S.k<p.k){cap('Нужно '+p.k+' знаний',1.200);snd(150,.15);return}
  if(id&&P.pw!==id&&P.en<12){cap('Мало энергии АТФ',1.200);snd(150,.15);return}
  P.pw=P.pw===id?null:id;P.slam=false;burst(P.x,P.y+3,P.z,0xffffff,8);if(P.pw){num(P.x,P.y+7,P.z,p.n+'!','#ffe14a');shock(P.x,P.z,8,0xffffff);kick=5;snd(200,.3,'triangle',800,.1)}else snd(700,.2,'triangle',250);hud()}
function jump(){if(mode!=='play'||P.air)return;P.air=true;P.vy=(P.pw==='balloon'?17:P.pw==='giant'?32:P.pw==='rubber'?34:25)*(1+Math.min(.5,tl('jump')*.03));snd(300,.15,'sine',560)}

// ---------- поле битвы ----------
const F={on:false,base:1,i:0};
function skyFor(){const t=FD.theme(wave);skyU.a.value.set(t.sky[0]);skyU.b.value.set(t.sky[1]);scene.fog.color.set(t.sky[0]);scene.fog.near=60;scene.fog.far=170}
function goField(){if(mode==='study')closeStudy();if(mode!=='play'||F.on)return;F.on=true;F.i=0;F.base=wave=ck();W3.visible(false);snow.visible=false;FD.start(F.base);
  Object.assign(P,{x:FD.X,y:0,z:10,vy:0,dir:0,air:false,slam:false,kx:0,kz:0,inv:1.500});yaw=0;pitch=.42;snap=true;petHome();shock(P.x,P.z,12,0xffa030);startWave()}
function leave(){clearField();F.on=false;FD.hide();setWorld();home();wave=ck();P.pw=null;P.hp=maxHp();P.en=maxEn();mode='play';petHome();save();hud()}
function startWave(){
  if(fight||mode!=='play'||!F.on)return;fight=true;queue=[];skyFor();const boss=wave%5===0,top=Math.min(5,wave-1),n=Math.min(22,4+Math.floor(wave*1.300))-(boss?4:0);
  for(let i=0;i<n;i++)queue.push(i===0?top:Math.max(0,top-Math.floor(Math.pow(Math.random(),1.300)*3.200)));
  if(boss)queue.unshift(BOSS);qT=.4;cap(boss?'Супербактерия!':'Этап '+wave+': '+FD.theme(wave).n,1.300);tune(boss?[196,185,175,130]:[330,440,550]);
  const nt=boss?BOSS:top;if(!(S.seen>>nt&1))setTimeout(()=>mode==='play'&&fight&&intro(nt),1400);hud()}
function endWave(){fight=false;const was=wave,boss=was%5===0,w=(1+Math.floor(was/4))*(boss?3:1);S.best=Math.max(S.best,was);S.wins+=w;S.won+=w;S.dna+=(5+was)*WORLD[S.world].m;wave++;S.wave=Math.max(S.wave,wave);save();heal(maxHp()*.45);P.en=maxEn();tune([523,659,784,1047]);
  slo=Math.max(slo,.7);FD.open(F.i);num(P.x,P.y+8,P.z,'+'+w+' '+(w%10===1&&w%100!==11?'победа':w%10>1&&w%10<5&&(w%100<10||w%100>20)?'победы':'побед'),'#ffd83a');burst(P.x,6,P.z,0xffd23a,18);cap(boss?'Босс повержен! Вперёд!':'Победа! Иди дальше',1.500);hud()}
function clearField(){foes.forEach(e=>drop(e.g));foes.length=0;shots.forEach(s=>scene.remove(s.g));shots.length=0;orbs.forEach(o=>scene.remove(o.o));orbs.length=0;fly.forEach(f=>drop(f.g));fly.length=0;P.hitFn=null;queue=[];fight=false}
function home(){Object.assign(P,{x:0,y:0,z:-29,vy:0,dir:0,air:false,slam:false,kx:0,kz:0,inv:1});yaw=0;pitch=.4;snap=true;petHome()}
function die(){P.hp=0;P.pw=null;mode='dead';snd(400,.7,'sawtooth',50,.09);
  modal('Бактерии победили','Знания и победы остались при тебе. Прокачайся или попробуй этот этап ещё раз.',[['Ещё раз','go',()=>{clearField();Object.assign(P,{x:FD.X,y:0,z:F.i*FD.SEG+10,vy:0,dir:0,air:false,slam:false,kx:0,kz:0,inv:2});yaw=0;snap=true;P.hp=maxHp();P.en=maxEn();mode='play';petHome();startWave()}],['В город','soft',leave]])}
function modal(h,t,bs){$('mBody').innerHTML='<h2></h2><p></p><div class="row"></div>';const m=$('mBody');m.children[0].textContent=h;m.children[1].textContent=t;
  bs.forEach(([l,c,f])=>{const b=document.createElement('button');b.className=c;b.textContent=l;b.onclick=()=>{$('modal').hidden=true;last=performance.now();f()};m.children[2].append(b)});$('modal').hidden=false;m.querySelector('button').focus({preventScroll:true})}
function pause(){if(mode==='play'){mode='pause';modal('Пауза',F.on?'Этап '+wave+', побед: '+S.wins+'.':'Знаний: '+short(S.k)+', побед: '+S.wins+'.',[['Играть','go',()=>mode='play'],...(F.on?[['В город','soft',leave]]:[])])}}

// ---------- питомцы ----------
const pack=[];
function petHome(){pack.forEach((p,i)=>{p.x=P.x-3+i*3;p.z=P.z-4;p.y=0})}
function petSync(){pack.forEach(p=>scene.remove(p.g));pack.length=0;S.eq.forEach(id=>{if(!PETS[id])return;const g=makePet(id,{T,M,rbox});g.scale.setScalar(.95);scene.add(g);pack.push({id,g,x:0,z:0,y:0,dir:0,cd:rnd(.3,1),leap:0,w:0})});petHome()}
function petBest(){S.eq=Object.keys(S.pets).sort((a,b)=>petPow(b)-petPow(a)).slice(0,3);petSync()}
function petTick(dt){const used=[];pack.forEach((p,i)=>{p.cd-=dt;const e=fight&&mode==='play'?near(40,p.x,p.z,used)||near(40,p.x,p.z):null;if(e)used.push(e);let tx,tz,stop=.6,v=24;
  if(e&&p.leap<=0){tx=e.x;tz=e.z;stop=e.r+2.200}else if(!e){const a=P.dir+[1.850,-1.850,2.300][i],R=(i===2?7:4.600)*P.size;tx=P.x+Math.sin(a)*R;tz=P.z+Math.cos(a)*R}
  if(p.leap>0){p.leap-=dt;const q=1-Math.max(0,p.leap)/.3;p.y=Math.sin(q*Math.PI)*3.500;p.x=lerp(p.sx,p.tx,q);p.z=lerp(p.sz,p.tz,q);p.g.rotation.x=q*6.283;
    if(p.leap<=0){p.y=0;p.g.rotation.x=0;if(p.e&&!p.e.dead){const k=Math.atan2(p.e.x-p.sx,p.e.z-p.sz);harm(p.e,power()*.5*petPow(p.id),Math.sin(k)*12,Math.cos(k)*12,5);impact(p.e.x,p.e.y+2.500,p.e.z,.7,PETS[p.id].c2);thump(.12,600)}}}
  else if(tx!=null){const dx=tx-p.x,dz=tz-p.z,l=Math.hypot(dx,dz);if(l>70){p.x=tx;p.z=tz}else if(l>stop){const m=Math.min(l-stop,Math.max(v,l*3)*dt);p.x+=dx/l*m;p.z+=dz/l*m;p.dir=turn(p.dir,Math.atan2(dx,dz),1-Math.exp(-12*dt));p.w+=dt*14;p.mv=1}else{p.mv=0;if(!e)p.dir=turn(p.dir,P.dir,1-Math.exp(-6*dt));else if(p.cd<=0){p.cd=.95;p.leap=.3;p.e=e;p.sx=p.x;p.sz=p.z;p.tx=e.x-dx/l*(e.r+.6);p.tz=e.z-dz/l*(e.r+.6)}}}
  const g=p.g,s=Math.sin(p.w)*(p.mv||0);g.position.set(p.x,p.y+Math.abs(s)*.35+(g.wings?.5+Math.sin(time*4+i)*.2:0),p.z);g.rotation.y=p.dir;g.legs.forEach(l=>l.rotation.x=s*l.k*.8);g.head.rotation.z=Math.sin(time*2+i)*.06;if(g.tail)g.tail.rotation.y=Math.sin(time*8+i)*.4;if(g.wings)g.wings.forEach(w=>w.rotation.z=w.s*Math.sin(time*11)*.5)})}
let egg=0,hatch=null;
function openEgg(i){const E=EGGS[i];if(S.wins<E.cost||hatch)return;S.wins-=E.cost;let r=Math.random()*100,id=E.p[0][0],w=E.p[0][1];for(const[p,q]of E.p){if(r<q){id=p;w=q;break}r-=q}
  S.pets[id]=(S.pets[id]||0)+1;save();shut();const o=W3.eggs[i];hatch={o,id,w,t:0,isNew:S.pets[id]===1};P.dir=0;P.kx=P.kz=0}
function hatchTick(dt){if(!hatch)return;const h=hatch,g=h.o.g;h.t+=dt;
  if(h.t<1.500){const q=h.t/1.500;g.rotation.z=Math.sin(h.t*34)*.22*q;g.position.y=1.700+Math.abs(Math.sin(h.t*17))*.6*q;g.scale.setScalar(1+q*.25);if(Math.floor(h.t*8)!==Math.floor((h.t-dt)*8))snd(300+q*500,.06,'square',500,.04)}
  else if(!h.pet){g.visible=false;const c=RARE(h.w);h.pet=makePet(h.id,{T,M,rbox});scene.add(h.pet);impact(h.o.x,4,h.o.z,2.200,PETS[h.id].c);burst(h.o.x,3,h.o.z,PETS[h.id].c2,26);shake=.4;kick=6;thump(.35,300);tune([523,659,784,1047]);cap((h.isNew?'':'Ещё один ')+PETS[h.id].n+(h.isNew?'! '+c[0]:': уровень '+S.pets[h.id]),2.400)}
  else{const q=h.t-1.500;h.pet.position.set(h.o.x,2.200+Math.min(1,q*3)*1.200,h.o.z);h.pet.rotation.y=Math.PI+Math.sin(q*3)*.6;h.pet.scale.setScalar(Math.min(1,q*4)*1.700);if(q>2.200){scene.remove(h.pet);g.visible=true;g.rotation.z=0;g.position.y=1.700;g.scale.setScalar(1);hatch=null;petBest();save()}}}

// ---------- тренажёры: навык растёт сам, пока герой занимается ----------
const nearSt=r=>{let b=null,d=r;for(const s of ST){const l=Math.hypot(P.x-s.x,P.z-s.z);if(l<d){d=l;b=s}}return b};
const canStudy=()=>mode==='play'&&!F.on;
let tick=0,factT=0,factN=Math.floor(Math.random()*24),dnaAcc=0;
const POOL=LESSONS.flatMap(L=>L.f.map(f=>[L.t,f]));
function fact(a,b){const e=$('fact').children;e[0].textContent=a;e[1].textContent=b;factT=8}
const nextFact=()=>fact(...POOL[factN++%POOL.length]);
function use(st){P.armed=false;if(lvl()<st.need){cap('Нужен уровень '+st.need,1.300);snd(150,.15);return}
  mode='study';P.pw=null;P.at=st;P.sit=st.id==='desk';Object.assign(P,{x:st.x,z:st.z,y:0,vy:0,air:false,slam:false,dir:st.ry,kx:0,kz:0,punch:0,inv:0,mov:0});tick=0;$('hud').classList.add('sit');$('hud').classList.remove('busy');$('cap').classList.remove('on');$('info').classList.remove('on');
  st.f?fact(st.n,st.f):nextFact();snd(400,.15,'triangle',800);hud()}
function openStudy(){if(canStudy())use(nearSt(6.500)||ST[0])}
function closeStudy(){const s=P.at,o=s.out||9;P.at=null;P.sit=false;P.armed=false;P.y=0;P.x=s.x+Math.sin(s.ry)*o;P.z=s.z+Math.cos(s.ry)*o;P.dir=s.out<0?s.ry+Math.PI:s.ry;P.inv=2;hold=jumpHold=false;hero.rotation.set(0,P.dir,0);$('hud').classList.remove('sit');mode='play';save();hud()}
// вход на площадку включает тренажёр, магазин, портал, сундук или колесо
function step(){if(F.on||hatch||P.y>1)return;const s=nearSt(3.400),p=PADS.find(p=>Math.hypot(P.x-p.x,P.z-p.z)<p.r);
  if(!s&&!p){P.armed=true;return}if(!P.armed)return;P.armed=false;if(s)use(s);else if(p.wheel)spin();else if(p.field)goField();else{egg=p.egg??egg;openTab(p.tab)}}
const SPIN=300e3,spinIn=()=>Math.max(0,S.wheel+SPIN-Date.now());let spinT=0,spinA=0,spinB=0;
function spin(){if(spinT>0)return;if(spinIn()){cap('Колесо через '+clock(spinIn()),1.500);return}S.wheel=Date.now();save();const n=Math.floor(Math.random()*8);spinA=W3.wheel.rotation.z%6.283;spinB=6.283*5+n*Math.PI/4+rnd(-.25,.25);spinT=3.500;spin.n=n}
function wheelTick(dt){if(spinT<=0)return;spinT-=dt;const q=1-Math.max(0,spinT)/3.500,e=1-Math.pow(1-q,3),z0=W3.wheel.rotation.z;W3.wheel.rotation.z=lerp(spinA,spinB,e);if(Math.floor(z0/.785)!==Math.floor(W3.wheel.rotation.z/.785))snd(900,.04,'square',700,.03);
  if(spinT<=0){const p=PRIZE[spin.n],m=1+Math.floor(lvl()/5);const v=p[2]*m;if(p[1]==='dna')S.dna+=v;else gain(v);cap('Выигрыш: +'+v+(p[1]==='dna'?' ДНК!':' знаний!'),2.200);tune([523,659,784,1047]);save()}}
function gain(n){const k0=S.k,l0=lvl();S.k+=n;
  const p=POW.find(p=>k0<p.k&&S.k>=p.k);
  if(p){cap('Открыто: '+p.n+'!',2.200);tune([523,659,784,1047])}
  else if(lvl()>l0){cap('Уровень '+lvl()+'!',1.300);tune([660,880])}}
function study(dt){
  tick+=dt;factT-=dt;if(factT<=0)nextFact();
  if(tick>=1){tick-=1;const st=P.at,k=st.stat;let n,c='#7fe6ff';
    if(k==='kn'){n=rate()*st.m;gain(n)}else if(k==='dna'){dnaAcc+=trRate()*st.m;n=Math.floor(dnaAcc);dnaAcc-=n;S.dna+=n;c='#7dffb0'}
    else{n=trRate();const a=tl(k);S.tr[k]+=n;c='#ffe14a';if(tl(k)>a){cap(STAT[k][0]+': уровень '+tl(k)+'!',1.400);tune([660,880])}}
    if(n)num(P.x+rnd(-2,2),P.y+4.600,P.z,'+'+short(n),c);snd(720,.06,'triangle',900,.03);
    heal(maxHp()*.06);P.en=Math.min(maxEn(),P.en+maxEn()*.06);save()}}

// ---------- меню ----------
let from='play',tab=null;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const GIFT=180e3,giftIn=()=>Math.max(0,S.gift+GIFT-Date.now()),need=()=>500*2**S.reb;
const clock=ms=>{const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const UP=[['book','Закладка','book','+1 к скорости чтения',15],['coach','Личный тренер','shoe','+1 к тренажёрам в секунду',15],['hit','Сильный кулак','fist','+15% к удару',20],['hp','Крепкое сердце','heart','+20 здоровья',20],['en','Запас АТФ','bolt','+20 энергии',20]];
const cost=u=>Math.round(u[4]*Math.pow(1.6,S.up[u[0]]));

// строка: [иконка или null, цвет, название, описание, кнопка, доступна, действие]
const dec=v=>String(Math.round(v*10)/10).replace('.',',');
const TABS={
 shop:{n:'Магазин',c:'#f0245c',rows:()=>[...BOOKS.map((b,i)=>['book',hex(b[3]),b[0],'Знания ×'+b[2],i===S.bk?'Читаешь':b[1]+' побед',i===S.bk+1&&S.wins>=b[1],()=>{S.wins-=b[1];S.bk=i;dress();tune([523,659,784]);save();fill()}]).filter((_,i)=>i>=S.bk&&i<S.bk+3),...UP.map(u=>[u[2],'#f0245c',u[1]+' '+(S.up[u[0]]+1),u[3],cost(u)+' ДНК',S.dna>=cost(u),()=>{S.dna-=cost(u);S.up[u[0]]++;tune([523,784]);save();fill()}])]},
 egg:{n:'Яйцо',c:'#1fa8e8',rows:()=>{const E=EGGS[egg];return[['cup','#ffc414','Открыть яйцо','Повторный питомец поднимает уровень',E.cost+(E.cost===3?' победы':' побед'),S.wins>=E.cost,()=>openEgg(egg)],...E.p.map(([id,w])=>[petIcon(PETS[id]),hex(PETS[id].c),PETS[id].n,RARE(w)[0]+', сила ×'+dec(PETS[id].m)+(S.pets[id]?'. У тебя уровень '+S.pets[id]:''),w+'%',null])]}},
 bag:{n:'Рюкзак',c:'#f08a12',rows:()=>[...Object.keys(S.pets).sort((a,b)=>petPow(b)-petPow(a)).map(id=>{const on=S.eq.includes(id);return[petIcon(PETS[id]),hex(PETS[id].c),PETS[id].n,'Уровень '+S.pets[id]+', сила ×'+dec(petPow(id)),on?'Убрать':S.eq.length<3?'Взять':'Уже трое',on||S.eq.length<3,()=>{S.eq=on?S.eq.filter(x=>x!==id):[...S.eq,id];petSync();save();fill()}]}),...POW.map(p=>[p,p.c,p.n,p.d,S.k<p.k?p.k+' знаний':P.pw===p.id?'Выключить':'Включить',S.k>=p.k,()=>{shut();if(mode==='study')closeStudy();setPow(p.id)}])]},
 re:{n:'Возрождение',c:'#1aa9e6',rows:()=>[['re','#1aa9e6',LOOK[S.reb+1]?'Новый вид: '+LOOK[S.reb+1].toLowerCase():'Ещё сильнее','Учёба ×'+(S.reb+2)+' навсегда. Знания и этапы начнутся с нуля, всё остальное останется.',S.k>=need()?'Возродиться':Math.floor(S.k)+' / '+need(),S.k>=need(),()=>{S.reb++;S.k=0;wave=S.wave=1;dress();clearField();P.pw=null;P.hp=maxHp();P.en=maxEn();save();shut();if(mode==='study')closeStudy();home();yaw=Math.PI;pitch=.15;snap=true;impact(P.x,4,P.z,3,0xffe060);shock(P.x,P.z,16,0xffd23a);burst(P.x,3,P.z,0xffd23a,40);cap(LOOK[S.reb]?'Новый вид: '+LOOK[S.reb]:'Возрождение ×'+(S.reb+1),2.500);tune([392,523,659,784,1047])}]]},
 tp:{n:'Тренажёры',c:'#b023e6',rows:()=>ST.map(s=>[s.ic,'#'+s.c.toString(16).padStart(6,'0'),s.n,does(s)+'.'+(S.tr[s.stat]!=null?' Уровень '+tl(s.stat)+', '+STAT[s.stat][1]+'.':''),lvl()<s.need?'Уровень '+s.need:'Начать',lvl()>=s.need,()=>{shut();if(mode==='study')closeStudy();use(s)}])},
 world:{n:'Миры',c:'#16b85a',rows:()=>WORLD.map((w,i)=>['world',w.g[1],w.n,w.d,S.world===i?'Ты здесь':S.best>=w.best?'Войти':'Пройди этап '+w.best,S.world!==i&&S.best>=w.best,()=>{S.world=i;setWorld();clearField();P.pw=null;save();shut();if(mode==='study')closeStudy();home();cap(w.n,1.800);tune([392,523,659])}])},
 gift:{n:'Награды',c:'#f2b90c',rows:()=>{const d=10+lvl()*5,k=rate()*15,w=giftIn();return[['gift','#f2b90c','Подарок','+'+d+' ДНК и +'+k+' знаний. Новый каждые 3 минуты.',w?clock(w):'Забрать',!w,()=>{S.gift=Date.now();S.dna+=d;shut();gain(k);save();cap('+'+d+' ДНК!',1.500);tune([523,659,784])}]]}}};
function fill(){const t=TABS[tab],b=$('shBody'),y=$('shop').scrollTop;$('shop').style.setProperty('--c',t.c);$('shTitle').textContent=tab==='egg'?EGGS[egg].n:t.n;b.textContent='';
  b.append(el('p','have','Победы: '+short(S.wins)+' · ДНК: '+short(S.dna)+' · Знания: '+short(S.k)));
  t.rows().forEach(([ic,c,n,d,l,ok,f],i)=>{const r=el('div','item'),p=el('div','pic stud'),x=el('div'),a=ok===null?el('em','odd',l):el('button','stud '+(ok?'green':'grey'),l);p.style.setProperty('--c',c);
    p.innerHTML=typeof ic==='string'&&ic[0]==='<'?ic:typeof ic==='string'?`<svg viewBox="0 0 48 48"><use href="#i-${ic}"/></svg>`:`<svg class="pw" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${ic.i}"/></svg>`;
    x.append(el('b','',n),el('span','',d));a.id='do'+i;if(ok!==null)a.disabled=!ok;a.onclick=f;r.append(p,x,a);b.append(r)});$('shop').scrollTop=y}
function openTab(t){if(mode!=='play'&&mode!=='study'||F.on)return;from=mode;mode='menu';tab=t;letGo();fill();$('shop').hidden=false;snd(500,.08,'triangle',800)}
function shut(){if(mode!=='menu')return;$('shop').hidden=true;mode=from;hud()}
$('shX').onclick=shut;

// ---------- интерфейс ----------
$('powers').innerHTML=POW.map((p,i)=>`<button class="stud" id="p-${p.id}" style="--c:${p.c}"><svg class="pw" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${p.i}"/></svg><span></span></button>`).join('');
$('menu').innerHTML=[['shop','shop'],['bag','bag'],['re','re'],['tp','tp'],['world','world'],['gift','gift']].map(([t,i])=>`<button class="stud" id="m-${t}" style="--c:${TABS[t].c}"><svg viewBox="0 0 48 48"><use href="#i-${i}"/></svg><span>${TABS[t].n}</span></button>`).join('');
const tap=(id,f)=>$(id).addEventListener('click',e=>{f();e.currentTarget.blur()});
POW.forEach(p=>tap('p-'+p.id,()=>setPow(p.id)));for(const t in TABS)if(t!=='egg')tap('m-'+t,()=>openTab(t));
const txt=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t};
const nextPow=()=>POW.find(p=>S.k<p.k);
const show=(id,v)=>{if($(id).hidden===v)$(id).hidden=!v};
function hud(){
  const mh=maxHp(),me=maxEn(),L=lvl(),a=lvStart(L),need1=lvStart(L+1)-a,sit=mode==='study'||mode==='menu'&&from==='study';
  $('hpFill').style.transform=`scaleX(${clamp(P.hp/mh,0,1)})`;txt('hpTxt','Здоровье '+Math.max(0,Math.ceil(P.hp)));
  $('enFill').style.transform=`scaleX(${clamp(P.en/me,0,1)})`;txt('enTxt','АТФ '+Math.floor(P.en));
  $('knFill').style.transform=`scaleX(${clamp((S.k-a)/need1,0,1)})`;const sk=sit&&P.at&&S.tr[P.at.stat]!=null?P.at.stat:null;if(sk){const t=tl(sk),a=8*t*t,b=8*(t+1)*(t+1);$('knFill').style.transform=`scaleX(${clamp((S.tr[sk]-a)/(b-a),0,1)})`;txt('knTxt',STAT[sk][0]+': '+short(S.tr[sk]));txt('lvTxt','Уровень '+t);txt('lvNum',Math.floor(S.tr[sk]-a)+'/'+(b-a))}else{txt('knTxt',sit&&P.at&&P.at.stat==='dna'?'ДНК: '+short(S.dna):'Знания: '+short(S.k));txt('lvTxt',sit?'Уровень '+L:'Уровень '+L+' · знания '+short(S.k));txt('lvNum',Math.floor(S.k-a)+'/'+need1)}
  txt('cDna',short(S.dna));txt('cWin',short(S.wins));txt('cReb',short(S.reb));const at=sit&&P.at,tx=v=>v%1?v.toFixed(1).replace('.',','):short(v),rs=at&&at.stat!=='kn'?at.stat==='dna'?trRate()*at.m:trRate():rate()*(at?at.m:1);if(at)txt('knTxt',$('knTxt').textContent.split(' (')[0]+' (+'+tx(rs)+' в сек.)');
  const hs=!sit&&!F.on&&mode==='play'?nearSt(9):null;txt('hint',sit?P.at?does(P.at):'':hs?does(hs):F.on?fight?'Этап '+wave+' · врагов '+(foes.length+queue.length):'Вперёд, к воротам!':S.k<40?'Сядь за парту':S.best<1?'Иди на поле битвы':'');show('hint',!!$('hint').textContent);
  POW.forEach(p=>{const b=$('p-'+p.id),lk=S.k<p.k,s=b.lastChild,t=lk?p.k+' зн.':p.n,c='stud '+(lk?'locked':P.pw===p.id?'on':P.en<12?'low':'');if(b.className!==c)b.className=c;const vis=!lk||!sit&&!F.on&&p===nextPow();if(b.hidden===vis)b.hidden=!vis;if(s.textContent!==t){s.textContent=t;b.setAttribute('aria-label',p.n+(lk?', нужно знаний: '+p.k:''))}});
  const ns=nearSt(6.500);txt('bDesk',ns&&ns.id!=='desk'?'Качаться':'Учиться');show('bDesk',!F.on&&!sit);txt('bWave',F.on?'В город':'В бой');show('bWave',!fight);$('hud').classList.toggle('field',F.on);$('m-gift').classList.toggle('new',!giftIn());$('m-re').classList.toggle('new',S.k>=need());
  const b=foes.find(e=>e.t===BOSS);show('bossBar',!!b&&!sit&&!$('info').classList.contains('on'));if(b)$('bossFill').style.transform=`scaleX(${clamp(b.hp/b.max,0,1)})`}
tap('bDesk',()=>mode==='study'?closeStudy():openStudy());tap('bWave',()=>F.on?leave():goField());
// весь экран: включается сам по кнопке «Играть», где браузер разрешает
const fsOn=()=>document.fullscreenElement||document.webkitFullscreenElement;$('bFull').hidden=!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
function full(on){if($('bFull').hidden||!!fsOn()===on)return;const no=()=>$('bFull').hidden=true;try{const d=document,e=d.documentElement;(on?(e.requestFullscreen||e.webkitRequestFullscreen).call(e,{navigationUI:'hide'}):(d.exitFullscreen||d.webkitExitFullscreen).call(d))?.catch?.(on?no:()=>{})}catch(e){no()}}
tap('bFull',()=>full(!fsOn()));for(const t of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(t,()=>$('bFull').classList.toggle('on',!!fsOn()));
tap('bPause',pause);
const mute=()=>$('bSound').classList.toggle('muted',S.mute);tap('bSound',()=>{S.mute=!S.mute;mute();save()});mute();

// ---------- управление ----------
const keys={},stick={x:0,y:0,id:null};let yaw=0,pitch=.4,look=null,hold=false,jumpHold=false;
const map={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
addEventListener('keydown',e=>{if(mode==='menu'){if(e.code==='Escape')shut();return}if(mode==='study'){if(!e.repeat&&(map[e.code]||e.code==='Space'||e.code==='KeyE')){closeStudy();e.preventDefault()}return}if(mode!=='play')return;if(map[e.code])keys[map[e.code]]=1;else if(e.code==='Space'){jumpHold=true;jump()}else if(e.code==='KeyF')hold=true;else if(e.code==='KeyE')openStudy();else if(e.code==='Escape')pause();else if(e.code==='Enter')goField();else if(/^Digit[1-6]$/.test(e.code)&&!e.repeat)setPow(POW[e.code[5]-1].id);else return;e.preventDefault()});
addEventListener('keyup',e=>{if(map[e.code])keys[map[e.code]]=0;if(e.code==='Space')jumpHold=false;if(e.code==='KeyF')hold=false});
const letGo=()=>{for(const k in keys)keys[k]=0;hold=jumpHold=false;stick.x=stick.y=0;stick.id=null;look=null;$('stick').firstElementChild.style.transform=''};
addEventListener('blur',letGo);document.addEventListener('visibilitychange',()=>{if(document.hidden){letGo();pause();if(mode!=='title')save()}});
document.addEventListener('contextmenu',e=>e.preventDefault());
const st=$('stick');
const mv=e=>{if(e.pointerId!==stick.id)return;const r=st.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/46,y=(e.clientY-r.top-r.height/2)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick.x=x;stick.y=y;st.firstElementChild.style.transform=`translate(${x*46}px,${y*46}px)`};
st.addEventListener('pointerdown',e=>{stick.id=e.pointerId;st.setPointerCapture(e.pointerId);mv(e)});st.addEventListener('pointermove',mv);
const se=e=>{if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0;st.firstElementChild.style.transform=''}};st.addEventListener('pointerup',se);st.addEventListener('pointercancel',se);
const press=(id,on,off)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);on()});for(const t of['pointerup','pointercancel'])b.addEventListener(t,off)};
press('bHit',()=>hold=true,()=>hold=false);press('bJump',()=>{if(mode==='study')closeStudy();jumpHold=true;jump()},()=>jumpHold=false);
const cv=$('c');
cv.addEventListener('pointerdown',e=>{if(look)return;look={id:e.pointerId,x:e.clientX,y:e.clientY,m:0};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!look||look.id!==e.pointerId)return;const dx=e.clientX-look.x,dy=e.clientY-look.y;look.x=e.clientX;look.y=e.clientY;look.m+=Math.abs(dx)+Math.abs(dy);yaw-=dx*.0065;pitch=clamp(pitch+dy*.004,.05,1.100)});
const le=e=>{if(look&&look.id===e.pointerId){if(look.m<8&&e.type==='pointerup'&&e.pointerType==='mouse')attack();look=null}};cv.addEventListener('pointerup',le);cv.addEventListener('pointercancel',le);

// ---------- физика ----------
function block(o,r){
  if(F.on){const z0=F.i*FD.SEG,z1=z0+FD.SEG,foe=o!==P;o.x=clamp(o.x,FD.X-19+r,FD.X+19-r);o.z=clamp(o.z,z0+1.500+(foe?2:0),fight||foe?z1-2-r*.5:z1+14);if(!foe&&Math.abs(o.z-z1)<2.500)o.x=clamp(o.x,FD.X-5.500,FD.X+5.500);return}
  for(const[x,z,s]of solids){const dx=o.x-x,dz=o.z-z,l=Math.hypot(dx,dz),m=s+r;if(l<m&&l>.001){o.x=x+dx/l*m;o.z=z+dz/l*m}}
  for(const[x,z,w,d]of rects){const px=w+r-Math.abs(o.x-x),pz=d+r-Math.abs(o.z-z);if(px>0&&pz>0){if(px<pz)o.x+=Math.sign(o.x-x||1)*px;else o.z+=Math.sign(o.z-z||1)*pz}}
  o.x=clamp(o.x,-LIM,LIM);o.z=clamp(o.z,-LIM,LIM)}
const turn=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;

function play(dt){
  if(hatch){P.mov=0;return}
  let ix=stick.x+(keys.r||0)-(keys.l||0),iy=-stick.y+(keys.u||0)-(keys.d||0);const il=Math.hypot(ix,iy);if(il>1){ix/=il;iy/=il}const mov=Math.min(1,il);
  const sp=P.pw==='spark'?37:P.pw==='giant'?25:P.pw==='balloon'?17:22,SP=sp*(1+Math.min(.6,tl('run')*.02));
  const sn=Math.sin(yaw),cs=Math.cos(yaw),mx=sn*iy-cs*ix,mz=cs*iy+sn*ix;
  P.x+=(mx*SP+P.kx)*dt;P.z+=(mz*SP+P.kz)*dt;const f=Math.exp(-7*dt);P.kx*=f;P.kz*=f;
  if(mov>.1){if(P.punch<=0)P.dir=turn(P.dir,Math.atan2(mx,mz),1-Math.exp(-14*dt));P.walk+=dt*sp*.72/P.size}
  P.mov=mov;
  const bal=P.pw==='balloon'&&!P.slam;P.vy-=(bal?20:P.pw==='giant'?75:62)*dt;if(bal&&jumpHold&&P.y<14)P.vy=Math.min(9,P.vy+48*dt);if(bal)P.vy=Math.max(P.vy,-7);
  P.y+=P.vy*dt;if(P.y<=0){if(P.air&&(P.slam||P.pw==='giant')){const g=P.pw==='giant';shock(P.x,P.z,g?13:12,0xffffff);area(P.x,P.z,g?11:10,power()*(P.slam?3:1.800),30);shake=.7;snd(110,.35,'sawtooth',35,.12)}P.y=0;P.vy=0;P.air=false;P.slam=false}else P.air=true;
  if(P.hitFn&&(P.hitT-=dt)<=0){const f=P.hitFn;P.hitFn=null;f()}if((P.hitsT-=dt)<0&&P.hits){P.hits=0;$('combo').classList.remove('on')}
  block(P,.9);if(F.on&&!fight&&P.z>(F.i+1)*FD.SEG+5){F.i++;FD.advance(F.i);startWave()}step();P.cd-=dt;P.inv-=dt;P.bl-=dt;P.punch-=dt;if(hold)attack();
  if(P.pw){P.en-=POW.find(p=>p.id===P.pw).drain*dt;if(P.en<=0){P.en=0;P.pw=null;burst(P.x,P.y+3,P.z,0xffffff,8);cap('АТФ закончилась',1)}}else P.en=Math.min(maxEn(),P.en+6*dt);

  if(fight){qT-=dt;if(queue.length&&qT<=0&&foes.length<12){const t=queue.shift();let x,z,k=0;do{x=FD.X+rnd(-16,16);z=F.i*FD.SEG+rnd(14,50)}while(Math.hypot(x-P.x,z-P.z)<17&&k++<20);spawn(t,x,z);qT=.6}}
  for(let i=foes.length-1;i>=0;i--){const e=foes[i];if(e.dead){const k=Math.hypot(e.kx,e.kz)||1;fly.push({g:e.g,t:e.t===BOSS?1:.55,vx:e.kx/k*24,vz:e.kz/k*24,vy:e.t===BOSS?16:20,c:FOE[e.t].c,big:e.t===BOSS});foes.splice(i,1);continue}
    if(e.y>0||e.vy>0){e.vy-=60*dt;e.y=Math.max(0,e.y+e.vy*dt);if(!e.y)e.vy=0}
    e.age+=dt;e.born=Math.min(1,e.born+dt*3);e.cd-=dt;e.hit-=dt;e.ph+=dt*(e.t===1?16:9);
    const dx=P.x-e.x,dz=P.z-e.z,l=Math.hypot(dx,dz)||1;let a=Math.atan2(dx,dz);
    if(e.t===2)a+=Math.sin(e.ph*.5)*.9;
    let v=e.y>.5?0:e.sp;if(e.t===5&&l<18)v=l<11?-e.sp*.5:0;
    // рывок: сначала замах, потом бросок
    if(e.wu>0){e.wu-=dt;v=0;if(e.wu<=0){e.lu=.3;e.dir=a;snd(260,.15,'sawtooth',90,.03)}}else if(e.lu>0){e.lu-=dt;v=32;a=e.dir}else if(l<10+e.r&&l>e.r+2&&e.cd<=0&&e.t!==5&&Math.random()<dt*1.300)e.wu=.45;
    if(e.t===5||e.t===BOSS){e.fire-=dt;if(e.fire<=0&&l<42){e.fire=e.t===BOSS?2.600:2.900;const n=e.t===BOSS?2:0;for(let k=-n;k<=n;k++){const b=Math.atan2(dx,dz)+k*.3,g=mesh(SPH,M(0x8cf02a,{emissive:0x3d7a00}),e.x,3,e.z,.65,.65,.65);shots.push({g,vx:Math.sin(b)*19,vz:Math.cos(b)*19,t:2.600,d:e.dmg*.8})}snd(420,.2,'sine',150)}}
    e.dir=turn(e.dir,a,1-Math.exp(-6*dt));e.x+=(Math.sin(e.dir)*v+e.kx)*dt;e.z+=(Math.cos(e.dir)*v+e.kz)*dt;const q=Math.exp(-6*dt);e.kx*=q;e.kz*=q;
    for(const o of foes)if(o!==e){const ax=e.x-o.x,az=e.z-o.z,al=Math.hypot(ax,az),m=e.r+o.r;if(al<m&&al>.01){const s=(m-al)*.5*(e.t===BOSS?.1:1);e.x+=ax/al*s;e.z+=az/al*s}}
    block(e,e.r*.8);
    const pr=P.pw==='giant'?2.300:P.pw==='balloon'?2.700:P.pw==='phage'?3.500:1;
    if(l<e.r+pr+.3&&P.y<e.y+4*e.sc&&e.y<P.y+5*P.size){
      if(P.pw==='phage'&&e.cd<=0){harm(e,power()*1.200,0,0);heal(2);e.cd=.35;hurt(e.dmg*.5,0,0)}
      else if((P.pw==='rubber'||P.pw==='balloon')&&e.cd<=0){harm(e,power()*.7,-dx/l*34,-dz/l*34);e.cd=.5;snd(240,.18,'sine',620,.09)}
      else if(e.cd<=0){hurt(e.dmg,dx/l,dz/l);impact((P.x+e.x)/2,3,(P.z+e.z)/2,.8,0xff5a5a);e.cd=1.100}}
    if(!e.small&&e.t<5&&e.t<wave+1&&e.age>13)evolve(e)}
  if(fight&&!queue.length&&!foes.length&&mode==='play'&&F.on)endWave();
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
  let ll=1.520+w*.25,lr=ll,eL=-.12-mv*.9,eR=eL,kL=Math.max(0,Math.cos(P.walk))*1.150*mv,kR=Math.max(0,-Math.cos(P.walk))*1.150*mv,gL=P.sit?-1.570:P.air?.35:-s*.95,gR=P.sit?-1.570:P.air?-.35:s*.95,tw=0,lean=mv*.09,hop=0,out=0;
  if(P.sit){eL=eR=-.35;kL=kR=1.570}else if(P.air){eL=eR=-.3;kL=kR=.7}
  if(P.punch>0&&mode!=='title'){const u=1-P.punch/P.dur,st=clamp((u-.22)/.12,0,1),rc=clamp((u-.58)/.42,0,1),wd=clamp(u/.22,0,1)*(1-st),ex=st*(1-rc*rc);
    if(P.mv<2){const sh=-.8+wd*1.500-ex*.8,eb=-1.950*(1-ex)-.3*wd,L=P.mv===1,sg=L?-1:1;if(L){al=sh;eL=eb;ar=-.95;eR=-2.050;ll=lerp(ll,P.reach,ex);zl=0}else{ar=sh;eR=eb;al=-.95;eL=-2.050;lr=lerp(lr,P.reach,ex);zr=0}
      tw=sg*(-.65*wd+.7*ex);lean=.24*ex-.12*wd;gL=(L?-.7:.6)*ex;gR=(L?.6:-.7)*ex;kL=L?.5*ex:.2;kR=L?.2:.5*ex}
    else if(P.mv===2){const S3=q=>q*q*(3-2*q),e=S3(clamp(u/.4,0,1)),b2=S3(clamp(u/.36,0,1))*(1-S3(clamp((u-.62)/.38,0,1)));tw=-e*6.283;hop=b2*1.500;gR=-1.650*b2;kR=.9*(1-b2);gL=.2*b2;kL=.7*b2;al=ar=-.3;out=1.150*b2;eL=eR=-.5;lean=-.22*b2}
    else{const up=clamp(u/.32,0,1),dn=clamp((u-.42)/.14,0,1),r2=clamp((u-.75)/.25,0,1);hop=Math.sin(clamp(u/.56,0,1)*Math.PI)*4;al=ar=lerp(-3*up,-.75,dn)*(1-r2);eL=eR=-.7*up*(1-dn);zl=.12;zr=-.12;lean=(-.3*up*(1-dn)+.55*dn)*(1-r2);kL=kR=(1.300*up*(1-dn)+.9*dn)*(1-r2);gL=gR=(-.6*up*(1-dn)-.75*dn)*(1-r2)}
    if(out){zl=out;zr=-out}}
  hero.rotation.y=P.dir+tw;hero.rotation.x=lean;hero.position.y+=hop*P.size;H.head.rotation.y=P.mv<2?-tw*.7:0;H.torso.rotation.y=0;
  const kk=P.punch>0?1-Math.exp(-60*dt):1-Math.exp(-20*dt),ap=(p,x,z,e,l)=>{p.rotation.x=lerp(p.rotation.x,x,kk);p.rotation.z=lerp(p.rotation.z,z,kk);p.el.rotation.x=lerp(p.el.rotation.x,e,kk);p.len(l)};
  ap(H.aL,al,zl,eL,ll);ap(H.aR,ar,zr,eR,lr);ap(H.lL,gL,0,kL,1.520);ap(H.lR,gR,0,kR,1.520);
  if(S.reb>=2){H.coat.visible=b<.5;H.skirt[0].rotation.x=clamp(H.lR.rotation.x,-1.500,.6)*.6;H.skirt[1].rotation.x=clamp(H.lL.rotation.x,-1.500,.6)*.6}H.wings.forEach(g=>g.rotation.y=g.s*(.35+Math.sin(time*(P.air?14:4))*.35));
  const face=H.faces[fight&&mode==='play'?1:0];if(H.face.material.map!==face){H.face.material.map=face}
  blob.visible=P.pw==='phage';if(blob.visible){blob.scale.set(1+Math.sin(time*5)*.05,1+Math.cos(time*5)*.05,1+Math.sin(time*5+1)*.05);blob.pods.forEach((p,i)=>p.scale.setScalar(1.200+Math.sin(time*6+i*2)*.4))}
  orbit.visible=P.pw==='anti';orbit.rotation.y=time*2.500;
  if(P.pw==='spark'&&Math.random()<dt*22){const a=new T.Vector3(P.x+rnd(-1.500,1.500),P.y+rnd(1,5),P.z+rnd(-1.500,1.500));bolt(a,a.clone().add(new T.Vector3(rnd(-2,2),rnd(-2,2),rnd(-2,2))))}
  if(P.at)gym(dt);
  scenery(dt);petTick(dt);hatchTick(dt);
  for(const e of foes){const g=e.g,q=Math.abs(Math.sin(e.ph*.5));g.position.set(e.x+(e.wu>0?rnd(-.12,.12):0),e.y+(1.900+(e.t===BOSS?.8:0)+q*.7)*e.sc,e.z);g.rotation.y=e.dir;g.rotation.x=e.y>0?-e.y*.12:0;const z=e.sc*e.born*(1+(e.hit>0?.15:0)),sq=e.wu>0?.72:e.lu>0?1.150:e.hit>0?.8:1;g.scale.set(z*(1.080-q*.12)*(2-sq),z*(.9+q*.16)*sq,z*(1.080-q*.12)*(e.lu>0?1.350:2-sq));
    g.m.emissive.setHex(e.hit>0?0xffffff:e.wu>0?0xc01010:e.age>10&&e.t<5&&!e.small&&Math.floor(time*8)%2?0x777777:0);
    g.tail.forEach((o,i)=>{const n=i%8;o.position.x=Math.sin(e.ph*1.500-n*.8)*.12*n+o.k;o.position.y=Math.cos(e.ph*1.500-n*.8)*.12*n});
    g.seg.forEach((o,i)=>{o.position.x=i?Math.sin(e.ph-i*1.300)*.7:0;o.position.y=i?Math.cos(e.ph-i*1.300)*.35:0})}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t-=dt;if(p.wave){const q=1-p.t/.4;p.o.scale.setScalar(Math.max(.1,p.wave*q));p.o.material.opacity=clamp(1-q,0,1)}else{p.vy-=45*dt;p.o.position.x+=p.vx*dt;p.o.position.y=Math.max(.2,p.o.position.y+p.vy*dt);p.o.position.z+=p.vz*dt;p.o.rotation.x+=dt*9;p.o.scale.setScalar(p.s*clamp(p.t*3,0.01,1))}if(p.t<=0){scene.remove(p.o);if(p.wave){p.o.geometry.dispose();p.o.material.dispose()}parts.splice(i,1)}}
  for(let i=fly.length-1;i>=0;i--){const f=fly[i],g=f.g;f.t-=dt;f.vy-=50*dt;g.position.x+=f.vx*dt;g.position.y=Math.max(1,g.position.y+f.vy*dt);g.position.z+=f.vz*dt;g.rotation.x-=dt*16;g.rotation.z+=dt*9;g.m.emissive.setHex(0x888888);if(f.t<=0){burst(g.position.x,g.position.y,g.position.z,f.c,f.big?40:14);impact(g.position.x,g.position.y,g.position.z,f.big?3:1.200,f.c);if(f.big){shock(g.position.x,g.position.z,18,0xffffff);shake=.9;thump(.5,160)}else snd(300,.15,'square',60,.05);drop(g);fly.splice(i,1)}}
  for(let i=fxs.length-1;i>=0;i--){const f=fxs[i];f.t-=dt;const q=1-Math.max(0,f.t)/f.T;f.o.scale.setScalar(lerp(f.s0,f.s1,1-(1-q)*(1-q)));f.o.material.opacity=(1-q)*.85;if(f.spin)f.o.rotation.z+=f.spin*dt;if(f.t<=0){scene.remove(f.o);f.o.material.dispose();fxs.splice(i,1)}}
  for(let i=bolts.length-1;i>=0;i--){bolts[i].t-=dt;if(bolts[i].t<=0){scene.remove(bolts[i].o);bolts.splice(i,1)}}
  clouds.forEach((c,i)=>{c.position.x+=dt*(.6+i*.1);if(c.position.x>170)c.position.x=-170})}

function limbs(al,ar,ll,lr,zl=0,zr=-zl,eL=0,eR=0,kL=0,kR=0){H.aL.rotation.set(al,0,zl);H.aR.rotation.set(ar,0,zr);H.lL.rotation.x=ll;H.lR.rotation.x=lr;H.aL.el.rotation.x=eL;H.aR.el.rotation.x=eR;H.lL.el.rotation.x=kL;H.lR.el.rotation.x=kR}
function gym(){const t=time,s=Math.sin,G=GEAR;hero.rotation.x=0;H.torso.rotation.y=0;
  switch(P.at.id){
  case'run':{const a=s(t*13);P.y=.85+Math.abs(s(t*13))*.25;{const c=Math.cos(t*13);limbs(a*1.100,-a*1.100,-a*1.150,a*1.150,0,0,-1.500,-1.500,Math.max(.1,c)*1.500,Math.max(.1,-c)*1.500)}hero.rotation.x=.12;G.belt.offset.y=(t*2.600)%1;break}
  case'bag':{P.x=P.at.x-Math.sin(P.at.ry)*.6;const q=(t*2.600)%2,l=q<1,k=Math.sin(Math.min(1,(q%1)*1.600)*Math.PI);limbs(l?-.8-.8*k:-.9,l?-.9:-.8-.8*k,-.3,.35,0,0,l?-2*(1-k):-2,l?-2:-2*(1-k),.35,.2);H.aL.len(1.520+(l?k*.4:0));H.aR.len(1.520+(l?0:k*.4));hero.rotation.y=P.dir+(l?-1:1)*(k*.75-.2);hero.rotation.x=.12*k;G.bag.rotation.x=lerp(G.bag.rotation.x,-k*.2,.35);G.bag.rotation.z=s(t*5)*.05;break}
  case'bell':{const u=s(t*2.200)*.5+.5,a=-2.250-u*.89;limbs(a,a,-.12,.12);G.bell.position.set(0,4-Math.cos(a)*2,-Math.sin(a)*2);P.y=.35-(u<.15?.1:0);H.head.rotation.x=-.12*u;break}
  case'tramp':{const q=(t*.75)%1,h=4*q*(1-q);P.y=1.300+h*7.500;const f=Math.floor(t*.75)%3===2;hero.rotation.x=f?q*6.283:0;if(f){hero.position.y+=2.600*(1-Math.cos(q*6.283));hero.position.x-=Math.sin(P.at.ry)*Math.sin(q*6.283)*2.600}limbs(-2.700*h,-2.700*h,.25*h,-.25*h,.5*h);G.tramp.position.y=1.250-(h<.12?.45*(1-h/.12):0);break}
  case'pull':{const u=Math.pow(s(t*2)*.5+.5,1.500);P.y=2.200+u*1.150;limbs(-3.140,-3.140,.25+u*.25,.1+u*.35);H.aL.len(1.560-u*1.150);H.aR.len(1.560-u*1.150);H.head.rotation.x=-.2;break}
  case'bike':{const a=t*9;P.y=1.250;P.x=P.at.x-Math.sin(P.at.ry)*1.100;limbs(-1.250,-1.250,-1.150+s(a)*.45,-1.150-s(a)*.45,0,0,-.25,-.25,1.150+Math.cos(a)*.35,1.150-Math.cos(a)*.35);hero.rotation.x=.1;G.wheel.rotation.x=a;break}
  case'micro':P.y=0;limbs(-1.150+s(t*3)*.05,-1.150,0,0);H.head.rotation.x=.35;break;
  case'dna':P.y=0;limbs(-1.150+s(t*11)*.16,-1.150+s(t*11+2)*.16,0,0);H.head.rotation.x=.15;break;
  case'brain':P.y=2.600+s(t*1.800)*.4;limbs(-.5,-.5,-1.570,-1.570,.9);H.lL.rotation.x=H.lR.rotation.x=-1.450;H.lL.el.rotation.x=H.lR.el.rotation.x=1.700;H.aL.el.rotation.x=H.aR.el.rotation.x=-.9;hero.rotation.y=P.dir+s(t*.7)*.15}}
let bT=0;
// если кадров мало, картинка упрощается: сначала разрешение, потом тени
let slow=0,Q=0;
function tune3d(raw){if(raw>.5||document.hidden)return;slow=lerp(slow,raw>.03?1:0,.02);if(slow>.8&&Q<3){Q++;slow=0;W=0;if(Q===2){sun.shadow.mapSize.set(1024,1024);sun.shadow.map?.dispose();sun.shadow.map=null}if(Q===3)sun.castShadow=false}}
function scenery(dt){const G=GEAR;W3.fire.uniforms.t.value=time;FD.tick(time);ST.forEach(s=>s.lab.visible=mode!=='title'&&P.at!==s&&Math.hypot(cam.position.x-s.x,cam.position.z-s.z)>16);
  W3.eggs.forEach(e=>e.l.visible=mode!=='title'&&hatch?.o!==e&&Math.hypot(cam.position.x-e.x,cam.position.z-e.z)>18);
  W3.swirl.uniforms.t.value=time;W3.glows.forEach((g,i)=>g.material.opacity=.45+Math.sin(time*2.400+i)*.18);
  G.cells.forEach((c,i)=>{const a=time*.7+i*1.257;c.position.set(Math.cos(a)*4.200,7.200+Math.sin(time*1.500+i)*.6,Math.sin(a)*2.600-1);c.rotation.y=a});G.helix.rotation.y=time*1.200;G.brain.rotation.y=time*.8;G.brain.position.y=10.600+Math.sin(time*1.800)*.3;
  if(!P.at||P.at.id!=='bell')G.bell.position.set(0,4.900,-2.600);if(!P.at||P.at.id!=='bag')G.bag.rotation.x*=.95;
  const gift=!giftIn();W3.lid.rotation.x=lerp(W3.lid.rotation.x,gift?-1.150:0,.08);W3.chestHalo.visible=gift;wheelTick(dt);
  // стрелки ведут к парте, а потом к тренажёрам, которые ещё не пробовали
  const t=mode==='play'&&!fight&&!hatch?(F.on?{x:FD.X,z:(F.i+1)*FD.SEG+8}:S.k<40?ST[0]:S.best<1?{x:0,z:16}:ST.find(s=>S.tr[s.stat]===0&&lvl()>=s.need)):null,dx=t?t.x-P.x:0,dz=t?t.z-P.z:0,l=Math.hypot(dx,dz);
  W3.arrows.forEach((a,i)=>{const d=2.500+((i+time*1.200)%8)*3.400;a.visible=!!t&&d<l-3;if(a.visible){a.position.x=P.x+dx/l*d;a.position.z=P.z+dz/l*d;a.rotation.y=Math.atan2(dx,dz);a.material.opacity=Math.min(1,(d-2)/3,(29.700-d)/4)}});
  if((bT-=dt)<0){bT=mode==='title'?.2:1.5;ST.forEach(s=>s.lab.set(s.n,lvl()<s.need?'С уровня '+s.need+': '+STAT[s.stat][0].toLowerCase():does(s)));
    W3.chestLab.set('Подарок',giftIn()?'через '+Math.ceil(giftIn()/60e3)+' мин':'Забери!');W3.wheelLab.set('Колесо удачи',spinIn()?'через '+Math.ceil(spinIn()/60e3)+' мин':'Бесплатно!');
    const d={rec:[['Лучший этап',''+S.best],['Всего побед',short(S.won)],['Уровень',''+lvl()],['Знания',short(S.k)],['ДНК',short(S.dna)],['Возрождений',''+S.reb],['Мир',WORLD[S.world].n]],tr:Object.keys(S.tr).map(k=>[STAT[k][0],'ур. '+tl(k)])},j=JSON.stringify(d);if(j!==scenery.j){scenery.j=j;W3.boards.forEach(b=>b.draw(d))}}}

// приложение на айфоне ужимает страницу под вырез и верхнюю панель: рисуем сцену и под ними, кнопки остаются внутри
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1;let bx=0,bt=0,bb=0;
function bleed(w,h){bx=bt=bb=0;if(!IOS)return;const a=Math.max(screen.width,screen.height),b=Math.min(screen.width,screen.height),x=((w>h?a:b)-w)/2,y=(w>h?b:a)-h;if(x>=0&&x<=80&&y>=0&&y<=170){bx=Math.ceil(x);bt=Math.ceil(y);bb=y>0?Math.min(40,bt):0}}
const view=(w,h,dy)=>cam.setViewOffset(w,h,-bx,dy-bt,w+2*bx,h+bt+bb);
const eye=new T.Vector3(0,6,-10),tgt=new T.Vector3(),lk=new T.Vector3(0,4,-26);let W=0,Hh=0,offs='-',snap=false;
function camera(dt){
  const w=innerWidth,h=innerHeight,port=h>w;if(w!==W||h!==Hh){W=w;Hh=h;ren.setPixelRatio(Math.min(devicePixelRatio||1,[1.750,1.250,1,.8][Q]));bleed(w,h);ren.setSize(w+2*bx,h+bt+bb,false);Object.assign(cv.style,{left:-bx+'px',top:-bt+'px',width:`calc(100% + ${2*bx}px)`,height:`calc(100% + ${bt+bb}px)`});cam.aspect=w/h;cam.fov=port?74:62;cam.updateProjectionMatrix();offs='-'}
  let want=new T.Vector3(),k=1-Math.exp(-10*dt),o='';
  if(mode==='title'){const a=.35+Math.sin(time*.3)*.25;want.set(P.x+Math.sin(a)*8.500,4.200,P.z+Math.cos(a)*8.500);tgt.set(P.x,port?3.700:2.900,P.z);if(calm)k=1}
  else if(mode==='study'||mode==='menu'&&from==='study'){const A=P.at,a=A.ry+A.cam,D=A.id==='desk'?11.500:port?15:13;want.set(A.x+Math.sin(a)*D,A.id==='desk'?6.600:7.200,A.z+Math.cos(a)*D);tgt.set(A.x,(A.id==='desk'?3.900:4.600)+Math.max(0,P.y-1.500)*.35,A.z);o='p'}
  else{const D=(F.on?port?22:20:port?21:20)+(P.size-1)*9+(P.pw==='phage'||P.pw==='balloon'?3:0),c=Math.cos(pitch);tgt.set(P.x,P.y+4.400*P.size*.95,P.z);want.set(P.x-Math.sin(yaw)*c*D,tgt.y+Math.sin(pitch)*D,P.z-Math.cos(yaw)*c*D);if(F.on)want.x=clamp(want.x,FD.X-24,FD.X+24);else{want.x=clamp(want.x,-65,65);want.z=clamp(want.z,-60,65)}if(hatch){tgt.set(hatch.o.x,3.500,hatch.o.z);want.set(hatch.o.x,6,hatch.o.z-(port?15:12))}want.y=Math.max(1,want.y);o='h'}
  if(snap){snap=false;eye.copy(want);lk.copy(tgt)}
  if(kick>.05||cam.kd){kick*=Math.exp(-9*dt);cam.kd=kick>.05;cam.fov=(port?74:62)-(calm?0:kick);cam.updateProjectionMatrix()}
  eye.lerp(want,k);lk.lerp(tgt,mode==='play'?1-Math.exp(-18*dt):k);cam.position.copy(eye);if(shake>0&&!calm){shake-=dt;cam.position.x+=rnd(-1,1)*shake;cam.position.y+=rnd(-1,1)*shake}cam.lookAt(lk);
  if(o!==offs){offs=o;view(w,h,o==='p'?h*(port?.1:.13):o==='h'?h*(port?.09:.07):0)}
  SKY.position.copy(cam.position);if(snow.visible){snow.position.copy(cam.position);const a=snow.geometry.attributes.position;for(let i=1;i<a.array.length;i+=3){a.array[i]-=dt*11;if(a.array[i]<-32)a.array[i]+=64}a.needsUpdate=true}const cx=Math.round(P.x/2)*2,cz=Math.round(P.z/2)*2;sun.position.set(cx+34,60,cz-20);sun.target.position.set(cx,0,cz)}
const v3=new T.Vector3();
var last=performance.now(),hT=0,bgT=0,bgC='';
function frame(n){
  requestAnimationFrame(frame);const raw=(n-last)/1000;let dt=clamp(raw,0,.05);last=n;if(mode!=='title')tune3d(raw);if(slo>0){slo-=dt;dt*=.35}
  if(mode!=='pause'){time+=dt;if(hitStop>0)hitStop-=dt;else{if(mode==='play')play(dt);else if(mode==='study'||mode==='menu'&&from==='study')study(clamp(raw,0,.5));if(mode!=='menu'||from==='study')pose(dt)}camera(dt)}
  ren.render(scene,cam);
  for(const m of nums)if(m.t>0){m.t-=dt;m.p.y+=dt*4;v3.copy(m.p).project(cam);const on=v3.z<1&&m.t>0;m.b.style.opacity=on?Math.min(1,m.t*3):0;if(on)m.b.style.transform=`translate(${(v3.x+1)/2*(W+2*bx)-bx}px,${(1-v3.y)/2*(Hh+bt+bb)-bt}px) translate(-50%,-50%)`}
  if((bgT-=dt)<0){bgT=.5;const c='#'+skyU.a.value.getHexString();if(c!==bgC)document.documentElement.style.background=bgC=c}
  if((hT-=dt)<0&&(mode==='play'||mode==='study'||mode==='menu')){hT=.1;hud();if(tab==='gift'&&mode==='menu'){const w=giftIn(),t=w?clock(w):'Забрать';if($('do0').textContent!==t)w?txt('do0',t):fill()}}}

// ---------- старт ----------
document.fonts?.ready.then(()=>{scenery.j='';bT=0;ST.forEach(s=>s.lab.k='')});
dress();P.hp=maxHp();const old=S.k>0||S.wave>1||S.dna>0||S.reb>0;
$('bStart').disabled=false;$('bStart').textContent=old?'Продолжить':'Играть';$('bReset').hidden=!old;
function begin(){wakeAudio();$('title').hidden=true;$('hud').hidden=false;wave=ck();dress();petSync();home();P.hp=maxHp();P.en=maxEn();mode='play';hud();document.activeElement?.blur();
  if(S.k===0)info('Сначала за парту','Знания растут сами. Потом иди на поле битвы.',4)}
$('bStart').onclick=()=>{full(true);begin()};
$('bReset').onclick=()=>modal('Начать заново?','Обнулится всё: знания, питомцы, победы и облик.',[['Оставить','go',()=>{}],['Обнулить','soft',()=>{S=blank();save();mute();setWorld();begin()}]]);
window.claude?.hot?.snapshot?.(()=>S);
requestAnimationFrame(frame);
/*TEST*/
}
if(!T)$('bStart').textContent='Не загрузилась 3D-графика. Обнови страницу';
else if(window.claude?.hot?.ready)window.claude.hot.ready(start);else start(window.claude?.hot?.data);
}
