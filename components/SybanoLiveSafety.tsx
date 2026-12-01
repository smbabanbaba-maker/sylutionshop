"use client";
import {useEffect,useState} from "react";
import {AlertTriangle,FileWarning,LockKeyhole,RefreshCw,ShieldCheck} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
type Report={id:string;category:string;details:string;status:string;created_at:string};
const options=["Suspected fraud","Misleading product information","Identity concern","Harassment","Shipping or delivery disagreement","Other"];
export function SybanoLiveSafety(){
 const [items,setItems]=useState<Report[]>([]),[category,setCategory]=useState(options[0]),[subject,setSubject]=useState(""),[details,setDetails]=useState("");
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
 async function load(){
  try{
   const client=getSupabaseBrowserClient(),{data:{user}}=await client.auth.getUser();
   if(!user)throw new Error("Sign in to see your reports.");
   const {data,error}=await client.from("sybano_reports").select("id,category,details,status,created_at").eq("reporter_id",user.id).order("created_at",{ascending:false}).limit(100);
   if(error)throw error;
   setItems(data||[]);setError("");
  }catch(e){setError(e instanceof Error?e.message:"Could not load your reports.")}
  finally{setLoading(false)}
 }
 useEffect(()=>{void load()},[]);
 async function submit(e:React.FormEvent){
  e.preventDefault();if(saving)return;
  if(subject.trim().length<3||details.trim().length<20){setError("Enter a subject and at least 20 characters explaining the issue.");return}
  setSaving(true);setError("");setNotice("");
  try{
   const client=getSupabaseBrowserClient(),{data:{user}}=await client.auth.getUser();
   if(!user)throw new Error("Sign in again to submit your report.");
   const {error}=await client.from("sybano_reports").insert({reporter_id:user.id,category,details:"Subject: "+subject.trim()+"\n"+details.trim(),status:"submitted"});
   if(error)throw error;
   setNotice("Your report was submitted to SYBANO records. It is not a police or payment dispute filing.");
   setSubject("");setDetails("");await load();
  }catch(e){setError(e instanceof Error?e.message:"Could not submit report.")}
  finally{setSaving(false)}
 }
 return <section className="syb-live-panel">
  <header className="syb-live-panel-head"><div><span className="syb-profile-overline">SYBANO / TRUST & SAFETY</span><h3>Report & Safety Center</h3><p>Submit a genuine complaint with your authenticated account.</p></div><ShieldCheck size={25}/></header>
  <div className="syb-live-document-requirements"><div><strong><ShieldCheck size={17}/> Check identity</strong><span>Verify business details independently before payment</span></div><div><strong><LockKeyhole size={17}/> Protect payment</strong><span>SYBANO does not hold buyer funds or guarantee bank transfers</span></div><div><strong><FileWarning size={17}/> Keep records</strong><span>Document invoices, inspection, delivery and refunds</span></div></div>
  <form className="syb-live-report-form" onSubmit={submit}>
   <h4>Submit a report</h4><label>Company / product / issue<input value={subject} onChange={e=>setSubject(e.target.value)} minLength={3} maxLength={150} required placeholder="Company name or product"/></label>
   <label>Issue category<select value={category} onChange={e=>setCategory(e.target.value)}>{options.map(x=><option key={x}>{x}</option>)}</select></label>
   <label>What happened?<textarea value={details} onChange={e=>setDetails(e.target.value)} minLength={20} maxLength={3000} rows={5} required placeholder="Explain the issue. Do not share bank PINs or identity document scans."/></label>
   <button className="syb-live-primary" type="submit" disabled={saving}><FileWarning size={16}/>{saving?"Submitting…":"Submit report"}</button>
  </form>
  {error&&<p className="syb-profile-feedback error" role="alert">{error}</p>}
  {notice&&<p className="syb-profile-feedback success" role="status">{notice}</p>}
  <div className="syb-live-panel-head"><h3>My reports ({items.length})</h3><button type="button" onClick={()=>void load()}><RefreshCw size={15}/> Refresh</button></div>
  {loading?<p className="syb-live-empty">Loading reports…</p>:!items.length?<p className="syb-live-empty">No submitted reports yet.</p>:items.map(x=><article className="syb-live-rfq-row" key={x.id}><div><strong><AlertTriangle size={14}/> {x.category}</strong><small>{new Date(x.created_at).toLocaleDateString()} · {x.status}</small><p className="syb-live-rfq-details">{x.details}</p></div></article>)}
  <p className="syb-live-note">Reports are private to the submitting account. Report submission does not guarantee immediate review; use the relevant bank or authorities for urgent fraud.</p>
 </section>;
}
