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
   cd:0,inv:1,held:false,dash:0,hop:0,hp:3,cycle:0,bossHP:3,hit:false};}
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
 function balloon(x,y,c,hero){oval(x,y-88,37,42,c);oval(x,y-89,17,40,hero?'#ffd36a':'#a878a5');for(const d of [-1,1]){ctx.strokeStyle='#47344b';ctx.beginPath();ctx.moveTo(x+d*26,y-58);ctx.lineTo(x+d*19,y-17);ctx.stroke();}
   ctx.save();ctx.translate(x,y-10);ctx.scale(.66,.66);drawUnicorn(0,0,hero?g.face:-1,!hero,false,false);ctx.restore();rect(x-24,y-17,48,20,'#995b3a');rect(x-26,y-18,52,5,'#e6ac62');}
 draw=function(){
   if(!active()){prior.draw();const h=window.__uvzuGetCatcherState?.();if(code()==='HUNT6'&&h?.phase==='wreck'&&h.phaseTime>3&&h.phaseTime<7.8){ctx.save();rect(160,122,640,68,'#192b40');scientist(201,186);label('“Forget the truck. Bring me the one that didn’t turn.”',509,161,15);ctx.restore();}return;}
   if(!g)reset();ctx.save();const sk=sky(),grad=ctx.createLinearGradient(0,0,0,540);grad.addColorStop(0,sk?'#397cb8':'#131630');grad.addColorStop(1,sk?'#ffe6ae':'#553e70');ctx.fillStyle=grad;ctx.fillRect(0,0,960,540);
   if(sk){oval(797,110,48,48,'#ffda84');for(let i=0;i<15;i++){const x=((i*127-g.t*12)%1100+1100)%1100-65,y=130+i*63%260;oval(x,y,67,13,'#fff0d9');oval(x+10,y-10,35,17,'#fff0d9');}
     for(let i=0;i<13;i++)oval(i*88,551,108,42+i*27%60,'#789a9a');}
   else{for(let i=0;i<100;i++)rect(i*149%960,i*67%338,i%3+1,2,'#deddf5');oval(165,153,44,44,'#679bd1');oval(156,145,23,11,'#92c7ab');rect(0,345,960,195,'#aaa3b6');for(let i=0;i<23;i++)oval(i*137%970,360+i*39%172,12+i%5*5,5+i%6,'#827c96');
     rect(670,212,250,142,'#66718c');rect(687,229,218,58,'#273c59');for(let i=0;i<5;i++)rect(699+i*40,243,23,26,'#76cdd2');}
   if(g.phase==='rocket'){const ry=420-Math.max(0,g.age-1)*108;rect(545,435,90,13,'#475773');oval(589,ry-30,20,49,'#edf0ea');oval(589,ry-51,9,10,'#5a8fc4');rect(572,ry+2,34,12,'#c76164');oval(589,ry+24,9,14+4*Math.sin(g.t*24),'#ffba55');}
   if(g.phase==='reveal'){rect(123,168,299,146,'#21374b');rect(131,176,283,128,'#72a6a1');drawUnicorn(275,274,1,g.age>2,false,false);label('LAB RECORDING · TEST 01',273,197,14);}
   if(g.phase==='end'){for(let i=0;i<5;i++)drawUnicorn(275+i*80,387+(i%2)*65-Math.abs(Math.sin(g.t*3+i))*12,1,false,false,false);}
   if(g.phase==='intro'||g.phase==='rocket'||g.phase==='cage'||g.phase==='end'){const open=['rocket','end'].includes(g.phase);drawUnicorn(796,426,-1,false,false,false);if(!open){rect(742,429,104,7,'#526077');for(let i=0;i<6;i++)rect(744+i*20,350,5,80,'#65768c');rect(741,347,108,7,'#899ab0');}}
   for(const e of g.foes)if(sk)balloon(e.x,e.y,'#9e466a',false);else drawUnicorn(e.x,e.y,g.x<e.x?-1:1,true,false,false);
   if(['boss','reveal'].includes(g.phase)){oval(818,418,64,29,'#465570');oval(818,365,46,48,'#9acdd6');scientist(818,388);rect(751,397,65,19,'#596880');if(g.phase==='boss'&&g.cycle<1.4)rect(746,403,13,7,'#ffd674');
     if(g.cycle>=1.4&&g.cycle<3.4)rect(844-(g.cycle-1.4)*430,354,12,150,'#fc7776');}
   if(g.inv<=0||Math.floor(g.t*12)%2){if(sk)balloon(g.x,g.y,'#ef765e',true);else drawUnicorn(g.x,pilotY(),g.face,false,false,false);}
   for(const s of g.shots)rect(s.x-8,s.y-2,17,5,s.enemy?'#d33958':'#fff5a8');
   const msg={intro:sk?'A live unicorn! Follow that cargo balloon!':'Lunar Lab · The missing unicorns are inside.',fight:sk?'Fly with the pad · B: fire · Escorts '+g.kills+'/8':'A: low-gravity hop · B: headbutt · Guards '+g.kills+'/6',cage:sk?'Fly to the cage and press A to open it!':'Headbutt the cage lock with B!',rocket:'“They took the others to the Moon!” · Boarding supply rocket…',reveal:'“My tests made zombies. You could make me immortal!”',boss:g.cycle<1.4?'Cannon charging! Get ready to hop.':g.cycle<3.4?'Jump the sweep!':'Recharging! Headbutt the suit!  '+g.bossHP+' left',end:'“Are any other unicorns still around?”   “WE’RE HERE!”   ·   THE END',lost:'Game over'}[g.phase];
   rect(55,72,850,35,'#263149ed');label(msg,480,96,16);ctx.restore();
 };
 }
})();
