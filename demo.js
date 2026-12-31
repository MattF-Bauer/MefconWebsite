// The demo: one made-up product, described as data, and a small rules engine.
// Rules work as in the real product: every condition in "when" must hold, and no conditions means always.
{
const is=(field,...any)=>({field,any}),least=(field,n)=>({field,op:'least',n}),most=(field,n)=>({field,op:'most',n});
const c=(id,name,price=0,when=[],parts=[])=>({id,name,price,when,parts});
const part=(name,q,by,when=[])=>({name,q,by,when});
// Parts sit on the choice that needs them. "every" holds the parts that go into every order.
// The company, its options, parts and prices are all made up.
const start=()=>({base:140,every:[part('Epoxy resin',0.2,'litres'),part('Shipping sleeve',1,'each')],
 fields:[
  {id:'size',name:'Player size',choices:[c('senior','Senior'),c('inter','Intermediate'),c('junior','Junior')]},
  {id:'type',name:'Stick type',choices:[c('fast','Fast release',0,[],[part('Tapered insert',1,'each')]),c('big','Big shot',0,[is('size','senior','inter')],[part('Lower shaft wrap',2,'each')]),c('all','All-around')]},
  {id:'shaft',name:'Shaft',choices:[c('ultra','Ultralight carbon',95,[is('size','senior'),is('type','fast','all')],[part('Light carbon weave',3,'length')]),c('pro','Pro carbon',50,[is('size','senior','inter')],[part('Carbon weave',3,'length')]),c('blend','Carbon blend',0,[],[part('Carbon weave',1,'length'),part('Fibreglass weave',2,'length')])]},
  {id:'flex',name:'Flex',choices:[c('40','40',0,[is('size','junior')]),c('50','50',0,[is('size','junior')]),c('55','55',0,[is('size','inter')]),c('65','65',0,[is('size','inter')]),c('75','75',0,[is('size','senior')]),c('85','85',0,[is('size','senior')]),c('95','95',0,[is('size','senior')],[part('Stiffening strip',1,'length')]),c('105','105',0,[is('size','senior'),is('type','big')],[part('Stiffening strip',2,'length')])]},
  {id:'length',name:'Length',number:1,min:110,max:170,unit:'cm'},
  {id:'cap',name:'End cap',choices:[c('std','Standard',0,[],[part('End cap',1,'each')]),c('two','2 inch extension',8,[],[part('End cap',1,'each'),part('Extension plug, 2 inch',1,'each')]),c('four','4 inch extension',12,[is('size','senior')],[part('End cap',1,'each'),part('Extension plug, 4 inch',1,'each')])]},
  {id:'grip',name:'Grip',choices:[c('none','Matte, no grip'),c('light','Light grip',5,[],[part('Grip spray',0.03,'litres')]),c('full','Full grip',9,[],[part('Grip spray',0.06,'litres'),part('Grip spray',0.02,'litres',[least('length',160)])])]},
  {id:'hand',name:'Shoots',choices:[c('left','Left'),c('right','Right')]},
  {id:'curve',name:'Blade curve',choices:[c('toe','Open toe',0,[],[part('Blade core, toe curve',1,'each')]),c('mid','Mid',0,[],[part('Blade core, mid curve',1,'each')]),c('heel','Heel',0,[is('size','senior')],[part('Blade core, heel curve',1,'each')])]},
  {id:'color',name:'Color',choices:[c('black','Black',0,[],[part('Black paint',0.05,'litres')]),c('red','Red',0,[],[part('Red paint',0.05,'litres')]),c('blue','Blue',0,[],[part('Blue paint',0.05,'litres')]),c('bare','Bare carbon',15,[is('shaft','ultra','pro')],[part('Clear coat',0.04,'litres')])]}]});
const first=()=>({size:'senior',type:'fast',shaft:'pro',flex:'85',length:150,cap:'std',grip:'light',hand:'left',curve:'mid',color:'red'});
const sizes={each:['each',()=>1,''],litres:['litres',()=>1,'L'],length:['per metre of length',a=>a.length/100,'m']};

// Sample stock, all made up: on hand, promised to orders from before the demo, and the next delivery (how much, in how many days).
const shelf=()=>Object.fromEntries([['Epoxy resin','L',25,6,20,9],['Shipping sleeve','',160,40],['Tapered insert','',90,24],['Lower shaft wrap','',70,16],['Light carbon weave','m',30,21,60,12],['Carbon weave','m',96,54,60,5],['Fibreglass weave','m',120,30],['Stiffening strip','m',40,12,50,8],['End cap','',150,36],['Extension plug, 2 inch','',30,4],['Extension plug, 4 inch','',14,4,40,6],['Grip spray','L',9,2],['Blade core, toe curve','',38,10],['Blade core, mid curve','',84,30],['Blade core, heel curve','',9,7],['Black paint','L',6,1],['Red paint','L',4,1],['Blue paint','L',3,1],['Clear coat','L',0.5,0.4,5,7]].map(([n,unit,hand,held,more=0,days=0])=>[n,{unit,hand,held,more,days}]));
const KEY='mefcon-demo-4',$=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,x=>`&#${x.charCodeAt()};`);
let s={setup:start(),answers:first(),many:6,tab:'order',open:null,edit:null,n:1,stock:shelf(),orders:[],next:101};
try{const old=JSON.parse(localStorage.getItem(KEY));if(old?.setup)s=old}catch{}
let removed=[];
const field=id=>s.setup.fields.find(f=>f.id===id),choice=(f,id)=>f?.choices?.find(x=>x.id===id);
const holds=(when,a)=>(when||[]).every(r=>r.any?r.any.includes(a[r.field]):a[r.field]!=null&&(r.op==='least'?+a[r.field]>=r.n:+a[r.field]<=r.n));
const say=r=>{const f=field(r.field);return r.any?`${f?.name||'?'} is ${r.any.map(i=>choice(f,i)?.name).filter(Boolean).join(' or ')||'(nothing picked)'}`:`${f?.name} is ${r.op==='least'?'at least':'at most'} ${r.n} ${f?.unit}`};
const why=when=>when.map(say).join(' and ');

