// Строит городок: пол с рельефом, дома, школу, тренажёры, портал, колесо, сундук и доски.
function makeWorld({T,scene,ren,M,rnd,POW,FOE,WORLD}){
const PI=Math.PI,solids=[],rects=[],LIM=63,anim=[],glows=[];
const stat=new T.Group(),town=new T.Group(),live=new T.Group();scene.add(stat,town,live);
let cur=stat;                                   // куда сейчас складываются детали
const SPH=new T.SphereGeometry(1,20,14),CYL=new T.CylinderGeometry(1,1,1,20);
function cv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}

// ---------- рельеф кубиков: карта цвета и карта нормалей ----------
const N=64,hgt=(x,y)=>{const d=Math.hypot(x-N/2,y-N/2);return Math.max(0,Math.min(1,(21-d)/3.5))};
const studTex=cv(N,N,g=>{const im=g.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const d=Math.hypot(x-N/2,y-N/2),v=d<17?255:d<22?238:d<27?205+(d-22)*7:240,i=(y*N+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}g.putImageData(im,0,0)});
const studNor=cv(N,N,g=>{const im=g.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=(hgt(x-1,y)-hgt(x+1,y))*1.5,dy=(hgt(x,y+1)-hgt(x,y-1))*-1.5,l=Math.hypot(dx,dy,1),i=(y*N+x)*4;im.data[i]=(dx/l*.5+.5)*255;im.data[i+1]=(-dy/l*.5+.5)*255;im.data[i+2]=(1/l*.5+.5)*255;im.data[i+3]=255}g.putImageData(im,0,0)});
studNor.colorSpace=T.NoColorSpace;for(const t of[studTex,studNor])t.wrapS=t.wrapT=T.RepeatWrapping;
const STUD=1.250,sm={};
const SM=(c,key=c)=>sm[key]||(sm[key]=new T.MeshStandardMaterial({color:c,map:studTex,normalMap:studNor,roughness:.5,envMapIntensity:.55}));

// ---------- геометрия ----------
const gc={};
function rbox(sx,sy,sz,r=.09){const k=[sx,sy,sz,r].join();if(gc[k])return gc[k];r=Math.min(r,sx*.45,sy*.45,sz*.45);
  const g=new T.BoxGeometry(sx,sy,sz,3,3,3),p=g.attributes.position,n=g.attributes.normal,h=[sx/2,sy/2,sz/2],v=[0,0,0];
  for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)],d=[0,0,0];let l=0;for(let a=0;a<3;a++){const s=Math.sign(q[a]),e=Math.abs(q[a])>h[a]*.9;v[a]=s*(h[a]-r);d[a]=e?s:0;l+=d[a]*d[a]}l=Math.sqrt(l);
    p.setXYZ(i,v[0]+d[0]/l*r,v[1]+d[1]/l*r,v[2]+d[2]/l*r);n.setXYZ(i,d[0]/l,d[1]/l,d[2]/l)}
  return gc[k]=g}
function mesh(g,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,par=cur,sh=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=sh;o.receiveShadow=true;par.add(o);return o}
const box=(c,x,y,z,sx,sy,sz,o)=>mesh(rbox(sx,sy,sz),typeof c==='number'?M(c,o):c,x,y,z);
const ball=(c,x,y,z,sx,sy,sz,o)=>mesh(SPH,M(c,o),x,y,z,sx,sy,sz);
const cyl=(c,x,y,z,r,h,o)=>mesh(CYL,M(c,o),x,y,z,r,h,r);
function rod(c,a,b,r,o){const p=new T.Vector3(...a),q=new T.Vector3(...b),m=mesh(CYL,M(c,o),0,0,0,r,p.distanceTo(q),r);m.position.copy(p).add(q).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize());return m}
function floor(m,x,z,w,d,y=.05){const g=new T.PlaneGeometry(w,d),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*Math.round(w/STUD),u.getY(i)*Math.round(d/STUD));const o=mesh(g,m,x,y,z,1,1,1,cur,false);o.rotation.x=-PI/2;return o}
function sbox(c,x,y,z,sx,sy,sz){const g=new T.BoxGeometry(sx,sy,sz),u=g.attributes.uv,S=[[sz,sy],[sz,sy],[sx,sz],[sx,sz],[sx,sy],[sx,sy]];for(let i=0;i<24;i++){const[a,b]=S[i>>2];u.setXY(i,u.getX(i)*Math.max(1,Math.round(a/STUD)),u.getY(i)*Math.max(1,Math.round(b/STUD)))}return mesh(g,typeof c==='number'?SM(c):c,x,y,z)}
const NEON=c=>({emissive:c,emissiveIntensity:.9,roughness:.4});

