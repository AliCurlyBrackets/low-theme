'use strict';
// Approved contact information goes here. Leave empty for local draft mode.
const office = { email: '', phone: '', whatsapp: '', map: '' };
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Wait for real page resources, with an upper bound for slower devices.
function preload() {
  const html = document.documentElement;
  if (reduced.matches) return;
  const loaded = new Promise(resolve => {
    if (document.readyState === 'complete') resolve();
    else window.addEventListener('load', resolve, {once: true});
  });
  const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
  Promise.race([Promise.all([loaded, document.fonts.ready, wait(Math.max(0,640-performance.now()))]),wait(1550)])
    .then(() => {
      html.classList.add('ready');
      setTimeout(() => html.classList.remove('loading','ready'),380);
    });
  window.addEventListener('pageshow', event => {
    if (event.persisted) html.classList.remove('loading','ready');
  });
}
preload();

const menu = $('#navigation');
const toggle = $('#toggle');
function setMenu(open) {
  menu.classList.toggle('open',open);
  toggle.setAttribute('aria-expanded',String(open));
}
toggle.onclick = () => setMenu(!menu.classList.contains('open'));
document.addEventListener('click',e => {if (!toggle.contains(e.target)) setMenu(false)});
document.addEventListener('keydown',e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); toggle.focus() }
});
const up = $('.up');
const updateScroll = () => up.hidden = window.scrollY < 450;
window.addEventListener('scroll',updateScroll,{passive:true});
up.onclick = () => window.scrollTo(0,0);
updateScroll();

// Filters work on static article cards. URLs retain the current results page.
function journal(){
  const form = $('.search form');
  const input = form.elements.q;
  const all = $$('.results .post');
  const feature = all[0];
  const grid = $('#articles');
  const filters = $$('[data-filter]');
  const pages = $('#pages');
  const perPage = 4;
  const normalize = text => text.trim().toLowerCase().normalize('NFKD')
    .replace(/[\u0640\u064b-\u065f]/g,'').replace(/ى/g,'ي').replace(/ة/g,'ه');
  let cat='', page=1;
  function read(){
    const params = new URLSearchParams(location.search);
    input.value=params.get('q') || '';
    cat=filters.slice(1).some(a=>a.dataset.filter===params.get('cat')) ? params.get('cat') : '';
    page=parseInt(params.get('page'),10)||1;
    render();
  }
  function save(mode){
    const url = new URL(location.href);
    url.search='';
    if(cat) url.searchParams.set('cat',cat);
    if(input.value.trim()) url.searchParams.set('q',input.value.trim());
    if(page>1) url.searchParams.set('page',page);
    try {history[mode+'State']({},'',url)} catch { /* file URLs on restricted browsers */ }
  }
  function render(){
    const term=normalize(input.value);
    filters.forEach((a,i)=>{
      const active = (i ? a.dataset.filter : '')===cat;
      a.classList.toggle('active',active);
      if(active) a.setAttribute('aria-current','true'); else a.removeAttribute('aria-current');
    });
    const filtering=!!(cat||term);
    // The featured story also participates in search and category results.
    if(filtering && !grid.contains(feature)) grid.prepend(feature);
    if(!filtering && grid.contains(feature)) $('.results').prepend(feature);
    feature.classList.toggle('featured',!filtering);
    $('.ribbon').hidden=filtering;
    const matches=all.filter(card => (filtering || card!==feature) &&
      (!cat || card.dataset.cat===cat) && normalize(card.textContent).includes(term));
    const total=Math.ceil(matches.length/perPage);
    page=Math.max(1,Math.min(page,total));
    const slice=matches.slice((page-1)*perPage,page*perPage);
    all.forEach(card=>{
      card.hidden=!(slice.includes(card) || (card===feature && !filtering && page===1));
    });
    $('#list-title').textContent=term?'نتائج البحث':cat||'أحدث المقالات';
    $('#count').textContent='عدد المقالات · '+(matches.length+(filtering?0:1)).toLocaleString('ar-EG');
    $('#empty').hidden=matches.length>0;
    pages.replaceChildren();
    if(total>1) for(let n=1;n<=total;n++){
      const button=document.createElement('button');
      button.textContent=n.toLocaleString('ar-EG');
      button.setAttribute('aria-label','الصفحة '+n);
      if(page===n) button.setAttribute('aria-current','page');
      button.onclick=()=>{
        page=n;render();save('push');
        $('.result-bar').scrollIntoView({block:'start'});
      };
      pages.append(button);
    }
    window.dispatchEvent(new Event('scroll'));
  }
  filters.forEach((a,i)=>a.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey) return;
    e.preventDefault();
    cat=i?a.dataset.filter:'';
    if(!i) input.value='';
    page=1;render();save('push');
  });
  input.oninput=()=>{page=1;render();save('replace')};
  form.onsubmit=e=>{e.preventDefault();page=1;render();save('replace');$('#reading').scrollIntoView()};
  window.addEventListener('popstate',read);
  read();
}
if($('#articles')) journal();

