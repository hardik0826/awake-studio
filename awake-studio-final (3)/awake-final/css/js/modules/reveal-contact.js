/* ════════════════════════════════════════════════════════════════
   js/modules/reveal-contact.js
   Scroll Reveals + Counters + Email Contact Modal
   ════════════════════════════════════════════════════════════════ */
window.AWAKE = window.AWAKE || {};

/* ── SCROLL REVEALS ────────────────────────────────────────── */
window.AWAKE.initReveal = function() {
  gsap.utils.toArray('.reveal-up').forEach((el, i) => {
    gsap.fromTo(el, { opacity:0, y:50 }, {
      opacity:1, y:0, duration:.8, ease:'power3.out',
      delay:(i%3)*.07,
      scrollTrigger:{ trigger:el, start:'top 88%', toggleActions:'play none none none' }
    });
  });
  gsap.utils.toArray('.reveal-left').forEach((el, i) => {
    gsap.fromTo(el, { opacity:0, x:-50 }, {
      opacity:1, x:0, duration:.8, ease:'power3.out', delay:i*.1,
      scrollTrigger:{ trigger:el, start:'top 85%', toggleActions:'play none none none' }
    });
  });
  ScrollTrigger.create({
    trigger:'.work-grid', start:'top 80%', once:true,
    onEnter:()=>gsap.fromTo('.work-card',{opacity:0,y:40},{opacity:1,y:0,duration:.6,ease:'power3.out',stagger:.1})
  });
  ScrollTrigger.create({
    trigger:'.testi-grid', start:'top 80%', once:true,
    onEnter:()=>gsap.fromTo('.testi-card',{opacity:0,y:30},{opacity:1,y:0,duration:.7,ease:'power3.out',stagger:.15})
  });
  gsap.to('.about__bg-word',{
    yPercent:-20, ease:'none',
    scrollTrigger:{ trigger:'.about', start:'top bottom', end:'bottom top', scrub:true }
  });
  gsap.to('.cta-glow',{
    scale:1.4, opacity:.9, ease:'none',
    scrollTrigger:{ trigger:'.cta-section', start:'top bottom', end:'center center', scrub:true }
  });
  if(typeof SplitType !== 'undefined') {
    document.querySelectorAll('.sec-title').forEach(el => {
      const split = new SplitType(el, { types:'chars' });
      gsap.from(split.chars, {
        opacity:0, y:30, duration:.5, ease:'power3.out', stagger:.025,
        scrollTrigger:{ trigger:el, start:'top 85%', toggleActions:'play none none none' }
      });
    });
  }
};

/* ── COUNTERS ──────────────────────────────────────────────── */
window.AWAKE.initCounters = function() {
  document.querySelectorAll('.sb-num[data-count]').forEach(el => {
    const target = parseInt(el.dataset.count);
    ScrollTrigger.create({
      trigger:el, start:'top 80%', once:true,
      onEnter:()=> gsap.to({ val:0 }, {
        val:target, duration:2, ease:'power2.out',
        onUpdate: function() {
          el.textContent = Math.round(this.targets()[0].val);
          if(window.AWAKE.playCounterTick) window.AWAKE.playCounterTick();
        }
      })
    });
  });
};

/* ════════════════════════════════════════════════════════════════
   EMAIL CONTACT MODAL
   Multi-step form → Professional Gmail email generate karta hai
   Details fill karo → Gmail khulta hai → Send karo

   FLOW:
   Step 1 → Service select karo
   Step 2 → Budget select karo
   Step 3 → Details bharo (name, phone, email, message)
   Step 4 → Email preview dikhta hai + Gmail button
   ════════════════════════════════════════════════════════════════ */
