// Поле битвы: бесконечная дорога по организму. Участки и ворота переставляются вперёд по ходу.
function makeField({T,scene,M,rnd,W3}){
const X=600,SEG=58,PI=Math.PI,{SM,floor,sbox,weld,label,into,aura,rbox}=W3,SPH=new T.SphereGeometry(1,18,12);
const TH=[{n:'Кожа',f:0xd98a62,g:0xc8784f,l:0xf0b088,sky:[0xffe2cc,0x58a8f0]},{n:'Лёгкие',f:0xee7f96,g:0xd4607a,l:0xffb3c2,sky:[0xffdce6,0x7fb4ff]},
 {n:'Кровь',f:0xc93040,g:0x9e1c2c,l:0xf06470,sky:[0xff8a80,0x7a0c20]},{n:'Желудок',f:0xc9a24a,g:0x9a7a2c,l:0xf0d070,sky:[0xe8f0a0,0x5a7a20]},{n:'Мозг',f:0x8a5fd8,g:0x5a35a8,l:0xc8a8ff,sky:[0xd0a0ff,0x24104f]}];
const ball=(p,c,x,y,z,a,b=a,d=a,o)=>{const m=new T.Mesh(SPH,M(c,o));m.position.set(x,y,z);m.scale.set(a,b,d);m.castShadow=m.receiveShadow=true;p.add(m);return m};
const rod=(p,c,a,b,r,o)=>{const u=new T.Vector3(...a),v=new T.Vector3(...b),m=new T.Mesh(new T.CylinderGeometry(r,r,1,8),M(c,o));m.scale.y=u.distanceTo(v);m.position.copy(u).add(v).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());m.castShadow=true;p.add(m);return m};
const NE=c=>({emissive:c,emissiveIntensity:.8,roughness:.3});
const sets=TH.map((t,k)=>{const g=new T.Group();into(g,()=>{
  floor(SM(t.f),0,SEG/2,42,SEG,0);floor(SM(t.l),0,SEG/2,10,SEG,.04);
  for(const s of[-1,1]){const p=new T.Mesh(new T.PlaneGeometry(130,SEG),M(t.g,{roughness:.9}));p.rotation.x=-PI/2;p.position.set(s*86,-.05,SEG/2);p.receiveShadow=true;g.add(p);
    sbox(t.g,s*21.500,1,SEG/2,1.500,2,SEG);
    for(let i=0;i<9;i++){const z=3+i*6.500,x=s*(26+rnd(0,3)),r=rnd(3.200,5);
      if(k===0){ball(g,i%2?0xf2ba94:0xe8a67e,x+s*2,0,z,r*1.300,r*.7,r);const h=rnd(9,15);rod(g,0x4a2c1c,[x,0,z],[x+s*1.500,h*.6,z+.6],.32);rod(g,0x5a3826,[x+s*1.500,h*.6,z+.6],[x+s*5,h,z+1.500],.22);if(i%3===0)ball(g,0x9fe4ff,x-s*3,1,z+3,.9,.9,.9,{roughness:.05,transparent:true,opacity:.8})}
      if(k===1){for(let j=0;j<6;j++)ball(g,[0xff8aa0,0xffb0be,0xf06c88][j%3],x+rnd(-2.500,2.500),r+rnd(-1,3),z+rnd(-2,2),rnd(1.800,2.800),undefined,undefined,{roughness:.25});rod(g,0xf4d8dc,[x,0,z],[x,r*2,z],.7)}
      if(k===2){ball(g,0xb02030,x+s*3,1,z,r*1.300,r*1.400,r);for(let j=0;j<2;j++){const e=ball(g,0xf03c48,x-s*rnd(0,3),rnd(5,13),z+rnd(-2,2),1.700,.55,1.700,{roughness:.25});e.rotation.set(rnd(-1,1),0,rnd(-1,1))}if(i%4===1)ball(g,0xf4f0ff,x-s,3,z+2,2.200,2.100,2.200)}
      if(k===3){ball(g,i%2?0xc08a3c:0xa87430,x+s*2,0,z,r*1.300,r*1.700,r*.8);if(i%2){const a=ball(g,0xa8f030,x-s*2,.1,z+2,3,.25,2.400,NE(0x5aa010));a.castShadow=false;for(let j=0;j<4;j++)ball(g,0xd4ff70,x-s*2+rnd(-2,2),rnd(.5,3.500),z+2+rnd(-1.500,1.500),rnd(.25,.6),undefined,undefined,{roughness:.05,...NE(0x80c020)})}}
      if(k===4){const h=rnd(6,11);ball(g,0xb48cff,x,h,z,1.900,1.900,1.900,NE(0x6a30d0));for(let j=0;j<6;j++){const a=j*1.047+i;rod(g,0xc8a8ff,[x,h,z],[x+Math.cos(a)*4.500,h+rnd(-4,3),z+Math.sin(a)*4.500],.22);ball(g,j%2?0x35e0ff:0xff6fd8,x+Math.cos(a)*4.500,h+rnd(-1,1),z+Math.sin(a)*4.500,.4,undefined,undefined,NE(j%2?0x108aa0:0xa02080))}rod(g,0x7a50c8,[x,0,z],[x,h,z],.5)}}}
  for(let i=0;i<7;i++){const x=rnd(7,18)*(i%2?1:-1);const b=ball(g,t.l,x,0,rnd(6,SEG-6),rnd(.5,1.100),.28,rnd(.5,1.100));b.castShadow=false}});
  weld(g);const L=[g];for(let i=0;i<3;i++)L.push(g.clone());L.forEach(o=>{o.visible=false;scene.add(o)});return L});