// ---------- свечение и подписи ----------
const radial=cv(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#fff');r.addColorStop(.35,'#ffffff70');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,128,128)});
const fade=cv(8,64,g=>{const r=g.createLinearGradient(0,0,0,64);r.addColorStop(0,'#fff0');r.addColorStop(1,'#ffffffb0');g.fillStyle=r;g.fillRect(0,0,8,64)});
const ADD={transparent:true,depthWrite:false,blending:T.AdditiveBlending};
function halo(c,x,y,z,s,par=live){const o=new T.Sprite(new T.SpriteMaterial({map:radial,color:c,...ADD,opacity:.55}));o.position.set(x,y,z);o.scale.setScalar(s);par.add(o);return o}
function aura(c,r,h,par){const o=new T.Mesh(new T.CylinderGeometry(r,r,h,32,1,true),new T.MeshBasicMaterial({map:fade,color:c,side:T.DoubleSide,...ADD}));o.position.y=h/2;par.add(o);glows.push(o);return o}
function label(t,sub,c='#fff',s=1){const o=new T.Sprite(new T.SpriteMaterial({depthWrite:false,transparent:true}));o.scale.set(12*s,3.750*s,1);o.renderOrder=5;
  o.set=(t,sub)=>{const k=t+sub;if(o.k===k)return;o.k=k;o.material.map?.dispose();o.material.map=cv(512,160,g=>{g.textAlign='center';g.lineJoin='round';const put=(t,y,f,c,w)=>{let z=f;do g.font=`900 ${z}px Montserrat,Arial`;while(g.measureText(t).width>480&&(z-=2)>10);g.lineWidth=w;g.strokeStyle='#10203f';g.strokeText(t,256,y);g.fillStyle=c;g.fillText(t,256,y)};put(t,70,58,c,14);if(sub)put(sub,128,38,'#ffe14a',10)});o.material.needsUpdate=true};o.set(t,sub);return o}

// ---------- земля ----------
const base=new T.Mesh(new T.CircleGeometry(230,48),new T.MeshStandardMaterial({color:0x4fbf4f,roughness:.95,envMapIntensity:.2}));base.rotation.x=-PI/2;base.position.y=-.06;base.receiveShadow=true;scene.add(base);
const path=SM(0x8e97ad,'path'),grass=SM(0x63cf2a,'grass'),grass2=SM(0x57bd24,'grass2');
floor(path,0,0,134,134,0);
const CURB=0x59617a;
function plot(x,z,w,d){floor(grass,x,z,w,d,.05);
  for(let i=0;i<w/5-1e-6;i++)for(let j=0;j<d/5-1e-6;j++)if((i+j)%2)floor(grass2,x-w/2+2.500+i*5,z-d/2+2.500+j*5,5,5,.07);
  for(const s of[-1,1]){box(CURB,x+s*w/2,.07,z,.6,.3,d+.6);box(CURB,x,.07,z+s*d/2,w+.6,.3,.6)}
  for(let i=0;i<w*d/45;i++)tuft(x+rnd(-w/2+1,w/2-1),z+rnd(-d/2+1,d/2-1))}
const LEAF=new T.ConeGeometry(.13,1,4);
function tuft(x,z){for(let i=0;i<4;i++){const o=mesh(LEAF,M(i%2?0x4fc21e:0x86e63c),x+rnd(-.3,.3),.45,z+rnd(-.3,.3),1,rnd(.7,1.200),1,cur,false);o.rotation.set(rnd(-.4,.4),0,rnd(-.4,.4))}
  if(Math.random()<.4){const c=[0xffffff,0xffd83a,0xff6fa8,0x9a7bff][Math.random()*4|0];mesh(CYL,M(0x3f9c22),x+.5,.45,z,.05,.9,.05,cur,false);mesh(SPH,M(c),x+.5,.95,z,.26,.13,.26,cur,false);mesh(SPH,M(0xffb400),x+.5,1.050,z,.11,.09,.11,cur,false)}}
for(const s of[-1,1]){plot(s*17.500,-13,20,15);plot(s*17.500,12.500,20,20);plot(s*17.500,40,20,20)}

// ---------- деревья, холмы, дома, забор ----------
const LV=[0x2fae3a,0x46c64a,0x24963a];
function tree(x,z,s=1,solid=true){cyl(0x8a5630,x,3.200*s,z,.8*s,6.400*s);cyl(0x74451f,x,.5*s,z,1.100*s,1*s);rod(0x8a5630,[x,5*s,z],[x+2*s,7.500*s,z+.6*s],.35*s);
  [[0,9.200,0,3.900],[2.600,8,1.200,2.600],[-2.500,8.200,-.8,2.800],[.6,7.800,-2.500,2.500],[-.6,8,2.500,2.400],[.5,11.600,.4,2.500]].forEach(([a,b,c,r],i)=>ball(LV[i%3],x+a*s,b*s,z+c*s,r*s,r*.88*s,r*s));if(solid)solids.push([x,z,1.200*s])}
const bush=(x,z,s=1)=>{ball(LV[0],x,.9*s,z,1.600*s,1.300*s,1.500*s);ball(LV[1],x+1.200*s,.8*s,z+.4,1.200*s,1*s,1.200*s);ball(LV[2],x-1.100*s,.7*s,z+.2,1.100*s,.9*s,1.100*s)};
[[-24,17],[24.500,18],[-24,46],[24.500,46]].forEach(([x,z])=>tree(x,z,rnd(.85,1)));
cur=town;
const roofG=(w,h,d)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return g},RG=roofG(23,9,20);
function house(x,z,c,roof,ry){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;town.add(g);const o=cur;cur=g;
  box(c,0,7,0,20,14,17);box(0xd9dfea,0,.6,0,20.600,1.200,17.600);mesh(RG,M(roof,{roughness:.8}),0,14,0);for(let i=0;i<4;i++)for(const s of[-1,1]){const b=box(roof-0x0a0a0a>0?roof-0x0a0a0a:roof,s*(9.800-i*2.700),15.300+i*2.150,0,3.300,.3,20.600);b.rotation.z=-s*.665}
  box(0xb5533c,6,20,-3,2.200,6,2.200);box(0xe9e4da,6,23.200,-3,2.700,.6,2.700);
  box(0xffffff,0,3.700,8.600,4.600,7.400,.4);box(0x3f6fd8,0,3.500,8.800,3.600,6.700,.4);ball(0xffd21f,1.200,3.500,9.100,.22,.22,.22,{metalness:.6,roughness:.25});box(0xc4ccda,0,.35,10.200,6,.7,3);
  for(const s of[-6.300,6.300]){box(0xffffff,s,7,8.600,4.700,4.900,.4);box(0x5fb6f5,s,7,8.750,3.900,4.100,.3,{roughness:.08,metalness:.3});box(0xffffff,s,7,8.950,.28,4.100,.2);box(0xffffff,s,7,8.950,3.900,.28,.2);box(0x9a5a30,s,4.100,9.200,4.600,.9,1.100);for(let i=0;i<4;i++)ball([0xff5d8a,0xffd83a,0xffffff][i%3],s-1.500+i,4.900,9.300,.45)}
  mesh(CYL,M(0xffffff),0,16.900,10.050,1.500,.2,1.500).rotation.x=PI/2;mesh(CYL,M(0x5fb6f5,{roughness:.1}),0,16.900,10.120,1.150,.2,1.150).rotation.x=PI/2;cur=o}
const HC=[0xf4f1ea,0xffe3b0,0xe7eefc,0xffd2cc,0xd9f2e3],RC=[0x5a6682,0xb8493a,0x3f7f8c,0x7a5298,0x4a5a8e];
for(let i=0;i<5;i++){house(-56+i*28,86,HC[i%5],RC[i%5],PI);house(-86,-42+i*27,HC[(i+2)%5],RC[(i+1)%5],PI/2);house(86,-42+i*27,HC[(i+3)%5],RC[(i+3)%5],-PI/2)}
for(let i=0;i<13;i++){const a=i/13*6.283,r=170,h=mesh(SPH,M(i%2?0x59b765:0x47a457,{roughness:1}),Math.cos(a)*r,-8,Math.sin(a)*r,rnd(42,58),rnd(30,50),rnd(38,50),town,false);h.receiveShadow=false}
for(let i=0;i<16;i++){const a=i/16*6.283+.2;tree(Math.cos(a)*113,Math.sin(a)*113,rnd(1.400,2),false)}
cur=stat;
const WOOD=[0xb06a38,0xa35f30,0xbd7743];
for(let i=0;i<54;i++){const t=-66.200+i*2.500,h=()=>rnd(8.200,9.400);let a=h();box(WOOD[i%3],t,a/2,66.500,2.300,a,.5);
  for(const s of[-1,1]){a=h();box(WOOD[(i+s+3)%3],s*66.500,a/2,t,.5,a,2.300)}if(Math.abs(t)>24){a=h();box(WOOD[i%3],t,a/2,-66.500,2.300,a,.5)}}
