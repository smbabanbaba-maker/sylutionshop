"use client";
import {useEffect,useState} from "react";
import {ArrowRight,CheckCircle2,ClipboardList,FileText,RefreshCw,Send,XCircle} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";

type Conversation={id:string;buyer_id:string;seller_id:string;created_at:string};
type Quote={id:string;conversation_id:string;buyer_id:string;seller_id:string;description:string;currency:string;total:number;status:string;created_at:string};
const date=(value:string)=>new Date(value).toLocaleDateString(undefined,{dateStyle:"medium"});
export function SybanoLiveQuotations({sellerMode}:{sellerMode:boolean}){
 const [userId,setUserId]=useState(""),[conversations,setConversations]=useState<Conversation[]>([]),[quotes,setQuotes]=useState<Quote[]>([]);
 const [conversationId,setConversationId]=useState(""),[description,setDescription]=useState(""),[currency,setCurrency]=useState("USD"),[total,setTotal]=useState("");
 const [showForm,setShowForm]=useState(false),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function load(){
  try{
   const client=getSupabaseBrowserClient(),{data:{user}}=await client.auth.getUser();
   if(!user)throw new Error("Sign in to manage quotations.");
   setUserId(user.id);
   const {data:threads,error:threadError}=await client.from("sybano_conversations").select("id,buyer_id,seller_id,created_at").eq(sellerMode?"seller_id":"buyer_id",user.id).order("created_at",{ascending:false}).limit(100);
   if(threadError)throw threadError;
   setConversations((threads||[]) as Conversation[]);
   const {data,error:quoteError}=await client.from("sybano_quotations").select("id,conversation_id,buyer_id,seller_id,description,currency,total,status,created_at").eq(sellerMode?"seller_id":"buyer_id",user.id).order("created_at",{ascending:false}).limit(100);
   if(quoteError)throw quoteError;
   setQuotes((data||[]) as Quote[]);setError("");
  }catch(e){setError(e instanceof Error?e.message:"Failed to load quotations.")}
  finally{setLoading(false)}
 }
 useEffect(()=>{void load()},[sellerMode]);
 async function create(e:React.FormEvent){
  e.preventDefault();if(busy)return;
  const thread=conversations.find(x=>x.id===conversationId);
  if(!thread||!sellerMode||thread.seller_id!==userId){setError("Choose an existing buyer conversation.");return}
  if(description.trim().length<5||description.trim().length>4000||!Number.isFinite(Number(total))||Number(total)<0||total.trim()===""||!/^[A-Z]{3}$/.test(currency)){setError("Enter a description, valid amount and currency.");return}
  setBusy(true);setError("");setNotice("");
  try{
   const client=getSupabaseBrowserClient();
   const {error}=await client.from("sybano_quotations").insert({conversation_id:thread.id,seller_id:userId,buyer_id:thread.buyer_id,description:description.trim(),currency,total:Number(total),status:"draft"});
   if(error)throw error;
   setShowForm(false);setDescription("");setTotal("");setConversationId("");setNotice("Quotation saved securely as a private draft. It has not been sent to the buyer.");await load();
  }catch(e){setError(e instanceof Error?e.message:"Could not save quote.")}
  finally{setBusy(false)}
 }
 async function change(item:Quote,status:"sent"|"accepted"|"declined"){
  if(busy)return;
  if(status==="sent"&&(!sellerMode||item.seller_id!==userId||item.status!=="draft"))return;
  if(status!=="sent"&&(sellerMode||item.buyer_id!==userId||item.status!=="sent"))return;
  setBusy(true);setError("");setNotice("");
  try{
   const client=getSupabaseBrowserClient();
   const {data:{user}}=await client.auth.getUser();
   if(!user||user.id!==userId)throw new Error("Sign in again.");
   const {data,error}=await client.from("sybano_quotations").update({status}).eq("id",item.id).eq("status",item.status).select("id").single();
   if(error||!data)throw error||new Error("Quotation status could not be updated.");
   setNotice(status==="sent"?"Quotation sent to the buyer's SYBANO account.":status==="accepted"?"Quotation accepted. Payment and delivery remain outside SYBANO.":"Quotation declined.");
   await load();
  }catch(e){setError(e instanceof Error?e.message:"Could not update quotation.")}
  finally{setBusy(false)}
 }
 return <section className="syb-live-panel">
  <header className="syb-live-panel-head"><div><span className="syb-profile-overline">SYBANO / TRADE</span><h3>Quotations</h3><p>{sellerMode?"Create quotations for buyers who have contacted your business.":"Review quotations sent by your sellers."}</p></div><div className="syb-live-panel-actions"><button type="button" onClick={()=>void load()}><RefreshCw size={15}/> Refresh</button>{sellerMode&&<button type="button" className="syb-live-primary" onClick={()=>setShowForm(v=>!v)}><FileText size={15}/>{showForm?"Close form":"Create quotation"}</button>}</div></header>
  {sellerMode&&showForm&&<form onSubmit={create} className="syb-live-report-form">
   <h4>New quotation draft</h4>
   <label>Buyer conversation<select required value={conversationId} onChange={e=>setConversationId(e.target.value)}><option value="">Select buyer conversation</option>{conversations.map(t=><option key={t.id} value={t.id}>Buyer {t.buyer_id.slice(0,8)} · {date(t.created_at)}</option>)}</select></label>
   {!conversations.length&&<p className="syb-live-note">No buyer conversations yet. A buyer must contact your company before you can create a quotation.</p>}
   <label>Products and trade terms<textarea required minLength={5} maxLength={4000} rows={4} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Product specifications, quantities, delivery, validity and payment terms…"/></label>
   <label>Currency<select value={currency} onChange={e=>setCurrency(e.target.value)}>{["USD","EUR","GBP","NGN","CNY","INR","AED","CAD","AUD","ZAR","GHS","JPY"].map(x=><option key={x}>{x}</option>)}</select></label>
   <label>Total quotation amount<input required min="0" step="0.01" type="number" value={total} onChange={e=>setTotal(e.target.value)} placeholder="0.00"/></label>
   <button className="syb-live-primary" disabled={busy||!conversations.length} type="submit"><ClipboardList size={16}/>{busy?"Saving…":"Save quotation draft"}</button>
  </form>}
  {error&&<p role="alert" className="syb-profile-feedback error">{error}</p>}
  {notice&&<p role="status" className="syb-profile-feedback success">{notice}</p>}
  {loading?<div className="syb-live-empty">Loading quotations…</div>:!quotes.length?<div className="syb-live-empty"><FileText size={29}/><strong>No quotations yet</strong><p>{sellerMode?"Start a conversation with a buyer, then create a quotation.":"Once a seller sends you a quotation, it will appear here."}</p></div>:
  <div className="syb-live-rfq-list">{quotes.map(q=><article className="syb-live-rfq-row" key={q.id}>
    <div><strong>{q.currency} {Number(q.total).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</strong><small>{date(q.created_at)} · {q.status}</small></div>
    <span className={"syb-live-status "+(q.status==="accepted"?"is-open":"")}>{q.status}</span>
    <div className="syb-live-panel-actions">{sellerMode&&q.status==="draft"&&<button type="button" disabled={busy} className="syb-live-primary" onClick={()=>void change(q,"sent")}><Send size={14}/> Send to buyer</button>}{!sellerMode&&q.status==="sent"&&<><button type="button" disabled={busy} className="syb-live-primary" onClick={()=>void change(q,"accepted")}><CheckCircle2 size={14}/> Accept</button><button type="button" disabled={busy} onClick={()=>void change(q,"declined")}><XCircle size={14}/> Decline</button></>}</div>
    <p className="syb-live-rfq-details">{q.description}</p>
   </article>)}</div>}
  <p className="syb-live-note">These are direct buyer–seller quotations. Accepting a quotation does not send money or create a protected escrow payment. SYBANO holds no customer funds.</p>
 </section>;
}
