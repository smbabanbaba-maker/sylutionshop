"use client";
import {FormEvent,useEffect,useState} from "react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";

export type AccountProfile = {name:string;email:string;company:string;country:string;role:"buyer"|"supplier";joined:string};

export function SybanoProfileEditor({profile,onUpdate}:{profile:AccountProfile;onUpdate:(profile:AccountProfile)=>void}){
 const [name,setName]=useState(profile.name);
 const [country,setCountry]=useState(profile.country);
 const [role,setRole]=useState<"buyer"|"supplier">(profile.role);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 useEffect(()=>{setName(profile.name);setCountry(profile.country);setRole(profile.role)},[profile.name,profile.country,profile.role]);
 async function save(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(saving)return;
  const cleanName=name.trim(),cleanCountry=country.trim();
  if(cleanName.length<2||cleanName.length>120){setError("Enter a valid name between 2 and 120 characters.");return}
  if(cleanCountry.length>100){setError("Country name is too long.");return}
  setSaving(true);setError("");setMessage("");
  try{
   const client=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await client.auth.getUser();
   if(authError||!user)throw new Error("Sign in again to update your account.");
   const {error:saveError}=await client.from("sybano_profiles").upsert({
    id:user.id,display_name:cleanName,country:cleanCountry,
    account_type:role==="supplier"?"seller":"buyer",updated_at:new Date().toISOString()
   },{onConflict:"id"});
   if(saveError)throw saveError;
   onUpdate({...profile,name:cleanName,country:cleanCountry,role});
   window.dispatchEvent(new Event("sybano-account-profile-updated"));
   setMessage("Your SYBANO profile has been saved successfully.");
  }catch(e){setError(e instanceof Error?e.message:"Could not save profile.");}
  finally{setSaving(false);}
 }
 return <section className="sy-panel" style={{maxWidth:760}}>
  <h3>My SYBANO Profile</h3>
  <p>Your name, country and account type are securely saved to your SYBANO account.</p>
  <form className="sybano-auth-form" onSubmit={save} style={{maxWidth:560}}>
   <label>Full name<input required maxLength={120} minLength={2} value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label>
   <label>Email address<input readOnly disabled type="email" value={profile.email}/></label>
   <label>Country / region<input maxLength={100} value={country} onChange={e=>setCountry(e.target.value)} placeholder="e.g. Nigeria" autoComplete="country-name"/></label>
   <label>Account type<select value={role} onChange={e=>setRole(e.target.value==="supplier"?"supplier":"buyer")}><option value="buyer">Buyer</option><option value="supplier">Seller</option></select></label>
   {error&&<p role="alert" className="sybano-auth-error">{error}</p>}
   {message&&<p role="status" className="sybano-auth-notice">{message}</p>}
   <button type="submit" className="sybano-auth-submit" disabled={saving}>{saving?"Saving…":"Save profile"}</button>
  </form>
  <p className="sybano-auth-disclaimer">Seller verification, live product publishing and marketplace transactions are separate features. Choosing Seller does not approve your store automatically.</p>
 </section>;
}