// ворота с номером этапа
const gates=[0,1,2,3].map(()=>{const g=new T.Group(),w=new T.Group();into(w,()=>{for(const s of[-1,1]){sbox(0x3a4468,s*14.500,4.500,0,15,9,2);sbox(0xffc31f,s*7.500,6,0,2,12,2.800);const b=ball(w,0xff5a3c,s*7.500,13,0,1.100,1.100,1.100,NE(0xff3010))}sbox(0xffc31f,0,12.500,0,17,2,2.800);sbox(0x3a4468,0,9.500,0,29,1,2.200)});weld(w);g.add(w);
  g.bar=new T.Mesh(new T.PlaneGeometry(13,9),new T.MeshBasicMaterial({color:0xff4a3a,transparent:true,opacity:.55,side:T.DoubleSide,depthWrite:false}));g.bar.position.y=4.500;g.add(g.bar);
  g.lab=label('','','#fff',1.300);g.lab.position.set(0,16.500,0);g.add(g.lab);g.visible=false;scene.add(g);return g});
let base=1;const theme=n=>TH[Math.floor((n-1)/5)%5],ti=n=>Math.floor((Math.max(1,n)-1)/5)%5;
function place(i){sets.flat().forEach(o=>o.visible=false);for(let j=i-1;j<=i+2;j++){const o=sets[ti(base+j)][(j+4)%4];o.visible=true;o.position.set(X,0,j*SEG)}
  gates.forEach(g=>g.visible=false);for(let j=i-1;j<=i+2;j++){const g=gates[(j+4)%4];g.visible=true;g.position.set(X,0,(j+1)*SEG);g.open=false;g.bar.scale.y=1;g.bar.position.y=4.500;const n=base+j+1;g.visible=j>=i;g.lab.set('Этап '+n,n%5===0?'Босс!':theme(n).n)}}
return{X,SEG,theme,start(n){base=n;place(0)},advance:place,open(i){gates[i%4].open=true},hide(){sets.flat().forEach(o=>o.visible=false);gates.forEach(g=>g.visible=false)},
 tick(t){for(const g of gates)if(g.visible){if(g.open)g.bar.scale.y=Math.max(.001,g.bar.scale.y*.9);g.bar.position.y=4.500*g.bar.scale.y;g.bar.material.opacity=.45+Math.sin(t*5)*.15;g.bar.material.color.set(g.open?0x5aff7a:0xff4a3a)}}}}
