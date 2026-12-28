function sneak(n){
 const route=[
  [[72,488],[334,445],[92,385],[337,319],[213,265]],
  [[360,468],[218,429],[74,486],[91,346],[294,372],[212,265]],
  [[67,476],[119,381],[301,489],[358,360],[217,313],[92,345],[213,265]],
  [[332,488],[94,429],[151,346],[328,388],[352,277],[213,265]],
  [[83,464],[316,482],[365,390],[250,331],[82,416],[66,315],[213,265]],
  [[339,485],[333,304],[93,467],[126,288],[353,398],[213,265]],
  [[66,500],[324,484],[367,382],[251,393],[98,424],[76,321],[220,300],[329,324],[213,265]],
  [[350,486],[81,462],[119,370],[367,396],[316,307],[72,314],[213,265]],
  [[69,487],[213,451],[362,489],[352,385],[78,387],[80,302],[242,339],[337,278],[213,265]],
  [[347,492],[198,461],[69,498],[101,396],[310,416],[366,348],[221,324],[73,335],[213,265]]
 ][n].map(([x,y])=>pt(x,y));
 const rail=lineInfo(route),pos=d=>along(rail,d),safeAt=n>=2?[.268,.538,.812]:[];
 const cycles=[[2.35,1.25],[1.33,.85,2.43,1.53],[1.51,1.21],[1.83,1.05,1.02,.86,2.36,1.25],[1.67,1.17,1.21,.85],[1.21,.93,1.81,.92,1.09,1.37],
  [2.6,1,1.72,.86],[2.16,1.16,1.62,1.01],[1.77,1.49,1.51,1.71],[2.29,1.13,1.77,1.02,1.56,1.22]][n];
 const locks=n===7?[.268,.538,.812]:n===9?[.268,.812]:[];
 const lanterns=n===6?[.174,.644]:n===9?[.128,.417,.668]:[];
 let d=0,t=0,phase=0,left=cycles[0],run=false,safe=0,cool=0,flashAt=-1,alert=0,lock=0,charge=0;
 const locked=()=>d>=locks[lock];
 const lamp=j=>lanterns[j]+sin(t*2.41+j*.91)*.092;
 const lit=(margin=0)=>lanterns.some((_,j)=>abs(lamp(j)-d)<.036+margin);
 // Gusts separate the drifting cloud from the runner. Waiting for the next
 // patch of cover becomes part of the route instead of one continuous hold.
 const cloud=j=>(t*.146+.039*sin(t*1.16)+j/3)%1;
 const inCloud=()=>n===8&&[0,1,2].some(j=>abs(cloud(j)-d)<.053);
 const travel=()=>pos(d),fog=j=>j*.34+.17+sin(t*.84+j)*.08;
 const masked=()=>inCloud()||safeAt.some(s=>abs(d-s)<.041)||(n===4&&[0,1,2].some(j=>abs(d-fog(j))<.083))||((n===3||n===5)&&!(n===5&&phase===5)&&((floor(phase/2)%2===0&&travel().x>240)||(floor(phase/2)%2===1&&travel().x<194)));
 function press(){run=true}
 function release(){run=false}
 const danger=()=>phase%2===1;
 const advance=()=>{phase=(phase+1)%cycles.length;left=cycles[phase];if(danger())sound('bite')};
 function tick(dt){
  t+=dt;cool=max(0,cool-dt);left-=dt;if(left<=0)advance();
  if(locked()){
   if(!run)charge+=dt;
   if(charge>=.63){
    charge=0;lock++;circle(travel(),58,'#c2ff8c');sound('koi');say('Gate open',.59)
   }
   return
  }
  if(run&&cool<=0){
   if((danger()||lit())&&!masked()){
    alert+=dt;
    if(alert>.19){const p=travel();hit(p,lit()?'Let the lantern pass':'Spotted! Release to hide');d=safe;release();cool=.77;alert=0;flashAt=t}
   }else{
    const speed=n===8?(inCloud()?.13:.086):n>2?.127:.156;
    alert=0;d=min(locks[lock]??1,d+dt*speed*(n===4?.93:1));
    if(d>=.268&&safe===0||d>=.538&&safe<.538||d>=.812&&safe<.812){
     safe=d>=.812?.812:d>=.538?.538:.268;
     burst(travel(),'#d8ff67',16,140);sound('rain')
    }
    if(d>=1){release();win()}
   }
  }else alert=0
 }
 function draw(){
  const p=travel(),sleep=!danger(),warn=sleep&&left<.58,here=masked();
  shade(171,510,'#090c2900','#0a073484','#021327ce');
  const glowEye=(x,y,u,i)=>{
   const patrol=n===3||n===5,turn=1+floor(phase/2)%2,active=!patrol||i===turn||n===5&&phase===5;
   const tone=!active?'#aca5da':sleep?warn?'#ffc749':'#73f6da':'#ff4722',z=!active?.05:sleep?warn?.38:.06:1,dx=sin(now*4+i)*.07;
   if(active&&(!sleep||warn)){
    c.save();c.translate(x,y+14);c.rotate(dx);
    path([pt(0,0),pt((patrol&&i===2?178:-44)-x,370),pt((patrol&&i===1?254:480)-x,370),pt(0,0)]);
    const g=c.createLinearGradient(0,0,0,400);g.addColorStop(0,tone+'a1');g.addColorStop(1,tone+'10');c.fillStyle=g;c.fill();
    edge(tone+'78',1.5);c.restore()
   }
   glow(x,y,120,tone,.38);
   eye(x,y,u,1,z);oval(x,y-11,20,3+15*z,'#230c11');
   if(z<.1){ring(x,y-15,20,7,'#bdf9d3',2.6,0,PI)}
   else{oval(x,y-11,17,2+11*z,'#ffbf15');oval(x+sin(now*3)*4,y-11,5,2+12*z,'#2f071f');disk(x+5,y-15,3,'#ffffda')}
   ring(x,y,u*.52,u*.52,tone,3,-PI/2,-PI/2+T*left/cycles[phase])
  };
  if(n===3||n===5){
   glowEye(122,160,93,1);glowEye(311,160,93,2)
  }else glowEye(216,160+sin(now*2)*5,123,0);
  for(let i=36;i>=0;i--){
   const a=i/36,q=pos(a);
   oval(q.x,q.y+6,19,9,'#050a19b5');oval(q.x,q.y+3,17,8,'#101327');
   oval(q.x,q.y,17,8,a<d?'#8e8244':i%2?'#635674':'#51496a');
   oval(q.x-4,q.y-3,10,2,'#fbdfd857');
   if(a>d)disk(q.x,q.y,2.7,'#fee699')
  }
  for(const a of [.268,.538,.812,1]){
   const q=pos(a);
   if(safeAt.includes(a)){flora(3,q.x,q.y-4,78,49);if(a>d)star(q.x,q.y-14,6,'#98ffb4')}
   if(a>d)mote(pt(q.x,q.y-18),a===1?1.6:.68)
   else flora((n+floor(10*a))%3,q.x,q.y-10,40)
  }
  if(n===8)for(let j=0;j<3;j++){
   const q=pos(cloud(j));glow(q.x,q.y,79,'#bbaaff',.46);
   for(let k=-1;k<=1;k++)oval(q.x+k*17,q.y-4+7*abs(k),30,18,'#b8ddff7a');
   ring(q.x,q.y+2,51,21,'#c9feff',1.6)
  }
  lanterns.forEach((_,j)=>{
   const q=pos(lamp(j));
   glow(q.x,q.y,59,'#ff4209',.9);ring(q.x,q.y,35,18,'#ffb257',2);
   path([pt(q.x-27,q.y),pt(q.x,q.y-45),pt(q.x+27,q.y)]);
   c.fillStyle='#ff93305a';c.fill();
   oval(q.x,q.y-44,14,19,'#7d2818');oval(q.x,q.y-44,12,16,'#ff6221');
   oval(q.x,q.y-44,7,15,'#ffcb45');star(q.x,q.y-44,8,'#ffffe0')
  });
  for(let i=lock;i<locks.length;i++){
   const g=pos(locks[i]);
   for(let j of [-1,1]){
    path([pt(g.x+20*j,g.y),pt(g.x+20*j,g.y-37)]);edge('#501e16',8);edge('#e95321',5)
   }
   path([pt(g.x-32,g.y-44),pt(g.x,g.y-38),pt(g.x+32,g.y-44)]);edge('#331214',11);edge('#f89f2f',5);
   if(locked()&&lock===i)ring(g.x,g.y-27,39,39,'#bcff85',5,-PI/2,-PI/2+T*charge/.63)
  }
  const hide=!run||here;
  oval(p.x,p.y+2,34,8,'#040c23a8');
  if(mode==='ready'||!hide)ghost(pt(p.x,p.y-39),91,run?1:0,cos(p.angle)<0?-1:1);
  else{
   ghost(pt(p.x,p.y-30),80,2);flora(3,p.x,p.y-5,97,47);
   glow(p.x,p.y-8,55,'#4cefab',.22);star(p.x-21,p.y-15,6,'#b5ffbb')
  }
  if(t-flashAt<.58)glow(p.x,p.y,113,'#ff3f2d',.5);
  const calm=here||sleep&&!warn&&!lit(.01);
  if(mode!=='ready')dotLabel(216,229,locked()?'RELEASE':here?'COVERED':calm?'MOVE':'HIDE',locked()?'#ffe07e':calm?'#abffcc':'#ff9c66',17);
  if(n>=4){
   for(let j=0;j<3;j++){const s=fog(j),q=pos(s);if(n===4){glow(q.x,q.y,92,'#d3d6ff',.52);ring(q.x,q.y,64,28,'#ccddff80',1.2)}}
   shade(317,127,'#b799e800','#ccbff537','#9ba1f000')
  }
 }
 function hint(){
  if(locked())return 'Release until the gate opens';
  if(masked()&&danger())return 'Move while covered or release to hide';
  if(danger()||lit(.01))return 'Release to hide in the leaves';
  if(left<.58)return 'The eye is opening · Let go!';
  if(n===8)return 'Hold to follow a cloud for cover';
  if(n===7)return 'Hold to run · Release at each gate';
  return lanterns.length?'Hold to run · Hide from lanterns':'Hold to run while the eye sleeps'
 }
 return {draw,tick,down:press,up:release,move(){},key:press,keyUp:release,cancel:release,
 bot(){if(!locked()&&cool<=0&&(inCloud()||(!danger()&&left>.25&&!lit(.008))))press();else release()},
 status:()=>floor(d*100)+'% to the shrine',hint}
}

