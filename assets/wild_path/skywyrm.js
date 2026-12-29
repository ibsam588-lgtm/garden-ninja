function skywyrm(n){
 const Y=481,finale=n===9,hp=[93,99,108,118,129,153,153,145,177,190][n],windup=[1.14,1.08,.96,1,.99,.91,.98,.99,.93,.93][n];
 let twin=n>=4&&!finale,form=0,shift=0,petal=null,charge=0,finish=0;
 let life=hp,x=216,aim=216,t=0,shoot=.02,wait=1.84,round=0,alarm=null,seed=0,sore=0,blink=0,tilt=0,over=false;
 let darts=[],bits=[];
 const gold='#ffe675',cyan='#a1ffff';
 const phase=()=>twin?floor((hp-life)/16)%2:0;
 const crowned=()=>finale&&form===2;
 const skyInk=()=>crowned()?'#ffbc43':form===1?'#8edcff':'#d6ffb1';
 const at=(u,i)=>pt(216+(twin?(i?96:-96):0)+(twin?44:110)*sin(u*(.68+n*.067)+i*2.61)+17*sin(u*1.5+i),193+13*sin(u*1.84+i*PI));
 function head(i){
  const p=at(t+(mode==='ready'?.21*sin(now*1.7):0),i);
  if(alarm?.k===3&&alarm.i===i){
   const z=clamp((alarm.a-windup)/.72);
   p.x=mix(p.x,alarm.cols[0],sin(PI*z));p.y+=265*pow(sin(PI*z),2)
  }
  return p
 }
 const target=()=>{const p=head(phase());p.y+=twin?48:61;return p};
 function steer(p){aim=clamp(p.x,38,394)}
 function key(k){aim=clamp(aim+(k==='ArrowLeft'?-67:k==='ArrowRight'?67:0),38,394)}
 function bot(){
  const cx=petal&&petal.y>291?petal.x:at(t+.245,phase()).x;
  let best=1e4;
  for(let a=42;a<394;a+=7){
   const avoid=alarm&&alarm.a>windup-(alarm.k===5?.69:.48)&&alarm.cols.some(d=>abs(a-d)<alarm.r+18);
   const cross=alarm&&alarm.a>windup-.05&&alarm.cols.some(q=>(q-x)*(q-a)<0);
   const score=abs(a-cx)+.12*abs(a-x)+(avoid?1000:0)+(cross?500:0);
   if(score<best){best=score;steer(pt(a,Y))}
  }
 }
 function cue(){
  const seq=finale?[[1,3,0],[4,5,2],[5,3,4,2,1]][form]:
   [[0],[1],[2],[3],[0,1,0,3],[1,0,2,3,0,1,3],[4,0,4,1],[5,3,5,2],[4,1,5,0,3]][n],k=seq[round%seq.length],i=phase();
  let cols=[x];
  if(k===1)cols=[x,x+(x>216?-1:1)*149];
  if(k===2){
   const q=floor(x/86),safe=q>2?1:3;
   cols=[43,129,215,301,387].filter((u,j)=>j!==safe&&j!==safe+1||j===q)
  }
  if(k===4)cols=[clamp(x,47,385),x+(x>216?-1:1)*143];
  if(k===5){
   const open=x>216?1:3;
   cols=[43,129,215,301,387].filter((_,j)=>j!==open)
  }
  alarm={k,i,cols,r:[35,29,30,50,39,42][k],a:0,fire:false};round++
 }
 function changeForm(){
  form++;twin=form===1;shift=.72;round=0;alarm=null;wait=1.1;petal=null;darts=[];
  const p=pt(216,215);
  circle(p,180,skyInk());burst(p,skyInk(),54,227);sound('koi')
 }
 function tick(dt){
  if(over){
   if(finish>0){
    finish-=dt;
    if(finish<=0)win()
   }
   return
  }
  if(shift>0){shift=max(0,shift-dt);return}
  t+=dt;shoot-=dt;wait-=dt;sore=max(0,sore-dt);blink=max(0,blink-dt);
  charge=max(0,charge-dt);
  const prev=x;
  x+=clamp(aim-x,-645*dt,645*dt);tilt=mix(tilt,clamp((x-prev)/dt/645,-1,1),dt*11);
  if(shoot<=0){
   shoot+=charge?.085:.144;seed=1-seed;darts.push({x:x+9*(seed?1:-1),y:Y-76,s:seed,a:0,power:charge>0})
  }
  if(wait<=0&&!alarm)cue();
  if(alarm){
   const w=alarm,k=w.k;w.a+=dt;const a=w.a-windup;
   if(a>=0&&!w.fire){
    w.fire=true;sound('hit');
    for(const q of w.cols)burst(pt(q,288),k===2?cyan:gold,9,123);
    if((n===8||crowned())&&!petal){
     const safe=[64,134,216,298,367].filter(z=>w.cols.every(q=>abs(z-q)>w.r+14));
     if(safe.length)petal=pt(safe[round%safe.length],229)
    }
   }
   const active=k===3?a>.217&&a<.46:k===2?a>.23&&a<.57:a>.05&&a<.53;
   if(active&&!blink&&w.cols.some(q=>abs(x-q)<w.r)){
    blink=1.1;
    hit(pt(x,Y-24),['Dodge the red fire lane','Move clear of the thorn columns','Find a gap between ice shards','Dodge the dive','Avoid both sunbeams','Fly through the moon gate'][k])
   }
   if(a>.76){alarm=null;wait=max(.64,1.62-n*.165-(life<hp/2?.23:0))}
  }
  if(petal){
   petal.y+=165*dt;
   if(abs(petal.x-x)<42&&abs(petal.y-(Y-22))<37){
    charge=2.65;shoot=0;burst(petal,'#fff190',17,159);petal=null;sound('rain')
   }else if(petal.y>535)petal=null
  }
  for(const d of darts){
   const dest=target();d.a+=dt;d.y-=598*dt;
   const seek=d.power?185:55;
   d.x+=clamp(dest.x-d.x,-seek*dt,seek*dt);
   if(!d.hit&&abs(d.y-dest.y)<31&&abs(d.x-dest.x)<42){
    d.hit=true;life--;sore=.114;
    bits.push({x:d.x,y:d.y,age:0});burst(d,gold,4,87);
    if(finale&&(form===0&&life===130||form===1&&life===65)){
     changeForm();return
    }
    if(!life){
     over=true;alarm=null;burst(dest,gold,46,275);burst(head(phase()),'#74fff8',29,220);
     if(finale){
      finish=1.75;circle(dest,307,'#fff8ae');sound('koi');petal=null;darts=[];bits=[]
     }else win();
     return
    }
    if(life%6===0)sound('rain')
   }
  }
  for(let p of bits)p.age+=dt;
  bits=bits.filter(p=>p.age<.26);darts=darts.filter(d=>!d.hit&&d.y>75)
 }
 function hint(){
  if(over)return finale?'The crown has blossomed!':'Dragon defeated!';
  if(shift>0)return form===1?'The dragon splits in two!':'Break the golden crown!';
  if(alarm)return ['Leave the red lane','Dodge both thorn pillars','Slip through the gap in the ice','Move away from the dive','Move clear of both sunbeams','Fly into the glowing moon gate'][alarm.k];
  if(petal)return 'Catch the sunflower for rapid fire';
  if(charge)return 'Rapid fire · Stay under the heart';
  if(n===8)return 'Catch falling flowers for rapid fire';
  return twin?'Drag under the glowing heart':'Drag under the heart to fire leaf darts'
 }
 function fin(a,b,w,side){
  c.save();c.translate(a,b);c.scale(side*w,w);c.beginPath();c.moveTo(-.16,-.25);
  c.quadraticCurveTo(.94,-.56,1.52,-.95);c.quadraticCurveTo(1.23,-.24,.61,.5);
  c.closePath();c.fillStyle='#b43214';c.fill();edge('#f9b93f',1.3/w);
  c.restore()
 }
 function coil(h,i,w){
  const u=now*2.2+i*2.4,side=i?1:-1;
  const seg=s=>pt(h.x+side*sin(s*8.6)*w*(.97+.12*cos(u+s*3))+45*sin(s*11+u)*s,h.y-49-79*s+96*sin(s*9+u)*s);
  for(let k=40;k>=0;k--){
   const a=seg(k/40),b=seg((k+1)/40),r=w*(1-.0215*k)*.267;
   c.save();c.translate(a.x,a.y);c.rotate(atan2(a.y-b.y,a.x-b.x)-PI/2);
   if(k%2===0){fin(0,0,r,-1);fin(0,0,r,1)}
   const g=c.createLinearGradient(-r,0,r,0);
   ['#eb8e21','#6b2015','#114044','#229c84','#1a6564','#06323c','#f1a62f'].forEach((v,j)=>g.addColorStop(j/6,v));
   oval(0,0,r,r*.79,g);edge('#552219',1.5);
   ring(0,-r*.23,r*.94,r*.74,'#ffc956',1.4,.25,2.85);
   ring(0,-r*.22,r*.78,r*.56,'#7af8d290',1.2,.21,2.9);
   if(k%2===0)star(-.23*r,.01*r,.27*r,'#fff4a3');
   c.restore()
  }
 }
 function dragon(i){
  const p=head(i),active=phase()===i,d=crowned()?211:twin?139:184;
  c.save();c.translate(p.x,p.y);c.rotate(.067*sin(t*2+i)+sore*.19*sin(now*71));
  if(crowned()){
   glow(0,-20,172,gold,.77);
   for(let j=-4;j<=4;j++){
    c.save();c.rotate(j*.37);
    path([pt(-18,-71),pt(0,-118+7*sin(4*t+j)),pt(18,-71)]);
    c.fillStyle='#ffc137';c.fill();edge('#fffcc3',2);
    star(0,-109,9,'#ffffcd');c.restore()
   }
  }
  glow(0,7,d*.83,active?'#ff9817':'#092039',.64);
  c.drawImage(img.dragon,-d*.5,-d*.5,d,d);
  for(let s of [-1,1]){
   glow(s*d*.115,d*.12,15,active?'#ff5e01':'#47b9fa',.81);
   star(s*d*.115,d*.12,active?6:3,active?'#fff7ab':cyan)
  }
  c.restore();
  if(!active)return;
  const q=target(),r=21+sin(now*5)*1.6;
  glow(q.x,q.y,68,'#ff8811',.84);
  ring(q.x,q.y,r+7,r+7,'#ffd064',2);disk(q.x,q.y,r+2,'#703227');
  disk(q.x,q.y,r,gold);disk(q.x,q.y,r-3,'#ab3027');
  star(q.x,q.y,17+sore*46,'#ffffc3');
  for(let u=0;u<4;u++){
   const a=now*2+u*PI/2;
   star(q.x+cos(a)*(r+7),q.y+sin(a)*(r+7),6,'#fff6a1')
  }
  if(sore)glow(q.x,q.y,58,'#fffef3',sore*5)
 }
 function hazard(w){
  const time=w.a-windup;
  if(w.k===5){
   const center=5*215-w.cols.reduce((sum,z)=>sum+z,0);
   glow(center,Y-42,89,cyan,.71);
   ring(center,Y-42,39,67,'#fff9cb',4);
   ring(center,Y-42,34,61,'#70ffff',2);
   for(let j=0;j<10;j++)star(center+39*cos(now*2+T*j/10),Y-42+67*sin(now*2+T*j/10),5,'#ffffdc')
  }
  for(const a of w.cols){
   const r=w.r,k=w.k,col=k===5?'#a46cfe':k===2?'#52bfff':k===1?'#c73963':'#ff331c';
   c.save();
   if(time<0){
    c.globalAlpha=.86;
    c.fillStyle=col+'42';c.fillRect(a-r,237,2*r,300);
    for(let dir of [-1,1]){
     path([pt(a+dir*r,238),pt(a+dir*r,534)]);edge('#6f070e',3);edge(k===2?cyan:'#ff8c74',1.4)
    }
    for(let j=0;j<4;j++){
     const y=275+(now*96+53*j)%212;
     path([pt(a-13,y),pt(a,y+9),pt(a+13,y)]);edge('#651120',7);edge('#fff5de',3)
    }
    ring(a,430,27,27,'#56091e',7);ring(a,430,27,27,'#ff9a50',4,-PI/2,T*w.a/windup-PI/2);
    disk(a,430,21,'#b81e1e');path([pt(a,418),pt(a,433)]);edge('#fff4da',5);disk(a,441,3,'#fff4da');
   }else{
    c.globalAlpha=clamp((.76-time)*6);
    if(k===1){
     const z=516-clamp(time*6)*312;
     for(let y=537;y>z;y-=31){const d=a+sin(now*13+y*.07)*7;c.drawImage(img.pod,d-31,y-33,62,66)}
    }else if(k===2){
     for(let j=0;j<4;j++){
      const y=205+time*849-j*60;
      if(y>566)continue;
      const x=a+8*sin(j*4);glow(x,y,47,'#45c1fe',.75);
      path([pt(x-16,y),pt(x,y-32),pt(x+16,y),pt(x,y+51)]);c.closePath();c.fillStyle='#329de3';c.fill();edge('#deffff',2);
      path([pt(x-10,y),pt(x,y-23),pt(x,y+41)]);c.fillStyle='#b3fffa';c.fill()
     }
    }else if(k===5){
     shadeColumn(a,r)
    }else if(!k||k===4){
     const p=head(k===4&&twin?w.cols.indexOf(a):w.i);
     path([pt(p.x,p.y+45),pt(a,311),pt(a,532)]);edge('#df2818aa',67);edge('#fe671f',41+4*sin(t*17));edge('#ffcc46',24);edge('#fff2a5',9);
     for(let u=0;u<12;u++)star(a+32*sin(33*u+now*9),322+(u*63+now*382)%213,6,'#ffe72e')
    }else{
     glow(a,420,120,'#ef2007',.45)
    }
   }
   c.restore()
  }
 }
 function shadeColumn(x,r){
  const g=c.createLinearGradient(x-r,0,x+r,0);
  g.addColorStop(0,'#d796fc');g.addColorStop(.5,'#330752');g.addColorStop(1,'#9369f5');
  c.fillStyle=g;c.fillRect(x-r,233,2*r,304);
  for(let j=0;j<7;j++){
   const p=(t*250+j*39)%285;
   star(x+21*sin(j*4+t*7),237+p,11,'#ffd6fc')
  }
 }
 function dawn(){
  const f=clamp(1-finish/1.75);
  glow(216,222,270,'#ffffb0',.44+.46*sin(f*PI));
  for(let j=0;j<34;j++){
   const a=j*2.4+f*1.9,r=f*(120+j*6);
   const p=pt(216+r*cos(a),224+r*sin(a)+65*f*f);
   c.save();c.translate(p.x,p.y);c.rotate(a+f*2);
   oval(0,0,10,5,j%2?'#ff97bd':'#fff8a6');c.restore()
  }
  const size=clamp(f*1.8);
  for(let i=-2;i<=2;i++){
   const x=216+70*i,y=216+29*abs(i);
   sprite(img.lily,1+((i+2)%3),x,y,max(1,(139-27*abs(i))*size));
   star(x+21,y-31,12+5*sin(i+9*f),'#fffbd0')
  }
 }
 function draw(){
  c.save();shade(120,447,'#10447214','#17394040','#103752a3');
  if(finale&&!over){
   shade(75,482,form===0?'#ffd17045':form===1?'#341a69ad':'#8836147a','#250a3e0f');
   for(let j=0;j<3;j++){
    const p=pt(174+42*j,99);
    disk(p.x,p.y,13,'#183537');ring(p.x,p.y,13,13,j<=form?gold:'#a8b8a7',1.8);
    if(j<=form)flora(j,p.x,p.y,23)
   }
  }
  for(let j=0;j<27;j++){
   const y=110+(j*61+now*89)%460;
   oval((j*71+13*sin(j+now))%451,y,2,7,'#ffeab18a',.52*sin(now*2+j))
  }
  if(alarm)hazard(alarm);
  if(over&&finale)dawn();
  else{
   for(let i=0;i<1+twin;i++)coil(head(i),i,twin?85:128);
   if(twin)dragon(1-phase());dragon(phase())
  }
  if(shift>0)glow(216,197,277,skyInk(),shift*1.35);
  if(petal){
   glow(petal.x,petal.y,55,'#ffe67c',.87);flora(0,petal.x,petal.y,50);
   ring(petal.x,petal.y,26,26,'#fff3a0',2.5)
  }
  for(const d of darts){
   c.save();c.translate(d.x,d.y);c.rotate((d.s?1:-1)*.33);
   if(d.power){glow(0,0,40,'#ff8921',.86);star(0,0,20,'#ffcd31')}
   glow(0,0,22,'#93ff40',.7);oval(0,0,7,16,'#143e28');oval(0,-2,5,14,'#b4fb45');
   path([pt(0,-12),pt(0,18)]);edge('#fffabc',2);c.restore()
  }
  for(const p of bits){
   const a=p.age/.26;c.save();c.globalAlpha=1-a;ring(p.x,p.y,14+31*a,14+31*a,gold,3);star(p.x,p.y,37*a,'#fffac3');c.restore()
  }
  if(mode==='ready'){
   const q=target();
   for(let i=0;i<4;i++){
    const y=mix(Y-78,q.y+43,(i+now*2)%4/4);
    star(mix(x,q.x,(Y-78-y)/(Y-121-q.y)),y,6,'#fff8b2')
   }
   for(let i of [-1,1])for(let j=0;j<2;j++){
    const u=x+i*(89+j*14+6*sin(now*4));
    path([pt(u,Y-6),pt(u+i*10,Y+4),pt(u,Y+14)]);edge('#402627',8);edge('#ffe880',4)
   }
  }
  c.save();c.translate(x,Y+4*sin(now*3));c.rotate(tilt*.22);
  if(blink>0)c.globalAlpha=.62+.31*sin(now*49);
  glow(0,7,98,'#9cfff2',.57);
  for(let i=0;i<11;i++)star(53*sin(i*3.9+now*1.9),11+(i*41+now*72)%41,3+2*cos(now*4+i),'#dbfffb');
  sprite(img.lily,0,0,17,155,54);sprite(img.lily,1+n%3,0,3,140,69);
  warrior(2,0,-38,113);
  star(32,-64,6+3*sin(now*4),'#fff3a4');c.restore();
  c.restore()
 }
 return {draw,down:steer,move:steer,up(){},tick,bot,key,hint,status:()=>finale?'Form '+(form+1)+' / 3 · '+ceil(life/hp*100)+'%':ceil(life/hp*100)+'% dragon health'}
}
