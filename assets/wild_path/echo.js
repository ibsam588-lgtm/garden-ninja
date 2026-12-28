function echo(n){
 const [count,patterns]=[
  [3,['021','1021']],
  [4,['103','2013']],
  [4,['0231','30210']],
  [5,['1x340','03x2x41']],
  [6,['0342','51203']],
  [6,['0542','24310','405231']],
  [5,['11044','220033','4332110']],
  [6,['0351','42130','351042']],
  [6,['0412','50324','235140']],
  [6,['2x403x1','51032','402153']]
 ][n];
 const mirror=n===4||n===7;
 const spin=n===2?.39:n===5?.51:n===8?-.32:0;
 const glowColors=['#ff8da4','#ffce48','#69ecff','#ffe779','#ff617f','#b5a3ff'];
 const tempo=max(.58,.78-.035*n),home=pt(216,315);
 let round=0,step=0,index=0,timer=.54,angle=0,phase=0,selected=-1,auto=-1,wait=.62,streak=0;
 let active=-1,thorn=false,shine=0,jump=2,land=-1,from=home,trail=[],combo=0;
 const sequence=()=>patterns[round],clean=()=>sequence().replace(/x/g,'');
 const opposite=()=>n===8||n===9&&round===2;
 const reverse=()=>n===1||n===5||n===7||n===9&&round===1;
 function goal(){
  const z=clean(),i=Number(z[reverse()?z.length-1-index:index]);
  return mirror?i^1:opposite()?(i+count/2)%count:i
 }
 function pad(i){
  if(i<0)return home;
  const a=angle+i*T/count-PI/2+(count===6?PI/6:0);
  const x=mirror?216+(i%2?128:-128):216+147*cos(a);
  const y=mirror?180+floor(i/2)*137:315+(count===6?145:139)*sin(a);
  return pt(x+3*sin(now*1.7+i),y+3*cos(now*2.1+i*7))
 }
 function position(){
  const p=pad(land),u=clamp(jump/.33),v=sin(u*PI);
  return pt(mix(from.x,p.x,u),mix(from.y,p.y,u)-min(57,max(20,(p.y-135)*.5))*v)
 }
 function hop(i){
  from=position();land=i;jump=0
 }
 function light(i,bad=false){
  active=i;shine=1;thorn=bad;
  const p=pad(i);
  sound(bad?'bite':i%3===0?'koi':i%3===1?'rain':'hit');
  burst(p,bad?'#fc5233':glowColors[i],12,82)
 }
 function replay(){
  phase=0;step=index=streak=0;selected=auto=active=-1;trail=[];timer=.48;shine=0;hop(-1)
 }
 function choose(i){
  if(phase!==1)return;
  if(i<0){replay();return}
  selected=-1;
  if(i!==goal()){
   light(i,true);streak=0;phase=2;timer=.86;hit(pad(i),'Listen again');return
  }
  hop(i);light(i);trail.push(i);index++;streak++;combo=.55;
  if(index===clean().length){phase=3;timer=1.08}
 }
 function down(p){
  if(phase!==1)return;
  let closest=-1,d=48;
  for(let i=0;i<count;i++){
   const r=dist(p,pad(i));
   if(r<min(d,count===3?63:56)){d=r;closest=i}
  }
  if(closest>=0||dist(p,home)<42)choose(closest)
 }
 function key(k){
  if(phase!==1)return;
  if(k===' ')choose(max(0,selected));
  else if(k==='ArrowLeft'||k==='ArrowRight')selected=selected<0?0:(selected+count+(k==='ArrowLeft'?-1:1))%count
 }
 function bot(dt){
  if(phase!==1){wait=.65;auto=-1;return}
  auto=goal();wait-=dt;
  if(wait<=0){choose(auto);wait=.57;auto=-1}
 }
 function tick(dt){
  angle+=dt*spin;timer-=dt;
  jump+=dt;combo=max(0,combo-dt);shine=max(0,shine-dt/(tempo*.89));
  if(jump>=.33&&jump<.33+dt&&land>=0)burst(pad(land),'#91f5ff',14,98);
  if(timer>0)return;
  if(phase===0){
   if(step===sequence().length){phase=1;active=-1;timer=0;return}
   const q=sequence()[step++];
   light(q==='x'?(round+step)%count:Number(q),q==='x');timer=tempo
  }else if(phase===2)replay();
  else if(phase===3){
   if(round===patterns.length-1){phase=4;win()}
   else{round++;replay()}
  }
 }
 function vignette(){
  shade(0,620,'#09093428','#14134267','#051d3877');
  for(let i=0;i<12;i++){
   const x=(i%2?428:3)+21*sin(i*71),y=123+floor(i/2)*82+3*cos(now*1.9+i);
   c.save();c.globalAlpha=.58;sprite(img.lily,0,x,y,83,52);c.restore()
  }
  for(let i=0;i<28;i++){
   const t=(now*.13+i*.59)%1,x=216+202*sin(i*31)+sin(now*.84+i)*15,y=550-t*435;
   const u=sin(PI*t)*(.7+.3*sin(now*2+i));
   glow(x,y,9,'#ffde6b',u*.66);disk(x,y,u*1.8,'#fff4ad')
  }
  if(mirror){
   for(let j=0;j<16;j++)star(216,129+j*24,2+1.7*sin(now*3+j*.25),'#ffffbe');
   for(let i=0;i<6;i+=2){
    const a=pad(i),b=pad(i+1);path([a,b]);edge('#fff1ac48',2)
   }
  }
  if(opposite()){
   for(let i=0;i<count/2;i++){
    const p=pad(i),q=pad(i+count/2);
    path([p,q]);edge('#fffbcd66',2.4);
    for(const u of [.27,.73]){
     const a=blend(p,q,u);star(a.x,a.y,4+sin(now*3),'#fff5a2')
    }
   }
  }
  arch(home.x,home.y+7,now*.36,.9);
  oval(216,323,52,23,'#041317ab');sprite(img.lily,0,216,315,110,70);
  if(phase===1&&land>=0){
   ring(216,313,19,18,'#fff0b2',3,-1.4,3.1);
   path([pt(189,308),pt(197,319),pt(204,307)]);edge('#fff0b2',3)
  }
  for(let j=1;j<trail.length;j++){
   const a=pad(trail[j-1]),b=pad(trail[j]);c.beginPath();c.moveTo(a.x,a.y);
   c.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2-56,b.x,b.y);edge('#1ee8e9a0',5);edge('#fffde4bb',1.5)
  }
 }
 function flower(i){
  const {x,y}=pad(i),ink=glowColors[i];
  const idle=mode==='ready',s=idle?.19+.13*sin(now*2.4+i*1.8):i===active?shine:phase===3?.33:0;
  const bad=!idle&&i===active&&thorn&&s>0,u=count===3?1.1:count>=5?.93:1;
  arch(x,y+9,now*.42+i*.33,.76);
  c.save();c.translate(x,y);c.scale(u,u);
  if(s)glow(0,-6,112,bad?'#ff3925':ink,min(1,.16+s*1.2));
  oval(0,10,55,23,'#01172699');sprite(img.lily,0,0,4,112,73);
  if(s){
   c.save();c.globalAlpha=min(1,s*2);
   const hue=bad?'#ff5041':'#fff3a2';
   ring(0,1,58+13*(1-s),42+11*(1-s),hue,2.5);
   for(let j=0;j<8;j++)star(54*cos(j*PI/4+now),43*sin(j*PI/4+now),5*s+1,hue);
   c.restore()
  }
  if(bad){
   disk(0,-7,27,'#4b1118');
   for(let j=0;j<8;j++){c.rotate(PI/4);path([pt(-8,-20),pt(0,-37),pt(8,-20)]);c.fillStyle='#f24236';c.fill()}
   for(let d of [1,-1]){path([pt(-11,-11*d),pt(11,11*d)]);edge('#fff1bf',5)}
  }else{
   const sz=57+s*41,Y=-11-s*15;
   c.save();c.globalAlpha=idle||phase===1?1:.72+s*.28;
   if(i<3)sprite(img.lily,i+1,0,Y,sz,sz);else flora(i-3,0,Y,sz);
   c.restore();
   if(s>.26)glow(0,Y,41,'#fffcbe',s*.87)
  }
  if(i===selected||i===auto){
   ring(0,-4,54,45,'#fff6b8',3);
   disk(31,17,9,'#fff7be');ring(31,17,14+2*cos(now*11),14+2*cos(now*11),'#fff8de',2)
  }
  c.restore()
 }
 function draw(){
  c.save();vignette();
  for(let j=0;j<count;j++)flower(j);
  const p=position(),mid=jump<.33,target=pad(land),size=land<0?123:82;
  const face=mid?target.x>from.x?1:-1:p.x>216?-1:1;
  if(mid)for(let j=1;j<=3;j++){
   c.save();c.globalAlpha=.21/j;c.translate(mix(p.x,from.x,j*.15),mix(p.y,from.y,j*.15)-34);
   c.scale(face,1);warrior(1,0,0,75);c.restore()
  }
  c.save();c.translate(p.x,p.y-(land<0?39:29)+sin(now*2)*1.2);c.scale(face,1);
  warrior(mid?1:2,0,0,size);c.restore();
  if(combo)for(let i=0;i<5;i++)star(p.x+47*sin(i*3),p.y-combo*50-36+cos(i*3)*24,combo*12,'#fff398');
  const k=clean().length;
  for(let i=0;i<k;i++){
   const x=216+(i-(k-1)/2)*23,y=529;
   disk(x,y,8,'#061828cd');ring(x,y,7,7,'#e9d197',1);
   if(i<index)star(x,y,8,'#ffe676')
  }
  c.restore()
 }
 return {draw,tick,down,move(){},up(){},bot,key,
  status:()=>phase===1?'Your turn · '+index+' / '+clean().length:phase===2?'Try again':phase>2?'Perfect sequence!':'Watch · '+(round+1)+' / '+patterns.length,
  hint:()=>mode==='ready'?'Tap to start · Remember the glowing blooms':phase===2?'Watch the pattern again':phase>=3?'Every flower remembered!':phase===1&&timer<-5&&timer>-8?'Tap the middle pad to replay':[
   'Repeat the glowing flowers in order','Repeat the pattern backwards','Follow the flowers as they move','Skip each red thorn flash','Tap opposite flowers, left for right','Reverse the order as the flowers turn',
   'Tap twice for every double flash',
   'Reverse the order and swap left with right',
   'Tap across the pond from each flash',
   ['Skip the red thorns','Repeat the pattern backwards','Tap across the pond from each flash'][round]
  ][n]}
}