for(const y of[2.500,6.500]){box(0x86481f,0,y,66,133,.6,.5);for(const s of[-1,1])box(0x86481f,s*66,y,0,.5,.6,133)}
for(let i=0;i<14;i++)for(const s of[-1,1])if(i%2)bush(s*62.500,-56+i*8.500,rnd(.9,1.250));
function lamp(x,z){cyl(0x2f3850,x,.4,z,.8,.8);cyl(0x3b4664,x,4.500,z,.22,9);box(0x2f3850,x,9.200,z,1.700,.4,1.700);ball(0xfff2b8,x,8.300,z,.7,.8,.7,NEON(0xffd98a));halo(0xffe2a0,x,8.300,z,5);solids.push([x,z,.5])}
for(const s of[-1,1])for(const z of[-3,25.500])lamp(s*5.500,z);
function bench(x,z,ry){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;stat.add(g);cur=g;for(let i=0;i<3;i++)box(0xc98243,0,1.700,-.7+i*.7,6,.25,.6);for(let i=0;i<2;i++)box(0xc98243,0,2.700+i*.8,-1.200,6,.6,.25);for(const s of[-2.500,2.500]){box(0x39435c,s,.85,0,.35,1.700,2);box(0x39435c,s,2.700,-1.350,.35,2,.25)}cur=stat;solids.push([x,z,1.800])}
bench(-9,7,PI/2);bench(9,7,-PI/2);bench(-9,37,PI/2);bench(9,37,-PI/2);

// ---------- школа ----------
const DESK={x:0,z:-46};
for(let i=0;i<22;i++)box([0xcf9558,0xc68a4d,0xd9a066][i%3],-21+i*2,.12,-48.500,1.960,.24,27);
sbox(0x2158cf,0,8,-62,44,16,1);box(0xf7e3bd,0,2.700,-61.400,44,5.400,.5);box(0xffffff,0,5.500,-61.300,44,.35,.6);
for(const s of[-1,1]){sbox(0xf7deb0,s*22,2.500,-49,1,5,26);sbox(0x2158cf,s*22,10,-57,1,10,10);box(0xffffff,s*22,5.150,-49,1.400,.4,26.200);rects.push([s*22,-49,.9,13.300]);
  // шкаф с книгами
  const x=s*17;box(0x8a5a30,x,5,-60.300,6.600,10,1.800);for(let r=0;r<4;r++){box(0x5f3a1b,x,1.700+r*2.350,-59.600,5.900,1.950,.8);for(let i=0;i<9;i++){const h=rnd(1.200,1.700);box([0xf03e56,0x2f82f0,0x31c063,0xffc31f,0x9a55f0,0xffffff][Math.random()*6|0],x-2.500+i*.62,.8+r*2.350+h/2,-59.300,.52,h,1)}}rects.push([x,-60.300,3.400,1])}
rects.push([0,-62.500,23,1.200]);sbox(0xffffff,0,16.400,-62,45.500,1,2);
const board=mesh(new T.PlaneGeometry(22,8),new T.MeshStandardMaterial({map:cv(1024,372,(g,w,h)=>{
  g.fillStyle='#17553d';g.fillRect(0,0,w,h);for(let i=0;i<60;i++){g.fillStyle='#ffffff08';g.fillRect(rnd(0,w),rnd(0,h),rnd(60,260),rnd(4,22))}
  g.strokeStyle='#fff';g.fillStyle='#fff';g.lineWidth=5;g.font='800 60px Montserrat,Arial';g.fillText('Биология',40,80);g.font='600 34px Montserrat,Arial';
  g.beginPath();g.ellipse(250,230,165,95,0,0,7);g.stroke();g.beginPath();g.arc(225,225,38,0,7);g.stroke();g.fillText('ядро',188,300);
  g.beginPath();g.ellipse(335,205,40,18,.4,0,7);g.stroke();g.fillText('клетка',470,240);g.beginPath();g.moveTo(460,230);g.lineTo(420,230);g.stroke();
  for(const p of[0,PI]){g.beginPath();for(let x=0;x<=330;x+=6)g.lineTo(640+x,190+Math.sin(x/34+p)*70);g.stroke()}
  for(let x=20;x<330;x+=26){const s=Math.sin(x/34)*70;g.beginPath();g.moveTo(640+x,190+s);g.lineTo(640+x,190-s);g.stroke()}g.fillText('ДНК',770,320)}),roughness:.9,envMapIntensity:.2}),0,9.500,-61.150,1,1,1,live,false);
box(0x9a6433,0,5.300,-60.900,23,.5,1.200);box(0x9a6433,0,13.700,-61.200,23,.6,.7);for(const s of[-1,1])box(0x9a6433,s*11.300,9.500,-61.200,.6,8.900,.7);box(0xffffff,-6,5.680,-60.700,1,.25,.25);box(0xff8a8a,-4,5.680,-60.700,.8,.25,.25);
// часы и глобус
mesh(CYL,M(0xffffff),0,15,-61.300,1.050,.3,1.050).rotation.x=PI/2;mesh(new T.TorusGeometry(1.050,.14,8,24),M(0xffc31f),0,15,-61.100);box(0x111111,0,15.300,-61.050,.12,.7,.1);box(0x111111,.25,15,-61.050,.6,.12,.1);
box(0xa8692f,0,3,-57.500,9,.4,3);for(const a of[-4,4])box(0x8a5426,a,1.500,-57.500,.5,3,2.600);rects.push([0,-57.500,4.600,1.600]);cyl(0x8a5426,3,3.300,-57.500,.6,.3);ball(0x3fa9f5,3,4.500,-57.500,1);ball(0x4bd05f,3.250,4.700,-57.050,.62,.5,.62);box(0xf03e56,-2.600,3.400,-57.500,1.600,.4,1.200);box(0x2f82f0,-2.500,3.750,-57.500,1.500,.35,1.150);
function desk(x,z,main){const c=main?0xffc21a:0xc58446;box(c,x,3,z-2.300,5,.4,2.600);for(const a of[-2.200,2.200])for(const b of[-3.300,-1.300])cyl(0x4a5268,x+a,1.500,z+b,.15,3,{metalness:.6,roughness:.35});
  box(0x2d63d8,x,1.850,z+.2,2.400,.3,2.200);box(0x2d63d8,x,3.400,z+1.350,2.400,2.200,.3);for(const a of[-1,1])for(const b of[-.7,1.200])cyl(0x4a5268,x+a,.9,z+b,.1,1.800);
  box(0xffffff,x-.6,3.260,z-2.400,1.600,.1,1.500);box(0xffffff,x+.9,3.300,z-2.300,1.100,.18,1.500);box(0x2fae5e,x+.9,3.420,z-2.300,1.150,.08,1.550);rod(0xffb01f,[x-2,3.280,z-2.900],[x-1.700,3.280,z-1.900],.06);
  solids.push([x,z-1,main?1.500:2.400])}
