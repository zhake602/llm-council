// Питомцы: w — шанс в процентах, m — сила. ears/tail/wings/glow описывают внешность.
const PETS={
 cat:{n:'Котик',m:1,c:0xffa54a,c2:0xfff0da,ears:'cat',tail:1},dog:{n:'Щенок',m:1.2,c:0xb87a4b,c2:0xffe9cf,ears:'dog',tail:1},frog:{n:'Лягушка',m:1.6,c:0x4fcf4a,c2:0xd8ffb8,ears:'frog'},goldcat:{n:'Золотой котик',m:4,c:0xffcf2e,c2:0xfff6c2,ears:'cat',tail:1,glow:1},
 leuko:{n:'Лейкоцит',m:2.5,c:0xf3f5ff,c2:0xb9a6ff,ears:'blob'},fox:{n:'Лисёнок',m:3,c:0xff6a26,c2:0xffffff,ears:'cat',tail:2},dragon:{n:'Дракончик',m:4.5,c:0xe23b4e,c2:0xffd76a,ears:'horn',tail:1,wings:1},king:{n:'Король-фагоцит',m:9,c:0x9a55f0,c2:0xe9d4ff,ears:'crown',glow:1},
 nano:{n:'Нанобот',m:7,c:0xaab8d0,c2:0x35e0ff,ears:'ant',glow:1},uni:{n:'Единорог',m:9,c:0xffffff,c2:0xff8fd6,ears:'uni',tail:2},mito:{n:'Митохондрия',m:14,c:0xff5f7c,c2:0xffc1cc,ears:'blob',glow:1},phoenix:{n:'Феникс',m:28,c:0xff7a12,c2:0xffe34a,ears:'crest',tail:2,wings:1,glow:1}};
const EGGS=[
 {n:'Обычное яйцо',cost:3,c:0xf6f3ea,c2:0x8fd0ff,x:-17.5,z:-12,p:[['cat',45],['dog',35],['frog',17],['goldcat',3]]},
 {n:'Яйцо иммунитета',cost:15,c:0xb48cff,c2:0xffffff,x:17.5,z:-12,p:[['leuko',50],['fox',32],['dragon',15],['king',3]]},
 {n:'Космическое яйцо',cost:60,c:0x2b2f78,c2:0xffe34a,x:17.5,z:11,p:[['nano',52],['uni',30],['mito',15],['phoenix',3]]}];
const RARE=w=>w<=3?['Легендарный','#ffb400']:w<=17?['Эпический','#b04dff']:w<=35?['Редкий','#1c8cff']:['Обычный','#6b7a99'];
const hex=c=>'#'+c.toString(16).padStart(6,'0');
const petIcon=p=>{const a=hex(p.c),b=hex(p.c2),E={cat:'M9 16L11 4l10 8zM39 16L37 4 27 12z',dog:'M10 12q-8 2-6 16l8-2zM38 12q8 2 6 16l-8-2z',horn:'M13 13L9 2l9 8zM35 13l4-11-9 8z',frog:'M9 14a6 6 0 1 1 11-3zM39 14a6 6 0 1 0-11-3z',crown:'M12 13L10 2l8 6 6-7 6 7 8-6-2 11z',crest:'M16 12L17 2l5 6 2-8 3 8 5-6 0 10z',uni:'M21 12L24-2l3 14z',ant:'M23 12V3h2v9zM21 4a3 3 0 1 1 6 0z',blob:''}[p.ears];
 return `<svg viewBox="-1 -3 50 50"><path d="${E}" fill="${p.ears==='crown'||p.ears==='uni'?'#ffd23a':a}"/><rect x="7" y="10" width="34" height="31" rx="9" fill="${a}"/><rect x="14" y="27" width="20" height="11" rx="5" fill="${b}" stroke="none"/><path d="M16 18v6M32 18v6" stroke-width="5"/><path d="M21 31q3 3 6 0" fill="none"/></svg>`};
