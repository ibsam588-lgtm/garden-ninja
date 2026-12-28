function ricochet(n){
 const rows=[
  [[103,257],[251,161],[347,227]],
  [[78,183],[208,177],[349,183]],
  [[66,172],[216,136],[360,172],[153,242],[284,242]],
  [[84,201],[221,263],[347,201]],
  [[71,168],[227,249],[366,171],[102,332]],
  [[216,182],[67,237],[362,237],[140,335],[291,335]],
  [[74,176],[202,229],[359,174],[284,334]],
  [[322,195],[81,299],[216,158],[323,336],[97,167],[212,302]],
  [[61,153],[344,231],[207,153],[111,240],[349,155],[217,301]],
  [[216,137],[71,168],[227,249],[366,171],[102,332]]
 ];
 const royal=n===5||n===9;
 const enemies=rows[n].map(([x,y],i)=>({x,y,i,h:n===3||royal&&!i?2:1,f:0}));
 const rocks=[
  [],[[213,311,39]],[[64,319,25],[364,319,25]],[[150,146,28],[284,146,28],[221,369,27]],
  [[307,303,27]],[[216,288,32],[123,141,22],[306,141,22]],
  [[97,322,35],[309,248,28]],[[151,235,26],[277,260,24]],
  [[58,341,29],[355,344,30],[217,223,23]],[[307,303,27]]
 ][n].map(([x,y,r])=>({x,y,r}));
 const flowers=n===2?[pt(142,314),pt(290,314)]:n===8?[pt(134,337),pt(296,326),pt(274,156)]:[];
 const hand=pt(216,429),half=PI/180,alive=()=>enemies.filter(e=>e.h);
 const guard=e=>royal&&!e.i&&alive().length>1||n===7&&e!==alive()[0];
 const banks=e=>n===6||n===9&&!e.i?2:n===1||n===8||n===5&&!e.i?1:0;
 const paired=e=>n===4||n===9&&e.i>0;
 const twin=e=>enemies[n===4?(e.i^1):e.i+(e.i%2?1:-1)];
 let a=n===0?-.57:n===1?.83:n===2?-.08:n===3?.8:n===4?-.43:.38;
 let clear=0,shot=null,drag=false,ai=0,target=null,score=0,fail=0,last='',toss=0;
 function trace(angle){
  let dx=sin(angle),dy=-cos(angle),p=hand,L=0,spared=true,blocked=false;
  let path=[{...p,d:0}],touch=[],struck=[];
  for(let j=0;j<4;j++){
   const tx=abs(dx)<1e-6?1e6:((dx<0?17:415)-p.x)/dx,ty=abs(dy)<1e-6?1e6:((dy<0?107:529)-p.y)/dy;
   let len=min(tx,ty,986-L),b=null;
   for(const q of rocks){
    const x=q.x-p.x,y=q.y-p.y,z=x*dx+y*dy,h=(q.r+10)**2-(x*dy-y*dx)**2;
    if(h>0&&z>0){let d=z-sqrt(h);if(d>.001&&d<len){len=d;b=q}}
   }
   for(const e of alive().concat(flowers)){
    const x=e.x-p.x,y=e.y-p.y,d=clamp(x*dx+y*dy,0,len);
    const h=hypot(x-d*dx,y-d*dy);
    if(h>(e.h?34:27))continue;
    if(!e.h){spared=false;continue}
    if(guard(e)||j<banks(e)){blocked=true;continue}
    if(struck.includes(e))continue;
    struck.push(e);touch.push({e,d:L+d,dx,dy,h});
   }
   p={x:p.x+dx*len,y:p.y+dy*len,d:L+=len};path.push(p);
   if(L>=985.99||len===ty&&dy>0)break;
   if(b){
    const nx=(p.x-b.x)/(b.r+10),ny=(p.y-b.y)/(b.r+10),k=2*(dx*nx+dy*ny);
    dx-=k*nx;dy-=k*ny
   }else if(tx<ty)dx=-dx;else dy=-dy
  }
  let hits=touch.filter(v=>!paired(v.e)||struck.includes(twin(v.e))).sort((x,y)=>x.d-y.d);
  return {path,L,hits:spared?hits:[],spared,blocked,seen:touch.length,z:0,j:1,k:0,combo:0}
 }
 function at(s,d){
  const p=s.path;let j=1;
  while(j<p.length-1&&p[j].d<d)j++;
  return blend(p[j-1],p[j],clamp((d-p[j-1].d)/max(.001,p[j].d-p[j-1].d)))
 }
 function best(){
  let val=-1e4,m=0;
  for(let i=-143;i<=143;i++){
   const w=i*half*.5,s=trace(w),v=s.hits.length*1800-s.hits.reduce((k,h)=>k+h.h,0)-(s.hits.at(-1)?.d||0)*.14;
   if(v>val){m=w;val=v}
  }
  return m
 }
 function aim(p){if(p.y<hand.y-6||abs(p.x-hand.x)>18)a=clamp(atan2(p.x-hand.x,max(20,hand.y-p.y)),-1.27,1.27)}
 function down(p){if(shot)return;drag=true;aim(p)}
 function move(p){if(drag)aim(p)}
 function fire(){
  if(shot)return;
  shot=trace(a);drag=false;last='';toss=.48;ai=0;target=null;sound('rain');
  burst(hand,'#deff74',9,116)
 }
 function up(p){if(drag){aim(p);fire()}}
 function key(k){
  if(shot)return;
  if(k===' '){fire();return}
  a=clamp(a+(k==='ArrowLeft'?-1:1)*half*(n>=6?.65:2),-1.27,1.27)
 }
 function bot(dt){
  if(shot)return;
  if(target===null)target={from:a,to:best()};
  ai+=dt;
  const u=clamp(ai/.92),q=mix(target.from,target.to,u*u*(3-2*u)),p=pt(hand.x+sin(q)*229,hand.y-cos(q)*229);
  if(!drag)down(p);else move(p);
  if(ai>1.19)up(p)
 }
 function tick(dt){
  for(const e of enemies)e.f=max(0,e.f-dt);
  if(clear>0){clear-=dt;if(clear<=0)win();return}
  toss=max(0,toss-dt);
  const s=shot;if(!s)return;
  s.z=min(s.L,s.z+dt*800);
  while(s.j<s.path.length-1&&s.path[s.j].d<=s.z){
   const p=s.path[s.j++];burst(p,'#ffdc78',8,122);sound('koi')
  }
  while(s.k<s.hits.length&&s.hits[s.k].d<=s.z){
   const {e,dx,dy}=s.hits[s.k++];e.h--;e.f=.54;e.cut=atan2(dy,dx);s.combo++;
   burst(e,'#baff50',17,186);burst(e,'#fff2a7',13,115);sound('hit');
   if(!e.h)score++;
   if(!alive().length){clear=.52;burst(e,'#ffeb6a',30,206);return}
  }
  if(s.z>=s.L){
   if(!s.combo){
    last=!s.spared?'Keep the gold flowers safe':
     n===7?'Follow the lit number':
     (n===4||n===9)&&s.seen?'Catch both ends in one throw':
     royal&&s.blocked&&alive().length>1?'Take out the four guards first':
     s.blocked&&banks(alive()[0])===2?'Bounce twice before the strike':
     s.blocked?'Bank off a wall or jade stone':'Aim the dots through a weed';
    fail++;
    if(!s.spared||fail%3===0)hit(hand,last);else say(last,1.5)
   }else{
    fail=0;
    if(n===3&&s.hits.some(h=>h.e.h))sound('rain');
    if(s.combo>=2)say(s.combo+' in one throw!',1.25);
    else if(n===3&&s.hits[0].e.h)say('Shell cracked!',.85);
    if(n===3)for(const {e} of s.hits)if(e.h===1){e.from=pt(e.x,e.y);e.x=[71,216,358][e.i];e.y=[332,157,332][e.i];e.f=.54}
   }
   shot=null
  }
 }
 function leaf(p,size){
  c.save();c.translate(p.x,p.y);c.rotate(now*(shot?16:2));c.scale(size,size);
  glow(0,0,52,'#d8ff4c',.63);
  for(let i=0;i<5;i++){
   c.rotate(T/5);
   c.beginPath();c.moveTo(-5,3);c.quadraticCurveTo(-9,-13,11,-28);c.quadraticCurveTo(6,-9,9,-6);c.quadraticCurveTo(8,0,-5,3);
   c.fillStyle=i%2?'#4ea629':'#8cd327';c.fill();edge('#153a14',2.6);edge('#fff9b9',1.5);
   c.beginPath();c.moveTo(0,-3);c.quadraticCurveTo(-1,-10,9,-24);edge('#eaff88',1.3)
  }
  disk(0,0,7,'#ffdb69');disk(0,0,4,'#613621');star(0,0,4,'#fffad2');c.restore()
 }
 function bamboo(x,y,length,angle){
  c.save();c.translate(x,y);c.rotate(angle);
  const g=c.createLinearGradient(-6,0,6,0);
  ['#0e312c','#956337','#ffd778','#794326','#163627'].forEach((v,i)=>g.addColorStop(i/4,v));
  c.fillStyle=g;c.fillRect(-6,0,12,length);
  for(let j=3;j<length;j+=57){
   oval(0,j,7,3.6,'#31231c');oval(0,j-1,7,1.6,'#fbe794');
   if(j>13&&j<length-12)for(let i=-1;i<=1;i++)oval(i*3,j+7,2.2,11,i?'#428237':'#96bc3c',-.57*i)
  }
  c.restore()
 }
 function draw(){
  shade(69,491,'#04172300','#04262659','#08222e65','#04142700');
  bamboo(6,92,411,-PI/2);bamboo(6,92,419,0);bamboo(426,92,419,0);
  for(const p of rocks){
   const r=p.r;
   arch(p.x,p.y+r*.45,now*.65,.6);
   c.save();c.translate(p.x,p.y);
   oval(2,7,r+3,r,'#01222994');
   const g=c.createLinearGradient(-r,-r,r,r);
   g.addColorStop(0,'#dcffd1');g.addColorStop(.36,'#7dba88');g.addColorStop(.4,'#427964');g.addColorStop(1,'#163c3d');
   disk(0,0,r,g);edge('#142b2b',3);ring(0,0,r,r,'#cff794',1.6);
   ring(0,0,r*.74,r*.74,'#ffc467',2);star(0,0,r*.5,'#ffd373');
   for(let j=0;j<3;j++)oval(8*j-r*.8,r*.61,8,3.6,j===1?'#44752c':'#94b635',j-.78);
   c.restore()
  }
  if(n===4||royal){
   for(const e of alive()){
    if(royal&&!e.i||paired(e)&&twin(e).i<e.i)continue;
    const p=paired(e)?twin(e):enemies[0],ink=n===5?'#eaabff':e.i>=2?'#6be9ff':'#ffe364';
    const len=dist(e,p),q=blend(e,p,.5);q.y+=56+8*sin(now+e.i);
    c.beginPath();c.moveTo(e.x,e.y);c.quadraticCurveTo(q.x,q.y,p.x,p.y);edge('#16301e',9);edge('#49772a',6);edge(ink,2.3);
    for(let j=33;j<len-26;j+=24){
     const v=j/len,r=blend(blend(e,q,v),blend(q,p,v),v);
     oval(r.x,r.y,5,9,'#48892d',j%4-.55);disk(r.x,r.y,2.1,ink)
    }
   }
  }
  for(const p of flowers){
   const y=p.y+2*sin(p.x+now*2);
   glow(p.x,y,55,'#ffce27',.6);ring(p.x,y,28,28,'#ffed94',1.5);
   flora(3,p.x,y+12,57,31);flora(0,p.x,y,49)
  }
  const s=shot||trace(a);
  const ink=s.spared?s.hits.length?'#bafa77':'#ffe5a1':'#ff8274';
  if(!shot){
   for(let d=(now*57)%15;d<s.L;d+=15){
    const p=at(s,d);c.save();c.globalAlpha=d>s.path[1].d?.79:1;
    disk(p.x,p.y,3.65,'#061912ab');disk(p.x,p.y,2.36,ink);c.restore()
   }
   for(const p of s.path.slice(1,-1)){
    glow(p.x,p.y,28,ink,.62);ring(p.x,p.y,7,7,ink,1.5);star(p.x,p.y,5,'#fffceb')
   }
  }
  for(const e of enemies){
   const v=e.from&&e.h&&!shot?blend(e,e.from,pow(e.f/.54,2)):e,{x}=v,i=e.i,y=v.y+2.6*sin(now*2+i),queen=royal&&!i;
   arch(x,y+24,now*.65+i*.3,.66);
   if(!e.h){
    const u=1-e.f/.54;
    const size=32*min(1,u*2);
    if(u>0){flora(3,x,y+13,1.5*size,.83*size);flora(i%3,x,y,size)}
    if(u<1)for(const k of [-1,1]){
     c.save();c.translate(x-k*sin(e.cut)*u*56,y+k*cos(e.cut)*u*43-27*sin(PI*u));c.globalAlpha=1-u;
     c.rotate(e.cut+k*u);c.beginPath();c.rect(-67,k>0?0:-67,134,67);c.clip();c.rotate(-e.cut);sprite(img.cast,banks(e)||queen?3:2,0,0,80);c.restore()
    }
    continue
   }
   const lit=!shot&&s.hits.some(h=>h.e===e),rr=queen?44:34;
   oval(x,y+19,32,13,'#071625a6');
   if(lit){
    glow(x,y,64,ink,.83);ring(x,y,rr+5,rr+5,ink,2.5);
    for(let j=0;j<4;j++){const k=PI*.5*j+now;star(x+(rr+5)*cos(k),y+(rr+5)*sin(k),5,'#fffdcc')}
   }
   c.save();c.translate(x,y);c.rotate(.076*sin(now*3.6+i));
   const z=e.h>1||banks(e)||queen?3:2;
   for(const b of [-1,1]){
    c.save();c.beginPath();c.rect(-60,b===1?0:-60,120,60);c.clip();
    sprite(img.cast,z,0,-b*(2+1.6*cos(now*4+i)),rr*2.33);c.restore()
   }
   if(e.h===2||banks(e)){
    disk(0,0,rr,'#b76de82b');
    ring(0,0,rr,rr,'#f4c6ff',2);ring(0,0,rr-3,rr-3,'#ffefe7',2.3,3.73,4.78);
    if(guard(e))ring(0,0,rr+4,rr+4,'#ffb85b',2.6)
    if(banks(e)===2)ring(0,0,rr+5,rr+5,'#87faff',2)
   }
   if(n===7){
    const active=!guard(e);
    if(active)glint(pt(0,0),40);
    else disk(0,0,34,'#0d183f95');
    disk(0,18,15,active?'#9c480d':'#0a203b');
    ring(0,18,15,15,active?'#ffee69':'#becce0',2);
    dotLabel(0,18,String(e.i+1),active?'#fff49c':'#d4e5f8')
   }
   if(e.f)glow(0,0,61,'#fffaca',e.f*1.6);
   c.restore()
  }
  arch(216,539,now*.64,.9);oval(216,537,85,12,'#0b2428ba');flora(3,216,539,162,50);
  c.save();c.translate(179,481+1.7*sin(now*3));c.scale(toss>.16&&a<0?-1:1,1);
  warrior(toss>.16?1:shot?2:0,0,shot?13:0,114);c.restore();
  if(clear>0){
   const p=at(s,s.z);star(p.x,p.y,clear*88,'#ffe873');glow(p.x,p.y,117,'#ecff6a',clear*1.4)
  }else if(shot){
   const trail=[];for(let d=max(0,s.z-122);d<s.z;d+=4)trail.push(at(s,d));
   const p=at(s,s.z);trail.push(p);path(trail);edge('#9dff4470',18);edge('#ffe464',6);edge('#ffffd1',3);
   leaf(p,.88)
  }else leaf(hand,1.13+.075*sin(now*4))
 }
 return {draw,tick,bot,down,move,up,key,status:()=>score+' / '+enemies.length+' weeds',hint:()=>drag&&!shot&&!trace(a).spared?'Red trail! Steer clear of flowers':[
 'Drag to aim, release to throw',
 'Bounce off a wall or stone first',
 'Hit weeds and spare the gold flowers',
 'Crack each shell and chase the weeds',
 'Cut both ends of a vine in one throw',
 alive().length>1?'Cut the four guards first':'Bank a shot at the queen',
 'Bounce twice before hitting the weeds',
 'Hit the numbered weeds in order',
 'Bank the blade and spare the flowers',
 alive().length>1?'Cut each linked pair in one throw':'Bounce twice to crack the queen’s shell'
 ][n]}
}
