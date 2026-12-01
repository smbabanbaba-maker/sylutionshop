"use client";
import {FormEvent,useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {BadgeCheck,BriefcaseBusiness,CalendarDays,Check,ChevronRight,ChevronDown,CircleCheck,Globe2,LockKeyhole,Mail,Pencil,RotateCcw,Save,ShieldCheck,UserRound} from "lucide-react";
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
 const [securityOpen,setSecurityOpen]=useState(false);
 const [activeTab,setActiveTab]=useState<"company"|"preferences">("company");
 const [businessFields,setBusinessFields]=useState(0);
 const [sourcingReady,setSourcingReady]=useState(false);
 const [verificationStatus,setVerificationStatus]=useState("unverified");
 const [companyLogo,setCompanyLogo]=useState("");
 const [logoFailed,setLogoFailed]=useState(false);
 async function refreshBusiness(){
  try{
   const supabase=getSupabaseBrowserClient();
   const {data:{user}}=await supabase.auth.getUser();
   if(!user)return;
   const {data:rows}=await supabase.from("sybano_companies").select("name,country,business_type,address,phone,categories,registration_number,verification_status,logo_path").eq("owner_id",user.id).order("created_at",{ascending:true}).limit(1);
   const company=rows?.[0];
   if(!company){setBusinessFields(0);setVerificationStatus("unverified");setCompanyLogo("");setLogoFailed(false);return}
   const image=company.logo_path?supabase.storage.from("sybano-company-media").getPublicUrl(company.logo_path).data.publicUrl:"";
   setCompanyLogo(image);setLogoFailed(false);
   const fields=["name","country","business_type","address","phone","categories"] as const;
   setBusinessFields(fields.filter(field=>Boolean(String(company[field]||"").trim())).length);
   setVerificationStatus(company.verification_status||"unverified");
  }catch{}
 }
 useEffect(()=>{void refreshBusiness();const refresh=()=>{void refreshBusiness()};window.addEventListener("sybano-account-profile-updated",refresh);return()=>window.removeEventListener("sybano-account-profile-updated",refresh)},[profile.email]);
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
   <div><span className="syb-profile-overline">SYBANO ACCOUNT CENTER</span><h2>My Profile</h2><p>Manage your company information and sourcing preferences in one professional business workspace.</p></div>
   <Link className="syb-profile-home" href="/"><Globe2 size={17}/> Visit marketplace <ChevronRight size={16}/></Link>
  </header>
  <div className="syb-profile-hero">
   <div className="syb-profile-identity">
    <div className={"syb-profile-avatar syb-profile-freshdi-mark "+(companyLogo&&!logoFailed?"has-company-logo":"")} aria-label={companyLogo&&!logoFailed?"Company logo":"Account initials"}>{companyLogo&&!logoFailed?<img src={companyLogo} alt="Company logo" className="syb-profile-company-logo" onError={()=>setLogoFailed(true)}/>:initials}</div>
    <div className="syb-profile-identity-copy">
     <span className="syb-profile-member-label"><CircleCheck size={14}/> {profile.role==="supplier"?"Supplier workspace":"Buyer workspace"}</span>
     <h3>{profile.name||"SYBANO member"}</h3>
     <div className="syb-profile-secondary"><Mail size={14}/><span>{profile.email}</span></div>
     <div className="syb-profile-tags">
      <span><BriefcaseBusiness size={13}/>{profile.role==="supplier"?"Seller account":"Buyer account"}</span>
      {getCountry(profile.country)&&<span><CountryFlag country={profile.country} compact/>{profile.country}</span>}
     </div>
    </div>
   </div>
   <div className="syb-profile-hero-actions">
     <span className={"syb-profile-hero-status "+(verificationStatus==="verified"?"is-verified":verificationStatus==="pending"?"is-pending":"is-unverified")}>{verificationStatus==="verified"?<><ShieldCheck size={15}/> Verified business</>:verificationStatus==="pending"?<><ShieldCheck size={15}/> Verification pending</>:<><ShieldCheck size={15}/> Not verified</>}</span>
     <button type="button" className="syb-profile-edit" onClick={()=>{setEditing(v=>!v);setError("");setNotice("");}} aria-expanded={editing} aria-controls="syb-profile-account-edit"><Pencil size={15}/>{editing?"Close edit":"Edit account"}</button>
     <span className="syb-profile-hero-joined"><CalendarDays size={13}/> Joined {joinedLabel}</span>
   </div>
  </div>
  <div className="syb-profile-body">
   <div className="syb-profile-main">
    <div className="syb-profile-freshdi-tabs" role="tablist" aria-label="Business profile sections">
      <button type="button" role="tab" aria-selected={activeTab==="company"} aria-controls="syb-profile-company" className={activeTab==="company"?"active":""} onClick={()=>setActiveTab("company")}><BriefcaseBusiness size={16}/> Company information <span className="syb-profile-tab-count">{businessFields}/6</span></button>
      <button type="button" role="tab" aria-selected={activeTab==="preferences"} aria-controls="syb-profile-preferences" className={activeTab==="preferences"?"active":""} onClick={()=>setActiveTab("preferences")}><Globe2 size={16}/> {profile.role==="buyer"?"Sourcing preferences":"Selling preferences"} {profile.role==="buyer"&&!sourcingReady&&<span className="syb-profile-tab-count">Incomplete</span>}</button>
    </div>
    {editing&&<div className="syb-profile-panel syb-profile-freshdi-account-form" id="syb-profile-account-edit">
     <div className="syb-profile-panel-head"><div><h3>Account information</h3><p>Update your name, country and account type.</p></div></div>
     <form onSubmit={save}>
      <div className="syb-profile-fields">
       <label><span>Full name <b>*</b></span><input autoComplete="name" minLength={2} maxLength={120} required disabled={!editing} value={form.name} onChange={e=>setForm(v=>({...v,name:e.target.value}))} placeholder="Your full name"/></label>
       <label><span>Email address</span><div className="syb-profile-email"><Mail size={16}/><input type="email" value={profile.email} readOnly disabled aria-label="Verified sign-in email"/></div><small>Your sign-in email cannot be changed here.</small></label>
       <label><span>Country / region <b>*</b></span><div className="syb-profile-country"><CountryField required disabled={!editing} value={form.country} onChange={country=>setForm(v=>({...v,country}))} label="Country or region"/></div></label>
       <label><span>Account type</span><select disabled={!editing} value={form.role} onChange={e=>setForm(v=>({...v,role:e.target.value==="supplier"?"supplier":"buyer"}))}><option value="buyer">Buyer — source products</option><option value="supplier">Seller — offer products</option></select><small>Choosing Seller does not automatically verify your business.</small></label>
      </div>
      {error&&<p className="syb-profile-feedback error" role="alert">{error}</p>}
      {notice&&<p className="syb-profile-feedback success" role="status"><Check size={17}/>{notice}</p>}
      <div className="syb-profile-save"><button className="syb-profile-cancel" type="button" onClick={reset}><RotateCcw size={16}/> Cancel</button><button className="syb-profile-primary" type="submit" disabled={saving||!dirty}><Save size={16}/>{saving?"Saving…":"Save changes"}</button></div>
     </form>
    </div>}
    <div id="syb-profile-company" role="tabpanel" hidden={activeTab!=="company"}><SybanoBusinessProfile email={profile.email} defaultCountry={profile.country} accountType={profile.role} onCompanySaved={company=>{onUpdate({...profile,company});void refreshBusiness();}}/></div>
    <div id="syb-profile-preferences" role="tabpanel" hidden={activeTab!=="preferences"}>
      {profile.role==="buyer"?<SybanoSourcingPreferences email={profile.email} onProgressChange={setSourcingReady}/>:<div className="syb-profile-unified-section syb-profile-seller-preferences"><h3>Selling preferences</h3><p>Manage the products your business offers. Product categories and company capabilities are saved in Company Information.</p><div className="syb-profile-seller-links"><Link href="/account?tab=add-product">Add product <ChevronRight size={15}/></Link><Link href="/account?tab=my-products">Manage products <ChevronRight size={15}/></Link></div></div>}
    </div>
    <div className="syb-profile-freshdi-security syb-profile-disclosure" id="syb-profile-security">
     <button type="button" className="syb-profile-disclosure-trigger" aria-expanded={securityOpen} onClick={()=>setSecurityOpen(v=>!v)}><span><LockKeyhole size={19}/><strong>Account security</strong><small>Email sign-in and active account session</small></span><ChevronDown size={18} className={securityOpen?"rotated":""}/></button>
     {securityOpen&&<div className="syb-profile-disclosure-content">
      <div className="syb-profile-security-row"><span className="syb-profile-security-icon"><Mail size={20}/></span><div><strong>Email one-time code</strong><p>Sign in using a code delivered to {profile.email}.</p></div><span className="syb-profile-active"><Check size={14}/> Enabled</span></div>
      <div className="syb-profile-security-row"><span className="syb-profile-security-icon"><LockKeyhole size={20}/></span><div><strong>Account session</strong><p>Your SYBANO session protects access to this profile.</p></div><span className="syb-profile-active"><Check size={14}/> Active</span></div>
      <p className="syb-profile-security-tip">Never share your verification code with anyone claiming to represent SYBANO.</p>
     </div>}
    </div>
   </div>
   <aside className="syb-profile-aside">
    <div className="syb-profile-score"><div className="syb-profile-score-head"><span><BadgeCheck size={17}/> Profile Score</span><strong>{score}%</strong></div><div className="syb-profile-freshdi-score-summary"><div className="syb-profile-score-ring" aria-label={score+" percent of required profile fields completed"} style={{background:`conic-gradient(#ff4747 ${score}%, #edf0f3 0)`}}><div className="syb-profile-score-ring-center">{score}%</div></div><p>{score===100?"All measured profile fields are complete.":"Complete your company and account details to improve your business profile."}</p></div>
     <div className="syb-profile-check"><CircleCheck size={17} className={profile.name?"done":""}/><span>Full name</span></div>
     <div className="syb-profile-check"><CircleCheck size={17} className={profile.email?"done":""}/><span>Email address</span></div>
     <div className="syb-profile-check"><CircleCheck size={17} className={getCountry(profile.country)?"done":""}/><span>Country / region</span></div>
     <div className="syb-profile-check"><CircleCheck size={17} className={profile.role?"done":""}/><span>Account type</span></div>
     <div className="syb-profile-check"><CircleCheck size={17} className={businessFields===6?"done":""}/><span>Company information · {businessFields}/6</span></div>
     {profile.role==="buyer"&&<div className="syb-profile-check"><CircleCheck size={17} className={sourcingReady?"done":""}/><span>Sourcing preferences</span></div>}
     {score<100&&<button type="button" className="syb-profile-complete" onClick={()=>{if(businessFields<6){setActiveTab("company");return}if(profile.role==="buyer"&&!sourcingReady){setActiveTab("preferences");return}setEditing(true)}}>Complete profile <ChevronRight size={16}/></button>}
    </div>
    <div className="syb-profile-support" id="syb-profile-verification"><ShieldCheck size={22}/><strong>Verification status</strong><p>{verificationStatus==="verified"?"Your company is verified.":verificationStatus==="pending"?"Company verification is pending review.":"Not verified — company documents may be submitted in the Company Information section."}</p><p>Verification is reviewed by SYBANO; completing fields alone never grants a badge.</p></div>
   </aside>
  </div>
 </section>;
}
