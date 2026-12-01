"use client";
import {useEffect,useState} from "react";
import {ClipboardList,Inbox,Package,MessageSquare} from "lucide-react";
import Link from "next/link";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
type Request={id:string;buyer_id:string;product_id:string;title:string;quantity:number;unit:string;destination_country:string;message:string;created_at:string;status:string};
export function SybanoSellerIncomingRFQs(){
 const [requests,setRequests]=useState<Request[]>([]);
 const [titles,setTitles]=useState<Record<string,string>>({});
 const [loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const client=getSupabaseBrowserClient();
    const {data:{user},error:authError}=await client.auth.getUser();
    if(authError||!user)throw new Error("Sign in to see seller enquiries.");
    const {data:products,error:productError}=await client.from("sybano_products").select("id,title").eq("owner_id",user.id);
    if(productError)throw productError;
    if(!active)return;
    const names=Object.fromEntries((products||[]).map(p=>[String(p.id),String(p.title)]));
    setTitles(names);
    const ids=Object.keys(names);
    if(!ids.length)return;
    const {data,error:rfqError}=await client.from("sybano_rfqs").select("id,buyer_id,product_id,title,quantity,unit,destination_country,message,created_at,status").in("product_id",ids).order("created_at",{ascending:false}).limit(100);
    if(rfqError)throw rfqError;
    if(active)setRequests((data||[]) as Request[]);
   }catch(e){if(active)setError(e instanceof Error?e.message:"Unable to load enquiries.");}
   finally{if(active)setLoading(false)}
  }
  void load();return()=>{active=false};
 },[]);
 return <section className="syb-seller-products">
  <header className="syb-business-header"><div><span className="syb-profile-overline">SYBANO / SELLER CENTER</span><h3>Incoming buyer requests</h3><p>Real buyer RFQs linked to products owned by your company.</p></div><Inbox size={25}/></header>
  {loading?<div className="syb-biz-empty">Loading buyer enquiries…</div>:error?<div className="syb-profile-feedback error" role="alert">{error}</div>:!requests.length?<div className="syb-business-form"><ClipboardList size={31}/><h4>No buyer enquiries yet</h4><p>When buyers send a request for an approved product, it will appear here.</p></div>:requests.map(r=><article key={r.id} className="syb-business-form syb-seller-enquiry">
   <span className="syb-profile-overline"><Package size={13}/> {titles[r.product_id]||"Product enquiry"}</span>
   <h4>{r.title}</h4>
   <div className="syb-seller-enquiry-facts"><span>Quantity: <strong>{r.quantity} {r.unit}</strong></span><span>Destination: <strong>{r.destination_country}</strong></span><span>Status: <strong>{r.status}</strong></span></div>
   {r.message&&<p>{r.message}</p>}
   <small>Received {new Date(r.created_at).toLocaleString("en")}</small>
   {r.status==="open"&&<Link href={"/account?tab=messages&rfq="+r.id} className="syb-live-reply-link"><MessageSquare size={16}/> Reply to buyer</Link>}
  </article>)}
  <p className="syb-business-info">Reply to an open, product-specific RFQ through SYBANO private chat. Only the verified owner of the listed product can contact the requesting buyer through this request. Buyer phone numbers and emails are not disclosed.</p>
 </section>;
}
