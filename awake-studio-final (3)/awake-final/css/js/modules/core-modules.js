/* ════════════════════════════════════════════════════════════════
   js/modules/core-modules.js
   Preloader + Cursor + Particles (2D fallback) + Sound
   ════════════════════════════════════════════════════════════════ */
window.AWAKE = window.AWAKE || {};

/* ── PRELOADER ─────────────────────────────────────────────── */
window.AWAKE.initPreloader = function(onComplete) {
  const el=document.getElementById('preloader'),count=document.getElementById('pre-count'),bar=document.getElementById('pre-bar'),logo=document.getElementById('pre-logo');
  if(!el){onComplete();return;}
  let n=0; const start=performance.now(),dur=2200;
  function tick(now){
    const p=Math.min((now-start)/dur,1),ease=1-Math.pow(1-p,3),newN=Math.floor(ease*100);
    const cfg=(window.AWAKE_SOUND_CONFIG||{}).preloaderTick||{};
    const every=cfg.everyNNumbers||3;
    if(newN!==n && newN%every===0) window.AWAKE.playPreloaderTick && window.AWAKE.playPreloaderTick(newN);
    n=newN;
    if(count)count.textContent=n;
    if(bar)bar.style.width=n+'%';
    if(p<1){requestAnimationFrame(tick);return;}
    if(count)count.textContent=100;
    window.AWAKE.playPreloaderComplete && window.AWAKE.playPreloaderComplete();
    gsap.timeline()
      .to(logo,{opacity:1,duration:.4})
      .to(logo,{opacity:0,duration:.3,delay:.5})
      .to(count,{opacity:0,y:-30,duration:.4},'<')
      .to(el,{clipPath:'inset(0 0 100% 0)',duration:.9,ease:'power4.inOut',
        onComplete:()=>{el.style.display='none';document.body.classList.remove('is-loading');onComplete();}});
  }
  requestAnimationFrame(tick);
};

/* ── CURSOR ────────────────────────────────────────────────── */
window.AWAKE.initCursor = function(){
  if('ontouchstart' in window)return;
  const dot=document.getElementById('cursor'),ring=document.getElementById('cursor-follower');
  if(!dot)return;
  let mx=-100,my=-100,fx=-100,fy=-100;
  document.addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;});
  (function loop(){
    dot.style.left=mx+'px';dot.style.top=my+'px';
    fx+=(mx-fx)*.1;fy+=(my-fy)*.1;
    ring.style.left=fx+'px';ring.style.top=fy+'px';
    requestAnimationFrame(loop);
  })();
  document.querySelectorAll('a,button,.work-card,.tab-btn,.filter-btn,.testi-card,.c-opt').forEach(el=>{
    el.addEventListener('mouseenter',()=>{dot.classList.add('hovered');ring.classList.add('hovered');});
    el.addEventListener('mouseleave',()=>{dot.classList.remove('hovered');ring.classList.remove('hovered');});
  });
  document.querySelectorAll('.magnetic').forEach(btn=>{
    const str=parseFloat(btn.dataset.strength)||30;
    btn.addEventListener('mousemove',e=>{
      const r=btn.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/r.width*str,dy=(e.clientY-r.top-r.height/2)/r.height*str;
      gsap.to(btn,{x:dx,y:dy,duration:.3,ease:'power2.out'});
    });
    btn.addEventListener('mouseleave',()=>gsap.to(btn,{x:0,y:0,duration:.6,ease:'elastic.out(1,.4)'}));
  });
};

