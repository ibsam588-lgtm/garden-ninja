function briar(n){
 let stage=0;
 const beds=[pt(86,494),pt(346,494)],health=[3,3],pulse=[0,0];
 const heal=()=>{let i=health[0]<health[1]?0:1;if(health[i]<3){health[i]++;pulse[i]=-.55}};
 const bite=e=>{let i=e.bed;if(health[i]>0)health[i]--;pulse[i]=.42;hit(e,'A flower was eaten')};
 let dash=null,trail=[],focus=pt(216,449),lastFace=1;
 function slash(a){
  if(a.length<2||dist(a[0],a.at(-1))<32||at)return;
  strike(a);dash={path:lineInfo(a),age:0};sound('hit')
 }
 function down(p){pen=true;trail=[p]}
 function move(p){if(pen&&trail.length<400&&dist(p,trail.at(-1))>3)trail.push(p)}
 function up(p){if(!pen)return;move(p);pen=false;slash(trail);trail=[]}
 function key(k){slash(guide(k==='ArrowLeft'?0:k==='ArrowRight'?1:2))}
 function avatar(dt){
  for(let i=0;i<2;i++)pulse[i]=Math.sign(pulse[i])*max(0,abs(pulse[i])-dt);
  if(dash){dash.age+=dt;const q=along(dash.path,dash.age/.24);
   focus=pt(clamp(q.x,55,377),clamp(q.y,115,484));lastFace=cos(q.angle)>0?1:-1;
   if(dash.age>.39)dash=null
  }else focus=blend(focus,at?pt(284,131):pt(216,449),clamp(dt*5));
 }
 function paintBoss(){
  drawBack();for(let k=0;k<2;k++)paintJar(k);
  if(dash){
   const u=clamp(dash.age/.24),curve=Array.from({length:17},(_,i)=>along(dash.path,i/16*u));
   stroke(curve,'#fff69a',6);
   for(let i=1;i<4;i++){c.save();c.globalAlpha=.3/i;ghost(along(dash.path,u-.137*i),101,1,lastFace);c.restore()}
   ghost(focus,112,1,lastFace)
  }else{
   oval(focus.x,focus.y+60,55,9,'#0007138c');arch(focus.x,focus.y+62,now,.62);ghost(focus,mode==='ready'?143:113,at?2:0,at?-1:lastFace)
  }
  drawFront();stroke(trail)
 }

 const arms=[true,true],snaps=[],balls=[],severed=[],hp=[0,0];
 const need=[3,3,3,4,4,5,5,5,6,7][n],seams=[1,1,2,1,2,3,2,2,3,4][n];
 const frozen=[n===7||n===9,n===7||n===9],armored=n===6||n===9,rotating=n===8||n===9;
 let t=0,elapsed=0,next=0,seq=0,hurt=0,landed=0,direct=0,spawnWait=0,splitAngle=0;
 let at=null,wonAt=null,demoSwing=null,idle=0,comeback=0,slashNo=0;
 const side=i=>i?1:-1;
 const head=()=>pt(216+sin(t*1.45)*(stage===0?10:stage===1?55+n*3:22)+hurt*9*sin(now*68),199+sin(t*2.2)*6+(stage===2?39:0)-18*hurt);
 const center=()=>{const p=head();return pt(p.x,p.y+(stage===2?22:16))};
 const roots=i=>{const p=head();return briarPoints(pt(p.x+side(i)*37,p.y+22),pt(beds[i].x,beds[i].y-18),side(i),t)};
 const knot=i=>roots(i)[18];
 const scar=()=>[-.63,.74,-.34][(n+slashNo)%3]+(rotating?.74*sin(t*1.62):0);
 // Let a thorn clear Thornjaw's mouth before accepting an airborne parry.
 const vulnerable=b=>b.y>=(armored?337:277);
 const line=(p,a,d)=>[pt(p.x-cos(a)*d,p.y-sin(a)*d),pt(p.x+cos(a)*d,p.y+sin(a)*d)];
 function guide(i=2){
  if(at)return [];
  if(arms.some(Boolean)){
   if(n===1&&arms[1])return line(knot(1),-.65,61);
   if(arms[0]&&arms[1]&&i===2){const a=knot(0),b=knot(1);return [pt(15,a.y+6),a,pt(215,(a.y+b.y)/2-21),b,pt(418,b.y+5)]}
   return line(knot(arms[i]?i:arms[0]?0:1),-.2,56)
  }
  if(stage===1){
   const near=balls.filter(b=>!b.back&&!b.blue&&vulnerable(b)).sort((a,b)=>b.y-a.y);
   const p=near.find(b=>b.i===i)||near[0];return p?line(p,p.i?-.38:.38,64):[]
  }
  return stage===2?line(center(),scar(),114):[]
 }
 function snap(i,p){
  const pts=roots(i);snaps.push({i,pts,life:0});arms[i]=false;hp[i]=0;hurt=.31;
  const b=beds[i];pulse[i]=-.58;circle(p,60,'#ffeb8c');burst(p,'#abeb47',18,174);burst(p,'#ffb849',13,152);burst(b,'#fff296',18,119);
  for(let j=0;j<9;j++)severed.push({x:p.x,y:p.y,a:j*1.5,u:random()*196-98,v:random()*220-167,life:0});
  sound('hit');shake=.17
 }
 function go(k){
  stage=k;elapsed=0;until=0;shake=.16;idle=0;demoSwing=null;
  if(k===1){spawnWait=.82;seq=0}
  if(k===2){hurt=.85;circle(head(),141,'#ffe98d');sound('koi')}

 }
 function strike(a){
  if(at)return true;
  let broken=0,cracked=false;
  for(let i=0;i<2;i++)if(arms[i]){
   const pts=roots(i);
   if(n===1&&!i&&arms[1])continue;
   const p=n===1||frozen[i]?(across(a,knot(i),34)?knot(i):null):pts.slice(8,31).find(p=>across(a,p,26));
   if(p&&frozen[i]){
    frozen[i]=false;cracked=true;hp[i]=0;shake=.13;burst(p,'#a1eeff',22,189);
    circle(p,69,'#92feff');sound('rain');continue
   }
   if(p){snap(i,p);broken++}
  }
  if(cracked)scoreAt(pt(216,355),'Ice shattered!','#acfaff');
  else if(broken===2){scoreAt(pt(216,355),'Double cut!');heal()}
  else if(broken)scoreAt(pt(216,356),'Vine cut!','#ccff89');
  if(!stage){
   if(!arms.some(Boolean)&&!next)next=.84;
   else if(!broken&&!cracked&&!next)say('Cut through the glowing vines',1);
   return true
  }
  if(stage===1){
   let touched=false;
   for(const b of balls){
    if(b.back||b.spent||!across(a,b,41))continue;
    touched=true;
    if(b.blue){b.spent=true;hit(b,'Leave blue drops to water the flowers');continue}
    if(!vulnerable(b)){say(armored?'Wait for the golden flash':'Wait for it to clear the mouth',.62);continue}
    b.back=true;b.start=pt(b.x,b.y);b.life=0;b.trail=[];
    const perfect=b.y>=373;
    if(perfect){direct++;if(direct%2===0)heal()}
    scoreAt(b,perfect?'Perfect return!':'Reflected!',perfect?'#ffdf73':'#c1fff4');
    burst(b,'#f7db59',21,188);circle(b,66,'#fff9ce');shake=.185;sound('koi')
   }
   if(!touched&&!broken&&!cracked&&balls.some(b=>!b.back))say('Swipe through the flying thorn',.76);
   return true
  }
  if(stage===2){
   const p=center(),ang=scar(),d=a.at(-1),u=a[0],len=dist(u,d);
   let fits=across(a,p,39)&&len>74&&abs(((d.x-u.x)*cos(ang)+(d.y-u.y)*sin(ang))/len)>.78;
   if(!fits){say('Make one long cut along the gold line',1.05);return true}
   slashNo++;hurt=1;shake=.34;sound('hit');burst(p,'#ffe182',33,190);circle(p,128,'#ffedb0');
   if(slashNo>=seams){
    splitAngle=atan2(d.y-u.y,d.x-u.x);at=head();wonAt=now;
    sound('koi');burst(p,'#ec4c28',49,245);burst(p,'#e9ff74',36,283);burst(p,'#ffbf89',28,220);
    for(let b of beds){burst(b,'#e1ff8a',16,185);circle(b,139,'#c6ff72')}
   }else say('Another weak spot!',.68);
   return true
  }
  return true
 }
 function fire(){
  const p=center(),i=(seq+n)%2;
  balls.push({x:p.x,y:p.y,source:p,i,blue:(n===4||n===9)&&seq%3===1,life:0,duration:2.55-.103*n,curve:side(i)*(seq%3?1:-1),back:false,trail:[]});
  seq++;spawnWait=n===3?(seq%2?.36:2.26):1.85-n*.081;burst(p,'#eb6444',11,111);sound('bite')
 }
 function lose(i){
  const b=beds[i];
  bite({x:b.x,y:b.y,bed:i});if(mode==='run')say('Protect the last blossoms',1);
  if(mode!=='run')demoSwing=null
 }
 function demo(dt){
  if(!watching||mode!=='run'||at)return;
  if(demoSwing){
   const v=demoSwing;v.time+=dt;
   if(v.time>=v.dur){
    const a=v.line;demoSwing=null;idle=0;slash(a)
   }
  }else{
   idle+=dt;
   if(next)return;
   if(stage===0&&idle<1.2||stage===2&&idle<1.16)return;
   if(stage===1&&!arms.some(Boolean)&&!balls.some(b=>!b.back&&!b.blue&&b.y>320&&vulnerable(b)))return;
   const a=guide();if(a.length)demoSwing={time:0,dur:stage===1?.18:.36,line:a}
  }
 }
 function tick(dt){
  avatar(dt);if(at){if(now-wonAt>1.45)win();return}
  hurt=max(0,hurt-dt*2.6);
  for(const r of snaps)r.life+=dt;
  for(const s of severed){s.life+=dt;s.v+=dt*434;s.x+=dt*s.u;s.y+=dt*s.v}
  t+=dt;
  if(mode!=='run')return;
  demo(dt);
  if(at)return;
  elapsed+=dt;
  if(next){
   next-=dt;
   if(next<=0){next=0;go(stage+1)}
   return
  }
  for(let i=0;i<2;i++)if(arms[i]){
   hp[i]+=dt/(6.3-n*.26+.42*i);
   if(hp[i]>=1){hp[i]=0;lose(i);if(mode!=='run')return}
  }
  if(stage===1){
   spawnWait-=dt;
   if(spawnWait<=0&&landed+balls.length<need)fire();
   for(let j=balls.length-1;j>=0;j--){
    const b=balls[j];b.life+=dt;if(b.spent){balls.splice(j,1);continue}
    if(!b.trail.length||dist(b,b.trail.at(-1))>4)b.trail.push(pt(b.x,b.y));
    if(b.trail.length>10)b.trail.shift();
    if(!b.back){
     const u=clamp(b.life/b.duration),s=blend(b.source,pt(beds[b.i].x,452),u);
     b.x=clamp(s.x+b.curve*(36+n*3)*sin(u*PI*1.64)*sin(PI*u),39,393);b.y=s.y+sin(u*PI)*12;
     if(u>=1){balls.splice(j,1);if(b.blue){burst(b,'#52ffff',25,135);heal();sound('rain');continue}lose(b.i);spawnWait=.66;if(mode!=='run')return}
    }else{
     const u=clamp(b.life/.41),s=blend(b.start,center(),u);
     b.x=s.x+side(b.i)*26*sin(u*PI);b.y=s.y;
     if(u>=1){
      balls.splice(j,1);landed++;hurt=1;shake=.28;sound('hit');burst(b,'#ffe95c',25,220);circle(b,97,'#ffb32e');
      if((n===2||n===5)&&landed===1){arms[n%2]=true;hp[n%2]=0}
      if(n===5&&landed===3){arms[1-n%2]=true;hp[1-n%2]=0}
      if((n===7||n===9)&&(landed===2||landed===4)){
       const i=landed===2?0:1;arms[i]=frozen[i]=true;hp[i]=0
      }
     }
    }
   }
   if(landed===need&&!arms.some(Boolean))next=.57
  }
  if(stage===2&&elapsed>6.8){
   elapsed=0;lose(comeback++%2);
   if(mode==='run')say('Finish it with one long swipe',1)
  }
 }
 function drawBack(){
  const p=at||head(),h=wonAt===null?0:now-wonAt;
  if(prefs.drift)gardenWind(t,stage,h);
  if(at){scatterBoss(at,h,splitAngle);return}
  arch(p.x,p.y+91,now*.6,1);
  oval(p.x,p.y+90,88,17,'#04132180');
  for(let i=0;i<2;i++){
   if(arms[i])briarArm(roots(i),side(i),t,1.25);
   else{const x=beds[i].x;glow(x,464,94,'#d8ff67',.4);if(prefs.drift)for(let j=0;j<7;j++){
    const u=(now*.44+j*.321)%1;
    star(x+46*sin(j*32+u),493-146*u,4*sin(u*PI),'#ffec83')
   }}
  }
  for(const r of snaps)if(r.life<.77){
   const u=clamp(r.life/.77),p=r.pts,mid=p[18];
   const root=p.slice(0,19).map((q,j)=>{const a=blend(q,p[0],u*u);a.y-=sin(u*PI)*43*j/18;return a});
   const tip=p.slice(18).map((q,j)=>{const a=blend(q,p[36],u*u);a.x+=side(r.i)*sin(u*PI)*47*(18-j)/18;a.y+=u*u*52;return a});
   briarArm(root,side(r.i),t,1.22*(1-u));briarArm(tip,side(r.i),t,1-u)
  }
  const jawOpen=stage===1?clamp(1.25-spawnWait*2):stage===2?1:.12;
  jawHead(p.x,p.y,stage===2?232:stage===0?198:176,t,hurt,jawOpen);
  if(stage===2){
   const q=center();glow(q.x,q.y,70,'#ffbe26',.89);
   flora(0,q.x,q.y,63+6*cos(t*6));star(q.x,q.y,15,'#fff5bc');
   ring(q.x,q.y,43,43,'#ffe17b',3,-PI/2,-PI/2+T*(1-clamp(elapsed/6.8)));
   if(!pen)bladeMark(guide(),false)
  }
 }
 function drawFront(){
  if(at)return;
  for(let i=0;i<2;i++)if(arms[i]){
   const p=knot(i),b=beds[i],s=side(i),u=hp[i];
   c.save();c.translate(b.x,b.y-16);
   for(let j=0;j<2;j++){
    c.beginPath();c.ellipse(0,-4+j*24,54,15,s*(.29-.51*j)+.04*sin(t*3),0,PI);
    edge('#210e21',9);edge('#8a1b44',6);edge('#f1793f',1.6)
   }c.restore();
   glow(p.x,p.y,36,'#ffbf16',.8);disk(p.x,p.y,14,'#7d2511');ring(p.x,p.y,16,16,'#ffd559',2.7);
   star(p.x,p.y,12+2*sin(t*5),'#fff09e');star(p.x,p.y,7,'#fffcea');
   if(frozen[i]){
    c.save();c.translate(p.x,p.y);glow(0,0,54,'#65deff',.94);
    path(Array.from({length:7},(_,j)=>pt(30*sin(j*PI/3),30*cos(j*PI/3))));
    c.fillStyle='#1189c8be';c.fill();edge('#c2fdff',3);
    for(let j=0;j<6;j++){
     c.rotate(PI/3);path([pt(0,0),pt(0,21),pt(0,13),pt(6,18),pt(0,13),pt(-6,18)]);edge('#c2ffff',2.8)
    }
    c.restore()
   }
   if(u>.25)ring(b.x,b.y-8,60,52,u>.72?'#ff5c2e':'#ffcc56',3.6,-PI/2,-PI/2+T*u)
  }
  if(n===1&&arms[1]){const q=knot(0);glow(q.x,q.y,38,'#401207');disk(q.x,q.y,21,'#28313f');dotLabel(q.x,q.y,'×','#d6dadd',27)}
  if(!pen&&!demoSwing&&arms.some(Boolean))bladeMark(guide(),true);
  for(const s of severed)if(s.life<.72){
   c.save();c.translate(s.x,s.y);c.rotate(s.a+s.life*7);c.globalAlpha=1-s.life/.72;
   path([pt(-5,0),pt(2,-8),pt(6,-3),pt(1,12)]);c.fillStyle='#b95124';c.fill();edge('#ffcb6b',1);c.restore()
  }
  for(const b of balls){
   const x=b.x,y=b.y,ink=b.back?'#affff2':'#ff7827',r=b.back?28:31;
   if(b.blue){glow(x,y,55,'#38e8fa',.78);disk(x,y,25,'#0d9feb');ring(x,y,25,25,'#95ffff',3);dotLabel(x,y,'+','#fff',31);continue}
   if(!b.back){
    c.save();c.setLineDash([2,8]);path([pt(x,y),pt(beds[b.i].x,449)]);edge('#ffbb59a8',2);c.restore()
   }
   for(let j=0;j<b.trail.length;j++){
    const p=b.trail[j];c.save();c.globalAlpha=(j+1)/b.trail.length*.61;disk(p.x,p.y,r*(j+1)/b.trail.length*.8,ink);c.restore()
   }
   glow(x,y,66,ink,.84);c.save();c.translate(x,y);c.rotate(t*4);c.drawImage(img.pod,-r,-r,r*2,r*2);
   ring(0,0,r+3,r+3,b.back?'#a0ffff':'#ffdf89',2.5,-1.27,3.92);c.restore();
   if(!b.back&&!vulnerable(b)){
    disk(x,y,r+3,'#33414db5');ring(x,y,r+3,r+3,'#adbccf',3);
    if(armored){
     path([pt(x,y-17),pt(x+14,y-11),pt(x+12,y+6),pt(x,y+17),pt(x-12,y+6),pt(x-14,y-11),pt(x,y-17)]);
     c.fillStyle='#617895';c.fill();edge('#d0e1f8',2)
    }
   }else if(!b.back){
    if(armored)glint(b,37);
    star(x+22,y-21,6,'#fff8a1');if(!watching&&!pen&&n<2)guideLine(line(b,-.32,53),'#fff4b5',2.5)
   }
  }
  if(demoSwing){
   const u=clamp(demoSwing.time/demoSwing.dur),p=lineInfo(demoSwing.line);
   const line=Array.from({length:22},(_,i)=>along(p,(i+1)*u/22));path(line);edge('#ff932b80',15);edge('#fff3b7',5);
   const a=line.at(-1);disk(a.x,a.y,9,'#fff8da');ring(a.x,a.y,17,17,'#fff4b7',1.8)
  }
 }
 function hint(){
  if(frozen.some(Boolean))return 'Slash the ice, then cut the vines';
  if(rotating&&stage===2)return 'Follow the turning gold line';
  if(n===1&&arms.some(Boolean))return 'Cut the glowing knots one at a time';
  if(n===4&&stage===1)return 'Return thorns · Let blue drops fall';
  if(next)return stage===0?'The flowers are free!':'Its guard is down!';
  if(arms.some(Boolean))return arms.every(Boolean)?'Swipe across both vines':'Slice the last vine';
  if(armored&&stage===1)return n===9?'Cut gold thorns · Let blue drops fall':'Strike as the iron turns gold';
  if(stage===1)return 'Slash the thorns back at Thornjaw';
  return 'Finish it along the golden line'
 }
 function status(){return [arms.filter(x=>!x).length+' / 2 vines cut',landed+' / '+need+' returned',slashNo+' / '+seams+' finishing cuts'][stage]}
 return {draw:paintBoss,tick,down,move,up,key,status,hint,bot(){},cancel(){pen=false;trail=[]}}

function paintJar(i){
 const b=beds[i],v=pulse[i],flowers=health[i],t=now*1.93+i*2.31;
 const p=pt(b.x,b.y+sin(t)*2.1),free=v<0?1:0;
 arch(p.x,p.y+29,now*.39+i*.4,.68);
 c.save();c.translate(p.x,p.y);c.rotate(.012*sin(t)+max(0,v)*.13*sin(now*32));
 oval(0,31,64,15,'#001a25b8');
 glow(0,-13,84,v>0?'#ff4726':v<0?'#bfff5b':'#87f966',v?.71:.23);
 flora(4,0,1,125,110);
 flora(3,0,-37,112,74);
 const type=i===0?(n+1)%3:n%3;
 for(let j=0;j<flowers;j++){
  const x=[28,-27,0][j],y=[-24,-25,-51][j],r=(j===2?62:42)*(1+.21*free*sin(v*PI/.58)*-1);
  c.save();c.translate(x,y+sin(t*1.6+j)*2);c.rotate(.11*sin(t+j*2));
  glow(0,0,r*.72,'#ffc345',.32);
  flora(type,0,0,r);c.restore()
 }
 c.restore();
 for(let j=0;j<3;j++){
  const x=p.x+(j-1)*15,y=549;
  c.save();c.translate(x,y);c.rotate(.69);
  oval(0,0,4.9,7.4,'#051e1e');oval(0,0,3.5,6,j<flowers?'#9ced60':'#486366');
  if(j<flowers)oval(-1,0,1.25,4,'#f5ffbc');c.restore()
 }
}
}
