/* Adapted from the supplied edp-main TV. Four seconds per image, twelve per vehicle by default.
   This function runs inside a shadow root in previews and stands alone on a USB stick.
   No HTML, CSS, executable code or URLs are taken from the playlist. */
function playShowroom(root,pack,brand,exit){
 const CARS=pack.cars;
 let idx=0,imgIdx=0,timer=null,photoTimer=null,switchTimer=null,paused=false;
 const P=4000,D=Math.max(4,Math.min(90,Number(pack.seconds)||12))*1000;
 root.innerHTML=`<style>
 @font-face{font-family:Screen;src:url('${brand.font}') format('woff2');font-weight:100 900}
 *{box-sizing:border-box}.tv{position:fixed;inset:0;overflow:hidden;background:#080a0c;color:#fff;font-family:Screen,Montserrat,Arial,sans-serif;isolation:isolate}.tv-bg,.shade{position:absolute;inset:0;width:100%;height:100%}.tv-bg{object-fit:cover;object-position:center 55%;transition:opacity .65s,transform 8s linear;transform:scale(1.03)}.tv-bg.cut{object-fit:contain;inset:9% auto 5% 29%;width:70%;height:83%;background:radial-gradient(ellipse,#58626a,#080a0c 72%)}.shade{background:linear-gradient(90deg,rgba(3,5,7,.94),rgba(3,5,7,.69) 34%,rgba(3,5,7,.02) 72%),linear-gradient(0deg,rgba(3,5,7,.82),transparent 35%)}header{position:absolute;z-index:3;top:0;left:0;right:0;padding:3.2vh 4vw;display:flex;justify-content:space-between;align-items:flex-start}.brand{text-align:center;letter-spacing:.18em}.brandname{font:normal min(1.68vw,3.8vh) Georgia,serif;letter-spacing:.22em}.brand img{width:3.1vw;max-height:5vh;object-fit:contain;margin-bottom:.6vh}.tag{font-size:.61vw;margin-top:.45vw;opacity:.81}.live{font-size:.8vw;letter-spacing:.14em;text-shadow:0 1px 5px #000;background:#080a0c61;padding:.55vw .9vw}.live b{margin-left:2vw;font-size:1.04vw}.dot{display:inline-block;width:.5vw;height:.5vw;background:#e21d38;border-radius:50%;margin-right:8px;box-shadow:0 0 12px #e21d38}main{position:absolute;z-index:2;inset:16vh 4vw 8vh;display:flex;align-items:center}.info{width:36vw;overflow-wrap:anywhere}.eyebrow{font-size:min(.82vw,1.5vh);letter-spacing:.22em;opacity:.78;margin-bottom:1.4vh}h1{font:400 min(3.05vw,6.1vh)/1.02 Georgia,serif;margin:0;max-width:35vw;text-transform:uppercase;text-shadow:0 2px 20px #000}.redline{width:4vw;height:3px;background:#e21d38;margin:2vh 0}h2{font-size:min(.9vw,1.8vh);letter-spacing:.16em;font-weight:450;margin:0 0 2.3vh}.price{font-size:min(2.35vw,4.7vh);font-weight:700;margin-bottom:2vh}.specs{display:grid;grid-template-columns:1fr 1fr;gap:1.2vh 2vw;border-top:1px solid #ffffff45;padding-top:1.8vh}.specs div{display:flex;flex-direction:column}.specs span{font-size:min(.68vw,1.3vh);letter-spacing:.14em;opacity:.75}.specs b{font-size:min(.95vw,1.95vh);margin-top:.25vh}.actions{display:flex;align-items:center;gap:1vw;margin-top:2.4vh}.qr{width:min(6.7vw,12vh);height:min(6.7vw,12vh);image-rendering:pixelated}.actions b{font-size:.77vw;letter-spacing:.11em}.actions small{display:block;opacity:.78;font-size:.73vw;margin-top:.4vh}.nav{position:absolute;z-index:5;top:47%;background:none;border:0;color:#fff;font-size:4vw;cursor:pointer;text-shadow:0 2px 12px #000}.prev{left:1vw}.next{right:1vw}footer{position:absolute;z-index:4;bottom:0;left:0;right:0;height:7vh;padding:0 4vw;display:flex;align-items:center;gap:1.2vw;background:#07090be8;border-top:1px solid #ffffff16;font-size:.68vw;letter-spacing:.14em;color:#ccc}.domain{margin-left:auto;color:#fff}.progress{width:10vw;height:2px;background:#ffffff30}.progress i{display:block;height:100%;background:#e21d38;width:0}.fade{opacity:.13}.action{font:inherit;font-weight:650;font-size:max(.75vw,12px);cursor:pointer;color:#fff;background:none;border:1px solid #ffffff4d;min-height:32px;padding:4px 11px}.actions[hidden],.action[hidden]{display:none}
 @media(max-aspect-ratio:1/1){.tv-bg,.tv-bg.cut{inset:0 0 auto;width:100%;height:47%;object-position:center}.shade{background:linear-gradient(#05070abb,transparent 16%,transparent 32%,#080a0c 47%)}main{inset:40% 7vw 7vh}.brand img,.tag,.live span,.domain,.eyebrow{display:none}.brandname,.live b{font-size:3.1vw}.live{font-size:2vw}.info{width:100%}h1{font-size:min(7vw,3.8vh);max-width:100%}h2{font-size:1.35vh;margin-bottom:1vh}.redline{margin:1vh 0}.price{font-size:2.6vh;margin-bottom:1vh}.specs{gap:.9vh;padding-top:1vh}.specs span,.actions small{font-size:1.17vh}.specs b,.actions b{font-size:1.48vh}.actions{margin-top:1.2vh;gap:3vw}.qr{width:8vh;height:8vh}.nav{top:22%;font-size:10vw}.progress{flex:1}footer{font-size:2.2vw;gap:3vw}.name-list{display:none}}
 </style><div class="tv"><img alt="" class="tv-bg"><div class="shade"></div>
 <header><div class="brand"><img alt=""><div class="brandname">EAU DE PÉTROLE</div><div class="tag">CLASSIC CARS · CURATED WITH PASSION</div></div><div class="live"><i class="dot"></i> SHOWROOM <b id="clock"></b></div></header>
 <main><section class="info"><div class="eyebrow">SÉLECTION DU SHOWROOM</div><h1 id="name"></h1><div class="redline"></div><h2 id="subtitle"></h2><div class="price" id="price"></div>
 <div class="specs"><div><span>ANNÉE</span><b id="year"></b></div><div><span>KILOMÉTRAGE</span><b id="km"></b></div><div><span>PUISSANCE</span><b id="power"></b></div><div><span>MOTEUR</span><b id="engine"></b></div><div><span>BOÎTE</span><b id="gearbox"></b></div><div><span>CARBURANT</span><b id="fuel"></b></div></div>
 <div class="actions"><img class="qr" alt="QR code"><div><b>VOIR LE VÉHICULE</b><small>Scannez pour découvrir l’annonce complète</small></div></div></section></main>
 <button class="nav prev" aria-label="Précédent">‹</button><button class="nav next" aria-label="Suivant">›</button>
 <footer><span id="counter"></span><div class="progress"><i id="bar"></i></div><span class="name-list"></span><span class="domain">WWW.EAUDEPETROLE.COM</span><button class="action pause">Pause</button><button class="action full">Plein écran</button><button class="action quit">Fermer</button></footer></div>`;
 const el=s=>root.querySelector(s),text=(s,v)=>el(s).textContent=v;
 el('.brand img').src=brand.mark;el('.quit').hidden=!exit;
 text('.name-list',pack.label||'EXPOSITION');
 const bg=el('.tv-bg'),bar=el('#bar');
 const clock=()=>text('#clock',new Date().toLocaleTimeString('fr-LU',{hour:'2-digit',minute:'2-digit'}));clock();const ticker=setInterval(clock,1000);
 function cyclePhoto(){
  const item=CARS[idx],u=item.images[imgIdx];clearTimeout(switchTimer);bg.classList.add('fade');
  switchTimer=setTimeout(()=>{if(/^data:image\/(?:jpeg|png|webp);base64,/.test(u))bg.src=u;bg.classList.toggle('cut',!!item.cutouts?.[imgIdx]);bg.classList.remove('fade')},250)
 }
 function stop(){clearInterval(photoTimer);clearTimeout(timer)}
 function show(){
  stop();const c=CARS[idx];imgIdx=0;
  ['name','subtitle','price','year','km','power','engine','gearbox','fuel'].forEach(k=>text('#'+k,c[k]||(k==='subtitle'?'':'—')));
  el('#name').style.fontSize=c.name.length>34?'min(2.3vw,4.5vh)':'';
  text('#counter',String(idx+1).padStart(2,'0')+' / '+String(CARS.length).padStart(2,'0'));
  el('.actions').hidden=!c.qr;if(/^data:image\/gif;base64,/.test(c.qr))el('.qr').src=c.qr;
  cyclePhoto();bar.style.transition='none';bar.style.width='0';
  if(paused)return;
  photoTimer=setInterval(()=>{imgIdx=(imgIdx+1)%c.images.length;cyclePhoto()},c.images.length===3&&D===12000?P:Math.ceil(D/Math.min(3,c.images.length)));
  requestAnimationFrame(()=>requestAnimationFrame(()=>{bar.style.transition='width '+D+'ms linear';bar.style.width='100%'}));
  timer=setTimeout(()=>step(1),D)
 }
 function step(n){idx=(idx+n+CARS.length)%CARS.length;show()}
 const full=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
 const pause=()=>{paused=!paused;text('.pause',paused?'Lecture':'Pause');if(paused){stop();const w=bar.getBoundingClientRect().width;bar.style.transition='none';bar.style.width=w+'px'}else show()};
 const keys=e=>{if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1);if(e.key==='f')full();if(e.key===' '&&!e.target.closest?.('button')){e.preventDefault();pause()}if(e.key==='Escape'&&exit)exit()};
 el('.next').onclick=()=>step(1);el('.prev').onclick=()=>step(-1);el('.pause').onclick=pause;el('.full').onclick=full;el('.quit').onclick=exit;
 document.addEventListener('keydown',keys);show();
 return ()=>{stop();clearInterval(ticker);clearTimeout(switchTimer);document.removeEventListener('keydown',keys)}
}
function standalone(pack){
 const json=pack?JSON.stringify(pack).replace(/</g,'\\u003c'):'__EDP_DATA__';
 return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'"><title>Eau de Pétrole · Exposition</title></head><body style="margin:0;background:#080a0c"><script type="application/json" id="data">${json}</script><div id="screen"></div><script>(${playShowroom.toString()})(document.getElementById('screen'),JSON.parse(document.getElementById('data').textContent),${JSON.stringify(BRAND)},null)<\/script></body></html>`
}
