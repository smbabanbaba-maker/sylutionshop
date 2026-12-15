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
 const a=e.body.split('\n'),sp=e.rfq_spec,c=sp?.buyer
 const qty=sp?a[0].slice(10):a[0],dest=sp?a[1]?.slice(13):a[1]
 const description=a.slice(2).filter(x=>!x.startsWith('Trade: ')&&!x.startsWith('Payment: ')).join(' · ')
 const id=s(e.id),name=sample?(e.exampleName||'Sample Electronics Buyer'):c?.name|| (own?'My request':'SYBANO Buyer')
 const raw=sample?(e.exampleCountry||'Nigeria'):c?.country
 const country=apCountries.find(x=>x.code===isoCodeForCountry(raw))?.name||''
 const logo=c?.logo_path?sybClient.storage.from('sybano-company-media').getPublicUrl(c.logo_path).data.publicUrl:''
 const age=Math.max(0,Math.floor((Date.now()-new Date(e.created_at).getTime())/60000))
 const hot=age<1440
 const when=age<1?'Just now':age<60?age+' min ago':age<1440?Math.floor(age/60)+'h ago':Math.floor(age/1440)+'d ago'
 const meta=[['cart',qty],['credit',sp?.pay],['package',sp?.trade],['pin',dest]].filter(x=>x[1]).map(([key,v])=>'<span>'+icon(key,15)+'<b>'+s(v)+'</b></span>').join('<i></i>')
 const btn=(attr,label,k)=>'<button type="button" '+attr+' aria-label="'+label+'" title="'+label+'">'+icon(k,17)+'</button>'
 const pic=sample&&/esp32/i.test(e.subject)?sybPublicProducts.find(p=>/esp32/i.test(p.title)&&p.image_paths?.length):null
 const image=pic?'<img alt="ESP32 example" src="'+s(sybClient.storage.from('sybano-product-media').getPublicUrl(pic.image_paths[0]).data.publicUrl)+'">':sybUser&&/\.(jpg|png)$/.test(sp?.file)?'<img hidden alt="Reference" data-refpic="'+s(sp.file)+'">':''
 return `<article class="sy-rfq-card liveLead" data-lead="${id}">
 <div class="sy-rfq-card-title"><span class="sy-hot">${hot?'Hot RFQ':'RFQ'}</span><h3>${s(e.subject)}</h3>${btn('data-leadshare','Share request','share')}${btn('data-ms-save="'+id+'"','Save request','heart')}</div>
 <div class="leadWhen"><span>${when}</span>${Number.isInteger(e.offers)?'<span>Quotes received <b>'+e.offers+'</b></span>':''}${c?'<em>✓ Verified buyer</em>':''}</div>
 <div class="sy-rfq-card-meta">${meta}</div>
 <details><summary class="sy-rfq-excerpt" aria-label="Request details">${image}<span class="leadText">${s(description||'Request for '+qty+' · '+dest)}</span></summary><p class="sqBody">${s(e.body)}</p>${window.SybRFQ?SybRFQ.info(e):''}${own||sample?'':'<button data-hub="report" data-key="'+id+'">Report</button>'}</details>
 <div class="sy-rfq-card-footer"><div class="sy-rfq-avatar">${logo?'<img alt="" src="'+s(logo)+'">':s(name[0])}</div>
 <div class="sy-rfq-buyer"><div><strong>${s(name)}</strong>${sample?'<span class="sy-rfq-level">DEMO</span>':c?syTrustBadge(c):''}</div><small>${country?'Buyer from '+syCompanyFlag(country,'Buyer')+' '+s(country):s(new Date(e.created_at).toLocaleDateString('en-GB'))}</small></div>
 <div class="sy-rfq-actions">${own?actions:((sp?.allow_chat===true||sample)?btn(sample?'data-trial-chat':'data-hub="chat" data-key="'+id+'"','Chat with buyer','message'):'')+btn('data-leadmail','Share by email','mail')+btn(sample?'data-ms-demo':'data-hub="quote" data-key="'+id+'"','Send quote','send')}</div></div></article>`
}
document.addEventListener('click',async ev=>{
 if(ev.target.closest('[data-trial-chat]'))return toast('Demo only. No message will be sent.')
 const b=ev.target.closest('[data-leadshare],[data-leadmail]')
 if(!b)return
 const card=b.closest('[data-lead]'),title=card.querySelector('h3').textContent
 const text=(card.dataset.lead.startsWith('preview')?'DEMO · ':'')+title+'\n'+card.querySelector('.sqBody').textContent+'\n'+location.origin+(card.dataset.lead.startsWith('preview')?'/?preview=sourcing':'/#rfqs')
 if(b.hasAttribute('data-leadmail')){location.href='mailto:?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(text);return}
 try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast('Request copied')}}catch(err){if(err.name!=='AbortError')toast('Could not share request')}
})
const preview=()=>request({subject:'ESP32 Development Board',id:'preview',offers:3,created_at:Date.now(),body:'Quantity: 500 Pieces\nDestination: Kano, Nigeria\nTarget per unit: USD 3.50\nModel: ESP32-WROOM-32\nShipping: Air freight\nLead time: 15 days',rfq_spec:{trade:'FOB',pay:'T/T',verified:true,until:new Date(Date.now()+14*86400000).toISOString().slice(0,10)}},false,'<button data-ms-demo>Send quote</button>',true)
const saved=id=>'syb:rfq:'+(sybUser?.id||'guest')+':'+id
function refresh(){
 protectActions()
 document.querySelectorAll('[data-refpic]').forEach(async img=>{
 try{const {data}=await sybClient.storage.from('syb-rfq-files').createSignedUrl(img.dataset.refpic,300)
 if(data?.signedUrl&&img.isConnected){img.onload=()=>img.hidden=false;img.src=data.signedUrl}}catch{}
 })
 document.querySelectorAll('[data-ms-save]').forEach(b=>{
 let on=false;try{on=localStorage.getItem(saved(b.dataset.msSave))==='1'}catch{}
 b.setAttribute('aria-label',on?'Unsave request':'Save request');b.setAttribute('aria-pressed',on)
 })
}
window.addEventListener('click',e=>{const d=e.target.closest('.msDialog [data-item]');if(d)d.closest('dialog').close()},true)
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-ms-save],[data-ms-contact],[data-ms-demo]')
 if(!b)return
 if(b.dataset.msSave){try{const key=saved(b.dataset.msSave);localStorage.getItem(key)?localStorage.removeItem(key):localStorage.setItem(key,'1');refresh();if(b.closest('#page-rfqs'))document.querySelector('#sy-site-query').dispatchEvent(new Event('input'))}catch{toast('Browser storage unavailable')}return}
 const d=document.createElement('dialog')
 d.className='msDialog'
 d.innerHTML='<form method="dialog"><button aria-label="Close">×</button></form>'+(b.hasAttribute('data-ms-demo')?'<h3>Sample quote · Demo</h3><p>'+s(b.closest('article').querySelector('h3').textContent)+'</p><strong>Quotation preview</strong><p>This is a sample request. No message will be sent.</p>':'<h3>Contact supplier</h3><p>Choose the product to ask about.</p>'+sybPublicProducts.filter(p=>p.company_id===b.dataset.msContact).map(p=>'<button data-hub="inquiry" data-item="'+s(p.id)+'">'+s(p.title)+' →</button>').join(''))
 document.body.append(d)
 d.addEventListener('click',event=>{if(event.target.closest('[data-item]'))d.close()},true)
 d.onclose=()=>d.remove()
 d.showModal()
})
if(demo)window.addEventListener('load',()=>{let n=0;const timer=setInterval(()=>{const section=document.querySelector('.sy-region-section');if(++n>50)clearInterval(timer);if(section?.querySelector('.msCountry')&&document.querySelector('.msRequest')){clearInterval(timer);section.scrollIntoView()}},200)})
let frame=0
function protectActions(){
 if(frame)return
 frame=requestAnimationFrame(()=>{
 frame=0
 const chat=document.querySelector('#page-home.active .syb-chat')
 if(!chat)return
 const a=chat.getBoundingClientRect()
 chat.classList.toggle('msCovered',[...document.querySelectorAll('#page-home :is(.msActions,.liveLead button,.msCountry)')].some(el=>{
 const b=el.getBoundingClientRect()
 return b.left<a.right&&b.right>a.left&&b.top<a.bottom+4&&b.bottom>a.top-4
 }))
 })
}
window.addEventListener('scroll',protectActions,{passive:true})
window.addEventListener('resize',protectActions)
window.addEventListener('load',protectActions)
document.addEventListener('toggle',protectActions,true)
const trial=new URLSearchParams(location.search).get('preview')==='leads'
const filter={tab:'All',country:'',verified:'',trade:'',order:''}
const examples=()=>[['ESP32 Development Board','Nigeria','Kano, Nigeria','500 Pieces','FOB','T/T',3,1],['Solar panels 250 W','Ghana','Lagos, Nigeria','200 Units','CIF','L/C',4,8],['Long-grain rice','Benin','Cotonou, Benin','25 Tonnes','FOB','T/T',2,14],['Water pumps','India','Mumbai, India','80 Units','EXW','T/T',1,20],['Packaging boxes','France','Paris, France','500 Boxes','DAP','T/T',0,48]].map(([subject,country,dest,qty,trade,pay,offers,h],i)=>({
 subject,exampleCountry:country,exampleName:['Sample Electronics Buyer','Sample Energy Buyer','Sample Food Buyer','Sample Farm Buyer','Sample Retail Buyer'][i],id:'preview'+i,offers,created_at:Date.now()-h*3600000,
 body:'Quantity: '+qty+'\nDestination: '+dest+'\n'+['Please quote ESP32-WROOM-32 boards with USB cables and delivery to Kano.','Include panel specifications, warranty and shipping costs.','Please include packaging details and available delivery dates.','Include power ratings and a warranty.','Please quote printed cartons with reinforced corners.'][i],rfq_spec:{trade,pay,until:new Date(Date.now()+1209600000).toISOString().slice(0,10),verified:false}
}))
function leads(board,rows,draw){
 const page=document.querySelector('#page-rfqs'),search=document.querySelector('#sy-site-query')
 if(!page.classList.contains('leadReady')){
 page.classList.add('leadReady')
 const header=document.querySelector('header.header')
 if(header&&window.ResizeObserver)new ResizeObserver(()=>page.style.setProperty('--leadTop',header.offsetHeight+'px')).observe(header)
 page.querySelector('h1').textContent='Which buying leads are you looking for?'
 const head=page.querySelector('.sy-clean-rfq-search')
 head.insertAdjacentHTML('beforeend','<div class="leadIdeas"></div>')
 head.addEventListener('click',ev=>{if(ev.target.dataset.idea){search.value=ev.target.dataset.idea;search.dispatchEvent(new Event('input'))}})
 const rerun=()=>search.dispatchEvent(new Event('input'))
 board.addEventListener('change',ev=>{const key=ev.target.dataset.filter;if(key){filter[key]=ev.target.value;rerun();board.querySelector('[data-filter="'+key+'"]')?.focus({preventScroll:true})}})
 board.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-leadtab],[data-reset]')
 if(!b)return
 if(b.dataset.leadtab)filter.tab=b.dataset.leadtab
 else{search.value='';Object.keys(filter).forEach(k=>filter[k]='');filter.tab='All'}
 rerun()
 })
 }
 if(trial)rows=examples()
 const buyer=r=>r.exampleCountry||r.rfq_spec?.buyer?.country||''
 const unique=xs=>[...new Set(xs.filter(Boolean))]
 page.querySelector('.leadIdeas').innerHTML=rows.length?'Explore '+unique(rows.map(r=>r.subject)).slice(0,5).map(t=>'<button data-idea="'+s(t)+'">'+s(t)+'</button>').join(''):''
 const expanded=new Set([...board.querySelectorAll('details[open]')].map(el=>el.closest('article').dataset.lead))
 const positions=[...board.querySelectorAll('.leadBar>div,.hotRow>div')].map(el=>el.scrollLeft)
 const q=search.value.trim().toLowerCase()
 const pool=rows.filter(r=>[r.subject,r.body,buyer(r),r.exampleName,r.rfq_spec?.buyer?.name,r.rfq_spec?.trade,r.rfq_spec?.pay].join(' ').toLowerCase().includes(q)&&(!filter.country||buyer(r)===filter.country)&&(!filter.verified||r.rfq_spec?.buyer)&&(!filter.trade||filter.trade===r.rfq_spec?.trade))
 const hot=r=>Date.now()-new Date(r.created_at).getTime()<86400000
 const tabs={All:pool,Hot:pool.filter(hot),Saved:pool.filter(r=>{try{return localStorage.getItem(saved(r.id))==='1'}catch{return false}})}
 const result=tabs[filter.tab].slice()
 if(filter.order)result.sort((a,b)=>filter.order==='Most quotes'?(b.offers||0)-(a.offers||0):String(a.rfq_spec?.until||'9999').localeCompare(b.rfq_spec?.until||'9999'))
 const select=(key,label,opts)=>'<select aria-label="'+label+'" data-filter="'+key+'"><option value="">'+label+'</option>'+unique(opts).map(o=>'<option '+(filter[key]===o?'selected':'')+'>'+s(o)+'</option>').join('')+'</select>'
 const show=r=>trial?request(r,false,'',true):draw(r)
 const rail=!filter.order&&filter.tab==='All'&&result.length>2&&result.slice(2).some(hot)
 const featured=rail?result.slice(2).filter(hot):[]
 const grid=rs=>'<div class="leadList">'+rs.map(show).join('')+'</div>'
 board.innerHTML=(trial?'<p class="demoNotice">DEMO · Sample buyers and quote counts</p>':'')+'<div class="leadBar"><div>'+Object.keys(tabs).map(t=>'<button data-leadtab="'+t+'" aria-pressed="'+(filter.tab===t)+'">'+t+' RFQs ('+tabs[t].length+')</button>').join('')+'</div><div>'+select('country','Buyer country',rows.map(buyer))+select('verified','Verification',['Verified buyers'])+select('trade','Trade term',rows.map(r=>r.rfq_spec?.trade))+select('order','Newest',['Most quotes','Closing soon'])+'<button data-reset>Reset</button></div></div><div class="leadControls"><button data-hub="rfq">＋ Post buying request</button><button data-hub="refresh">Refresh</button></div>'+
 (result.length?rail?grid(result.slice(0,2))+'<section class="hotRow"><h2>Hot Buying Leads <button data-leadtab="Hot">View all →</button></h2><div>'+featured.map(show).join('')+'</div></section>'+grid(result.slice(2).filter(r=>!hot(r))):grid(result):(rows.length?'<div class="msEmpty">No matching requests. <button data-reset>Clear filters</button></div>':'<div class="msEmpty">No open buying requests yet. Post one to receive quotes.</div>'))
 board.querySelectorAll('.leadBar>div,.hotRow>div').forEach((el,i)=>el.scrollLeft=positions[i]||0)
 board.querySelectorAll('article[data-lead]').forEach(el=>{if(expanded.has(el.dataset.lead))el.querySelector('details').open=true})
}
window.msSource={leads,region,supplier,valid,request,preview,demo,refresh}
})()