// Goes down the form in order, drops answers that are no longer offered, and works out parts and price.
function solve(){
  const a={},gone=[],missing=[],shown=[];
  for(const f of s.setup.fields){
    if(!holds(f.when,a))continue;
    const v=s.answers[f.id];
    if(f.number){shown.push({f});a[f.id]=v;if(!(v>=f.min&&v<=f.max))missing.push(f.name);continue}
    const on=f.choices.filter(x=>holds(x.when,a)),off=f.choices.filter(x=>!on.includes(x));
    shown.push({f,on,off});
    if(on.some(x=>x.id===v))a[f.id]=v;else{if(v){const x=choice(f,v);if(x)gone.push(`${x.name} was taken off. It is only offered when ${why(x.when)}.`)}missing.push(f.name)}
  }
  const parts=[],used=[...s.setup.every,...s.setup.fields.flatMap(f=>choice(f,a[f.id])?.parts||[])];
  for(const p of used)if(holds(p.when,a)){const[,size,unit]=sizes[p.by],q=p.q*(size(a)||0)*s.many,same=parts.find(x=>x.name===p.name&&x.unit===unit);if(same)same.q+=q;else if(q)parts.push({name:p.name,q,unit})}
  const price=(s.setup.base+s.setup.fields.reduce((t,f)=>t+(choice(f,a[f.id])?.price||0),0))*s.many;
  return{a,gone,missing,shown,parts,price};
}

