const {sin,cos,PI,abs,min,max,random,atan2,hypot,sqrt,pow,floor,ceil}=Math,T=PI*2,clamp=(x,l=0,h=1)=>min(h,max(l,x)),mix=(x,y,t)=>x+(y-x)*t,dist=(p,q)=>hypot(p.x-q.x,p.y-q.y),pt=(x,y)=>({x,y}),blend=(p,q,t)=>pt(mix(p.x,q.x,t),mix(p.y,q.y,t));
function sound(kind){
 if(!profile.sound)return;
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;if(!ac)ac=new Audio();if(ac.state==='suspended')ac.resume().catch(()=>{});
  const len=kind==='koi'?.51:kind==='rain'?.32:kind==='bite'?.2:.155,at=ac.currentTime,n=floor(ac.sampleRate*len),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);
  for(let j=0;j<n;j++){
   const t=j/n,noise=random()*2-1;
   d[j]=(kind==='bite'?noise*(sin(t*48)>0?.9:.23):noise*.72+sin(t*95*(1+t))*.14)*sin(PI*t)*pow(1-t,.8)
  }
  const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();src.buffer=b;
  filter.type='bandpass';filter.frequency.setValueAtTime(kind==='rain'?580:kind==='bite'?970:3100,at);filter.frequency.exponentialRampToValueAtTime(kind==='rain'?3900:kind==='bite'?150:280,at+len);
  gain.gain.value=kind==='bite'?.18:.25;src.connect(filter).connect(gain).connect(ac.destination);src.start();
  if(kind==='koi'||kind==='rain'||kind==='hit'){
   const o=ac.createOscillator(),e=ac.createGain();o.type='sine';o.frequency.setValueAtTime(kind==='hit'?290:410,at);o.frequency.exponentialRampToValueAtTime(kind==='hit'?65:1230,at+len*.75);
   e.gain.setValueAtTime(.044,at);e.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(e).connect(ac.destination);o.start();o.stop(at+len)
  }
 }catch{}
}
function circle(p,r,ink){rings.push({x:p.x,y:p.y,r,ink,age:0})}
function burst(p,ink,n,speed){
 for(let i=0;i<n;i++){
  const a=random()*T,v=speed*(.28+random()*.72);
  dust.push({x:p.x,y:p.y,vx:cos(a)*v,vy:sin(a)*v-58,size:2+random()*5.2,age:0,life:.32+random()*.55,ink:i%5===0?'#fff3ad':ink,type:i%5===0?0:i%3?1:2,r:a})
 }
}
function gap(a,b,p){
 const x=b.x-a.x,y=b.y-a.y,s=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1));return hypot(p.x-a.x-x*s,p.y-a.y-y*s)
}
function isLoop(a){
 if(a.length<5||dist(a[0],a[a.length-1])>93)return false;
 let area=0;for(let i=0,j=a.length-1;i<a.length;j=i++)area+=a[j].x*a[i].y-a[i].x*a[j].y;
 return abs(area)>4550
}
function inside(a,p){
 let b=false;
 for(let i=0,j=a.length-1;i<a.length;j=i++){
  const u=a[i],v=a[j];if((u.y>p.y)!==(v.y>p.y)&&p.x<(v.x-u.x)*(p.y-u.y)/(v.y-u.y)+u.x)b=!b
 }
 return b
}
function lineInfo(a){
 let ds=[0],length=0;
 for(let i=1;i<a.length;i++){length+=dist(a[i-1],a[i]);ds.push(length)}
 return {a,ds,length}
}
function along(path,t){
 const d=path.length*clamp(t);let i=1;
 while(i<path.ds.length-1&&path.ds[i]<d)i++;
 const a=path.a[i-1],b=path.a[i],p=blend(a,b,(d-path.ds[i-1])/(path.ds[i]-path.ds[i-1]||1));p.angle=atan2(b.y-a.y,b.x-a.x);return p
}
function disk(x,y,r,ink){c.beginPath();c.arc(x,y,max(.01,r),0,T);c.fillStyle=ink;c.fill()}
function oval(x,y,rx,ry,ink,a=0){c.beginPath();c.ellipse(x,y,max(.01,rx),max(.01,ry),a,0,T);c.fillStyle=ink;c.fill()}
function edge(color,w){c.lineWidth=w;c.strokeStyle=color;c.lineCap=c.lineJoin='round';c.stroke()}
function ring(x,y,rx,ry,color,w,start=0,end=T){c.beginPath();c.ellipse(x,y,max(.01,rx),max(.01,ry),0,start,end);edge(color,w)}
function glow(x,y,r,ink,alpha=1){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,ink);g.addColorStop(1,ink+'00');
 c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