desk(0,DESK.z,true);[[-12,-42],[12,-42],[-12,-51],[12,-51]].forEach(a=>desk(...a));

// ---------- тренажёры ----------
// stat: какой навык растёт, m — множитель, need — уровень героя, cam — поворот камеры, out — куда выйти
const ST=[
 {id:'desk',n:'Парта',stat:'kn',m:1,need:1,x:0,z:DESK.z+.1,ry:PI,cam:-.28,out:-5.500,ic:'book',c:0xffd21f},
 {id:'run',n:'Беговая дорожка',stat:'run',m:1,need:1,x:-50,z:-26,ry:PI/2,cam:1,ic:'shoe',c:0x25c9ff,f:'Когда бежишь, сердце бьётся чаще и быстрее разносит кислород к мышцам.'},
 {id:'bag',n:'Боксёрская груша',stat:'hit',m:1,need:1,x:-50,z:-9,ry:PI/2,cam:1.450,ic:'fist',c:0xff3b4e,f:'От нагрузки в мышцах появляются микротравмы. Когда они заживают, мышца становится сильнее.'},
 {id:'bell',n:'Штанга',stat:'hp',m:1,need:1,x:-50,z:8,ry:PI/2,cam:.35,ic:'heart',c:0xffb31a,f:'Силовые упражнения укрепляют не только мышцы, но и кости.'},
 {id:'tramp',n:'Батут',stat:'jump',m:1,need:1,x:-50,z:25,ry:PI/2,cam:.35,ic:'up',c:0xb04dff,f:'Равновесие помогает держать вестибулярный аппарат. Он спрятан во внутреннем ухе.'},
 {id:'pull',n:'Турник',stat:'def',m:1,need:2,x:-50,z:42,ry:PI/2,cam:.35,ic:'shield',c:0x3ddc5a,f:'Подтягиваться помогают широчайшие мышцы спины и бицепсы.'},
 {id:'bike',n:'Велотренажёр',stat:'en',m:1,need:2,x:50,z:-26,ry:-PI/2,cam:-.95,ic:'bolt',c:0xffe02e,f:'Мышцы тратят АТФ, а митохондрии всё время делают новый.'},
 {id:'micro',n:'Микроскоп',stat:'kn',m:2,need:5,x:50,z:-9,ry:-PI/2,cam:-.45,ic:'book',c:0x35e0c8,f:'Клетки открыл Роберт Гук в 1665 году: он разглядывал пробку в микроскоп.'},
 {id:'dna',n:'ДНК-машина',stat:'dna',m:.5,need:3,x:50,z:8,ry:-PI/2,cam:-.4,ic:'dna',c:0x46f08a,f:'Если вытянуть ДНК из одной клетки человека, получится нить около двух метров.'},
 {id:'brain',n:'Нейрокапсула',stat:'kn',m:5,need:12,x:50,z:25,ry:-PI/2,cam:-.3,ic:'book',c:0xff5fd0,f:'В мозге человека около 86 миллиардов нейронов.'}];
const FL={run:0x2a3350,bag:0xc22f3c,bell:0xd69a55,tramp:0x2f7be8,pull:0x35a852,bike:0x3a3f58,micro:0xe8eef8,dna:0x20405a,brain:0x4a2380};
const parts={};
function frame(x,z,ry,f){const g=new T.Group(),d=new T.Group();for(const o of[g,d]){o.position.set(x,0,z);o.rotation.y=ry}stat.add(g);live.add(d);cur=g;f(d);cur=stat;return d}
const toW=(s,a,b)=>[s.x+Math.cos(s.ry)*a+Math.sin(s.ry)*b,s.z-Math.sin(s.ry)*a+Math.cos(s.ry)*b];
function court(s){const c=FL[s.id];floor(SM(c),0,0,15,20,.09);const hex=s.c;
  for(const a of[-7.500,7.500])box(hex,a,.12,0,.4,.24,20,NEON(hex));for(const b of[-10,10])box(hex,0,.12,b,15,.24,.4,NEON(hex));
  mesh(new T.RingGeometry(3.700,4,40),M(0xffffff,{emissive:0x777777,side:T.DoubleSide}),0,.13,0,1,1,1,cur,false).rotation.x=-PI/2;
  const fc=s.id==='run'||s.id==='bike'||s.id==='dna'||s.id==='brain'?0x232a44:0x9c5a2c;
  for(const a of[-7.900,7.900]){for(let i=0;i<4;i++){box(fc,a,1.700,-9.500+i*4,.7,3.400,.7);box(hex,a,3.550,-9.500+i*4,.8,.3,.8,NEON(hex))}for(const y of[1.200,2.500])box(fc,a,y,-3.500,.35,.7,12.500);const[w,v]=toW(s,a,-3.500);rects.push([w,v,6.300,.4])}
  for(let i=0;i<5;i++)box(fc,-7+i*3.500,1.700,-10,.7,3.400,.7);for(const y of[1.200,2.500])box(fc,0,y,-10,15,.7,.35)}
