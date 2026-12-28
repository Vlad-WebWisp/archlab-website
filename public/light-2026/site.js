(() => {
 'use strict';
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 let motionChoice = null;
 try { motionChoice = localStorage.getItem('archlab-reduce-motion'); } catch {}
 const motionReduced = () => motionChoice === null ? reduced.matches : motionChoice === 'true';
 const motionButton = document.querySelector('#motion-toggle');
 function syncMotion() {
  document.documentElement.dataset.motion = motionReduced() ? 'reduced' : 'full';
  motionButton?.setAttribute('aria-pressed', String(motionReduced()));
 }
 syncMotion();
 motionButton?.addEventListener('click', () => {
  motionChoice = String(!motionReduced());
  try { localStorage.setItem('archlab-reduce-motion', motionChoice); } catch {}
  if (replayFrame) {cancelAnimationFrame(replayFrame); replayFrame = 0; hero?.classList.remove('hero-replaying');}
  syncMotion(); updateScroll();
 });
 const clamp = value => Math.max(0, Math.min(1, value));
 const hero = document.querySelector('.drawing-hero');
 const progressLine = document.createElement('div');
 progressLine.className = 'site-reading-line'; progressLine.setAttribute('aria-hidden', 'true'); document.body.append(progressLine);
 let scheduled = false, replayFrame = 0;
 function updateScroll() {
  scheduled = false;
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  progressLine.style.transform = `scaleX(${maxScroll > 0 ? clamp(scrollY / maxScroll) : 0})`;
  if (hero && !replayFrame) {
   const progress = motionReduced() ? 1 : .22 + clamp(scrollY / (innerHeight * .5)) * .78;
   hero.style.setProperty('--ink-progress', `${progress * 100}%`);
   hero.style.setProperty('--ink-offset', String(1 - progress));
  }
 }
 addEventListener('scroll', () => {
  if (replayFrame) { cancelAnimationFrame(replayFrame); replayFrame = 0; hero?.classList.remove('hero-replaying'); }
  if (!scheduled) { scheduled = true; requestAnimationFrame(updateScroll); }
 }, {passive:true});
 addEventListener('resize', updateScroll); reduced.addEventListener('change', () => {syncMotion();updateScroll();}); updateScroll();
 document.querySelector('#replay-drawing')?.addEventListener('click', () => {
  cancelAnimationFrame(replayFrame); replayFrame = 0;
  if (motionReduced()) { updateScroll(); return; }
  const start = performance.now(); hero.classList.add('hero-replaying');
  const draw = now => {
   const p = clamp((now - start) / 1200);
   hero.style.setProperty('--ink-progress', `${p * 100}%`); hero.style.setProperty('--ink-offset', String(1 - p));
   if (p < 1) replayFrame = requestAnimationFrame(draw);
   else { replayFrame = 0; hero.classList.remove('hero-replaying'); }
  }; replayFrame = requestAnimationFrame(draw);
 });
 document.documentElement.classList.add('ink-motion', 'motion-ready');
 const observer = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { entry.target.classList.add('is-drawn', 'entered'); observer.unobserve(entry.target); }
 }), {threshold:.12});
 document.querySelectorAll('.drawing-intro,.office-outline,.direction-layout,.office-process,.phase-diagram,.reveal').forEach(element => { element.dataset.enter = ''; observer.observe(element); });
 const workflowImage = document.querySelector('#workflow-image');
 const workflowCaption = document.querySelector('#workflow-caption');
 const stepCaptions = ['01 / Upload your starting image','02 / Set your design direction','03 / Compare with your sketch','04 / Prepare for client review'];
 const workflowObserver = new IntersectionObserver(entries => entries.forEach(entry => {
  if (!entry.isIntersecting || !workflowImage) return;
  const step = Number(entry.target.dataset.workflow);
  workflowImage.src = step < 2 ? '/brand-2026/assets/project-sketch.webp' : '/brand-2026/assets/project-render.webp';
  workflowImage.alt = step < 2 ? 'Original architectural sketch' : 'Corresponding concept visualization';
  workflowCaption.textContent = stepCaptions[step];
  document.querySelectorAll('[data-workflow]').forEach(item => item.classList.toggle('current-step', item === entry.target));
  document.querySelector('.workflow-track span').style.width = `${(step + 1) * 25}%`;
 }), {rootMargin:'-20% 0px -30% 0px',threshold:.25});
 document.querySelectorAll('[data-workflow]').forEach(element => workflowObserver.observe(element));
 const slider = document.querySelector('#compare-slider');
 const updateCompare = () => {
  document.querySelector('#compare-reveal').style.clipPath = `inset(0 ${100 - Number(slider.value)}% 0 0)`;
  document.querySelector('#compare-line').style.left = `${slider.value}%`;
 };
 slider?.addEventListener('input', updateCompare);
 const projects = {
  studio:{source:'/brand-2026/assets/project-sketch.webp',output:'/brand-2026/assets/project-render.webp',name:'Tall-window interior',caption:'Tall-window interior / Existing project sketch and visualization'},
  lounge:{source:'/light-2026/lounge-sketch.jpeg',output:'/light-2026/lounge-render.jpeg',name:'Living room',caption:'Living room / Existing marketing sketch and visualization'}
 };
 document.querySelectorAll('[data-project]').forEach(button => button.addEventListener('click', () => {
  const project = projects[button.dataset.project];
  document.querySelectorAll('[data-project]').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
  const source = document.querySelector('#compare-source'), output = document.querySelector('#compare-output');
  source.src = project.source; source.alt = `${project.name} input sketch`;
  output.src = project.output; output.alt = `${project.name} visualization`;
  document.querySelector('#compare-caption').textContent = project.caption;
  slider.value = '50'; updateCompare();
 }));
 const directions = {
  materials:{title:'Explore the material palette.',copy:'Choose the surfaces and finishes you want to test. Compare each result with the original design before sharing it.',spec:'Limestone / Timber / Board-formed concrete',path:'M35 125V55L200 20L395 55V125H35M200 20V125M35 55H395M75 55V125M115 55V125M155 55V125M240 55V125M280 55V125M320 55V125M360 55V125'},
  light:{title:'See the same idea in a different light.',copy:'Explore daylight, an overcast sky or an evening direction. Use the resulting image to discuss atmosphere with your client.',spec:'Daylight / Overcast / Evening',path:'M35 125H405M90 125V75H315V125M80 75L200 35L325 75M355 20V45M340 33H370M327 60L314 73M377 60L390 73M355 70V95'},
  review:{title:'Keep your judgment in the workflow.',copy:'Check the image against your original sketch. Review proportions, openings and materials before choosing what to present.',spec:'Original sketch / Generated image / Architect review',path:'M30 30H170V125H30ZM255 30H405V125H255ZM190 75H235M220 60L235 75L220 90M75 75L92 92L135 50M295 75L315 95L370 45'}
 };
 const tabs = [...document.querySelectorAll('[data-direction]')];
 function selectDirection(button) {
  const item = directions[button.dataset.direction];
  tabs.forEach(tab => { tab.setAttribute('aria-selected', String(tab === button)); tab.tabIndex = tab === button ? 0 : -1; });
  document.querySelector('#direction-title').textContent = item.title; document.querySelector('#direction-copy').textContent = item.copy; document.querySelector('#direction-spec').textContent = item.spec;
  document.querySelector('#direction-panel').setAttribute('aria-labelledby', button.id); document.querySelector('.direction-drawing path').setAttribute('d',item.path);
 }
 tabs.forEach((button,index) => {
  button.addEventListener('click', () => selectDirection(button));
  button.addEventListener('keydown', event => {
   let next;
   if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
   if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
   if (event.key === 'Home') next = 0;
   if (event.key === 'End') next = tabs.length - 1;
   if (next !== undefined) { event.preventDefault(); selectDirection(tabs[next]); tabs[next].focus(); }
  });
 });
 const dialog = document.querySelector('#project-dialog'); let opener;
 document.querySelectorAll('[data-enlarge]').forEach(button => button.addEventListener('click', () => {
  opener = button; document.querySelector('#dialog-sketch').src = button.dataset.input; document.querySelector('#dialog-render').src = button.dataset.enlarge; document.querySelector('#project-title').textContent = button.dataset.caption; dialog.showModal();
 }));
 document.querySelector('#close-project')?.addEventListener('click', () => dialog.close());
 dialog?.addEventListener('close', () => opener?.focus());
 dialog?.addEventListener('click', event => { const r = dialog.getBoundingClientRect(); if(event.target === dialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)) dialog.close(); });
 const menu = document.querySelector('.site-menu');
 menu?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {menu.open = false;}));
 document.addEventListener('keydown', event => { if(event.key === 'Escape' && menu?.open) {menu.open = false; menu.querySelector('summary').focus();} });
})();
