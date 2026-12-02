"use client";
import {useCallback,useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {ArrowLeft,ArrowRight,Building2,CheckCircle2,ClipboardList,Globe2,MessageSquare,Plus,RefreshCw,Search,Send,ShieldCheck,Smile,Store,UsersRound,X} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
import {CountryFlag} from "@/components/CountryFlag";

type LiveRfq={id:string;title:string;quantity:number;unit:string;destination_country:string;message:string;status:string;created_at:string};
type LiveConversation={id:string;buyer_id:string;seller_id:string;product_id:string|null;created_at:string};
type LiveMessage={id:string;conversation_id:string;sender_id:string;body:string;created_at:string};
type Company={id:string;owner_id:string;name:string;country:string;logo_path:string|null;verification_status:string};

function friendlyDate(date:string){const d=new Date(date);return Number.isNaN(d.getTime())?"":d.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"})}
function currentError(e:unknown){return e instanceof Error?e.message:"The request could not be completed."}

export function SybanoLiveBuyerRequests({onCreate}:{onCreate:()=>void}){
 const [items,setItems]=useState<(LiveRfq & {product_id:string|null})[]>([]);
 const [query,setQuery]=useState(""),[expanded,setExpanded]=useState<string|null>(null);
 const [editing,setEditing]=useState<string|null>(null);
 const [draft,setDraft]=useState({title:"",quantity:"",unit:"",destination_country:"",message:""});
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const load=useCallback(async()=>{
  try{
   const client=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await client.auth.getUser();
   if(authError||!user)throw new Error("Sign in to view your buying requests.");
   const {data,error}=await client.from("sybano_rfqs").select("id,product_id,title,quantity,unit,destination_country,message,status,created_at").eq("buyer_id",user.id).order("created_at",{ascending:false}).limit(100);
   if(error)throw error;
   setItems(data||[]);setError("");
  }catch(e){setError(currentError(e))}
  finally{setLoading(false);setBusy(false)}
 },[]);
 useEffect(()=>{void load();const refresh=()=>void load();window.addEventListener("sybano-rfqs-updated",refresh);return()=>window.removeEventListener("sybano-rfqs-updated",refresh)},[load]);
 async function mutate(request:LiveRfq & {product_id:string|null},kind:"save"|"close"|"reopen"|"delete"){
  if(busy||request.product_id!==null)return;
  if(kind==="delete"&&!window.confirm("Permanently delete this buying request?"))return;
  let fields:Record<string,string|number>={};
  if(kind==="save"){
   if(draft.title.trim().length<3||draft.title.trim().length>200||!Number.isFinite(Number(draft.quantity))||Number(draft.quantity)<=0||!draft.unit.trim()||!draft.destination_country.trim()){
    setError("Enter a valid product title (3–200 characters), quantity, unit and destination.");return;
   }
   fields={title:draft.title.trim(),quantity:Number(draft.quantity),unit:draft.unit.trim(),destination_country:draft.destination_country.trim(),message:draft.message.trim()};
  }else if(kind==="close"){fields={status:"closed"}}
  else if(kind==="reopen"){fields={status:"open"}}
  setBusy(true);setError("");setNotice("");
  try{
   const client=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await client.auth.getUser();
   if(authError||!user)throw new Error("Sign in again.");
   if(kind==="delete"){
    const {data,error}=await client.from("sybano_rfqs").delete().eq("id",request.id).eq("buyer_id",user.id).is("product_id",null).select("id");
    if(error)throw error;
    if(!data?.length)throw new Error("Request not deleted. Check your permissions.");
    setItems(current=>current.filter(x=>x.id!==request.id));
   }else{
    const {data,error}=await client.from("sybano_rfqs").update(fields).eq("id",request.id).eq("buyer_id",user.id).is("product_id",null).select("id,product_id,title,quantity,unit,destination_country,message,status,created_at").single();
    if(error)throw error;
    setItems(current=>current.map(x=>x.id===request.id?data:x));
   }
   setEditing(null);setNotice(kind==="save"?"Request updated in your SYBANO account.":kind==="delete"?"Request deleted.":kind==="close"?"Request closed.":"Request reopened.");
   window.dispatchEvent(new Event("sybano-rfqs-updated"));
  }catch(e){setError(currentError(e))}
  finally{setBusy(false)}
 }
 const visible=items.filter(x=>(x.title+" "+x.destination_country).toLowerCase().includes(query.toLowerCase()));
 return <section className="syb-live-panel">
  <header className="syb-live-panel-head"><div><span className="syb-profile-overline">LIVE BUYING REQUESTS</span><h3>My Requests</h3><p>{items.length} requests saved to your SYBANO account, accessible on your devices.</p></div><div className="syb-live-panel-actions"><button type="button" disabled={busy} onClick={()=>{setBusy(true);void load()}}><RefreshCw size={15}/> Refresh</button><button type="button" className="syb-live-primary" onClick={onCreate}>New request <ArrowRight size={15}/></button></div></header>
  {error&&<p role="alert" className="syb-profile-feedback error">{error}</p>}
  {notice&&<p role="status" className="syb-profile-feedback success">{notice}</p>}
  {items.length>0&&<label className="syb-live-search"><Search size={17}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search my buying requests"/></label>}
  {loading?<p className="syb-live-empty">Loading requests…</p>:!visible.length?<div className="syb-live-empty"><ClipboardList size={30}/><strong>{items.length?"No matching requests":"No buying requests yet"}</strong><p>Use New request to create a real buying request.</p></div>:<div className="syb-live-rfq-list">{visible.map(request=><article className="syb-live-rfq-row" key={request.id}>
    <div><strong>{request.title}</strong><small>{request.quantity} {request.unit} · <Globe2 size={12}/> {request.destination_country}</small><small>{friendlyDate(request.created_at)}</small></div>
    <span className={"syb-live-status "+(request.status==="open"?"is-open":"")}>{request.status}</span>
    <button type="button" className="syb-live-detail" aria-expanded={expanded===request.id} onClick={()=>setExpanded(expanded===request.id?null:request.id)}>{expanded===request.id?"Hide details":"View details"}</button>
    {expanded===request.id&&<p className="syb-live-rfq-details">{request.message||"No additional information."}</p>}
    {request.product_id===null&&<div className="syb-live-panel-actions" style={{flexWrap:"wrap"}}>
     <button type="button" disabled={busy} onClick={()=>{setEditing(request.id);setDraft({title:request.title,quantity:String(request.quantity),unit:request.unit,destination_country:request.destination_country,message:request.message});setError("");setNotice("")}}>Edit</button>
     <button type="button" disabled={busy||request.status!=="open"} onClick={()=>void mutate(request,"close")}>Close</button>
     <button type="button" disabled={busy||request.status!=="closed"} onClick={()=>void mutate(request,"reopen")}>Reopen</button>
     <button type="button" disabled={busy} onClick={()=>void mutate(request,"delete")}>Delete</button>
    </div>}
    {editing===request.id&&<form onSubmit={e=>{e.preventDefault();void mutate(request,"save")}} className="syb-business-form">
     <label>Product title<input required minLength={3} maxLength={200} value={draft.title} onChange={e=>setDraft(v=>({...v,title:e.target.value}))}/></label>
     <label>Quantity<input required type="number" min="0.001" step="any" value={draft.quantity} onChange={e=>setDraft(v=>({...v,quantity:e.target.value}))}/></label>
     <label>Unit<input required maxLength={60} value={draft.unit} onChange={e=>setDraft(v=>({...v,unit:e.target.value}))}/></label>
     <label>Destination country<input required maxLength={100} value={draft.destination_country} onChange={e=>setDraft(v=>({...v,destination_country:e.target.value}))}/></label>
     <label>Requirements<textarea maxLength={10000} value={draft.message} onChange={e=>setDraft(v=>({...v,message:e.target.value}))}/></label>
     <div className="syb-live-panel-actions"><button type="submit" disabled={busy}>Save changes</button><button type="button" disabled={busy} onClick={()=>setEditing(null)}>Cancel</button></div>
    </form>}
   </article>)}</div>}
  <p className="syb-live-note">Only your account can manage its requests. Product-linked requests remain immutable to preserve seller quotations. Unlinked requests are not automatically sent to sellers.</p>
 </section>;
}

export function SybanoLiveMessages({sellerMode=false}:{sellerMode?:boolean}){
 const [userId,setUserId]=useState("");
 const [conversations,setConversations]=useState<LiveConversation[]>([]);
 const [messages,setMessages]=useState<LiveMessage[]>([]);
 const [companies,setCompanies]=useState<Company[]>([]);
 const [activeId,setActiveId]=useState<string|null>(null),[draft,setDraft]=useState("");
 const [loading,setLoading]=useState(true),[sending,setSending]=useState(false),[starting,setStarting]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [mobileOpen,setMobileOpen]=useState(false);
 const [showEmoji,setShowEmoji]=useState(false),[showActions,setShowActions]=useState(false);
 const load=useCallback(async()=>{
  try{
   const client=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await client.auth.getUser();
   if(authError||!user)throw new Error("Sign in to see your messages.");
   setUserId(user.id);
   const {data,error:convoError}=await client.from("sybano_conversations").select("id,buyer_id,seller_id,product_id,created_at").or("buyer_id.eq."+user.id+",seller_id.eq."+user.id).order("created_at",{ascending:false}).limit(100);
   if(convoError)throw convoError;
   const list=(data||[]) as LiveConversation[];
   setConversations(list);
   const sellerIds=[...new Set(list.map(x=>x.seller_id))];
   if(sellerIds.length){
    const {data:businesses,error:businessError}=await client.from("sybano_companies").select("id,owner_id,name,country,logo_path,verification_status").in("owner_id",sellerIds);
    if(businessError)throw businessError;
    setCompanies((businesses||[]) as Company[]);
   }else setCompanies([]);
   if(list.length){
    const {data:rows,error:msgError}=await client.from("sybano_messages").select("id,conversation_id,sender_id,body,created_at").in("conversation_id",list.map(x=>x.id)).order("created_at",{ascending:true}).limit(1000);
    if(msgError)throw msgError;
    setMessages((rows||[]) as LiveMessage[]);
   }else setMessages([]);
   setActiveId(old=>old&&list.some(x=>x.id===old)?old:list[0]?.id||null);
   setError("");
  }catch(e){setError(currentError(e))}
  finally{setLoading(false)}
 },[]);
 useEffect(()=>{void load();const h=window.setInterval(()=>{void load()},20000);return()=>window.clearInterval(h)},[load]);
 useEffect(()=>{
  let cancelled=false;
  async function startFromLink(){
   const params=new URLSearchParams(window.location.search);
   const seller=params.get("seller");
   const rfq=params.get("rfq");
   const validId=(value:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
   if(!rfq&&(!seller||!validId(seller)))return;
   if(rfq&&!validId(rfq)){setError("Invalid quotation request reference.");return}

   setStarting(true);
   try{
    const client=getSupabaseBrowserClient();
    const {data:{user}}=await client.auth.getUser();
    if(!user)throw new Error("Sign in to contact a seller.");
    if(rfq){
     if(!sellerMode)throw new Error("This reply option is only available to the registered seller.");
     const {data:request,error:requestError}=await client.from("sybano_rfqs").select("id,buyer_id,product_id,status").eq("id",rfq).maybeSingle();
     if(requestError||!request||request.status!=="open"||!request.product_id)throw new Error("The buyer's RFQ is no longer open or accessible.");
     const {data:product,error:productError}=await client.from("sybano_products").select("id,owner_id,status").eq("id",request.product_id).eq("owner_id",user.id).maybeSingle();
     if(productError||!product||product.status!=="published")throw new Error("Only the owner of a published product can reply to this RFQ.");
     const {data:existing,error:readError}=await client.from("sybano_conversations").select("id").eq("buyer_id",request.buyer_id).eq("seller_id",user.id).eq("product_id",request.product_id).limit(1);
     if(readError)throw readError;
     let id=existing?.[0]?.id;
     if(!id){
      const {data:created,error:insertError}=await client.from("sybano_conversations").insert({buyer_id:request.buyer_id,seller_id:user.id,product_id:request.product_id}).select("id").single();
      if(insertError)throw insertError;
      id=created.id;
     }
     if(cancelled)return;
     await load();
     setActiveId(id||null);setMobileOpen(true);
     const url=new URL(window.location.href);url.searchParams.delete("rfq");window.history.replaceState(null,"",url.pathname+url.search);
     return;
    }
    if(seller===user.id)throw new Error("You cannot message your own business.");
    const {data:verified,error:verifiedError}=await client.from("sybano_companies").select("id").eq("owner_id",seller).eq("verification_status","verified").limit(1);
    if(verifiedError)throw verifiedError;
    if(!verified?.length)throw new Error("This supplier is not currently verified for buyer contact.");
    const {data:existing}=await client.from("sybano_conversations").select("id").eq("buyer_id",user.id).eq("seller_id",seller).is("product_id",null).limit(1);
    let id=existing?.[0]?.id;
    if(!id){
     const {data:created,error:insertError}=await client.from("sybano_conversations").insert({buyer_id:user.id,seller_id:seller}).select("id").single();
     if(insertError)throw insertError;
     id=created.id;
    }
    if(cancelled)return;
    await load();
    setActiveId(id||null);setMobileOpen(true);
    const url=new URL(window.location.href);url.searchParams.delete("seller");window.history.replaceState(null,"",url.pathname+url.search);
   }catch(e){if(!cancelled)setError(currentError(e))}
   finally{if(!cancelled)setStarting(false)}
  }
  void startFromLink();return()=>{cancelled=true};
 },[load,sellerMode]);
 const active=conversations.find(x=>x.id===activeId);
 const companyByOwner=useMemo(()=>new Map(companies.map(x=>[x.owner_id,x])),[companies]);
 const sorted=conversations.map(x=>({...x,last:messages.filter(m=>m.conversation_id===x.id).at(-1)})).sort((a,b)=>(b.last?.created_at||b.created_at).localeCompare(a.last?.created_at||a.created_at));
 const activeMessages=messages.filter(x=>x.conversation_id===activeId);
 const activeSeller=active?companyByOwner.get(active.seller_id):null;
 const storeHref=activeSeller?.verification_status==="verified"?"/business/"+activeSeller.id:null;
 const storeLogo=activeSeller?.logo_path?getSupabaseBrowserClient().storage.from("sybano-company-media").getPublicUrl(activeSeller.logo_path).data.publicUrl:"";
 async function send(e:React.FormEvent){
  e.preventDefault();const body=draft.trim();if(!active||!body||sending)return;
  if(body.length>10000){setError("Message is too long.");return}
  setSending(true);setError("");setNotice("");
  try{
   const client=getSupabaseBrowserClient();
   const {data:{user}}=await client.auth.getUser();
   if(!user||user.id!==userId)throw new Error("Sign in again to send messages.");
   const {error}=await client.from("sybano_messages").insert({conversation_id:active.id,sender_id:user.id,body});
   if(error)throw error;
   setDraft("");setShowEmoji(false);setShowActions(false);setNotice("Message sent and stored securely.");await load();
  }catch(e){setError(currentError(e))}
  finally{setSending(false)}
 }
 const label=(c:LiveConversation)=>{
  if(c.buyer_id===userId){return companyByOwner.get(c.seller_id)?.name||"Seller"}
  return "Buyer · "+c.buyer_id.slice(0,8);
 };
 return <section className="syb-live-panel syb-live-chat syb-premium-chat" aria-label="Live SYBANO messages">
  <header className="syb-live-panel-head syb-chat-topbar"><div><span className="syb-profile-overline">SYBANO PRIVATE CHAT</span><h3>{sellerMode?"Seller Inbox":"Messages"}</h3><p>Secure account-to-account conversations.</p></div><button type="button" onClick={()=>void load()} disabled={loading}><RefreshCw size={16}/> Refresh</button></header>
  {error&&<p role="alert" className="syb-profile-feedback error">{error}</p>}
  {starting&&<p className="syb-live-note">Opening supplier conversation…</p>}
  {loading?<p className="syb-live-empty">Loading messages…</p>:!sorted.length?<div className="syb-live-empty"><MessageSquare size={31}/><strong>No conversations yet</strong><p>Open a verified seller store and tap Contact Seller to begin a private chat.</p><Link href="/account?tab=products">Find verified sellers <ArrowRight size={15}/></Link></div>:
  <div className={"syb-live-chat-layout"+(mobileOpen?" is-open":"")}>
   <div className="syb-live-chat-threads" aria-label="Message conversations">{sorted.map(c=><button type="button" key={c.id} className={c.id===activeId?"active":""} onClick={()=>{setActiveId(c.id);setNotice("");setShowEmoji(false);setShowActions(false);setMobileOpen(true)}}>
    <span className="syb-chat-thread-avatar">{companyByOwner.get(c.seller_id)?.logo_path?<img alt="" src={getSupabaseBrowserClient().storage.from("sybano-company-media").getPublicUrl(companyByOwner.get(c.seller_id)?.logo_path||"").data.publicUrl}/>:<Building2 size={20}/>}</span>
    <span><strong>{label(c)}</strong><small>{c.last?.body||"Conversation started"}</small></span></button>)}</div>
   <div className="syb-live-chat-main">{active&&<>
    <div className="syb-live-chat-contact syb-chat-contact-bar">
     <button type="button" aria-label="Back to conversations" className="syb-live-chat-back" onClick={()=>setMobileOpen(false)}><ArrowLeft size={20}/></button>
     <span className="syb-chat-contact-avatar">{storeLogo?<img src={storeLogo} alt="" />:<Building2 size={22}/>}</span>
     <div className="syb-chat-contact-details"><strong>{label(active)}</strong><small><ShieldCheck size={12}/>{activeSeller?.verification_status==="verified"?"Verified company · SYBANO messaging":"Private SYBANO conversation"}</small></div>
     {storeHref&&<Link href={storeHref} className="syb-chat-store-link" aria-label={"View "+(activeSeller?.name||"seller")+" shop"} title="View seller shop"><Store size={21}/></Link>}
    </div>
    <div className="syb-live-chat-messages" aria-live="polite" aria-label="Conversation messages">
     {activeMessages.map(m=><div key={m.id} className={"syb-live-bubble "+(m.sender_id===userId?"mine":"theirs")}><p>{m.body}</p><small>{friendlyDate(m.created_at)}</small></div>)}
     {!activeMessages.length&&<div className="syb-chat-start-prompt"><MessageSquare size={25}/><strong>Start your conversation</strong><p>Messages here are private to the buyer and seller. Never share verification codes.</p></div>}
    </div>
    <div className="syb-chat-bottom">
     {showEmoji&&<div className="syb-chat-emoji-panel" aria-label="Choose an emoji">{["😀","😊","👍","❤️","🙏","🎉","📦","🤝","✅","👋","💬","⭐"].map(emoji=><button type="button" aria-label={"Insert "+emoji} key={emoji} onClick={()=>{setDraft(v=>v+emoji);setShowEmoji(false)}}>{emoji}</button>)}</div>}
     {showActions&&<div className="syb-chat-quick-panel">
      {storeHref&&<Link href={storeHref}><Store size={16}/> View seller shop</Link>}
      {active.product_id&&!sellerMode&&<Link href={"/rfq?product="+active.product_id}><ClipboardList size={16}/> Request product quotation</Link>}
      {sellerMode&&<Link href="/account?tab=quotations"><ClipboardList size={16}/> Create quotation</Link>}
      {sellerMode&&<Link href="/account?tab=shop"><Store size={16}/> My Shop</Link>}
      <p>Image and document attachments are not supported in chat yet.</p>
     </div>}
     <form onSubmit={send} className="syb-live-chat-compose syb-chat-compose-mobile">
      <label htmlFor="syb-live-chat-body" className="syb-chat-sr">Type your message</label>
      <textarea id="syb-live-chat-body" value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();if(draft.trim()&&!sending)void send(e as unknown as React.FormEvent)}}} maxLength={10000} rows={1} placeholder="Type your message here…" aria-label="Type your message here"/>
      <button type="button" className="syb-chat-round" aria-label={showEmoji?"Close emoji picker":"Choose an emoji"} aria-expanded={showEmoji} onClick={()=>{setShowEmoji(v=>!v);setShowActions(false)}}><Smile size={22}/></button>
      <button type="button" className="syb-chat-round" aria-label={showActions?"Close chat actions":"More chat actions"} aria-expanded={showActions} onClick={()=>{setShowActions(v=>!v);setShowEmoji(false)}}>{showActions?<X size={22}/>:<Plus size={23}/>}</button>
      <button className="syb-live-primary syb-chat-send" aria-label="Send message" type="submit" disabled={sending||!draft.trim()}><Send size={18}/><span>{sending?"Sending…":"Send"}</span></button>
     </form>
    </div>
   </>}</div>
  </div>}
  {notice&&<p role="status" className="syb-profile-feedback success">{notice}</p>}
  <p className="syb-live-note syb-chat-privacy">Messages sync with your account. Store links are available only for verified companies. File attachments are not yet enabled.</p>
 </section>;
}

export function SybanoLiveContacts(){
 const [conversations,setConversations]=useState<LiveConversation[]>([]);
 const [companies,setCompanies]=useState<Company[]>([]);
 const [userId,setUserId]=useState("");
 const [loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const client=getSupabaseBrowserClient(),{data:{user}}=await client.auth.getUser();
    if(!user)throw new Error("Sign in to see your contacts.");
    const {data,error}=await client.from("sybano_conversations").select("id,buyer_id,seller_id,product_id,created_at").eq("buyer_id",user.id).limit(100);
    if(error)throw error;
    if(!active)return;
    setUserId(user.id);setConversations((data||[]) as LiveConversation[]);
    const sellers=[...new Set((data||[]).map(x=>x.seller_id))];
    if(sellers.length){
     const {data:companies}=await client.from("sybano_companies").select("id,owner_id,name,country,logo_path,verification_status").in("owner_id",sellers);
     if(active)setCompanies((companies||[]) as Company[]);
    }
   }catch(e){if(active)setError(currentError(e))}
   finally{if(active)setLoading(false)}
  }void load();return()=>{active=false};
 },[]);
 const distinct=[...new Set(conversations.map(x=>x.seller_id))].map(id=>companies.find(c=>c.owner_id===id)).filter((c):c is Company=>Boolean(c));
 return <section className="syb-live-panel">
  <header className="syb-live-panel-head"><div><span className="syb-profile-overline">SUPPLIER NETWORK</span><h3>My contacts</h3><p>Businesses you have contacted through SYBANO messages.</p></div><UsersRound size={22}/></header>
  {error&&<p role="alert" className="syb-profile-feedback error">{error}</p>}
  {loading?<p className="syb-live-empty">Loading supplier contacts…</p>:distinct.length?<div className="syb-live-contact-list">{distinct.map(c=><article key={c.id}><Building2 size={25}/><div><strong>{c.name}</strong><small><CountryFlag country={c.country} compact/> {c.country}</small><small>{c.verification_status==="verified"?"Verified business":"Verification status may have changed"}</small></div><Link href={"/business/"+c.id}>View company <ArrowRight size={14}/></Link><Link href={"/account?tab=messages&seller="+c.owner_id}>Messages</Link></article>)}</div>:<div className="syb-live-empty"><UsersRound size={30}/><strong>No supplier contacts yet</strong><p>Contact a verified seller to see them in your network.</p><Link href="/#products">Discover suppliers <ArrowRight size={15}/></Link></div>}
  <p className="syb-live-note">Contacts appear from real account conversations. No private phone numbers or personal emails are exposed here.</p>
 </section>;
}
