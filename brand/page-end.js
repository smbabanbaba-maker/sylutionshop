(()=>{
 const main=document.querySelector('main.wrap')
 const end=document.createElement('nav')
 end.className='syPageEnd'
 end.setAttribute('aria-label','Page shortcuts')
 main.after(end)
 const links={
 buyer:['suppliers','buyer-report'],seller:['seller-products','rfqs'],
 'seller-products':['add-product','seller'],'buyer-report':['buyer','rfqs'],
 products:['suppliers','top'],suppliers:['products','top'],product:['products','top'],
 rfqs:['products','top'],messages:['products','suppliers'],profile:['verification','top'],
 verification:['support','top'],'add-product':['support','top']
 }
 const items={
 suppliers:['Find suppliers','M3 10l2-6h14l2 6M3 10q3 5 6 0 3 5 6 0 3 5 6 0M5 13v7h14v-7M10 20v-5h4v5'],
 products:['Browse products','M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10'],
 'buyer-report':['Buyer report','M4 3v17h17M9 15v-4m5 4V5m5 10V8'],
 'seller-products':['My products','M3 5h18v4H3zM5 9v11h14V9M10 13h4'],
 'add-product':['Add product','M12 4v16M4 12h16'],
 buyer:['Buyer center','M3 10l9-7 9 7v10H3zM10 20v-7h4v7'],
 seller:['Seller center','M3 10l9-7 9 7v10H3zM10 20v-7h4v7'],
 rfqs:['Buying requests','M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h4'],
 verification:['Verification','M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 11l3 3 5-5'],
 support:['Email support','M2 5h20v14H2zM2 5l10 8L22 5'],
 top:['Back to top','M5 11l7-7 7 7M12 4v16']
 }
 const bars=[...document.querySelectorAll('nav.bottom-nav,#page-product .sx-strip')]
 function size(){
 let height=0
 for(const bar of bars){
 const rect=bar.getBoundingClientRect()
 if(getComputedStyle(bar).position==='fixed'&&Math.abs(rect.bottom-innerHeight)<3)height=Math.max(height,Math.ceil(rect.height))
 }
 document.body.style.setProperty('--sfBar',height+'px')
 }
 function render(){
 const id=main.querySelector('.page.active')?.id.slice(5)
 end.hidden=!links[id]
 end.innerHTML=(links[id]||[]).map(key=>{
 const [label,path]=items[key]
 const tag=key==='support'?'a':'button'
 const attr=key==='support'?'href="mailto:info@sybano.com"':key==='top'?'type="button" data-up':'type="button" data-go="'+key+'"'
 return '<'+tag+' '+attr+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+label+'</'+tag+'>'
 }).join('')
 size()
 }
 end.addEventListener('click',e=>{if(e.target.closest('[data-up]'))window.scrollTo(0,0)})
 const observer=new MutationObserver(render)
 main.querySelectorAll('.page').forEach(p=>observer.observe(p,{attributeFilter:['class']}))
 if(window.ResizeObserver){const ro=new ResizeObserver(size);bars.forEach(b=>ro.observe(b))}
 window.addEventListener('resize',size)
 render()
})()
;(()=>{
 const byId=id=>document.getElementById(id)
 for(const [input,filters,count] of [
 ['product-search',['product-category','product-sort'],'product-count'],
 ['supplier-search',['supplier-country'],'supplier-count'],
 ['syb-sp-search',['syb-sp-filter'],'syb-sp-count']
 ]){
 const search=byId(input),fields=filters.map(byId),total=byId(count)
 if(!search||!total||fields.some(f=>!f))continue
 total.setAttribute('role','status')
 const reset=document.createElement('button')
 reset.type='button'
 reset.className='syClearFilters'
 reset.textContent='Reset filters'
 total.after(reset)
 function update(){
 reset.hidden=!search.value&&!fields.some(f=>f.value!=='all'&&f.value!=='default'&&f.value!=='')
 }
 search.addEventListener('input',update)
 fields.forEach(f=>f.addEventListener('change',update))
 reset.onclick=()=>{
 search.value=''
 fields.forEach(f=>f.value=f.id==='product-sort'?'default':'all')
 fields[0].dispatchEvent(new Event('change',{bubbles:true}))
 update()
 search.focus()
 }
 new MutationObserver(update).observe(total,{childList:true,subtree:true,characterData:true})
 window.addEventListener('pageshow',update)
 update()
 }
})()