function star(x,y,r,color){
 c.save();c.translate(x,y);c.fillStyle=color;c.beginPath();c.moveTo(0,-r);
 for(let j=0;j<4;j++){c.quadraticCurveTo(r*.1,-r*.1,r,0);c.rotate(PI/2)}c.fill();c.restore()
}
function shade(y,h,...colors){
 const g=c.createLinearGradient(0,y,0,y+h);colors.forEach((ink,i)=>g.addColorStop(i/(colors.length-1),ink));c.fillStyle=g;c.fillRect(-6,y,444,h)
}
function sprite(im,i,x,y,w,h=w){
 if(im===img.cast){
  if(i<2){warrior(i,x,y,w);return}
  const u=im.naturalWidth/2;
  c.drawImage(im,(i-2)*u+1,1,u-2,im.naturalHeight-2,x-w/2,y-h/2,w,h);return
 }
 const sw=im.naturalWidth*.5,sh=im.naturalHeight*.5;
 c.drawImage(im,(i%2)*sw+1,floor(i/2)*sh+1,sw-2,sh-2,x-w*.5,y-h*.5,w,h)
}
function path(a){
 c.beginPath();c.moveTo(a[0].x,a[0].y);
 for(let j=1;j<a.length;j++)c.lineTo(a[j].x,a[j].y)
}
function arch(x,y,q,fade){
 c.save();c.globalAlpha*=fade;
 for(let j=0;j<3;j++){
  const u=(q+j/3)%1,rx=13+u*55;
  c.save();c.globalAlpha*=sin(u*PI)*.62;ring(x,y,rx,rx*.39,'#81f2eb',1.1,.29,2.93);
  ring(x,y,rx,rx*.39,'#ccffff',1,3.56,5.92);c.restore()
 }c.restore()
}
const koiCache=[[],[]];
function swim(x,y,angle,size,t,variant){
 const i=floor(t*5.3/T*24)%24;
 if(!koiCache[variant][i]){
  const card=document.createElement('canvas');card.width=264;card.height=154;
  drawKoi(card.getContext('2d'),132,77,0,212,i*T/24/5.3,variant);koiCache[variant][i]=card
 }
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size/212,size/212);c.drawImage(koiCache[variant][i],-132,-77);c.restore()
}
function scoreAt(p,label,color='#ffdf77'){
 comboText.push({x:clamp(p.x,82,350),y:clamp(p.y-37,143,499),label,color,age:0});
 if(comboText.length>3)comboText.shift()
}
function feedback(){
 for(const a of comboText){
  const k=clamp(a.age/.18);
  c.save();c.translate(a.x,a.y-31*a.age);c.scale(.85+.15*k+.16*sin(k*PI),.85+.15*k+.16*sin(k*PI));
  c.globalAlpha=clamp((1.05-a.age)*3);c.fillStyle=a.color;c.shadowColor='#08121b';c.shadowBlur=6;c.shadowOffsetY=2;
  c.textAlign='center';c.font='italic bold 21px Georgia,serif';c.strokeStyle='#04191fd6';c.lineWidth=4;c.lineJoin='round';c.strokeText(a.label,0,0);c.fillText(a.label,0,0);c.restore()
 }
}
function guideLine(a,ink='#fff3a2',width=2.6){
 if(a.length<2||pen)return;
 c.save();c.setLineDash([4,8]);c.lineDashOffset=-now*23;
 path(a);edge('#0015259a',width+3);edge(ink,width);c.setLineDash([]);
 const p=along(lineInfo(a),prefs.drift?(now*.62)%1:.65);
 c.translate(p.x,p.y);c.rotate(p.angle);glow(0,0,22,'#fff177',.72);
 path([pt(-7,-6),pt(0,0),pt(-7,6)]);edge('#32220499',6);edge('#ffffec',3.6);c.restore()
}
function flora(i,x,y,w,h=w){
 const a=img.flora,u=a.naturalWidth/3,v=a.naturalHeight/2;
 c.drawImage(a,u*(i%3)+1,floor(i/3)*v+1,u-2,v-2,x-w/2,y-h/2,w,h)
}
function warrior(pose,x,y,size){
 const u=img.hero.naturalWidth,v=img.hero.naturalHeight;
 const [a,b,d,f]=[[.002,.01,.266,.98],[.273,.24,.423,.745],[.701,.32,.296,.672]][pose];
 const w=size*(pose===1?1.27:pose===0?.86:.94),h=w*v*f/(u*d);
 c.drawImage(img.hero,u*a,v*b,u*d,v*f,x-w/2,y-h/2,w,h)
}
function bladeMark(a,cut){
 if(!a.length)return;
 c.save();c.lineDashOffset=-now*17;c.setLineDash([5,9]);
 path(a);edge('#341800af',5);edge(cut?'#ffeb99':'#fff1a8',2.5);c.setLineDash([]);
 const l=lineInfo(a),p=along(l,prefs.drift?(now*.61)%1:.54);
 if(!cut){path(a);edge('#34170f',7);edge('#ff841b',4.8);edge('#fffec8',2.5)}
 c.translate(p.x,p.y);c.rotate(p.angle);
 glow(0,0,27,'#ffc236',.83);for(let j=0;j<2;j++){
  const dx=-12*j;path([pt(dx-5,-6),pt(dx+1,0),pt(dx-5,6)]);edge('#683408c2',6);edge('#ffffdb',3)
 }c.restore()
}
function gardenWind(t,k,h){
 c.save();
 c.globalCompositeOperation='lighter';
 for(let i=0;i<2;i++)glow(34+i*116,92-i*4,16+4*sin(t*2+i),'#ff9d40',.26);
 const n=1+sin(t*.41);
 for(let j=0;j<5;j++){
  const x=465-j*14,y=18,u=73*sin(t*.21+j);
  const g=c.createLinearGradient(x,y,x-218,458);
  g.addColorStop(0,'#ffce73');g.addColorStop(.59,'#ffeab024');g.addColorStop(1,'#fff99800');
  c.globalAlpha=(.055+.012*j+.018*n)*(h?2.1:1);
  path([pt(x,y),pt(x-7,y),pt(u+78-j*57,518),pt(u+171-j*52,518)]);c.fillStyle=g;c.fill()
 }
 c.globalAlpha=1;
 for(let j=0;j<21;j++){
  const u=(j/21+now*.081)%1,l=j*4.192,p=pt(213+196*sin(l)+9*cos(t*1.18+l*3),527-u*363);
  const q=sin(PI*u)*(.63+.33*cos(t*2+l));
  if(j%3===0)glow(p.x,p.y,10,'#ffe76b',q*.46);
  disk(p.x,p.y,1.9*q,'#ffdc68')
 }
 c.restore()
}
function jawHead(x,y,w,t,recoil=0,open=0){
 c.save();c.translate(x,y);
 const size=w*(1-.09*recoil+.025*sin(3.5*t));
 const z=.5+.5*sin(t*3.75),motion=clamp(.47*z+.08+.57*open);
 c.rotate(.042*sin(t*1.94)-.075*recoil);c.scale(size/200,size/200);
 glow(0,0,146,'#a91530',.36);glow(-10,9,111,'#ff531c',.45);
 for(let j=0;j<8;j++){
  c.save();c.rotate(j*T/8+.15*sin(1.5*t+j));const len=99+7*sin(3*t+j*6.6);
  c.beginPath();c.moveTo(-10,-39);c.bezierCurveTo(-23,-69,-10,-len,10,-len-8);c.bezierCurveTo(2,-len+14,27,-78,16,-48);
  c.fillStyle=j%2?'#35872e':'#285e25';c.fill();edge('#e1bc4a',1.15);c.restore()
 }
 const g=img.jaw,L=g.naturalWidth,H=g.naturalHeight;
 const cut=H*.536,hi=107.2,dis=12*(1-motion);
 c.drawImage(g,0,cut,L,H-cut,-100,hi-101-dis,200,201-hi);
 c.drawImage(g,0,0,L,cut,-100,-100,200,hi);
 for(let s of [-1,1]){
  glow(s*28,-31,15+5*z,'#ff8710',.56);star(s*28,-31,3+4*recoil,'#fff29c')
 }
 glow(0,28-dis,36+19*motion,'#ff5a0a',.18+.49*motion);
 if(recoil>.65)glow(0,2,128,'#fff9bb',recoil-.45);
 c.restore()
}
function scatterBoss(p,t,angle){
 const a=clamp((t-.06)/.93);
 if(a<1)for(let side of [-1,1]){
  c.save();c.translate(p.x-sin(angle)*side*a*138,p.y+cos(angle)*side*a*138-63*sin(PI*a)+a*a*70);
  c.rotate(angle+.81*side*a);c.globalAlpha=1-pow(a,1.4);c.beginPath();c.rect(-181,side===1?0:-181,362,181);c.clip();c.rotate(-angle);c.drawImage(img.jaw,-115,-115,230,230);c.restore()
 }
 if(t<.56){
  c.save();c.globalAlpha=1-t/.56;c.translate(p.x,p.y);c.rotate(angle);
  glow(0,0,340,'#fff9a5');path([pt(-400,0),pt(400,0)]);edge('#ff9837',37);edge('#fffdde',13);
  c.restore()
 }
 const u=clamp((t-.33)/.75);
 if(u>0){
  c.save();c.translate(-57*u,-56*u);
  glow(216,208,165,'#ffda61',.22+.38*u);arch(216,256,now,.81);
  const d=u*119*(1+.21*sin(u*PI))*(1+.02*sin(now*2.1));
  flora(3,216,235,1.4*d,.66*d);
  flora(chapter%3,216,203,d);
  for(let j=0;j<10;j++){const a=j*T/10+now*.35;star(216+cos(a)*(73+5*sin(a*3)),204+sin(a)*61,5+3*sin(now*3+j),'#fff5bd')}
  c.restore();
  if(prefs.drift)paintWeather(c,'petals',now,.99,5)
 }
}
const across=(a,p,r)=>a.some((e,i)=>i?gap(a[i-1],e,p)<=r:dist(e,p)<=r);
function glint(p,r=36){
 glow(p.x,p.y,r*1.8,'#ffb920',.56);
 ring(p.x,p.y,r+sin(now*5)*2,r+sin(now*5)*2,'#ffef87',2.3,now*1.7,now*1.7+5.7);
 star(p.x+r*.69,p.y-r*.69,6+3*sin(now*6),'#fffbd2')
}
function ghost(p,r=75,pose=0,face=1,angle=0){
 c.save();c.translate(p.x,p.y);c.scale(face,1);c.rotate(angle);
 warrior(pose,0,0,r);c.restore()
}
function dotLabel(x,y,str,col='#fffcec',sz=18){
 c.save();c.lineWidth=4;c.lineJoin='round';c.font='bold '+sz+'px system-ui';c.textAlign='center';c.textBaseline='middle';
 c.strokeStyle='#062120';c.strokeText(str,x,y);c.fillStyle=col;c.fillText(str,x,y);c.restore()
}
function stroke(a,ink='#fff6ac',w=4){
 if(!a||a.length<2)return;
 path(a);edge('#fb9e3a65',w*3.3);edge(ink,w);edge('#fffdef',w*.44)
}
function mote(p,s=1){
 glow(p.x,p.y,38*s,'#ffe531',.7);disk(p.x,p.y,10*s,'#ffa318');star(p.x,p.y,17*s,'#fffec2')
}
function bud(p,i,r){
 glow(p.x,p.y,r*.9,['#ffcd41','#ff613c','#b672ff'][i],.45);
 flora(i,p.x,p.y,r);
}
function eye(x,y,w,type=0,awake=1){
 c.save();c.translate(x,y);
 const t=now*2.1,open=awake*(.9+.1*sin(t*5));
 for(let j of [-1,1]){
  c.save();c.beginPath();c.rect(-w*.6,j<0?-w*.6:0,w*1.2,w*.6);c.clip();sprite(img.cast,2+type,0,-j*w*.094*(1-open),w,w*(.91+open*.11));c.restore()
 }
 if(awake>.6)glow(0,-w*.10,w*.31,'#ff541d',.35);
 c.restore()
}
