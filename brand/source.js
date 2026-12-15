(()=>{
const demo=new URLSearchParams(location.search).get('preview')==='sourcing'
const s=x=>escapeHtml(String(x??''))
const amount=(n,t)=>n+' '+t+(n===1?'':'s')
const region=(country,companies,products)=>'<button class="msCountry" data-hub="region" data-key="'+s(country)+'">'+syCompanyFlag(country)+'<span><strong>'+s(country)+'</strong><small>'+amount(companies.length,'verified supplier')+' · '+amount(products.length,'product')+'</small></span><span aria-hidden="true">→</span></button>'
const supplier=(c,list)=>{
const pics=list.filter(p=>p.image_paths?.[0]).slice(0,3)
const url=(bucket,path)=>s(sybClient.storage.from(bucket).getPublicUrl(path).data.publicUrl)
return `<article class="msStore"><div class="msIdentity"><div class="msLogo">${s(c.name.slice(0,2))}${c.logo_path?'<img alt="" src="'+url('sybano-company-media',c.logo_path)+'" onerror="this.remove()">':''}</div><div><strong>${s(c.name)}</strong><div class="msPlace">${syCompanyFlag(c.country)} ${s(c.country)} ${syTrustBadge(c)}</div></div></div><p>${s([c.business_type,amount(list.length,'product')].filter(Boolean).join(' · '))}</p><div class="msPics">${pics.map(p=>'<button data-product-open="'+s(p.id)+'" title="'+s(p.title)+'"><img loading="lazy" alt="'+s(p.title)+'" src="'+url('sybano-product-media',p.image_paths[0])+'"></button>').join('')}</div><div class="msActions"><button data-hub="store" data-key="${s(c.id)}">Visit store</button>${list.length?'<button data-ms-contact="'+s(c.id)+'">Contact supplier</button>':''}</div></article>`
}
const valid=e=>e.subject?.trim().length>=2&&!/^(subject|test|demo|product name|asdf|xxx+)$/i.test(e.subject.trim())&&(!e.rfq_spec||(/^Quantity: [1-9.0]/.test(e.body)&&/\nDestination: \S/.test(e.body)))
const request=(e,own,actions,sample=false)=>{
 const lines=e.body.split('\n'),structured=!!e.rfq_spec
 const qty=structured?lines[0].slice(10):lines[0],dest=structured?lines[1]?.slice(13):lines[1]
 const price=structured&&lines.find(l=>l.startsWith('Target per unit: '))
 const extra=lines.slice(2).filter(l=>l!==price).join('\n')
 const country=dest?.split(', ').pop()
 const time=new Date(e.created_at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
 return `<article class="msRequest"><div class="msTop"><small>${sample?'DEMO · SAMPLE REQUEST':own?'MY REQUEST':'BUYING REQUEST'}</small><span>${sample?'Preview':'Open'}</span></div><strong>${s(e.subject)}</strong><div class="msPlace">${country?syCompanyFlag(country):''}${s(dest)} · ${s(time)}</div><div class="msFacts"><div>Quantity<b>${s(qty||'—')}</b></div>${price?'<div>Target per unit<b>'+s(price.slice(17))+'</b></div>':''}</div>${extra?'<details><summary>Specifications</summary><p class="sqBody">'+s(extra)+'</p></details>':''}${window.SybRFQ?SybRFQ.info(e):''}<div class="msActions">${actions}${own?'':'<button data-ms-save="'+s(e.id)+'" aria-pressed="false">♡ Save</button>'}</div></article>`
}
const preview=()=>request({subject:'ESP32 Development Board',id:'preview',created_at:Date.now(),body:'Quantity: 500 Pieces\nDestination: Kano, Nigeria\nTarget per unit: USD 3.50\nModel: ESP32-WROOM-32\nShipping: Air freight\nLead time: 15 days',rfq_spec:{verified:true,until:new Date(Date.now()+14*86400000).toISOString().slice(0,10)}},false,'<button data-ms-demo>Send quote</button>',true)
const saved=id=>'syb:rfq:'+(sybUser?.id||'guest')+':'+id
function refresh(){
 document.querySelectorAll('[data-ms-save]').forEach(b=>{
 let on=false;try{on=localStorage.getItem(saved(b.dataset.msSave))==='1'}catch{}
 b.textContent=on?'♥ Saved':'♡ Save';b.setAttribute('aria-pressed',on)
 })
}
window.addEventListener('click',e=>{const d=e.target.closest('.msDialog [data-item]');if(d)d.closest('dialog').close()},true)
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-ms-save],[data-ms-contact],[data-ms-demo]')
 if(!b)return
 if(b.dataset.msSave){try{const key=saved(b.dataset.msSave);localStorage.getItem(key)?localStorage.removeItem(key):localStorage.setItem(key,'1');refresh()}catch{toast('Browser storage unavailable')}return}
 const d=document.createElement('dialog')
 d.className='msDialog'
 d.innerHTML='<form method="dialog"><button aria-label="Close">×</button></form>'+(b.hasAttribute('data-ms-demo')?'<h3>Sample quote · Demo</h3><p>500 pieces × USD 3.20</p><strong>USD 1,600 before shipping</strong><p>Delivery in 12 days. No message will be sent.</p>':'<h3>Contact supplier</h3><p>Choose the product to ask about.</p>'+sybPublicProducts.filter(p=>p.company_id===b.dataset.msContact).map(p=>'<button data-hub="inquiry" data-item="'+s(p.id)+'">'+s(p.title)+' →</button>').join(''))
 document.body.append(d)
 d.addEventListener('click',event=>{if(event.target.closest('[data-item]'))d.close()},true)
 d.onclose=()=>d.remove()
 d.showModal()
})
if(demo)window.addEventListener('load',()=>{let n=0;const timer=setInterval(()=>{const section=document.querySelector('.sy-region-section');if(++n>50)clearInterval(timer);if(section?.querySelector('.msCountry')&&document.querySelector('.msRequest')){clearInterval(timer);section.scrollIntoView()}},200)})
window.msSource={region,supplier,valid,request,preview,demo,refresh}
})()