window.SybReviews=(()=>{
const style=document.createElement('style')
style.textContent=`
#page-product .rv{color:#18191b;display:block;font:14px/1.5 Inter26,system-ui}
.rv .rvRow,.rvRow{display:flex;align-items:center;flex-wrap:wrap;gap:7px}
.rv .rvRow>strong{font-size:29px;letter-spacing:-.04em}
.rv .rvStars{font:18px/1 system-ui;letter-spacing:1px;color:#f6b000}
.rv .rvStars i{color:#dedfe3;font-style:normal}
.rv small{font-size:12px;color:#555b64}
#page-product .rv button{background:#f3f5f7;color:#1a2028;border:0;border-radius:7px;padding:7px 10px;font-size:12px;font-weight:500;min-height:32px}
#page-product .rv :is(button[aria-pressed=true],[data-hub=review]){background:#17191c;color:#fff}
.rv .rvFilter,.rv .rvStrip{display:flex;overflow:auto;gap:6px;padding:10px 0;scrollbar-width:thin}
.rvFilter button,.rvStrip button{flex:none}
.rv article{border-top:1px solid #eceef1;padding:15px 0;display:grid;grid-template-columns:30px minmax(0,1fr);gap:10px}
.rv .rvUser{background:#edf2f8;border-radius:100%;width:30px;height:30px;display:grid;place-items:center;color:#375674;font-weight:600}
.rv .rvBody{white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0;line-height:1.55;color:#191b20}
.rv .rvRow img{width:17px;height:12px;object-fit:cover}
#page-product .rv button.rvPhoto{padding:0;overflow:hidden}
.rvPhoto img{width:86px;height:86px;display:block;object-fit:cover}
#page-product .rv button[data-hub=report],#page-product .rv button[data-hub=withdraw]{color:#596272;background:none;padding:0}
dialog.hub .rvPick{display:flex;gap:4px;border:0;padding:0;margin:10px 0}
dialog.hub .rvPick label{display:block;position:relative;margin:0;cursor:pointer}
dialog.hub .rvPick input{position:absolute;opacity:0;width:100%;height:100%;inset:0;cursor:pointer}
.rvPick span{font:32px system-ui;color:#c6cad0}
.rvPick label:has(~ label input:checked) span,.rvPick label:has(input:checked) span{color:#f6b000}
.rvPick input:focus-visible+span{outline:2px solid #333}
`
style.textContent+=`
#product-feedback .rv article{background:white;box-shadow:none;border:0;border-top:1px solid #edf0f3;border-radius:0;padding:16px 0;gap:9px;grid-template-columns:30px minmax(0,1fr)}
#product-feedback .rv .rvUser{overflow:hidden}
.rv .rvMeta{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;line-height:1.3}
.rv .rvMeta .rvStars{font-size:15px;letter-spacing:.3px;white-space:nowrap}
.rv .rvIdentity{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#484e58;white-space:nowrap}
.rv .rvNation{display:inline-flex;align-items:center;font-size:15px}
.rv .rvNation img{width:18px;height:13px;object-fit:cover;border-radius:2px;box-shadow:0 0 0 1px #0001}
.rv .rvMeta time,.rv .rvTopic{font-size:11.5px;color:#646b75;white-space:nowrap}
.rv .rvTopic{display:block;margin-top:4px}
.rv .rvDemo{padding:14px 0 0;margin-top:14px;border-top:1px solid #e2e6eb}
.rv .rvDemo summary{cursor:pointer;font-size:14px;font-weight:600;margin-bottom:4px}
.rv .rvDemo>small{display:block;margin-bottom:12px}
.rv .rvBody{font-size:14px;line-height:1.55;color:#16181d}
@media(max-width:380px){.rv .rvMeta{gap:4px 6px}.rv .rvMeta .rvStars{font-size:14px}.rv .rvMeta time{font-size:11px}}
`
document.head.append(style)
const topics=['Quality','Packaging','Value','Delivery','Service']
const options=list=>list.map(t=>'<option>'+t+'</option>').join('')
function fields(esc){
return '<fieldset class="rvPick"><legend>Rate this product</legend>'+[1,2,3,4,5].map(n=>'<label><input required type="radio" name="stars" value="'+n+'" aria-label="'+n+' stars"><span>★</span></label>').join('')+'</fieldset><label>Topic<select name="topic"><option value="">General</option>'+options(topics)+'</select></label><label>Country shown publicly<select name="nation"><option value="">Keep private</option>'+apCountries.map(a=>'<option value="'+esc(a.code)+'">'+esc(a.name)+'</option>').join('')+'</select></label><label>Public product photo (optional, up to 5 MB)<input type="file" name="picture" accept="image/jpeg,image/png,image/webp"></label>'
}
async function prepare(f,entry){
 if(!f.body.trim())throw Error('Write your review first.')
 entry.review_country=f.nation||null;entry.review_topic=f.topic||null;entry.review_photo=null
 const file=f.picture
 if(!file?.size)return
 if(file.size>5242880||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPG, PNG or WebP up to 5 MB.')
 const im=await createImageBitmap(file)
 try{
 const cv=document.createElement('canvas')
 for(const edge of [840,640,440,300]){
 const scale=Math.min(1,edge/Math.max(im.width,im.height))
 cv.width=Math.max(1,Math.round(im.width*scale));cv.height=Math.max(1,Math.round(im.height*scale))
 const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(im,0,0,cv.width,cv.height)
 const jpeg=cv.toDataURL('image/jpeg',.76).split(',')[1]
 if(jpeg.length<=95000){entry.review_photo=jpeg;return}
 }
 throw Error('Choose a smaller image.')
 }finally{im.close()}
}
async function show({reviews,table,p,tools,product,user,btn,esc,panel,rating,own}){
 let area=reviews.querySelector('.hub')
 if(!area){area=document.createElement('div');reviews.append(area)}
 area.className='hub rv';area.textContent='Loading reviews…'
 reviews.querySelector('.sy-pdp-empty')?.classList.add('hub-off')
 const current=()=>product()?.id===p.id&&tools.isConnected
 const base=()=>table().select('id,actor,stars,body,created_at,review_country,review_topic').eq('kind','review').eq('closed',false).eq('product',p.id).order('created_at',{ascending:false}).order('id')
 let rows=[]
 for(let from=0;;from+=500){
 const res=await base().range(from,from+499)
 if(!current())return
 if(res.error){area.textContent='Reviews unavailable. Try again later.';return}
 rows.push(...res.data)
 if(res.data.length<500)break
 }
 const avg=rows.length?(rows.reduce((s,r)=>s+r.stars,0)/rows.length).toFixed(1):''
 const stars=n=>'<span class="rvStars" aria-label="'+n+' out of 5">'+'★'.repeat(Math.round(n))+'<i>'+'★'.repeat(5-Math.round(n))+'</i></span>'
 function reviewer(r,demo=false){
 const hash=Array.from(String(r.actor)).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,7)
 const alias=demo?r.alias:String.fromCharCode(65+hash%26)+'***'+String.fromCharCode(97+(hash>>>8)%26)
 const variant=demo?r.variant:hash%4
 const [bg,shirt,hair,skin]=[['#dfeee9','#16645b','#241d23','#9b6040'],['#eeeaff','#5657a1','#26243d','#f1bf96'],['#ffebe1','#984426','#4a2d25','#c98058'],['#e2efff','#2b5689','#201c25','#78482d']][variant]
 const avatar='<div class="rvUser" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="'+bg+'"/><path fill="'+shirt+'" d="M3 33Q5 22 16 22T29 33Z"/><path fill="'+skin+'" d="M13 19h6v5q-3 4-6 0Z"/><ellipse cx="16" cy="14" rx="7" ry="8" fill="'+skin+'"/><path fill="'+hair+'" d="'+(variant%2?'M8 16Q5 3 16 4Q26 3 24 17L21 11Q14 14 12 9Z':'M8 15Q5 10 9 7Q9 3 14 4Q19 1 22 6Q27 7 24 16L21 10Q17 12 11 10Z')+'"/><path d="M13 15v.6m6-.6v.6M14.5 18.4q1.5 1.3 3 0" stroke="#302321" stroke-width="1.2" stroke-linecap="round" fill="none"/></svg></div>'
 const country=apCountries.find(a=>a.code===r.review_country)
 const flag=country?'<span class="rvNation" role="img" title="'+esc(country.name)+'" aria-label="'+esc(country.name)+'"><img alt="" loading="lazy" src="https://flagcdn.com/'+country.code.toLowerCase()+'.svg" onerror="this.replaceWith(document.createTextNode(\''+Array.from(country.code,c=>String.fromCodePoint(127397+c.charCodeAt(0))).join('')+'\'))"></span>':''
 const date=new Date(r.created_at)
 return avatar+'<div><div class="rvMeta">'+stars(r.stars)+'<span class="rvIdentity" title="Reviewer alias">'+esc(alias)+flag+'</span><time datetime="'+date.toISOString()+'">'+date.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+'</time></div>'+(r.review_topic?'<span class="rvTopic">'+(demo?'Demo · ':'')+esc(r.review_topic)+'</span>':'')
 }
 const total=rows.length+' rating'+(rows.length===1?'':'s')
 rating.textContent='Verified supplier · '+(avg?avg+' / 5 · '+total:'No reviews yet')
 const write=own||rows.some(r=>r.actor===user)?'':btn('review','Write review','')
 const filters=['All',...topics.filter(t=>rows.some(r=>r.review_topic===t))]
 const get=t=>t==='All'?rows:rows.filter(r=>r.review_topic===t)
 let selected='All',limit=5,rev=0,photos={}
 async function draw(){
 const seq=++rev,list=get(selected),visible=list.slice(0,limit)
 const ids=visible.filter(r=>!(r.id in photos)).map(r=>r.id)
 if(ids.length){
 const res=await table().select('id,review_photo').eq('product',p.id).eq('kind','review').eq('closed',false).in('id',ids)
 if(!current()||seq!==rev)return
 for(const r of res.data||[])photos[r.id]=r.review_photo
 }
 const photo=r=>photos[r.id]?'<button type="button" class="rvPhoto" data-image="'+esc(r.id)+'"><img loading="lazy" alt="Review photo" src="data:image/jpeg;base64,'+esc(photos[r.id])+'"></button>':''
 area.innerHTML='<div class="rvRow">'+(avg?'<strong>'+avg+'</strong>'+stars(+avg)+'<small>'+total+'</small>':'<span>No reviews yet</span>')+write+'</div><small>Community reviews · Purchases are not verified</small>'+
 (filters.length>1?'<div class="rvFilter">'+filters.map(t=>'<button data-topic="'+t+'" aria-pressed="'+(selected===t)+'">'+t+' ('+get(t).length+')</button>').join('')+'</div>':'')+
 visible.map(r=>{
 return '<article>'+reviewer(r)+'<div class="rvBody">'+esc(r.body)+'</div>'+photo(r)+'<div>'+(r.actor===user?btn('withdraw','Hide review',r.id):btn('report','Report',r.id))+'</div></div></article>'
 }).join('')+(list.length>limit?'<button data-next>Show more reviews</button>':'')+(visible.some(r=>photos[r.id])?'<h3>Review gallery</h3><div class="rvStrip">'+visible.map(photo).join('')+'</div>':'')
 if(own&&user){
 const notes=[
 [5,'Quality',/esp32|arduino|raspberry/i.test(p.title)?'The board was easy to set up. I had my first test program running in minutes.':/sensor/i.test(p.title)?'The sensor gave consistent readings in my prototype.':'The item matched the specifications and worked well in my setup.'],
 [4,'Packaging','Each unit was packed separately. A short setup guide in the box would be helpful.'],
 [5,'Service','I asked about ordering ten units and got a clear breakdown of the price and delivery options.']]
 area.insertAdjacentHTML('beforeend','<details class="rvDemo" '+(!rows.length?'open':'')+'><summary>Demo reviews · Seller preview</summary><small>Example profiles, flags and dates. Excluded from public ratings.</small>'+notes.map(([n,topic,body],i)=>'<article>'+reviewer({variant:i,alias:['A***u','K***a','M***s'][i],stars:n,review_country:['NG','GH','GB'][i],review_topic:topic,created_at:['2026-12-12T12:00Z','2026-12-08T12:00Z','2026-11-28T12:00Z'][i]},true)+'<div class="rvBody">'+esc(body)+'</div></div></article>').join('')+'</details>')
 }
 }
 area.onclick=e=>{
 if(!current())return
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.topic){selected=b.dataset.topic;limit=5;draw()}
 if(b.hasAttribute('data-next')){limit+=5;draw()}
 if(b.dataset.image)panel('Review photo','<img style="width:100%;max-height:75vh;object-fit:contain" alt="Review photo" src="data:image/jpeg;base64,'+esc(photos[b.dataset.image])+'">')
 }
 await draw()
}
return {show,fields,prepare}
})()