"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ArrowRight,History,RefreshCw,Search,Trash2} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
type Visit={id:string;name:string;viewedAt:string};
export function SybanoBuyerHistory(){
 const [visits,setVisits]=useState<Visit[]>([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function load(){
  setLoading(true);setError("");
  try{
   const client=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await client.auth.getUser();
   if(authError||!user)throw new Error("Sign in to view your browsing history.");
   const {data:rows,error:readError}=await client.from("sybano_recent_sellers").select("company_id,viewed_at").eq("user_id",user.id).order("viewed_at",{ascending:false}).limit(100);
   if(readError)throw readError;
   if(!rows?.length){setVisits([]);return}
   const {data:companies,error:companyError}=await client.from("sybano_companies").select("id,name").in("id",rows.map(r=>r.company_id)).eq("verification_status","verified");
   if(companyError)throw companyError;
   const names=new Map((companies||[]).map(c=>[c.id,c.name]));
   setVisits(rows.filter(r=>names.has(r.company_id)).map(r=>({id:r.company_id,name:names.get(r.company_id)||"Seller",viewedAt:r.viewed_at})));
  }catch(e){setError(e instanceof Error?e.message:"Could not retrieve browsing history.")}
  finally{setLoading(false)}
 }
 useEffect(()=>{void load()},[]);
 async function remove(companyId?:string){
  if(busy||!window.confirm(companyId?"Remove this seller from browsing history?":"Clear your complete saved browsing history?"))return;
  setBusy(true);setError("");setNotice("");
  try{
   const client=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await client.auth.getUser();
   if(authError||!user)throw new Error("Sign in again.");
   let query=client.from("sybano_recent_sellers").delete().eq("user_id",user.id);
   if(companyId)query=query.eq("company_id",companyId);
   const {error}=await query;
   if(error)throw error;
   setNotice(companyId?"Entry removed.":"Your browsing history was cleared.");
   await load();
  }catch(e){setError(e instanceof Error?e.message:"Could not remove history.")}
  finally{setBusy(false)}
 }
 return <section className="syb-live-panel">
  <header className="syb-live-panel-head"><div><span className="syb-profile-overline">BUYER / VERIFIED SELLERS</span><h3>Browsing History</h3><p>Stores visited while signed in, saved privately to your SYBANO account.</p></div><div className="syb-live-panel-actions"><button type="button" disabled={busy||loading} onClick={()=>void load()}><RefreshCw size={15}/> Refresh</button>{visits.length>0&&<button type="button" disabled={busy} onClick={()=>void remove()}><Trash2 size={15}/> Clear all</button>}</div></header>
  {error&&<p role="alert" className="syb-profile-feedback error">{error}</p>}
  {notice&&<p role="status" className="syb-profile-feedback success">{notice}</p>}
  {loading?<p className="syb-live-empty">Loading browsing history…</p>:visits.length?<div className="syb-live-activity-list">{visits.map(item=><div key={item.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:10,borderBottom:"1px solid #e4e9ef"}}>
   <Link href={"/business/"+item.id} style={{display:"flex",alignItems:"center",gap:9}}><History size={17}/><span><strong>{item.name}</strong><small> Last visited {new Date(item.viewedAt).toLocaleString()}</small></span><ArrowRight size={14}/></Link>
   <button type="button" disabled={busy} aria-label={"Remove "+item.name+" from browsing history"} onClick={()=>void remove(item.id)}><Trash2 size={16}/></button>
  </div>)}</div>:<div className="syb-live-empty"><History size={30}/><p>No verified supplier stores visited yet.</p></div>}
  <Link href="/account?tab=products"><Search size={15} style={{display:"inline"}}/> Find verified sellers</Link>
  <p className="syb-live-note">Browsing history records verified company store visits, not every page view. It does not track private document pages or sample product catalog visits.</p>
 </section>;
}
