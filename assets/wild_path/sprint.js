function sprint(n){
 const track=['aaaaaaa','ababbab','acabccaac','dadbdadcda','eabeceaebe','adcbebaedcbdea',
  'affcafdebfcaff','agcgbgdegagfcgg','ahdhcehgbhhacdh','afghcegfhbchgdehfg'][n];
 const X=86,V=184+9*n,run=[];
 const floorAt=q=>451+13*sin(q/203)+6*cos(q/81)-(n>=8?41*(1+sin(q/241))*.5:0);
 // Wide cloud crossings outlast a plain leap. Leave room to time the second tap.
 const gapWidth=e=>e.type==='h'?V*.55:e.type==='d'?48:0;
 let x=0,h=0,v=0,j=0,f=0,blink=0,land=0,t=0,streak=0,done=false,spring=0;
 let end=0;
 for(let i=0;i<track.length;i++){
  const type=track[i],b='befh'.includes(type),s=type==='e';
  end+=V*(!i?.593:type==='h'?1.92:s?2.08:b?1.78:1.46)+[0,19,43,15,35][i%5];
  run.push({type,q:end,b,s,got:false,bad:false,bounced:false})
 }
 end+=V*1.19;
 const pace=()=>V*(n===5?1+.18*sin(t*2.14):1);
 const nearest=()=>run.find(e=>!e.bad&&e.q>x-25);
 function leap(){
  if(done||j>=2)return;
  burst(pt(X,floorAt(x)-h),j?'#fff9a1':'#b6e862',9,86);
  v=j?451:541;j++;land=0;sound(j===2?'koi':'rain')
 }
 function bot(){
  const e=nearest();if(!e||e.type==='c')return;
  const a=(e.q-x)/pace();
  if(a<(e.type==='h'?.72:.54)&&a>.15&&!j&&!e.s)leap();
  if(e.b&&j===1&&a<.28&&a>0)leap()
 }
 function tick(dt){
  if(done)return;
  t+=dt;x+=pace()*dt;blink=max(0,blink-dt);spring=max(0,spring-dt);land=max(0,land-dt);
  if(j){
   h+=v*dt-505*dt*dt;v-=1010*dt;
   if(h>242){v=min(0,v);h=242}
   if(h<=0){h=j=v=0;land=.12;burst(pt(X,floorAt(x)),'#ddec6e',9,75)}
  }
  for(const e of run){
   const r=e.q-x,g=floorAt(e.q),a=abs(r),u=e.type;
   if(e.s&&!e.bounced&&r<V*.62&&r>V*.37&&h<90){
    e.bounced=true;j=1;v=570;spring=.45;sound('rain');
    burst(pt(X,floorAt(x)-h),'#ff9ace',16,140)
   }
   const gate=u==='g',wide=u==='h',jumpHeight=e.b?146:62;
   if(u!=='c'&&!e.got&&a<(gate?16:40)&&h>(gate?96:jumpHeight)&&(!gate||h<179)){
    e.got=true;f++;streak++;burst(pt(X+r,g-(e.b?236:166)),'#ffda49',14,116);sound('koi')
   }
   if(e.bad||blink>0)continue;
   const broken=gate?a<10&&!e.got:gapWidth(e)?a<gapWidth(e)-3&&h<7:
    u==='c'?a<30&&h>40:a<25&&h<(e.b?154:57);
   if(broken){
    e.bad=true;streak=0;blink=.72;
    hit(pt(X,g-h-37),gate?'One jump through the jade ring':wide?'Jump twice to clear the gap':
     u==='c'?'Stay low under the vines':u==='d'?'Leap the broken bridge':e.b?'Tap again in midair':'Jump over the weed');
    if(gapWidth(e)){h=5;j=1;v=wide?590:384}
   }
  }
  if(x>=end){x=end;done=true;burst(pt(X+65,394),'#ffe575',33,152);win()}
 }
 function hint(){
  const e=nearest();
  if(!e)return 'Deliver the seed to the shrine';
  if(e.type==='c')return 'Stay low under the hanging weed';
  if(e.type==='g')return 'Single jump through the jade ring';
  if(e.type==='f')return 'Double jump over the rising spore';
  if(e.type==='h')return j===2?'Land beyond the cloud':j?'Jump again to reach the next step':'Jump twice across the wide gap';
  if(e.s&&!e.bounced)return 'Run onto the pink spring flower';
  if(e.b&&j===1)return 'Tap again for a double jump';
  if(e.b)return 'Double jump over the tall thorns';
  if(e.type==='d')return 'Tap to jump across the gap';
  return j?'Tap again to jump higher':'Tap to jump over the weeds'
 }
 function beam(a,b,col,w){path([a,b]);edge(col,w)}
 function bamboo(a,b,w){
  const m=atan2(b.y-a.y,b.x-a.x),L=dist(a,b);
  c.save();c.translate(a.x,a.y);c.rotate(m);
  const g=c.createLinearGradient(0,0,0,w);
  ['#faff87','#afdb44','#6d9c22','#4c7c21','#285519','#102f15'].forEach((k,i)=>g.addColorStop(i/5,k));
  c.fillStyle=g;c.fillRect(0,0,L,w);
  beam(pt(0,.4),pt(L,.4),'#e1f998',1.6);
  beam(pt(0,w),pt(L,w),'#103923',2);
  for(let i=0;i<7;i++){
   const u=(.1+.8*((i*17)%11)/11)*w;
   beam(pt(L*i*.087,u),pt(L*(i*.083+.26),u-.44),i%2?'#1a581b69':'#ffff9e77',1.1)
  }
  if(w>15){
   for(let i=-2;i<=2;i++){
    const u=10+i*3.4;beam(pt(u,0),pt(u-4,w),'#492813',4.6);beam(pt(u-1,0),pt(u-5,w),'#c58236',2.4);
    beam(pt(u-1,1),pt(u-2,7),'#ffe19b',1.6)
   }
  }
  c.restore()
 }
 function foliage(a,b,s,flip){
  c.save();c.translate(a,b);c.scale(flip*s,s);c.rotate(.07*sin(a*.031+now*4));
  for(let k=0;k<6;k++){
   c.save();c.rotate(-.75+.31*k);
   const l=36+14*sin(k*3.8);
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.36,-10,l,7);c.quadraticCurveTo(l*.38,5,0,0);
   c.fillStyle=['#215822','#5b9639','#95c74a'][k%3];c.fill();
   beam(pt(1,.1),pt(l*.7,2),'#daee876f',1);c.restore()
  }
  c.restore()
 }
 function shrine(a,b){
  c.save();c.translate(a,b);
  for(const s of [-1,1]){
   beam(pt(s*57,-3),pt(s*49,-164),'#512315',15);
   beam(pt(s*56,-5),pt(s*48,-161),'#e33624',10);
   beam(pt(s*56,-5),pt(s*48,-161),'#ff954b',2);
   glow(s*51,-106,40,'#ff8b21',.7);
   oval(s*51,-103,10,14,'#ff631e');oval(s*51,-103,6,14,'#ffd37b')
  }
  beam(pt(-66,-132),pt(66,-132),'#d94521',11);
  c.beginPath();c.moveTo(-83,-171);c.quadraticCurveTo(0,-140,83,-171);edge('#271e1b',19);edge('#d54416',10);edge('#ffb249',3);
  glow(0,-78,91,'#ffb52a',.82);flora(4,0,-17,86,66);flora(3,0,-45,70,51);flora(n%3,0,-69,51);
  c.restore()
 }
 function deck(){
  const q0=floor((x-X)/89)*89;
  for(let q=q0;q<x+492;q+=89){
   const a=q-x+X,y=floorAt(q);
   bamboo(pt(a+6,y+19),pt(a+103,floorAt(q+89)+20),18);
   if(q%178===0){
    bamboo(pt(a+30,y+26),pt(a-89,y+148),19);
    foliage(a+17,y+30,.92,1)
   }
   bamboo(pt(a,y),pt(a+91,floorAt(q+89)),25)
  }
 }
 function event(e){
  const a=e.q-x+X,b=floorAt(e.q),u=e.type;
  if(a< -62||a>620)return;
  const rise=clamp(1-(a-X-25)/(V*.89));
  const y=b-(u==='c'?165:u==='f'?22+113*rise:e.b?135:25)+sin(now*5+e.q)*4;
  c.save();if(e.bad)c.globalAlpha=.25;
  if(e.s){
   const z=a-V*.61;
   glow(z,b-4,63,'#ff9ada',.57);sprite(img.lily,1,z,b-6,86,e.bounced?25:52);
   for(let k=0;k<2;k++){
    const r=b-42-k*14-7*sin(now*6);
    path([pt(z-13,r+8),pt(z,r),pt(z+13,r+8)]);edge('#711b52',7);edge('#fff1fa',3)
   }
  }
  if(u==='c'){
   for(let i=-1;i<=1;i++){
    const z=a+i*11;
    c.beginPath();c.moveTo(z+i*50,0);c.bezierCurveTo(z-49,103,z+32,180,z,y);
    edge('#301622',11);edge('#992739',6);edge('#de7a36',1)
   }
   foliage(a,y-30,1.32,1);foliage(a,y-25,1.4,-1);
   beam(pt(a-33,b-42),pt(a+36,b-42),'#174317',9);beam(pt(a-33,b-42),pt(a+36,b-42),'#b9f267',4);
   path([pt(a+25,b-54),pt(a+39,b-42),pt(a+25,b-30)]);edge('#e0ff99',5)
  }
  if(u==='g'){
   const mid=b-175;
   c.save();c.translate(a,mid);
   glow(0,0,88,'#8dffc4',.51);
   ring(0,0,39,74,'#154036',13);ring(0,0,39,74,'#2eda92',8);
   ring(0,0,39,74,'#fff8aa',2);
   for(let k=0;k<6;k++){
    const p=k*T/6+now*.78;
    star(39*cos(p),74*sin(p),7,'#fff6a8')
   }
   c.restore()
  }
  if(u==='f'){
   const z=b-13-44*rise;
   for(let k=0;k<4;k++){
    const t=k/4,px=a+13*sin(now*6+k)*rise,py=b-6+t*(y-b);
    glow(px,py,32,'#c974ff',.76);
    disk(px,py,8+6*t,'#642c95');ring(px,py,9+6*t,9+6*t,'#ffc4fd',2)
   }
   c.drawImage(img.pod,a-30,z-30,60,60);
   for(let i=0;i<3;i++){
    const yy=b-154-i*16-5*sin(now*6);
    path([pt(a-12,yy+8),pt(a,yy),pt(a+12,yy+8)]);edge('#6d2165',6);edge('#fff7c4',3)
   }
  }
  if(e.b&&!gapWidth(e)&&u!=='f')for(let i=0;i<3;i++){
   c.save();c.translate(a+sin(now*4+i)*4,b-13-i*39);c.rotate(.25*sin(now*3+i));c.drawImage(img.pod,-35,-33,70,66);c.restore()
  }
  if(!gapWidth(e)&&u!=='g'){
   glow(a,y,60,'#ff4312',.65);c.save();c.translate(a,y);c.rotate(.15*sin(now*3+a*.01));
   for(let i of [-1,1]){
    c.save();c.beginPath();c.rect(-48,i<0?-48:0,96,48);c.clip();
    sprite(img.cast,e.b||u==='c'?3:2,0,-i*(3+3*sin(now*8)),79);c.restore()
   }
   c.restore()
  }else if(gapWidth(e)){
   if(u==='h')for(let d of [-1,1]){
    const z=a+d*gapWidth(e),g=floorAt(e.q+d*gapWidth(e));
    glow(z,g+30,65,'#78f9fc',.7);sprite(img.lily,3,z,g+18,105,47);
    for(let i=0;i<3;i++)oval(z-d*i*33,g+66+6*sin(now*3+i),45,16,'#93f9ff47')
   }
   for(let i=-1;i<2;i++){const r=(now*1.2+i*.33)%1;glow(a+i*31,b+75-r*48,22,'#67ffeb',.45);star(a+i*31,b+75-r*48,5,'#8ffcea')}
  }
  if(u!=='c'&&!e.got){
   const z=b-(e.b?236:166)+sin(now*3.4)*4;
   glow(a,z,53,'#ffae23',.83);disk(a,z,22,'#91431b');ring(a,z,22,22,'#fff598',2);
   flora(0,a,z,42);star(a+17,z-14,6+3*sin(now*5),'#fffbc2')
  }
  c.restore()
 }
 function guide(e){
  if(!e||e.type==='c'||e.q-x>290||e.q<x)return;
  const a=e.q-x+X,y=floorAt(e.q)-(e.b?236:166);
  const reach=(e.type==='h'?.73:.56)*V,start=a-reach;
  c.save();c.setLineDash([4,12]);c.lineDashOffset=-now*31;
  c.beginPath();c.moveTo(start,floorAt(e.q)-40);c.quadraticCurveTo(a,y*2-floorAt(e.q)+40,a+reach,floorAt(e.q)-40);
  edge('#432810be',5);edge('#fff09c',2.6);c.restore();
  if(e.q-x<V*(e.type==='h'?.84:.72)&&!j&&!e.s||e.b&&j===1&&e.q-x<V*.37){
   const Y=floorAt(x)-h-127-7*sin(now*8);
   for(let i=0;i<(e.b?2:1);i++){
    path([pt(X-15,Y+12*i),pt(X,Y-11+12*i),pt(X+15,Y+12*i)]);
    edge('#42271b',8);edge('#ffec68',4)
   }
  }
 }
 function lantern(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  c.rotate(.06*sin(now*2.6+s*7)+(mode==='run'?.11:0));
  beam(pt(0,-230),pt(0,-25),'#35231a',3);
  beam(pt(1,-230),pt(1,-25),'#dd9f47',1);
  glow(0,0,78,'#ff9442',.44+.13*sin(now*4));
  for(let i=-2;i<=2;i++)beam(pt(0,33),pt(i*1.8+sin(now*5+i*.15)*4,57),'#cf461b',2.4);
  for(let i=-1;i<=1;i+=2){beam(pt(-13,i*26),pt(13,i*26),'#291a20',10);beam(pt(-13,i*26),pt(13,i*26),'#f0a734',2)}
  oval(0,0,22,27,'#b83117');oval(0,-1,18,26,'#ff7624');
  glow(0,0,26,'#fff078',.95);
  for(let i=-3;i<=3;i++){
   const w=20-abs(i)*2;
   c.beginPath();c.moveTo(-w,i*6);c.quadraticCurveTo(0,i*7.3,w,i*6);edge('#87351c90',1)
  }
  disk(0,34,4,'#ffcc51');star(0,0,11,'#fff8bc');c.restore()
 }
 function draw(){
  c.save();shade(155,444,'#08211905','#00191d63','#001d28b4');
  for(let i=0;i<5;i++){
   const a=(i*217+9700-x*.36)%970-118;
   c.save();c.globalAlpha=.37;
   bamboo(pt(a,570),pt(a+95,0),14);
   for(let j=0;j<5;j++)foliage(a+77-j*16,111+j*95,1.42,j%2?1:-1);
   c.restore()
  }
  const L=(8970-x*.75)%610-50;
  lantern(L,143,.68);lantern(L+53,184,1);
  for(let i=0;i<11;i++){
   const a=(i*187+59000-x*1.2-now*46)%590-35,b=(112+17*i*i+now*21)%481+89;
   oval(a,b,11,2,i%2?'#dcff87bf':'#ffcc5fbf',sin(i+now))
  }
  c.save();c.beginPath();c.rect(-10,0,452,700);
  for(let e of run)if(gapWidth(e))c.rect(e.q-x+X-gapWidth(e),380,2*gapWidth(e),271);
  c.clip('evenodd');deck();c.restore();
  if(end-x<413)shrine(X+end-x+64,floorAt(end+64));
  guide(nearest());for(const e of run)event(e);
  const y=floorAt(x)-h;
  if(!run.some(e=>abs(e.q-x)<gapWidth(e)))oval(X,y+h+2,44-h*.07,8,'#17231191');
  if(spring>0)glow(X,y-23,68,'#ffa6e3',spring);
  c.save();if(blink>0)c.globalAlpha=.63+.25*sin(now*56);
  c.translate(X,y+2*sin(t*22));const ready=mode==='ready';
  if(!j&&!ready&&!done){
   for(let i=1;i<4;i++)beam(pt(-32,-i*17),pt(-83-10*sin(now*21+i),-i*17+2),'#fff9c85c',2);
  }
  c.rotate(j?-v*.00068:sin(t*22)*.045);
  warrior(ready||done?0:land?2:1,0,ready||done?-57:land?-31:-44,ready||done?113:111);
  glow(-36,-51,25,'#ffc62c',.66);flora(n%3,-36,-51,25);c.restore();
  for(let i=0;i<5;i++){
   const a=(i*123+61600-1.28*x)%616-40;foliage(a,551+sin(i*36)*14,1.56,i%2?1:-1)
  }
  c.restore()
 }
 return {draw,tick,down:leap,move(){},up(){},key:leap,bot,hint,status:()=>floor(100*x/end)+'% · '+f+' blooms'}
}
