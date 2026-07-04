/* ════════════════════════════════════════════════════════════════
   js/modules/nav-work.js
   Nav + Hero animations + Tabs + Portfolio + Video Modal + Glitch
   ════════════════════════════════════════════════════════════════ */
window.AWAKE = window.AWAKE || {};

/* ── NAV ──────────────────────────────────────────────────── */
window.AWAKE.initNav = function(){
  const nav=document.getElementById('main-nav'),ham=document.getElementById('hamburger'),menu=document.getElementById('mobile-menu');
  if(!nav)return;
  window.addEventListener('scroll',()=>nav.classList.toggle('scrolled',window.scrollY>80));
  if(ham&&menu){
    let open=false;
    ham.addEventListener('click',()=>{open=!open;ham.classList.toggle('open',open);menu.classList.toggle('open',open);document.body.style.overflow=open?'hidden':'';});
    document.querySelectorAll('.mob-link').forEach(l=>l.addEventListener('click',()=>{open=false;ham.classList.remove('open');menu.classList.remove('open');document.body.style.overflow='';}));
  }
  document.querySelectorAll('a[href^="#"]').forEach(a=>{
    a.addEventListener('click',e=>{const t=document.querySelector(a.getAttribute('href'));if(t){e.preventDefault();t.scrollIntoView({behavior:'smooth'});}});
  });
  // Apply settings to HTML
  const s=window.AWAKE_SETTINGS||{};
  if(s.email){
    document.querySelectorAll('.dynamic-email').forEach(el=>{el.href='mailto:'+s.email;el.textContent=s.email;});
  }
  if(s.social){
    ['instagram','youtube','linkedin','behance'].forEach(k=>{
      const el=document.getElementById('social-'+k);
      if(el&&s.social[k]){el.href=s.social[k];el.target='_blank';}
    });
  }
};

/* ── HERO ─────────────────────────────────────────────────── */
window.AWAKE.initHero = function(){
  const tl=gsap.timeline({defaults:{ease:'power4.out'}});
  tl.to('.title-line .line-inner',{y:'0%',duration:1.1,stagger:.12})
    .to('.hero__eyebrow',{opacity:1,duration:.6},'-.5')
    .to('.hero__sub',{opacity:1,duration:.6},'-.4')
    .to('.hero__actions',{opacity:1,duration:.5},'-.3')
    .to('.hero__stats',{opacity:1,duration:.6},'-.4')
    .to('.hero__scroll',{opacity:1,duration:.5},'-.3');
  if(window.AWAKE.playSwoosh)window.AWAKE.playSwoosh();

  // Mouse parallax on hero content
  if(!('ontouchstart' in window)){
    const c=document.querySelector('.hero__content');
    if(c)document.addEventListener('mousemove',e=>{
      gsap.to(c,{x:(e.clientX/window.innerWidth-.5)*10,y:(e.clientY/window.innerHeight-.5)*6,duration:.8,ease:'power2.out'});
    });
  }
  // Timeline bar
  const prog=document.querySelector('.tl-progress');
  if(prog)gsap.to(prog,{width:'80%',duration:4,ease:'none',repeat:-1,yoyo:true});
  // Reel items float
  document.querySelectorAll('.reel-item').forEach((el,i)=>{
    gsap.to(el,{y:-5,duration:.8+i*.1,ease:'power1.inOut',yoyo:true,repeat:-1,delay:i*.2});
  });
};

/* ── TABS ─────────────────────────────────────────────────── */
window.AWAKE.initTabs = function(){
  const btns=document.querySelectorAll('.tab-btn'),panels=document.querySelectorAll('.tab-panel');
  if(!btns.length)return;
  btns.forEach(btn=>btn.addEventListener('click',()=>{
    btns.forEach(b=>b.classList.remove('active'));panels.forEach(p=>p.classList.remove('active'));
    btn.classList.add('active');
    const panel=document.querySelector(`.tab-panel[data-panel="${btn.dataset.tab}"]`);
    if(panel)panel.classList.add('active');
  }));
};