/* ── SOUND SYSTEM ──────────────────────────────────────────── */
window.AWAKE.initSound = function(){
  let ctx=null,ready=false;
  function C(){if(!ctx)ctx=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume();return ctx;}
  function cfg(path,fb){try{if((window.AWAKE_SOUND_CONFIG||{}).enabled===false)return fb;const parts=path.split('.');let o=window.AWAKE_SOUND_CONFIG||{};for(const p of parts){o=o[p];if(o===undefined)return fb;}return o;}catch(e){return fb;}}
  function activate(){if(ready)return;ready=true;C();}
  document.addEventListener('click',activate,{once:true});
  document.addEventListener('touchstart',activate,{once:true});
  document.addEventListener('wheel',activate,{once:true,passive:true});

  window.AWAKE.playPreloaderTick=function(num){
    if(!ready||!cfg('preloaderTick.enabled',true))return;
    try{const c=C(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.type='sine';
    const f=cfg('preloaderTick.startPitch',200)+(num/100)*(cfg('preloaderTick.endPitch',800)-cfg('preloaderTick.startPitch',200));
    o.frequency.setValueAtTime(f,c.currentTime);g.gain.setValueAtTime(cfg('preloaderTick.volume',.055),c.currentTime);
    const dur=cfg('preloaderTick.duration',.04);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+dur);o.start();o.stop(c.currentTime+dur+.005);}catch(e){}
  };
  window.AWAKE.playPreloaderComplete=function(){
    if(!ready||!cfg('preloaderComplete.enabled',true))return;
    try{const c=C(),notes=cfg('preloaderComplete.notes',[523,659,784]),vol=cfg('preloaderComplete.volume',.13),gap=cfg('preloaderComplete.noteGap',.09);
    notes.forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.type='sine';o.frequency.setValueAtTime(f,c.currentTime+i*gap);g.gain.setValueAtTime(0,c.currentTime+i*gap);g.gain.linearRampToValueAtTime(vol,c.currentTime+i*gap+.01);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+i*gap+.22);o.start(c.currentTime+i*gap);o.stop(c.currentTime+i*gap+.25);});}catch(e){}
  };
  window.AWAKE.playCounterTick=function(){
    if(!ready||!cfg('counterTick.enabled',true))return;
    try{const c=C(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.type=cfg('counterTick.waveType','square');o.frequency.setValueAtTime(cfg('counterTick.pitch',180),c.currentTime);o.frequency.exponentialRampToValueAtTime(100,c.currentTime+.04);g.gain.setValueAtTime(cfg('counterTick.volume',.07),c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+cfg('counterTick.duration',.05));o.start();o.stop(c.currentTime+.07);}catch(e){}
  };

  let lastScroll=0;
  window.addEventListener('wheel',()=>{
    if(!ready||!cfg('scroll.enabled',true))return;
    const now=Date.now();if(now-lastScroll<cfg('scroll.throttleMs',120))return;lastScroll=now;
    try{const c=C(),buf=c.createBuffer(1,Math.floor(c.sampleRate*.018),c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);
    const src=c.createBufferSource(),flt=c.createBiquadFilter(),g=c.createGain();src.buffer=buf;flt.type='highpass';flt.frequency.value=cfg('scroll.filterHz',2800);g.gain.setValueAtTime(cfg('scroll.volume',.04),c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.018);src.connect(flt);flt.connect(g);g.connect(c.destination);src.start();}catch(e){}
  },{passive:true});

  function playClick(){
    if(!ready||!cfg('click.enabled',true))return;
    try{const c=C(),buf=c.createBuffer(1,Math.floor(c.sampleRate*.018),c.sampleRate),data=buf.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);
    const nS=c.createBufferSource(),nG=c.createGain();nS.buffer=buf;nG.gain.setValueAtTime(cfg('click.noiseVolume',.28),c.currentTime);nG.gain.exponentialRampToValueAtTime(.001,c.currentTime+.018);nS.connect(nG);nG.connect(c.destination);nS.start();
    const o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.type='sine';o.frequency.setValueAtTime(cfg('click.startPitch',820),c.currentTime);o.frequency.exponentialRampToValueAtTime(cfg('click.endPitch',180),c.currentTime+.1);g.gain.setValueAtTime(cfg('click.toneVolume',.14),c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+cfg('click.duration',.13));o.start();o.stop(c.currentTime+.14);}catch(e){}
  }
  function playHover(){
    if(!ready||!cfg('hover.enabled',true))return;
    try{const c=C(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.type='sine';o.frequency.setValueAtTime(cfg('hover.pitch',1400),c.currentTime);o.frequency.exponentialRampToValueAtTime(cfg('hover.endPitch',900),c.currentTime+.035);g.gain.setValueAtTime(cfg('hover.volume',.025),c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+cfg('hover.duration',.04));o.start();o.stop(c.currentTime+.05);}catch(e){}
  }
  function playTab(){
    if(!ready||!cfg('tabSwitch.enabled',true))return;
    try{const c=C(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.type='sine';o.frequency.setValueAtTime(cfg('tabSwitch.startPitch',400),c.currentTime);o.frequency.exponentialRampToValueAtTime(cfg('tabSwitch.endPitch',900),c.currentTime+.12);g.gain.setValueAtTime(cfg('tabSwitch.volume',.09),c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+cfg('tabSwitch.duration',.16));o.start();o.stop(c.currentTime+.18);}catch(e){}
  }
  function playModalOpen(){
    if(!ready||!cfg('modalOpen.enabled',true))return;
    try{const c=C(),notes=cfg('modalOpen.notes',[500,750]),gap=cfg('modalOpen.noteGap',.08),vol=cfg('modalOpen.volume',.10);
    notes.forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.type='sine';o.frequency.setValueAtTime(f,c.currentTime+i*gap);g.gain.setValueAtTime(0,c.currentTime+i*gap);g.gain.linearRampToValueAtTime(vol,c.currentTime+i*gap+.01);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+i*gap+.18);o.start(c.currentTime+i*gap);o.stop(c.currentTime+i*gap+.2);});}catch(e){}
  }
  function playSuccess(){
    if(!ready||!cfg('success.enabled',true))return;
    try{const c=C(),notes=cfg('success.notes',[523,659,784,1047]),gap=cfg('success.noteGap',.08),vol=cfg('success.volume',.12);
    notes.forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.type='sine';o.frequency.setValueAtTime(f,c.currentTime+i*gap);g.gain.setValueAtTime(0,c.currentTime+i*gap);g.gain.linearRampToValueAtTime(vol,c.currentTime+i*gap+.01);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+i*gap+.28);o.start(c.currentTime+i*gap);o.stop(c.currentTime+i*gap+.3);});}catch(e){}
  }
  function playSwoosh(){
    if(!ready||!cfg('swoosh.enabled',true))return;
    try{const c=C(),sr=c.sampleRate,dur=cfg('swoosh.duration',.5),buf=c.createBuffer(1,sr*dur,sr),data=buf.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.sin((i/data.length)*Math.PI);
    const src=c.createBufferSource(),flt=c.createBiquadFilter(),g1=c.createGain();src.buffer=buf;flt.type='bandpass';flt.Q.value=.5;flt.frequency.setValueAtTime(100,c.currentTime);flt.frequency.exponentialRampToValueAtTime(5000,c.currentTime+dur*.9);g1.gain.setValueAtTime(cfg('swoosh.noiseVolume',.28),c.currentTime);g1.gain.exponentialRampToValueAtTime(.001,c.currentTime+dur);src.connect(flt);flt.connect(g1);g1.connect(c.destination);src.start();
    const o=c.createOscillator(),g2=c.createGain();o.connect(g2);g2.connect(c.destination);o.type='sine';o.frequency.setValueAtTime(cfg('swoosh.bassStart',60),c.currentTime);o.frequency.exponentialRampToValueAtTime(cfg('swoosh.bassEnd',350),c.currentTime+dur*.8);g2.gain.setValueAtTime(cfg('swoosh.bassVolume',.22),c.currentTime);g2.gain.exponentialRampToValueAtTime(.001,c.currentTime+dur);o.start();o.stop(c.currentTime+dur+.05);}catch(e){}
  }

  document.addEventListener('click',e=>{if(e.target.closest('button,a,.filter-btn,.c-opt,.work-card,.tab-btn'))playClick();},true);
  document.querySelectorAll('.btn-orange,.btn-primary,.nav__cta,.open-contact').forEach(el=>el.addEventListener('mouseenter',playHover));
  document.querySelectorAll('.tab-btn').forEach(el=>el.addEventListener('click',playTab));
  document.querySelectorAll('.open-contact').forEach(el=>el.addEventListener('click',()=>setTimeout(playModalOpen,50)));
  document.getElementById('cm-submit')?.addEventListener('click',()=>setTimeout(playSuccess,400));

  window.AWAKE.playSwoosh=playSwoosh;
  window.AWAKE.playSuccess=playSuccess;
  window.AWAKE.playModalOpen=playModalOpen;
};
