(()=>{
const today=(n=0)=>new Date(Date.now()+86400000*n).toISOString().slice(0,10)
const safe=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const bucket=()=>sybClient.storage.from('syb-rfq-files')
const select=(name,label,list,required=false)=>'<label>'+label+'<select name="'+name+'" '+(required?'required':'')+'>'+list.map(x=>'<option value="'+safe(x)+'">'+safe(x||'Select')+'</option>').join('')+'</select></label>'
const countries=()=>'<option value="">Select country</option>'+apCountries.map(c=>'<option value="'+safe(c.name)+'">'+flagEmojiForCode(c.code)+' '+safe(c.name)+'</option>').join('')
const input=(name,label,attrs='')=>'<label>'+label+'<input name="'+name+'" maxlength="100" '+attrs+'></label>'
function open(uid,save){
const d=document.createElement('dialog')
d.id='sqForm'
d.setAttribute('aria-labelledby','sqHeading')
document.body.append(d)
const opts=countries()
d.innerHTML=`<header><button type="button" aria-label="Close" id="sqClose">×</button><small>SYBANO &nbsp; / &nbsp; BUYING REQUEST</small><h2 id="sqHeading">Get quotes from suppliers</h2><p>Describe your order and compare offers in Messages.</p></header>
<form><main>
<h3><i>1</i> What do you need?</h3>
${input('subject','Product name *','required minlength="2" placeholder="e.g. ESP32 development board"')}
${select('category','Product category',["","Tools & machinery","Electronics","Energy","Food & agriculture","Packaging","Other"])}
<div class="sqPair">${input('qty','Quantity *','type="number" required min="0.001" step="0.001" placeholder="500"')}${select('unit','Unit',['Pieces','Sets','Cartons','Kilograms','Tonnes','Litres','Metres','Boxes','Units'])}</div>
<label>Specifications<textarea name="notes" maxlength="750" placeholder="Model, materials, packaging or other requirements"></textarea></label>
<div id="sqAttrs"></div><button type="button" id="sqAdd">＋ Add custom attribute</button>
<label>Reference photo or PDF<input type="file" accept="image/jpeg,image/png,application/pdf" name="file"></label><p>One file up to 5 MB. Signed-in users can download it while the request is open.</p>
<h3><i>2</i> Budget & delivery</h3>
<div class="sqPair">${input('price','Target per unit','type="number" min="0.0001" step="0.0001" placeholder="Optional"')}${select('currency','Currency',['USD','NGN','EUR','GBP','CNY','INR','AED'])}
${select('trade','Trade term',['','EXW','FOB','CIF','DDP','DAP','FCA','CFR','CPT','CIP','DPU','FAS'])}${select('payment','Payment term',['','T/T','L/C','On delivery','In advance','Negotiable'])}</div>
<label>Destination country *<select required name="destination">${opts}</select></label>
${input('port','Destination city or port','placeholder="e.g. Lagos, Apapa Port"')}
<div class="sqPair">${select('shipping','Shipping method',['','Sea freight','Air freight','Road','Rail','Express','Flexible'])}${input('days','Lead time (days)','type="number" min="1" max="3650"')}</div>
<h3><i>3</i> Supplier preferences</h3>
<label>Preferred supplier countries<select id="sqCountries">${opts}</select></label><div id="sqFlags"></div>
${input('docs','Required documents','placeholder="e.g. Test report, certificate of origin"')}
${input('until','Accept quotes through (UTC) *','type="date" required min="'+today()+'" max="'+today(180)+'" value="'+today(14)+'"')}
<label class="sqTick"><input type="checkbox" name="verified" checked> Only verified suppliers can quote</label>
<button id="sqMatch" type="button">Find matching listings →</button><div id="sqResults" aria-live="polite"></div>
<label class="sqTick"><input type="checkbox" name="show_company"> Show my verified company profile on this request, including logo, country, business type, founding year and team size.</label>
<label class="sqTick"><input type="checkbox" name="allow_chat"> Allow eligible suppliers to message me about this request.</label>
<label class="sqTick"><input type="checkbox" required> I agree to publish this request. I have removed private contact details from the text and file.</label>
</main><footer><div role="alert"></div><button type="submit">Post buying request</button></footer></form>`
const $=q=>d.querySelector(q),f=$('form'),warn=$('[role=alert]'),send=$('[type=submit]'),picked=new Set()
let busy=false
d.oncancel=e=>{if(busy)e.preventDefault()}
d.onclose=()=>d.remove()
$('#sqClose').onclick=()=>{if(!busy)d.close()}
$('#sqAdd').onclick=()=>{
 const row=document.createElement('div')
 row.className='sqRow'
 row.innerHTML='<input aria-label="Attribute" required maxlength="40" placeholder="Colour"><input aria-label="Value" required maxlength="80" placeholder="Black"><button type="button" aria-label="Remove attribute">×</button>'
 row.lastChild.onclick=()=>row.remove()
 $('#sqAttrs').append(row)
 row.firstChild.focus()
}
$('#sqCountries').onchange=e=>{
 const value=e.target.value
 e.target.value=''
 if(!value||picked.has(value))return
 picked.add(value)
 const chip=document.createElement('button')
 chip.type='button'
 chip.textContent=[...e.target.options].find(o=>o.value===value).textContent+' ×'
 chip.onclick=()=>{picked.delete(value);chip.remove()}
 $('#sqFlags').append(chip)
}
$('#sqMatch').onclick=()=>{
 const terms=f.elements.subject.value.toLowerCase().split(/\s+/).filter(t=>t.length>1)
 const matches=sybPublicProducts.filter(p=>{
 const c=sybVerifiedCompanies[p.company_id]
 return c&&(!picked.size||picked.has(c.country))&&terms.some(t=>p.title.toLowerCase().includes(t))
 })
 $('#sqResults').innerHTML=matches.slice(0,5).map(p=>'<p><strong>'+safe(p.title)+'</strong> · '+safe(sybVerifiedCompanies[p.company_id].name)+'</p>').join('')||(terms.length?'No matching listings in the current catalog.':'Enter a product name first.')
}
const subject=f.elements.subject
const hint=document.createElement('div')
hint.id='sqNameHint'
hint.setAttribute('aria-live','polite')
hint.style.cssText='color:#ae1942;font-size:13px;margin-top:4px'
subject.parentElement.after(hint)
subject.setAttribute('aria-describedby',hint.id)
function checkName(){
 const value=subject.value.trim()
 const bad=value.length<2||/^(subject|test|demo|product name|asdf|xxx+)$/i.test(value)
 hint.textContent=bad?'Enter the item you want to buy, e.g. a 250 W solar panel.':''
 subject.setAttribute('aria-invalid',String(bad))
 subject.style.borderColor=bad?'#ae1942':''
 return !bad
}
subject.onblur=checkName
subject.oninput=()=>{if(hint.textContent)checkName()}
subject.oninvalid=()=>{checkName();subject.scrollIntoView({block:'center'})}
f.oninput=()=>{$('#sqResults').textContent='';warn.textContent=''}
f.onsubmit=async e=>{
 e.preventDefault()
 if(busy)return
 const v=Object.fromEntries(new FormData(f)),file=v.file
 const body=['Quantity: '+v.qty+' '+v.unit,'Destination: '+[v.port,v.destination].filter(Boolean).join(', '),v.notes.trim(),...[...f.querySelectorAll('.sqRow')].map(r=>r.children[0].value.trim()+': '+r.children[1].value.trim()),v.price&&'Target per unit: '+v.currency+' '+v.price,v.trade&&'Trade: '+v.trade,v.payment&&'Payment: '+v.payment,v.shipping&&'Shipping: '+v.shipping,v.days&&'Lead time: '+v.days+' days',picked.size?'Preferred suppliers: '+[...picked].join(', '):'',v.docs&&'Documents: '+v.docs].filter(Boolean).join('\n')
 if(!checkName()){subject.focus();subject.scrollIntoView({block:'center'});return}
 if(body.length>2000){warn.textContent='Shorten the request by at least '+(body.length-2000)+' characters.';return}
 const spec={category:v.category,until:v.until,verified:!!v.verified,show_company:!!v.show_company,allow_chat:!!v.allow_chat,trade:v.trade,pay:v.payment}
 let uploaded=false
 busy=true;send.disabled=true;send.textContent='Posting…'
 try{
 if(sybUser?.id!==uid)throw Error('Sign in again to continue.')
 if(file.name){
 const ext={'image/jpeg':'jpg','image/png':'png','application/pdf':'pdf'}[file.type]
 if(!ext||!file.size||file.size>5242880)throw Error('Choose a JPG, PNG or PDF up to 5 MB.')
 spec.file=uid+'/'+crypto.randomUUID()+'.'+ext
 const result=await bucket().upload(spec.file,file)
 if(result.error)throw Error('Upload failed. Check your file and retry.')
 uploaded=true
 }
 const result=await save({kind:'rfq',subject:v.subject.trim(),body,rfq_spec:spec})
 if(result.error){
 if(uploaded)await bucket().remove([spec.file])
 throw Error('Request was not saved. Check your account and closing date.')
 }
 d.close()
 }catch(err){warn.textContent=err.message}
 finally{busy=false;send.disabled=false;send.textContent='Post buying request'}
}
d.showModal()
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-sq-file]')
 if(!b)return
 const r=await bucket().createSignedUrl(b.dataset.sqFile,60,{download:true})
 if(r.error)return toast('Sign in to download an attachment on an open request.')
 location.assign(r.data.signedUrl)
})
function compare(messages,uid){
 const groups=new Map()
 for(const q of messages)if(q.kind==='quote'&&q.recipient===uid&&q.parent){
 if(!groups.has(q.parent))groups.set(q.parent,[])
 groups.get(q.parent).push(q)
 }
 return [...groups.values()].filter(list=>list.length>1).map(list=>'<details class="sqCompare"><summary>Compare '+list.length+' quotes · '+safe(list[0].subject)+'</summary><div>'+list.map(q=>'<section><strong>From '+safe(q.actor.slice(0,8))+'</strong><p class="sqBody">'+safe(q.body)+'</p><button data-hub="chat" data-key="'+safe(q.id)+'">Reply</button></section>').join('')+'</div></details>').join('')
}
window.SybRFQ={open,compare,active:e=>!e.rfq_spec||e.rfq_spec.until>=today(),info:e=>{
 const s=e.rfq_spec
 return s?'<p class="sqMeta">Until '+safe(s.until)+' UTC · '+(s.verified?'Verified suppliers only':'All suppliers')+'</p>'+(s.file?'<button type="button" data-sq-file="'+safe(s.file)+'">Download '+safe(s.file.split('.').pop().toUpperCase())+'</button>':''):''
}}
})()