// Public catalog only. All reads use the anonymous storefront permissions.
const base='https://sybano.com'
const endpoint='https://czfbijtpwfypilrofssz.supabase.co'
const headers={apikey:'sb_publishable_bQvzHHy0O5pBwZ0OP0DCbQ_kW-mxMux'}
const escape=value=>String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const url=id=>base+'/api/catalog?id='+id
export default async function handler(req,res){
 res.setHeader('X-Content-Type-Options','nosniff')
 const {id,feed}=req.query
 const sitemap=feed==='sitemap'
 if(!sitemap&&(typeof id!=='string'||!(/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/).test(id)))return res.status(404).end()
 try{
 const response=await fetch(endpoint+'/rest/v1/sybano_products?status=eq.published&order=created_at.desc&limit=100&select='+(sitemap?'id':'id,title,category,unit,currency,unit_price,image_paths&id=eq.'+id),{headers,signal:AbortSignal.timeout(6000)})
 if(!response.ok)throw Error()
 const data=await response.json()
 if(sitemap){
 res.setHeader('Content-Type','application/xml; charset=utf-8')
 return res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[base+'/',...data.map(p=>url(p.id))].map(x=>'<url><loc>'+escape(x)+'</loc></url>').join('')+'</urlset>')
 }
 const p=data[0]
 if(!p)return res.status(404).end('Listing unavailable')
 const title=escape(p.title)+' | SYBANO'
 const summary=escape([p.category,p.unit_price?p.currency+' '+p.unit_price+' / '+p.unit:'Request a quote','Confirm price and availability with the supplier'].join(' · '))
 const image=p.image_paths?.[0]?endpoint+'/storage/v1/object/public/sybano-product-media/'+p.image_paths[0].split('/').map(encodeURIComponent).join('/'):''
 const page=await fetch(base+'/',{signal:AbortSignal.timeout(7000)})
 if(!page.ok)throw Error()
 const html=await page.text()
 const tags='<title>'+title+'</title><link rel="canonical" href="'+url(id)+'"><meta name="description" content="'+summary+'"><meta property="og:title" content="'+title+'"><meta property="og:type" content="website"><meta property="og:url" content="'+url(id)+'"><meta property="og:description" content="'+summary+'">'+(image?'<meta property="og:image" content="'+escape(image)+'">':'')+'<script>history.replaceState(null,"","/#product-'+id+'")</script>'
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.end(html.replace(/<title>[^<]*<\/title>/i,'').replace(/<meta name="description"[^>]*>/i,'').replace('<head>',()=>'<head>'+tags))
 }catch{res.setHeader('Retry-After','60');res.status(503).end('Catalog temporarily unavailable')}
}