"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ArrowRight,Building2,ExternalLink,Package,RefreshCw,ShieldCheck,Store} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";

type Company={id:string;name:string;country:string;description:string|null;logo_path:string|null;cover_path:string|null;verification_status:string};
type Product={id:string;title:string;status:string;category:string;currency:string;unit_price:number|null;image_paths:string[]};
export function SybanoMyShop(){
 const [company,setCompany]=useState<Company|null>(null);
 const [products,setProducts]=useState<Product[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 async function load(){
  setLoading(true);setError("");
  try{
   const supabase=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||!user)throw new Error("Sign in to access your own shop.");
   const {data:companies,error:companyError}=await supabase.from("sybano_companies")
    .select("id,name,country,description,logo_path,cover_path,verification_status")
    .eq("owner_id",user.id).order("created_at",{ascending:true}).limit(1);
   if(companyError)throw companyError;
   const own=(companies?.[0]||null) as Company|null;
   setCompany(own);
   if(!own){setProducts([]);return}
   const {data:items,error:productsError}=await supabase.from("sybano_products")
    .select("id,title,status,category,currency,unit_price,image_paths")
    .eq("owner_id",user.id).eq("company_id",own.id)
    .order("created_at",{ascending:false}).limit(100);
   if(productsError)throw productsError;
   setProducts((items||[]) as Product[]);
  }catch(e){setError(e instanceof Error?e.message:"Could not load your shop.")}
  finally{setLoading(false)}
 }
 useEffect(()=>{void load();const refresh=()=>{void load()};window.addEventListener("sybano-account-profile-updated",refresh);return()=>window.removeEventListener("sybano-account-profile-updated",refresh)},[]);
 const client=getSupabaseBrowserClient();
 const media=(bucket:string,path:string|null)=>path?client.storage.from(bucket).getPublicUrl(path).data.publicUrl:"";
 const verified=company?.verification_status==="verified";
 return <section className="syb-live-panel syb-my-shop">
  <header className="syb-live-panel-head"><div><span className="syb-profile-overline">SELLER CENTER / MY SHOP</span><h3>My Shop</h3><p>Manage and preview your own company storefront from this dashboard.</p></div><button type="button" onClick={()=>void load()} disabled={loading}><RefreshCw size={16}/> Refresh</button></header>
  {error&&<p className="syb-profile-feedback error" role="alert">{error}</p>}
  {loading?<p className="syb-live-empty">Loading your shop…</p>:!company?<div className="syb-live-empty"><Building2 size={27}/><p>You do not have a company shop yet. Create your business profile to start.</p><Link href="/account?tab=profile">Create company profile <ArrowRight size={16}/></Link></div>:<>
   <div className="syb-my-shop-banner" style={{border:"1px solid #dce5ed",borderRadius:14,overflow:"hidden",background:"#fff"}}>
    <div style={{height:130,background:"#ecf2f6"}}>{company.cover_path&&<img src={media("sybano-company-media",company.cover_path)} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>}</div>
    <div style={{padding:"16px",display:"flex",alignItems:"center",gap:14,flexWrap:"wrap"}}>
     {company.logo_path?<img src={media("sybano-company-media",company.logo_path)} alt={company.name+" logo"} style={{width:56,height:56,objectFit:"contain",borderRadius:9}}/>:<Store size={35}/>}
     <div style={{flex:"1 1 180px"}}><h4 style={{margin:0}}>{company.name}</h4><p style={{margin:"4px 0 0"}}>{company.country} · {verified?"Verified seller":"Private shop preview"}</p></div>
     {verified?<Link href={"/business/"+company.id} className="syb-business-primary"><ExternalLink size={16}/> View public shop</Link>:<Link href="/account?tab=verification" className="syb-business-secondary"><ShieldCheck size={16}/> Verify business</Link>}
    </div>
   </div>
   {!verified&&<p className="syb-live-note">Only you can see this shop preview. Your public shop becomes available after SYBANO approves your business documents.</p>}
   <div className="syb-live-panel-actions syb-live-dashboard-shortcuts">
    <Link href="/account?tab=add-product"><Package size={16}/> Add product</Link>
    <Link href="/account?tab=my-products"><Package size={16}/> Manage products</Link>
    <Link href="/account?tab=profile"><Building2 size={16}/> Company profile</Link>
   </div>
   <h4>My products ({products.length})</h4>
   {products.length?<div className="syb-live-activity-list">{products.map(item=><Link key={item.id} href="/account?tab=my-products"><Package size={17}/><span><strong>{item.title}</strong><small>{item.category} · {item.status} · {item.unit_price==null?"Request quotation":item.currency+" "+Number(item.unit_price).toLocaleString("en")}</small></span><ArrowRight size={15}/></Link>)}</div>:<p className="syb-live-empty">Your shop has no products yet. Add your first product to get started.</p>}
  </>}
 </section>;
}
