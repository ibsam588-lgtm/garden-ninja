function weedstorm(n){
 const hub=pt(216,323),rest=pt(216,449);
 const rules=[[0,0,0],[1,1,1],[2,2,2,2],[3,3,3],[4,4,4],[2,1,3,4,2],
  [5,5,5,5],[6,2,6,5,6],[7,1,7,4,7],[5,6,3,7,4,1,6]][n];
 const hints=['Swipe through the attacking weeds','Cut the gold knots behind the armor','Slash both linked weeds in one swipe','Slice weeds · Spare the sunflowers','Draw a loop to freeze the weeds',
  'Cut in order, starting with number 1','Connect all three roots in one stroke','Slash twice to break each shell'];
 const rad=(a,r)=>pt(hub.x+r*cos(a),hub.y+r*1.06*sin(a));
 let wave=0,rule,foes=[],broken=[],bits=[],hand=[],cuts=[],dash=1,delay=0,t=0,ice=0,frame=0;
 let flowers=[1,1,1,1,1,1,1,1],wait=.85,auto=[],attack=null,boom=0,blink=0,flash=0;
 let masks=[];
 function spawn(){
  rule=rules[wave];frame=0;
  const count=rule===2?2:rule===3||rule>=5?3:wave>0||rule===4?3:2;
  const angle=[-PI/2,0,PI,PI/3,-PI/3,PI/6,-PI/6][wave];
  for(let j=0;j<count;j++){
   const a=count===2?angle+(j-.5)*1.86:angle+T*(j+.47)/3;
   foes.push({a,q:a,j,r:152,chew:0,number:1+(j*(wave%2?2:1)+wave+2)%3,bark:rule===7});
  }
  update();wait=.89;
  const options=[216,104,328,48,384];
  const safe=x=>foes.every(e=>dist(e.p,pt(x,452))>92)&&masks.every(p=>dist(p,pt(x,452))>79);
  rest.x=options.find(safe)??216
 }
 function update(){
  for(const e of foes){
   const spin=n===9?(wave%2?-.43:.43):rule===6?.24:rule===5?-.14:0;
   e.q=e.a+.067*sin(t*2.7+e.j*3)+.11*sin(.89*t)+frame*spin;
   e.p=rad(e.q,e.r);
   const d=(e.j%2?1:-1);
   e.arm=Array.from({length:23},(_,j)=>{
    const u=j/22;
    return rad(e.q+d*sin(PI*u)*(.22+.093*sin(u*10-t*3)),mix(294,e.r,u))
   });
   e.knot=rad(e.q+.055*d,(e.r+188)*.5);
   e.knot=blend(e.arm[18],e.knot,.68);
   e.knot.x=clamp(e.knot.x,33,399);e.knot.y=clamp(e.knot.y,135,518)
  }
  masks=rule===3?foes.map(e=>rad(e.q+PI/3,113+27*sin(e.q+t*1.4))):[]
 }
 spawn();
 const first=()=>foes.reduce((a,e)=>a.number<e.number?a:e);
 const point=e=>rule===1?e.knot:e.p;
 function plan(){
  if(!foes.length)return [];
  if(rule===4&&!ice)return Array.from({length:26},(_,i)=>rad(T*i/25,83));
  const target=rule===5?first():foes[0],a=point(target);
  if(rule===6)return foes.map(point);
  if(rule===2)return [a,point(foes[1])];
  const u=target.q+PI/2;
  return [-44,44].map(d=>pt(a.x+cos(u)*d,a.y+sin(u)*d))
 }
 function kill(e,angle){
  const p=e.p;
  circle(p,62,'#ffda64');burst(p,'#91f232',18,153);burst(p,'#ff9c32',11,154);
  broken.push({...e,angle,life:0});
  for(let i=0;i<16;i++){
   const a=i*2.4,v=random()*173+66;
   bits.push({x:p.x,y:p.y,dx:v*cos(a),dy:v*sin(a)-65,life:0,s:2+random()*4,i})
  }
 }
 function strike(a){
  if(a.length<2||!foes.length)return;
  const l=lineInfo(a);if(l.length<18)return;
  cuts.push({a,age:0});attack=l;dash=0;sound('hit');
  if(rule===4&&!ice){
   if(!isLoop(a)){say('Draw a closed circle to freeze them',1);return}
   ice=4.2;circle(hub,235,'#76fff9');sound('rain');scoreAt(hub,'Frozen!','#9afaff');
   for(const e of foes)burst(e.p,'#aefaff',17,129);
   return
  }
  const flower=masks.find(p=>across(a,p,26));
  if(flower){if(flash<=0){flash=1;hit(flower,'Spare the sunflowers')}return}
  let slain=foes.filter(e=>across(a,point(e),rule===1?29:38)||!rule&&e.arm.slice(10).some(p=>across(a,p,15)));
  if(rule===2&&slain.length<2){say('Connect the pair in one swipe',1);return}
  if(rule===1&&!slain.length){say('Strike the gold knot on each vine',1);return}
  if(rule===5){
   const target=first();
   if(!slain.includes(target)){say('Cut number '+target.number+' first',.9);return}
   slain=[target]
  }
  if(rule===6&&slain.length<3){say('Trace the gold path through all three',1);return}
  if(rule===7){
   slain=slain.filter(e=>{
    if(!e.bark)return true;
    e.bark=false;e.r=min(160,e.r+24);e.chew=0;
    burst(e.p,'#dea24f',23,158);circle(e.p,50,'#ffce64');scoreAt(e.p,'Cracked!');
    return false
   })
  }
  const q=along(l,.48);
  for(const e of slain)kill(e,q.angle);
  foes=foes.filter(e=>!slain.includes(e));
  if(slain.length>1)scoreAt(hub,slain.length+' in one!');
  if(!foes.length){
   ice=0;wave++;delay=.8;masks=[];
   if(wave===rules.length){
    boom=.001;circle(hub,295,'#ffc395');burst(hub,'#ff96cc',72,303);sound('koi')
   }
  }
 }
 function down(p){hand=[p]}
 function move(p){if(hand.length&&dist(hand.at(-1),p)>3)hand.push(p)}
 function up(p){if(hand.length){move(p);const a=hand;hand=[];strike(a)}}
 function key(k){if(k===' ')strike(plan())}
 function bot(dt){
  if(!foes.length)return;
  wait-=dt;
  if(wait<.34)auto=plan();
  if(wait<=0){strike(auto);auto=[];wait=rule===4?.72:.78}
 }
 function tick(dt){
  dash+=dt;blink=max(0,blink-dt);flash=max(0,flash-dt);
  for(const a of cuts)a.age+=dt;
  for(const e of broken)e.life+=dt;
  for(const b of bits){b.x+=b.dx*dt;b.y+=b.dy*dt;b.dy+=dt*419;b.life+=dt}
  bits=bits.filter(b=>b.life<.66);broken=broken.filter(e=>e.life<.5);cuts=cuts.filter(e=>e.age<.38);
  if(boom){
   boom+=dt;
   if(boom>1.36)win();
   return
  }
  if(delay>0){delay-=dt;if(delay<=0)spawn();return}
  if(ice){ice=max(0,ice-dt);return}
  const ds=hand.length?.54*dt:dt;
  t+=ds;frame+=ds;
  for(const e of foes){
   const sp=rule===7?14+wave*.7:(20+min(4,wave)*3+e.j*.8+(rule===2?6:0))*(n===5?1.1:1);
   e.r=max(64,e.r-sp*ds);
   if(e.r>64)continue;
   e.chew+=ds;
   if(e.chew>.68){
    e.r=151;e.chew=0;blink=.48;
    const j=Math.round((e.q/T+2)*8)%8;
    flowers[j]=flowers[(j+1)%8]=0;
    burst(e.p,'#ff6a9c',21,122);hit(e.p,'A weed ate the blossom')
   }
  }
  update()
 }
 function sakura(){
  const ripe=(wave+(1-foes.length/3))/rules.length;
  const s=1+.07*sin(now*2.8)+.25*ripe+.55*clamp(boom*1.4);
  glow(216,318,139*s,blink?'#ff4124':'#ffd273',blink?.95:.42);
  c.save();c.translate(216+blink*12*sin(now*55),319);c.scale(s,s);
  oval(0,55,68,16,'#031522b9');flora(3,0,41,118,60);
  for(let j=0;j<8;j++){
   const a=j*T/8,x=cos(a)*44,y=sin(a)*37-7;
   const b=pt(x+5*sin(now*1.7+j),y+3*cos(now+j)),v=pt(x*.45,19+y*.52);
   c.beginPath();c.moveTo(-12,57);c.bezierCurveTo(18,38,-27,20,v.x,v.y);c.quadraticCurveTo(x*.88,y+21,b.x,b.y);
   edge('#331625',9);edge('#ab5f39',5);edge('#ffcf82',1.1)
  }
  for(let j=0;j<9;j++){
   if(j!==8&&!flowers[j]&&!boom)continue;
   c.save();const a=j*T/8;
   if(j<8)c.translate(44*cos(a)+4*sin(now*1.7+j),37*sin(a)-7+2*cos(now+j));else c.translate(0,-12);
   c.rotate(j*.83+.09*sin(now*2+j));
   const k=(j===8?1.4:.9)*(.82+ripe*.23+.08*sin(now*2+j));
   c.scale(k,k);
   for(let h=0;h<5;h++){
    c.rotate(T/5);
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-21,-7,-12,-34,0,-23);c.bezierCurveTo(12,-33,20,-7,0,0);
    const g=c.createLinearGradient(0,-27,0,1);g.addColorStop(0,'#fff9df');g.addColorStop(.46,'#ff9bb2');g.addColorStop(1,'#d53467');
    c.fillStyle=g;c.fill();edge('#aa2358',.84);oval(0,-9,1,7,'#ffdee8')
   }
   disk(0,0,5,'#ffb319');star(0,0,6,'#ffffb1');c.restore()
  }
  c.restore();
  if(boom){
   glow(216,307,363,'#ffea97',.7*sin(PI*clamp(boom)));
   for(let j=0;j<48;j++){
    const v=boom*(106+j*4),p=rad(j*2.4,v);
    oval(p.x,p.y+boom*boom*82,7,3.5,j%2?'#ffdae2':'#ff86a7',j+v*.027)
   }
  }
 }
 function enemy(e){
  const {x,y}=e.p;
  for(let i of [-1,1]){
   const u=Array.from({length:15},(_,j)=>rad(e.q+i*(j/15)*.38,e.r+14*sin(j*.4+now*4)+12));
   path(u);edge('#2c0925',7);edge('#c63e50',4);edge('#ffad43',1);
  }
  eye(x,y,76+sin(now*4+e.j)*4,e.j%2,e.chew?.46+.44*sin(now*31):.92);
  if(rule===1){
   disk(x,y,34,'#a8e0ff34');ring(x,y,34,34,'#a1e1ff',3);
   glint(e.knot,19);disk(e.knot.x,e.knot.y,12,'#8a3b12');star(e.knot.x,e.knot.y,10,'#ffef76')
  }
  if(ice||rule===4){
   const a=Array.from({length:7},(_,j)=>pt(x+39*sin(T*j/6),y+39*cos(T*j/6)));
   path(a);c.fillStyle=ice?'#85eaff55':'#221b59a3';c.fill();edge(ice?'#ceffff':'#b285ff',2);
  }
  if(rule===5){
   const active=e===first();
   if(active)glint(e.p,40);
   disk(x,y,19,active?'#512105':'#201132');ring(x,y,19,19,active?'#fff093':'#c9a5e3',2);
   dotLabel(x,y,String(e.number),active?'#fff585':'#e0c8ff',23)
  }
  if(rule===6){
   ring(x,y,36,36,'#ffc146',2.7);
   star(x,y-35,8,'#ffe383')
  }
  if(e.bark){
   for(let j=0;j<8;j++){
    const u=T*j/8+.17*sin(now*3);
    c.save();c.translate(x,y);c.rotate(u);
    path([pt(-13,-34),pt(-9,-42),pt(9,-37),pt(13,-30),pt(7,-19),pt(-8,-19),pt(-13,-34)]);
    c.fillStyle=j%2?'#90442a':'#643520';c.fill();edge('#ffc269',1.7);
    path([pt(-4,-21),pt(2,-29),pt(-1,-36)]);edge('#d37b2b',2);c.restore()
   }
  }
 }
 function draw(){
  c.save();
  if(n===9){
   for(let k=0;k<3;k++){
    const p=Array.from({length:21},(_,j)=>rad(T*k/3+frame*(wave%2?-.94:.94)+j*.12,71+j*6));
    path(p);edge('#ffacc946',9);edge('#ffd8aa9d',1.5);
    star(p[20].x,p[20].y,8,'#ffdfaf')
   }
  }
  for(const e of foes)briarArm(e.arm,e.j%2?1:-1,ice?t:now,1.18);
  for(const b of broken){
   const u=b.life*2;
   briarArm(b.arm.map(p=>blend(p,b.arm[0],u)),1,now,1-u);
  }
  sakura();
  if(rule===2&&foes.length===2)stroke(foes.map(e=>e.p),'#ffc814',2.2);
  if(rule===6&&foes.length===3)stroke(foes.map(point),'#ffc814',3.1);
  if(!attack||dash>=.52)ghost(pt(rest.x,rest.y+2*sin(now*2)),123,0,rest.x>216?-1:1);
  for(const p of masks){glow(p.x,p.y,49,'#ffcf34',.5);flora(0,p.x,p.y,64)}
  for(const e of foes)enemy(e);
  for(const b of broken){
   const u=b.life*2;
   for(const d of [1,-1]){
    c.save();c.globalAlpha=1-u;c.translate(b.p.x-d*71*u*sin(b.angle),b.p.y+d*71*u*cos(b.angle)+72*u*u);
    c.rotate(b.angle+d*u*1.1);c.beginPath();c.rect(-64,d>0?0:-64,128,64);c.clip();c.rotate(-b.angle);
    sprite(img.cast,2+b.j%2,0,0,76);c.restore()
   }
  }
  for(const b of bits){
   const r=b.s*(1-b.life/.66);
   oval(b.x,b.y,r*1.7,r*.88,b.i%4?'#a3e629':'#c27835',atan2(b.dy,b.dx));disk(b.x-1,b.y-1,r*.4,'#fffba7')
  }
  for(const a of cuts){c.save();c.globalAlpha=1-a.age/.38;stroke(a.a,'#65faf6',6);c.restore()}
  if(attack&&dash<.52){
   const u=clamp(dash/.32),p=along(attack,u);
   for(let i=3;i>0;i--){
    c.save();c.globalAlpha=.4/i;ghost(along(attack,u-i*.12),78,1,cos(p.angle)>=0?1:-1);c.restore()
   }
   ghost(blend(p,rest,clamp((dash-.32)*5)),91,1,cos(p.angle)>=0?1:-1,.21*sin(p.angle))
  }
  if(hand.length)stroke(hand,'#ffce53',4);
  else if(auto.length){
   const l=lineInfo(auto),k=clamp(1-wait/.34);
   const path=Array.from({length:23},(_,j)=>along(l,k*j/22));
   stroke(path);disk(path.at(-1).x,path.at(-1).y,10,'#ffffcc')
  }else if(foes.length&&(mode==='ready'||frame>2.35||rule===4&&!ice||rule===2||rule===6)){
   const g=plan();c.save();c.setLineDash([5,8]);c.lineDashOffset=-now*24;
   path(g);edge('#3d1910',5);edge('#ffef8d',2.6);c.restore();
   const p=along(lineInfo(g),now*.85%1);
   star(p.x,p.y,11,'#fff8bd')
  }
  c.restore()
 }
 return {draw,down,move,up,key,bot,tick,status:()=>boom?'Full bloom!':'Wave '+(wave+1)+' / '+rules.length,
 hint:()=>boom?'Sakura saved!':ice?'Slash the frozen weeds · '+ceil(ice)+'s':rule===5&&foes.length?'Slash number '+first().number+' next':rule===7&&foes.length&&foes.every(e=>!e.bark)?'Slice the exposed weeds':hints[rule]}
}