const STEEL={metalness:.75,roughness:.25};
for(const s of ST){
 if(s.id==='desk'){s.g=new T.Group();s.g.position.set(s.x,0,s.z);live.add(s.g)}
 else s.g=frame(s.x,s.z,s.ry,d=>{court(s);const g=cur;
  if(s.id==='run'){box(0x151a2b,0,.45,0,4,.7,8);for(const a of[-1.900,1.900]){box(s.c,a,.95,0,.35,.35,8,NEON(s.c));rod(0xcfd6e6,[a,.8,3.400],[a,4,4],.14,STEEL);rod(0xcfd6e6,[a,4,4],[a,3.600,1.500],.13,STEEL)}
    box(0x20283f,0,4.050,4,4.200,1.100,.4);box(s.c,0,4.050,3.750,3,.7,.1,NEON(s.c));
    const t=cv(64,64,g=>{g.fillStyle='#30384f';g.fillRect(0,0,64,64);g.fillStyle='#4d5878';g.fillRect(0,0,64,10);g.fillStyle='#25c9ff';g.fillRect(28,20,8,30)});t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,4);parts.belt=t;const b=mesh(new T.PlaneGeometry(3.400,7.800),new T.MeshStandardMaterial({map:t,roughness:.7}),0,.83,0,1,1,1,d,false);b.rotation.x=-PI/2}
  if(s.id==='bag'){for(const a of[-3.200,3.200]){box(0x2a324c,a,4.800,2.600,.6,9.600,.6);box(0x2a324c,a,.35,2.600,1.200,.5,4)}box(0x2a324c,0,9.500,2.600,7,.6,.6);
    const p=parts.bag=new T.Group();p.position.set(0,9.200,2.600);d.add(p);const o=cur;cur=p;rod(0xcfd6e6,[0,0,0],[0,-2,0],.08,STEEL);mesh(new T.CapsuleGeometry(1.150,3,8,20),M(0xd8243a,{roughness:.35}),0,-4.500,0);for(const y of[-3.300,-5.700])cyl(0xffffff,0,y,0,1.180,.35);cur=o}
  if(s.id==='bell'){box(0x1c2236,0,.2,0,9,.3,6);for(const a of[-3.800,3.800]){box(0x2a324c,a,2.200,-2.600,.5,4.400,.5);box(s.c,a,4.500,-2.600,.6,.3,.9,NEON(s.c))}for(let i=0;i<3;i++)mesh(CYL,M([0xf03e56,0x2f82f0,0x31c063][i],{roughness:.35}),-5.600,1.300,-6+i*1.200,1.300-i*.2,.4,1.300-i*.2).rotation.x=PI/2;
    const p=parts.bell=new T.Group();p.position.y=6;d.add(p);const o=cur;cur=p;rod(0xe2e7f2,[-4.300,0,0],[4.300,0,0],.12,STEEL);for(const k of[-1,1])[[2.900,1.500,0xf03e56],[3.350,1.250,0x2f82f0],[3.750,.95,0xffc31f]].forEach(([a,r,c])=>{const m=mesh(CYL,M(c,{roughness:.3}),k*a,0,0,r,.36,r);m.rotation.z=PI/2});cur=o}
  if(s.id==='tramp'){mesh(new T.TorusGeometry(4.300,.38,12,40),M(0xffc31f,{roughness:.35}),0,1.300,0).rotation.x=PI/2;for(let i=0;i<8;i++){const a=i*PI/4;cyl(0xcfd6e6,Math.cos(a)*4.300,.65,Math.sin(a)*4.300,.14,1.300,STEEL)}
    parts.tramp=mesh(new T.CylinderGeometry(4,4,.12,36),M(0x1a2036,{roughness:.6}),0,1.250,0,1,1,1,d);mesh(new T.RingGeometry(1.200,1.600,30),M(0xb04dff,{...NEON(0xb04dff),side:T.DoubleSide}),0,.12,0,1,1,1,parts.tramp,false).rotation.x=-PI/2}
  if(s.id==='pull'){for(const a of[-3,3]){box(0xe8632a,a,4.600,0,.6,9.200,.6);box(0x2a324c,a,.3,0,1.400,.5,4.500);rod(0xe8632a,[a,3,0],[a,.4,2],.15)}rod(0xe2e7f2,[-3,8.450,0],[3,8.450,0],.15,STEEL);box(0x2f82f0,0,.35,0,4.500,.4,4.500)}
  if(s.id==='bike'){box(0x20283f,0,.35,0,1.200,.5,6.500);for(const b of[-3,3])box(0x20283f,0,.35,b,3.600,.5,.8);rod(s.c,[0,.6,-1.200],[0,3,-1.300],.24);box(0x151a2b,0,3.050,-1.200,1.700,.4,2);rod(s.c,[0,1,2],[0,4.700,2.600],.24);rod(s.c,[0,1.400,-1.200],[0,2,2],.24);rod(0x151a2b,[-1.500,4.800,2.300],[1.500,4.800,2.300],.16);box(0x20283f,0,5.300,2.800,1.700,1,.3);
    const p=parts.wheel=new T.Group();p.position.set(0,1.900,3);d.add(p);const o=cur;cur=p;mesh(new T.TorusGeometry(1.400,.2,10,30),M(0x2a324c,STEEL),0,0,0).rotation.y=PI/2;for(let i=0;i<6;i++){const a=i*PI/3;rod(s.c,[0,0,0],[0,Math.cos(a)*1.350,Math.sin(a)*1.350],.08,NEON(s.c))}cur=o}
  if(s.id==='micro'){box(0xffffff,0,2.900,2.600,7,.4,3);for(const a of[-3,3])box(0xb9c6dc,a,1.450,2.600,.4,2.900,2.600);box(0x2d63d8,0,3.300,3,2.200,.4,2);rod(0xe9eef8,[.9,3.400,3.600],[.9,6,3.600],.25);box(0x2d63d8,.2,4.100,2.900,1.800,.2,1.500);rod(0xe9eef8,[0,4.600,2.900],[0,6.400,2.300],.4);rod(0x1a2036,[0,6.400,2.300],[0,7,2.050],.28);rod(0xe9eef8,[.9,5.900,3.600],[0,5.500,2.700],.2);
    for(const[a,c]of[[-2.600,0xf04fa0],[-1.900,0x35e0c8],[2.500,0xffc31f]]){cyl(c,a,3.700,2.400,.28,1.200,{transparent:true,opacity:.75,roughness:.1});cyl(0xffffff,a,4.350,2.400,.33,.14)}
    parts.cells=[0,1,2,3,4].map(i=>{const o=new T.Group();d.add(o);const c=[0xf04fa0,0x35e0c8,0xffc31f,0x9a55f0,0xff8a1f][i];mesh(SPH,new T.MeshStandardMaterial({color:c,transparent:true,opacity:.45,roughness:.1,depthWrite:false}),0,0,0,.9,.75,.9,o,false);mesh(SPH,M(c,NEON(c)),.1,0,0,.35,.35,.35,o,false);return o})}
  if(s.id==='dna'){cyl(0x2a324c,0,.6,-5,3.200,1.200);cyl(0x2a324c,0,10.600,-5,3.200,1);cyl(s.c,0,1.300,-5,3,.2,NEON(s.c));cyl(s.c,0,10,-5,3,.2,NEON(s.c));mesh(CYL,new T.MeshStandardMaterial({color:0xbffff0,transparent:true,opacity:.18,roughness:.05,depthWrite:false}),0,5.700,-5,2.800,8.600,2.800,d,false);
    const p=parts.helix=new T.Group();p.position.set(0,5.700,-5);d.add(p);const o=cur;cur=p;for(let i=0;i<16;i++){const a=i*.5,y=-3.700+i*.49,x=Math.cos(a)*1.600,z=Math.sin(a)*1.600;ball(0x2f9bff,x,y,z,.36,.36,.36,NEON(0x1a5fb0));ball(0xff4d8d,-x,y,-z,.36,.36,.36,NEON(0xa01850));rod(0xffffff,[x,y,z],[-x,y,-z],.09)}cur=o;
    box(0x2a324c,0,1.500,2.500,4.400,3,1.200);const k=box(0x151a2b,0,3.300,2.300,4.600,.4,2);k.rotation.x=.25;for(let i=0;i<5;i++)ball([0xf03e56,0xffc31f,0x46f08a,0x2f82f0,0xffffff][i],-1.600+i*.8,3.600,2.200,.25,.16,.25,NEON([0x801020,0x806000,0x108040,0x104080,0x666666][i]))}
  if(s.id==='brain'){cyl(0x2a1650,0,.5,0,3.200,1);cyl(s.c,0,1.030,0,2.800,.12,NEON(s.c));for(const a of[-1,1])for(const b of[-1,1]){rod(0x3c2470,[a*4.200,0,b*4.200],[a*4.600,7,b*4.600],.35);rod(0x3c2470,[a*4.600,7,b*4.600],[a*2.200,10,b*2.200],.35);ball(s.c,a*2.200,10,b*2.200,.55,.55,.55,NEON(s.c))}
    const p=parts.brain=new T.Group();p.position.y=10.600;d.add(p);const bm=new T.MeshStandardMaterial({color:0xff9fdc,emissive:0xd0308f,emissiveIntensity:.5,roughness:.3});for(let i=0;i<18;i++){const a=i*2.400,y=1-2*(i+.5)/18,r=Math.sqrt(1-y*y);mesh(SPH,bm,Math.cos(a)*r*1.500+(Math.cos(a)>0?.15:-.15),y*.95,Math.sin(a)*r*1.700,.6,.55,.6,p,false)}parts.brainHalo=halo(s.c,0,10.600,0,9,d)}
  if(s.id!=='pull'&&s.id!=='bell')solids.push([s.x,s.z,1.600])});
 aura(s.c,4,3.200,s.g);halo(s.c,0,.6,0,8,s.g).material.opacity=.28;s.lab=label(s.n,'',"#fff",1);s.lab.position.set(0,s.id==='desk'?10.500:12.800,0);s.g.add(s.lab)}

