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
 const alias='Member '+r.actor.slice(0,1).toUpperCase()+'***'+r.actor.slice(-1)
 const country=apCountries.find(a=>a.code===r.review_country)
 return '<article><div class="rvUser">'+alias[7]+'</div><div><div class="rvRow">'+stars(r.stars)+'<small>'+esc(alias)+'</small>'+(country?syCompanyFlag(country.name):'')+'<small>'+new Date(r.created_at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+'</small></div><div class="rvBody">'+esc(r.body)+'</div>'+photo(r)+'<div>'+(r.actor===user?btn('withdraw','Hide review',r.id):btn('report','Report',r.id))+'</div></div></article>'
 }).join('')+(list.length>limit?'<button data-next>Show more reviews</button>':'')+(visible.some(r=>photos[r.id])?'<h3>Review gallery</h3><div class="rvStrip">'+visible.map(photo).join('')+'</div>':'')
 if(own&&user){
 const notes=[
 [5,'Quality',/esp32|arduino|raspberry/i.test(p.title)?'The board was easy to set up. I had my first test program running in minutes.':/sensor/i.test(p.title)?'The sensor gave consistent readings in my prototype.':'The item matched the specifications and worked well in my setup.'],
 [4,'Packaging','Each unit was packed separately. A short setup guide in the box would be helpful.'],
 [5,'Service','I asked about ordering ten units and got a clear breakdown of the price and delivery options.']]
 area.insertAdjacentHTML('beforeend','<details '+(!rows.length?'open':'')+' style="margin-top:16px;border:1px dashed #bac4ce;border-radius:12px;padding:12px"><summary style="cursor:pointer;font-weight:600">Demo reviews · Seller preview</summary><small>Only visible to you. These examples do not count toward ratings.</small>'+notes.map(([n,topic,body],i)=>'<article><div class="rvUser">'+(i+1)+'</div><div><div class="rvRow">'+stars(n)+'<small>Demo · '+topic+'</small></div><div class="rvBody">'+body+'</div></div></article>').join('')+'</details>')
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