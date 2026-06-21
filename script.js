/*
  script.js
  Vanilla JS for GST Calculator: validation, formatting, animations
*/
(function(){
  // Utilities
  const $ = sel => document.querySelector(sel);
  const fmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits:2 });

  const amountEl = $('#amount');
  const gstRange = $('#gst');
  const gstNumber = $('#gstNumber');
  const calculateBtn = $('#calculate');
  const resetBtn = $('#reset');
  const gstAmountEl = $('#gstAmount');
  const totalAmountEl = $('#totalAmount');
  const cgstEl = $('#cgst');
  const sgstEl = $('#sgst');
  const amountError = $('#amountError');
  const successEl = $('#success');

  let statsAnimated = false;

  // Simple parser for numbers (accepts commas and spaces)
  function parseAmount(v){
    if(!v) return NaN;
    try{
      const cleaned = String(v).replace(/[,\s₹]/g,'');
      return parseFloat(cleaned);
    }catch(e){return NaN}
  }

  function formatCurrency(n){
    if(isNaN(n)) return '₹0.00';
    return fmt.format(n);
  }

  function setError(msg){
    amountError.textContent = msg || '';
  }

  // animate numbers from start to end
  function animateNumber(el, end, opts={duration:700, prefix:'', suffix:''}){
    const start = parseFloat(el.dataset.current || 0) || 0;
    const delta = end - start;
    const startTime = performance.now();
    function step(now){
      const t = Math.min(1, (now - startTime) / opts.duration);
      const eased = t<.5?4*t*t*t:1 - Math.pow(-2*t+2,3)/2; // smooth easing
      const val = start + delta * eased;
      el.textContent = opts.format ? opts.format(val) : (opts.prefix + Number(val).toLocaleString(undefined,{maximumFractionDigits:2}) + opts.suffix);
      if(t < 1) requestAnimationFrame(step); else el.dataset.current = end;
    }
    requestAnimationFrame(step);
  }

  // calculation
  function calculate(){
    setError('');
    const amt = parseAmount(amountEl.value);
    const gstRate = parseFloat(gstNumber.value) || parseFloat(gstRange.value) || 0;
    if(isNaN(amt) || amt <= 0){ setError('Please enter a valid amount (greater than 0).'); amountEl.focus(); return; }
    if(gstRate < 0){ setError('GST rate must be 0 or greater.'); return; }

    const gstAmt = +(amt * (gstRate/100));
    const total = +(amt + gstAmt);
    const half = +(gstAmt/2);

    // animate results
    animateNumber(gstAmountEl, gstAmt, {duration:900, format: (v)=>formatCurrency(v)});
    animateNumber(totalAmountEl, total, {duration:900, format: (v)=>formatCurrency(v)});
    animateNumber(cgstEl, half, {duration:900, format: (v)=>formatCurrency(v)});
    animateNumber(sgstEl, half, {duration:900, format: (v)=>formatCurrency(v)});

    // success micro interaction
    showSuccess();
    pulseCard();
  }

  function reset(){
    amountEl.value = '';
    gstRange.value = 18; gstNumber.value = 18;
    setError('');
    animateNumber(gstAmountEl, 0, {duration:400, format:(v)=>formatCurrency(0)});
    animateNumber(totalAmountEl, 0, {duration:400, format:(v)=>formatCurrency(0)});
    animateNumber(cgstEl, 0, {duration:400, format:(v)=>formatCurrency(0)});
    animateNumber(sgstEl, 0, {duration:400, format:(v)=>formatCurrency(0)});
  }

  // Success animation (confetti-lite)
  function showSuccess(){
    successEl.classList.add('show');
    successEl.setAttribute('aria-hidden','false');
    setTimeout(()=>{successEl.classList.remove('show');successEl.setAttribute('aria-hidden','true');},1600);
    // small confetti
    for(let i=0;i<10;i++){ createConfetti(i); }
  }

  function createConfetti(i){
    const el = document.createElement('div');
    el.className = 'particle';
    el.style.left = (20 + Math.random()*60) + '%';
    el.style.top = '20%';
    el.style.width = (6 + Math.random()*8) + 'px';
    el.style.height = el.style.width;
    el.style.background = i%2? 'linear-gradient(90deg,var(--accent1),var(--accent2))' : 'rgba(255,255,255,0.06)';
    document.body.appendChild(el);
    setTimeout(()=> el.remove(),2000);
  }

  function pulseCard(){
    const card = $('#calcCard');
    card.animate([{transform:'scale(1)'},{transform:'scale(1.02)'},{transform:'scale(1)'}],{duration:500,easing:'cubic-bezier(.2,.9,.2,1)'});
  }

  // Input events
  gstRange.addEventListener('input', ()=>{ gstNumber.value = gstRange.value; });
  gstNumber.addEventListener('input', ()=>{ gstRange.value = gstNumber.value; });

  // simple format-as-you-type for amount
  amountEl.addEventListener('input', (e)=>{
    const raw = e.target.value;
    const parsed = parseAmount(raw);
    if(isNaN(parsed)){
      setError('Numbers only. Use dot for decimals.');
      // allow user to continue typing
    }else{
      setError('');
    }
  });

  calculateBtn.addEventListener('click', calculate);
  resetBtn.addEventListener('click', reset);

  // keyboard: Enter triggers calculate when focused in form
  $('#gstForm').addEventListener('submit', (e)=>{ e.preventDefault(); calculate(); });

  // Stats animation on visible
  function animateStats(){
    if(statsAnimated) return; statsAnimated = true;
    document.querySelectorAll('.stat-value').forEach(el=>{
      const target = parseFloat(el.dataset.target) || 0;
      animateNumber(el, target, {duration:1200, format:(v)=>{
        if(target % 1 !== 0) return (Math.round(v*10)/10) + (el.textContent.includes('%')? '%' : '');
        return Math.round(v).toLocaleString();
      }});
    });
  }

  // observe when stats come into view
  const obs = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{ if(e.isIntersecting) animateStats(); });
  },{threshold:.2});
  obs.observe(document.querySelector('.stats'));

  // small performance-friendly particle layer (background)
  function spawnParticles(n=18){
    const container = document.querySelector('.particles');
    if(!container) return;
    const frag = document.createDocumentFragment();
    for(let i=0;i<n;i++){
      const d = document.createElement('span');
      d.className = 'particle';
      d.style.left = Math.random()*100 + '%';
      d.style.top = Math.random()*100 + '%';
      d.style.opacity = (0.02+Math.random()*0.12).toString();
      d.style.transform = `scale(${0.5 + Math.random()*1.4})`;
      frag.appendChild(d);
    }
    container.appendChild(frag);
  }
  spawnParticles(26);

  // accessibility: announce formatted value on blur
  amountEl.addEventListener('blur', ()=>{
    const v = parseAmount(amountEl.value);
    if(!isNaN(v)) amountEl.value = v.toLocaleString(undefined,{maximumFractionDigits:2});
  });

  // page load animation hooks
  window.addEventListener('load', ()=>{
    // animate initial stats slightly later
    setTimeout(()=>{ animateStats(); }, 500);
  });

})();
