"use client";
import {FormEvent,useEffect,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";

type Profile={id:string;display_name:string;country:string;account_type:"buyer"|"seller"};
type FormState={display_name:string;country:string;account_type:"buyer"|"seller"};
export function SybanoAccountDashboard(){
 const router=useRouter();
 const [email,setEmail]=useState("");
 const [userId,setUserId]=useState("");
 const [form,setForm]=useState<FormState>({display_name:"",country:"",account_type:"buyer"});
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 useEffect(()=>{
  let active=true;
  const run=async()=>{
   try{
    const supabase=getSupabaseBrowserClient();
    const {data:{user},error:authError}=await supabase.auth.getUser();
    if(!active)return;
    if(authError||!user){router.replace("/auth?next=/account");return;}
    setEmail(user.email||"");setUserId(user.id);
    const {data,error:profileError}=await supabase.from("sybano_profiles")
      .select("id,display_name,country,account_type").eq("id",user.id).maybeSingle();
    if(!active)return;
    if(profileError)throw profileError;
    if(data){
      const p=data as Profile;
      setForm({display_name:p.display_name||"",country:p.country||"",account_type:p.account_type==="seller"?"seller":"buyer"});
    }else{
      setForm({display_name:String(user.user_metadata?.full_name||"").slice(0,120),country:"",account_type:"buyer"});
      setNotice("Complete your SYBANO profile to get started.");
    }
   }catch(e){if(active)setError(e instanceof Error?e.message:"Could not load your account. Try refreshing.");}
   finally{if(active)setLoading(false);}
  };
  void run();
  return()=>{active=false;};
 },[router]);
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(!userId||saving)return;
  const name=form.display_name.trim();
  if(name.length<2||name.length>120){setError("Enter your name (2–120 characters).");return;}
  if(form.country.trim().length>100){setError("Country name is too long.");return;}
  setSaving(true);setError("");setNotice("");
  try{
   const supabase=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||!user||user.id!==userId)throw new Error("Your session expired. Sign in again.");
   const {error:dbError}=await supabase.from("sybano_profiles").upsert({
     id:userId,display_name:name,country:form.country.trim(),
     account_type:form.account_type,updated_at:new Date().toISOString()
   },{onConflict:"id"});
   if(dbError)throw dbError;
   setForm(current=>({...current,display_name:name,country:current.country.trim()}));
   setNotice("Profile saved successfully.");
   window.dispatchEvent(new Event("sybano-account-profile-updated"));
  }catch(e){setError(e instanceof Error?e.message:"Could not save your profile.");}
  finally{setSaving(false);}
 }
 async function signOut(){
  try{await getSupabaseBrowserClient().auth.signOut();router.replace("/");router.refresh();}
  catch(e){setError(e instanceof Error?e.message:"Could not sign out.");}
 }
 if(loading)return <main className="sybano-auth-page"><section className="sybano-member-panel"><p>Loading your SYBANO account…</p></section></main>;
 if(!userId)return <main className="sybano-auth-page"><section className="sybano-member-panel"><p>{error||"Opening secure login…"}</p><Link href="/auth?next=/account">Sign in</Link></section></main>;
 return <main className="sybano-auth-page"><section className="sybano-member-panel" style={{maxWidth:680,width:"100%"}}>
  <img src="/sybano-logo.webp" width={210} height={62} alt="SYBANO"/>
  <span className="sybano-auth-eyebrow">MY SYBANO ACCOUNT</span>
  <h1>Welcome{form.display_name?", "+form.display_name:""}!</h1>
  <p>Signed in as <strong>{email}</strong></p>
  <p className="sybano-member-status">Your SYBANO account is active.</p>
  <h2 style={{fontSize:"1.25rem",marginTop:24}}>My profile</h2>
  <p>Manage your marketplace identity and account preferences.</p>
  <form className="sybano-auth-form" onSubmit={save}>
   <label>Full name
    <input required minLength={2} maxLength={120} value={form.display_name} onChange={e=>setForm(v=>({...v,display_name:e.target.value}))} placeholder="Your full name"/>
   </label>
   <label>Email address
    <input type="email" value={email} disabled readOnly/>
   </label>
   <label>Country / region
    <input maxLength={100} value={form.country} onChange={e=>setForm(v=>({...v,country:e.target.value}))} placeholder="e.g. Nigeria" autoComplete="country-name"/>
   </label>
   <label>Account type
    <select value={form.account_type} onChange={e=>setForm(v=>({...v,account_type:e.target.value==="seller"?"seller":"buyer"}))}>
     <option value="buyer">Buyer</option><option value="seller">Seller</option>
    </select>
   </label>
   {error&&<p role="alert" className="sybano-auth-error">{error}</p>}
   {notice&&<p role="status" className="sybano-auth-notice">{notice}</p>}
   <button type="submit" className="sybano-auth-submit" disabled={saving}>{saving?"Saving…":"Save profile"}</button>
  </form>
  <p className="sybano-auth-disclaimer">Seller verification and live product publishing require additional approval and are not enabled by selecting Seller here.</p>
  <div className="sybano-member-actions"><Link href="/">Browse marketplace</Link><button type="button" onClick={signOut}>Sign out</button></div>
 </section></main>;
}