const tint={black:'#23292c',red:'#c4190f',blue:'#1f5fae',bare:'#4a5257'};
// The stick is a 3D render in stick/ (see stick-3d in the project files), 20 pixels to a centimeter: one image on top of the chosen color.
// The top view is the whole stick, with the plain middle of the shaft cut to length. Below it is the blade up close.
function picture(a){
  const cm=Math.min(170,Math.max(110,+a.length||110)),plug={two:5,four:10}[a.cap]||0,curve=['toe','heel'].includes(a.curve)?a.curve:'mid';
  const name=(choice(field('color'),a.color)?.name||'').toLowerCase().replace(/ /g,''),col=esc(tint[a.color]||(CSS.supports('color',name)?name:'#8b9893'));
  const mid=(61+cm-150-plug)*20,cut=(x,from,w,to)=>`<svg x="${x}" y="0" width="${to}" height="640" viewBox="${from} 0 ${w} 640" preserveAspectRatio="none"><use href="#stick"/></svg>`;
  const grip={full:'12 14',light:'6 60'}[a.grip],end=360+plug*20,low=end+mid;
  const defs=`<defs><mask id="painted" maskUnits="userSpaceOnUse" x="0" y="0" width="3640" height="640"><image href="stick/${curve}-paint.webp" width="3640" height="640"/></mask><g id="stick"><rect width="3640" height="640" fill="${col}" mask="url(#painted)"/><image href="stick/${curve}.webp" width="3640" height="640"/></g><linearGradient id="wood" x2="0" y2="1"><stop stop-color="#e8c48c"/><stop offset=".35" stop-color="#c99a58"/><stop offset="1" stop-color="#7d5526"/></linearGradient><linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="0" x2="60"><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="soft" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="300"><rect width="400" height="300" fill="url(#fade)"/></mask><radialGradient id="under"><stop stop-color="#08130e" stop-opacity=".38"/><stop offset="1" stop-color="#08130e" stop-opacity="0"/></radialGradient></defs>`;
  const whole=cut(0,0,360,360)+(plug?`<rect x="350" y="487" width="${plug*20+60}" height="56" fill="url(#wood)"/>`:'')+cut(end,380,1220,mid+4)+(grip?`<path d="M${end+30} 515H${low-20}" stroke="#fff" stroke-width="30" stroke-dasharray="${grip}" opacity=".13"/>`:'')+cut(low,1600,2040,2040);
  const wide=low+2040,k=376/wide;
  const views=`<g transform="translate(12 ${6-40*k}) scale(${k})">${whole}</g><ellipse cx="222" cy="259" rx="150" ry="8" fill="url(#under)"/><g mask="url(#soft)"><g transform="translate(92 221) scale(.36) rotate(42) translate(-3010 -515)"><use href="#stick"/></g></g>`;
  const label=[choice(field('size'),a.size)?.name,a.flex&&choice(field('flex'),a.flex)?.name+' flex',cm+' cm',a.hand&&'shoots '+choice(field('hand'),a.hand)?.name.toLowerCase()].filter(Boolean).join(', ');
  return `<svg class="draw" viewBox="0 0 400 300" role="img" aria-label="Picture of the stick: ${esc(label)}">${defs}<g ${a.hand!=='right'?'':'transform="translate(400 0) scale(-1 1)"'}>${views}</g><text x="200" y="289" text-anchor="middle" font-family="Archivo,sans-serif" font-size="14" font-weight="600" fill="#10201a">${esc(label)}</text></svg>`;
}
const num=q=>(Math.round(q*100)/100).toLocaleString('en-CA'),cash=n=>n.toLocaleString('en-CA',{style:'currency',currency:'CAD',currencyDisplay:'narrowSymbol'});
// Stock. Orders get parts in the order they were placed, so what is free for one is on hand, less everything promised before it.
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);while(d.getDay()%6===0)d.setDate(d.getDate()+1);return d.toLocaleDateString('en-CA',{weekday:'short',month:'short',day:'numeric'})};
const held=(name,before=s.orders)=>s.stock[name].held+before.reduce((t,o)=>t+(o.parts.find(p=>p.name===name)?.q||0),0);
const near=x=>Math.round(x*1e6)/1e6,qty=(q,unit)=>num(q)+(unit?' '+unit:'');
function check(p,before){
  const k=s.stock[p.name];if(!k||k.unit!==p.unit)return{is:'none',say:'Not counted in stock'};
  const free=near(k.hand-held(p.name,before)),after=near(free-p.q);
  if(after>=0)return{is:'ok',say:`In stock, ${qty(free,p.unit)} free`};
  if(k.more&&near(after+k.more)>=0)return{is:'late',days:k.days,say:`${free>0?`Only ${qty(free,p.unit)} free`:'None free'}, enough on ${day(k.days)}`};
  return{is:'out',say:`Short ${qty(Math.min(p.q,-near(after+k.more)),p.unit)}${k.more?`, even after ${day(k.days)}`:', none on the way'}`};
}
function stand(parts,before){
  const all=parts.map(p=>({p,...check(p,before)})),out=all.filter(x=>x.is==='out'),late=all.filter(x=>x.is==='late');
  const names=l=>l.map(x=>x.p.name).join(' and ');
  if(out.length)return{all,is:'out',say:'Back order',more:`Not enough ${names(out)}`};
  if(late.length)return{all,is:'late',say:`Back order until ${day(Math.max(...late.map(x=>x.days)))}`,more:`Waiting for ${names(late)}`};
  return{all,is:'ok',say:'Can be built now',more:'Every part is in stock'};
}
function stock(){
  const names=[...new Set([...Object.keys(s.stock)])],due=names.filter(n=>s.stock[n].more).sort((a,b)=>s.stock[a].days-s.stock[b].days)[0],d=due&&s.stock[due];
  return`<div class="set"><p>Sample stock for the made-up stick company. In your own setup, these counts would come from your stock system.</p>
  ${s.orders.length?`<h3>Orders you placed</h3><p>Parts go to the oldest order first.</p>${s.orders.map((o,i)=>{const t=stand(o.parts,s.orders.slice(0,i));return`<div class="placed"><div><b>Order ${o.n}</b><small>${esc(o.what)}</small></div><div class="is ${t.is}"><b>${esc(t.say)}</b><small>${esc(t.more)}</small></div><button type="button" class="x" id="drop-${o.n}" data-drop="${o.n}" aria-label="Cancel order ${o.n}">Cancel</button></div>`}).join('')}`:''}
  <h3>Next delivery</h3>${d?`<div class="placed"><div><b>${esc(due)}, ${qty(d.more,d.unit)||num(d.more)}</b><small>Expected ${day(d.days)}</small></div><button type="button" id="land" data-land="${esc(due)}">It has arrived</button></div>`:'<p class="none">Nothing on the way.</p>'}
  <h3>Parts</h3><table class="shelf"><thead><tr><th>Part</th><th>On hand</th><th>Promised</th><th>Free</th></tr></thead><tbody>${names.map((n,i)=>{const k=s.stock[n],h=near(held(n)),f=near(k.hand-h);return`<tr><td><b>${esc(n)}</b>${k.unit?` (${k.unit})`:''}${k.more?`<small>${qty(k.more,k.unit)} more ${day(k.days)}</small>`:''}${near(f+k.more)<0?`<button type="button" class="x" id="buy-${i}" data-buy="${esc(n)}">Order ${qty(Math.ceil(-f-k.more),k.unit)} more</button>`:''}</td><td><input id="hand-${i}" type="number" min="0" step="any" inputmode="decimal" value="${near(k.hand)}" data-hand="${esc(n)}" aria-label="${esc(n)} on hand"></td><td>${num(h)}</td><td class="${f<0?'err':''}">${num(f)}</td></tr>`}).join('')}</tbody></table>
  <p class="end"><button type="button" id="restock">Start over with the sample stock</button></p></div>`;
}
function result(r){
  const t=stand(r.parts,s.orders);
  // On a phone the price and parts sit below the form, so a bar at the bottom of the screen keeps the answer in sight.
  $('peek').hidden=s.tab==='stock';
  $('peek').innerHTML=`<span><b>${cash(r.price)}</b> for ${s.many}<small class="is ${r.missing.length?'out':t.is}">${r.missing.length?'Still needed: '+esc(r.missing.join(', ')):esc(t.say)}</small></span><span>See parts ↓</span>`;
  $('result').innerHTML=`${picture(r.a)}<p class="price">${cash(r.price)} <small>for ${s.many}</small></p><p class="state ${r.missing.length?'err':''}">${r.missing.length?'Still needed: '+esc(r.missing.join(', ')):'Complete, and every option fits'}</p>${!r.missing.length&&r.parts.length?`<div class="stand ${t.is}"><b>${esc(t.say)}</b><span>${esc(t.more)}</span></div>`:''}<h2>Bill of materials</h2><dl>${t.all.map(x=>`<dt>${esc(x.p.name)}<small class="is ${x.is}">${esc(x.say)}</small></dt><dd>${qty(x.p.q,x.p.unit)}</dd>`).join('')||'<dt>No parts yet</dt><dd></dd>'}</dl><button type="button" id="place" ${r.missing.length||!r.parts.length?'disabled':''}>${t.is==='ok'?'Place this order':'Place as a back order'}</button>${s.done?`<p class="did" role="status">Order ${s.done} is placed and its parts are promised to it. <button type="button" class="x" id="see">See stock</button></p>`:''}<p class="why">Checked against made-up sample stock.</p>`;
}
function order(r){
  let out=removed.length?`<div class="note" role="status">${removed.map(esc).join('<br>')}</div>`:'';
  const size=f=>`<div><label class="t" for="a-${f.id}">${esc(f.name)} (${f.unit})</label><input id="a-${f.id}" type="number" inputmode="numeric" min="${f.min}" max="${f.max}" value="${esc(s.answers[f.id]??'')}" data-size="${f.id}"><p class="why">${f.min} to ${f.max}</p></div>`;
  let sized=false;
  for(const{f,on,off}of r.shown){
    if(f.number){if(!sized){sized=true;out+=`<div class="sizes">${r.shown.filter(x=>x.f.number).map(x=>size(x.f)).join('')}<div><label class="t" for="many">How many</label><input id="many" type="number" inputmode="numeric" min="1" max="999" value="${s.many}"></div></div>`}continue}
    out+=`<fieldset><legend>${esc(f.name)}</legend><div class="opts">${on.map(x=>`<button type="button" class="o" id="o-${f.id}-${x.id}" aria-pressed="${r.a[f.id]===x.id}" data-pick="${f.id}" data-v="${x.id}">${esc(x.name)}${x.price?` <small>+$${x.price}</small>`:''}</button>`).join('')||'<span class="err">Nothing fits the answers above.</span>'}</div>${off.length?`<p class="why">${[...new Set(off.map(x=>why(x.when)))].map(w=>`${off.filter(x=>why(x.when)===w).map(x=>esc(x.name)).join(', ')}: only when ${esc(w)}`).join('<br>')}</p>`:''}</fieldset>`;
  }
  return out+'<p class="why">Try it: change “How many” to 12 and watch the stock check, or pick Junior and watch the shaft and flex. Then press “Change the setup” to see which parts are behind each option.</p>';
}
// The setup has two screens. Rolled up: every choice on one line with its parts. Opened: one choice and its bill of materials.
const amount=p=>`${num(p.q)} ${sizes[p.by][0]}`;
const short=ps=>ps.length?ps.map(p=>`<b>${esc(p.name)}</b>, ${esc(amount(p))}${p.when.length?`, when ${esc(why(p.when))}`:''}`).join('<br>'):'<i>No parts</i>';
const line=(id,name,ps,when=[])=>`<button type="button" class="line" id="open-${id}" data-open="${id}"><span class="nm">${esc(name)}${when.length?`<small>only when ${esc(why(when))}</small>`:''}</span><span class="ps">${short(ps)}</span><span class="ar" aria-hidden="true">›</span></button>`;
function rolled(){
  return`<div class="set"><p>Every option and the parts it adds to the bill of materials. Open one to work on it.</p>
  <h3>Every stick</h3>${line('every','Always included',s.setup.every)}
  ${s.setup.fields.filter(f=>f.choices).map(f=>{const all=`${f.choices.map(x=>line(f.id+'.'+x.id,x.name,x.parts,x.when)).join('')}<button type="button" class="x" id="cadd-${f.id}" data-cadd="${f.id}">+ Add to ${esc(f.name.toLowerCase())}</button>`,long=f.choices.length>6;
    return`<h3>${esc(f.name)}</h3>${long?`<details ${s.last===f.id?'open':''}><summary>${f.choices.length} options, ${f.choices.filter(x=>x.parts.length).length} with parts</summary>${all}</details>`:all}`}).join('')}
  <p class="end"><button type="button" id="reset">Start over</button></p></div>`;
}
// "at" says which rule is being edited: c for the choice itself, or the number of a part. Only one is open at a time.
function rule(when,at,upto,none){
  const can=s.setup.fields.slice(0,upto),said=when.length?`Only when ${esc(why(when))}`:none;
  if(!can.length)return'';
  if(s.edit!==at)return`<p class="rule"><span>${said}</span><button type="button" class="x" id="re-${at}" data-edit="${at}">${when.length?'Change':'Add a condition'}</button></p>`;
  return`<div class="rule on">${when.map((r,i)=>{const f=field(r.field),k=`${at}.${i}`;
    return`<div><span>${i?'and':'Only when'}</span><select id="rf-${k}" data-rf="${k}" aria-label="Look at which answer">${can.map(x=>`<option value="${x.id}" ${x.id===r.field?'selected':''}>${esc(x.name)}</option>`).join('')}</select>${r.any?`<span>is</span>${f.choices.map(x=>`<button type="button" class="o" id="ra-${k}-${x.id}" data-ra="${k}" data-v="${x.id}" aria-pressed="${r.any.includes(x.id)}">${esc(x.name)}</button>`).join('')}`:`<select id="ro-${k}" data-ro="${k}" aria-label="At least or at most"><option value="least" ${r.op==='least'?'selected':''}>is at least</option><option value="most" ${r.op==='most'?'selected':''}>is at most</option></select><input id="rn-${k}" type="number" value="${r.n}" data-rn="${k}" aria-label="Number"><span>${f.unit}</span>`}<button type="button" class="x" id="rx-${k}" data-rx="${k}">Remove</button></div>`}).join('')}<div><button type="button" class="x" id="r+${at}" data-radd="${at}">+ And another</button><button type="button" id="rdone" data-edit="">Done</button></div></div>`;
}
function opened(a){
  const{f,x,parts}=here(),n=f?s.setup.fields.indexOf(f):0;
  return`<div class="set"><button type="button" class="x back" id="back">‹ All options</button>
  <h2>${x?`${esc(f.name)}: ${esc(x.name)}`:'Every stick'}</h2>
  ${x?`<div class="row"><div><label class="t" for="cn">Name</label><input id="cn" value="${esc(x.name)}" maxlength="40"></div><div><label class="t" for="cp">Extra price ($)</label><input id="cp" type="number" value="${x.price}"></div></div>${rule(x.when,'c',n,'Always offered')}`:''}
  <h3>Bill of materials</h3><p>${x?`Parts added when someone picks ${esc(x.name)}.`:'Parts added to every order.'}</p>
  ${parts.map((p,i)=>{const[,size,unit]=sizes[p.by];return`<div class="item"><div class="row p"><div><label class="t" for="pn-${i}">Part</label><input id="pn-${i}" value="${esc(p.name)}" data-pn="${i}" maxlength="40"></div><div><label class="t" for="pq-${i}">Quantity</label><input id="pq-${i}" type="number" step="any" min="0" value="${p.q}" data-pq="${i}"></div><div><label class="t" for="pb-${i}">Counted</label><select id="pb-${i}" data-pb="${i}">${Object.entries(sizes).map(([k,v])=>`<option value="${k}" ${k===p.by?'selected':''}>${v[0]}</option>`).join('')}</select></div></div>${p.by!=='length'?'':`<p class="why">On a stick ${a.length||0} cm long: ${num(p.q*(size(a)||0))} ${unit}</p>`}${rule(p.when,String(i),s.setup.fields.length,'Used every time')}<button type="button" class="x" id="px-${i}" data-px="${i}" aria-label="Remove ${esc(p.name)}">Remove this part</button></div>`}).join('')||'<p class="none">No parts yet.</p>'}
  <p class="end"><button type="button" id="padd">+ Add a part</button>${x&&f.choices.length>1?`<button type="button" class="x" id="cx">Delete ${esc(x.name)}</button>`:''}</p></div>`;
}
// The option that is open: its list, the choice, and its parts.
function here(){if(s.open==='every')return{parts:s.setup.every};const[a,b]=(s.open||'').split('.'),f=field(a),x=choice(f,b);return{f,x,parts:x?.parts}}
// A press on a button also ends typing in a field. Redrawing then would swallow the press, so it waits.
let down=false,wait=false;
addEventListener('pointerdown',()=>down=true,true);
for(const x of['pointerup','pointercancel'])addEventListener(x,()=>setTimeout(()=>{down=false;if(wait)draw()}),true);
function draw(){
  wait=false;
  const r=solve(),on=document.activeElement?.id;
  if(r.gone.length)removed=r.gone;
  s.answers={...r.a};
  $('form').innerHTML=s.tab==='order'?order(r):s.tab==='stock'?stock():here().parts?opened(r.a):rolled();
  for(const t of['order','setup','stock'])$('tab-'+t).setAttribute('aria-pressed',s.tab===t);
  result(r);if(on&&document.activeElement?.id!==on){const e=$(on);e?.focus({preventScroll:true});if(e?.tagName==='INPUT')e.select()}
  try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}
}
const list=at=>{const k=at.split('.')[0],h=here();return k==='c'?h.x.when:h.parts[k].when},spot=at=>at.split('.')[1];
const fresh=f=>f.choices?{field:f.id,any:[f.choices[0].id]}:{field:f.id,op:'least',n:f.min};
// Forgets a choice in every rule that names it.
function forget(f,id){for(const x of[...s.setup.every,...s.setup.fields.flatMap(y=>(y.choices||[]).flatMap(z=>[z,...z.parts]))])x.when=x.when.map(r=>r.field===f&&r.any?{...r,any:r.any.filter(v=>v!==id)}:r)}
const top=()=>{const b=$('demo').querySelector('.pane').getBoundingClientRect().top;if(b<0)scrollBy({top:b-16,behavior:'instant'})};