function graft(n){
 const puzzle=[
  [[73,341]],[[360,71]],[[57,271],[371,143]],[[220,90],[220,351]],[[58,325],[362,85]],[[375,103],[47,334],[67,289]],
  [[60,351],[364,80],[91,326]],[[75,338],[364,83],[73,301]],[[352,125],[84,327],[347,142]],[[68,293],[363,138],[73,301],[350,126]]
 ][n];
 let r=0,s=0,ink=[],going=false,fruit,rail=null,v=0,time=0,demo=0,tr=[],blossomed=0,passed=0;
 const a=()=>puzzle[r][0],end=()=>puzzle[r][1],sg=()=>Math.sign(end()-a()),jar=()=>pt(end()+((n===3||n===5||n===9)?50*sin(time*2.02):0),479);
 const gate=()=>pt(mix(a(),end(),.5),n>=4?271:n===0?323:237),startPos=()=>pt(a(),165);
 const offset=()=>sin(time*1.5+r*2)*43;
 const flip=(x,y)=>pt(sg()===1?x:432-x,y);
 function gates(){
  if(n<4)return [];
  if(n<6)return [gate()];
  if(n===6)return [flip(145+22*r,249),flip(258+14*r,339)];
  if(n===7)return [flip(254+21*r,230),flip(111+17*r,331)];
  if(n===8)return [flip(162+offset(),239),flip(271-offset(),345)];
  return [flip(251+15*r,213),flip(108+offset()*.64,297),flip(228-r*18,378)]
 }
 function obstacles(){
  if(n===1)return [pt(230,328)];
  if(n===2)return [pt(mix(a(),end(),.54),337)];
  if(n===7)return [flip(100,265),flip(318,319),flip(179,431)];
  if(n===8)return [flip(264,198),flip(138,399)];
  if(n===9)return [flip(42,241),flip(352,294),flip(48,376)];
  if(n>=4)return [pt(mix(a(),end(),.49),370),pt(mix(a(),end(),.49),172)];
  return []
 }
 function guide(){
  if(n>=6)return [pt(a()-sg()*21,187),pt(a(),191),...gates(),pt(jar().x,410)];
  return [pt(a()-sg()*24,213),pt(a(),218),gate(),pt(mix(a(),jar().x,.78),n===1||n===2?254:305),pt(jar().x,405)]
 }
 function resetFruit(){ink=[];going=false;rail=null;tr=[];fruit=startPos();v=s=demo=passed=0}
 resetFruit();
 function down(p){if(!going&&!blossomed)ink=[p]}
 function move(p){if(!going&&ink.length&&ink.length<400&&dist(p,ink.at(-1))>3)ink.push(p)}
 function up(p){
  if(going||!ink.length||blossomed)return;move(p);
  if(ink.length<2||lineInfo(ink).length<31){say('Draw a downhill vine first',1);ink=[];return}
  if(dist(ink.at(-1),fruit)<dist(ink[0],fruit))ink.reverse();
  for(let j=1;j<ink.length&&(n<6||ink[0].y<fruit.y-18);j++){
   const m=ink[j-1],k=ink[j];
   if((a()-m.x)*(a()-k.x)<=0&&max(m.y,k.y)>fruit.y){
    const y=mix(m.y,k.y,clamp((a()-m.x)/(k.x-m.x||1)));
    ink=[pt(a(),y),...ink.slice(j)];break
   }
  }
  if(abs(ink[0].x-a())<59&&ink[0].y>fruit.y-18&&ink[0].y<347){
   rail=lineInfo([fruit,pt(a(),max(ink[0].y,fruit.y)),...ink,pt(ink.at(-1).x,510)]);
  }else rail=lineInfo([fruit,pt(fruit.x,537)]);
  going=true;v=88;s=0;sound('rain')
 }
 function fail(msg){hit(fruit,msg);resetFruit()}
 function tick(dt){
  if(!going&&!blossomed)time+=dt;
  if(blossomed){
   blossomed-=dt;
   if(blossomed<=0){
    if(r+1>=puzzle.length){blossomed=.01;win();return}
    blossomed=0;r++;time=0;resetFruit()
   }
   return
  }
  if(!going)return;
  s+=v*dt;const before=fruit;fruit=along(rail,s/rail.length);v=min(480,v+dt*490);
  if(fruit.y<before.y-1&&fruit.y<190){fail('Keep your vine sloping down');return}
  if(!tr.length||dist(tr.at(-1),fruit)>7){tr.push(fruit);if(tr.length>8)tr.shift()}
  const hoops=gates();
  if(passed<hoops.length&&dist(fruit,hoops[passed])<(n>=6?37:48)){
   circle(hoops[passed],48,'#d0ff69');burst(hoops[passed],'#fbfba7',8,77);sound('rain');passed++
  }
  if(obstacles().some(o=>dist(fruit,o)<42)){fail('Curve around the thorns');return}
  if(fruit.y>=441||s>=rail.length){
   if(passed<hoops.length){fail(hoops.length===1?'Pass through the golden hoop':'Follow the numbered hoops in order');return}
   if(abs(fruit.x-jar().x)<61){
    blossomed=.96;going=false;burst(jar(),'#ffe872',35,210);circle(jar(),91,'#bdff71');sound('koi');scoreAt(jar(),'Planted!')
   }else fail('End the vine above the pot')
  }
 }
 function draw(){
  const b=jar(),p=startPos(),heroX=p.x<216?350:82;
  shade(0,586,'#00150a19','#05150858','#04181126');
  c.save();c.translate(heroX,173);if(p.x<216)c.scale(-1,1);
  path([pt(-108,-3),pt(-24,0),pt(66,13)]);edge('#351915',17);edge('#97602c',11);edge('#d29e4c',3);
  flora(3,-28,5,136,44);warrior(2,0,-31,98);c.restore();
  if(!going&&!blossomed&&(!ink.length&&n===0||mode==='ready'))guideLine(guide());
  for(let j=0;j<3;j++){const x=p.x+sin(j*2.1)*14;path([pt(x-13,61),pt(x,101),pt(x,p.y-28)]);edge('#2b4821',6);edge('#79aa24',3)}
  flora(3,p.x,p.y-40,101,60);
  for(const o of obstacles()){glow(o.x,o.y,52,'#cf3429',.73);c.save();c.translate(o.x,o.y);c.rotate(now*.9);c.drawImage(img.pod,-31,-31,62,62);c.restore()}
  gates().forEach((g,i)=>{
   const radius=n>=6?29:35;
   ring(g.x,g.y,radius,radius,'#5a380c',8);
   ring(g.x,g.y,radius,radius,i<passed?'#bbff71':'#ffce58',5);
   if(i===passed)glint(g,radius+1);
   if(n>=6)dotLabel(g.x,g.y,String(i+1),i<passed?'#bbff71':'#fffac9',20)
  });
  if(ink.length>1){
   path(ink);edge('#162a16',14);edge('#5b9620',10);edge('#bff454',3.5);
   const q=lineInfo(ink);
   for(let j=6;j<q.length;j+=max(22,q.length/76)){const p=along(q,j/q.length);oval(p.x,p.y+4,10,5,j%4?'#61c744':'#a8ef59',p.angle+.8)}
  }
  oval(b.x,b.y+35,63,13,'#102115a9');flora(4,b.x,b.y,126,117);glow(b.x,b.y-23,76,'#c3ff6a',.26);
  if(blossomed){flora(3,b.x,b.y-36,118,65);bud(pt(b.x,b.y-74),r%3,98*clamp((1-blossomed)*3))}
  else{
   for(let j=0;j<tr.length;j++)glow(tr[j].x,tr[j].y,11,'#ffb129',.34);
   const k=fruit;glow(k.x,k.y,58,'#ffda3f',.86);c.save();c.translate(k.x,k.y);c.rotate(.47+now*1.2);
   oval(0,0,17,23,'#70310a');oval(0,-2,16,21,'#e7921e');oval(-2,-5,12,17,'#ffce42');oval(-7,-8,4,8,'#fff7a8');c.restore();star(k.x+9,k.y-12,7,'#ffffff')
  }
 }
 function key(){if(going||blossomed)return;ink=guide();up(ink.at(-1))}
 function bot(dt){
  if(going||blossomed)return;
  demo+=dt;
  const complete=n>=6?2:1.18;
  if(demo>.4&&demo<complete){
   const sketch=lineInfo(guide());
   ink=Array.from({length:37},(_,i)=>along(sketch,clamp((demo-.4)/(complete-.4))*i/36))
  }
  if(demo>=complete)key()
 }
 function hint(){
  if(blossomed)return 'A new flower!';
  if(going)return 'Follow the seed';
  if(n>=6)return ['Draw through both hoops to the pot','Zigzag through hoops 1 and 2','Release to lock the moving hoops','Join 1, 2, 3 and the moving pot'][n-6];
  return n>=4?'Draw a vine through the gold hoop':n===3?'Draw a ramp to the moving pot':'Draw a vine from seed to pot'
 }
 return {draw,tick,down,move,up,key,bot,hint,cancel(){if(!going)ink=[]},
  status:()=>min(puzzle.length,r+Number(blossomed>0))+' / '+puzzle.length+' seeds planted'}
}
