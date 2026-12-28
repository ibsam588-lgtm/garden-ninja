function briarPoints(from,to,side,t){
 const h=min(1,dist(from,to)/250),x1=to.x+side*h*54,x2=to.x+side*h*23,y1=mix(from.y,to.y,-.09),y2=mix(from.y,to.y,.9),a=[from];
 for(let j=1;j<36;j++){
  const u=j/36,v=1-u,k=sin(PI*u)*h,w=t*2.24+1.17*side;
  const x=v**3*from.x+3*v*u*(v*x1+u*x2)+u**3*to.x+side*k*(8*sin(10*u-w)+3*sin(18*u+w));
  const y=v**3*from.y+3*v*u*(v*y1+u*y2)+u**3*to.y+k*(5*sin(13*u+w)+3*cos(w));
  a.push(pt(clamp(x,28,404),y))
 }
 a.push(to);return a
}
function briarArm(points,side,t,strength=1){
 const m=points.length-1;
 if(m<1||strength<=0)return;
 let len=0;
 for(let j=1;j<=m;j++)len+=dist(points[j-1],points[j]);
 if(len<1)return;
 const scale=min(1,sqrt(len/244))*min(strength,1.45),z=side*1.6+t*2.1;
 const nodes=points.map((p,i)=>{
  const u=i/m,a=points[max(0,i-1)],b=points[min(m,i+1)],d=dist(a,b)||1;
  const r=(15.6-10.8*u+1.3*sin(28*u-z)+.68*cos(46*u+z))*scale;
  return {x:p.x,y:p.y,dx:(b.x-a.x)/d,dy:(b.y-a.y)/d,r,s:sin(u*18+side-.4*t)}
 });
 function on(u,dir,size,rot){
  const p=nodes[Math.round(m*u)],k=size*scale;
  c.save();c.transform(p.dx*k,p.dy*k,side*dir*p.dy*k,-side*dir*p.dx*k,p.x,p.y);
  c.rotate(rot)
 }
 function fill(ink){c.closePath();c.fillStyle=ink;c.fill()}
 function leaf(){
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(8,-10,15,-14,28,-10);c.lineTo(25,-8);
  c.quadraticCurveTo(34,-8,43,-13);c.quadraticCurveTo(37,-4,30,-1);c.lineTo(33,0);
  c.quadraticCurveTo(21,8,0,0);fill('#06312d');edge('#e1ad54',1.25);
  c.beginPath();c.moveTo(1,0);c.bezierCurveTo(9,-12,17,-12,26,-10);c.lineTo(22,-7);c.lineTo(40,-11);
  c.quadraticCurveTo(22,0,1,0);fill('#16816c');
  c.beginPath();c.moveTo(5,-1);c.quadraticCurveTo(16,-9,24,-9);c.lineTo(20,-6);c.lineTo(37,-10);
  c.quadraticCurveTo(25,-4,5,-1);fill('#9cc641');
  c.beginPath();c.moveTo(3,0);c.quadraticCurveTo(23,-2,39,-10);c.moveTo(18,-3);c.lineTo(25,0);edge('#fff28b',.85)
 }
 function thorn(){
  c.beginPath();c.moveTo(6,0);c.bezierCurveTo(6,9,-3,19,-13,23);c.quadraticCurveTo(-5,11,-8,0);
  fill('#5f1232');edge('#37142a',2);
  c.beginPath();c.moveTo(5,2);c.quadraticCurveTo(2,15,-13,23);c.quadraticCurveTo(-6,14,-6,3);
  fill('#f78239');c.beginPath();c.moveTo(3,7);c.lineTo(-13,23);c.quadraticCurveTo(-6,16,-4,8);fill('#ffdb83');
  c.beginPath();c.moveTo(3,5);c.quadraticCurveTo(2,14,-13,23);edge('#fff6b2',1.3)
 }
 c.save();c.globalAlpha*=min(1,strength*1.8);
 for(let i=0;i<5;i++){
  const u=.143+i*.17,k=i%2?-1:1,s=1.26-.53*u;
  on(u,k,s,.85+.21*sin(z+i*3));leaf();c.rotate(.75+.12*cos(z+i));c.scale(.71,.73);leaf();c.restore()
 }
 for(let i=0;i<11;i++){
  const u=.116+i*.077,p=nodes[Math.round(m*u)],s=1-.41*u;
  on(u,i%2?1:-1,s,.15*sin(z+i));c.translate(0,p.r*.63/(s*scale));thorn();c.restore()
 }
 function band(l,r,ink,k=0){
  c.beginPath();
  for(let j=0;j<=2*m+1;j++){
   const p=nodes[j<=m?j:2*m+1-j],d=side*p.r*((j<=m?l:r)+k*p.s);
   c.lineTo(p.x+d*p.dy,p.y-d*p.dx)
  }
  fill(ink)
 }
 band(-1.15,1.15,'#21102a');band(-1,1.04,'#66143c');band(.75,1.04,'#ffbd56');
 band(-.39,.84,'#b63645');band(.14,.72,'#e86144');band(.46,.58,'#ffcc62',.18);
 band(-.38,.27,'#46122e',.65);band(-.26,.18,'#892454',.65);band(.07,.2,'#fa8b73',.65);
 band(-.98,-.87,'#ac4964');
 for(let i=0;i<3;i++){
  on(.23+i*.295,i===1?-1:1,.77,.46+.15*sin(t*3+i));leaf();c.restore()
 }
 for(let k of [-1,1]){
  on(1,k,1,.14*sin(z*1.54+k));
  const y=18+4*sin(z*1.71+k);
  c.beginPath();c.moveTo(-12,-2);c.bezierCurveTo(10,-11,5,y+11,26,y);c.quadraticCurveTo(15,y+12,4,14);
  c.quadraticCurveTo(-2,2,-12,5);fill('#902044');edge('#2a1027',2);
  c.beginPath();c.moveTo(-8,0);c.bezierCurveTo(8,-7,5,y+12,26,y);edge('#ee6339',3);
  c.beginPath();c.moveTo(8,10);c.quadraticCurveTo(15,y+6,26,y);c.lineTo(13,y+3);fill('#ffcc65');c.restore()
 }
 c.restore()
}
