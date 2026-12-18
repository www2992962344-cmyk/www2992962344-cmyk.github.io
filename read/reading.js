window.mountReading = function (listen) {
  const passage = document.getElementById('passage');
  const size = document.getElementById('size');
  const progress = document.getElementById('progress');
  function update() {
    const rect = passage.getBoundingClientRect();
    const fraction = (window.innerHeight - rect.top) / rect.height;
    progress.style.transform = 'scaleX(' + Math.max(0, Math.min(1, fraction)) + ')';
  }
  function setSize(large) {
    passage.classList.toggle('large',large);
    size.setAttribute('aria-pressed', String(large));
    size.setAttribute('aria-label',large?'恢复默认字号':'放大字号');
    size.title = size.getAttribute('aria-label');
    update();
  }
  size.hidden = false;
  try {setSize(localStorage.getItem('lushan-text') === 'large')} catch {setSize(false)}
  size.addEventListener('click', () => {
    const current = [...passage.children].find(p=>p.getBoundingClientRect().bottom > 70);
    const before = current?.getBoundingClientRect().top;
    const large = !passage.classList.contains('large');
    setSize(large);
    if (current && before<innerHeight && scrollY>180) {
      window.scrollBy({top:current.getBoundingClientRect().top-before, behavior:'instant'});
    }
    try {localStorage.setItem('lushan-text',large?'large':'normal')} catch {}
  });
  listen(window, 'scroll',update,{passive:true});
  listen(window, 'resize',update);
  listen(window, 'pageshow',update);
};