/* ── WORK: Filter + Tilt + Video Modal + Glitch ─────────── */
window.AWAKE.initWork = function(){

  /* Filter */
  const fBtns=document.querySelectorAll('.filter-btn'),cards=document.querySelectorAll('.work-card');
  fBtns.forEach(btn=>btn.addEventListener('click',()=>{
    fBtns.forEach(b=>b.classList.remove('active'));btn.classList.add('active');
    const f=btn.dataset.filter;
    cards.forEach(card=>{
      const match=f==='all'||card.dataset.cat===f;
      if(match){card.classList.remove('hidden');gsap.fromTo(card,{opacity:0,y:20},{opacity:1,y:0,duration:.4,ease:'power2.out'});}
      else gsap.to(card,{opacity:0,y:-10,duration:.3,ease:'power2.in',onComplete:()=>card.classList.add('hidden')});
    });
  }));

  /* 3D Tilt */
  if(!('ontouchstart' in window)){
    cards.forEach(card=>{
      card.addEventListener('mousemove',e=>{
        const r=card.getBoundingClientRect();
        gsap.to(card,{rotateX:-((e.clientY-r.top-r.height/2)/r.height)*7,rotateY:((e.clientX-r.left-r.width/2)/r.width)*7,transformPerspective:800,duration:.3,ease:'power2.out'});
      });
      card.addEventListener('mouseleave',()=>gsap.to(card,{rotateX:0,rotateY:0,duration:.6,ease:'elastic.out(1,.4)'}));
    });
  }

  /* Video Modal */
  const vModal=document.getElementById('video-modal'),vIframe=document.getElementById('video-iframe'),vClose=document.getElementById('video-close'),vBackdrop=vModal?.querySelector('.modal-backdrop');
  function openVideo(url){
    const embed=window.AWAKE_getEmbedUrl?window.AWAKE_getEmbedUrl(url):null;
    if(!embed){alert('Video link abhi set nahi hai. js/config/videos.js mein daalo!');return;}
    if(vIframe)vIframe.src=embed;
    if(vModal)vModal.classList.add('open');
    document.body.style.overflow='hidden';
  }
  function closeVideo(){
    if(vModal)vModal.classList.remove('open');
    if(vIframe)setTimeout(()=>{vIframe.src='';},300);
    document.body.style.overflow='';
  }
  cards.forEach(card=>{
    const vidIdx=card.dataset.vid;
    card.querySelector('.wc-thumb')?.addEventListener('click',()=>{
      if(vidIdx!==undefined&&window.AWAKE_VIDEOS){
        const v=window.AWAKE_VIDEOS.portfolio[parseInt(vidIdx)];
        if(v)openVideo(v.url);
      }
    });
  });
  document.getElementById('reel-btn')?.addEventListener('click',()=>{
    if(window.AWAKE_VIDEOS)openVideo(window.AWAKE_VIDEOS.showreel);
  });
  if(vClose)vClose.addEventListener('click',closeVideo);
  if(vBackdrop)vBackdrop.addEventListener('click',closeVideo);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeVideo();});

  /* AWAKE Glitch */
  const awakeEl=document.querySelector('.about__bg-word');
  if(awakeEl){
    const orig='AWAKE',chars='!@#$%&*<>[]{}|/\\?';
    function glitch(){
      let c=0;const iv=setInterval(()=>{
        awakeEl.textContent=orig.split('').map(ch=>Math.random()<.35?chars[Math.floor(Math.random()*chars.length)]:ch).join('');
        if(++c>8){clearInterval(iv);awakeEl.textContent=orig;}
      },70);
    }
    ScrollTrigger.create({trigger:'.about',start:'top 65%',onEnter:glitch,onLeaveBack:glitch});
    setInterval(()=>{if(Math.random()<.4)glitch();},4500);
  }
};