$('demo').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset,h=here();removed=[];if(b.id!=='place')s.done=null;
  if(d.pick)s.answers[d.pick]=d.v;
  else if(['tab-order','tab-setup','tab-stock'].includes(b.id)){s.tab=b.id.slice(4);s.open=s.edit=null}
  else if(b.id==='place'){const r=solve(),n=i=>choice(field(i),r.a[i])?.name;if(!r.missing.length){s.orders.push({n:s.next,what:[s.many+(s.many===1?' stick':' sticks'),n('size'),n('shaft'),n('color')].filter(Boolean).join(', '),parts:r.parts});s.done=s.next++}}
  else if(b.id==='peek'){$('result').scrollIntoView();return}
  else if(b.id==='see'){s.tab='stock';s.open=s.edit=null;draw();top();$('tab-stock').focus({preventScroll:true});return}
  else if(d.land){const k=s.stock[d.land];k.hand=near(k.hand+k.more);k.more=k.days=0}
  else if(d.buy){const k=s.stock[d.buy];k.more=near(k.more+Math.ceil(held(d.buy)-k.hand-k.more));k.days=Math.max(k.days,10)}
  else if(d.drop)s.orders=s.orders.filter(o=>o.n!==+d.drop);
  else if(b.id==='restock'){s.stock=shelf();s.orders=[];s.next=101}
  else if(d.open){s.open=d.open;s.last=d.open.split('.')[0];s.edit=null;draw();$('back').focus({preventScroll:true});top();return}
  else if(b.id==='back'){const was=s.open;s.open=s.edit=null;draw();$('open-'+was)?.focus();return}
  else if(d.edit!=null){s.edit=d.edit||null;if(s.edit&&!list(s.edit).length)list(s.edit).push(fresh(s.setup.fields[0]))}
  else if(d.ra){const r=list(d.ra)[spot(d.ra)];r.any=r.any.includes(d.v)?r.any.filter(v=>v!==d.v):[...r.any,d.v]}
  else if(d.rx){const w=list(d.rx);w.splice(spot(d.rx),1);if(!w.length)s.edit=null}
  else if(d.radd)list(d.radd).push(fresh(s.setup.fields[0]));
  else if(d.cadd){const id='new'+s.n++;field(d.cadd).choices.push(c(id,'New choice'));s.open=d.cadd+'.'+id;s.last=d.cadd;s.edit=null;draw();top();$('cn').select();return}
  else if(b.id==='cx'){h.f.choices=h.f.choices.filter(x=>x!==h.x);forget(h.f.id,h.x.id);s.open=s.edit=null}
  else if(d.px){h.parts.splice(d.px,1);s.edit=null}
  else if(b.id==='padd'){h.parts.push(part('New part',1,'each'));draw();$('pn-'+(h.parts.length-1)).select();return}
  else if(b.id==='reset')s={setup:start(),answers:first(),many:6,tab:'setup',open:null,edit:null,n:1,stock:shelf(),orders:[],next:101};
  draw();
});
$('demo').addEventListener('input',e=>{
  const t=e.target;s.done=null;if(t.dataset.size)s.answers[t.dataset.size]=t.value===''?null:+t.value;else if(t.id==='many')s.many=Math.min(999,Math.max(1,Math.round(+t.value)||1));else return;
  const keep=s.answers;result(solve());s.answers=keep;   // the form itself waits until the number is finished
});
$('demo').addEventListener('change',e=>{
  const t=e.target,d=t.dataset,{x,parts}=here(),v=t.value;removed=[];
  if(d.hand)s.stock[d.hand].hand=Math.max(0,+v||0);
  else if(t.id==='cn')x.name=v.trim()||'Unnamed';else if(t.id==='cp')x.price=+v||0;
  else if(d.pn)parts[d.pn].name=v.trim()||'Unnamed';else if(d.pq)parts[d.pq].q=Math.max(0,+v||0);else if(d.pb)parts[d.pb].by=v;
  else if(d.rf)list(d.rf)[spot(d.rf)]=fresh(field(v));else if(d.ro)list(d.ro)[spot(d.ro)].op=v;else if(d.rn)list(d.rn)[spot(d.rn)].n=+v||0;
  if(down)wait=true;else setTimeout(draw);   // by then the Tab key has moved to the next field
});
draw();
}