// ---------- портал, магазин, сундук, колесо ----------
const PADS=[];
const swirl=new T.ShaderMaterial({uniforms:{t:{value:0}},side:T.DoubleSide,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform float t;varying vec2 v;void main(){float r=length(v),a=atan(v.y,v.x);float s=sin(a*3.+r*7.-t*2.2)*.5+.5;s=pow(s,5.)*smoothstep(1.4,.1,r);vec3 c=mix(vec3(.93,.22,.95),vec3(.30,.03,.62),clamp(r*.85,0.,1.));c+=vec3(1.,.85,1.)*s+vec3(1.,.8,1.)*smoothstep(.28,.0,r);vec2 g=fract(v*4.+vec2(0.,t*.25))-.5;c+=smoothstep(.07,.0,length(g))*step(.6,fract(sin(dot(floor(v*4.+vec2(0.,t*.25)),vec2(12.9,78.2)))*43758.5));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'});
{const x=50,z=43;const d=frame(x,z,-PI/2,d=>{for(const a of[-6.500,6.500])sbox(0xa33bff,a,6.500,0,2.500,13,2.500);sbox(0xa33bff,0,13.500,0,15.500,2.500,2.500);sbox(0x7c22d0,0,.5,0,17,1,5);for(const a of[-8,8])ball(0xffd0ff,a,1.700,2,.7,.7,.7,NEON(0xb040ff));mesh(new T.PlaneGeometry(10.500,11.800),swirl,0,6.700,0,1,1,1,d,false)});halo(0xc050ff,0,6.700,1.500,24,d);const l=label('Миры','Войди в портал','#ff9bff',1.300);l.position.set(0,17.500,0);d.add(l);PADS.push({x:x-3,z,r:4.500,tab:'world'});rects.push([x+1.500,z,1,8.500])}
{const x=15,z=54.500;frame(x,z,PI,d=>{box(0xb06a38,0,2,0,9,4,3);box(0xd99a58,0,4.150,0,9.600,.4,3.600);for(const a of[-4.500,4.500])for(const b of[-1.400,1.400])cyl(0x8a5426,a,5,b,.25,10);for(let i=0;i<8;i++){const m=box(i%2?0xffffff:0xf0245c,-4.550+i*1.300,10.300,0,1.300,.35,5.500);m.rotation.x=.22;ball(i%2?0xffffff:0xf0245c,-4.550+i*1.300,9.650,2.700,.65,.5,.2)}
  [[-3,0xf03e56],[-1.500,0x46f08a],[0,0xffc31f],[1.500,0x2f82f0],[3,0xb04dff]].forEach(([a,c])=>{cyl(c,a,5,.3,.4,1.100,{roughness:.1,transparent:true,opacity:.85});cyl(0xffffff,a,5.650,.3,.25,.3);box(0xffffff,a,2.200,1.550,1,1.200,.15);ball(c,a,2.200,1.680,.32)});const l=label('Магазин','Улучшения за ДНК','#ff9bb8',1.150);l.position.set(0,13.500,0);d.add(l)});rects.push([x,z,5,2]);PADS.push({x,z:z-5,r:2.800,tab:'shop'})}
let lid,chestHalo,chestLab;
{const x=-15,z=54;const d=frame(x,z,PI,d=>{box(0x2450c8,0,1.500,0,5.500,2.600,3.600);for(const a of[-2.750,0,2.750])box(0xffc31f,a,1.550,0,.6,2.900,3.900,{metalness:.5,roughness:.25});for(const y of[.25,2.850])box(0xffc31f,0,y,0,5.900,.45,3.900,{metalness:.5,roughness:.25});ball(0xffe680,0,2.900,0,2.300,.7,1.400,NEON(0xffb000));for(let i=0;i<9;i++)ball(i%3?0xffd23a:0x46f08a,rnd(-2,2),3.250,rnd(-1,1),.4,.3,.4,{metalness:.4,roughness:.2});
  lid=new T.Group();lid.position.set(0,2.950,-1.800);d.add(lid);const o=cur;cur=lid;box(0x2450c8,0,.7,1.800,5.500,1.300,3.600);for(const a of[-2.750,0,2.750])box(0xffc31f,a,.75,1.800,.6,1.600,3.900,{metalness:.5,roughness:.25});cur=o});chestHalo=halo(0xffd23a,0,3,0,13,d);chestLab=label('Подарок','','#ffe14a',1.100);chestLab.position.set(0,9,0);d.add(chestLab);solids.push([x,z,2.900]);PADS.push({x,z:z-4.500,r:2.600,tab:'gift'})}
const PRIZE=[['+10 ДНК','dna',10,'#ff4a5e'],['+30 знаний','k',30,'#ffb01f'],['+20 ДНК','dna',20,'#46cf5c'],['+60 знаний','k',60,'#28b8f0'],['+15 ДНК','dna',15,'#9a55f0'],['+40 знаний','k',40,'#ff6fb8'],['+50 ДНК','dna',50,'#ffd83a'],['+100 знаний','k',100,'#2f6fe8']];
let wheel,wheelLab;
{const x=0,z=60;const d=frame(x,z,PI,d=>{cyl(0x7c4fc0,0,.5,0,4.500,1);cyl(0xffc31f,0,1.050,0,4,.2,NEON(0xb07000));for(const a of[-1.500,1.500])rod(0x7c4fc0,[a*2,1,-.8],[a*.4,8.500,-.8],.45);
  mesh(new T.TorusGeometry(6.200,.5,12,48),M(0x8a4be0,{roughness:.3}),0,8.500,0);for(let i=0;i<16;i++){const a=i*PI/8;ball(0xfff2a0,Math.cos(a)*6.200,8.500+Math.sin(a)*6.200,.5,.24,.24,.24,NEON(0xffc31f))}
  wheel=mesh(new T.CircleGeometry(6,48),new T.MeshStandardMaterial({roughness:.4,map:cv(1024,1024,g=>{g.translate(512,512);PRIZE.forEach((p,i)=>{g.save();g.rotate(i*PI/4);g.fillStyle=p[3];g.beginPath();g.moveTo(0,0);g.arc(0,0,512,-PI/8-PI/2,PI/8-PI/2);g.fill();g.strokeStyle='#fff';g.lineWidth=8;g.stroke();g.fillStyle='#fff';g.strokeStyle='#10203f';g.lineWidth=12;g.lineJoin='round';g.textAlign='center';const[a,b]=p[0].split(' ');g.font='900 84px Montserrat,Arial';g.strokeText(a,0,-370);g.fillText(a,0,-370);g.font='900 46px Montserrat,Arial';g.strokeText(b,0,-310);g.fillText(b,0,-310);g.restore()})})}),0,8.500,.3,1,1,1,d,false);
  mesh(SPH,M(0xffffff),0,8.500,.4,1,1,.5);const c=mesh(new T.ConeGeometry(.8,1.800,4),M(0xffe14a,NEON(0xc08000)),0,14.900,.6);c.rotation.x=PI});wheelLab=label('Колесо удачи','','#ffe14a',1.200);wheelLab.position.set(0,18.300,0);d.add(wheelLab);solids.push([x,z+1,4]);PADS.push({x,z:z-7,r:2.800,wheel:true})}
for(const p of PADS)if(p.tab!=='world'){const g=new T.Group();g.position.set(p.x,0,p.z);live.add(g);mesh(CYL,M(0xffd21f,NEON(0xc09000)),0,.1,0,p.r,.2,p.r,g,false);aura(0xffd21f,p.r,2.400,g)}

// ---------- яйца и ворота на поле битвы ----------
const eggs=EGGS.map((E,i)=>{const d=frame(E.x,E.z,PI,d=>{sbox(0x59617a,0,.5,0,5,1,5);sbox(0xffffff,0,1.250,0,3.800,.5,3.800);box(E.c2,0,1.550,0,3.200,.2,3.200,NEON(E.c2))}),g=new T.Group();g.position.y=1.700;d.add(g);
  const m=new T.MeshStandardMaterial({color:E.c,roughness:.25,envMapIntensity:.9});mesh(new T.LatheGeometry([[0,0],[.8,.12],[1.350,.7],[1.500,1.450],[1.250,2.350],[.75,3.050],[.3,3.350],[0,3.400]].map(p=>new T.Vector2(...p)),28),m,0,0,0,1,1,1,g);
  for(let k=0;k<11;k++){const a=k*2.400,y=.6+k*.22,r=y<1.500?1.250+(y-.6)*.25:1.500-(y-1.500)*.42;const s=mesh(SPH,M(E.c2,i===2?NEON(E.c2):{}),Math.cos(a)*r,y,Math.sin(a)*r,.28,.28,.28,g,false);s.scale.multiplyScalar(i===2?.6:1)}
  halo(E.c2,0,2.500,0,11,d).material.opacity=.4;const l=label(E.n,E.cost+(E.cost===3?' победы':' побед'),'#fff',1.050);l.position.set(0,8,0);d.add(l);solids.push([E.x,E.z,2.600]);PADS.push({x:E.x,z:E.z-5,r:2.300,tab:'egg',egg:i});return{g,l,x:E.x,z:E.z}});
const fire=swirl.clone();fire.fragmentShader=swirl.fragmentShader.replace('vec3(.93,.22,.95),vec3(.30,.03,.62)','vec3(1.,.62,.1),vec3(.75,.06,.03)');
{const d=frame(0,19,PI,d=>{for(const a of[-5.500,5.500]){sbox(0xd8323c,a,5.500,0,2,11,2);ball(0xffc31f,a,11.800,0,.9,.9,.9,NEON(0xffa000))}sbox(0xffc31f,0,11,0,13,1.600,2.200);sbox(0x59617a,0,.15,0,14,.3,4);mesh(new T.PlaneGeometry(9,10),fire,0,5.300,0,1,1,1,d,false)});halo(0xff8030,0,5.500,1.500,20,d);const l=label('Поле битвы','Копи победы!','#ffdf5a',1.200);l.position.set(0,14.800,0);d.add(l);solids.push([-5.500,19,1.300],[5.500,19,1.300]);PADS.push({x:0,z:18,r:3.200,field:true})}
for(const p of PADS)if(p.egg!=null){const g=new T.Group();g.position.set(p.x,0,p.z);live.add(g);mesh(CYL,M(0xffd21f,NEON(0xc09000)),0,.1,0,p.r,.2,p.r,g,false);aura(0xffd21f,p.r,2.400,g)}
// книга на парте меняет цвет вместе с купленной
const book=new T.Mesh(rbox(1.300,.2,1.650),new T.MeshStandardMaterial({color:0x2fae5e,roughness:.4}));book.position.set(.9,3.480,-48.200);live.add(book);

// ---------- большие доски ----------
const boards=[];
function big(x,z,ry,c,title,draw){const cn=document.createElement('canvas');cn.width=640;cn.height=560;const t=new T.CanvasTexture(cn);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  frame(x,z,ry,d=>{sbox(c,0,16,0,17.500,2.500,1.600);sbox(c,0,1.700,0,17.500,1.250,1.600);for(const a of[-8.100,8.100])sbox(c,a,8.700,0,1.250,15,1.600);for(const a of[-6,6])box(0x4a5268,a,.6,0,1.400,1.200,2.400);mesh(new T.PlaneGeometry(15,13),new T.MeshStandardMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.45,roughness:.6}),0,8.700,.3,1,1,1,d,false);box(0x141a34,0,8.700,-.1,15.500,13.500,.6);
    const l=label(title,'','#fff',1.050);l.position.set(0,16,1);d.add(l)});rects.push([x,z,9,1]);
  const b={draw:s=>{const g=cn.getContext('2d');g.fillStyle='#141a34';g.fillRect(0,0,640,560);for(let i=0;i<8;i++){g.fillStyle=i%2?'#1c2448':'#202a55';g.fillRect(14,14+i*67,612,61)}g.textBaseline='middle';draw(g,s);t.needsUpdate=true}};boards.push(b)}
const row=(g,i,a,b,c='#fff')=>{g.font='800 30px Montserrat,Arial';g.textAlign='left';g.fillStyle=c;g.fillText(a,30,45+i*67);g.textAlign='right';g.fillStyle='#ffe14a';g.fillText(b,612,45+i*67)};
big(-47,61,PI,0x9a45f0,'Твои рекорды',(g,s)=>s.rec.forEach((r,i)=>row(g,i,...r)));
big(-28,61.500,PI,0xf59a1c,'Тренировки',(g,s)=>s.tr.forEach((r,i)=>row(g,i,...r)));
big(28,61.500,PI,0xe8333f,'Бактерии',g=>FOE.forEach((f,i)=>{const y=45+i*67;g.fillStyle='#'+f.c.toString(16).padStart(6,'0');g.beginPath();g.ellipse(52,y,i%2?26:22,20,0,0,7);g.fill();g.fillStyle='#fff';for(const a of[-8,8]){g.beginPath();g.arc(52+a,y-3,6,0,7);g.fill()}g.fillStyle='#111';for(const a of[-7,7]){g.beginPath();g.arc(52+a,y-2,3,0,7);g.fill()}g.textAlign='left';g.fillStyle='#fff';g.font='800 27px Montserrat,Arial';g.fillText(f.n,92,y)}));
big(47,61,PI,0x2fae4e,'Превращения',g=>POW.forEach((p,i)=>row(g,i,p.n,p.k+' знаний')));

// ---------- стрелки-подсказки ----------
const ar=new T.Shape();[[-.35,-1],[.35,-1],[.35,.2],[.9,.2],[0,1.300],[-.9,.2],[-.35,.2]].forEach((p,i)=>i?ar.lineTo(...p):ar.moveTo(...p));
const AG=new T.ShapeGeometry(ar);AG.rotateX(PI/2);const arrows=[];for(let i=0;i<8;i++){const o=new T.Mesh(AG,new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true}));o.position.y=.25;o.scale.setScalar(1.100);scene.add(o);arrows.push(o)}

