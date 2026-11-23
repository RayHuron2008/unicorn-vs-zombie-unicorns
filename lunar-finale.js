// Single-player arcade finale. Load immediately after the Toy Store installer.
(() => {
 const install=window.__uvzuInstallToyStore;
 window.__uvzuInstallToyStore=source=>{
   const anchor='  requestAnimationFrame(loop);\n})();';
   source=install(source);
   if(!source.includes(anchor)) throw Error('Finale: missing game loop');
   return source.replace(anchor,()=> '('+runtime.toString()+')();\n'+anchor);
 };
 function runtime(){
 const code=()=>window.__uvzuCurrentLevelCode, sky=()=>code()==='SKY12', active=()=>sky()||code()==='MOON13';
 const prior={update,draw,fullRestart,startMusic}, songs={}, cap=(v,l,h)=>Math.max(l,Math.min(h,v));
 let g,playing=null;
 function silence(){if(playing){playing.pause();playing=null;}}
 function music(){if(!active()||paused||document.hidden||g?.phase==='lost'){silence();return;}
   window.__uvzuStopMainMusic?.();const k=code(),a=songs[k] ||= new Audio(sky()?'./balloon-brass.wav':'./moon-clock.wav');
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
   g.hp=3;g.x=120;g.y=sky()?310:433;}
 function fire(x,y,v,enemy){g.shots.push({x,y,v,enemy});}
 const pilotY=()=>g.y-76*Math.sin(Math.PI*g.hop/.95);
 update=function(dt){
   if(!active()){silence();prior.update(dt);const t=window.__uvzuGetToyState?.();
     if(code()==='TOY11'&&t?.finished&&!window.__uvzuIsMultiplayerHost?.()&&!window.__uvzuIsMultiplayerGuest?.())go('SKY12');return;}
   if(!g||g.level!==code()){reset();music();}
   if(!g.t)music();
   g.t+=dt;g.age+=dt;const press=input.a&&!g.held;g.held=!!input.a;
   if(g.phase==='lost'||g.phase==='end')return;
   if(g.phase==='intro'){if(g.age>4||press)phase('fight');return;}
   if(g.phase==='rocket'){if(g.age>4||press)go('MOON13');return;}
   if(g.phase==='reveal'){if(g.age>5||press)phase('boss');return;}
   if(sky()){fly(dt);return;}
   const dir=currentDirection();g.face=dir.dx?Math.sign(dir.dx):g.face;
   g.cd=Math.max(0,g.cd-dt);g.inv=Math.max(0,g.inv-dt);g.dash=Math.max(0,g.dash-dt);g.hop=Math.max(0,g.hop-dt);
   if(!sky()&&press&&!g.hop)g.hop=.95;
   if(!sky()&&input.b&&!g.cd){g.dash=.18;g.cd=.5;}
   g.x=cap(g.x+(g.dash?g.face*460:dir.dx*220)*dt,45,916);
   g.y=cap(g.y+dir.dy*(sky()?190:123)*dt,sky()?165:365,488);
   const y=sky()?g.y:pilotY();
   if(g.phase==='cage'){if(g.x>710&&Math.abs(g.y-426)<60&&(sky()?press:g.dash>0)){phase(sky()?'rocket':'end');}return;}
   if(sky()&&input.b&&!g.cd){fire(g.x+g.face*35,y-43,g.face*490,false);g.cd=.24;}
   if(g.phase==='fight'){
     const total=sky()?8:6,max=window.__uvzuCurrentDifficultyName==='Hard'?4:3;
     if(g.spawn<total&&(g.next-=dt)<=0&&g.foes.length<max){const n=g.spawn++;g.foes.push({x:900,y:sky()?188+(n*83)%275:378+(n*47)%100,n,tm:0,cd:2.2});g.next=1.65;}
     for(const e of [...g.foes]){e.tm+=dt;
       if(sky()){e.x=Math.max(575+55*Math.sin(e.tm+e.n),e.x-85*dt);e.y+=Math.sin(e.tm*1.5+e.n)*28*dt;
         if((e.cd-=dt)<0){fire(e.x-30,e.y-40,-225,true);e.cd=2.8;}}
       else{e.x+=Math.sign(g.x-e.x)*69*dt;e.y+=Math.sign(g.y-e.y)*38*dt;}
       if(!sky()&&g.dash&&Math.abs(g.x-e.x)<66&&Math.abs(y-e.y)<48){g.foes.splice(g.foes.indexOf(e),1);g.kills++;}
       else if(Math.abs(g.x-e.x)<35&&Math.abs(y-e.y)<32)hurt();
     }
   }
   for(const s of [...g.shots]){s.x+=s.v*dt;let gone=s.x<0||s.x>960;
     if(s.enemy&&Math.abs(s.x-g.x)<32&&Math.abs(s.y-(y-42))<26){hurt();gone=true;}
     if(!s.enemy){const e=g.foes.find(e=>Math.abs(e.x-s.x)<38&&s.y>e.y-110&&s.y<e.y+4);
       if(e){g.foes.splice(g.foes.indexOf(e),1);g.kills++;gone=true;}}
     if(gone)g.shots=g.shots.filter(q=>q!==s);}
   if(g.phase==='fight'&&g.kills===(sky()?8:6)){phase(sky()?'cage':'reveal');}
   if(g.phase==='boss'){const prev=g.cycle;g.cycle=(prev+dt)%6;if(g.cycle<prev)g.hit=false;
     const beam=844-(g.cycle-1.4)*430;
     if(g.cycle>=1.4&&g.cycle<3.4&&Math.abs(beam-g.x)<33&&g.hop<.15)hurt();
     if(g.cycle>=3.4&&!g.hit&&g.dash&&Math.abs(g.x-818)<70&&Math.abs(y-424)<58){g.hit=true;if(--g.bossHP===0)phase('cage');}}
   const hud=document.getElementById('lives');if(hud)hud.textContent='Lives: '+player.lives+' · Hearts: '+g.hp;
   const time=document.getElementById('time');if(time)time.textContent=code();
 };
 function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
 function oval(x,y,w,h,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,7);ctx.fill();}
 function label(s,x,y,n=18){ctx.textAlign='center';ctx.font='bold '+n+'px monospace';ctx.fillStyle='#fff1bd';ctx.fillText(s,x,y);}
 function scientist(x,y){rect(x-17,y-34,34,35,'#eef4da');rect(x-12,y-56,24,26,'#b77957');rect(x-17,y-59,34,8,'#e5f2ef');rect(x-14,y-50,28,8,'#29324d');rect(x-11,y-49,8,5,'#78ebdc');rect(x+3,y-49,8,5,'#78ebdc');}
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
 if(g.saved===8&&g.mode!=='thrown')phase('rocket');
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
 function balloon(x,y,c,hero){oval(x,y-88,37,42,c);oval(x,y-89,17,40,hero?'#ffd36a':'#a878a5');for(const d of [-1,1]){ctx.strokeStyle='#47344b';ctx.beginPath();ctx.moveTo(x+d*26,y-58);ctx.lineTo(x+d*19,y-17);ctx.stroke();}
   ctx.save();ctx.translate(x,y-10);ctx.scale(.66,.66);drawUnicorn(0,0,hero?g.face:-1,!hero,false,false);ctx.restore();rect(x-24,y-17,48,20,'#995b3a');rect(x-26,y-18,52,5,'#e6ac62');}
 draw=function(){
   if(!active()){prior.draw();const h=window.__uvzuGetCatcherState?.();if(code()==='HUNT6'&&h?.phase==='wreck'&&h.phaseTime>3&&h.phaseTime<7.8){ctx.save();rect(160,122,640,68,'#192b40');scientist(201,186);label('“Forget the truck. Bring me the one that didn’t turn.”',509,161,15);ctx.restore();}return;}
   if(!g)reset();ctx.save();const sk=sky();vista(sk);if(sk&&g.phase!=='rocket'){flightArt();ctx.restore();return;}
   if(g.phase==='rocket'){const ry=420-Math.max(0,g.age-1)*108;rect(545,435,90,13,'#475773');oval(589,ry-30,20,49,'#edf0ea');oval(589,ry-51,9,10,'#5a8fc4');rect(572,ry+2,34,12,'#c76164');oval(589,ry+24,9,14+4*Math.sin(g.t*24),'#ffba55');}
   if(g.phase==='reveal'){rect(123,168,299,146,'#21374b');rect(131,176,283,128,'#72a6a1');drawUnicorn(275,274,1,g.age>2,false,false);label('LAB RECORDING · TEST 01',273,197,14);}
   if(g.phase==='end'){for(let i=0;i<5;i++)drawUnicorn(275+i*80,387+(i%2)*65-Math.abs(Math.sin(g.t*3+i))*12,1,false,false,false);}
   if(g.phase==='intro'||g.phase==='rocket'||g.phase==='cage'||g.phase==='end'){const open=['rocket','end'].includes(g.phase);drawUnicorn(796,426,-1,false,false,false);if(!open){rect(742,429,104,7,'#526077');for(let i=0;i<6;i++)rect(744+i*20,350,5,80,'#65768c');rect(741,347,108,7,'#899ab0');}}
   for(const e of g.foes)if(sk)balloon(e.x,e.y,'#9e466a',false);else drawUnicorn(e.x,e.y,g.x<e.x?-1:1,true,false,false);
   if(['boss','reveal'].includes(g.phase)){oval(818,418,64,29,'#465570');oval(818,365,46,48,'#9acdd6');scientist(818,388);rect(751,397,65,19,'#596880');if(g.phase==='boss'&&g.cycle<1.4)rect(746,403,13,7,'#ffd674');
     if(g.cycle>=1.4&&g.cycle<3.4)rect(844-(g.cycle-1.4)*430,354,12,150,'#fc7776');}
   if(g.inv<=0||Math.floor(g.t*12)%2){if(sk)rig(g,true);else drawUnicorn(g.x,pilotY(),g.face,false,false,false);}
   for(const s of g.shots)rect(s.x-8,s.y-2,17,5,s.enemy?'#d33958':'#fff5a8');
   const msg={intro:sk?'A live unicorn! Follow that cargo balloon!':'Lunar Lab · The missing unicorns are inside.',fight:sk?'Fly with the pad · B: fire · Escorts '+g.kills+'/8':'A: low-gravity hop · B: headbutt · Guards '+g.kills+'/6',cage:sk?'Fly to the cage and press A to open it!':'Headbutt the cage lock with B!',rocket:'“They took the others to the Moon!” · Boarding supply rocket…',reveal:'“My tests made zombies. You could make me immortal!”',boss:g.cycle<1.4?'Cannon charging! Get ready to hop.':g.cycle<3.4?'Jump the sweep!':'Recharging! Headbutt the suit!  '+g.bossHP+' left',end:'“Are any other unicorns still around?”   “WE’RE HERE!”   ·   THE END',lost:'Game over'}[g.phase];
   rect(55,72,850,35,'#263149ed');label(msg,480,96,16);ctx.restore();
 };
 }
})();
