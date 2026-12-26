// Single-player arcade finale. Load immediately after the Toy Store installer.
(() => {
 const install=window.__uvzuInstallToyStore;
 window.__uvzuInstallToyStore=source=>{
   const anchor='  requestAnimationFrame(loop);\n})();';
   source=install(source);
   // Share only scenery painters, never another level's update or spawn logic.
   window.__uvzuPlaces={};
   source=source.replace('function drawStreet() {','window.__uvzuPlaces.freeway=()=>drawStreet(true); function drawStreet(parade=false) {')
     .replace('if (!city.ending && city.clock > 2','if (parade) return; if (!city.ending && city.clock > 2');
   for(const name of ['lake','ice','halloween','toy','neighborhood']){
     const signature='function '+name+'Runtime() {';
     source=source.replace(signature,signature+' window.__uvzuPlaces.'+name+'='+(name==='ice'?'sceneryPaint':'scenery')+';');
   }
   source=source.replace('function rainbowScenery() {', 'window.__uvzuCurtain={rainbow:()=>backgroundLayer("rainbow",rainbowScenery),human}; function rainbowScenery() {');
   if(!source.includes(anchor)) throw Error('Finale: missing game loop');
   return source.replace(anchor,()=> '('+runtime.toString()+')();\n'+anchor);
 };
 function runtime(){
 const code=()=>window.__uvzuCurrentLevelCode, sky=()=>code()==='SKY12', active=()=>sky()||code()==='MOON13';
 const prior={update,draw,fullRestart,startMusic}, songs={}, cap=(v,l,h)=>Math.max(l,Math.min(h,v));
 let g,playing=null;
 // Four-second square-wave victory sting before the original Rainbow theme.
 function victoryTune(){
   const hz=16000,n=hz*4,b=new ArrayBuffer(n+44),v=new DataView(b);
   const word=(i,x)=>v.setUint16(i,x,true),num=(i,x)=>v.setUint32(i,x,true);
   num(0,0x46464952);num(4,n+36);num(8,0x45564157);num(12,0x20746d66);num(16,16);
   word(20,1);word(22,1);num(24,hz);num(28,hz);word(32,1);word(34,8);num(36,0x61746164);num(40,n);
   const tune=[60,64,67,72,76,74,72,67,69,72,77,81,79,76,74,71,72,76,79,84,84,84,84,84];
   for(let i=0;i<n;i++){
     const t=i/hz,j=Math.floor(t*6),u=t*6-j;
     const pulse=(m,d)=>t*440*2**((m-69)/12)%1<d?1:-1;
     v.setUint8(44+i,128+Math.min(1,4-t)*(37*pulse(tune[j],.25)*(1-u*.63)+20*pulse([48,48,41,43,48,48][j>>2],.5)));
   }
   return URL.createObjectURL(new Blob([b],{type:'audio/wav'}));
 }
 function silence(){if(playing){playing.pause();playing=null;}}
 function music(){if(!active()||paused||document.hidden||g?.phase==='lost'){silence();return;}
   window.__uvzuStopMainMusic?.();const k=g?.phase==="home"?(g.age<4?"victory":"home"):code(),a=songs[k] ||= new Audio(k==="victory"?victoryTune():k==="home"?"./bgm_main.mp3":sky()?'./balloon-brass.wav':'./moon-clock.wav');
   if(playing!==a||a.paused){silence();playing=a;a.loop=true;a.volume=.38;a.play()?.catch(()=>{});}
 }
 startMusic=function(){if(active())music();else{silence();prior.startMusic();}};
 const pause=window.__uvzuSetPaused;
 window.__uvzuSetPaused=function(v){pause(v);if(active())music();};
 document.addEventListener('visibilitychange',()=>{if(active())music();});
 window.addEventListener('pagehide',silence);
 window.addEventListener('pointerdown',()=>{if(active())music();});
 function reset(){g={level:code(),phase:'intro',t:0,age:0,x:150,y:sky()?310:433,face:1,shots:[],foes:[],spawn:0,kills:0,next:1,
   cd:0,inv:1,held:false,dash:0,hop:0,hp:3,cycle:0,bossHP:3,hit:false};if(sky())initSky();}
 fullRestart=function(){silence();prior.fullRestart();if(active())reset();};
 function phase(p){g.phase=p;g.age=0;g.shots=[];g.held=!!input.a;}
 function go(k){silence();window.__uvzuCurrentLevelCode=k;window.__uvzuLevelTheme=k==='SKY12'?'balloon':'moon';fullRestart();music();}
 function hurt(){if(g.inv>0||g.phase==='lost')return;g.inv=1.5;if(--g.hp>0)return;
   if(--player.lives<=0){phase('lost');silence();window.__uvzuShowGameOver?.(()=>fullRestart());return;}
   if(g.phase==='escape')begin('escape');else {g.hp=3;g.x=120;g.y=433;g.dash=g.hop=0;}}
 const pilotY=()=>g.y-76*Math.sin(Math.PI*g.hop/(g.phase==='core'?1.22:.95));
 const jump=()=>!!(input.a||keys[' ']), attack=()=>input.b||keys.enter;
 const clamp=v=>cap(v,0,1), mix=(a,b,t)=>a+(b-a)*clamp(t);
 const scenes={intro:4,rocket:11,reveal:7,mutate:10,collapse:4,evacuate:5,returning:8};
 const next={intro:'fight',rocket:'moon',reveal:'suit',mutate:'beast',collapse:'core',evacuate:'escape',returning:'home'};
 function begin(p){
   phase(p);g.held=jump();g.cycle=0;g.round=0;g.target=null;g.flash=0;g.hop=g.dash=g.cd=0;g.face=1;
   if(p==='rocket'){g.from=[g.x,g.y];return;}
   g.x=115;g.y=430;g.inv=0;g.slow=0;
   if(['suit','beast','core','escape'].includes(p))g.hp=3;
   if(p==='escape'){g.opened=[];g.released=tubes.length;g.time=35;g.freed=0;g.scroll=0;}
   if(p==='home'){g.tour=tour();music();g.fanfare=true;}
 }
 const nodes=[[245,396],[486,468],[714,392]], pods=[[430,390],[940,472],[1490,400]];
 const suitTime=()=>5.9-g.round*.3, beastTime=()=>7.7-g.round*.35;
 const sweep=()=>850-(g.cycle-.95)*520;
 const leapHeight=()=>g.y-pilotY();
 function impact(){
   g.flash=.42;g.round++;g.cycle=0;g.target=null;g.shots=[];g.inv=1;
   if(g.phase==='suit'){g.stagger=.86;g.dash=0;return;}
   if(g.round===3)begin({suit:'mutate',beast:'collapse',core:'evacuate'}[g.phase]);
 }
 function moon(dt,press){
   const d=currentDirection(),p=g.phase;
   if(p==='suit'&&g.stagger>0){
     g.stagger=Math.max(0,g.stagger-dt);
     if(!g.stagger&&g.round===3)begin('mutate');
     return;
   }
   for(const k of ['cd','inv','dash','hop','slow','flash'])g[k]=Math.max(0,(g[k]||0)-dt);
   if(d.dx&&!g.dash)g.face=Math.sign(d.dx);
   if(press&&!g.hop)g.hop=p==='core'?1.22:.95;
   if(attack()&&!g.cd){g.dash=.17;g.cd=.48;}
   const limit=p==='escape'?(pods[g.freed]?.[0]??2010):910;
   g.x=cap(g.x+(g.dash?g.face*470:d.dx*(g.slow?132:247))*dt,45,limit);
   g.y=cap(g.y+d.dy*170*dt,362,493);
   const near=(x,y,w,h)=>Math.abs(x-g.x)<w&&Math.abs(y-g.y)<h;
   const ground=leapHeight()<34;
   g.cycle+=dt;
   const t=g.cycle;
   if(p==='fight'){
     if(g.spawn<6&&(g.next-=dt)<=0&&g.foes.length<3){g.foes.push({x:918,y:372+(g.spawn++*47)%120});g.next=1.35;}
     for(const e of g.foes){
       e.x+=Math.sign(g.x-e.x)*85*dt;e.y+=Math.sign(g.y-e.y)*48*dt;
       if(g.dash&&near(e.x,e.y,72,49)&&leapHeight()<52){e.dead=true;g.kills++;}
       else if(near(e.x,e.y,38,31)&&ground)hurt();
       if(g.phase!==p)return;
     }
     g.foes=g.foes.filter(e=>!e.dead);
     if(g.kills===6)begin('reveal');
   }else if(p==='suit'){
     if(t>=.95&&t<2.6&&Math.abs(sweep()-g.x)<37&&ground)hurt();
     if(t>=2.55&&!g.target)g.target=[g.x,g.y];
     if(t>=3.55&&t<3.94&&near(...g.target,68,46)&&ground)hurt();
     if(g.phase!==p)return;
     if(t>=3.95&&g.dash&&near(788,430,103,70)&&ground)impact();
     else if(t>suitTime()){g.cycle=0;g.target=null;}
   }else if(p==='beast'){
     for(const [at,ice] of [[.64,false],[1.8,true],[2.65,false]]){
       if(t>=at&&t-dt<at){
         const angle=Math.atan2(g.y-421,g.x-690);
         const speed=300+g.round*35;
         g.shots.push({x:690,y:421,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),ice});
       }
     }
     for(const s of g.shots){
       s.x+=s.vx*dt;s.y+=s.vy*dt;
       if(near(s.x,s.y,39,28)&&ground){if(!g.inv&&s.ice)g.slow=1.25;hurt();s.dead=true;}
     }
     g.shots=g.shots.filter(s=>!s.dead&&s.x>0&&s.x<960&&s.y>300&&s.y<540);
     if(t>=3&&!g.target)g.target=[0,g.y];
     if(t>=4&&t<5.3&&near(beastX(),g.target[1],89,45)&&leapHeight()<59)hurt();
     if(g.phase!==p)return;
     if(t>=5.3&&g.dash&&near(119,g.target[1],120,70)&&ground)impact();
     else if(t>beastTime())g.cycle=0,g.target=null;
   }else if(p==='core'){
     if(t>=2.65&&!g.target)g.target=[g.x,g.y];
     if(t>=3.65&&t<4.03&&near(...g.target,55,47)&&ground)hurt();
     if(g.phase!==p)return;
     if(t>=4.03){
       const [x,y]=nodes[g.round];
       if(Math.abs(g.target[0]-x)<62&&Math.abs(g.target[1]-y)<47)impact();
       else{g.target=null;g.cycle=0;}
     }
   }else if(p==='escape'){
     g.scroll=cap(g.x-280,0,1170);
     const pod=pods[g.freed];
     if(pod&&g.dash&&near(...pod,71,55)&&ground){g.opened[g.freed++]=g.t;g.flash=.3;}
     for(const x of [654,1190,1740])if(near(x,430,34,150)&&ground)hurt();
     if(g.phase!==p)return;
     if(g.x>=1970&&rescued()===total){begin('returning');return;}
     if((g.time-=dt)<=0){g.hp=1;g.inv=0;hurt();}
   }
 }
 function beastX(){return g.cycle<4?790:g.cycle<5.3?mix(790,119,(g.cycle-4)/1.3):119;}
 update=function(dt){
   if(!active()){silence();prior.update(dt);const t=window.__uvzuGetToyState?.();
     if(code()==='TOY11'&&t?.finished&&!window.__uvzuIsMultiplayerHost?.()&&!window.__uvzuIsMultiplayerGuest?.())go('SKY12');return;}
   if(!g||g.level!==code())reset();
   if(!g.t)music();
   if(paused||g.phase==='lost')return;
   g.t+=dt;g.age+=dt;const press=jump()&&!g.held;g.held=jump();
   const p=g.phase;
   if(scenes[p]){
     if(g.age>scenes[p]||(press&&g.age>.35)){
       if(p==='rocket')go('MOON13');else begin(next[p]);
     }
   }else if(p==='home'){if(g.fanfare&&g.age>=4){g.fanfare=false;music();}if(g.age>=g.tour.length*2.8+14&&press)location.reload();}
   else if(sky())fly(dt);
   else moon(dt,press);
   if(!sky()){
     const hud=document.getElementById('lives'),time=document.getElementById('time');
     if(hud)hud.textContent=p==='home'?'VICTORY':'Lives: '+player.lives+' · Hearts: '+g.hp;
     if(time)time.textContent=g.phase==='escape'?Math.ceil(g.time)+'s':code();
   }
 };
 function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
 function oval(x,y,w,h,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,7);ctx.fill();}
 function label(s,x,y,n=18){ctx.textAlign='center';ctx.font='bold '+n+'px monospace';ctx.fillStyle='#fff1bd';ctx.fillText(s,x,y);}
 function scientist(x,y,posing=false){
   at(x,y,1,()=>{
     for(const d of [-1,1]){
       rect(d*10-5,-10,10,11,'#232642');
       poly('#d5f2f0',[d*11,-38],[d*24,-45],[d*18,-49],[d*25,-60],[d*12,-56]);
       if(posing)continue;
       rect(d*18-5,-32,10,22,'#acc6d7');rect(d*18-4,-14,9,8,'#744468');
     }
     rect(-15,-34,30,30,'#eef4da');rect(-13,-9,26,4,'#a9b5cb');
     poly('#cc405d',[-6,-34],[0,-16],[6,-34]);
     for(let i=0;i<3;i++)rect(4,-21+i*5,3,3,'#555477');
     rect(-13,-56,26,25,'#b77957');rect(-12,-53,21,18,'#e6a574');
     rect(-16,-59,32,6,'#e5f2ef');rect(-7,-38,13,3,'#4c2338');
     rect(-17,-51,34,11,'#29324d');
     for(const d of [-1,1]){rect(d*8-5,-49,10,7,'#39acba');rect(d*8-4,-49,5,5,'#b4ffed');}
     line('#322344',3,[-14,-55],[0,-50],[14,-55]);
   });
 }
 const cells=[[-39,-97],[0,-114],[39,-97],[-53,-66],[0,-76],[53,-66]], all=63;
 const count=m=>m.toString(2).replace(/0/g,'').length;
 function initSky(){Object.assign(g,{mask:all,saved:0,drops:[],wreck:[],mode:'basket',msg:'',msgT:0,spare:null,fall:0});}
 function message(s){g.msg=s;g.msgT=2.2;}
 function eject(e){g.foes=[];g.wreck.push({x:e.x,y:e.y,v:32});g.drops.push({x:e.x-32,y:e.y-15,friend:true,t:0},{x:e.x+42,y:e.y-20,friend:false,t:0});message('Mint: rescue!   Red: shoot or dodge!');}
 function loseBasket(){g.foes=[];g.shots=[];g.drops=[];g.mask=all;g.mode='basket';g.spare=null;g.x=150;g.y=315;g.next=1;g.inv=1.6;
 if(--player.lives<=0){phase('lost');silence();window.__uvzuShowGameOver?.(()=>fullRestart());}else message('Fresh basket! Rescued unicorns are safe.');}
 function rock(x,y,dir,enemy,vy=-185){g.shots.push({x,y,vx:dir*(enemy?285:475),vy,enemy});}
 function fly(dt){
 const d=currentDirection(),damage=6-count(g.mask);g.inv=Math.max(0,g.inv-dt);g.cd-=dt;g.msgT-=dt;
 for(const w of g.wreck){w.y+=(w.v+=165*dt)*dt;}g.wreck=g.wreck.filter(w=>w.y<570);
 if(g.mode==='thrown'){g.fall+=dt;g.y+=(g.fall*520-70)*dt;if(g.fall>.9)loseBasket();return;}
 if(d.dx)g.face=Math.sign(d.dx);
 g.x=cap(g.x+d.dx*(278-damage*9)*dt,60,900);
 if(g.mode==='chute'){g.y+=(24+d.dy*(d.dy<0?12:110))*dt;g.spare.y=Math.min(504,g.spare.y+12*dt);
 if(Math.abs(g.x-g.spare.x)<45&&Math.abs(g.y-g.spare.y)<54){g.mask=all;g.spare=null;g.mode='basket';g.inv=1;}}
 else g.y=Math.max(145+damage*5,g.y+((g.y>499&&d.dy>0?0:d.dy)*(230-damage*19)+damage*7)*dt);
 if(g.y>535){loseBasket();return;}
 if((input.b||keys.enter)&&g.cd<=0){rock(g.x+g.face*39,g.y-31,g.face,false);g.cd=.32;}
 if(!g.foes.length&&!g.drops.some(q=>q.friend)&&(g.next-=dt)<=0&&g.saved<8){
 const n=g.spawn++,x=g.x>610?133:831;g.foes.push({x,y:245+n*47%90,base:245+n*47%90,home:x,mask:all,t:0,cd:2.5});}
 for(const e of g.foes){e.t+=dt;let lost=6-count(e.mask);e.x+=(e.home+Math.sin(e.t*.52)*51-e.x)*dt*.65;
 e.y+=(lost?lost*(2.5+lost*.5):(e.base+Math.sin(e.t*.8)*22-e.y)*.8)*dt;e.face=g.x<e.x?-1:1;
 if(e.y>408){eject(e);continue;}if((e.cd-=dt)<=0){const time=cap(Math.abs(g.x-e.x)/285,.42,2.7);rock(e.x+e.face*40,e.y-31,e.face,true,cap((g.y-90-e.y+31)/time-125*time,-380,90));e.cd=3.2;}}
 for(const s of g.shots){s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=250*dt;
 for(const r of s.enemy?(g.mask&&g.inv<=0?[g]:[]):g.foes){const i=cells.findIndex(([x,y],i)=>(r.mask&(1<<i))&&Math.hypot((s.x-r.x-x)/20,(s.y-r.y-y)/24)<1);
 if(i>=0){r.mask&=~(1<<i);s.dead=true;if(r===g){g.inv=.45;if(!g.mask){g.wreck.push({x:g.x,y:g.y,v:35});g.mode='chute';g.spare={x:cap(g.x+(g.x>480?-150:150),75,885),y:Math.min(500,g.y+20)};message('Steer to the spare basket!');}}else if(!r.mask)eject(r);break;}}
 if(!s.enemy&&!s.dead){const q=g.drops.find(q=>!q.friend&&Math.abs(s.x-q.x)<27&&s.y>q.y-77&&s.y<q.y+6);if(q){q.dead=true;s.dead=true;}}}
 g.shots=g.shots.filter(s=>!s.dead&&s.x>-50&&s.x<1010&&s.y<550);
 for(const q of g.drops){if(q.dead)continue;q.t+=dt;let dx=g.x-q.x,dy=g.y-q.y;
 if(q.friend){q.x+=Math.sin(q.t*1.4)*12*dt;q.y+=24*dt;if(Math.abs(dx)<52&&Math.abs(dy)<44){g.saved++;q.dead=true;message('Unicorn safe!  '+g.saved+' / 8');}else if(q.y>535){q.dead=true;message('Missed! Another rescue pass.');}}
 else if(q.leap!=null){q.leap+=dt;let u=Math.min(1,q.leap/.42);q.x=q.sx+(q.tx-q.sx)*u;q.y=q.sy+(q.ty-q.sy)*u-34*Math.sin(u*Math.PI);
 if(u===1){if(Math.abs(g.x-q.x)<45&&Math.abs(g.y-q.y)<45&&!g.inv){g.stolen={x:g.x,y:g.y,mask:g.mask,face:g.face};g.mode='thrown';g.fall=0;message('Boarded!');}q.dead=true;}}
 else{q.x+=cap(dx,-54,54)*dt;q.y+=28*dt;if(Math.abs(dx)<90&&Math.abs(dy)<57&&q.t>.65){q.warn=(q.warn||0)+dt;if(q.warn>.62){Object.assign(q,{leap:0,sx:q.x,sy:q.y,tx:g.x,ty:g.y});}}else q.warn=0;if(q.y>548)q.dead=true;}}
 g.drops=g.drops.filter(q=>!q.dead);g.next=g.foes.length||g.drops.some(q=>q.friend)?1.2:g.next;
 if(g.saved===8&&g.mode!=='thrown')begin('rocket');
 const h=document.getElementById('lives'),t=document.getElementById('time');if(h)h.textContent='Lives: '+player.lives+' · Lift '+count(g.mask)+'/6';if(t)t.textContent='Rescued: '+g.saved+'/8';}
 function line(c,w,...pts){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...pts[0]);for(const p of pts.slice(1))ctx.lineTo(...p);ctx.stroke();}
 function poly(c,...pts){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(...pts[0]);for(const p of pts.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fill();}
 function mini(x,y,k,dir){ctx.save();ctx.translate(x,y);ctx.scale(k,k);drawUnicorn(0,0,dir,false,false,false);ctx.restore();}
 function man(x,y){rect(x-7,y-23,14,17,'#a65d4e');rect(x-7,y-7,5,8,'#39405a');rect(x+2,y-7,5,8,'#39405a');oval(x,y-28,7,8,'#d29d76');rect(x-8,y-35,16,6,'#494860');rect(x-6,y-31,12,3,'#6bb3b6');}
 function rig(r,hero,empty=false,boarded=false){const {x,y,mask}=r,f=r.face||1;
 cells.forEach(([a,b],i)=>{if(mask&(1<<i))line('#695561',1.5,[x+a,y+b+15],[x+a*.58,y-12]);});
 if(!empty){if(hero&&!boarded)mini(x-4,y-14,.55,f);else{if(!boarded)mini(x-17,y-14,.38,-1);man(x+13,y-14);}}
 poly('#533d4a',[x-42,y-16],[x+42,y-16],[x+34,y+9],[x-34,y+9]);rect(x-35,y-12,70,17,'#b77e52');for(let j=0;j<4;j++)for(let i=0;i<8;i++)rect(x-33+i*8+(j%2)*3,y-11+j*4,6,2,'#eac282');
 rect(x-42,y-18,84,5,'#7f5351');line('#79514b',7,[x+13*f,y-14],[x+32*f,y-33]);line('#e9b575',3,[x+13*f,y-16],[x+32*f,y-35]);oval(x+34*f,y-35,6,4,'#494653');
 cells.forEach(([a,b],i)=>{if(!(mask&(1<<i)))return;let X=x+a,Y=y+b;let blue=hero&&(i===1||i===4);
 oval(X,Y,16,20,blue?'#416b7e':hero?'#995e4f':'#784960');oval(X-2,Y-2,13,17,blue?'#87c9bd':hero?'#f2aa63':'#d68382');oval(X-3,Y-3,6,16,blue?'#b0dfcc':hero?'#ffd486':'#efaaa0');rect(X-3,Y+18,6,4,'#7d5660');});}
 function chute(x,y,good){const ink=good?'#388d89':'#a65353';for(const a of [-25,-9,9,25])line('#695965',1.4,[x+a,y-48],[x,y-17]);
 poly(ink,[x-30,y-46],[x-24,y-63],[x-12,y-72],[x+4,y-75],[x+23,y-65],[x+31,y-46],[x+20,y-51],[x+11,y-46],[x,y-51],[x-10,y-46],[x-21,y-50]);poly(good?'#a9e8c1':'#f6a874',[x-18,y-51],[x-11,y-66],[x+1,y-73],[x-4,y-57],[x-9,y-49]);}
 function flightArt(){for(const w of g.wreck)rig({...w,mask:0},false,true);for(const r of g.foes)rig(r,false);
 if(g.spare)rig({...g.spare,mask:all},true,true);if(g.mode==='basket')rig(g,true);else if(g.mode==='chute'){chute(g.x,g.y,true);mini(g.x,g.y,.45,g.face);}else{rig(g.stolen,false,false,true);mini(g.x+g.fall*49,g.y,.55,g.face);}
 for(const q of g.drops){if(q.leap==null)chute(q.x,q.y,q.friend);if(q.friend)mini(q.x,q.y,.39,-1);else man(q.x,q.y);if(q.warn)label('!',q.x,q.y-77,20);}
 for(const s of g.shots){line('#bbac9588',3,[s.x-s.vx*.027,s.y-s.vy*.027],[s.x,s.y]);oval(s.x,s.y,7,6,'#514858');oval(s.x-1,s.y-2,4,3,'#aaa1a0');}
 if(g.phase==='intro'||g.msgT>0){rect(164,78,632,32,'#283448dd');label(g.phase==='intro'?'B: catapult · Catch mint parachutes · Dodge red catchers':g.msg,480,99,15);}}
 let valleyArt,moonArt;
 function vista(sk){let pic=sk?valleyArt:moonArt;if(!pic){pic=document.createElement('canvas');pic.width=480;pic.height=270;const c=pic.getContext('2d');
 let seed=sk?345:457;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const box=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x|0,y|0,w,h);},P=(col,...ps)=>{c.fillStyle=col;c.beginPath();c.moveTo(...ps[0]);ps.slice(1).forEach(p=>c.lineTo(...p));c.closePath();c.fill();},O=(col,x,y,w,h)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill();};
 let grad=c.createLinearGradient(0,0,0,230);grad.addColorStop(0,sk?'#548bbb':'#10132d');grad.addColorStop(.68,sk?'#ffddbc':'#47415e');grad.addColorStop(1,sk?'#9bb8ae':'#9a90a1');c.fillStyle=grad;c.fillRect(0,0,480,270);
 if(sk){O('#fff0bd',77,70,22,22);for(let i=0;i<15;i++){let x=rnd()*500-15,y=34+rnd()*94,k=.5+rnd();O('#edcfb4',x,y,19*k,4*k);O('#fff0ce',x-3*k,y-4*k,10*k,7*k);O('#fff0ce',x+8*k,y-1,13*k,4*k);}}
 else{for(let i=0;i<250;i++)box(i%4?'#87839d':'#f3ded5',rnd()*480,rnd()*156,1,1);for(let y=-30;y<=30;y++)for(let x=-30;x<=30;x++){let z=1-(x*x+y*y)/900;if(z<0)continue;let lat=Math.asin(y/30),lon=Math.atan2(x/30,Math.sqrt(z)),light=x<12&&y<20,land=Math.sin(lon*6)+Math.sin(lat*8+lon*2)>.52,cloud=Math.sin(lat*17+Math.sin(lon*5))>.89;box(cloud?(light?'#c6dacf':'#848ea5'):land?(light?'#83b7a3':'#587582'):(light?'#6193b8':'#424c78'),92+x,76+y,1,1);}}
 for(let j=0;j<3;j++){let y=148+j*16;for(let x=-40;x<480;){let w=34+rnd()*39,px=x+w*.45,h=15+rnd()*28;P((sk?['#bcb0ba','#a19dad','#899c9b']:['#686078','#7b7187','#928398'])[j],[x,y],[px,y-h],[x+w,y],[x+w,270],[x,270]);P(sk?'#9292a4':'#655d76',[px,y-h],[x+w,y],[px+w*.15,y-4]);P(sk?'#ead4c8':'#ac9faf',[px,y-h],[px+6,y-h+8],[px+1,y-h+5],[px-4,y-h+7]);x+=w-1;}}
 if(sk){P('#89b8bd',[180,171],[215,171],[273,183],[195,203],[282,219],[455,270],[52,270],[193,224],[147,202],[247,183]);
 for(const [x,y,w] of [[-12,190,100],[325,187,79],[399,217,110],[8,239,151]]){P('#8f697e',[x,y],[x+w,y],[x+w-7,y+13],[x+w*.76,y+16],[x+w*.45,y+49],[x+8,y+23]);P('#50897d',[x-2,y],[x+8,y-7],[x+w*.84,y-6],[x+w+2,y],[x+w*.75,y+5],[x+9,y+5]);for(let i=0;i<w*.26;i++){let X=x+4+rnd()*(w-9),Y=y-3;P('#44756d',[X,Y-4-rnd()*8],[X-3,Y],[X+3,Y]);}for(let i=0;i<3;i++){let X=x+14+i*15;box('#e1c19e',X,y-9,8,7);P('#a96764',[X-2,y-9],[X+4,y-15],[X+10,y-9]);box('#736475',X+3,y-5,2,3);}}
 for(let i=0;i<6;i++)box(i%2?'#bee2d5':'#89c2c8',65+i,193,1,26+i%3*4);}
 else{box('#a496a7',0,170,480,101);for(let i=0;i<95;i++){let x=rnd()*480,y=172+rnd()*98,w=1+rnd()*(y-145)/12;O('#c0aeb5',x,y,w,w*.34);O('#83798d',x,y-1,w,w*.3);}
 for(let j=0;j<3;j++){let x=226+j*64;box('#555568',x,144,70,10);box('#b9b2bb',x+11,127,52,32);box('#8f889c',x+54,127,9,32);for(let i=0;i<4;i++){box('#4f586d',x+15+i*10,133,8,9);box('#91c2c7',x+16+i*10,134,6,4);}box('#d1b4a4',x+11,127,52,3);}
 for(let i=0;i<9;i++){let a=Math.PI+i*Math.PI/9,b=a+Math.PI/9;P(['#748da6','#91aabe','#abc6ca'][i%3],[393,128],[390+Math.cos(a)*31,128+Math.sin(a)*25],[390+Math.cos(b)*31,128+Math.sin(b)*25]);}
 for(let i=0;i<4;i++){let x=117+i*26,y=155-i*2;box('#777181',x+9,y,2,13);P('#57708a',[x,y],[x+20,y-4],[x+24,y+2],[x+3,y+7]);for(let j=1;j<5;j++)box('#93a6b6',x+j*4,y-j*.7,1,6);}
 box('#937e92',345,101,2,40);P('#bbaeb8',[333,100],[359,108],[352,113],[344,111]);}
 if(sk)valleyArt=pic;else moonArt=pic;}ctx.imageSmoothingEnabled=false;ctx.drawImage(pic,0,0,960,540);}
 function at(x,y,k,paint){ctx.save();ctx.translate(x,y);ctx.scale(k,k);paint();ctx.restore();}
 function steel(x,y,w,h,c='#516284'){
   rect(x,y,w,h,'#141932');rect(x+3,y+3,w-6,h-6,c);
   rect(x+3,y+3,w-6,4,'#c6d8e2');rect(x+4,y+h-8,w-8,5,'#303955');
   for(const i of [x+7,x+w-10])rect(i,y+9,3,3,'#192338');
 }
 function glow(x,y,r,c){
   const a=ctx.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(1,c.slice(0,7)+'00');rect(x-r,y-r,r*2,r*2,a);
 }
 function banner(s,sub=''){
   const hud=document.getElementById('hud')?.getBoundingClientRect?.();
   const view=ctx.canvas?.getBoundingClientRect?.();
   const y=Math.max(88,view?.height&&hud?Math.ceil(540*(hud.bottom-view.top)/view.height)+12:88);
   const w=Math.min(888,Math.max(490,s.length*14+48,sub.length*12+44));
   ctx.save();ctx.translate(0,y);
   rect(480-w/2,0,w,sub?65:41,'#0a132ef5');rect(480-w/2,0,5,sub?65:41,'#59efda');
   ctx.textAlign='center';ctx.fillStyle='#fff6d6';ctx.font='bold 23px monospace';
   ctx.fillText(s,480,28,w-30);
   if(sub){ctx.fillStyle='#a6fff3';ctx.font='bold 19px monospace';ctx.fillText(sub,480,54,w-30);}
   ctx.restore();
 }
 function injection(t){
   // Left hand raises the syringe. Right sleeve rolls up to expose the arm.
   const lift=clamp((t-4.35)/1.2),reach=clamp((t-5.95)/.72),push=clamp((t-6.77)/.85);
   at(603,427,3.55,()=>{
     scientist(0,0,true);
     const arm=(x,y,a,b,w,col)=>{line('#23243d',w+1.5,[x,y],[a,b]);line(col,w,[x,y],[a,b]);};
     ctx.lineCap='round';
     arm(12,-29,21,-24,9,'#edf4ed');
     arm(21,-24,25,-13,7,'#da956b');
     arm(25,-13,13,-9,6,'#da956b');
     rect(8,-12,9,7,'#68436a');
     const x=-13+lift*20+reach*16,y=-9-lift*10;
     const grip=x-21;
     arm(-12,-28,-26,-11,9,'#bccfe0');
     arm(-26,-11,grip,-14-(1-lift)*-8,8,'#e2f0ed');
     at(x,y,1,()=>{
       rect(-10,-.5,11,1,'#f9fbff');rect(-13,-2,4,4,'#9caad4');
       rect(-33,-5,21,10,'#273757');rect(-32,-4,19,8,'#c9eff9');
       rect(-31+push*17,-3,17*(1-push),6,'#4cb632');
       rect(-31+push*17,-3,17*(1-push),2,'#c6ff79');
       for(let i=0;i<4;i++)rect(-16-i*4,-4,1,2,'#345582');
       rect(-41+push*17,-1,11,2,'#8a9cbc');rect(-42+push*17,-4,2,8,'#dceffc');
       rect(-26,1,10,7,'#563860');rect(-25,0,3,5,'#ad7ab3');rect(-21,0,3,5,'#ad7ab3');
       rect(-31,3,8,4,'#79538d');
       line('#80538c',4,[-26,5],[-38+push*15,4],[-43+push*17,1]);
     });
     if(push>0)glow(21-20*push,-19-11*push,8+push*27,'#88ff54');
   });
 }
 function suitDamage(){
   const u=1-g.stagger/.86;
   for(const d of [-1,1]){
     if(g.round<3&&d!==(g.round===1?-1:1))continue;
     at(788+d*((g.round===3?24:101)+52*u),301+173*u*u,1,()=>{
       ctx.rotate(d*u*2);steel(-23,-18,46,36,g.round===3?'#526589':'#b04948');
     });
   }
   spark(788,357,110);glow(788,357,84,'#ffb337');
   rect(606,203,344,52,'#281328ed');
   label(g.round===3?'SUIT DESTROYED!':'DIRECT HIT!  −1',778,237,27);
 }
 function spark(x,y,r,c='#ffe37b'){
   for(let i=0;i<24;i++){const a=i*2.4,d=r*((i*.73+g.t*.75)%1);
   rect(x+Math.cos(a)*d,y+Math.sin(a)*d,4+i%4,4+i%4,i%3?c:'#fff');}
 }
 function shuttle(x,y,k,on){
   at(x,y,k,()=>{
     if(on){glow(0,12,70,'#ff952b');poly('#f67939',[-20,0],[0,80+12*Math.sin(g.t*37)],[20,0]);poly('#ffef90',[-11,0],[0,46],[11,0]);}
     for(const d of [-1,1])poly('#d7435d',[d*16,-68],[d*46,-21],[d*46,3],[d*14,-6]);
     steel(-21,-27,42,32);oval(0,-82,29,80,'#8ca5c4');oval(-6,-87,22,74,'#eef6ef');
     poly('#ed5164',[-24,-124],[0,-177],[24,-124]);rect(-27,-67,54,11,'#d7435d');
     oval(0,-98,16,16,'#26325a');oval(0,-98,11,11,'#68cdea');oval(-4,-102,4,4,'white');
     steel(-15,-53,30,30);
   });
 }
 function station(){
   const cut=g.phase==='rocket',t=cut?g.age:0,u=clamp(t/2);
   const size=.24+.037*g.saved;
   at(mix(750,480,u),mix(156+g.saved*8,410,u),mix(size,1,u),()=>{
     for(const x of [-270,-130,100,250]){
       steel(x-33,15,66,42);glow(x,61,54,'#5cefff');
       poly('#6aeeff',[x-24,54],[x+24,54],[x,93+9*Math.sin(g.t*6+x)]);
     }
     poly('#243453',[-350,0],[350,0],[264,50],[-272,50]);
     for(const x of [-254,-100,272]){
       steel(x-44,-121,88,120);rect(x-3,-195,6,76,'#344263');oval(x,-195,7,7,'#ff5d67');
       for(let i=0;i<7;i++)rect(x-33,-106+i*13,66,6,i%3?'#8adbe4':'#314066');
     }
     steel(-240,-87,386,88);for(let i=0;i<15;i++)rect(-228+i*24,-66,17,28,'#74ded8');
     steel(-360,-9,720,33);for(let i=0;i<32;i++)rect(-347+i*22,3,10,10,i%2?'#ffcd56':'#202539');
     steel(-160,-229,265,148);rect(-152,-220,249,125,'#143251');
     if(t<2) {label('LUNAR TRANSIT',-27,-153,25);label('LAB   •   13',-27,-123);}
     else{
       at(-24,-106,1.68,()=>scientist(0,0));
       for(let i=0;i<30;i++)rect(-152,-220+i*4,249,2,'#4ef9e718');
       for(const x of [-175,119])glow(x,-223,38,'#ff3333');
     }
     shuttle(207,-10-75*Math.max(0,t-8)**2,1,t>7.85);
   });
   if(!cut)return;
   const x=mix(g.from[0],198,u),y=mix(g.from[1],387,u);
   if(t<2.1)rig({...g,x,y},true);
   else if(t<7.8){
     if(t<5.35)scientist(638,397);else if(t<6.1)scientist(mix(638,687,(t-5.35)/.75),397);
     mini(mix(198,682,(t-5.55)/2.25),395-Math.sin(Math.PI*clamp((t-7.25)/.55))*48,.9,1);
   }
   banner(t<2?'THE CAPTURED UNICORNS WERE HEADED HERE!':t<5.4?'“YOU HAVE NO IDEA WHAT YOU’VE INTERRUPTED!”':t<8?'QUICK! SNEAK ABOARD!':'NEXT STOP: THE MOON','A: SKIP');
 }
 const tubes=[90,190,735,838],total=tubes.length+pods.length;
 const rescued=()=>g.released+g.freed;
 function burst(x,y,k,green,t){
   const color=green?'#88f49c':'#59e7f3';
   at(x,y,k,()=>{
     const drain=clamp(t/.82),spread=clamp(t/.55);
     steel(-51,-21,102,25);steel(-51,-159,102,21);
     for(const d of [-1,1]){
       rect(d*42-2,-139,4,118,'#8fc2d8');
       poly('#c2f5ffac',[d*40,-138],[d*25,-138],[d*36,-111]);
       poly('#c2f5ffac',[d*40,-21],[d*31,-47],[d*24,-21]);
     }
     if(t>2.6)return;
     const h=104*(1-drain);
     if(h>0){
       rect(-38,-21-h,76,h,color+'a8');
       oval(0,-21-h,38,4,'#e3fffe');
       for(const d of [-1,1]){
         poly(color+'cc',[d*39,-25-h*.45],[d*48,-19],[d*(45+spread*52),21],[d*22,21]);
         line('#edffff',3,[d*36,-24],[d*58,2],[d*77,21]);
       }
     }
     const pool=spread*(1-clamp((t-1)/1.6));
     oval(0,23,107*pool,13*pool,color+'aa');
     for(const d of [-1,1])oval(d*65*pool,21,19*pool,3*pool,'#f5ffff');
     for(let i=0;i<36;i++){
       const u=t-(i%5)*.046;if(u<0)continue;
       const d=i%2?1:-1,X=d*(9+u*(55+i*31%145)),Y=-62-i*29%52-u*(48+i*17%141)+410*u*u;
       if(Y>24)continue;
       if(i%3)oval(X,Y,3,5,i%4?color:'#edffff');
       else at(X,Y,1,()=>{ctx.rotate(i+u*10);poly('#dcffffdd',[-5,-9],[6,1],[-3,12]);});
     }
   });
 }
 function labRescue(){
   tubes.forEach((x,i)=>{
     const t=g.phase==='evacuate'?g.age-1.15-i*.27:10;
     if(t<0){
       tank(x,332,.91,x>700);
       if(t>-.28)line('#fff',3,[x-28,214],[x+4,254],[x-11,260],[x+20,309]);
       return;
     }
     burst(x,332,.91,x>700,t);
     if(g.phase!=='evacuate')return;
     const leap=clamp((t-.23)/.76),run=clamp((t-.99)/1.64),dir=i<2?1:-1;
     const edge=x+dir*78,px=mix(mix(x,edge,leap),327+i*97,run);
     const py=mix(281,399+i%2*49,leap)-68*Math.sin(Math.PI*leap);
     mini(px,py-5*Math.abs(Math.sin(run*17)),.71,run>.97?1:dir);
   });
 }
 function tank(x,y,k,infected){
   at(x,y,k,()=>{
     const color=infected?'#8bea78':'#54deda';
     steel(-48,-151,96,148);rect(-40,-137,80,123,'#103048');rect(-39,-125,78,104,color+'44');
     mini(0,-56+Math.sin(g.t*2+x)*4,.76,1);
     for(let i=0;i<10;i++)oval(-32+i*23%65,-25-(i*41+g.t*20)%96,2+i%3,3,color);
     rect(-36,-132,8,109,'#ffffff45');rect(22,-131,3,109,'#ffffff55');
     steel(-51,-159,102,21);steel(-51,-21,102,25);rect(-31,-13,62,5,color);
   });
 }
 function lab(){
   vista(false);
   const broken=['collapse','core','evacuate','escape'].includes(g.phase);
   const tint=broken?'#ff5656':'#6fffe5';
   for(const x of [0,195,560,915]){
     steel(x,0,45,346);for(let i=0;i<6;i++)rect(x+12,31+i*50,20,29,'#273351');
     line('#465570',13,[x+22,142],[x+98,35]);line('#94aac7',4,[x+22,137],[x+98,30]);
   }
   steel(-3,-7,966,51);steel(-3,303,966,53);
   for(let i=0;i<10;i++){rect(i*100,29,68,6,tint);rect(i*100,316,67,6,tint);}
   for(let i=0;i<4;i++){
     const y=351+i*48;rect(0,y,960,48,i%2?'#425171':'#384566');rect(0,y,960,2,'#7288a5');
     for(let j=-1;j<9;j++){const x=j*135-(g.scroll||0)%135;line('#252944',3,[x,y],[x-17,y+48]);rect(x+15,y+6,6,3,'#859cbd');}
   }
   steel(-5,513,970,35);for(let i=0;i<40;i++)rect(i*24,525,14,6,tint);
   if(g.phase==='escape')at(-g.scroll,0,1,labRescue);
   else if(g.phase==='evacuate')labRescue();
   else for(const x of tubes)tank(x,332,.91,x>700);
   if(broken){
     rect(0,0,960,540,'rgba(255,43,29,'+(.08+.06*Math.sin(g.t*6))+')');
     for(let i=0;i<38;i++)rect(i*197%960,(g.t*131+67*i)%540,3,8,'#ffb660');
   }
 }
 function ring(x,y,w,h,c){
   ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,7);ctx.lineWidth=4;ctx.strokeStyle=c;ctx.stroke();
 }
 function aim(x,y){
   oval(x,y,66,43,'#ff415b56');ring(x,y,64,43,'#ff7862');ring(x,y,32+12*Math.sin(g.t*12),22,'#ffec96');
   line('#fff7aa',2,[x-78,y],[x+78,y]);line('#fff7aa',2,[x,y-51],[x,y+51]);
 }
 function beam(x,y,a,b){
   line('#ff195466',30,[x,y],[a,b]);line('#ff2454',15,[x,y],[a,b]);line('#fff5b5',6,[x,y],[a,b]);spark(a,b,45);
 }
 function suit(){
   const t=g.cycle,open=t>=3.95;
   oval(787,430,122,26,'#151c3488');
   for(const d of [-1,1]){
     const x=788+d*57;
     steel(x-24,331,48,90);steel(x-40,395,80,39);
     const strike=g.target?clamp(Math.min((t-3.18)/.37,(4.24-t)/.32)):0;
     const fx=mix(788+d*112,(g.target?.[0]||0)+d*31,strike),fy=mix(338,(g.target?.[1]||0)-27,strike);
     if(g.round===0||g.round===1&&d===1){
       for(const [c,w] of [['#181f39',36],['#8193a7',24],['#394762',13]])line(c,w,[x,251],[788+d*130,216],[fx,fy]);
       steel(fx-37,fy-32,74,64,'#b04948');for(let i=0;i<4;i++)steel(fx-38+19*i,fy+8,20,31);
     }
   }
   steel(703,225,170,139);oval(788,218,74,79,'#1a233f');oval(788,211,65,67,'#518ca5');
   at(788,261,1.57,()=>scientist(0,0));oval(754,175,15,8,'#c6fbff99');
   steel(701,279,174,56);for(let i=0;i<3;i++)rect(718+i*51,298,36,13,i<3-g.round?'#ffca53':'#1d2537');
   steel(736,337,104,52);
   glow(788,357,58,open?'#42ffad':'#ff394f');oval(788,357,19,19,open?'#acffb1':'#fc6773');
   if(t<.95&&!g.stagger)line('#ff758d',3,[850,353],[850,505]);
   if(t>=.95&&t<2.6)beam(sweep(),353,sweep(),503);
   if(g.target&&t<3.94){
     aim(...g.target);
     if(g.round===2)beam(788,357,g.target[0],g.target[1]-Math.max(0,3.55-t)*340);
   }
   if(open)ring(788,357,25+Math.sin(g.t*10)*3,25+Math.sin(g.t*10)*3,'#efffbd');
 }
 function monster(x,y,k,face){
   at(x,y,k,()=>{
     ctx.scale(face,1);
     for(let i=0;i<6;i++)poly('#913e79',[-34+i*10,-22],[-41+i*10,-44-i*2],[-20+i*10,-25]);
     drawUnicorn(0,0,1,true,false,false);
     rect(15,-48,25,7,'#2b203e');rect(26,-47,10,5,'#ff5237');rect(27,-46,6,3,'#fff184');
     for(let j=0;j<3;j++)poly('#fff2c5',[31+j*5,-31],[35+j*5,-31],[33+j*5,-24]);
     rect(-13,-30,9,27,'#434269');rect(-12,-23,7,9,'#ffcb44');
   });
 }
 function beast(){
   const t=g.cycle,y=mix(421,g.target?.[1]||421,t-3);
   if(t>=3&&t<4){rect(0,y-43,800,86,'#ff405044');for(let x=45;x<740;x+=80)line('#ffb271',6,[x,y-19],[x-24,y],[x,y+19]);}
   monster(beastX(),y+(t>=5.3?9:4*Math.sin(t*12)),2.34,t>=5.3?1:-1);
   if(t>=5.3)label('★  B!  ★',126,237,25);
   for(const s of g.shots){
     const c=s.ice?'#54dfff':'#ff6232';
     glow(s.x,s.y-22,45,c);
     for(let i=5;i>=0;i--)oval(s.x-s.vx*.022*i,s.y-22-s.vy*.022*i,16-2*i,16-2*i,c);
     oval(s.x,s.y-22,9,9,'#fff9ca');
   }
 }
 function core(){
   const t=g.cycle;
   for(let i=0;i<3;i++){
     const [x,y]=nodes[i],live=i>=g.round,current=i===g.round;
     line('#1f2542',13,[480,201],[x,329],[x,y]);line(live?'#67e3ce':'#151830',5,[480,201],[x,329],[x,y]);
     oval(x,y,63,39,'#161b35');ring(x,y,59,36,current?'#ffe959':'#7180a0');
     if(current){glow(x,y,62,'#ffcc3a');label('HERE',x,y+6);}
     if(!live)spark(x,y,28);
   }
   monster(480,290,1.8,-1);
   for(let i=0;i<3;i++)ring(480,207,113+i*9,108+i*9,i<3-g.round?'#64dbd8':'#222944');
   for(let i=0;i<10;i++){
     const a=g.t+i*.628;oval(480+121*Math.cos(a),207+116*Math.sin(a),11,11,'#ffda70');
   }
   const [x,y]=g.target||[g.x,g.y];
   if(t<3.65){line('#ff547e',3,[480,277],[x,y]);aim(x,y);}else beam(480,277,x,y);
 }
 function escapeArt(){
   ctx.save();ctx.translate(-g.scroll,0);
   for(const x of [654,1190,1740]){beam(x,353,x,503);label('A',x,341,23);}
   pods.forEach(([x,y],i)=>{
     if(i>=g.freed){tank(x,y,.74,false);label('B',x,y-130,24);}
     else burst(x,y,.74,false,g.t-g.opened[i]);
   });
   for(let i=0;i<rescued();i++){
     const x=Math.max(185,g.x-60)-i%4*50;
     const leap=[654,1190,1740].some(a=>Math.abs(x-a)<45);
     const y=(g.x<260?365:cap(g.y-28,375,449))+Math.floor(i/4)*45-Math.abs(Math.sin(g.t*9+i))*7-(leap?50:0);
     if(i<tubes.length)mini(x,y,.53,1);
     else{
       const n=i-tubes.length,u=clamp((g.t-g.opened[n])/.7);
       mini(mix(pods[n][0],x,u),mix(pods[n][1]-40,y,u)-45*Math.sin(Math.PI*u),.56,1);
     }
   }
   shuttle(2020,453,1.34,false);ctx.restore();
 }
 function battle(){
   const t=g.cycle,p=g.phase;
   let title='',tip='';
   if(p==='fight'){
     for(const e of g.foes)drawUnicorn(e.x,e.y,g.x<e.x?-1:1,true,false,false);
     title='LUNAR LAB   •   GUARDS '+g.kills+'/6';tip='B: HEADBUTT    A: LOW GRAVITY JUMP';
   }
   if(p==='suit'){
     ctx.save();
     if(g.stagger>0)ctx.translate(10*Math.sin(g.t*85)*g.stagger,0);
     suit();ctx.restore();
     title='ROBOT ARMOR   '+(3-g.round)+' / 3';
     tip=g.stagger>0?(g.round===3?'ARMOR DESTROYED!':'HIT!   ONE ARM DESTROYED'):t<2.55?'A: JUMP THE SWEEP':t<3.95?'MOVE OUT OF THE TARGET!':'B: RAM THE GREEN CORE!';
   }
   if(p==='beast'){
     beast();title='II   •   THE EXPERIMENT   '+(3-g.round)+'/3';
     tip=t<3?'DODGE FIRE AND ICE':t<5.3?'GET OUT OF HIS LANE!':'HE’S STUNNED!  B: HEADBUTT';
   }
   if(p==='core'){
     core();title='III   •   IMMORTALITY   '+(3-g.round)+'/3';
     tip=g.target?'LOCKED!  GET CLEAR!':'STAND ON GOLD TO AIM HIS LASER • THEN MOVE';
   }
   if(p==='escape'){
     escapeArt();title='SELF-DESTRUCT   '+Math.ceil(g.time)+'s   •   RESCUED '+rescued()+'/'+total;
     tip=g.freed<pods.length?'B: BREAK THE CAPSULES   A: JUMP THE LASERS   →':'RUN TO THE SHUTTLE!  →';
   }
   if(!g.inv||Math.floor(g.t*12)%2){
     const x=g.x-(g.scroll||0);
     oval(x,g.y+8,35,8,'#181a3a66');
     at(x,pilotY(),1,()=>{drawUnicorn(0,0,g.face,false,false,false,Math.min(1,g.dash/.055));});
   }
   if(g.flash>0&&!g.stagger){rect(0,0,960,540,'rgba(255,235,160,'+g.flash*.63+')');spark(g.x-(g.scroll||0),g.y-30,96);}
   if(p==='suit'&&g.stagger>0)suitDamage();
   banner(title,tip);
 }
 function cinema(){
   const p=g.phase,t=g.age;
   let s='';
   if(p==='intro'){
     shuttle(142,414-390*(1-clamp(t/2)),1,t<2);
     if(t>2)mini(mix(142,295,(t-2)/2),432,1,1);
     s='MOON 13   •   THE IMMORTALITY EXPERIMENT';
   }else if(p==='reveal'||p==='mutate'){
     mini(128,439,1,1);
     if(p==='reveal'){
       suit();s=t<3.5?'“I CREATED THE VIRUS. I WANTED TO LIVE FOREVER!”':'“AND YOUR HORN IS THE LAST PIECE I NEED!”';
     }else{
       for(let i=0;i<8;i++)steel(510+i*50,405+20*Math.sin(i),45,32);
       if(t<7.9){
         injection(t);
         s=t<2.2?'“YOU’RE TOO LATE!”':t<5.1?'“I EXTRACTED THE SERUM FROM YOUR FELLOW UNICORNS.”':'“MY IMMORTALITY SERUM IS COMPLETE!”';
       }else{
         monster(603,428,mix(.8,2.34,(t-7.9)/1.75),-1);
         s='SERUM OVERLOAD';spark(603,319,156,'#baff7c');
       }
     }
   }else if(p==='collapse'){
     monster(480,295,1.8,-1);ring(480,207,123,115,'#69ffdc');spark(480,207,170);
     s='THE MACHINE IS HEALING HIM! TURN HIS LASER AGAINST IT!';
   }else if(p==='evacuate'){
     if(t<2.4)monster(480,300,1.8*(1-t/2.4),-1);
     for(let i=0;i<8;i++){const x=480+140*Math.sin(i*7),y=236+110*Math.cos(i*3);glow(x,y,80,'#ff8329');spark(x,y,110);}
     s=t<1.2?'CORE DESTROYED!':t<3?'THE TUBES ARE BURSTING!':'FOUR ARE FREE! THREE MORE IN THE HALL!';
   }
   banner(s,'A: SKIP');
 }
 function fireworks(t){
   const colors=['#ffe176','#fe78ad','#87fff6','#fff8d6','#cfa6ff'];
   for(let j=0;j<4;j++){
     const time=t*.72+j*.36,u=time%1,n=Math.floor(time);
     const x=110+j*238+42*Math.sin(n*4+j),y=130+65*Math.sin(j*3+n);
     if(u<.23){line('#fff2ad',3,[x,y+280-1120*u],[x,y+260-1120*u]);continue;}
     const v=(u-.23)/.77;
     ctx.save();ctx.globalAlpha=1-v*v;
     for(let i=0;i<24;i++){
       const a=i*Math.PI/12,r=(i%2?92:67)*Math.sqrt(v);
       const px=x+r*Math.cos(a),py=y+r*Math.sin(a)+54*v*v;
       line(colors[(n+j)%5],3,[px,py],[px-9*Math.cos(a),py-9*Math.sin(a)-6*v]);
       rect(px,py,3,3,'white');
     }
     ctx.restore();
   }
 }
 function confetti(t){
   for(let i=0;i<86;i++){
     const x=(i*149+38*Math.sin(i+t*3)+960)%960,y=(i*193+t*(57+i%53))%555;
     rect(x,y,3+4*Math.abs(Math.sin(i+5*t)),5,['#ffcb4d','#fc6997','#76fff2','#fff','#ac83fc'][i%5]);
   }
 }
 const looks=[
   ['#f8c89e','#a75c35','#c25369','#ffbd45'],
   ['#784333','#211a28','#518bd0','#ffc456'],
   ['#d89969','#422436','#288c86','#fff0a1'],
   ['#ffe0c2','#e3a745','#7952a3','#ff8e77'],
   ['#a46347','#251925','#d48632','#75f5dc'],
   ['#f3b989','#2d2431','#d75987','#a9e9ff'],
   ['#57352d','#151723','#42a59d','#ffad51']
 ];
 function neighbor(i,x,y,t,place,dir){
   const [skin,hair,coat,trim]=looks[i],skate=place==='ice',kid=place==='halloween'||i===2||i===5;
   const step=Math.sin(t*7+i),stride=skate?step*10:0;
   const h=kid ? .87 : 1.16;
   oval(x,y,17*h,4,'#25325044');
   at(x,y-(skate?0:Math.abs(step)*8),h,()=>{
     ctx.scale(dir,1);
     for(const d of [-1,1]){
       const dx=d*(5+stride),dy=skate&&d*step<0?step*step*6:0;
       line('#252b4d',7,[4*d,-23],[6*d+3,-13],[dx,-4-dy]);
       rect(dx-4,-6-dy,11,5,'#202438');
       if(skate){rect(dx-5,-2-dy,14,2,'#efffff');rect(dx+9,-4-dy,2,3,'#b5f2ff');}
     }
     ctx.translate(skate?4:0,0);
     if(i===2||i===5)rect(-12,-51,22,23,hair);
     for(const d of [-1,1]){
       const hand=skate?-37-d*step*8:-53+step*d*6;
       line(coat,6,[d*6,-36],[d*15,-39],[d*20,hand]);oval(d*20,hand,3.6,4,skate?trim:skin);
     }
     rect(-9,-40,18,20,coat);rect(-9,-26,18,3,trim);rect(-2,-38,3,12,'#ffffff66');
     rect(-9,-57,18,17,skin);rect(-7,-42,14,4,skin);
     rect(-10,-59,20,6,hair);rect(-10,-56,4,10,hair);
     if(i===1||i===4)for(let j=0;j<5;j++)oval(j*4-8,-57,4,5,hair);
     if(i===0||i===6)rect(-6,-61,12,4,hair);
     for(const a of [-4,4])rect(a,-50,2,3,'#221e30');
     rect(-2,-44,6,2,'#fff');rect(0,-42,3,1,'#482643');
     if(skate){
       rect(-10,-62,20,7,coat);rect(-11,-57,22,4,trim);oval(0,-65,4,4,trim);
       rect(-10,-40,20,5,trim);line(trim,5,[-8,-38],[-24,-34+step*3],[-32,-38]);
     }
     if(place==='halloween'){
       poly(coat,[-14,-58],[-3,-76],[12,-58]);rect(-15,-59,30,3,hair);
       oval(16,-23,8,7,'#ff9732');rect(14,-31,4,4,'#437238');
     }
   });
 }
 function skating(t){
   for(let i=0;i<7;i++){
     const dir=i%2?-1:1,x=81+i*131+dir*(t-1.4)*103,y=363+i%2*72+16*Math.sin(i+t*3);
     for(const d of [-4,4])line('#efffffaa',2,[x-84*dir,y+d+14],[x-41*dir,y+d-3],[x,y+d]);
     neighbor(i,x,y,t,'ice',dir);
   }
   for(let i=0;i<4;i++)mini(95+i*236+60*Math.sin(t*2+i),495-7*Math.abs(Math.sin(i+t*6)),.65,i%2?-1:1);
   confetti(t);banner('THE ICE KINGDOM   •   BACK ON SKATES!');
 }
 function freeway(t){
   for(let i=0;i<7;i++)neighbor(i,65+i*137,326,t,'freeway',1);
   for(let i=0;i<4;i++){
     const x=(i*330+t*175)%1320-170;
     at(x,388,1,()=>{
       rect(-65,-36,132,33,'#21263a');rect(-63,-34,128,25,looks[i][2]);
       poly(looks[i][2],[-47,-33],[-28,-61],[21,-61],[45,-33]);
       poly('#97d1e2',[-38,-36],[-24,-56],[16,-56],[35,-36]);
       rect(-6,-57,5,23,'#273855');rect(51,-30,13,8,'#ffe795');
       for(const a of [-42,41]){oval(a,-7,13,13,'#202435');oval(a,-7,6,6,'#94a6bb');}
     });
   }
   for(let j=0;j<7;j++)mini((j*170+t*136)%1190-94,465+j%2*34-10*Math.abs(Math.sin(t*8+j)),.78,1);
   fireworks(t);banner('DOWNTOWN   •   THE FREEWAY IS OPEN!');
 }
 function tour(){
   const places=Object.keys(window.__uvzuPlaces||{}).filter(k=>!['neighborhood','ice','freeway'].includes(k));
   for(let i=places.length-1;i>0;i--){
     const j=Math.floor(Math.random()*(i+1));[places[i],places[j]]=[places[j],places[i]];
   }
   return ['freeway',...places.slice(0,2),'ice','neighborhood'];
 }
 function postcard(place,t){
   const paint=window.__uvzuPlaces?.[place];
   if(paint){ctx.save();paint();ctx.restore();}else vista(true);
   const lake=place==='lake',ice=place==='ice',town=place==='neighborhood';
   const names={lake:'PEACE ON THE LAKE',ice:'THE ICE KINGDOM IS FREE',toy:'THE TOY STORE REOPENS',halloween:'BACK TO TRICK-OR-TREATING',neighborhood:'ALL SEVEN HOME SAFE!'};
   if(ice){skating(t);return;}
   if(place==='freeway'){freeway(t);return;}
   if(!lake)for(let i=0;i<7;i++)neighbor(i,68+i*137,365,t,place,i<4?1:-1);
   for(let i=0;i<7;i++){
     const x=99+i*126+(ice?78:23)*Math.sin(t*1.4+i*.1-2);
     const y=411+i%2*58-(lake?4:12)*Math.abs(Math.sin(t*5+i));
     if(lake){
       oval(x,y+9,57,6,'#b5efff88');
       poly('#384665',[x-45,y-12],[x+45,y-12],[x+29,y+9],[x-29,y+9]);
       rect(x-41,y-11,82,6,'#b5c6cc');
     }
     const cured=town||t>.35+i*.17;
     at(x,y-(lake?17:0),.75,()=>drawUnicorn(0,0,i<4?1:-1,!cured,false,false));
     if(!town&&cured&&t<.79+i*.17)spark(x,y-25,48);
   }
   if(place==='halloween')fireworks(t);else confetti(t);
   banner(names[place]);
   rect(0,0,960,540,'rgba(11,17,40,'+clamp(Math.max(1-t*5,(t-2.6)*5))+')');
 }
 function home(){
   const art=window.__uvzuCurtain,elapsed=g.age;
   if(elapsed<g.tour.length*2.8){postcard(g.tour[Math.floor(elapsed/2.8)],elapsed%2.8);return;}
   const t=elapsed-g.tour.length*2.8;
   if(art)art.rainbow();else{vista(true);drawRainbow(540,345,255);}
   mini(mix(-60,247,t/2),435,1,1);
   if(t<4)banner('“HELLO? IS ANYONE STILL ALIVE?”');
   if(t<5.4)return;
   fireworks(t-5.4);confetti(t);
   for(let i=0;i<24;i++){
     const x=mix(1040+i*16,353+i%8*76,(t-5.4-i*.06)/2);
     mini(x,355+Math.floor(i/8)*62-Math.abs(Math.sin(t*5+i))*18,.75,-1);
   }
   if(t<10)banner('“WE’RE HERE!”');
   else if(t<14)banner('UNICORN VS ZOMBIE UNICORNS','CREATED BY RAYMOND DAVIS');
   else banner('THE END   •   THANKS FOR PLAYING!','A: RETURN TO MENU');
 }
 draw=function(){
   if(!active()){prior.draw();const h=window.__uvzuGetCatcherState?.();if(code()==='HUNT6'&&h?.phase==='wreck'&&h.phaseTime>3&&h.phaseTime<7.8){ctx.save();rect(160,122,640,68,'#192b40');scientist(201,186);label('“Forget the truck. Bring me the one that didn’t turn.”',509,161,15);ctx.restore();}return;}
   if(!g||g.level!==code())reset();
   ctx.save();
   if(sky()){vista(true);station();if(g.phase!=='rocket')flightArt();}
   else if(g.phase==='home')home();
   else if(g.phase==='returning'){
     vista(false);
     const t=g.age,flight=Math.max(0,t-3.7);
     shuttle(745-flight*95,455-flight*flight*32,1.35-flight*.27,flight>0);
     for(let i=0;i<=rescued();i++){
       const u=clamp((t-i*.34)/.98);
       if(u<1)mini(mix(616-i*72,742,u),445-54*u-32*Math.sin(Math.PI*u),i===rescued()?1:.7,1);
     }
     if(flight>0)for(let i=0;i<7;i++)spark(360+i*73,370+Math.sin(i)*52,130);
     banner(t<3.5?'ALL SEVEN RESCUED!   •   BOARD THE SHUTTLE':'EVERYONE ABOARD!   •   HEADING HOME');
   }else{
     lab();
     if(scenes[g.phase])cinema();else if(g.phase!=='lost')battle();
   }
   ctx.restore();
 };
 }
})();
