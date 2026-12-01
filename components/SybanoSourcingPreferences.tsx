"use client";
import {FormEvent,useEffect,useState} from "react";
import {Check,PackageSearch,Save,ShieldCheck,Pencil,CheckCircle2} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
type Preferences={product_categories:string;target_countries:string;purchase_volume:string;sourcing_notes:string};
const empty:Preferences={product_categories:"",target_countries:"",purchase_volume:"",sourcing_notes:""};
export function SybanoSourcingPreferences({email,onProgressChange}:{email:string;onProgressChange?:(ready:boolean)=>void}){
 const [data,setData]=useState<Preferences>(empty);
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[editing,setEditing]=useState(false);
 const [notice,setNotice]=useState(""),[error,setError]=useState("");
 useEffect(()=>{
  let alive=true;
  async function load(){
   try{
    const supabase=getSupabaseBrowserClient();
    const {data:{user},error:authError}=await supabase.auth.getUser();
    if(authError||!user)throw new Error("Sign in to edit sourcing preferences.");
    const {data:row,error:dbError}=await supabase.from("sybano_sourcing_preferences").select("product_categories,target_countries,purchase_volume,sourcing_notes").eq("user_id",user.id).maybeSingle();
    if(dbError)throw dbError;
    if(!alive)return;
    const next:Preferences={product_categories:row?.product_categories||"",target_countries:row?.target_countries||"",purchase_volume:row?.purchase_volume||"",sourcing_notes:row?.sourcing_notes||""};
    setData(next);setEditing(!row||!Object.values(next).some(v=>Boolean(v.trim())));
    onProgressChange?.(Boolean(next.product_categories.trim()));
   }catch(e){if(alive)setError(e instanceof Error?e.message:"Unable to load sourcing preferences.");}
   finally{if(alive)setLoading(false)}
  }void load();return()=>{alive=false};
 },[email]);
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(saving)return;
  if(Object.values(data).some(v=>v.length>1000)){setError("Sourcing details must be shorter than 1,000 characters per field.");return;}
  setSaving(true);setNotice("");setError("");
  try{
   const supabase=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||!user||user.email?.toLowerCase()!==email.toLowerCase())throw new Error("Your session expired. Sign in again.");
   const clean=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.trim()])) as unknown as Preferences;
   const {error:dbError}=await supabase.from("sybano_sourcing_preferences").upsert({user_id:user.id,...clean,updated_at:new Date().toISOString()},{onConflict:"user_id"});
   if(dbError)throw dbError;
   setData(clean);setEditing(false);setNotice("Sourcing preferences saved.");
   onProgressChange?.(Boolean(clean.product_categories));
  }catch(e){setError(e instanceof Error?e.message:"Could not save sourcing preferences.");}
  finally{setSaving(false)}
 }
 if(loading)return <div className="syb-profile-unified-section">Loading sourcing preferences…</div>;
 return <section className="syb-profile-unified-section" id="syb-profile-sourcing">
  <header className="syb-profile-unified-section-head"><div><span className="syb-profile-section-kicker"><PackageSearch size={15}/> BUYER INFORMATION</span><h3>Sourcing preferences</h3><p>Manage what your business needs to source from suppliers worldwide.</p></div><button type="button" className="syb-profile-edit syb-profile-edit-blue" onClick={()=>setEditing(v=>!v)}><Pencil size={15}/>{editing?"Close editor":"Edit preferences"}</button></header>
  {!editing&&<div className="syb-profile-readonly-grid">
   {([{label:"Product categories",value:data.product_categories},{label:"Sourcing countries",value:data.target_countries},{label:"Purchase volume",value:data.purchase_volume},{label:"Sourcing requirements",value:data.sourcing_notes}]).map(f=><div className={"syb-profile-readonly-item "+(!f.value?"is-empty":"")} key={f.label}><span>{f.label}</span><strong>{f.value||"Not added"}</strong></div>)}
  </div>}
  {editing&&<form onSubmit={save} className="syb-profile-unified-fields">
   <label>Products or categories you source<input value={data.product_categories} disabled={!editing} maxLength={1000} onChange={e=>setData(v=>({...v,product_categories:e.target.value}))} placeholder="Electronics, tools, machinery…"/></label>
   <label>Preferred sourcing countries<input value={data.target_countries} disabled={!editing} maxLength={1000} onChange={e=>setData(v=>({...v,target_countries:e.target.value}))} placeholder="China, Nigeria, Germany…"/></label>
   <label>Typical purchasing volume<select value={data.purchase_volume} disabled={!editing} onChange={e=>setData(v=>({...v,purchase_volume:e.target.value}))}><option value="">Not specified</option><option value="Samples / small orders">Samples / small orders</option><option value="Regular wholesale orders">Regular wholesale orders</option><option value="Bulk / container orders">Bulk / container orders</option><option value="Project-based procurement">Project-based procurement</option></select></label>
   <label className="syb-profile-unified-wide">Additional sourcing requirements<textarea rows={3} value={data.sourcing_notes} disabled={!editing} maxLength={1000} onChange={e=>setData(v=>({...v,sourcing_notes:e.target.value}))} placeholder="Specifications, certifications, packaging, delivery requirements…"/></label>
   <div className="syb-profile-unified-actions"><button type="button" className="syb-profile-cancel" onClick={()=>setEditing(false)}>Cancel</button><button type="submit" className="syb-business-primary" disabled={saving}><Save size={15}/>{saving?"Saving…":"Save preferences"}</button></div>
  </form>}
  {error&&<p role="alert" className="syb-profile-feedback error">{error}</p>}
  {notice&&<p role="status" className="syb-profile-feedback success"><Check size={15}/>{notice}</p>}
  <div className="syb-profile-sourcing-note"><ShieldCheck size={16}/> Buyer sourcing preferences are not business verification and do not change seller approval status.</div>
 </section>;
}
