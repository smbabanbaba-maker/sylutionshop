"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ArrowRight,RefreshCw,Star,Trash2} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";

type Quote={id:string;seller_id:string;description:string;created_at:string};
type Company={id:string;owner_id:string;name:string};
type Review={id:string;quotation_id:string;company_id:string;rating:number;comment:string;status:string;created_at:string};
export function SybanoBuyerReviews(){
 const [quotes,setQuotes]=useState<Quote[]>([]),[companies,setCompanies]=useState<Company[]>([]);
 const [reviews,setReviews]=useState<Review[]>([]),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false);
 const [selected,setSelected]=useState(""),[rating,setRating]=useState(5),[comment,setComment]=useState("");
 const [editing,setEditing]=useState<string|null>(null),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function load(){
  setLoading(true);setError("");
  try{
   const client=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await client.auth.getUser();
   if(authError||!user)throw new Error("Sign in to manage reviews.");
   const [q,r]=await Promise.all([
    client.from("sybano_quotations").select("id,seller_id,description,created_at").eq("buyer_id",user.id).eq("status","accepted").order("created_at",{ascending:false}).limit(100),
    client.from("sybano_seller_reviews").select("id,quotation_id,company_id,rating,comment,status,created_at").eq("buyer_id",user.id).order("created_at",{ascending:false}).limit(100)
   ]);
   if(q.error)throw q.error;if(r.error)throw r.error;
   const accepted=(q.data||[]) as Quote[];
   const owners=[...new Set(accepted.map(x=>x.seller_id))];
   let businesses:Company[]=[];
   if(owners.length){
    const {data,error}=await client.from("sybano_companies").select("id,owner_id,name").in("owner_id",owners).eq("verification_status","verified");
    if(error)throw error;
    businesses=(data||[]) as Company[];
   }
   setQuotes(accepted);setCompanies(businesses);setReviews((r.data||[]) as Review[]);
  }catch(e){setError(e instanceof Error?e.message:"Unable to load reviews.")}
  finally{setLoading(false)}
 }
 useEffect(()=>{void load()},[]);
 const companyFor=(quote:Quote)=>companies.find(c=>c.owner_id===quote.seller_id);
 const options=quotes.filter(q=>Boolean(companyFor(q))&&!reviews.some(r=>r.quotation_id===q.id));
 function reset(){setEditing(null);setSelected("");setRating(5);setComment("");setError("");}
 async function save(e:React.FormEvent){
  e.preventDefault();if(saving)return;
  if(!Number.isInteger(rating)||rating<1||rating>5||comment.length>2000){setError("Choose 1–5 stars and a comment of up to 2,000 characters.");return}
  const quote=quotes.find(q=>q.id===selected);
  const business=quote&&companyFor(quote);
  if(!quote||!business){setError("Select an eligible accepted quotation.");return}
  setSaving(true);setError("");setNotice("");
  try{
   const client=getSupabaseBrowserClient();const {data:{user}}=await client.auth.getUser();
   if(!user)throw new Error("Sign in again.");
   const payload={rating,comment:comment.trim(),updated_at:new Date().toISOString()};
   if(editing){
    const previous=reviews.find(x=>x.id===editing);
    if(!previous||previous.status!=="pending"||previous.quotation_id!==quote.id)throw new Error("Only pending reviews can be edited.");
    const {error}=await client.from("sybano_seller_reviews").update(payload).eq("id",editing).eq("buyer_id",user.id);
    if(error)throw error;
   }else{
    const {error}=await client.from("sybano_seller_reviews").insert({...payload,quotation_id:quote.id,company_id:business.id,buyer_id:user.id,status:"pending"});
    if(error)throw error;
   }
   reset();setNotice("Your review was saved and is pending moderation. It is not publicly displayed.");
   await load();
  }catch(e){setError(e instanceof Error?e.message:"Could not save review.")}
  finally{setSaving(false)}
 }
 async function remove(item:Review){
  if(saving||item.status!=="pending"||!window.confirm("Delete this pending review?"))return;
  setSaving(true);setError("");setNotice("");
  try{
   const client=getSupabaseBrowserClient();const {data:{user}}=await client.auth.getUser();
   if(!user)throw new Error("Sign in again.");
   const {data,error}=await client.from("sybano_seller_reviews").delete().eq("id",item.id).eq("buyer_id",user.id).eq("status","pending").select("id");
   if(error)throw error;if(!data?.length)throw new Error("Review was not deleted.");
   reset();setNotice("Review deleted.");await load();
  }catch(e){setError(e instanceof Error?e.message:"Could not delete review.")}
  finally{setSaving(false)}
 }
 return <section className="syb-live-panel">
  <header className="syb-live-panel-head"><div><span className="syb-profile-overline">BUYER WORKSPACE / REVIEWS</span><h3>Manage Reviews</h3><p>Review verified suppliers only after a quotation has been accepted.</p></div><button type="button" disabled={saving||loading} onClick={()=>void load()}><RefreshCw size={16}/> Refresh</button></header>
  {error&&<p className="syb-profile-feedback error" role="alert">{error}</p>}
  {notice&&<p className="syb-profile-feedback success" role="status">{notice}</p>}
  {loading?<p className="syb-live-empty">Loading reviews…</p>:<>
   {options.length>0||editing?<form onSubmit={e=>void save(e)} className="syb-live-report-form">
    <h4>{editing?"Edit pending review":"Write a supplier review"}</h4>
    <label>Accepted quotation<select value={selected} onChange={e=>setSelected(e.target.value)} required disabled={Boolean(editing)}><option value="">Choose an accepted quotation</option>{(editing?quotes.filter(q=>q.id===selected):options).map(q=><option key={q.id} value={q.id}>{companyFor(q)?.name||"Seller"} · {q.description.slice(0,75)}</option>)}</select></label>
    <label>Rating<select value={rating} onChange={e=>setRating(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option value={n} key={n}>{n} star{n===1?"":"s"}</option>)}</select></label>
    <label>Your feedback<textarea rows={4} maxLength={2000} value={comment} onChange={e=>setComment(e.target.value)} placeholder="Describe your experience accurately and respectfully."/></label>
    <div className="syb-live-panel-actions"><button type="submit" disabled={saving}>{saving?"Saving…":editing?"Save changes":"Submit for review"}</button>{editing&&<button type="button" onClick={reset} disabled={saving}>Cancel edit</button>}</div>
   </form>:<p className="syb-live-empty">No new reviews can be submitted yet. Reviews are available after you accept a quotation from a verified seller.</p>}
   <h4>Your reviews ({reviews.length})</h4>
   {reviews.length?<div className="syb-live-activity-list">{reviews.map(r=><article key={r.id} style={{padding:"12px 0",borderBottom:"1px solid #e2e8ef"}}>
     <strong><Star size={15} fill="currentColor" style={{display:"inline"}}/> {r.rating}/5 · {companies.find(c=>c.id===r.company_id)?.name||"Supplier"} · {r.status}</strong>
     <p>{r.comment||"No comment provided."}</p><small>Submitted {new Date(r.created_at).toLocaleDateString()}</small>
     {r.status==="pending"&&<div className="syb-live-panel-actions"><button type="button" disabled={saving} onClick={()=>{setEditing(r.id);setSelected(r.quotation_id);setRating(r.rating);setComment(r.comment);setError("");setNotice("")}}>Edit</button><button type="button" disabled={saving} onClick={()=>void remove(r)}><Trash2 size={14}/> Delete</button></div>}
    </article>)}</div>:<p className="syb-live-empty">No reviews submitted yet.</p>}
   <p className="syb-live-note">Reviews are private until approved by a future moderation process. This page does not confirm payment, delivery or completed transactions.</p>
   <Link href="/account?tab=quotations">Manage quotations <ArrowRight size={14} style={{display:"inline"}}/></Link>
  </>}
 </section>;
}