function makePet(id,{T,M,rbox}){
 const p=PETS[id],g=new T.Group(),o=p.glow?{emissive:p.c,emissiveIntensity:.35,roughness:.3}:{roughness:.45},A=M(p.c,o),B=M(p.c2,p.glow?{emissive:p.c2,emissiveIntensity:.3}:{}),K=M(0x15151d,{roughness:.2}),W=M(0xffffff),SP=new T.SphereGeometry(1,16,12);
 const add=(geo,m,x,y,z,par=g)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;par.add(o);return o},bx=(m,x,y,z,a,b,c,par)=>add(rbox(a,b,c,.12),m,x,y,z,par);
 g.legs=[];const blob=p.ears==='blob'||p.ears==='crown';
 bx(A,0,.95,-.35,1.250,1,1.500);bx(B,0,.75,-.3,1,.72,1.560);
 const h=g.head=new T.Group();h.position.set(0,1.700,.45);g.add(h);bx(A,0,0,0,1.700,1.400,1.350,h);bx(B,0,-.32,.62,.95,.55,.3,h);bx(K,0,-.14,.79,.28,.18,.12,h);
 for(const s of[-1,1]){const e=add(SP,K,s*.46,.14,.66,h);e.scale.set(.17,.24,.09);const w=add(SP,W,s*.42,.24,.74,h);w.scale.set(.06,.07,.04);
  for(const z of[.15,-.85]){const l=new T.Group();l.position.set(s*.42,.55,z);g.add(l);bx(A,0,-.27,0,.4,.55,.42,l);l.k=s*(z>0?1:-1);g.legs.push(l)}
  if(p.ears==='cat'){const c=add(new T.ConeGeometry(.36,.75,4),A,s*.55,.95,0,h);c.rotation.y=Math.PI/4;const i=add(new T.ConeGeometry(.2,.5,4),B,s*.55,.9,.14,h);i.rotation.y=Math.PI/4}
  if(p.ears==='dog'){const c=bx(M(0x7a4a28),s*.95,.15,0,.28,1,.65,h);c.rotation.z=s*.25}
  if(p.ears==='frog'){const c=add(SP,A,s*.5,.8,.25,h);c.scale.setScalar(.38);const i=add(SP,K,s*.5,.85,.53,h);i.scale.set(.17,.2,.12)}
  if(p.ears==='horn'){const c=add(new T.ConeGeometry(.18,.8,8),B,s*.5,1,-.1,h);c.rotation.z=-s*.35}
  if(p.wings){const w=new T.Group();w.position.set(s*.55,1.350,-.4);g.add(w);for(let i=0;i<3;i++){const f=bx(i%2?B:A,s*(.55+i*.35),.35-i*.2,-.1*i,.95-i*.1,.14,.8-i*.15,w);f.rotation.z=s*(.5-i*.25)}w.s=s;(g.wings=g.wings||[]).push(w)}}
 if(blob)for(let i=0;i<9;i++){const a=i*2.400,s=add(SP,i%2?A:B,Math.cos(a)*.75,.9+Math.sin(i*1.700)*.5,-.4+Math.sin(a)*.75);s.scale.setScalar(.34)}
 if(p.ears==='crown'){const G=M(0xffd23a,{metalness:.6,roughness:.2,emissive:0x805000});add(new T.CylinderGeometry(.6,.55,.3,12),G,0,.85,0,h);for(let i=0;i<6;i++)add(new T.ConeGeometry(.15,.45,4),G,Math.cos(i*1.047)*.5,1.150,Math.sin(i*1.047)*.5,h)}
 if(p.ears==='crest')for(let i=0;i<4;i++){const c=add(new T.ConeGeometry(.2,1-i*.12,4),i%2?B:A,0,1-i*.12,.3-i*.3,h);c.rotation.x=-.3-i*.2}
 if(p.ears==='uni'){add(new T.ConeGeometry(.17,1.100,8),M(0xffd23a,{metalness:.5,roughness:.2,emissive:0x805000}),0,1.150,.4,h).rotation.x=.35;for(let i=0;i<4;i++)bx(i%2?M(0x8fd0ff):B,0,.75-i*.42,-.55-i*.12,.4,.5,.45,h)}
 if(p.ears==='ant'){const c=add(new T.CylinderGeometry(.05,.05,.6,6),A,0,.95,0,h);const s=add(SP,B,0,1.300,0,h);s.scale.setScalar(.17);bx(B,0,.14,.66,1.350,.4,.1,h)}
 if(p.tail){const t=g.tail=new T.Group();t.position.set(0,1.150,-1.050);g.add(t);bx(A,0,.25,-.3,.3*p.tail,.32*p.tail,.9,t).rotation.x=.6;if(p.tail>1)bx(B,0,.62,-.75,.5,.5,.5,t)}
 return g}
