'use strict';
const root=document.getElementById('gn-wild-path'),$=s=>root.querySelector(s),cv=$('.stage'),game=$('.expedition'),ui={};
let c=cv.getContext('2d'),ac;
for(const name of 'demo tour book paper brand idle live caption tag sound help clock lives running score pause foot prompt levels action forward cover small stars message resume replay switch chapterName chapterTag picks previous more page closebook garden'.split(' '))ui[name]=$('.'+name);
const art=Object.fromEntries('land0 land1 land2 mark hero lily jaw cast pod dragon flora'.split(' ').map(k=>[k,'art/'+k+'.webp'])),img={};
const prefs={drift:!matchMedia('(prefers-reduced-motion: reduce)').matches,shake:!matchMedia('(prefers-reduced-motion: reduce)').matches};
let shake=0,pen=false,watching=false,mode='ready',now=1,elapsed=0,hearts=3,remaining=60,level=0,mission,chapter=0,kind=0,dust=[],rings=[],comboText=[],panel='',page=0,held=null,age=0,loading=true,last=0,notice='',until=0,touring=false,tourStart=0,flip=0,waiting=null;
// Older iOS 15 WebKit builds predate Array.at.
if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{value:function(i){return this[i<0?this.length+i:i]}});
const names=[
 ['Bamboo Dash','Thorn Towers','Canopy Run','Broken Boughs','Spring Flight','Gale Chase','Spore Rush','Jade Gates','Cloud Steps','Thorn Relay'],
 ['Leaf Volley','Mirror Moss','Lotus Guard','Split Shell','Twin Roots','Queen’s Thorns','Two Bounces','Warden Order','Prism Guard','Briar Crown'],
 ['Bamboo Spring','Twin Petals','Parallel Springs','Twin Gears','Hanging Gardens','Waterwheel','Backspin','Gear Garden','Dry Stones','Canal Crown'],
 ['Night Watch','False Alarm','Leaf Cloak','Twin Watchers','Moon Mist','Silent Steps','Lantern Patrol','Sleeping Gates','Cloud Sprint','Ghost Passage'],
 ['Thornjaw','Lock & Thorn','New Growth','Double Volley','Healing Rain','Wild Heart','Iron Thorns','Icebound Vines','Spiral Heart','Feral Crown'],
 ['Golden Current','Lantern Trail','Whorl Crossing','Pearl Dive','Lotus Ferry','Tide Chase','Twin Docks','Night Fishing','Crosscurrent','Koi Festival'],
 ['Lotus Echo','Backflow','Drifting Blooms','Thorn Lure','Mirror Pond','Midnight Wheel','Double Beat','Sunset Mirror','Opposite Orbit','Echo Master'],
 ['Seed Slide','Briar Bend','Double Harvest','Moving Beds','Sun Rings','Golden Orchard','Twin Hoops','Thorn Maze','Wandering Rings','Sunfall Orchard'],
 ['Sakura Siege','Thorn Armor','Golden Chain','Wild Seeds','Frost Circle','Last Blossom','Petal Order','Root Circuit','Bark Breaker','Bloom Tempest'],
 ['Sun Dragon','Thorn Coil','Frost Breath','Skybreaker','Twin Suns','Last Eclipse','Solar Flares','Moon Rift','Star Orchard','Dragon Crown']
];
const tasks=[
 ['Jump the weeds','Double jump','Duck under vines','Leap over gaps','Ride spring flowers','Beat the wind','Dodge rising spores','Jump through rings','Leap floating steps','Clear the gauntlet'],
 ['Aim a leaf blade','Bank your shot','Spare the flowers','Break the shells','Link two targets','Hunt the queen','Bank twice','Follow the numbers','Bank past flowers','Break twin guards'],
 ['Turn water pipes','Split the flow','Join two streams','Rotate gear pairs','Feed three blooms','Fill all four pots','Turn red gears left','Match paired gears','Avoid leaking water','Power both gardens'],
 ['Sneak past the eye','Read short glances','Hide in foliage','Evade two eyes','Cross the mist','Escape unseen','Dodge moving lights','Hide to open gates','Ride drifting cover','Outrun the patrol'],
 ['Parry the thorns','Break golden locks','Cut regrown vines','Repel twin shots','Spare blue drops','Strike three seams','Wait for gold thorns','Crack frozen knots','Track the heart','Master every parry'],
 ['Ride a giant koi','Trace the shoal','Dodge the vortex','Find hidden fry','Ferry two at a time','Guide the shoal','Alternate docks','Chase the pearl','Ride the current','Escort two schools'],
 ['Recall the blooms','Play in reverse','Track moving pads','Ignore the decoy','Mirror the signals','Reverse the wheel','Repeat double flashes','Mirror in reverse','Tap across the pond','Read each new rule'],
 ['Draw a vine ramp','Bend round thorns','Grow two plants','Aim at moving pots','Thread the hoop','Plant three seeds','Thread two hoops','Weave past thorns','Catch moving hoops','Link all three rings'],
 ['Defend the tree','Cut the knots','Slice in pairs','Spare sunflowers','Draw a frost loop','Adapt each wave','Cut in number order','Link three weeds','Break double shells','Defend a vortex'],
 ['Fly and fire','Evade thorn pillars','Dodge icicles','Escape the dive','Chase the jewel','Survive the storm','Evade twin beams','Find the moon gate','Catch power petals','Beat all three forms']
];
const disciplines=[sprint,ricochet,sluice,sneak,briar,koiride,echo,graft,weedstorm,skywyrm];
const chapterNames=['First Light','Afterglow','The Crossing','Hidden Paths','Sky Gardens','Eclipse','Sun Temple','Moonlit Maze','Starfall','The Crown'];
const order=['0123456789','5681403279','3715496208','6108495237','7230481569','8502617349','1538470629','7023596814','6380142579','2075683149'];
const landscapes=[[8,8,8,11,8,11],[0,6,1,2,5,7],[2,3,0,6,1,2],[9,9,9,9,9,9],[0,5,3,7,1,4],[1,4,3,7,2,5],[3,5,1,4,6,7],[10,10,10,10,10,10],[10,10,10,10,10,10],[11,11,7,11,11,11]];
const controls=[
 'Tap to jump over a weed. Tap again in midair for extra height. Reach the shrine with at least one heart.',
 'Drag toward a target and release to throw a leaf blade. The dotted line shows where it will bounce.',
 'Tap the brass joints to rotate the bamboo. Connect flowing water to every plant.',
 'Hold while the eye sleeps. Lift your finger at the amber warning to hide in the leaves. Reach the shrine unseen.',
 'Swipe through the two vines. Slice the flying thorns back at the monster, then follow the golden cut across its heart.',
 'Drag to guide your golden koi. Gather the small fish and steer clear of swirling water.',
 'Watch the flowers light up, then tap the pattern. Tap the middle pad to see it again.',
 'Draw a sloping vine from below the golden seed to just above the flowerpot. Lift your finger to drop the seed.',
 'Swipe through the attacking weeds before they reach the tree. You can cut more than one in a single stroke.',
 'Drag left and right. Your ninja fires automatically. Stay under the glowing target and dodge incoming attacks.'
];
const kb=['Space to jump','Arrows to aim, Space to throw','Arrows to select, Space to turn','Hold Space to move','K to cut','Arrows to swim','Arrows to select, Space to tap','Space to grow a vine','K to slash','Arrows to steer'];
const timeLimits=[60,58,55,52,49,47,46,45,44,43];
const stageAt=i=>+order[floor(i/10)][i%10],nameAt=i=>names[stageAt(i)][floor(i/10)],taskAt=i=>tasks[stageAt(i)][floor(i/10)],fmt=i=>String(i).padStart(2,'0');
const native=!!window.WildPath;
function post(type,fields={}){
 if(native)window.WildPath.postMessage(JSON.stringify({type,...fields}))
}
let run=0,profile,inHub=false;
function save(){profile.level=level;post('select',{level})}
const count=()=>profile.stars.filter(Boolean).length;
function say(s,d=1.1){notice=s;until=now+d}
function hit(p,why){
 if(mode!=='run')return;
 if(!watching&&profile.shield){
  profile.shield=false;post('block');burst(p,'#9ef69b',28,178);
  sound('rain');say('Leaf shield blocked a hit',1.3);return
 }
 hearts--;burst(p,'#ff7244',20,155);shake=.2;flip=.26;sound('bite');say(why||'Try again',1.1);
 if(hearts<=0)end(false,why||'Guard your flowers')
}
function win(){if(mode==='run')end(true,'')}
function end(won,reason){
 const earned=won?10*max(0,hearts-profile.stars[level]):0;
 mode='end';age=0;held=null;pen=false;ui.foot.hidden=ui.live.hidden=true;
 if(won){
  burst(pt(212,295),'#ffd356',50,255);sound('koi');
  if(!watching){
   profile.stars[level]=max(hearts,profile.stars[level]);profile.best[level]=min(profile.best[level]||600,max(1,Math.round(elapsed*10)));
   renderBook()
  }
 }else sound('bite');
 waiting={won,reason,earned};
 if(!watching)post('result',{run,level,stars:won?hearts:0,tenths:clamp(Math.round(elapsed*10),1,600)})
}
function choice(type,top,title,body,main,other,stars=''){
 panel=type;ui.cover.hidden=false;ui.cover.classList.toggle('planting',type==='garden');ui.cover.classList.toggle('victory',type==='win');
 ui.small.textContent=top;$('#wild-end').textContent=title;
 ui.stars.textContent=stars;ui.stars.hidden=!stars;ui.message.textContent=body;
 ui.resume.textContent=main;ui.replay.textContent=other;
 ui.idle.hidden=ui.live.hidden=ui.foot.hidden=true;ui.resume.focus({preventScroll:true})
}
function present(){
 const {won,reason}=waiting,top=(watching?'Demo':'Level '+fmt(level+1))+' · '+nameAt(level);
 if(!won)choice('lost',top,remaining<=0?'Time’s up':'Try again',reason||controls[kind],'Retry','Watch demo');
 else if(watching)choice('demo',top,'Your turn',taskAt(level)+'. '+controls[kind],'Play this level','Watch again');
 else {
  const bonus=native&&waiting.earned?'  ·  +'+waiting.earned+' points':'';
  const record='Best '+(profile.best[level]/10).toFixed(1)+'s';
  choice('win',top,count()===100?'Garden restored':'Level clear',elapsed.toFixed(1)+'s  ·  '+record+bonus+'\n'+count()+' of 100 flowers grown',level===99?'Your garden':'Next · '+nameAt(level+1),'Replay','★'.repeat(hearts)+'☆'.repeat(3-hearts));
 }
 if(!watching)post('break',{run});
 waiting=null
}
function tourStep(){
 if(level<9)loadLevel(level+1,true,false,true);
 else{touring=false;mode='end';waiting=null;choice('recap','Garden Ninja','Ten ways to play','Pick a challenge from Levels or take on the dragon yourself.','Fight the dragon','Watch tour again')}
}
function loadLevel(i,watch=false,persist=false,tour=false){
 touring=tour;
 level=clamp(i,0,99);chapter=floor(level/10);kind=stageAt(level);page=floor(level/5);
 watching=watch;panel='';pen=false;age=elapsed=last=shake=flip=until=0;
 hearts=3;remaining=timeLimits[chapter];dust=[];rings=[];comboText=[];held=waiting=null;
 mode=watch?'run':'ready';mission=disciplines[kind](chapter);
 game.classList.remove('open');$('.arena').inert=false;ui.cover.hidden=true;
 ui.idle.classList.toggle('compact',kind!==0&&kind!==8);
 ui.caption.classList.toggle('long',nameAt(level).length>13);
 ui.tag.textContent='Level '+fmt(level+1)+'  ·  '+timeLimits[chapter]+'s';
 ui.caption.querySelector('h2').textContent=nameAt(level);
 cv.setAttribute('aria-label',nameAt(level)+'. '+controls[kind]+' '+kb[kind]);
 if(!watch)save();else post("demo");sync();renderBook();paint()
}
function start(){
 if(mode==='ready'){mode='run';elapsed=0;last=0;post('start',{run:++run,level});sync()}
}
function sync(){
 if(panel||mode==='end')return;
 ui.idle.hidden=mode!=='ready';ui.live.hidden=mode!=='run';ui.foot.hidden=false;ui.sound.setAttribute('aria-pressed',String(profile.sound));
 ui.action.textContent=mode==='ready'?'▶  Play':watching?'Play yourself':'Restart';
 ui.forward.hidden=level===99;ui.action.classList.toggle('solo',level===99);
 ui.tour.classList.toggle('playing',touring);
 ui.tour.querySelector('span').textContent=touring?'End tour':'Tour';
 ui.tour.setAttribute('aria-label',touring?'End tour':'Play a tour of all ten challenge types');
 ui.running.textContent=(watching&&!touring?'Demo · ':'')+nameAt(level);
 updateText()
}
function put(el,s){if(el.textContent!==s)el.textContent=s}
function updateText(){
 const k=ceil(max(0,remaining));
 put(ui.clock,touring?'Tour':floor(k/60)+':'+fmt(k%60));
 put(ui.lives,touring?(level+1)+' / 10':(profile.shield&&!watching?'✦ ':'')+'♥'.repeat(hearts)+'♡'.repeat(3-hearts));
 put(ui.score,mission.status());put(ui.prompt,until>now?notice:mission.hint())
}
function closeDialog(){
 panel='';ui.cover.hidden=true;last=0;sync();paint()
}
function pause(){
 if(loading||mode==='end'||panel)return;
 if(held!==null){mission.cancel?.();if(kind===3)mission.up(pt(0,0));held=null}
 choice('pause','Level '+fmt(level+1)+' · '+taskAt(level),nameAt(level),controls[kind]+(native?'':' '+kb[kind]+'.'),mode==='ready'?'Got it':'Resume',mode==='ready'?'Watch demo':'Restart')
}
function showGarden(){
 if(native&&profile.hub){openHub('garden');return}
 choice('garden','Your garden',count()+' flowers',profile.stars.reduce((a,b)=>a+b,0)+' stars earned. Each level grows a new flower. Replay with all three hearts to earn three stars.','Keep playing','Find a new level');paint()
}
function switchBook(){
 if(loading)return;
 if(native&&profile.hub){openHub('levels');return}
 if(getComputedStyle(ui.book).display==='none'){
  game.classList.add('open');$('.arena').inert=true;held=null;
  if(mode==='run'&&kind===3)mission.up(pt(0,0));
 }else{
  if(mode==='run'&&!panel)pause();
  page=floor(level/5)
 }
 renderBook();ui.picks.children[level%5].focus({preventScroll:true})
}
function closeBook(){game.classList.remove('open');$('.arena').inert=false;last=0}
ui.garden.onclick=()=>{closeBook();showGarden()};
ui.closebook.onclick=closeBook;
ui.resume.onclick=()=>{
 if(panel==='garden')loadLevel(level);
 else if(panel==='pause')closeDialog();
 else if(panel==='win'&&level===99)showGarden();
 else loadLevel(panel==='win'?level+1:level,false,true)
};
ui.replay.onclick=()=>{
 if(panel==='recap')loadLevel(0,true,false,true);
 else if(panel==='garden'){const k=profile.stars.indexOf(0);loadLevel(max(0,k),false,true)}
 else loadLevel(level,panel==='demo'||panel==='lost'||panel==='pause'&&mode==='ready')
};
ui.help.onclick=ui.pause.onclick=pause;ui.levels.onclick=ui.switch.onclick=switchBook;
ui.demo.onclick=()=>loadLevel(level,true);
ui.action.onclick=()=>{
 if(mode==='ready')start();
 else loadLevel(level)
};
ui.tour.onclick=()=>{if(touring){loadLevel(tourStart);return}tourStart=level;loadLevel(0,true,false,true)};
ui.forward.onclick=()=>touring?tourStep():loadLevel(level+1,false,true);
ui.sound.onclick=()=>{profile.sound=!profile.sound;sync();post('effects',{enabled:profile.sound});if(profile.sound)sound('rain')};
ui.previous.onclick=()=>{page=max(0,page-1);renderBook()};
ui.more.onclick=()=>{page=min(19,page+1);renderBook()};
function scenery(i){
 const n=floor(i/10),k=stageAt(i),index=landscapes[k][n%6],im=img['land'+floor(index/4)],w=im.naturalWidth/2,h=im.naturalHeight/2;
 const z=[1,1.06,1.1,1.03,1.13,1.07,1.15,1.08,1.01,1.16][n],vw=(w-6)/z,vh=(h-6)/z;
 const ox=(w-6-vw)*(n%2===1?.8:.18);
 c.save();if(n%2===1){c.translate(432,0);c.scale(-1,1)}
 c.drawImage(im,index%2*w+3+ox,floor(index%4/2)*h+3,vw,vh,-3,-4,438,698);
 c.restore();
 if(n===2||n===5){c.fillStyle=n===5?'#491e7645':'#164a8824';c.fillRect(0,0,432,690)}
}
function buildBook(){
 for(let j=0;j<5;j++){
  const b=document.createElement('button');b.type='button';b.className='pick';
  const a=document.createElement('canvas');a.width=240;a.height=208;a.setAttribute('aria-hidden','true');
  b.append(a,...['em','b','small'].map(k=>document.createElement(k)));
  b.onclick=()=>loadLevel(page*5+j,false,true);ui.picks.append(b)
 }
}
function mini(canvas,i){
 const old=c;c=canvas.getContext('2d');c.save();c.setTransform(1,0,0,1,0,0);
 const k=stageAt(i),n=floor(i/10);
 c.save();c.scale(.59,.59);c.translate(-18,-44);scenery(i);c.restore();
 shade(0,216,'#000f1510','#000f154a');
 c.translate(107,105);
 if(k===0){
  path([pt(-141,110),pt(145,24)]);edge('#20300b',20);edge('#bbd451',12);
  c.rotate(-.31);warrior(1,-8,1,148)
 }else if(k===1){
  eye(19,-5,159,n%2);star(-51,16,56,'#ffe396');star(-51,16,32,'#ffffff');stroke([pt(-145,62),pt(-48,16),pt(88,-43)],'#ffe976',5)
 }else if(k===2){
  path([pt(-155,-100),pt(-81,-74),pt(13,-55)]);edge('#1a3317',37);edge('#d8b537',29);edge('#fce978',5);
  path([pt(12,-55),pt(19,0),pt(8,43)]);edge('#54ecfa',9);
  flora(4,-4,56,162,140);flora(3,-6,14,150,100);flora(0,-12,-7,120)
 }else if(k===3){glow(-45,0,113,'#825cf7',.39);warrior(2,9,10,176);flora(3,-17,81,213,90)}
 else if(k===4){jawHead(-4,0,179,.6)}
 else if(k===5){arch(3,59,.2,1);swim(-4,4,-.7,229,1,1)}
 else if(k===6){sprite(img.lily,0,-7,41,182,116);sprite(img.lily,1+n%3,-8,-7,152)}
 else if(k===7){c.beginPath();c.moveTo(-150,-40);c.quadraticCurveTo(-67,79,147,58);edge('#23400d',25);edge('#91cb37',18);mote(pt(-17,-9),3.6);flora(3,-32,-56,85,51)}
 else if(k===8){bud(pt(-17,9),1,168);eye(55,-41,104)}
 else{c.drawImage(img.dragon,-94,-93,182,182)}
 c.restore();c=old
}
function renderBook(){
 const j=floor(page/2),base=page*5;
 ui.chapterTag.textContent='Chapter '+fmt(j+1)+' / 10';
 ui.chapterName.textContent=chapterNames[j];ui.previous.disabled=page===0;ui.more.disabled=page===19;
 ui.page.textContent='Levels '+(base+1)+'–'+(base+5)+' of 100';
 Array.from(ui.picks.children).forEach((button,k)=>{
  const i=base+k,score=profile.stars[i],a=button.children;
  button.setAttribute('aria-pressed',String(level===i));button.setAttribute('aria-label','Level '+(i+1)+' · '+nameAt(i)+' · '+taskAt(i)+(score?' · '+score+' stars':''));
  if(button.dataset.id!==String(i)){mini(a[0],i);button.dataset.id=i}
  a[1].textContent='LV '+fmt(i+1)+(score?'   '+'★'.repeat(score):'');
  a[2].textContent=nameAt(i);a[3].textContent=taskAt(i)
 });
 const old=c;c=ui.garden.querySelector('canvas').getContext('2d');
 c.clearRect(0,0,98,82);flora(3,51,59,103,47);flora(2,75,42,48);flora(1,25,44,47);flora(0,50,32,62);c=old;
 ui.garden.querySelector('span').textContent=count()+' / 100'
}
function grove(){
 scenery(5);shade(0,690,'#03131800','#0b211c48','#082214bf');
 for(let i=0;i<100;i++){
  const x=32+i%10*40+floor(i/10)%2*6,y=90+floor(i/10)*39+sin(now+i)*3;
  sprite(img.lily,0,x,y,39,30);
  if(profile.stars[i]){flora(stageAt(i)%3,x,y-6,34);if(profile.stars[i]===3)star(x+12,y-16,5,'#fffdd2')}
 }
 ghost(pt(290,500),106,2);flora(3,288,534,151,64)
}
function particles(dt){
 shake=max(0,shake-dt);flip=max(0,flip-dt);
 for(const p of dust){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*310;p.r+=dt*5}
 for(const ps of [rings,comboText])for(const p of ps)p.age+=dt;
 dust=dust.filter(p=>p.age<p.life).slice(-320);rings=rings.filter(p=>p.age<.64);comboText=comboText.filter(p=>p.age<1.05)
}
function effects(){
 for(const p of dust){
  c.save();c.translate(p.x,p.y);c.rotate(p.r);c.globalAlpha=clamp((1-p.age/p.life)*1.8);
  if(!p.type)star(0,0,p.size,p.ink);else oval(0,0,p.size,p.size*(p.type===2?.34:.71),p.ink);c.restore()
 }
 for(const p of rings){
  const q=p.age/.64,r=p.r*(1-pow(1-q,3));c.save();c.globalAlpha=.85*(1-q);
  ring(p.x,p.y,r,r*.71,p.ink,2.4);c.restore()
 }
 feedback()
}
function step(dt){
 if(inHub||panel||game.classList.contains('open'))return;
 now+=dt;particles(dt);
 if(mode==='end'){
  age+=dt;
  if(waiting&&age>.78){if(touring)tourStep();else present()}
  return
 }
 if(mode!=='run')return;
 elapsed+=dt;remaining=timeLimits[chapter]-elapsed;
 if(touring&&elapsed>=[4.15,4.2,4.3,4.56,5.35,4.4,5.6,4.35,4.25,5.15][level]){tourStep();return}
 if(watching)mission.bot(dt);
 if(mode==='run')mission.tick(dt);
 if(remaining<=0&&mode==='run')end(false,'Try the level again or watch the ninja complete it.')
}
function paint(){
 if(loading)return;
 c.save();c.setTransform(2,0,0,2,0,0);
 if(panel==='garden'){grove();c.restore();return}
 if(shake>0&&prefs.shake)c.translate(8*shake*sin(now*72),11*shake*cos(now*62));
 scenery(level);
 if(prefs.drift){
  const season=[['petals','sun'],['lanterns','petals'],['rain','mist'],['fireflies','petals'],['mist','sun'],['embers','fireflies'],['sun','embers'],['mist','lanterns'],['fireflies','rain'],['petals','embers']][chapter];
  const j=kind===3?'fireflies':season[floor(elapsed/11)%2];paintWeather(c,j,now,.54,level+1)
 }
 c.save();mission.draw();c.restore();
 if(flip>0)shade(0,690,'#ff3a2f6e','#ff532a05','#ff433b92');
 effects();
 if(mode!=='end'){
  shade(-4,mode==='ready'?155:110,'#02191ddf','#0718138e','#091b0b00');
  shade(539,160,'#031e1c00','#03201dea','#031d20ff')
 }
 if(mode==='end'&&waiting?.won){
  for(let j=0;j<18;j++){
   const p=j*T/18,a=p+age*2,u=age*227;
   star(216+u*cos(a),333+u*sin(a),sin(age*PI)*10,'#ffeb86')
  }
 }
 c.restore()
}
function point(e){
 const b=cv.getBoundingClientRect();
 return pt(clamp((e.clientX-b.left)*432/b.width,0,432),clamp((e.clientY-b.top)*690/b.height,4,594))
}
const valid=()=>!inHub&&!loading&&!panel&&mode!=='end'&&!game.classList.contains('open');
cv.onpointerdown=e=>{
 if(!valid()||held!==null||e.button>0)return;
 if(watching)loadLevel(level);
 held=e.pointerId;cv.setPointerCapture?.(held);start();mission.down(point(e))
};
cv.onpointermove=e=>{if(held===e.pointerId&&valid())mission.move(point(e))};
cv.onpointerup=e=>{if(e.pointerId===held){held=null;if(valid())mission.up(point(e))}};
cv.onpointercancel=e=>{if(e.pointerId===held){held=null;mission.cancel?.();if(kind===3)mission.up(point(e));pen=false}};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  e.preventDefault();if(game.classList.contains('open'))closeBook();else if(panel==='pause')closeDialog();else pause();return
 }
 if(!valid()||![' ','k','K','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
 if(e.key===' '&&e.target.closest?.('button'))return;
 if(e.repeat&&![1,5,9].includes(kind))return;
 e.preventDefault();if(watching)loadLevel(level);start();mission.key(e.key.toLowerCase()==='k'?' ':e.key);
});
document.addEventListener('keyup',e=>{if(valid())mission.keyUp?.(e.key)});
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden&&mode==='run'&&!panel&&!game.classList.contains('open'))pause()});
let framePending=false;
function requestFrame(){
 if(framePending||inHub)return;
 framePending=true;requestAnimationFrame(frame)
}
function frame(t){
 framePending=false;
 if(!root.isConnected)return;
 if(inHub)return;
 const delay=t-last;if(last&&delay<(mode==='run'?14.6:30)){requestFrame();return}
 const dt=last?min(.16,delay/1000):0;last=t;
 if(!document.hidden&&!game.classList.contains('open')&&(!panel||panel==='garden')){
  if(!panel)for(let n=ceil(dt*60),i=0;i<n;i++)step(dt/n);
  else now+=dt;
  if(!panel&&mode!=='end')updateText();
  paint()
 }
 requestFrame()
}
function boot(){
 buildBook();ui.brand.src=art.mark;
 let pending=Object.keys(art).length;
 for(const [k,source] of Object.entries(art)){
  const im=img[k]=new Image();
  im.onload=()=>{
   if(--pending)return;
   loading=false;loadLevel(profile.level);requestFrame();
   post('loaded')
  };
  im.onerror=()=>{post('error');ui.prompt.textContent='Reopen to load the garden'};im.src=source
 }
}
// Park the local canvas while Flutter owns the screen. Resuming a scored
// challenge must preserve its run id, timer, input state and remaining lives.
function openHub(tab){
 if(loading||inHub||!profile.hub)return;
 const resume=mode==='run'&&!watching;
 if(mode==='run'&&!panel)pause();
 inHub=true;
 post('hub',{tab,resume})
}
window.gardenHost={
 init(data){
  if(profile)return;
  profile=data;
  if(native&&profile.hub)root.classList.add('has-hub');
  boot()
 },
 home(){openHub('home')},
 enter(action,index){
  if(loading||!profile.hub||!Number.isInteger(index)||index<0||index>99)return;
  inHub=false;last=0;
  if(action==='resume'&&mode==='run'&&!watching&&panel==='pause')closeDialog();
  else if(action==='tour'){tourStart=index;loadLevel(0,true,false,true)}
  else if(action==='demo')loadLevel(index,true);
  else {loadLevel(index);start()}
  requestFrame()
 },
 shield(enabled){profile.shield=enabled;if(!loading)sync()},
 pause(){if(!loading&&mode==='run'&&!game.classList.contains('open'))pause()},
 back(){
  if(loading)return;
  if(game.classList.contains('open'))closeBook();
  else if(panel==='pause')closeDialog();
  else if(mode==='end'||panel==='garden')loadLevel(touring?tourStart:level);
  else if(watching)loadLevel(touring?tourStart:level);
  else if(mode==='run')pause();
  else if(profile.hub)openHub('home');
  else post('exit')
 },
};
if(native)post('ready');
else window.gardenHost.init({level:0,stars:Array(100).fill(0),best:Array(100).fill(0),sound:true});
