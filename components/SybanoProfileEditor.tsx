"use client";
import {ChangeEvent,FormEvent,useEffect,useMemo,useRef,useState} from "react";
import Link from "next/link";
import {BadgeCheck,BriefcaseBusiness,CalendarDays,Check,ChevronRight,CircleCheck,Globe2,LockKeyhole,Mail,Pencil,RotateCcw,Save,ShieldCheck,UserRound,UsersRound,Camera,Trash2,Upload} from "lucide-react";
import {CountryField,CountryFlag,getCountry} from "@/components/CountryFlag";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
import {SybanoBusinessProfile} from "@/components/SybanoBusinessProfile";
import {SybanoSourcingPreferences} from "@/components/SybanoSourcingPreferences";

export type AccountProfile={name:string;email:string;company:string;country:string;role:"buyer"|"supplier";joined:string};
type EditData={name:string;country:string;role:"buyer"|"supplier"};

export function SybanoProfileEditor({profile,onUpdate}:{profile:AccountProfile;onUpdate:(profile:AccountProfile)=>void}){
 const initial=():EditData=>({name:profile.name,country:profile.country,role:profile.role});
 const [form,setForm]=useState<EditData>(initial);
 const [saving,setSaving]=useState(false);
 const [notice,setNotice]=useState("");
 const [error,setError]=useState("");
 const [editing,setEditing]=useState(false);
 const [businessFields,setBusinessFields]=useState(0);
 const [sourcingReady,setSourcingReady]=useState(false);
 const [verificationStatus,setVerificationStatus]=useState("unverified");
 async function refreshBusiness(){
  try{
   const supabase=getSupabaseBrowserClient();
   const {data:{user}}=await supabase.auth.getUser();
   if(!user)return;
   const {data:rows}=await supabase.from("sybano_companies").select("name,country,business_type,address,phone,categories,registration_number,verification_status").eq("owner_id",user.id).limit(1);
   const company=rows?.[0];
   if(!company){setBusinessFields(0);setVerificationStatus("unverified");return}
   const fields=["name","country","business_type","address","phone","categories"] as const;
   setBusinessFields(fields.filter(field=>Boolean(String(company[field]||"").trim())).length);
   setVerificationStatus(company.verification_status||"unverified");
  }catch{}
 }
 useEffect(()=>{void refreshBusiness();},[profile.email]);
 const fileRef=useRef<HTMLInputElement>(null);
 const [avatarPath,setAvatarPath]=useState<string|null>(null);
 const [avatarUrl,setAvatarUrl]=useState("");
 const [avatarBusy,setAvatarBusy]=useState(false);
 const [avatarError,setAvatarError]=useState("");
 const [avatarNotice,setAvatarNotice]=useState("");
 useEffect(()=>{
  let active=true;
  const load=async()=>{
   try{
    const supabase=getSupabaseBrowserClient();
    const {data:{user},error:authError}=await supabase.auth.getUser();
    if(authError||!user||!active)return;
    const {data,error}=await supabase.from("sybano_profiles").select("avatar_path").eq("id",user.id).maybeSingle();
    if(!active||error)return;
    const path=typeof data?.avatar_path==="string"?data.avatar_path:null;
    setAvatarPath(path);
    setAvatarUrl(path?supabase.storage.from("sybano-avatars").getPublicUrl(path).data.publicUrl+"?v="+Date.now():"");
   }catch{}
  };
  void load();
  return()=>{active=false};
 },[profile.email]);
 async function chooseAvatar(e:ChangeEvent<HTMLInputElement>){
  const file=e.target.files?.[0];
  e.target.value="";
  if(!file)return;
  setAvatarNotice("");setAvatarError("");
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){setAvatarError("Select a JPG, PNG or WebP image.");return}
  if(file.size>2*1024*1024){setAvatarError("Your photo must be 2 MB or smaller.");return}
  if(file.size===0){setAvatarError("The selected file is empty.");return}
  setAvatarBusy(true);
  try{
   const supabase=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||!user||user.email?.toLowerCase()!==profile.email.toLowerCase())throw new Error("Sign in again to upload your photo.");
   const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
   const nextPath=user.id+"/"+crypto.randomUUID()+"."+ext;
   const bucket=supabase.storage.from("sybano-avatars");
   const {error:uploadError}=await bucket.upload(nextPath,file,{contentType:file.type,cacheControl:"3600",upsert:false});
   if(uploadError)throw uploadError;
   const {error:updateError}=await supabase.from("sybano_profiles").update({avatar_path:nextPath,updated_at:new Date().toISOString()}).eq("id",user.id);
   if(updateError){await bucket.remove([nextPath]);throw updateError;}
   if(avatarPath&&avatarPath.startsWith(user.id+"/")){void bucket.remove([avatarPath]);}
   setAvatarPath(nextPath);
   setAvatarUrl(bucket.getPublicUrl(nextPath).data.publicUrl+"?v="+Date.now());
   setAvatarNotice("Profile photo updated successfully.");
   window.dispatchEvent(new Event("sybano-account-profile-updated"));
  }catch(err){setAvatarError(err instanceof Error?err.message:"Unable to upload your photo.");}
  finally{setAvatarBusy(false);}
 }
 async function removeAvatar(){
  if(!avatarPath||avatarBusy)return;
  setAvatarError("");setAvatarNotice("");setAvatarBusy(true);
  try{
   const supabase=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||!user||!avatarPath.startsWith(user.id+"/"))throw new Error("Your session expired. Sign in again.");
   const {error:dbError}=await supabase.from("sybano_profiles").update({avatar_path:null,updated_at:new Date().toISOString()}).eq("id",user.id);
   if(dbError)throw dbError;
   const oldPath=avatarPath;
   setAvatarPath(null);setAvatarUrl("");
   window.dispatchEvent(new Event("sybano-account-profile-updated"));
   setAvatarNotice("Profile photo removed.");
   void supabase.storage.from("sybano-avatars").remove([oldPath]);
  }catch(err){setAvatarError(err instanceof Error?err.message:"Could not remove your photo.");}
  finally{setAvatarBusy(false)}
 }
 useEffect(()=>{setForm(initial());},[profile.name,profile.country,profile.role]);
 const initials=useMemo(()=>profile.name.trim().split(/\s+/).slice(0,2).map(x=>x.charAt(0).toUpperCase()).join("")||"SY",[profile.name]);
 const personalComplete=[Boolean(profile.name.trim()),Boolean(profile.email.trim()),Boolean(getCountry(profile.country)),Boolean(profile.role)].filter(Boolean).length;
 const score=Math.round((personalComplete+businessFields+(profile.role==="buyer"&&sourcingReady?1:0))/(profile.role==="buyer"?11:10)*100);
 const joined=new Date(profile.joined);
 const joinedLabel=Number.isNaN(joined.getTime())?"—":joined.toLocaleDateString("en",{month:"long",year:"numeric"});
 const dirty=form.name!==profile.name||form.country!==profile.country||form.role!==profile.role;
 function reset(){setForm(initial());setEditing(false);setError("");setNotice("");}
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(saving)return;
  const cleanName=form.name.trim();
  if(cleanName.length<2||cleanName.length>120){setError("Please enter your full name (2–120 characters).");return}
  if(!getCountry(form.country)){setError("Select a country or region from the country list.");return}
  setSaving(true);setError("");setNotice("");
  try{
   const supabase=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||!user||user.email?.toLowerCase()!==profile.email.toLowerCase())throw new Error("Your session has expired. Please sign in again.");
   const {error:dbError}=await supabase.from("sybano_profiles").upsert({
    id:user.id,display_name:cleanName,country:form.country,
    account_type:form.role==="supplier"?"seller":"buyer",
    updated_at:new Date().toISOString()
   },{onConflict:"id"});
   if(dbError)throw dbError;
   onUpdate({...profile,name:cleanName,country:form.country,role:form.role});
   window.dispatchEvent(new Event("sybano-account-profile-updated"));
   setEditing(false);
   setNotice("Your profile changes have been saved.");
  }catch(e){setError(e instanceof Error?e.message:"Unable to save your profile.");}
  finally{setSaving(false)}
 }
 return <section className="syb-profile" aria-label="SYBANO account profile">
  <header className="syb-profile-heading">
   <div><span className="syb-profile-overline">SYBANO ACCOUNT CENTER</span><h2>My Business Profile</h2><p>One workspace for your account, company information, sourcing and verification.</p></div>
   <Link className="syb-profile-home" href="/"><Globe2 size={17}/> Visit marketplace <ChevronRight size={16}/></Link>
  </header>
  <div className="syb-profile-hero">
   <div className="syb-profile-identity">
    <div className="syb-profile-avatar-wrap">
     <div className="syb-profile-avatar" aria-label="Profile photo">{avatarUrl?<img className="syb-profile-avatar-image" src={avatarUrl} alt={"Profile photo of "+profile.name}/>:initials}</div>
     <button className="syb-profile-camera" type="button" aria-label="Upload profile photo" title="Change photo" disabled={avatarBusy} onClick={()=>fileRef.current?.click()}><Camera size={16}/></button>
     <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="syb-profile-file-input" aria-label="Choose a profile photo" onChange={chooseAvatar}/>
    </div>
    <div className="syb-profile-identity-copy">
     <span className="syb-profile-member-label"><CircleCheck size={14}/> Signed-in SYBANO member</span>
     <h3>{profile.name||"SYBANO member"}</h3>
     <div className="syb-profile-secondary"><Mail size={14}/><span>{profile.email}</span></div>
     <div className="syb-profile-tags">
      <span><BriefcaseBusiness size={13}/>{profile.role==="supplier"?"Seller account":"Buyer account"}</span>
      {getCountry(profile.country)&&<span><CountryFlag country={profile.country} compact/>{profile.country}</span>}
     </div>
    </div>
   </div>
   <div className="syb-profile-since"><CalendarDays size={16}/><span>Member since<strong>{joinedLabel}</strong></span></div>
  </div>
  <div className="syb-profile-avatar-controls">
   <button type="button" disabled={avatarBusy} onClick={()=>fileRef.current?.click()}><Upload size={15}/>{avatarBusy?"Updating photo…":avatarPath?"Change profile photo":"Upload profile photo"}</button>
   {avatarPath&&<button type="button" disabled={avatarBusy} onClick={removeAvatar}><Trash2 size={15}/> Remove photo</button>}
   <span>JPG, PNG or WebP · Maximum 2 MB</span>
   {avatarError&&<p role="alert" className="syb-profile-avatar-error">{avatarError}</p>}
   {avatarNotice&&<p role="status" className="syb-profile-avatar-success">{avatarNotice}</p>}
  </div>
  <div className="syb-profile-body">
   <div className="syb-profile-main">
    <nav className="syb-profile-unified-nav" aria-label="Profile sections">
      <a href="#syb-profile-personal"><UserRound size={15}/> Account info</a>
      <a href="#syb-profile-company"><BriefcaseBusiness size={15}/> Company</a>
      {profile.role==="buyer"&&<a href="#syb-profile-sourcing"><Globe2 size={15}/> Sourcing</a>}
      <a href="#syb-profile-verification"><ShieldCheck size={15}/> Verification</a>
    </nav>
        <div className="syb-profile-panel syb-profile-unified-section" id="syb-profile-personal">
     <div className="syb-profile-panel-head"><div><h3>Personal information</h3><p>Information associated with your SYBANO marketplace account.</p></div><button type="button" className="syb-profile-edit" onClick={()=>{setEditing(v=>!v);setError("");setNotice("");}}><Pencil size={15}/>{editing?"Close editing":"Edit details"}</button></div>
     <form onSubmit={save}>
      <div className="syb-profile-fields">
       <label><span>Full name <b>*</b></span><input autoComplete="name" minLength={2} maxLength={120} required disabled={!editing} value={form.name} onChange={e=>setForm(v=>({...v,name:e.target.value}))} placeholder="Your full name"/></label>
       <label><span>Email address</span><div className="syb-profile-email"><Mail size={16}/><input type="email" value={profile.email} readOnly disabled aria-label="Verified sign-in email"/></div><small>Your sign-in email cannot be changed here.</small></label>
       <label><span>Country / region <b>*</b></span><div className="syb-profile-country"><CountryField required disabled={!editing} value={form.country} onChange={country=>setForm(v=>({...v,country}))} label="Country or region"/></div></label>
       <label><span>Account type</span><select disabled={!editing} value={form.role} onChange={e=>setForm(v=>({...v,role:e.target.value==="supplier"?"supplier":"buyer"}))}><option value="buyer">Buyer — source products</option><option value="supplier">Seller — offer products</option></select><small>Choosing Seller does not automatically verify your business.</small></label>
      </div>
      {error&&<p className="syb-profile-feedback error" role="alert">{error}</p>}
      {notice&&<p className="syb-profile-feedback success" role="status"><Check size={17}/>{notice}</p>}
      {editing&&<div className="syb-profile-save"><button className="syb-profile-cancel" type="button" onClick={reset}><RotateCcw size={16}/> Cancel</button><button className="syb-profile-primary" type="submit" disabled={saving||!dirty}><Save size={16}/>{saving?"Saving…":"Save changes"}</button></div>}
     </form>
    </div>
    <div id="syb-profile-company"><SybanoBusinessProfile email={profile.email} defaultCountry={profile.country} accountType={profile.role} onCompanySaved={company=>{onUpdate({...profile,company});void refreshBusiness();}}/></div>
    {profile.role==="buyer"&&<SybanoSourcingPreferences email={profile.email} onProgressChange={setSourcingReady}/>}
    <div className="syb-profile-panel syb-profile-unified-section" id="syb-profile-security">
     <div className="syb-profile-panel-head"><div><h3>Account security</h3><p>Security settings for your SYBANO account.</p></div><ShieldCheck size={24}/></div>
     <div className="syb-profile-security-row"><span className="syb-profile-security-icon"><Mail size={20}/></span><div><strong>Email one-time code</strong><p>Sign in using a code delivered to {profile.email}.</p></div><span className="syb-profile-active"><Check size={14}/> Enabled</span></div>
     <div className="syb-profile-security-row"><span className="syb-profile-security-icon"><LockKeyhole size={20}/></span><div><strong>Account session</strong><p>Your SYBANO session is used to protect access to this profile.</p></div><span className="syb-profile-active"><Check size={14}/> Active</span></div>
     <p className="syb-profile-security-tip">Never share your verification code with anyone, including people claiming to represent SYBANO.</p>
    </div>
   </div>
   <aside className="syb-profile-aside">
    <div className="syb-profile-score"><div className="syb-profile-score-head"><span><BadgeCheck size={17}/> Profile completion</span><strong>{score}%</strong></div><div className="syb-profile-meter" aria-label={score+" percent complete"}><span style={{width:score+"%"}}/></div><p>{score===100?"Your basic account details are complete.":"Complete your basic details to improve your marketplace profile."}</p>
     <div className="syb-profile-check"><CircleCheck size={17} className={profile.name?"done":""}/><span>Full name</span></div>
     <div className="syb-profile-check"><CircleCheck size={17} className={profile.email?"done":""}/><span>Email address</span></div>
     <div className="syb-profile-check"><CircleCheck size={17} className={getCountry(profile.country)?"done":""}/><span>Country / region</span></div>
     <div className="syb-profile-check"><CircleCheck size={17} className={profile.role?"done":""}/><span>Account type</span></div>
     <div className="syb-profile-check"><CircleCheck size={17} className={businessFields===6?"done":""}/><span>Company information · {businessFields}/6</span></div>
     {profile.role==="buyer"&&<div className="syb-profile-check"><CircleCheck size={17} className={sourcingReady?"done":""}/><span>Sourcing preferences</span></div>}
     {score<100&&<a className="syb-profile-complete" href={businessFields<6?"#syb-profile-company":profile.role==="buyer"&&!sourcingReady?"#syb-profile-sourcing":"#syb-profile-personal"}>Complete profile <ChevronRight size={16}/></a>}
    </div>
    <div className="syb-profile-support" id="syb-profile-verification"><ShieldCheck size={22}/><strong>Verification status</strong><p>{verificationStatus==="verified"?"Your company is verified.":verificationStatus==="pending"?"Company verification is pending review.":"Not verified — company documents may be submitted in the Company Information section."}</p><p>Verification is reviewed by SYBANO; completing fields alone never grants a badge.</p></div>
   </aside>
  </div>
 </section>;
}
