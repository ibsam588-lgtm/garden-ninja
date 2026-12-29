function drawKoi(ctx,x,y,heading,length,t,variant=0){
 const c=ctx,{sin,cos}=Math,v=variant,k=5.3*t,gold=v?'#fff6ac':'#ffcd65';
 c.save();c.translate(x,y);c.rotate(heading);c.scale(length/200,length/200);
 c.lineJoin=c.lineCap='round';
 const cache=[];
 const wave=a=>cache[a]??(cache[a]=1.9*sin(k-.019*a)+a*a*.00058*sin(k-.032*a));
 function p(a,b){let d=(wave(a+1)-wave(a-1))*.5,h=b/Math.sqrt(1+d*d);return [100-a+d*h,wave(a)+h]}
 function m(a,b){c.beginPath();c.moveTo(...p(a,b))}
 function B(a,b,d,e,f,g){c.bezierCurveTo(...p(a,b),...p(d,e),...p(f,g))}
 function draw(f,s,w){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
 function eye(a,b,r,f){c.beginPath();c.arc(...p(a,b),r,0,6.284);draw(f)}
 function grad(a,b,d,e,...colors){let g=c.createLinearGradient(a,b,d,e);colors.forEach((f,i)=>g.addColorStop(i/(colors.length-1),f));return g}
 if(v){
  c.save();c.scale(1,.58);
  let g=c.createRadialGradient(16,0,0,16,0,128);
  g.addColorStop(0,'#ffb319d9');g.addColorStop(1,'#ffb31900');c.fillStyle=g;c.fillRect(-114,-128,258,256);c.restore()
 }
 const sides=[-1,1],rays=grad(-35,0,-98,0,'#c94209','#ffae37ec','#fff9cb6b');
 for(let s of sides){
  let a=s*(25+4*sin(k*.75+s));
  m(117,0);B(142,s*5,151,a*1.4,199,a*.78);
  B(180,a*.61,180,s*4,161,0);B(148,-s*3,140,-s*4,117,0);
  draw(rays,'#ffe691c4',1.4);
  for(let j=0;j<6;j++){
   let h=j/6;
   m(136,s*2);B(157,a*h,172,a*h*1.15,188-h*24,a*(.19+h*.78));
   draw(0,'#fffae6a8',.94)
  }
  for(let i of [0,1]){
   let u=i?83:34,h=s*(i?29:43)+(i?4:6)*sin(4*t+s);
   let g=grad(...p(u,12*s),...p(u+29,h),'#fc721cc9','#ffb84dd6','#fffacf89');
   m(u,14*s);B(u+11,h*.97,u+17,h,u+41,h*.95);B(u+27,h*.72,u+31,14*s,u+16,11*s);
   draw(g,'#fff4aec9',1.4);
   for(let j=0;j<4;j++){
    let q=j*.1;
    m(u+7,15*s);B(u+13,h*(.94-q),u+20,h*(.86-q),u+34,h*(.93-q));draw(0,'#fffde9a0',1)
   }
  }
 }
 c.save();
 m(0,0);B(1,18,28,25,50,24);B(96,23,102,8,138,6);B(145,5,145,-5,138,-6);
 B(102,-8,96,-23,50,-24);B(28,-25,1,-18,0,0);
 draw(grad(0,-26,0,28,'#ad4913',v?'#ffae0d':'#ffc682','#fffada',v?'#fff36e':'#fffeee',v?'#ffa204':'#f0b779','#892c11'),gold,2.3);
 c.clip();
 for(let j=v?1:0;j<4;j++){
  let u=16+j*35,s=j%2?1:-1;
  m(u-10,s*16);B(u-17,s*4,u-5,-s*16,u+5,-s*11);B(u+22,-s*4,u+6,s*7,u+25,s*7);
  B(u+34,s*36,u-5,s*32,u-10,s*16);
  draw(grad(95-u,-s*11,88-u,s*24,v?'#ff7320':'#ff9614','#f4370c','#9e1a0f'));
 }
 for(let a=39;a<137;a+=9){
  for(let j=-3;j<=3;j++){
   let u=a+(j%2)*4.5,h=j*6;
   m(u,h-3.6);B(u+6,h-2,u+6,h+2,u,h+3.6);
   draw(0,'#96300042',1.2);m(u+2,h-3);B(u+5,h-1,u+5,h+1,u+2,h+3);
   draw(0,sin(k-a*.08+j)>.69?'#fffbd6c9':'#fff4b45c',1.5)
  }
 }
 m(38,-7);B(67,-11,94,-5,115,0);B(90,-2,56,-4,38,-7);draw('#ffffffe0');
 m(51,0);B(70,-7,90,9*sin(k),109,1);B(90,1,75,11,51,0);draw('#da5406c9',gold,1.5);
 c.restore();
 for(let s of sides){
  m(32,s*20);B(41,s*15,42,s*10,42,s*6);draw(0,'#cd4819b5',1.8);
  eye(19,s*16,4.4,gold);eye(19,s*16,3.35,'#221624');eye(18,s*16-.9,1.35,'#fffee3');
  m(4,s*7);B(-2,s*17,10,s*25,19,s*(25+sin(k)*4));draw(0,gold,1.5)
 }
 if(v){
  m(12,0);
  for(let [a,b] of [[21,-2],[18,-8],[25,-4],[25,-8],[28,0],[25,8],[25,4],[18,8],[21,2]])c.lineTo(...p(a,b));
  draw('#c22510','#fff4a4',.9)
 }
 c.restore()
}
