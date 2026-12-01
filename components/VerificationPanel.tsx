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
 useEffect(()=>{
  let alive=true;
  const load=async()=>{
   try{
    const client=getSupabaseBrowserClient();
    const {data:{user}}=await client.auth.getUser();
    if(!user||!alive)return;
    setEmailStatus(user.email_confirmed_at?"verified":"unverified");
    const {data}=await client.from("sybano_companies").select("id,verification_status").eq("owner_id",user.id).order("created_at",{ascending:true}).limit(1);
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

 const companyCountry=country||account.country;
 const guide=verificationGuide(getCountry(companyCountry)?.code||"");
 const docs=[
 {id:"license" as const,title:guide.registrationLabel,description:"Business identity evidence · document preview only",guide:guide.registrationHelp},
 {id:"tax" as const,title:guide.taxLabel,description:"Where applicable · requirements depend on jurisdiction",guide:guide.taxHelp},
 {id:"import" as const,title:"Previous trading evidence (optional)",description:"Only if the business has trade history. Not required for new companies.",guide:"Optional examples may include redacted commercial invoices or shipping documents. Never upload sensitive evidence in this demo."}
 ];
 const primaryDocs=1;
 const [phoneCountry,setPhoneCountry]=useState(companyCountry);
 useEffect(()=>{setPhoneCountry(companyCountry)},[companyCountry]);
 const [workEmail,setWorkEmail]=useState("");
 useEffect(()=>{if(account.email)setWorkEmail(current=>current||account.email)},[account.email]);
 const [selected,setSelected]=useState<Partial<Record<FileKind,{name:string;size:number}>>>({});
 const [guides,setGuides]=useState<FileKind[]>([]);
 const [notice,setNotice]=useState("");
 const [phone,setPhone]=useState("");
 const [previewResult,setPreviewResult]=useState(false);
 function chooseDoc(id:FileKind,file?:File){
  if(!file)return;
  if(file.size>10*1024*1024){setNotice("File exceeds 10 MB. Choose a smaller file.");return}
  const types=["application/pdf","image/jpeg","image/png","image/webp"];
  const ext=file.name.toLowerCase().split(".").pop();
  if(!types.includes(file.type)||!["pdf","jpg","jpeg","png","webp"].includes(ext||"")){setNotice("Use PDF, JPG, PNG or WEBP (max 10 MB).");return}
  setSelected(old=>({...old,[id]:{name:file.name,size:file.size}}));
  setNotice("File selected locally. No document has been uploaded or stored by SYBANO.");
 }
 const prepared=Number(Boolean(selected.license));
 const progress=Math.round(prepared/primaryDocs*100);
 return <div className="sv-page">
  <div className="sv-topline"><div><span className="sv-eyebrow">SYBANO TRUST CENTER</span><h2>Verification Details</h2><p>Check which credentials are confirmed, pending review or still incomplete.</p></div><span className="sv-demo-label"><ShieldCheck size={14}/> Live account status</span></div>
  <div className="syb-verification-status-overview">
    <div className="syb-verification-overview-head"><div><span>VERIFICATION OVERVIEW</span><h3>Build a trusted business identity</h3><p>These statuses reflect confirmed account email and business review records. Phone and separate work-email verification are not yet connected.</p></div><span className={"syb-verification-overview-badge "+(businessStatus==="verified"?"is-verified":businessStatus==="pending"?"is-pending":"is-unverified")}>{businessStatus==="verified"?"Verified business":businessStatus==="pending"?"Review pending":"Not yet verified"}</span></div>
    <div className="syb-verification-overview-grid">
     <div><Mail size={19}/><strong>Account email</strong><VerificationStatus status={emailStatus}/><small>{emailStatus==="verified"?"Confirmed through authentication":"Email confirmation not recorded"}</small></div>
     <div><Phone size={19}/><strong>Phone number</strong><VerificationStatus status="unverified"/><small>SMS confirmation not connected</small></div>
     <div><FileText size={19}/><strong>Business documents</strong><VerificationStatus status={businessStatus}/><small>{businessStatus==="verified"?"Business review approved":businessStatus==="pending"?"Under review":businessStatus==="rejected"?"Review rejected":"No approved review"}</small></div>
     <div><Mail size={19}/><strong>Work email</strong><VerificationStatus status="unverified"/><small>Separate confirmation not connected</small></div>
    </div>
    <Link className="syb-verification-company-link" href="/account?tab=profile"><Building2 size={16}/> Manage company documents in Profile <ArrowRight size={15}/></Link>
  </div>
  <div className="sv-progress"><div><ShieldCheck size={18}/><strong>Document preparation · {businessStatus==="verified"?"Business verified":businessStatus==="pending"?"Review pending":"Not verified"}</strong><span>{prepared}/{primaryDocs} registration document selected locally</span></div><div className="sv-progress-track"><div style={{width:progress+"%"}}/></div><p>This document-preparation form is a local preview. For live business document submission, use Company Information in your Profile. A successful upload does not automatically grant verification.</p></div>
  <div className="sv-jurisdiction-note"><strong>Registered business country: {companyCountry||"Not selected"}</strong><p>{guide.authorityNote}</p><p>These are illustrative preparation guidelines, not validated legal requirements. Your registration country is taken from your account; change it in Profile. Tax and prior-import evidence are optional here unless a future authorized review requires them.</p></div>
  <section className="sv-card">
   <header className="sv-section-header"><div className="sv-title-with-icon"><span className="sv-icon sv-phone"><Phone size={20}/></span><div><h3>Verify phone number</h3><p>Allow suppliers to reach a verified business phone after confirmation.</p></div></div><VerificationStatus status="unverified"/></header>
   <div className="sv-global-phone-row">
    <label className="sv-global-country"><span>Phone country / region</span><CountryField value={phoneCountry} onChange={value=>{setPhoneCountry(value);setPhone("");setNotice("");}} label="Phone country or region"/></label>
    <label className="sv-global-dial"><span>Dialling code</span><output>{phoneCountry?(getDialingCode(phoneCountry)||"Not listed"):"Select country"}</output></label>
    <label className="sv-global-number"><span>Business phone number</span><input type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Local phone number" aria-label="Business phone number"/></label>
    <button type="button" className="sv-global-phone-action" onClick={()=>setNotice(!getCountry(phoneCountry)?"Select a valid country or region first.":!phone.trim()?"Enter a business phone number first.":"SMS/OTP verification requires the secure backend. No message has been sent.")}>Verify phone</button>
   </div>
   <p className="sv-field-hint">Select any supported country or territory. Dialling codes follow international telephone data. The selected phone country can differ from the company's registration country.</p>
   <p className="sv-field-hint">No SMS or OTP is sent in demo mode. Never enter a one-time code into this preview.</p>
  </section>
  <section className="sv-card">
   <header className="sv-section-header"><div className="sv-title-with-icon"><span className="sv-icon sv-doc"><FileText size={20}/></span><div><h3>Verify business documents</h3><p>Prepare evidence of your company registration and trading history.</p></div></div><VerificationStatus status={businessStatus}/></header>
   <div className="sv-doc-grid">{docs.map(doc=><article className="sv-doc-card" key={doc.id}>
    <div className="sv-doc-title"><h4>{doc.title}</h4><VerificationStatus status="unverified" text="Not submitted"/></div>
    <p>{doc.description}</p>
    <button className="sv-guide-toggle" type="button" aria-expanded={guides.includes(doc.id)} onClick={()=>setGuides(old=>old.includes(doc.id)?old.filter(x=>x!==doc.id):[...old,doc.id])}><HelpCircle size={15}/> {guides.includes(doc.id)?"Hide document guide":"View document guide"}</button>
    {guides.includes(doc.id)&&<div className="sv-document-guide">{doc.guide}</div>}
    <label className="sv-upload-zone"><UploadCloud size={21}/><strong>{selected[doc.id]?.name??"Choose file (demo preview)"}</strong><small>PDF, JPG, PNG, WEBP · Max 10 MB</small><input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={e=>{chooseDoc(doc.id,e.target.files?.[0]);e.target.value=""}}/></label>
    {selected[doc.id]&&<div className="sv-selected"><Check size={15}/> Selected locally · Not uploaded</div>}
   </article>)}</div>
   <p className="sv-private-note"><LockKeyhole size={16}/> For safety, SYBANO does not upload or save sensitive identity documents in this demonstration. Previous import evidence is optional, and selecting files is not a verification approval.</p>
  </section>
  <section className="sv-card">
   <header className="sv-section-header"><div className="sv-title-with-icon"><span className="sv-icon sv-mail"><Mail size={20}/></span><div><h3>Verify work email</h3><p>Use an email associated with your company to build buyer confidence.</p></div></div><VerificationStatus status="unverified"/></header>
   <div className="sv-inline-field sv-email-field"><Mail size={18}/><input type="email" value={workEmail} onChange={e=>setWorkEmail(e.target.value)} placeholder="name@yourcompany.com" aria-label="Work email address"/><button type="button" onClick={()=>{setPreviewResult(true);setNotice("Email verification is not connected. No verification link has been sent.")}}>Verify email</button></div>
   {previewResult&&<p className="sv-field-hint">No verification email has been sent. This requires authentication and an email service.</p>}
  </section>
  <section className="sv-card sv-identity-card"><div className="sv-title-with-icon"><span className="sv-icon sv-identity"><Building2 size={20}/></span><div><h3>Company identity review</h3><p>Registration data, company address and ownership checks.</p></div></div><VerificationStatus status="unverified" text="Not started"/><button type="button" onClick={onProfile}>Complete company profile <ArrowRight size={16}/></button></section>
  <div className="sv-legend"><strong>Status color guide</strong><div><VerificationStatus status="verified"/><span>Confirmed by a real verification process</span></div><div><VerificationStatus status="pending"/><span>Submitted and awaiting review</span></div><div><VerificationStatus status="unverified"/><span>No valid confirmation yet</span></div><div><VerificationStatus status="rejected"/><span>Rejected after review</span></div></div>
  {notice&&<StatusNotice tone={/exceeds|use pdf|choose a smaller|invalid|select a valid|enter a business|failed|error/i.test(notice)?"error":/selected locally/i.test(notice)?"info":"warning"}>{notice}</StatusNotice>}
 </div>
}
