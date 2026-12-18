(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const icon = key => '<svg class="icon" aria-hidden="true"><use href="#'+key+'"/></svg>';
  const plus = '<span class="round">'+icon('plus')+'</span>';
  const works = window.studioWorks, entries = window.studioJournal;
  const all = [...works, ...entries];
  const find = id => all.find(item => item.id === id);
  const image = n => {
    const x = (n < 6 ? n % 2 : 0) * 100;
    const y = (n < 6 ? Math.floor(n / 2) : n - 6) * 50;
    return '<span aria-hidden="true" class="art'+(n>=6?' reels':'')+'" style="--x:'+x+'%;--y:'+y+'%"></span>';
  };
  const link = el => '#read/'+el.id;
  const type = w => w.film ? 'AI 短剧' : 'AI 小说';
  const samples = new Set(['rewind','alley','stage','sunny']);
  const sampleURL = w => 'read/'+w.id+'.html';
  const card = w => '<a class="card" href="'+(samples.has(w.id)?sampleURL(w):link(w))+'" aria-label="'+(samples.has(w.id)?'试读':'打开')+type(w)+'《'+w.title+'》">'+image(w.art)+
    '<span class="badge">'+icon(w.film?'movie':'book')+type(w)+'</span>'+
    '<span class="caption"><span><strong>'+(w.short||w.title)+'</strong><small>'+w.genre+'<b></b>'+(samples.has(w.id)?'短篇试读':w.stage)+'</small></span>'+plus+'</span></a>';
  const row = e => '<a class="log" href="'+link(e)+'"><time datetime="'+e.date.replaceAll('.','-')+'">'+e.date+'</time><span class="tag">'+e.tag+'</span><strong>'+e.title+'</strong>'+plus+'</a>';
  $('#items').innerHTML = works.map(card).join('');
  $('#logs').innerHTML = entries.map(row).join('');
  const workNodes = $$('.card'), logNodes = $$('.log');
  const workMore = $('#allWorks'), logMore = $('#allLogs');
  let filter = 'all', extended = false, older = false;
  const expand = (btn, isOpen, label) => {
    btn.setAttribute('aria-expanded', String(isOpen));
    btn.innerHTML = (isOpen?'收起':label) + icon('down');
  };
  function refreshWorks() {
    const visible = works.filter(w => filter === 'all' || (w.film ? 'film':'book') === filter);
    workNodes.forEach((node,i) => {
      const position = visible.indexOf(works[i]);
      node.hidden = position < 0 || (!extended && position >= 6);
    });
    workMore.hidden = visible.length <= 6;
    expand(workMore,extended,'查看全部 '+visible.length+' 部作品');
    $('#filterReport').textContent = '共 '+visible.length+' 部作品，已显示 '+workNodes.filter(n=>!n.hidden).length+' 部';
  }
  $$('.filters button').forEach(btn => btn.onclick = () => {
    if (filter === btn.dataset.filter) return;
    filter = btn.dataset.filter;
    $$('.filters button').forEach(el => el.setAttribute('aria-pressed', String(el===btn)));
    extended = filter !== 'all';
    refreshWorks();
    workMore.hidden = filter !== 'all' || works.length <= 6;
  });
  workMore.onclick = () => {
    extended = !extended;
    refreshWorks();
    if (extended) workNodes[6].focus({preventScroll:true});
    else workMore.scrollIntoView({block:'center'});
  };
  function refreshLogs() {
    logNodes.forEach((node,i) => node.hidden = !older && i>=4);
    expand(logMore,older,'更早的日志');
    logMore.hidden = entries.length<=4;
  }
  logMore.onclick = () => {
    older = !older;
    refreshLogs();
    if (older) logNodes[4].focus({preventScroll:true});
    else logMore.scrollIntoView({block:'center'});
  };
  refreshWorks(); refreshLogs();

  const menu = $('.menu'), nav = $('#nav'), reader = $('#reader');
  function showMenu(open) {
    nav.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'收起导航':'展开导航');
  }
  menu.onclick = () => showMenu(!nav.classList.contains('open'));
  document.addEventListener('click', e => {if (!menu.contains(e.target)) showMenu(false)});
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && nav.classList.contains('open')) {showMenu(false);menu.focus()}
  });
  const navigation = $$('nav a[href^="#"]');
  const sections = navigation.map(a=>$(a.hash));
  let last = -1;
  function updateNav(){
    const current = window.innerHeight + scrollY >= document.documentElement.scrollHeight-4
      ? sections.length-1 : sections.reduce((a,s,i)=>s.getBoundingClientRect().top<=innerHeight*.28?i:a,0);
    if(current===last) return;
    last=current;
    navigation.forEach((el,i)=> {
      if(i===current) el.setAttribute('aria-current','location'); else el.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll',updateNav,{passive:true});
  window.addEventListener('resize',()=>{ updateNav(); if(innerWidth>700)showMenu(false) });
  updateNav();

  // 每一篇试读和手记都有独立的链接，关闭后回到原来的位置。
  const defaultTitle = document.title;
  let opener = null;
  function showReader(item) {
    const work = item.art !== undefined;
    const meta = work ? [type(item),item.type,item.stage] : [item.date,item.tag];
    const connections = work ? entries.filter(e=>e.work===item.id) : [find(item.work)].filter(Boolean);
    if(item.id==='sunny') connections.push(find('rain'));
    if(item.id==='rain') connections.push(find('sunny'));
    if(item.id==='shots') connections.push(find('star'));
    const refs = connections.map(c=>'<a href="'+link(c)+'">'+(c.date?'读日志 · '+c.title:'看作品 · '+c.title)+'</a>').join('');
    $('#page').innerHTML =
      (work?image(item.art):'')+'<article class="copy"><p class="meta">'+meta.join('　·　')+'</p>'+
      '<h2 id="readerTitle">'+item.title+'</h2><p class="lead">'+item.intro+'</p>'+
      (samples.has(item.id)?'<a class="pill primary sample-link" href="'+sampleURL(item)+'">'+icon('book')+'阅读短篇节选</a>':'')+
      item.sections.map(([heading,p])=>'<h3>'+heading+'</h3><p>'+p+'</p>').join('')+
      (refs?'<aside><span>接着读</span>'+refs+'</aside>':'')+'</article>';
    document.title = item.title+' · 露闪AI工作室';
    if(!reader.open) reader.showModal();
    reader.scrollTop = 0;
    $('.close').focus({preventScroll:true});
  }
  function route() {
    const found = location.hash.startsWith('#read/') && find(location.hash.slice(6));
    if (found) {showReader(found);return}
    if(reader.open) reader.close();
    document.title=defaultTitle;
    if(opener?.isConnected) opener.focus({preventScroll:true});
    opener=null;
    updateNav();
  }
  document.addEventListener('click',e=>{
    const a = e.target.closest('a[href^="#read/"]');
    if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    if (reader.open) history.replaceState(history.state,'',a.hash);
    else {opener=a;history.pushState({fromList:true},'',a.hash)}
    route();
  });
  function dismiss() {
    if(history.state?.fromList) history.back();
    else {
      const item = find(location.hash.slice(6));
      const target = item?.date?'#journal-list':'#works';
      history.replaceState(null,'',target);
      route(); $(target).scrollIntoView();
    }
  }
  reader.addEventListener('cancel',e=>{e.preventDefault(); dismiss()});
  $('.close').onclick = dismiss;
  reader.onclick = e => {
    if (e.target !== reader) return;
    const box=reader.getBoundingClientRect();
    if(e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) dismiss();
  };
  window.addEventListener('hashchange',route);
  route();

  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    let seed=32;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    for (let i=0;i<74;i++){
      const star=document.createElement('i');
      const size=rand()*1.5+.5;
      star.style.cssText='left:'+rand()*92+'%;top:'+rand()*74+'%;width:'+size+'px;height:'+size+'px;animation-delay:-'+rand()*10+'s;animation-duration:'+(rand()*3+2)+'s';
      $('#sky').append(star);
    }
  }
})();
