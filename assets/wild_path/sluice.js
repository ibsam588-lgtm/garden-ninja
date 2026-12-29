function sluice(n){
 // Route coordinates are column/row pairs. A repeated leading pair branches
 // from the waterway already built. An independent route adds a new spring.
 const [routes,rotors,gears='',purple='',reverse='']=[
  ['101121313233231314','11 32 13'],
  ['20212212020304 2232424344','22 02 42 03:1'],
  ['10110102121314 30314142323334','11 02:2 12 31:2 42 33'],
  ['1011212212130304 2232334344','11 21:2 22 12 03 32:2 33 43','11 43'],
  ['20211101020304 213141424344 21222324','11 01:2 02 31 41:2 43 22 23'],
  ['202122121101020304 121314 22323141424344 323334','21 22:2 12 11:2 01:2 03 13 32 31 41:2 43 33','01 41'],
  ['202111010212130304 2131414232334344','21:2 11 01:2 02 12:2 13 03:2 31 41 42:2 32 33 43:2','','','01 12 03 41 32 43'],
  ['1011010212130304 12222324 3031414232334344 3334','11 01:2 02 12 13 03:2 22:2 23 31:2 41:2 42 32:2 33 43','01 41','12 33'],
  ['20213141423222121101020304 32334344 22231314 2324','03 02 01:2 11:3 13 12 43 33 23:2 22 32:2 42:3 41:2 31 21:2','01 41','','11 12 32 43'],
  ['101101020304 031314 1112222324 303141424344 433334','11:2 01 02 03 13:2 12:2 22:2 23 31 41 42 43:2 33:2','11 33','03 41','33 41 22 13']
 ][n];
 const cells=[],byId={},roots=[],beds=[],turns=[],axis=PI/2,ofs=[1,-10,-1,10];
 let focus=-1,auto=-1,wait=.87,finished=false,clock=0,glints=0,leaking=null,pressure=0;
 for(const route of routes.split(' ')){
  let prev;
  for(const id of route.match(/../g)){
   let b=byId[+id];
   if(!b){
    const x=60+78*Number(id[0]),y=168+78*Number(id[1]);
    b=byId[+id]={id,x,y,ports:[],aim:0,spin:0,wet:0,open:0};
    cells.push(b);
    if(!prev){roots.push(b);b.root=true;b.wet=1}
   }
   if(prev){
    const a=ofs.indexOf(+id-prev.id);
    prev.ports.push(a);b.ports.push((a+2)%4)
   }
   prev=b
  }
  beds.push(prev);prev.goal=beds.length
 }
 const ids=s=>s.split(' ');
 for(const spec of rotors.split(' ')){
  const [id,count]=spec.split(':'),b=byId[+id];
  b.turn=true;b.gear=ids(gears).includes(id)?1:ids(purple).includes(id)?2:0;
  b.dir=ids(reverse).includes(id)?-1:1;
  b.aim=b.spin=4-b.dir*(+count||1);
  b.period=b.ports.length===2&&abs(b.ports[0]-b.ports[1])===2?2:4;
  turns.push(b)
 }
 const wrap=d=>((d%4)+4)%4;
 const joined=(b,d)=>b.ports.some(k=>wrap(k+b.aim)===d);
 function routeWater(){
  const q=roots.slice();
  for(const b of cells){b.link=null;b.fed=b.root}
  for(const b of q){
   for(let i=0;i<4;i++){
    const a=byId[+b.id+ofs[i]];
    if(!a||a.fed||!joined(b,i)||!joined(a,(i+2)%4))continue;
    a.link=b;a.fed=true;q.push(a)
   }
  }
  for(const b of cells)if(!b.fed)b.wet=0;
  return q
 }
 let order=routeWater();for(const b of order)b.wet=1;
 const dry=()=>turns.findIndex(b=>b.aim%b.period);
 const full=()=>beds.filter(b=>b.wet===1).length;
 function turn(b){
  if(!b||finished)return;
  for(const a of turns)if(a===b||b.gear&&a.gear===b.gear){
   a.aim+=a.dir;a.wet=0;
   burst(a,a.gear?'#71eaff':'#ffdb75',6,68)
  }
  clock=0;glints++;sound('hit');order=routeWater()
 }
 function down(p){
  focus=-1;
  const b=turns.find(a=>dist(a,p)<39);
  if(b)turn(b);
  else if(!finished)say('Turn the joints with gold arrows',1.1)
 }
 function key(k){
  if(k===' '){if(focus<0)focus=0;turn(turns[focus])}
  else if(k==='ArrowRight'||k==='ArrowLeft')focus=focus<0?0:(focus+turns.length+(k==='ArrowRight'?1:-1))%turns.length
 }
 function bot(dt){
  auto=dry();wait-=dt;
  if(wait<=0&&auto>=0){turn(turns[auto]);wait=.78;auto=-1}
 }
 function tick(dt){
  clock+=dt;
  for(const b of cells)b.spin=mix(b.spin,b.aim,1-Math.exp(-dt*18));
  for(const b of order)if(b.link&&b.link.wet===1&&abs(b.aim-b.spin)<.1){
   const old=b.wet;b.wet=min(1,b.wet+dt*7);
   if(b.goal&&old<1&&b.wet===1){
    burst(pt(b.x,b.y-18),'#ffeb7d',19,108);sound('rain')
   }
  }
  for(const b of beds)b.open=clamp(b.open+(b.wet===1?1:-1)*dt*2.1);
  if(n===8){
   // A leak only drains one heart if the same channel spills continuously.
   const spill=order.find(b=>!b.root&&b.wet===1&&b.ports.some(k=>{
    const d=wrap(k+b.aim),neighbor=byId[+b.id+ofs[d]];
    return !neighbor||!joined(neighbor,(d+2)%4)
   }));
   if(leaking!==spill){leaking=spill;pressure=0}
   if(spill&&(pressure+=dt)>5){pressure=0;hit(spill,'Seal red leaks before the ring fills')}
  }
  if(!finished&&beds.every(b=>b.open===1&&b.wet===1)){finished=true;win()}
 }
 function segment(b,d){
  const D=wrap(d+b.aim),inlet=b.link&&ofs[D]===b.link.id-b.id;
  const a=clamp(2*b.wet-(inlet?0:1));
  c.save();c.translate(b.x,b.y);c.rotate((d+b.spin)*axis);
  const g=c.createLinearGradient(-16,0,16,0);
  ['#262b0c','#85862b','#dddb73','#768934','#425322','#a9ba63','#fff4ad','#859631','#2f441a'].forEach((col,j)=>g.addColorStop(j/8,col));
  c.fillStyle='#302007';c.fillRect(-16,0,32,39);
  c.fillStyle=g;c.fillRect(-15,0,30,39);
  c.fillStyle='#f3cb69';c.fillRect(-16,33,32,4);
  c.fillStyle='#7b491d';c.fillRect(-16,34,32,2);
  for(let k=0;k<5;k++){
   const x=-16+6*k;c.beginPath();c.moveTo(x,36);c.lineTo(x+3,33);edge('#f6c86c',1.4)
  }
  c.fillStyle='#c9a24c';c.fillRect(-10,0,20,39);
  c.fillStyle='#4c3319';c.fillRect(-8,0,16,39);
  if(a){
   const y=inlet?39*(1-a):0;
   c.fillStyle='#007c96';c.fillRect(-8,y,16,40*a);
   c.fillStyle='#56e5ec';c.fillRect(-5,y,10,40*a);
   c.fillStyle='#a6f8f4';c.fillRect(2,y,2,40*a);
   for(let j=0;j<2;j++){
    const z=((now*2.2+j*.5)%1)*39;
    if(z<39*a)oval(3*sin(z*.17),inlet?39-z:z,1.6,3,'#efffff')
   }
   const next=byId[+b.id+ofs[D]];
   if(!inlet&&a===1&&(!next||!joined(next,(D+2)%4))){
    for(let i=0;i<5;i++){
     const t=(now*1.75+i/5)%1;
     c.save();c.globalAlpha*=1-t;
     oval(sin(i*2.4+now*3)*t*12,39+20*t,2,4,'#b2fcff');
     c.restore()
    }
   }
  }
  c.restore()
 }
 function joint(b){
  const hot=b===turns[focus]||b===turns[auto]||(auto===-1&&focus<0&&(glints===0||clock>6)&&b===turns[dry()]);
  c.save();c.translate(b.x,b.y);
  if(!b.turn){
   disk(0,0,16,'#69722d');ring(0,0,15,15,'#d6bc5a',1.4);
   disk(0,0,10,b.wet>.45?'#30dbde':'#594222');
   if(b.wet>.45)oval(3,-3,4,2,'#c6fff9',.45);
   c.restore();return
  }
  const brass=b.gear===2?'#ed9aff':b.gear?'#61d7f8':b.dir<0?'#ff6d56':'#eeaa47';
  if(hot)glow(0,0,55,'#ffd763',.85);
  disk(0,2,22,'#2b180e');disk(0,0,21,brass);disk(0,1,18,'#4c280d');
  disk(0,0,16,b.gear===2?'#683480':b.gear?'#19698a':b.dir<0?'#901c18':'#a65921');
  disk(0,-2,13,b.gear===2?'#a55acc':b.gear?'#2386b1':b.dir<0?'#e64d35':'#da8530');
  c.rotate(b.spin*axis);
  if(b.gear){
   const teeth=b.gear===2?4:8,w=b.gear===2?5:3;
   for(let j=0;j<teeth;j++){c.rotate(T/teeth);c.fillStyle=brass;c.fillRect(-w,19,w*2,5)}
  }
  for(let j=0;j<4;j++){c.rotate(axis);oval(0,6,3.4,5,'#632f11');oval(0,5,2.7,4.7,'#fff3a4')}
  disk(0,0,3,'#8c4610');
  c.scale(b.dir,1);
  const a=hot?now*1.7:-.86;
  c.rotate(a);
  if(hot)ring(0,0,35+2*sin(now*5),35+2*sin(now*5),'#fffed6',1.5);
  ring(0,0,27,27,'#4c2209',5,-2.7,.1);
  ring(0,0,27,27,b.dir<0?'#ff6756':'#ffdc64',3,-2.7,.1);
  path([pt(20,-2),pt(34,-2),pt(27,9),pt(20,-2)]);edge('#5e320a',2);c.fillStyle='#fff580';c.fill();
  c.restore()
 }
 function crop(b){
  c.save();c.translate(b.x,b.y);
  const k=b.open;
  glow(0,-15,67,k?'#ffde62':'#ff8052',.33+k*.3);
  oval(0,26,39,9,'#021c27b0');flora(4,0,5,78,69);
  flora(3,0,-13,51+k*15,40+k*7);
  if(k){
   const size=57*k+12*sin(k*PI);
   flora((b.goal-1)%3,sin(now*3),-21-k*13,size);
   for(let j=0;j<6;j++)star(sin(j+now)*32,-29+cos(j+now)*28,k*5,'#fff2ad')
  }else{
   c.translate(0,-33+sin(now*3));disk(0,0,15,'#291c0b');ring(0,0,15,15,'#fada7e',1.6);
   c.beginPath();c.moveTo(0,-11);c.bezierCurveTo(-23,17,23,17,0,-11);c.fillStyle='#60e8ff';c.fill();
   oval(3,2,1.5,3,'#ffffff',.56)
  }
  c.restore()
 }
 function draw(){
  c.save();
  shade(0,610,'#05192829','#06282478','#0624217a');
  for(let i=0;i<8;i++){
   const x=(i%2?422:10)+14*sin(i*7),y=153+floor(i/2)*110;
   sprite(img.lily,0,x,y+sin(now*1.5+i)*2,90,67)
  }
  for(const b of cells){
   oval(b.x,b.y+9,b.turn?31:22,18,'#0519189e');
   if(!b.turn&&!b.goal&&!b.root){
    flora(3,b.x-9,b.y-5,59,50)
   }
   if(!b.turn)for(const d of b.ports){
    const h=pt(b.x-39*sin(axis*d),b.y+39*cos(axis*d));
    path([pt(b.x,b.y+5),pt(h.x,h.y+5)]);edge('#001b20aa',37)
   }
  }
  for(const b of cells)for(const d of b.ports)segment(b,d);
  for(const b of cells)if(b.root){
   arch(b.x,b.y+30,now*.58,.66);
   glow(b.x,b.y,51,'#68fcff',.75);flora(5,b.x,b.y-4,87,77);
   for(let j=0;j<7;j++){
    const u=(now*2+j/7)%1;
    oval(b.x+sin(j*12)*3,b.y+20+u*18,1.7,4,'#c9ffff')
   }
   star(b.x+sin(now)*17,b.y-18,5+sin(now*3)*3,'#fffec6')
  }else if(b.goal)crop(b);else joint(b);
  if(leaking){
   const {x,y}=leaking;
   glow(x,y,46,'#ff3e22',.6);
   ring(x,y,33,33,'#ffc1bb',1.4);
   ring(x,y,33,33,'#ff3e22',5,-axis,-axis+T*pressure/5)
  }
  const x=roots.length===2?216:roots[0].x+107;
  sprite(img.lily,0,x,179,86,54);
  c.save();c.translate(x,144+sin(now*2));c.scale(-1,1);warrior(2,0,0,roots.length===2?84:117);c.restore();
  c.restore()
 }
 return {draw,tick,down,up(){},move(){},bot,key,
  status:()=>full()+' / '+beds.length+(beds.length===1?' flower':' flowers')+' watered',
  hint:()=>dry()<0?'Watch the flowers bloom!':n>=6?[
   'Red joints turn counterclockwise',
   'Matching gear colors rotate in pairs',
   leaking?'Seal the red leak in five seconds':'Connect the outlets before opening the spring',
   'Linked gears turn in opposite directions'
  ][n-6]:n===3||n===5?'Tap to turn · Blue gears move together':n===0?'Tap the gold joints to turn the bamboo':n===2?'Connect each spring to a flower':'Split the stream to water all flowers'}
}