// ---------- склейка неподвижных деталей: тысячи деталей рисуются за десятки вызовов ----------
function weld(root){root.updateMatrixWorld(true);const by=new Map(),nm=new T.Matrix3(),v=new T.Vector3();root.traverse(o=>{if(o.isMesh){const k=o.material.uuid+o.castShadow;if(!by.has(k))by.set(k,[]);by.get(k).push(o)}});
  const out=[];for(const L of by.values()){let nv=0,ni=0;for(const o of L){nv+=o.geometry.attributes.position.count;ni+=o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count}
    const P=new Float32Array(nv*3),Q=new Float32Array(nv*3),U=new Float32Array(nv*2),I=new Uint32Array(ni);let a=0,b=0;
    for(const o of L){const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;nm.getNormalMatrix(o.matrixWorld);
      for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(P,(a+i)*3);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize().toArray(Q,(a+i)*3);U[(a+i)*2]=u.getX(i);U[(a+i)*2+1]=u.getY(i)}
      const c=g.index?g.index.count:p.count;for(let i=0;i<c;i++)I[b+i]=a+(g.index?g.index.getX(i):i);a+=p.count;b+=c}
    const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(Q,3));G.setAttribute('uv',new T.BufferAttribute(U,2));G.setIndex(new T.BufferAttribute(I,1));
    const m=new T.Mesh(G,L[0].material);m.castShadow=L[0].castShadow;m.receiveShadow=true;out.push(m)}
  root.clear();out.forEach(m=>root.add(m))}
weld(stat);weld(town);

function theme(i){const w=WORLD[i];town.visible=i<2;base.material.color.set([0x4fbf4f,0xe4edf8,0xb8324c][i]);path.color.set([0x8e97ad,0xa9b8d4,0xc9566e][i]);grass.color.set([0x63cf2a,0xf0f5ff,0xf08296][i]);grass2.color.set([0x57bd24,0xdde8f8,0xe5728a][i]);
  LV.forEach((c,j)=>M(c).color.set(i?w.tree:c).multiplyScalar(i?1-j*.08:1))}
const into=(g,f)=>{const o=cur;cur=g;f();cur=o};
const visible=v=>{stat.visible=live.visible=base.visible=v;if(!v)town.visible=false};
return{SM,floor,sbox,weld,label,aura,into,visible,eggs,fire,book,solids,rects,LIM,DESK,ST,PADS,PRIZE,parts,glows,swirl,boards,arrows,theme,rbox,town,get wheel(){return wheel},wheelLab,chestLab,chestHalo,get lid(){return lid}}}
