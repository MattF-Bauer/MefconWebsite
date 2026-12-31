// Fills the lists on the front page and shows one page at a time, by the # in the address.
{
const $=i=>document.getElementById(i);
$('list').innerHTML=work.map(w=>`<article id="${w[0]}"><h3>${w[1]}</h3><p class="who">${w[3]}</p>${w[4]?`<p>${w[4]}</p>`:''}</article>`).join('');
// The sectors circle the logo. --a is a sector's place on the ring, --x and --y its place in the grid used on small screens.
const side=[0,1,1,1,0,-1,-1,-1];
$('dial').innerHTML='<div><img src="logo/orbit-icon-on-dark.svg" alt="">'+work.map((w,i)=>`<a href="#${w[0]}" style="--a:${i*45-90}deg;--x:${side[i%8]};--y:${side[(i+6)%8]}">${w[2]}</a>`).join('')+'</div>';
const views=[...document.querySelectorAll('.view')];
function show(){
  const id=location.hash.slice(1)||'home',at=$(id)||$('home'),view=at.closest('.view');
  if(view)for(const v of views)v.hidden=v!==view;              // the contact footer belongs to every page
  else if(views.every(v=>!v.hidden))for(const v of views)v.hidden=v.id!=='home';
  const now=views.find(v=>!v.hidden).id;
  for(const a of document.querySelectorAll('nav a:not(.logo)'))a.toggleAttribute('aria-current',a.hash==='#'+now||(now==='demo'&&a.hash==='#configurator'));
  if(at===view)scrollTo({top:0,behavior:'instant'});else at.scrollIntoView();
}
addEventListener('hashchange',show);show();
}
