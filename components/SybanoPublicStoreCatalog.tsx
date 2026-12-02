"use client";
import {useMemo,useState} from "react";
import Link from "next/link";
import {ArrowRight,ChevronDown,Grid2X2,MessageSquare,Package,Search,Store} from "lucide-react";
type Item={id:string;title:string;category:string;currency:string;unit_price:number|null;min_order_quantity:number;image_paths:string[];created_at:string};
export function SybanoPublicStoreCatalog({companyId,ownerId,products,base,verified}:{companyId:string;ownerId:string;products:Item[];base:string;verified:boolean}){
 const [tab,setTab]=useState<"home"|"items"|"new"|"contact">("home"),[query,setQuery]=useState(""),[sort,setSort]=useState("default");
 const filtered=useMemo(()=>{
  const term=query.trim().toLowerCase();
  let list=products.filter(p=>(p.title+" "+p.category).toLowerCase().includes(term));
  if(tab==="new")list=list.filter(p=>Date.now()-new Date(p.created_at).getTime()<=30*86400000);
  if(sort==="low")return [...list].sort((a,b)=>(a.unit_price??Infinity)-(b.unit_price??Infinity));
  if(sort==="high")return [...list].sort((a,b)=>(b.unit_price??-1)-(a.unit_price??-1));
  if(sort==="az")return [...list].sort((a,b)=>a.title.localeCompare(b.title));
  return list;
 },[products,query,sort,tab]);
 const photo=(path:string)=>base.replace(/\/$/,"")+"/storage/v1/object/public/sybano-product-media/"+path.split("/").map(encodeURIComponent).join("/");
 return <section className="syb-public-store-products" id="store-status">
  <nav className="syb-store-tabs" aria-label="Seller storefront navigation"><button type="button" className={tab==="home"?"active":""} onClick={()=>setTab("home")}>Home</button><button type="button" className={tab==="items"?"active":""} onClick={()=>setTab("items")}>All items</button><button type="button" className={tab==="new"?"active":""} onClick={()=>setTab("new")}>New arrivals</button><button type="button" className={tab==="contact"?"active":""} onClick={()=>setTab("contact")}>Contact</button></nav>
  {tab==="contact"?<div className="syb-store-contact"><h2>Contact this seller</h2>{verified?<><p>Send this verified seller a secure SYBANO message.</p><Link href={"/account?tab=messages&seller="+ownerId}><MessageSquare size={17}/> Open secure chat</Link></>:<p>This seller is not yet verified. Messaging will become available after SYBANO approves their registration documents.</p>}</div>:<>
   <div className="syb-store-filters"><label className="syb-store-search"><Search size={19}/><input aria-label="Search this store" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search products in this shop…"/></label><label className="syb-store-sort"><span>Sort</span><ChevronDown size={13}/><select aria-label="Sort products" value={sort} onChange={e=>setSort(e.target.value)}><option value="default">Best matches</option><option value="az">Name A–Z</option><option value="low">Price low to high</option><option value="high">Price high to low</option></select></label></div>
   <p className="syb-public-store-count"><Grid2X2 size={15}/> {filtered.length} {tab==="new"?"new arrival":"published product"}{filtered.length===1?"":"s"}</p>
   {filtered.length?<div className="syb-store-products-grid">{filtered.map(p=><article key={p.id} className="syb-store-product-card"><Link className="syb-store-product-photo" href={verified?"/rfq?product="+p.id:"#store-status"}>{p.image_paths?.[0]?<img src={photo(p.image_paths[0])} alt={p.title} loading="lazy"/>:<Package size={38}/>}</Link><div className="syb-store-product-details"><strong>{p.title}</strong><small>{p.category} · Min {p.min_order_quantity}</small><b>{p.unit_price===null?"Request quotation":p.currency+" "+Number(p.unit_price).toLocaleString("en")}</b>{verified?<Link href={"/rfq?product="+p.id}>Request quote <ArrowRight size={13}/></Link>:<small>Seller verification pending</small>}</div></article>)}</div>:<p className="syb-live-empty">{products.length?"No products match your search.":"This seller has no approved products yet."}</p>}
  </>}
  <div className="syb-store-mobile-dock" aria-label="Store shortcuts"><button type="button" onClick={()=>setTab("home")}><Store size={19}/> Home</button><button type="button" onClick={()=>setTab("items")}><Package size={19}/> Items</button><Link href="/account?tab=products"><Grid2X2 size={19}/> Categories</Link><button type="button" onClick={()=>setTab("contact")}><MessageSquare size={19}/> Contact</button></div>
 </section>;
}