window.AWAKE.initContactModal = function() {
  const modal   = document.getElementById('contact-modal');
  if(!modal) return;

  const backdrop = modal.querySelector('.modal-backdrop');
  const closeBtn = document.getElementById('contact-close');
  const progBar  = document.getElementById('modal-prog');

  const steps = [
    document.getElementById('cm-step-1'),
    document.getElementById('cm-step-2'),
    document.getElementById('cm-step-3'),
    document.getElementById('cm-step-4'),
  ];

  let currentStep = 0;
  let formData = { service:'', budget:'', name:'', phone:'', email:'', message:'' };
  const progress = ['0%','33%','66%','100%'];

  function showStep(idx) {
    steps.forEach(s => s && s.classList.remove('active'));
    if(steps[idx]) steps[idx].classList.add('active');
    if(progBar) progBar.style.width = progress[idx];
    currentStep = idx;
  }

  function openModal() {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    showStep(0);
    modal.querySelectorAll('.c-opt').forEach(o => o.classList.remove('selected'));
    formData = { service:'', budget:'', name:'', phone:'', email:'', message:'' };
  }

  function closeModal() {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  // Open on all "Get Started" / "Start Project" buttons
  document.querySelectorAll('.open-contact').forEach(btn => {
    btn.addEventListener('click', openModal);
  });

  if(closeBtn)  closeBtn.addEventListener('click', closeModal);
  if(backdrop)  backdrop.addEventListener('click', closeModal);
  document.addEventListener('keydown', e => { if(e.key==='Escape') closeModal(); });

  /* ── STEP 1: Service ───────────────────────────────────────── */
  document.querySelectorAll('#cm-step-1 .c-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('#cm-step-1 .c-opt').forEach(o=>o.classList.remove('selected'));
      opt.classList.add('selected');
      formData.service = opt.dataset.val;
      setTimeout(() => showStep(1), 280);
    });
  });

  /* ── STEP 2: Budget ────────────────────────────────────────── */
  document.querySelectorAll('#cm-step-2 .c-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('#cm-step-2 .c-opt').forEach(o=>o.classList.remove('selected'));
      opt.classList.add('selected');
      formData.budget = opt.dataset.val;
      setTimeout(() => showStep(2), 280);
    });
  });

  /* ── STEP 3: Contact Form Submit ───────────────────────────── */
  document.getElementById('cm-submit')?.addEventListener('click', () => {
    const name  = document.getElementById('cm-name')?.value.trim();
    const phone = document.getElementById('cm-phone')?.value.trim();
    const email = document.getElementById('cm-email')?.value.trim();
    const msg   = document.getElementById('cm-msg')?.value.trim();

    if(!name) { alert('Apna naam daalo!'); return; }
    if(!phone) { alert('Phone number daalo!'); return; }

    formData = { ...formData, name, phone, email:email||'', message:msg||'' };

    // Generate professional email
    buildEmailPreview();
    showStep(3);
  });

  /* ── BUILD PROFESSIONAL EMAIL ──────────────────────────────── */
  function buildEmailPreview() {
    const s   = window.AWAKE_SETTINGS || {};
    const to  = s.ownerEmail || 'your@gmail.com';
    const now = new Date().toLocaleDateString('en-IN', { day:'2-digit', month:'long', year:'numeric' });

    const subject = `New Project Inquiry — ${formData.service} | ${formData.name}`;

    const body =
`Hello Awake Studio Team,

I hope this message finds you well. I am reaching out to inquire about your services.

─────────────────────────────────────
  CLIENT DETAILS
─────────────────────────────────────
Name      : ${formData.name}
Phone     : ${formData.phone}
Email     : ${formData.email || 'Not provided'}
Date      : ${now}

─────────────────────────────────────
  PROJECT REQUIREMENTS
─────────────────────────────────────
Service   : ${formData.service}
Budget    : ${formData.budget}

Additional Details:
${formData.message || 'No additional details provided.'}

─────────────────────────────────────

I look forward to hearing from you at your earliest convenience.

Best regards,
${formData.name}
${formData.phone}`;

    // Show preview
    const preview = document.getElementById('email-preview-box');
    if(preview) {
      preview.innerHTML =
        `<strong>To:</strong> ${to}<br>` +
        `<strong>Subject:</strong> ${subject}<br><br>` +
        body.replace(/\n/g,'<br>');
    }

    // Set Gmail button
    const gmailBtn = document.getElementById('cm-gmail-btn');
    if(gmailBtn) {
      const mailtoLink = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      gmailBtn.href = mailtoLink;

      // Success name
      const nameEl = document.getElementById('cm-success-name');
      if(nameEl) nameEl.textContent = `Shukriya, ${formData.name}! 🎉`;
    }
  }

  /* ── COPY EMAIL TEXT ───────────────────────────────────────── */
  document.getElementById('cm-copy-btn')?.addEventListener('click', () => {
    const preview = document.getElementById('email-preview-box');
    if(preview) {
      const text = preview.innerText;
      navigator.clipboard.writeText(text).then(() => {
        const btn = document.getElementById('cm-copy-btn');
        if(btn) { btn.textContent = 'Copied! ✅'; setTimeout(()=>{ btn.textContent='Copy Email Text'; }, 2000); }
      });
    }
  });

  /* ── BACK BUTTONS ──────────────────────────────────────────── */
  document.getElementById('cm-back-2')?.addEventListener('click', () => showStep(0));
  document.getElementById('cm-back-3')?.addEventListener('click', () => showStep(1));
};
