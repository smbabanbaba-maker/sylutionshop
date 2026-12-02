"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {ArrowRight,Building2,ChevronDown,ClipboardList,Copy,ExternalLink,Grid2X2,MessageSquare,Package,Plus,RefreshCw,Search,Share2,ShieldCheck,Store} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
type Company={id:string;name:string;country:string;description:string|null;logo_path:string|null;cover_path:string|null;verification_status:string;business_type:string;categories:string;website:string};
type Product={id:string;title:string;status:string;category:string;currency:string;unit_price:number|null;image_paths:string[];created_at:string;min_order_quantity:number};
type Tab="home"|"items"|"new"|"contact";
export function SybanoMyShop(){
 const [company,setCompany]=useState<Company|null>(null);
 const [products,setProducts]=useState<Product[]>([]);
 const [loading,setLoading]=useState(true),[error,setError]=useState(""),[shareMessage,setShareMessage]=useState("");
 const [tab,setTab]=useState<Tab>("home"),[search,setSearch]=useState(""),[sort,setSort]=useState("new");
 async function load(){
  setLoading(true);setError("");
  try{
   const supabase=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||!user)throw new Error("Sign in to access your own shop.");
   const {data:companies,error:companyError}=await supabase.from("sybano_companies")
    .select("id,name,country,description,logo_path,cover_path,verification_status,business_type,categories,website")
    .eq("owner_id",user.id).order("created_at",{ascending:true}).limit(1);
   if(companyError)throw companyError;
   const own=(companies?.[0]||null) as Company|null;
   setCompany(own);
   if(!own){setProducts([]);return}
   const {data:items,error:productsError}=await supabase.from("sybano_products")
    .select("id,title,status,category,currency,unit_price,image_paths,created_at,min_order_quantity")
    .eq("owner_id",user.id).eq("company_id",own.id)
    .order("created_at",{ascending:false}).limit(200);
   if(productsError)throw productsError;
   setProducts((items||[]) as Product[]);
  }catch(e){setError(e instanceof Error?e.message:"Could not load your shop.")}
  finally{setLoading(false)}
 }
 useEffect(()=>{void load();const refresh=()=>void load();window.addEventListener("sybano-account-profile-updated",refresh);return()=>window.removeEventListener("sybano-account-profile-updated",refresh)},[]);
 const client=getSupabaseBrowserClient();
 const media=(bucket:string,path:string|null)=>path?client.storage.from(bucket).getPublicUrl(path).data.publicUrl:"";
 const verified=company?.verification_status==="verified";
 const shopLink=company?"https://sybano.com/business/"+company.id:"";
 async function copyLink(){
  if(!shopLink)return;
  try{
   await navigator.clipboard.writeText(shopLink);
   setShareMessage("Shop link copied. You can send it to customers.");
  }catch{
   setShareMessage("Copy the shop link shown below to share with customers.");
  }
 }
 async function shareLink(){
  if(!shopLink)return;
  if(typeof navigator.share==="function"){
   try{await navigator.share({title:company?.name+" | SYBANO shop",text:"Visit our SYBANO store",url:shopLink});setShareMessage("Shop share dialog opened.");return;}
   catch(e){if((e as Error)?.name==="AbortError")return;}
  }
  await copyLink();
 }
 const visible=useMemo(()=>{
  let list=products.filter(item=>(item.title+" "+item.category).toLowerCase().includes(search.trim().toLowerCase()));
  if(tab==="new")list=list.filter(item=>Date.now()-new Date(item.created_at).getTime()<=30*86400000);
  if(sort==="low")list=[...list].sort((a,b)=>(a.unit_price??Infinity)-(b.unit_price??Infinity));
  if(sort==="high")list=[...list].sort((a,b)=>(b.unit_price??-1)-(a.unit_price??-1));
  if(sort==="popular")list=[...list].sort((a,b)=>(a.title||"").localeCompare(b.title||""));
  return list;
 },[products,search,sort,tab]);
 return <section className="syb-my-store" aria-label="Your own seller shop">
  <header className="syb-my-store-toolbar"><div><span className="syb-profile-overline">SELLER CENTER / SHOP STOREFRONT</span><h2>My Shop</h2><p>Your own shareable shop, with products from your registered company account.</p></div><button type="button" onClick={()=>void load()} disabled={loading}><RefreshCw size={16}/> Refresh</button></header>
  {error&&<p className="syb-profile-feedback error" role="alert">{error}</p>}
  {error&&<Link href="/auth?next=%2Fshop" className="syb-store-action">Sign in to your shop <ArrowRight size={15}/></Link>}
  {loading?<p className="syb-live-empty">Loading your shop…</p>:!company?<div className="syb-live-empty"><Building2 size={27}/><p>You do not have a company shop yet. Create a business profile first.</p><Link href="/account?tab=profile">Create company profile <ArrowRight size={16}/></Link></div>:<>
   <div className="syb-store-head">
    <div className="syb-store-cover">{company.cover_path?<img src={media("sybano-company-media",company.cover_path)} alt={company.name+" shop cover"}/>:<div className="syb-store-cover-pattern"><Store size={44}/><span>SYBANO GLOBAL TRADE</span></div>}</div>
    <div className="syb-store-identity">
     <div className="syb-store-logo">{company.logo_path?<img src={media("sybano-company-media",company.logo_path)} alt={company.name+" logo"}/>:<Store size={27}/>}</div>
     <div className="syb-store-title"><h3>{company.name}</h3><small>{company.country}{company.business_type?" · "+company.business_type:""}</small><div className={"syb-store-verified"+(verified?" yes":"")}><ShieldCheck size={13}/>{verified?"Verified business":"Shop preview · Not yet verified"}</div></div>
     <div className="syb-store-actions">
      <Link href="/account?tab=profile"><Building2 size={15}/> Edit shop</Link>
      <Link className="syb-store-cta" href={"/business/"+company.id}><ExternalLink size={15}/> View public shop</Link>
      <button type="button" className="syb-store-action" onClick={()=>void copyLink()}><Copy size={15}/> Copy link</button>
      <button type="button" className="syb-store-action" onClick={()=>void shareLink()}><Share2 size={15}/> Share Shop</button>
     </div>
    </div>
    {!verified&&<div className="syb-store-review-warning"><ShieldCheck size={17}/> Your shop can be viewed by anyone with its link, but it is marked Not Verified until SYBANO approves your documents. New buyer chats and quotation requests require verification. <Link href="/account?tab=verification">Verification Center <ArrowRight size={13}/></Link></div>}
   </div>
   <div className="syb-store-share-bar">
    <span>Share this shop with buyers</span>
    <div><input aria-label="Your public shop link" type="text" readOnly value={shopLink} onFocus={e=>e.currentTarget.select()}/>
    <button type="button" onClick={()=>void copyLink()}><Copy size={15}/> Copy</button></div>
    {shareMessage&&<small role="status">{shareMessage}</small>}
   </div>
   <nav className="syb-store-tabs" aria-label="Your shop sections">
    {([["home","Home"],["items","All items"],["new","New arrivals"],["contact","Contact"]] as [Tab,string][]).map(([id,name])=><button type="button" key={id} aria-current={tab===id?"page":undefined} className={tab===id?"active":""} onClick={()=>setTab(id)}>{name}</button>)}
   </nav>
   {tab==="contact"?<div className="syb-store-contact"><h3>Customer enquiries</h3><p>Buyers contact your verified shop through SYBANO private messaging. Check and reply from your seller dashboard.</p><Link href="/account?tab=messages"><MessageSquare size={17}/> Open Messages</Link><Link href="/account?tab=incoming"><ClipboardList size={17}/> Incoming Requests</Link><Link href="/account?tab=quotations"><ClipboardList size={17}/> Quotations</Link></div>:<>
    {tab==="home"&&<div className="syb-store-summary"><strong>{products.length} products</strong><span>{products.filter(x=>x.status==="published").length} published</span><span>{products.filter(x=>x.status==="submitted").length} under review</span></div>}
    <div className="syb-store-filters">
     <label className="syb-store-search"><Search size={19}/><input aria-label="Search products in your shop" placeholder="Search your shop products…" value={search} onChange={e=>setSearch(e.target.value)}/></label>
     <label className="syb-store-sort">Sort <ChevronDown size={13}/><select value={sort} aria-label="Sort your products" onChange={e=>setSort(e.target.value)}><option value="new">Newest</option><option value="popular">Name A–Z</option><option value="low">Price: Low to high</option><option value="high">Price: High to low</option></select></label>
    </div>
    <div className="syb-store-tags"><span><Grid2X2 size={14}/> Best matches</span><span>{tab==="new"?"Added in the last 30 days":"All categories"}</span><Link href="/account?tab=add-product"><Plus size={14}/> Add new product</Link></div>
    {visible.length?<div className="syb-store-products-grid">{visible.map(item=><article key={item.id} className="syb-store-product-card">
     <Link href="/account?tab=my-products" className="syb-store-product-photo">{item.image_paths?.[0]?<img src={media("sybano-product-media",item.image_paths[0])} alt={item.title} loading="lazy"/>:<Package size={37}/>}<span>{item.status}</span></Link>
     <div className="syb-store-product-details"><strong>{item.title}</strong><small>{item.category} · Minimum {item.min_order_quantity}</small><b>{item.unit_price===null?"Request quotation":item.currency+" "+Number(item.unit_price).toLocaleString("en")}</b><Link href="/account?tab=my-products">Manage listing <ArrowRight size={13}/></Link></div>
    </article>)}</div>:<div className="syb-live-empty"><Package size={27}/><p>{products.length?"No products match this filter.":"Your shop has no products yet."}</p><Link href="/account?tab=add-product">Add your first product <ArrowRight size={15}/></Link></div>}
   </>}
   <div className="syb-store-mobile-dock" aria-label="Shop shortcuts"><button type="button" onClick={()=>setTab("home")}><Store size={19}/> Home</button><button type="button" onClick={()=>setTab("items")}><Package size={19}/> Items</button><Link href="/account?tab=add-product"><Plus size={19}/> Add</Link><button type="button" onClick={()=>setTab("contact")}><MessageSquare size={19}/> Contact</button></div>
  </>}
 </section>;
}
