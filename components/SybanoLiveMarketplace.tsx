"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {Building2,ChevronRight,Globe2,Package,ShieldCheck,Heart,Search} from "lucide-react";
import {CountryFlag} from "@/components/CountryFlag";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";

type Company={id:string;name:string;country:string;business_type:string;logo_path:string|null;verification_status:string};
type Product={id:string;company_id:string;title:string;category:string;currency:string;unit_price:number|null;min_order_quantity:number;image_paths:string[]};
const bucket="sybano-company-media";
function initials(value:string){return value.trim().split(/\s+/).slice(0,2).map(x=>x.charAt(0).toUpperCase()).join("")||"SY"}
function CompanyLogo({url,name,size="normal"}:{url:string;name:string;size?:"normal"|"small"}){
 const [failed,setFailed]=useState(false);
 return <span className={"syb-live-company-logo "+(size==="small"?"is-small":"")} aria-label={name+" company logo"}>{url&&!failed?<img src={url} alt={name+" logo"} loading="lazy" onError={()=>setFailed(true)}/>:<span aria-hidden="true">{initials(name)}</span>}</span>;
}
export function SybanoLiveMarketplace({showEmpty=false,externalSearch}:{showEmpty?:boolean;externalSearch?:string}){
 const [companies,setCompanies]=useState<Company[]>([]),[products,setProducts]=useState<Product[]>([]);
 const [loaded,setLoaded]=useState(false),[error,setError]=useState("");
 const [search,setSearch]=useState("");
 const [favoriteIds,setFavoriteIds]=useState<string[]>([]);
 const [favoriteBusy,setFavoriteBusy]=useState("");
 const [favoriteMessage,setFavoriteMessage]=useState("");
 useEffect(()=>{
  let active=true;
  const load=async()=>{
   try{
    const client=getSupabaseBrowserClient(),{data:{user}}=await client.auth.getUser();
    if(!user||!active)return;
    const {data}=await client.from("sybano_saved_products").select("product_id").eq("user_id",user.id).limit(200);
    if(active)setFavoriteIds((data||[]).map(x=>x.product_id));
   }catch{}
  };void load();const refresh=()=>void load();window.addEventListener("sybano-favorites-updated",refresh);
  return()=>{active=false;window.removeEventListener("sybano-favorites-updated",refresh)}
 },[]);
 async function toggleFavorite(id:string){
  if(favoriteBusy)return;
  setFavoriteBusy(id);setFavoriteMessage("");
  try{
   const client=getSupabaseBrowserClient(),{data:{user}}=await client.auth.getUser();
   if(!user){window.location.assign("/auth?next="+encodeURIComponent("/"));return}
   const saved=favoriteIds.includes(id);
   const result=saved?await client.from("sybano_saved_products").delete().eq("user_id",user.id).eq("product_id",id):await client.from("sybano_saved_products").insert({user_id:user.id,product_id:id});
   if(result.error)throw result.error;
   setFavoriteIds(old=>saved?old.filter(x=>x!==id):[...old,id]);
   setFavoriteMessage(saved?"Product removed from your saved list.":"Product saved to your SYBANO account.");
  }catch(e){setFavoriteMessage(e instanceof Error?e.message:"Unable to update saved products.")}
  finally{setFavoriteBusy("")}
 }

 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const client=getSupabaseBrowserClient();
    const {data:businesses,error:companyError}=await client.from("sybano_companies").select("id,name,country,business_type,logo_path,verification_status").eq("verification_status","verified").order("created_at",{ascending:false}).limit(24);
    if(companyError)throw companyError;
    if(!active)return;
    const verified=(businesses||[]) as Company[];
    setCompanies(verified);
    if(verified.length){
     const {data:listings,error:productError}=await client.from("sybano_products").select("id,company_id,title,category,currency,unit_price,min_order_quantity,image_paths").eq("status","published").in("company_id",verified.map(b=>b.id)).order("created_at",{ascending:false}).limit(24);
     if(productError)throw productError;
     if(active)setProducts((listings||[]) as Product[]);
    }
   }catch(e){if(active)setError(e instanceof Error?e.message:"Unable to load seller listings.")}
   finally{if(active)setLoaded(true)}
  }
  void load();return()=>{active=false};
 },[]);
 const map=useMemo(()=>new Map(companies.map(company=>[company.id,company])),[companies]);
 const fileUrl=(path:string|null,kind:"logo"|"product")=>{
  if(!path)return "";
  const client=getSupabaseBrowserClient();
  return client.storage.from(kind==="logo"?bucket:"sybano-product-media").getPublicUrl(path).data.publicUrl;
 };
 if(!loaded)return showEmpty?<p className="syb-live-empty">Loading verified sellers and real products…</p>:null;
 if(!showEmpty&&!companies.length&&!products.length&&!error)return null;
 const keyword=(externalSearch??search).trim().toLowerCase();
 const shownCompanies=companies.filter(x=>(x.name+" "+x.country+" "+x.business_type).toLowerCase().includes(keyword));
 const shownProducts=products.filter(x=>(x.title+" "+x.category+" "+(map.get(x.company_id)?.name||"")).toLowerCase().includes(keyword));
 return <section className="container syb-live-marketplace" id="suppliers" aria-label="Verified sellers and real products">
  <header className="syb-live-section-title"><div><span className="syb-live-label"><ShieldCheck size={14}/> VERIFIED BUSINESSES</span><h2>Shop from SYBANO businesses</h2><p>Real seller profiles and published products. Business verification is required for public listings.</p></div><span className="syb-live-count"><Globe2 size={15}/> Global marketplace</span></header>
  {error&&<p className="syb-live-error" role="status">Some listings could not be loaded.</p>}
  {favoriteMessage&&<p className="syb-live-note" role="status">{favoriteMessage}</p>}
  {showEmpty&&externalSearch===undefined&&<label className="syb-live-search"><Search size={17}/><input type="search" aria-label="Search verified sellers and real products" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search real products and verified suppliers"/></label>}
  {showEmpty&&(!companies.length&&!products.length)&&!error&&<p className="syb-live-empty">No verified sellers or published products yet. Listings will appear once business verification and product approval are completed.</p>}
  {showEmpty&&keyword&&shownCompanies.length===0&&shownProducts.length===0&&<p className="syb-live-empty">No real listings match your search.</p>}
  {shownCompanies.length>0&&<div className="syb-live-suppliers" id="verified-suppliers">
   {shownCompanies.slice(0,showEmpty?24:8).map(company=><Link className="syb-live-supplier" href={"/business/"+company.id} key={company.id}>
     <CompanyLogo url={fileUrl(company.logo_path,"logo")} name={company.name}/>
     <span className="syb-live-supplier-info"><strong>{company.name}</strong><small><CountryFlag country={company.country} compact/> {company.country||"Global seller"}</small><em><ShieldCheck size={12}/> Verified business</em></span>
     <ChevronRight size={17} className="syb-live-supplier-chevron"/>
   </Link>)}
  </div>}
  {shownProducts.length>0&&<><h3 className="syb-live-products-heading">Published products</h3><div className="syb-live-products-grid">
   {shownProducts.slice(0,showEmpty?24:12).map(product=>{
    const company=map.get(product.company_id);
    if(!company)return null;
    const photo=fileUrl(product.image_paths?.[0]||null,"product");
    return <article className="syb-live-product" key={product.id}>
      <Link href={"/business/"+company.id} className="syb-live-product-image" aria-label={"View "+company.name+" products"}>
       {photo?<img src={photo} alt={product.title} loading="lazy"/>:<Package size={36}/>}
      </Link>
      <div className="syb-live-product-content">
       <strong className="syb-live-product-name">{product.title}</strong>
       <span className="syb-live-product-meta">{product.category} · Min. {product.min_order_quantity}</span>
       <span className="syb-live-product-price">{product.unit_price===null?"Request quotation":product.currency+" "+Number(product.unit_price).toLocaleString("en")}</span>
       <Link className="syb-live-product-seller" href={"/business/"+company.id}><CompanyLogo url={fileUrl(company.logo_path,"logo")} name={company.name} size="small"/><span><strong>{company.name}</strong><small><CountryFlag country={company.country} compact/> {company.country}</small></span><ShieldCheck size={14}/></Link>
       <Link className="syb-live-quote" href={"/rfq?product="+product.id}>Request quotation <ChevronRight size={14}/></Link>
       <button className={"syb-live-unsave"+(favoriteIds.includes(product.id)?" is-saved":"")} aria-pressed={favoriteIds.includes(product.id)} disabled={favoriteBusy===product.id} type="button" onClick={()=>void toggleFavorite(product.id)}><Heart size={14} fill={favoriteIds.includes(product.id)?"currentColor":"none"}/>{favoriteBusy===product.id?"Saving…":favoriteIds.includes(product.id)?"Saved":"Save product"}</button>
      </div>
     </article>;
   })}
  </div></>}
 </section>;
}
