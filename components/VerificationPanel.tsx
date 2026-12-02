"use client";
import {useEffect,useState} from "react";
import {Check, CheckCircle2, CircleAlert, FileText, HelpCircle, Mail, Phone, ShieldCheck, UploadCloud, XCircle, LockKeyhole, Info, ArrowRight, Building2} from "lucide-react";
import {CountryField,getDialingCode,getCountry} from "@/components/CountryFlag";
import {verificationGuide} from "@/lib/verification-guidance";
import {useAccountDefaults} from "@/lib/account-defaults";
import {StatusNotice} from "@/components/StatusUI";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
import Link from "next/link";
type Status="verified"|"pending"|"unverified"|"rejected";
type FileKind="license"|"import"|"tax";
function VerificationStatus({status,text}:{status:Status;text?:string}){
 const label=text??({verified:"Verified",pending:"Pending review",unverified:"Unverified",rejected:"Rejected"} as const)[status];
 return <span className={"sv-status sv-status-"+status}>
 {status==="verified"?<CheckCircle2 size={16}/>:status==="rejected"?<XCircle size={16}/>:status==="pending"?<CircleAlert size={16}/>:<CircleAlert size={16}/>}
 {label}</span>;
}

export function VerificationPanel({country="",role="buyer",onProfile}:{country?:string;role?:"buyer"|"supplier";onProfile:()=>void}){
 const account=useAccountDefaults();
 const [emailStatus,setEmailStatus]=useState<Status>("unverified");
 const [businessStatus,setBusinessStatus]=useState<Status>("unverified");
 const [verificationLoading,setVerificationLoading]=useState(true);
 const [savedPhone,setSavedPhone]=useState<{country:string;national:string}|null>(null);
 const [editingPhone,setEditingPhone]=useState(false);
 const [savingPhone,setSavingPhone]=useState(false);
 const [phoneError,setPhoneError]=useState("");
 const [phoneNotice,setPhoneNotice]=useState("");
 const [companyRecord,setCompanyRecord]=useState<{id:string;registration_number:string|null}|null>(null);
 const [registrationFile,setRegistrationFile]=useState<File|null>(null);
 const [submittingDocument,setSubmittingDocument]=useState(false);
 const [documentNotice,setDocumentNotice]=useState("");
 const [documentError,setDocumentError]=useState("");
 useEffect(()=>{
  let alive=true;
  const load=async()=>{
   try{
    const client=getSupabaseBrowserClient();
    const {data:{user}}=await client.auth.getUser();
    if(!user||!alive)return;
    setEmailStatus(user.email_confirmed_at?"verified":"unverified");
    const {data:profile,error:profileError}=await client.from("sybano_profiles").select("phone_country,phone_national").eq("id",user.id).maybeSingle();
    if(profileError)throw profileError;
    if(alive){
     const national=String(profile?.phone_national||"");
     const region=String(profile?.phone_country||"");
     setSavedPhone(national?{country:region,national}:null);
     if(national){setPhone(national);setPhoneCountry(region||country||account.country);setEditingPhone(false)}
    }
    const {data}=await client.from("sybano_companies").select("id,verification_status,registration_number").eq("owner_id",user.id).order("created_at",{ascending:true}).limit(1);
    if(alive)setCompanyRecord(data?.[0]?{id:data[0].id,registration_number:data[0].registration_number}:null);
    if(alive){
     let status=data?.[0]?.verification_status;
     if(data?.[0]?.id&&status!=="verified"){
      const {data:requests}=await client.from("sybano_business_verification_requests").select("status").eq("company_id",data[0].id).order("created_at",{ascending:false}).limit(1);
      if(requests?.[0]?.status==="pending")status="pending";
      else if(requests?.[0]?.status==="rejected")status="rejected";
     }
     setBusinessStatus(status==="verified"?"verified":status==="pending"?"pending":status==="rejected"?"rejected":"unverified");
    }
   }catch{}finally{if(alive)setVerificationLoading(false)}
  };
  void load();
  const refresh=()=>{void load()};
  window.addEventListener("sybano-account-profile-updated",refresh);
  return()=>{alive=false;window.removeEventListener("sybano-account-profile-updated",refresh)};
 },[]);

 async function submitRegistrationDocument(){
  if(submittingDocument)return;
  setDocumentError("");setDocumentNotice("");
  if(!companyRecord){setDocumentError("Create your company profile before submitting documents.");return}
  if(!companyRecord.registration_number?.trim()){setDocumentError("Add your official registration number in Company Information first.");return}
  if(businessStatus==="pending"||businessStatus==="verified"){setDocumentError("This company has an existing pending or approved verification.");return}
  const file=registrationFile;
  if(!file){setDocumentError("Choose an official business registration document.");return}
  if(!["application/pdf","image/jpeg","image/png"].includes(file.type)||file.size===0||file.size>5*1024*1024){setDocumentError("Choose a PDF, JPG or PNG document up to 5 MB.");return}
  setSubmittingDocument(true);
  try{
   const client=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await client.auth.getUser();
   if(authError||!user)throw new Error("Please sign in again.");
   const {data:existing}=await client.from("sybano_business_verification_requests").select("status").eq("company_id",companyRecord.id).eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1);
   if(existing?.[0]?.status==="pending")throw new Error("Your previous document is already pending review.");
   const ext=file.type==="application/pdf"?"pdf":file.type==="image/png"?"png":"jpg";
   const path=user.id+"/"+companyRecord.id+"/verification-"+crypto.randomUUID()+"."+ext;
   const storage=client.storage.from("sybano-verification-docs");
   const {error:uploadError}=await storage.upload(path,file,{contentType:file.type,upsert:false});
   if(uploadError)throw uploadError;
   const {error:requestError}=await client.from("sybano_business_verification_requests").insert({company_id:companyRecord.id,owner_id:user.id,document_path:path,status:"pending"});
   if(requestError){await storage.remove([path]);throw requestError}
   setRegistrationFile(null);
   setBusinessStatus("pending");
   setDocumentNotice("Document submitted securely. Status: Pending review. Your business is not verified until an authorized review approves it.");
   window.dispatchEvent(new Event("sybano-account-profile-updated"));
  }catch(e){setDocumentError(e instanceof Error?e.message:"Could not submit the document.")}
  finally{setSubmittingDocument(false)}
 }

 const companyCountry=country||account.country;
 const guide=verificationGuide(getCountry(companyCountry)?.code||"");
 const [phoneCountry,setPhoneCountry]=useState(companyCountry);
 useEffect(()=>{setPhoneCountry(current=>current||companyCountry)},[companyCountry]);
 const [workEmail,setWorkEmail]=useState("");
 const [verifiedWorkEmail,setVerifiedWorkEmail]=useState("");
 const [workEmailVerified,setWorkEmailVerified]=useState(false);
 const [workOtp,setWorkOtp]=useState("");
 const [workOtpSent,setWorkOtpSent]=useState(false);
 const [workBusy,setWorkBusy]=useState(false);
 const [workNotice,setWorkNotice]=useState("");
 const [workError,setWorkError]=useState("");
 const [workEdit,setWorkEdit]=useState(false);
 useEffect(()=>{if(account.email)setWorkEmail(current=>current||account.email)},[account.email]);
 useEffect(()=>{
  let active=true;
  async function loadWorkStatus(){
   try{
    const client=getSupabaseBrowserClient();
    const {data,error}=await client.functions.invoke("sybano-work-email-otp",{body:{action:"status"}});
    if(error||!active)return;
    if(data?.email){setVerifiedWorkEmail(String(data.email));setWorkEmailVerified(Boolean(data.verified));setWorkEmail(String(data.email))}
   }catch{}
  }
  void loadWorkStatus();return()=>{active=false};
 },[]);
 async function workEmailAction(action:"send"|"verify"){
  if(workBusy)return;setWorkError("");setWorkNotice("");
  if(action==="send"&&!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(workEmail.trim())){setWorkError("Enter a valid work email address.");return}
  if(action==="verify"&&!/^\\d{6}$/.test(workOtp.trim())){setWorkError("Enter the six-digit email code.");return}
  setWorkBusy(true);
  try{
   const client=getSupabaseBrowserClient();
   const {data,error}=await client.functions.invoke("sybano-work-email-otp",{body:action==="send"?{action:"send",email:workEmail.trim()}:{action:"verify",code:workOtp.trim()}});
   if(error){
    const response=error.context as Response|undefined;let message="Could not process work email verification.";
    if(response&&typeof response.json==="function"){try{const result=await response.json();message=String(result?.message||message)}catch{}}
    throw new Error(message);
   }
   if(data?.message)setWorkNotice(String(data.message));
   if(action==="send"){
    if(data?.alreadyVerified){setWorkEmailVerified(true);setVerifiedWorkEmail(String(data.email||workEmail).toLowerCase());setWorkOtpSent(false)}
    else{setWorkOtpSent(true);setWorkOtp("");setWorkEmailVerified(false)}
   }else if(data?.verified){
    setWorkEmailVerified(true);setVerifiedWorkEmail(String(data.email||workEmail).toLowerCase());setWorkOtpSent(false);setWorkEdit(false);setWorkOtp("");
   }
  }catch(e){setWorkError(e instanceof Error?e.message:"Verification request failed.")}
  finally{setWorkBusy(false)}
 }

 const [notice,setNotice]=useState("");
 const [phone,setPhone]=useState("");

 async function savePhone(){
  if(savingPhone)return;
  setPhoneError("");setPhoneNotice("");
  const region=getCountry(phoneCountry);
  if(!region||!getDialingCode(phoneCountry)){setPhoneError("Select a valid phone country or region.");return}
  const entered=phone.trim();
  if(!/^[+()\d\s-]+$/.test(entered)){setPhoneError("Enter digits only, with optional spaces, brackets or hyphens.");return}
  const digits=entered.replace(/\D/g,"");
  if(!/^[0-9]{5,15}$/.test(digits)){setPhoneError("Enter a valid national phone number between 5 and 15 digits.");return}
  if(entered.includes("+")){setPhoneError("Enter the national phone number only. The country dialling code is selected above.");return}
  setSavingPhone(true);
  try{
   const client=getSupabaseBrowserClient(),{data:{user},error:authError}=await client.auth.getUser();
   if(authError||!user)throw new Error("Sign in to save your phone number.");
   const {data,error}=await client.from("sybano_profiles").update({phone_country:phoneCountry,phone_national:digits,updated_at:new Date().toISOString()}).eq("id",user.id).select("phone_country,phone_national").single();
   if(error)throw error;
   setSavedPhone({country:data.phone_country,national:data.phone_national});setPhone(data.phone_national);setPhoneCountry(data.phone_country);
   setEditingPhone(false);setPhoneNotice("Phone number saved to your account. It is not verified; SMS OTP will be added later.");
   window.dispatchEvent(new Event("sybano-account-profile-updated"));
  }catch(e){setPhoneError(e instanceof Error?e.message:"Unable to save the phone number.");}
  finally{setSavingPhone(false)}
 }

 return <div className="sv-page">
  <div className="sv-topline"><div><span className="sv-eyebrow">SYBANO TRUST CENTER</span><h2>Verification Details</h2><p>Check which credentials are confirmed, pending review or still incomplete.</p></div><span className="sv-demo-label"><ShieldCheck size={14}/> Live account status</span></div>
  <div className="syb-verification-status-overview">
    <div className="syb-verification-overview-head"><div><span>VERIFICATION OVERVIEW</span><h3>Build a trusted business identity</h3><p>These statuses reflect confirmed account email and business review records. Phone OTP will be added later. Work email confirmation uses a separate one-time email code.</p></div><span className={"syb-verification-overview-badge "+(businessStatus==="verified"?"is-verified":businessStatus==="pending"?"is-pending":"is-unverified")}>{businessStatus==="verified"?"Verified business":businessStatus==="pending"?"Review pending":"Not yet verified"}</span></div>
    <div className="syb-verification-overview-grid">
     <div><Mail size={19}/><strong>Account email</strong><VerificationStatus status={emailStatus}/><small>{emailStatus==="verified"?"Confirmed through authentication":"Email confirmation not recorded"}</small></div>
     <div><Phone size={19}/><strong>Phone number</strong><VerificationStatus status="unverified" text={savedPhone?"Added · Not verified":"Not added"}/><small>{savedPhone?"Number saved. OTP verification not enabled.":"Add your phone now; OTP can be completed later."}</small></div>
     <div><FileText size={19}/><strong>Business documents</strong><VerificationStatus status={businessStatus}/><small>{businessStatus==="verified"?"Business review approved":businessStatus==="pending"?"Under review":businessStatus==="rejected"?"Review rejected":"No approved review"}</small></div>
     <div><Mail size={19}/><strong>Work email</strong><VerificationStatus status={workEmailVerified?"verified":"unverified"}/><small>{workEmailVerified?"Confirmed with one-time email code":"Confirm company email with OTP"}</small></div>
    </div>
    <Link className="syb-verification-company-link" href="/account?tab=profile"><Building2 size={16}/> Manage company documents in Profile <ArrowRight size={15}/></Link>
  </div>
  <div className="sv-jurisdiction-note"><strong>Registered business country: {companyCountry||"Not selected"}</strong><p>{guide.authorityNote}</p><p>Business document requirements vary by country and legal entity. SYBANO requests official registration evidence; any additional documentation will be assessed against the applicable jurisdiction.</p></div>
  <section className="sv-card syb-account-phone-card">
   <header className="sv-section-header"><div className="sv-title-with-icon"><span className="sv-icon sv-phone"><Phone size={20}/></span><div><h3>Phone number</h3><p>Add your contact number now. SMS OTP verification will be introduced later.</p></div></div><VerificationStatus status="unverified" text={savedPhone?"Added · Not verified":"Not verified"}/></header>
   {savedPhone&&!editingPhone?<div className="syb-account-phone-summary">
     <div className="syb-account-phone-details"><strong><Phone size={17}/> Number saved</strong><span>{getDialingCode(savedPhone.country)} {savedPhone.national}</span><small>{savedPhone.country} · Not verified (OTP not enabled)</small></div>
     <button type="button" onClick={()=>{setEditingPhone(true);setPhoneError("");setPhoneNotice("");}}><ArrowRight size={15}/> Edit number</button>
   </div>:<div className="sv-global-phone-row">
    <label className="sv-global-country"><span>Phone country / region</span><CountryField value={phoneCountry} onChange={value=>{setPhoneCountry(value);setPhone("");setPhoneError("");setPhoneNotice("");}} label="Phone country or region"/></label>
    <label className="sv-global-dial"><span>Dialling code</span><output>{phoneCountry?(getDialingCode(phoneCountry)||"Not listed"):"Select country"}</output></label>
    <label className="sv-global-number"><span>Phone number (national format)</span><input type="tel" inputMode="tel" autoComplete="tel-national" maxLength={28} value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Enter local phone number" aria-label="Phone number"/></label>
    <button type="button" className="sv-global-phone-action" disabled={savingPhone} onClick={()=>void savePhone()}>{savingPhone?"Saving…":"Save number"}</button>
    {savedPhone&&<button type="button" className="syb-account-phone-cancel" disabled={savingPhone} onClick={()=>{setEditingPhone(false);setPhone(savedPhone.national);setPhoneCountry(savedPhone.country);setPhoneError("");}}>Cancel</button>}
   </div>}
   {phoneError&&<p className="syb-profile-feedback error" role="alert">{phoneError}</p>}
   {phoneNotice&&<p className="syb-profile-feedback success" role="status">{phoneNotice}</p>}
   <p className="sv-field-hint">Choose your country or region and save your national phone number. We do not send an SMS, grant a phone-verified badge, or use the number to sign you in at this stage.</p>
  </section>
  <section className="sv-card syb-live-verification-document">
   <header className="sv-section-header"><div className="sv-title-with-icon"><span className="sv-icon sv-doc"><FileText size={20}/></span><div><h3>Verify business documents</h3><p>Securely submit official company registration evidence for review.</p></div></div><VerificationStatus status={businessStatus}/></header>
   <div className="syb-live-document-requirements">
    <div><strong><Building2 size={17}/> Registered company</strong><span>{companyRecord?"Company profile found":"Company profile not created"}</span></div>
    <div><strong><FileText size={17}/> Registration number</strong><span>{companyRecord?.registration_number?"Saved in company profile":"Missing registration number"}</span></div>
    <div><strong><LockKeyhole size={17}/> Document privacy</strong><span>Private storage; not visible to marketplace buyers</span></div>
   </div>
   {businessStatus==="verified"?<div className="syb-live-doc-state is-verified"><CheckCircle2 size={21}/><div><strong>Business verification approved</strong><p>There is no need to upload another registration certificate.</p></div></div>:
   businessStatus==="pending"?<div className="syb-live-doc-state is-pending"><CircleAlert size={21}/><div><strong>Submitted — pending review</strong><p>Your business remains unverified until authorized review is completed. Further submissions are disabled while it is pending.</p></div></div>:
   <div className="syb-live-document-form">
    {businessStatus==="rejected"&&<p className="syb-live-doc-state is-rejected"><CircleAlert size={16}/> The previous request was rejected. Review your documents before resubmitting.</p>}
    <h4>{guide.registrationLabel}</h4><p>{guide.registrationHelp}</p>
    <p><strong>Accepted:</strong> PDF, JPG or PNG · Maximum 5 MB. Submit only authentic documents for a company you are authorized to represent.</p>
    {!companyRecord||!companyRecord.registration_number?<div className="syb-live-doc-not-ready"><CircleAlert size={17}/> {companyRecord?"First add your official business registration number in Company Information.":"First create your company in Profile."}<button type="button" onClick={onProfile}>Open Company Information <ArrowRight size={15}/></button></div>:
    <>
     <label className="sv-upload-zone syb-live-doc-upload"><UploadCloud size={25}/><strong>{registrationFile?registrationFile.name:"Choose registration document"}</strong><small>{registrationFile?(registrationFile.size/1024/1024).toFixed(2)+" MB selected":"PDF / JPG / PNG · Maximum 5 MB"}</small><input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" disabled={submittingDocument} onChange={e=>{const file=e.target.files?.[0]||null;e.target.value="";setDocumentError("");setDocumentNotice("");if(file&&(!["application/pdf","image/jpeg","image/png"].includes(file.type)||!file.size||file.size>5*1024*1024)){setDocumentError("Choose PDF, JPG or PNG up to 5 MB.");setRegistrationFile(null)}else setRegistrationFile(file)}}/></label>
     <button type="button" className="syb-business-primary syb-live-doc-submit" disabled={!registrationFile||submittingDocument} onClick={()=>void submitRegistrationDocument()}><ShieldCheck size={17}/>{submittingDocument?"Uploading securely…":"Submit for review"}</button>
    </>}
   </div>}
   {documentError&&<p className="syb-profile-feedback error" role="alert">{documentError}</p>}
   {documentNotice&&<p className="syb-profile-feedback success" role="status">{documentNotice}</p>}
   <div className="syb-live-doc-other"><strong>Other documents (only when applicable)</strong><p>{guide.taxLabel}: {guide.taxHelp} Prior trading records are optional for businesses with existing trading history. No additional files are required in this submission form.</p></div>
   <p className="sv-private-note"><LockKeyhole size={16}/> Registration files are stored in a private Supabase bucket. Selecting a file does not verify a company; the approval process is separate.</p>
  </section>
  <section className="sv-card syb-work-email-card">
   <header className="sv-section-header"><div className="sv-title-with-icon"><span className="sv-icon sv-mail"><Mail size={20}/></span><div><h3>Verify work email</h3><p>Receive a six-digit verification code at your work email address.</p></div></div><VerificationStatus status={workEmailVerified?"verified":"unverified"}/></header>
   {workEmailVerified&&!workEdit?<div className="syb-work-email-verified"><div><CheckCircle2 size={19}/><span><strong>Work email verified</strong><small>{verifiedWorkEmail}</small></span></div><button type="button" onClick={()=>{setWorkEdit(true);setWorkOtpSent(false);setWorkError("");setWorkNotice("")}}>Change email</button></div>:<>
    <div className="sv-inline-field sv-email-field"><Mail size={18}/><input type="email" autoComplete="email" value={workEmail} onChange={e=>{setWorkEmail(e.target.value);setWorkOtpSent(false);setWorkOtp("");setWorkNotice("");setWorkError("")}} placeholder="name@yourcompany.com" aria-label="Work email address"/><button type="button" disabled={workBusy||!workEmail.trim()} onClick={()=>void workEmailAction("send")}>{workBusy?"Processing…":workOtpSent?"Resend OTP":"Send OTP"}</button></div>
    {workOtpSent&&<div className="syb-work-otp-entry"><label htmlFor="syb-work-otp-input">Enter six-digit OTP</label><div><input id="syb-work-otp-input" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={workOtp} onChange={e=>setWorkOtp(e.target.value.replace(/\\D/g,"").slice(0,6))} placeholder="000000"/><button type="button" disabled={workBusy||workOtp.length!==6} onClick={()=>void workEmailAction("verify")}>Verify code</button></div><small>Expires after 10 minutes. Check Spam if necessary. Five attempts per code.</small></div>}
    {workEdit&&<button type="button" className="syb-work-email-cancel" onClick={()=>{setWorkEdit(false);setWorkEmail(verifiedWorkEmail);setWorkOtpSent(false);setWorkError("");setWorkNotice("")}}>Cancel</button>}
   </>}
   {workError&&<p className="syb-profile-feedback error" role="alert">{workError}</p>}
   {workNotice&&<p className="syb-profile-feedback success" role="status">{workNotice}</p>}
   <p className="sv-field-hint">Work-email verification does not change your login email and does not approve business registration documents.</p>
  </section>
  <section className="sv-card sv-identity-card"><div className="sv-title-with-icon"><span className="sv-icon sv-identity"><Building2 size={20}/></span><div><h3>Company identity review</h3><p>Registration data, company address and ownership checks.</p></div></div><VerificationStatus status="unverified" text="Not started"/><button type="button" onClick={onProfile}>Complete company profile <ArrowRight size={16}/></button></section>
  <div className="sv-legend"><strong>Status color guide</strong><div><VerificationStatus status="verified"/><span>Confirmed by a real verification process</span></div><div><VerificationStatus status="pending"/><span>Submitted and awaiting review</span></div><div><VerificationStatus status="unverified"/><span>No valid confirmation yet</span></div><div><VerificationStatus status="rejected"/><span>Rejected after review</span></div></div>
  {notice&&<StatusNotice tone={/exceeds|use pdf|choose a smaller|invalid|select a valid|enter a business|failed|error/i.test(notice)?"error":/selected locally/i.test(notice)?"info":"warning"}>{notice}</StatusNotice>}
 </div>
}
