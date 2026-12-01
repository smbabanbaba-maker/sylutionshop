"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ArrowRight,Heart,Package} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";

type Saved={product_id:string;created_at:string};
type Product={id:string;title:string;category:string;currency:string;unit_price:number|null;image_paths:string[];company_id:string};
export function SybanoLiveFavorites(){
 const [items,setItems]=useState<Product[]>([]),[loading,setLoading]=useState(true),[saving,setSaving]=useState(""),[error,setError]=useState("");
 async function load(){
  try{
   const client=getSupabaseBrowserClient(),{data:{user}}=await client.auth.getUser();
   if(!user)throw new Error("Sign in to view your saved listings.");
   const {data:rows,error:saveError}=await client.from("sybano_saved_products").select("product_id,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(100);
   if(saveError)throw saveError;
   const ids=(rows||[] as Saved[]).map(x=>x.product_id);
   if(!ids.length){setItems([]);setError("");return}
   const {data:products,error:productError}=await client.from("sybano_products").select("id,title,category,currency,unit_price,image_paths,company_id").in("id",ids).eq("status","published");
   if(productError)throw productError;
   const map=new Map((products||[]).map(x=>[x.id,x]));
   setItems(ids.map(x=>map.get(x)).filter((p):p is Product=>Boolean(p)));setError("");
  }catch(e){setError(e instanceof Error?e.message:"Unable to load saved products.")}
  finally{setLoading(false)}
 }
 useEffect(()=>{void load();const h=()=>void load();window.addEventListener("sybano-favorites-updated",h);return()=>window.removeEventListener("sybano-favorites-updated",h)},[]);
 async function remove(id:string){
  if(saving)return;setSaving(id);setError("");
  try{
   const client=getSupabaseBrowserClient(),{data:{user}}=await client.auth.getUser();
   if(!user)throw new Error("Sign in again.");
   const {error}=await client.from("sybano_saved_products").delete().eq("product_id",id).eq("user_id",user.id);
   if(error)throw error;
   setItems(prev=>prev.filter(x=>x.id!==id));
   window.dispatchEvent(new Event("sybano-favorites-updated"));
  }catch(e){setError(e instanceof Error?e.message:"Could not remove product.")}
  finally{setSaving("")}
 }
 const photo=(path:string)=>getSupabaseBrowserClient().storage.from("sybano-product-media").getPublicUrl(path).data.publicUrl;
 return <section className="syb-live-panel">
  <header className="syb-live-panel-head"><div><span className="syb-profile-overline">SAVED TO YOUR ACCOUNT</span><h3>Saved verified seller products</h3><p>Real published products, synchronized across your signed-in devices.</p></div><Heart size={22}/></header>
  {error&&<p role="alert" className="syb-profile-feedback error">{error}</p>}
  {loading?<p className="syb-live-empty">Loading saved products…</p>:items.length?<div className="syb-live-products-grid">{items.map(p=><article className="syb-live-product" key={p.id}>
   <Link className="syb-live-product-image" href={"/business/"+p.company_id}>{p.image_paths?.[0]?<img src={photo(p.image_paths[0])} alt={p.title} loading="lazy"/>:<Package size={30}/>}</Link>
   <div className="syb-live-product-content"><strong className="syb-live-product-name">{p.title}</strong><small>{p.category}</small><b className="syb-live-product-price">{p.unit_price===null?"Request quotation":p.currency+" "+Number(p.unit_price).toLocaleString("en")}</b><Link href={"/rfq?product="+p.id} className="syb-live-quote">Request quotation <ArrowRight size={15}/></Link><button className="syb-live-unsave" disabled={saving===p.id} onClick={()=>void remove(p.id)}><Heart size={14} fill="currentColor"/>{saving===p.id?"Removing…":"Remove from saved"}</button></div>
  </article>)}</div>:<div className="syb-live-empty"><Heart size={30}/><strong>No real products saved yet</strong><p>Save a product from the verified seller marketplace to access it here.</p><Link href="/">Browse sellers <ArrowRight size={15}/></Link></div>}
 </section>;
}
