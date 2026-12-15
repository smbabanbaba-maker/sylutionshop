const syRoutes=(()=>{
const pages='home rfqs products suppliers buyer buyer-report seller seller-products profile verification messages add-product'.split(' ')
const item=/^product-(?:\d+|[0-9a-f-]{36})$/i
const valid=k=>pages.includes(k)||item.test(k)
const path=k=>k==='home'?'/':item.test(k)?'/product/'+k.slice(8):'/'+k
const read=()=>{
 const hash=location.hash.slice(1)
 if(valid(hash))return hash
 const k=location.pathname.replace(/^\/|\/$/g,'').replace(/^product\//,'product-')
 return valid(k)?k:'home'
}
const hash=()=>'#'+read()
let restoring=false,store='',last=0
function paint(k){
 const root=['home','rfqs','buyer','messages'].includes(k)
 document.body.classList.toggle('syDeep',!root)
 const btn=document.getElementById('syReturn')
 if(btn)btn.hidden=root
}
function write(k){
 if(!valid(k))return
 paint(k)
 if(restoring)return
 const url=new URL(location.href)
 url.pathname=path(k)
 url.hash=''
 if(k!=='suppliers'||!store)url.searchParams.delete('store')
 else url.searchParams.set('store',store)
 store=''
 if(url.href===location.href)return
 history.pushState({syDepth:(history.state?.syDepth||0)+1},'',url.href)
}
function openStore(id){store=id;go('suppliers')}
function restore(ev){
 const k=read()
 if(ev){
  document.querySelectorAll('dialog[open]').forEach(d=>d.close())
  if(document.querySelector('#modal-container:not(.hidden)'))closeModal()
 }
 const url=new URL(location.href)
 if(valid(url.hash.slice(1))){url.hash='';url.pathname=path(k);if(k!=='suppliers')url.searchParams.delete('store');history.replaceState(history.state,'',url.href)}
 restoring=true
 try{
  paint(k)
  if(item.test(k))sybOpenProductFromHash(k.slice(8))
  else go(k)
 }finally{restoring=false}
 if(ev){document.getElementById('sy-mobile-menu-panel')?.classList.add('hidden');const y=history.state?.syY||0;const n=++last;requestAnimationFrame(()=>{if(n===last&&read()===k)window.scrollTo({top:y,behavior:'instant'})})}
}
function start(){
 const btn=document.createElement('button')
 btn.id='syReturn';btn.type='button';btn.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M10 5l-7 7 7 7M3 12h18"/></svg> Back'
 btn.onclick=()=>{if(history.state?.syDepth)history.back();else go(item.test(read())?'products':['seller-products','add-product'].includes(read())?'seller':['profile','verification','buyer-report'].includes(read())?'buyer':'home')}
 document.querySelector('main.wrap').prepend(btn)
 window.addEventListener('popstate',restore)
 window.addEventListener('hashchange',()=>{if(valid(location.hash.slice(1)))restore(true)})
 restore()
}
function visit(k){
 if(!restoring&&valid(k)&&(read()!==k||store||new URL(location.href).searchParams.has('store'))){
 history.replaceState({...history.state,syY:scrollY},'',location.href)
 }
 write(k)
}
return {start,visit,hash,openStore}
})()