async function copy(text,output) {
  try {
    await navigator.clipboard.writeText(text);
    output.textContent='تم النسخ.';
  } catch {
    const field=document.createElement('textarea');
    field.readOnly=true;field.value=text;field.rows=4;
    output.replaceChildren('انسخ النص التالي',field);
    field.select();
  }
}
if($('.share')) $('.share').onclick=async()=>{
  const url=location.href.split('#')[0], out=$('.copied');
  if(location.protocol==='file:'){
    out.textContent='هذه نسخة محلية. اسم ملف المقال هو '+url.split('/').pop();
    return;
  }
  if(navigator.share){
    try{await navigator.share({title:document.title,url});return}
    catch(e){if(e.name==='AbortError')return}
  }
  copy(url,out);
};

function addLink(container,label,href) {
  const a=document.createElement('a');
  a.textContent=label;a.href=href;container.append(a);
}
if($('.request')){
  const select=$('.request select');
  const service=new URLSearchParams(location.search).get('service');
  if([...select.options].some(item=>item.value===service)) select.value=service;
  const box=$('#channels');
  if(office.phone) addLink(box,office.phone,'tel:'+office.phone.replace(/\s/g,''));
  if(office.email) addLink(box,office.email,'mailto:'+office.email);
  if(office.whatsapp) addLink(box,'واتساب','https://wa.me/'+office.whatsapp);
  if(office.map) addLink(box,'عرض الموقع على الخريطة',office.map);
  $('#demo').hidden=!!(office.email || office.whatsapp);
}
$$('form.draft').forEach(form=>{
  form.onsubmit=e=>{
    e.preventDefault();
    const data=new FormData(form);
    const request=form.classList.contains('request');
    const subject=request?'طلب استشارة قانونية':'طلب الاشتراك في النشرة';
    const lines=request?[subject,form.querySelector('select').selectedOptions[0].textContent,
      data.get('name'),data.get('phone'),data.get('email'),data.get('message')]:[subject,data.get('email')];
    const text=lines.filter(Boolean).join('\n');
    const out=form.querySelector('output');
    const preview=document.createElement('textarea');
    preview.value=text;preview.readOnly=true;preview.rows=request?6:2;
    const btn=document.createElement('button');
    btn.type='button';btn.className='btn';btn.textContent='نسخ الطلب';
    const note=document.createElement('span');
    btn.onclick=()=>copy(text,note);
    out.replaceChildren('مسودة محلية. لم يتم إرسال أي بيانات.',preview,btn,note);
    if(office.email) addLink(out,'فتح تطبيق البريد','mailto:'+office.email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(text));
    if(office.whatsapp && request) addLink(out,'متابعة في واتساب','https://wa.me/'+office.whatsapp+'?text='+encodeURIComponent(text));
  };
  form.oninput=()=>form.querySelector('output').replaceChildren();
});

// Apply WOW.js to content blocks rather than hiding the whole long document.
function motion(){
  if(reduced.matches || !window.WOW) return;
  const nodes=$$('.hero-text,.trust .wrap,.split>div,.heading,.section>.row,.section>.wrap>.row,.service,.post,.steps>div,.values>div,.box,.result-bar,.cta .wrap,.detail>div,.faq>*,.story>img,.story-body>*,.related>h2,.foot>div,.copyright');
  nodes.forEach(node=>{
    node.classList.add('wow');
    if(node.closest('.hero'))node.dataset.wowDelay='.53s';
    else if(node.parentElement.matches('.cards,.steps,.foot')){
      node.dataset.wowDelay=(Array.from(node.parentElement.children).indexOf(node)%3)*.06+'s';
    }
  });
  try {
    new WOW({offset:0,mobile:true,live:false}).init();
  } catch {
    nodes.forEach(node=>{node.classList.remove('wow');node.style.visibility='visible'});
  }
}
motion();
