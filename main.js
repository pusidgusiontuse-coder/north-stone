'use strict';

const motionAllowed = matchMedia('(prefers-reduced-motion: no-preference)');

if (motionAllowed.matches && 'IntersectionObserver' in window) {
  const covers = document.querySelectorAll('.project .cover, .contact-panel');
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.replace('is-waiting', 'is-revealing');
      reveal.unobserve(entry.target);
    }
  }, { threshold: .12 });

  for (const cover of covers) {
    if (cover.getBoundingClientRect().top < window.innerHeight) continue;
    cover.classList.add('is-waiting');
    reveal.observe(cover);
  }

  motionAllowed.addEventListener('change', () => {
    if (motionAllowed.matches) return;
    reveal.disconnect();
    covers.forEach((cover) => cover.classList.remove('is-waiting', 'is-revealing'));
  });
}

for(const exhibit of document.querySelectorAll('.exhibit')){
 const setMode=mode=>{
   exhibit.dataset.mode=mode;
   for(const choice of exhibit.querySelectorAll('[data-mode-choice]'))choice.setAttribute('aria-pressed',mode===choice.dataset.modeChoice)
 };
 exhibit.querySelector('.mode').addEventListener('click',e=>{
   const button=e.target.closest('button');
   if(button)setMode(button.dataset.modeChoice)
 });
 let frame=0,last;
 const track=()=>{
   frame=0;const r=exhibit.getBoundingClientRect();
   const x=(last.clientX-r.left)/r.width-.5,y=(last.clientY-r.top)/r.height-.5;
   exhibit.style.setProperty('--tilt-x',(-y*9)+'deg');
   exhibit.style.setProperty('--tilt-y',(x*12)+'deg');
   exhibit.style.setProperty('--offset-x',x*4+'%');
   exhibit.style.setProperty('--offset-y',y*5+'%');
 };
 exhibit.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||!motionAllowed.matches)return;
  last=e;if(!frame)frame=requestAnimationFrame(track)
 });
 exhibit.addEventListener('pointerleave',()=>{
  cancelAnimationFrame(frame);frame=0;
  for(const name of ['tilt-x','tilt-y','offset-x','offset-y'])exhibit.style.removeProperty('--'+name)
 })
}
