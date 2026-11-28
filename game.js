'use strict';
const el=id=>document.getElementById(id),ctx=el('rink').getContext('2d'),lap=1000/3;
const club='https://kensu.fi/pikaluistelu/',tracks='https://www.luisteluliitto.fi/pikaluistelu/radat/';
const rules='https://www.isu-skating.com/en/news/speed-skating-rules-explained/', lanes='https://www.isu-skating.com/en/speed-skating/news/explained-why-speed-skaters-switch-lanes/';
const facts=[['Joukkuekilpailussa (team pursuit) aika otetaan, kun joukkueen kolmas luistelija ylittää maaliviivan.',rules],['Perinteisillä kilpailumatkoilla jäällä on kaksi luistelijaa kerrallaan. Kaikkien parien ajat ratkaisevat sijoitukset.',rules],['Luistelijat vaihtavat rataa takasuoralla. Näin kumpikin luistelee täyden kierroksen aikana yhden sisäkaarteen ja yhden ulkokaarteen.',lanes],['Kansainvälisellä 400 metrin radalla 1 500 metriä on kolme ja kolme neljäsosaa kierrosta.',lanes],['Kansainvälisissä kisoissa ajanotto tallentaa sekunnin tuhannesosat. Niillä voidaan ratkaista sijoitus, jos sadasosat ovat samat.',rules],['Viitaniemen tekojääradan kierros on 333⅓ metriä.',tracks],['Viitaniemen radalla 1 500 metriin mahtuu neljä täyttä kierrosta ja yksi puolikas.',tracks],['Seinäjoen jääurheilukeskuksen pikaluistelurata on 400 metriä pitkä.',tracks],['Kensun juniorit harjoittelevat ympäri vuoden. Halukkaat voivat osallistua myös seuran omiin kilpailuihin.',club]];
let factIndex=Math.floor(Math.random()*facts.length);
function fact(){const [line,url]=facts[factIndex];el('fact').textContent=line;el('source').href=url;el('source').textContent=url===club?'Kensu':url===tracks?'Suomen Luisteluliitto':'Kansainvälinen luisteluliitto (ISU)'}
el('next').onclick=()=>{factIndex=(factIndex+1)%facts.length;fact()};
let goal=500,phase='idle',meters=0,speed=0,energy=100,lastSide='',lastKick=0,go=0,prev=0,reaction=null,samples=[],best=null,frame=0,clock=0,bell=false,audio=null;
const format=t=>t.toFixed(2).replace('.',',')+' s';
function tone(hz){try{if(!audio)return;const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=hz;g.gain.setValueAtTime(.055,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.1);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.11)}catch{}}
function select(n){goal=n;el('short').setAttribute('aria-pressed',n===500);el('long').setAttribute('aria-pressed',n===1500);best=null;try{const b=JSON.parse(localStorage.getItem('kensu-v1-'+n));if(b&&Number.isFinite(b.time)&&Array.isArray(b.samples))best=b}catch{}reset()}
function reset(){strokes=0;trails=[];document.body.classList.remove("racing");el('pregame').append(el('factcard'));el('factcard').hidden=false;cancelAnimationFrame(frame);phase='idle';meters=speed=clock=lastKick=0;energy=100;lastSide='';reaction=null;bell=false;samples=[0];el('result').hidden=true;el('short').disabled=el('long').disabled=false;el('start').hidden=false;el('stop').hidden=true;el('rhythm').hidden=goal===500;el('instructions').textContent=goal===500?'Naputa vasenta ja oikeaa vuorotellen niin nopeasti kuin pystyt. Näppäimistöllä käytä nuolinäppäimiä.':'Vuorottele potkuja palkin tahdissa. Tiheämpi rytmi kuluttaa voimia. Säästä kierros loppukiriin.';el('status').textContent='Valitse matka ja siirry lähtöviivalle.';el('record').textContent=best?format(best.time):'·';render()}
function start(){reset();document.body.classList.add('racing');window.scrollTo(0,0);el('factcard').hidden=true;try{audio??=new AudioContext();audio.resume().catch(()=>{})}catch{}phase='count';go=performance.now()+3000;prev=go;el('start').hidden=true;el('stop').hidden=false;el('short').disabled=el('long').disabled=true;tick(performance.now())}
function kick(side){if(phase!=='race'||side===lastSide)return;const now=performance.now(),gap=(now-lastKick)/1000;lastSide=side;strokes++;trails.push({side,time:now});if(trails.length>12)trails.shift();if(reaction===null)reaction=(now-go)/1000;
if(goal===500)speed=Math.min(20,speed+2.1);else{const early=lastKick>0&&gap<.48;const quality=lastKick===0?1:Math.max(.2,1-Math.abs(gap-.59));energy=Math.max(0,Math.min(100,energy+(early?-1.9:gap>.65?.7:-.16)));speed=Math.min(energy<10?12:23,speed+(early?2.1:2.8*quality));el('status').textContent=early?'Kiri kuluttaa voimia':gap>.85&&lastKick?'Lyhennä liukua':'Hyvä potku';}lastKick=now;tone(side==='left'?240:285)}
function tick(now){if(phase==='count'){if(now<go){el('status').textContent='Lähtöön '+Math.ceil((go-now)/1000);frame=requestAnimationFrame(tick);return}phase='race';tone(780);el('status').textContent='Matkaan!'}const dt=Math.max(0,(now-prev)/1000);prev=now;clock=(now-go)/1000;const drag=goal===500?.72:.22;meters+=speed*(1-Math.exp(-drag*dt))/drag;speed*=Math.exp(-drag*dt);while(samples.length<=Math.floor(clock*5))samples.push(Math.min(goal,meters));if(goal===1500&&!bell&&meters>=goal-lap){bell=true;tone(1050);el('status').textContent='Viimeinen kierros!'}if(meters>=goal){meters=goal;finish()}render();if(phase==='race')frame=requestAnimationFrame(tick)}
function finish(){document.body.classList.remove('racing');el('result').append(el('factcard'));el('factcard').hidden=false;phase='done';const improved=!best||clock<best.time;el('summary').textContent='Reaktioaika '+format(reaction??0)+(best?' · Edellinen ennätys '+format(best.time):'');if(improved){best={time:clock,samples};try{localStorage.setItem('kensu-v1-'+goal,JSON.stringify(best))}catch{}}el('record').textContent=format(best.time);el('finish').textContent=(improved?'Oma ennätys! ':'Maalissa! ')+format(clock);el('result').hidden=false;el('result').scrollIntoView({block:'center'});el('shareinfo').textContent='';el('status').textContent='Maalissa · '+goal+' m';el('start').hidden=false;el('start').textContent='Luistele uudelleen';el('stop').hidden=true;el('short').disabled=el('long').disabled=false;factIndex=(factIndex+1)%facts.length;fact()}
function point(d,r){const straight=430,L=2*straight+2*Math.PI*r;let s=((d/lap)%1)*L;if(s<straight)return [205+s,150-r];s-=straight;if(s<Math.PI*r)return [635+r*Math.sin(s/r),150-r*Math.cos(s/r)];s-=Math.PI*r;if(s<straight)return [635-s,150+r];s-=straight;return [205-r*Math.sin(s/r),150+r*Math.cos(s/r)]}
function oval(r,color,width){ctx.beginPath();ctx.moveTo(205,150-r);ctx.lineTo(635,150-r);ctx.arc(635,150,r,-Math.PI/2,Math.PI/2);ctx.lineTo(205,150+r);ctx.arc(205,150,r,Math.PI/2,1.5*Math.PI);ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
let strokes=0,trails=[];
const ice=el('athlete').getContext('2d');
function drawAthlete(){
 const now=performance.now(), dir=lastSide==='left'?-1:1;
 const swing=lastKick?Math.max(0,1-(now-lastKick)/420):0;
 const sky=ice.createLinearGradient(0,0,0,288);
 sky.addColorStop(0,'#263f65');sky.addColorStop(.35,'#a9d7e6');sky.addColorStop(.36,'#c8ebf4');sky.addColorStop(1,'#85bfda');
 ice.fillStyle=sky;ice.fillRect(0,0,720,288);
 function line(points,color,width){ice.beginPath();points.forEach(([x,y],i)=>i?ice.lineTo(x,y):ice.moveTo(x,y));ice.strokeStyle=color;ice.lineWidth=width;ice.lineCap='round';ice.lineJoin='round';ice.stroke()}
 function ovalShape(x,y,rx,ry,angle,color){ice.beginPath();ice.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ice.fillStyle=color;ice.fill()}
 for(const side of [-1,1]){
 line([[360+side*100,104],[360+side*327,288]],'#fff',4);
 for(let j=0;j<5;j++){let t=((j/5+meters/140)%1)**2;let x=360+side*(100+t*215),y=105+t*165;line([[x,y],[x+side*8*t,y+6*t]],'#de664b',3+6*t)}
 }
 for(const mark of trails){let age=(now-mark.time)/700;if(age<0||age>1)continue;const d=mark.side==='left'?-1:1;ice.globalAlpha=1-age;line([[360+d*(39+age*58),251+age*45],[360+d*(110+age*58),232+age*45]],'#fff',5);ice.globalAlpha=1}
 ice.save();ice.translate(360-dir*swing*13,0);
 ovalShape(0,252,80,7,0,'#71a5bd');
 for(const side of [-1,1]){
 let ext=side===dir?swing:0,foot=side*(28+83*ext),heel=243-17*ext,knee=side*(36+31*ext);
 line([[side*17,147],[knee,181],[foot,heel]],'#29253d',22);
 line([[side*17,147],[knee,181]],'#7653ad',23);
 line([[foot-7,heel+1],[foot+9,heel+2]],'#211f33',13);
 line([[foot-17,heel+8],[foot+22,heel+8]],'#f8ffff',4);
 }
 for(const side of [-1,1]){let reach=side*dir*swing;line([[side*29,105],[side*(49+reach*18),131],[side*(42+reach*41),149-reach*17]],'#4e3780',15);ovalShape(side*(42+reach*41),149-reach*17,7,8,0,'#29253d')}
 ovalShape(0,123,34,40,dir*swing*.17,'#584086');
 line([[-24,111],[-9,117],[22,105]],'#e4e4f1',7);
 ovalShape(0,85,20,24,0,'#e5b497');ovalShape(0,76,22,17,0,'#262540');
 line([[-17,85],[0,89],[17,84]],'#24334b',8);ice.restore();
 el('strokeCount').textContent='Potkuja '+strokes+(strokes?' · '+(dir<0?'Vasen':'Oikea'):'');
 for(const side of ['left','right'])el(side).classList.toggle('stroke',side===lastSide&&swing>.35);
}
function render(){drawAthlete();el('distance').textContent=Math.floor(meters)+' m';el('time').textContent=format(clock);el('strength').textContent='Voimia '+Math.round(energy)+' %';el('beat').style.width=(phase==='race'?Math.min(100,(performance.now()-lastKick)/5.9):0)+'%';ctx.clearRect(0,0,840,300);oval(97,'#badfe3',64);[65,96,129].forEach(r=>oval(r,'#6da4b2',2));ctx.fillStyle='#dacdf4';ctx.font='italic bold 42px Arial';ctx.textAlign='center';ctx.fillText('VIITANIEMI',420,152);ctx.fillStyle='#c2d4da';ctx.font='19px Arial';ctx.fillText('JYVÄSKYLÄ   /   333⅓ M',420,181);
const [fx,fy]=point(goal,97);ctx.save();ctx.translate(fx,fy);const [nx,ny]=point(goal+.1,97);ctx.rotate(Math.atan2(ny-fy,nx-fx));ctx.fillStyle='#26444b';ctx.fillRect(-2,-31,4,62);ctx.restore();
function skater(d,r,color,side){const [x,y]=point(d,r),[x2,y2]=point(d+.1,r);ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(y2-y,x2-x));ctx.strokeStyle='#385360';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-14,side*7);ctx.lineTo(-3,side*5);ctx.stroke();ctx.fillStyle=color;ctx.strokeStyle='#163c49';ctx.beginPath();ctx.ellipse(0,0,11,7,side*.24,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(6,0,4,0,7);ctx.fill();ctx.restore()}
if(best&&phase==='race'){const i=Math.floor(clock*5);skater(i<best.samples.length?best.samples[i]:goal,110,'#869ba8',1)}skater(meters,83,'#bd99f3',lastSide==='right'?1:-1)}
for(const side of ['left','right']){el(side).onpointerdown=e=>{e.preventDefault();kick(side)};el(side).onclick=e=>{if(e.detail===0)kick(side)}}
document.addEventListener('keydown',e=>{if(phase==='race'&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();if(!e.repeat)kick(e.key==='ArrowLeft'?'left':'right')}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['race','count'].includes(phase)){reset();el('status').textContent='Kisa keskeytyi. Voit aloittaa uudelleen.'}});
el('start').onclick=start;el('stop').onclick=reset;el('short').onclick=()=>select(500);el('long').onclick=()=>select(1500);
el('share').onclick=async()=>{const text='Luistelin Kensun Teräkirissä '+goal+' m aikaan '+format(clock)+'. Kokeile omaa aikaasi!',url=new URL(location.href);url.searchParams.set('matka',goal);try{if(navigator.share)await navigator.share({text,url:url.href});else{await navigator.clipboard.writeText(text+' '+url.href);el('shareinfo').textContent='Haaste kopioitu.'}}catch(e){if(e.name!=='AbortError')el('shareinfo').textContent=text+' '+url.href}};
fact();select(new URLSearchParams(location.search).get('matka')==='1500'?1500:500)
