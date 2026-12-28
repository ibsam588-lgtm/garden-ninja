function koiride(n){
 const map=[
  [[88,381],[93,207],[310,168],[343,349]],
  [[106,430],[336,311],[322,157],[83,144],[109,267]],
  [[79,429],[73,230],[224,147],[338,290],[358,453]],
  [[87,353],[142,167],[305,151],[358,350],[217,243]],
  [[89,390],[68,172],[331,154],[366,379]],
  [[80,412],[96,255],[79,144],[348,143],[329,259],[350,412]],
  [[74,431],[62,314],[149,187],[286,181],[366,314],[360,445]],
  [[76,465],[121,337],[67,160],[212,159],[362,158],[338,376],[363,470]],
  [[141,464],[324,429],[316,272],[358,175],[260,145],[74,186],[77,346],[154,281]],
  [[68,423],[147,331],[66,245],[160,150],[345,227],[283,329],[366,407],[281,478]]
 ][n];
 const fish=map.map(([x,y],i)=>({x,y,i,saved:false}));
 const pads=[
  [[341,251],[166,311]],[[210,249],[287,406]],[[157,195],[291,389]],[[166,334],[269,326]],[[126,270],[310,270]],[[140,347],[297,347]],
  [[155,395],[280,394]],[[73,246],[305,459]],[[227,361],[248,232]],[[137,412],[305,246]]
 ][n].map(([x,y])=>pt(x,y));
 const vort=[
  [],[[204,352]],[[167,331],[285,229]],[[83,245],[346,242]],[[208,217]],[[214,268],[120,206],[310,202]],
  [[142,302],[299,298],[216,185]],[[67,351],[215,250],[360,251]],[[166,199],[246,430],[115,381]],[[81,341],[166,239],[322,398],[218,172]]
 ][n].map(([x,y])=>({x,y}));
 const ordered=n===1||n===9,flowing=n===2||n===8,night=n===3||n===7;
 const limit=n===4||n===6?2:n===5?fish.length:n===9?4:0;
 const boat=pt(216,465),pearl=pt(219,373),home=pt(216,n===4?460:153);
 let t=0,a=-1.29,goal=null,chain=[],kept=0,mist=0,safe=0,go=0,auto=0,facing=1;
 arrange();
 const total=()=>kept+chain.length,veiled=()=>night&&!mist;
 const port=()=>limit>0&&chain.length===limit;
 const choose=()=>{
  if(port())return home;
  if(veiled())return pearl;
  const pool=fish.filter(f=>!f.saved);
  if(ordered)return pool[0];
  return pool.sort((p,q)=>dist(boat,p)-dist(boat,q))[0]
 };
 function arrange(){
  for(const f of fish){
   if(f.saved)continue;
   const r=f.i*2.87+t*(flowing?1.42:.78);
   f.x=map[f.i][0]+sin(r)*(n===2?38:n===8?23:10);
   f.y=map[f.i][1]+cos(r)*(n===2?40:n===8?22:8)
  }
  home.x=n===5?216+52*sin(t):216;
  if(n===6)home.x=kept===2?81:351;
  if(n===7){pearl.x=219+54*sin(t*1.13);pearl.y=389+38*cos(t*1.13)}
  if(n===9){
   home.x=(kept?80:346)+24*sin(t*1.3);
   home.y=148+16*cos(t*1.3);
   vort[3].x=216+26*sin(t*.71);vort[3].y=183+88*cos(t*.87)
  }
  if(n===5)vort.forEach((p,i)=>{p.x=[216,130,302][i]+45*sin(t*1.36+i);p.y=[264,204,204][i]+19*cos(t*1.36+i)})
 }
 function steer(p){goal=pt(clamp(p.x,34,398),clamp(p.y,133,502))}
 function key(k){
  const g=goal||boat,x=k==='ArrowLeft'?-1:k==='ArrowRight'?1:0,y=k==='ArrowUp'?-1:k==='ArrowDown'?1:0;
  if(x||y)steer(pt(g.x+47*x,g.y+47*y));else if(choose())steer(choose())
 }
 function tick(dt){
  t+=dt;arrange();safe=max(0,safe-dt);mist=max(0,mist-dt);
  const d=goal?dist(boat,goal):0,u=d?min(d,dt*(186+54*clamp(d/46))):0;
  go=mix(go,u?1:0,clamp(dt*9));
  if(u){
   const h=atan2(goal.y-boat.y,goal.x-boat.x),m=h-a;
   a+=atan2(sin(m),cos(m))*clamp(dt*14);
   if(abs(cos(a))>.26)facing=cos(a)<0?-1:1;
   boat.x+=u*cos(h);boat.y+=u*sin(h)
  }
  if(d===u)goal=null;
  if(flowing){
   const fast=n===8;
   boat.x=clamp(boat.x+(fast?77+13*go:42+35*go)*dt*sin(boat.y*.026+t*1.5),34,398);
   boat.y=clamp(boat.y+(fast?49:23)*dt*cos(t*1.5),133,502)
  }
  for(const p of pads){
   const h=atan2(boat.y-p.y,boat.x-p.x),r=dist(boat,p);
   if(r<29){boat.x+=cos(h)*(29-r);boat.y+=sin(h)*(29-r);if(dist(boat,goal||boat)<30)goal=null}
  }
  for(const p of vort)if(!safe&&dist(boat,p)<27){
   safe=1.62;goal=null;hit(boat,'Steer around the red whirlpools');
   const h=atan2(boat.y-p.y,boat.x-p.x);boat.x+=32*cos(h);boat.y+=32*sin(h);return
  }
  if(night&&mist<(n===3?3.4:1.4)&&dist(boat,pearl)<42){
   mist=n===7?3.7:5.5;sound('koi');burst(pearl,'#93f4ff',16,120)
  }
  let follow=boat;
  for(const e of chain){
   const v=dist(e,follow),r=follow===boat?76:44;
   if(v>r)Object.assign(e,blend(e,follow,clamp((v-r)/v*dt*22)));
   follow=e
  }
  for(const f of fish){
   if(f.saved||veiled()||port()||ordered&&f!==choose()||dist(f,boat)>47)continue;
   f.saved=true;chain.push(f);sound('koi');burst(f,'#fff690',15,107);
   if(port())say('Bring them to the pink lotus',.93)
  }
  if(port()&&dist(boat,home)<51){
   kept+=chain.length;chain=[];burst(home,'#ffb3d4',33,161);sound('rain')
  }
  if(total()===fish.length&&!port())win()
 }
 function bot(dt){
  if((auto-=dt)>0)return;
  auto=.13;
  const p=choose();if(!p)return;
  const queue=[{p:boat}],seen=new Set(),blocks=pads.concat(vort);
  let best=boat,b=dist(boat,p);
  for(let i=0;i<queue.length;i++){
   const v=queue[i],d=dist(v.p,p);
   if(d<b){best=v.step||p;b=d}
   if(d<38){best=v.step||p;break}
   for(let j=0;j<8;j++){
    const x=v.p.x+29*Math.round(cos(PI*j/4)),y=v.p.y+29*Math.round(sin(PI*j/4)),key=Math.round(x)*1000+Math.round(y),r=pt(x,y);
    if(x<32||y<127||x>400||y>505||seen.has(key))continue;seen.add(key);
    if(blocks.some(q=>dist(q,r)<(pads.includes(q)?36:46)))continue;
    queue.push({p:r,step:v.step||r})
   }
  }
  steer(best)
 }
 function draw(){
  const head=choose();
  shade(64,508,'#0d646f05','#00435594','#004555a8','#004b6459','#07293100');
  if(n===7){
   shade(93,479,'#00144113',mist?'#0a114c55':'#040826da','#0408255f');
   glow(pearl.x,pearl.y,88+clamp(mist)*184,'#45c7ff',.41)
  }
  for(let i=0;i<53;i++){
   const q=(now*(.1+.017*(i%5))+i*.791)%1,h=now*1.5+i;
   const y=107+q*446,x=20+i*61%395+(flowing?32*sin(y*.026+t*1.5):11*sin(h));
   c.save();c.globalAlpha=sin(q*PI)*.5;
   if(i%3===0){
    ring(x,y,3,3,'#b0fbee',1);disk(x+1,y-2,1,'#e1ffff')
   }else{
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+13*sin(h),y-13,x+2,y-22);edge('#74d6da7d',1.6)
   }c.restore()
  }
  if(n===8)for(let j=0;j<7;j++){
   const y=151+j*55,s=sin(y*.026+t*1.5);
   for(let k=0;k<4;k++){
    const x=58+k*102+28*s;
    path([pt(x-13*s,y-5),pt(x,y),pt(x-13*s,y+5)]);
    edge('#a6fff972',2.6)
   }
  }
  for(const p of pads){
   const y=p.y+sin(p.x+now*2)*2;
   arch(p.x,y,now*.72,.65);
   oval(p.x,y+6,48,32,'#02333782');
   sprite(img.lily,0,p.x,y,94,77);
   sprite(img.lily,1+(floor(p.x)%3),p.x+4,y-11,40);
   for(let k=0;k<4;k++)disk(p.x+32*cos(3*k),y+25*sin(k*4),2.2,'#defdfb99');
  }
  for(const v of vort){
   const s=now*2.7;
   glow(v.x,v.y,62,'#ff4123',.51);
   disk(v.x,v.y,32,'#0f0b24bd');
   for(let k=0;k<4;k++){
    const pts=[];
    for(let j=0;j<16;j++){
     const r=4+j*2.2,h=k*1.571+s-j*.17;
     pts.push(pt(v.x+cos(h)*r,v.y+sin(h)*r))
    }
    path(pts);edge('#b8213c',6.4);edge(k%2?'#ff7330':'#ffd0aa',2);
    for(let j=0;j<4;j++){
     const h=s*.57+k*1.571+j*.38;
     disk(v.x+cos(h)*43,v.y+sin(h)*43,1.7,'#ff8975')
    }
   }
  }
  if(head&&(ordered||veiled()||port()||mode==='ready')){
   const d=dist(head,boat);
   for(let i=64+now*39%15;i<d-32;i+=15){
    const p=blend(boat,head,i/d);
    disk(p.x,p.y,3.3,'#06272eaf');disk(p.x,p.y,2.1,'#ffeb91')
   }
  }
  if(night){
   const {x,y}=pearl;
   glow(x,y,53,'#65f5ff',.87);disk(x,y,18,'#075c95');
   disk(x-2,y-3,15.5,'#5ce9ff');disk(x-4,y-6,12,'#b0faff');
   star(x-8,y-10,8,'#ffffff');ring(x,y,21,21,'#ebffff',1.7);
   if(mist>0)ring(x,y,25,25,'#ffdd65',4,-PI*.5,-PI*.5+T*mist/(n===7?3.7:5.5))
  }
  if(port()){
   const {x,y}=home;
   glow(x,y,77,'#ffb4de',.8);ring(x,y,52+4*sin(4*now),52+4*sin(4*now),'#fff0b5',2);
   sprite(img.lily,0,x,y+9,115,79);sprite(img.lily,1,x,y-4,70);
   for(let j=0;j<6;j++)star(x+49*cos(now+j),y+49*sin(now+j),4.3,'#fff8bf')
  }
  for(const f of fish)if(!f.saved){
   const {x,y,i}=f,h=i*3.24+now;
   c.save();
   const bright=!veiled()&&!port()&&(!ordered||head===f);
   c.globalAlpha=bright?1:veiled()&&n===7?.06:.29;
   if(bright){
    const r=32+2*sin(h*3);
    glow(x,y,48,'#69ffee',.68);
    ring(x,y,r,r,'#a0f9e3a4',1.4);
    for(let k=0;k<3;k++)ring(x,y,r,r,'#fff5a2',2,h+k*T/3,h+k*T/3+.62);
    star(x+cos(h)*32,y+sin(h)*32,5,'#ffffff')
   }
   const z=sin(h*.7)*1.15+i*2;
   swim(x,y+sin(h*2)*2,z,58,now*1.31+i,0);c.restore()
  }
  if(goal&&dist(boat,goal)>45){
   const {x,y}=goal,q=now*7;
   ring(x,y,13+sin(q)*3,9+sin(q)*3,'#adfcff',1.6);disk(x,y,3,'#fff7cc')
  }
  let prev=boat;
  for(const f of chain){
   c.save();c.globalAlpha=.9;
   const z=atan2(prev.y-f.y,prev.x-f.x),w=sin(now*4+f.i)*4;
   glow(f.x,f.y,26,'#ffed5c',.43);
   swim(f.x+sin(z)*w,f.y-cos(z)*w,z,46,now*1.4+f.i,0);
   c.restore();prev=f
  }
  const {x,y}=boat;
  arch(x,y+15,now*.86,.88);
  c.save();c.translate(x,y);c.rotate(a);
  c.globalAlpha=.26+.7*go;
  for(const k of [-1,1]){
   for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(36,-k*12);
    c.quadraticCurveTo(-23,-k*(28+9*j),-71,-k*(28+10*j+4*sin(3*now)));
    edge(j?'#aaeaff63':'#ceffffce',j?1.6:3.2)
   }
   for(let i=0;i<9;i++){
    const q=(now*1.64+i*.31)%1;
    disk(18-104*q, k*(27+q*(9+8*sin(i+now))),3*(1-q),'#d3fffb')
   }
  }c.restore();
  if(safe>0)ring(x,y,53,53,'#9dfaff',2.8);
  glow(x,y,81,'#ffd745',.37);swim(x,y,a,155,now*1.09,1);
  c.save();c.translate(x,y-18+2*sin(now*3));c.scale(facing,1);
  oval(0,21,28,7,'#23172577');warrior(2,0,0,90);c.restore()
 }
 return {draw,tick,key,down:steer,move:steer,up:steer,bot,
  status:()=>n===4?kept+' / 4 delivered':n===6||n===9?kept+' home · '+chain.length+'/'+limit+' aboard':total()+' / '+fish.length+' rescued',
  hint:()=>port()?'Swim to the pink lotus':veiled()?'Touch the pearl to uncover the fish':[
   'Drag your koi to the little fish','Follow the glowing fish in order','Rescue the fish and dodge whirlpools','Find the fish before they dive · '+ceil(mist)+'s','Bring two fish at a time to the lotus','Gather the school and avoid whirlpools',
   'Bring pairs to alternating lotus docks','Find the glowing fry · '+ceil(mist)+'s of light',
   'Steer against the current to save the fry','Follow four bright fish to each moving dock'
  ][n]}
}
