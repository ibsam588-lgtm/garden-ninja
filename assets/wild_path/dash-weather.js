function paintWeather(ctx,kind,t,amount,seed){
 if(!(amount>0))return;
 const c=ctx,{sin,cos,PI,floor,abs}=Math,T=2*PI,k=kind,h=t+seed*.73;
 const frac=x=>x-floor(x),rand=i=>frac(sin(i*37.4+seed*3.87)*2345.6);
 function wash(x,y,w,r,color){
  c.save();c.translate(x,y);c.scale(w,r);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 function oval(x,y,w,r,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,r,0,0,T);c.fill()
 }
 function trail(x,y,u,v,color,w){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=w;c.stroke()
 }
 const gust=sin(h*.78),storm=k==='storm',ice=k==='snow',ash=k==='embers',leaf=k==='maple',lamp=k==='lanterns',north=k==='aurora';
 c.save();c.globalAlpha*=Math.min(1,amount);c.lineCap='round';
 const a=c.globalAlpha;
 if(k==='sun'){
  c.globalCompositeOperation='screen';
  wash(334,61,244,250,'#ffc86e7f');
  const g=c.createLinearGradient(310,0,215,357);
  g.addColorStop(0,'#ffe48966');g.addColorStop(1,'#ffed9400');
  for(let i=0;i<6;i++){
   let x=254+i*34+gust*8;
   trail(x,0,x-155-16*sin(h*.4+i),346,g,3+rand(i)*16)
  }
 }
 if(k==='mist'||storm){
  if(storm)c.globalAlpha=a*.56;
  for(let i=0;i<9;i++){
   let x=(i%2?419:8)+87*sin(h*.28+i*7),y=95+i*51+sin(i+h*.4)*21;
   wash(x,y,217,30+i*2,'#d4f8ff67');wash(x-61,y+14,241,14,'#eeffff33')
  }
 }
 if(storm||k==='rain'){
  let slant=(storm?-.42:-.16)+gust*.095;
  for(let i=0;i<(storm?80:50);i++){
   let f=frac(rand(i)+t*(.94+rand(i+80)*.61)),p=rand(i+162),u=6+rand(i+80)*10;
   let y=116+p*454,x=432*rand(i+260);
   if(f<.84){
    y-=(.84-f)*535;x+=(y-116-p*454)*slant;
    c.globalAlpha=a*.42;trail(x,y,x-u*slant,y-u,'#cceffd',u/15)
   }else{
    f=(f-.84)*6.25;c.globalAlpha=a*.58*(1-f);
    c.beginPath();c.ellipse(x,y,1+f*9,.6+f*3,0,0,T);
    c.strokeStyle='#dafafe';c.lineWidth=.86;c.stroke();
    if(f<.6)oval(x+4*f,y-sin(f*5)*4,1,1.55,'#ffffff')
   }
  }
 }else if(north||k==='meteor'){
  c.globalCompositeOperation='screen';
  if(north)for(let j=0;j<2;j++){
   let g=c.createLinearGradient(0,18,0,255),b=j?'#7eeeff':'#52ffa6';
   g.addColorStop(0,b+'05');g.addColorStop(.51,b+'23');g.addColorStop(1,b+'00');
   for(let i=0;i<6;i++){
    c.beginPath();
    for(let x=-8;x<450;x+=8){
     let y=107+i*9+j*33+30*cos(x*.016+h*.68+j)+7*sin(x*.039+h);
     c.lineTo(x,y)
    }
    c.lineWidth=20;c.strokeStyle=g;c.stroke()
   }
  }else for(let j=0;j<2;j++){
   let u=frac(t*.28+j*.5+rand(3));if(u>.25)continue;
   let x=rand(floor(t*.28+j*.5+rand(3))+7*j)*300+189-u*972,y=21+u*836;
   c.globalAlpha=sin(u*4*PI)*a;
   let g=c.createLinearGradient(x,y,x+104,y-88);
   g.addColorStop(0,'#fffde4');g.addColorStop(1,'#95dfff00');
   trail(x,y,x+104,y-88,g,2);wash(x,y,14,14,'#9fffffc8');oval(x,y,2,2,'#fffde5')
  }
  for(let i=0;i<27;i++){
   c.globalAlpha=a*(.42+.31*cos(i+h*3));
   oval(rand(i)*432,47+rand(35+i)*165,i%4?1:.72,i%4?1:2.8,'#d8fffe')
  }
 }else if(k!=='mist'){
  for(let i=0;i<(lamp?6:ice?49:ash?31:19);i++){
   let r=rand(44+i),b=rand(i),up=ash||lamp;
   let f=frac(t*(.028+(ice||ash ? .091 : .038)*r)+rand(i+80));
   let x=(i%2?432:0)+(i%2?-1:1)*(19+(i%3?55:119)*b)+14*sin(h*.9+i);
   let y=48+f*538;
   if(!lamp&&(ice||i%4===0))x=432*b+34*sin(f*5+i)+gust*14;
   c.globalAlpha=a*Math.min(1,6*f,6*(1-f))*(.46+.46*r);
   if(lamp){
    c.save();c.translate(x,632-y);c.rotate(.15*sin(h+i));c.scale(.68+r*.47,.68+r*.47);
    wash(0,0,33,43,'#ff942da3');
    oval(0,0,8,10,'#ee562d');oval(0,0,6,10,'#ffae42');oval(0,1,3,8,'#ffef9e');
    for(let d of [-1,1])trail(-4,d*10,4,d*10,'#673328',2);
    trail(0,11,2*gust,17,'#ff9234',2);c.restore()
   }else if(ice)oval(x,y,.7+r*1.5,.7+r*1.5,'#f4ffff');
   else if(leaf||k==='petals'){
    c.save();c.translate(x,y);c.rotate(h*1.1+i*2.3);c.scale(.6+r*.46,.74+.26*sin(h*3+i));
    if(leaf){
     c.fillStyle=i%2?'#ff7028':'#ffa72d';c.beginPath();
     for(let j=0;j<13;j++){
      let l=j%2?3:9-abs(6-j)*.69;
      c.lineTo(l*sin(.38*(j-6)),-l*cos(.38*(j-6)))
     }
     c.fill();trail(0,6,0,-5,'#ffde71',.86)
    }else{
     oval(-1,-1,2.5,5,'#ffaabd');oval(1,-1,2.5,5,'#ffd6e5')
    }
    c.restore()
   }else{
    y=up?646-y:y+9*cos(h+i);
    c.globalAlpha*=.66+.34*sin(h*3+i);
    wash(x,y,8,9,ash?'#ff7634e0':'#f5ff71d0');
    oval(x,y,1.35,ash?2.6:1.35,ash?'#ffb74d':'#ffffb1')
   }
  }
 }
 c.restore()
}
