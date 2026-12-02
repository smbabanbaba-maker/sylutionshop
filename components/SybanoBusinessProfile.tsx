"use client";
import {ChangeEvent,FormEvent,useEffect,useRef,useState} from "react";
import Link from "next/link";
import {Building2,Check,ExternalLink,FileCheck2,ImagePlus,LockKeyhole,Save,ShieldAlert,ShieldCheck,Upload,UsersRound,Pencil,ChevronDown,CheckCircle2} from "lucide-react";
import {CountryField,CountryFlag,getCountry} from "@/components/CountryFlag";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";

type Company={
 id:string;name:string;country:string;description:string|null;registration_number:string|null;
 business_type:string;address:string;phone:string;website:string;year_established:number|null;employee_range:string;annual_revenue_range:string;categories:string;logo_path:string|null;cover_path:string|null;
 verification_status:"unverified"|"pending"|"verified"|"rejected";
};
type Form={name:string;country:string;business_type:string;description:string;registration_number:string;address:string;phone:string;website:string;year_established:string;employee_range:string;annual_revenue_range:string;categories:string};
const empty:Form={name:"",country:"",business_type:"",description:"",registration_number:"",address:"",phone:"",website:"",year_established:"",employee_range:"",annual_revenue_range:"",categories:""};
const mediaBucket="sybano-company-media";
export function SybanoBusinessProfile({email,defaultCountry,accountType,onCompanySaved}:{email:string;defaultCountry:string;accountType:"buyer"|"supplier";onCompanySaved?:(companyName:string)=>void}){
 const [userId,setUserId]=useState("");
 const [company,setCompany]=useState<Company|null>(null);
 const [form,setForm]=useState<Form>({...empty,country:defaultCountry});
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [editing,setEditing]=useState(false);
 const [photoEditing,setPhotoEditing]=useState(false);
 const [showVerification,setShowVerification]=useState(false);
 const [uploading,setUploading]=useState<"logo"|"cover"|null>(null);
 const [verifying,setVerifying]=useState(false);
 const [verificationStatus,setVerificationStatus]=useState<string>("");
 const [verificationSubmittedAt,setVerificationSubmittedAt]=useState("");
 const [verificationFile,setVerificationFile]=useState<File|null>(null);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 const logoRef=useRef<HTMLInputElement>(null),coverRef=useRef<HTMLInputElement>(null);
 const client=()=>getSupabaseBrowserClient();
 const publicUrl=(path:string|null)=>path?client().storage.from(mediaBucket).getPublicUrl(path).data.publicUrl:"";
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const supabase=client();
    const {data:{user},error:authError}=await supabase.auth.getUser();
    if(authError||!user)throw new Error("Sign in to manage your business profile.");
    if(!active)return;
    setUserId(user.id);
    const {data:companies,error:loadError}=await supabase.from("sybano_companies").select("id,name,country,description,registration_number,business_type,address,phone,website,year_established,employee_range,annual_revenue_range,categories,logo_path,cover_path,verification_status").eq("owner_id",user.id).order("created_at",{ascending:true}).limit(1);
    if(loadError)throw loadError;
    if(!active)return;
    const item=companies?.[0] as Company|undefined;
    if(item){
     setCompany(item);
     setEditing(false);
     setForm({name:item.name,country:item.country,business_type:item.business_type||"",description:item.description||"",registration_number:item.registration_number||"",address:item.address||"",phone:item.phone||"",website:item.website||"",year_established:item.year_established?String(item.year_established):"",employee_range:item.employee_range||"",annual_revenue_range:item.annual_revenue_range||"",categories:item.categories||""});
     const {data:requests,error:requestsError}=await supabase.from("sybano_business_verification_requests").select("status,created_at").eq("company_id",item.id).eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1);
     if(requestsError)throw requestsError;
     if(active){setVerificationStatus(requests?.[0]?.status||"");setVerificationSubmittedAt(requests?.[0]?.created_at||"")}
    }else {setForm({...empty,country:defaultCountry});setEditing(true)}
   }catch(e){if(active)setError(e instanceof Error?e.message:"Could not load business details.");}
   finally{if(active)setLoading(false)}
  }
  void load();return()=>{active=false};
 },[email]);
 const save=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();if(saving)return;
  const name=form.name.trim(),country=form.country;
  if(name.length<2||name.length>160){setError("Company name must be 2–160 characters.");return}
  if(!getCountry(country)){setError("Select a valid country from the country list.");return}
  if(form.phone.length>35||form.address.length>400||form.business_type.length>100||form.registration_number.length>100||form.website.length>220||form.description.length>2500){setError("Some business details exceed the allowed length.");return}
  if(form.website.trim()&&!/^https?:\/\//i.test(form.website.trim())){setError("Company website must start with https:// or http://.");return}
  if(form.year_established&&(Number(form.year_established)<1800||Number(form.year_established)>new Date().getFullYear())){setError("Enter a valid year established.");return}
  if(form.categories.length>500){setError("Business categories are too long.");return}
  setSaving(true);setMessage("");setError("");
  try{
   const supabase=client();
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||!user||user.id!==userId)throw new Error("Sign in again to save.");
   const fields={name,country,description:form.description.trim()||null,registration_number:form.registration_number.trim()||null,business_type:form.business_type.trim(),address:form.address.trim(),phone:form.phone.trim(),website:form.website.trim(),year_established:form.year_established?Number(form.year_established):null,employee_range:form.employee_range,annual_revenue_range:form.annual_revenue_range,categories:form.categories.trim(),updated_at:new Date().toISOString()};
   if(company){
    if(company.verification_status!=="unverified")throw new Error("Company information is locked during or after verification. Contact support for changes.");
    const {data,error:dbError}=await supabase.from("sybano_companies").update(fields).eq("id",company.id).eq("owner_id",user.id).select("id,name,country,description,registration_number,business_type,address,phone,website,year_established,employee_range,annual_revenue_range,categories,logo_path,cover_path,verification_status").single();
    if(dbError)throw dbError;setCompany(data as Company);
   }else{
    const {data,error:dbError}=await supabase.from("sybano_companies").insert({...fields,owner_id:user.id,verification_status:"unverified"}).select("id,name,country,description,registration_number,business_type,address,phone,website,year_established,employee_range,annual_revenue_range,categories,logo_path,cover_path,verification_status").single();
    if(dbError)throw dbError;setCompany(data as Company);
   }
   setForm(v=>({...v,name}));setEditing(false);onCompanySaved?.(name);
   setMessage("Business details saved securely to SYBANO.");
  }catch(e){setError(e instanceof Error?e.message:"Could not save company.");}
  finally{setSaving(false)}
 };
 async function uploadMedia(kind:"logo"|"cover",event:ChangeEvent<HTMLInputElement>){
  const file=event.target.files?.[0];event.target.value="";if(!file||!company||uploading)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024||file.size===0){setError("Choose JPG, PNG or WebP up to 5 MB.");return}
  if(company.verification_status!=="unverified"){setError("Images are locked while company verification is pending or approved.");return}
  let qualityTip="";
  // Inspect the actual original rather than pretending a small image is 4K.
  // Accept global business logos of different dimensions, but guide the user
  // toward sources that will remain sharp on retina/4K displays.
  try{
   const url=URL.createObjectURL(file);
   try{
    const image=await new Promise<HTMLImageElement>((resolve,reject)=>{
     const img=new Image();
     img.onload=()=>resolve(img);
     img.onerror=()=>reject(new Error("The image could not be read."));
     img.src=url;
    });
    const width=image.naturalWidth,height=image.naturalHeight;
    if(!width||!height)throw new Error("The selected image has invalid dimensions.");
    if(width>8192||height>8192){setError("Maximum supported dimension is 8192 pixels per side. Please resize the image.");return}
    // Extra-wide or tall assets can be logos; never crop or stretch them.
    if(kind==="logo"&&Math.max(width,height)<1024){
     qualityTip="Quality tip: original logo is "+width+" × "+height+" px. Upload a 2048 px or larger source for extra-sharp results.";
    }else if(kind==="cover"&&(width<1920||height<600)){
     qualityTip="Quality tip: this cover is "+width+" × "+height+" px. A 3840 × 1200 px source is recommended for large screens.";
    }
   }finally{URL.revokeObjectURL(url)}
  }catch(e){setError(e instanceof Error?e.message:"The image file could not be read.");return}
  setUploading(kind);setError("");
  try{
   const supabase=client(),{data:{user}}=await supabase.auth.getUser();
   if(!user||user.id!==userId)throw new Error("Sign in again.");
   const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
   const path=user.id+"/"+company.id+"/"+kind+"-"+crypto.randomUUID()+"."+ext;
   const storage=supabase.storage.from(mediaBucket);
   const {error:uploadError}=await storage.upload(path,file,{contentType:file.type,upsert:false});
   if(uploadError)throw uploadError;
   const field=kind==="logo"?"logo_path":"cover_path",old=kind==="logo"?company.logo_path:company.cover_path;
   const {data,error:dbError}=await supabase.from("sybano_companies").update({[field]:path,updated_at:new Date().toISOString()}).eq("id",company.id).eq("owner_id",user.id).select("id,name,country,description,registration_number,business_type,address,phone,website,year_established,employee_range,annual_revenue_range,categories,logo_path,cover_path,verification_status").single();
   if(dbError){await storage.remove([path]);throw dbError}
   setCompany(data as Company);
   if(old?.startsWith(user.id+"/"))void storage.remove([old]);
   setMessage((kind==="logo"?"Company logo updated.":"Company cover photo updated.")+" Original resolution preserved."+(qualityTip?" "+qualityTip:""));
   setPhotoEditing(false);
   window.dispatchEvent(new Event("sybano-account-profile-updated"));
  }catch(e){setError(e instanceof Error?e.message:"Upload failed.")}
  finally{setUploading(null)}
 }
 async function submitVerification(){
  if(!company||!verificationFile||verifying)return;
  if(verificationStatus==="pending"||verificationStatus==="approved"||company.verification_status==="verified"){setError("Your business already has a pending or approved verification.");return}
  const file=verificationFile;
  if(!["application/pdf","image/jpeg","image/png"].includes(file.type)||!file.size||file.size>5*1024*1024){setError("Verification document must be PDF, JPG or PNG up to 5 MB.");return}
  if(!company.registration_number?.trim()){setError("Save your business registration number before submitting.");return}
  setVerifying(true);setError("");setMessage("");
  try{
   const supabase=client(),{data:{user}}=await supabase.auth.getUser();
   if(!user||user.id!==userId)throw new Error("Your session expired.");
   const ext=file.type==="application/pdf"?"pdf":file.type==="image/png"?"png":"jpg";
   const path=user.id+"/"+company.id+"/verification-"+crypto.randomUUID()+"."+ext;
   const bucket=supabase.storage.from("sybano-verification-docs");
   const {data:prior,error:priorError}=await supabase.from("sybano_business_verification_requests").select("status").eq("company_id",company.id).eq("owner_id",user.id).order("created_at",{ascending:false}).limit(1);
   if(priorError)throw priorError;
   if(prior?.[0]?.status==="pending"||prior?.[0]?.status==="approved")throw new Error("This company already has a pending or approved verification request.");
   const {error:uploadError}=await bucket.upload(path,file,{contentType:file.type,upsert:false});
   if(uploadError)throw uploadError;
   const {error:requestError}=await supabase.from("sybano_business_verification_requests").insert({owner_id:user.id,company_id:company.id,document_path:path,status:"pending"});
   if(requestError){await bucket.remove([path]);throw requestError}
   setVerificationStatus("pending");setVerificationSubmittedAt(new Date().toISOString());setVerificationFile(null);
   window.dispatchEvent(new Event("sybano-account-profile-updated"));
   setMessage("Verification request received. Your business is not verified until reviewed and approved.");
  }catch(e){
   const msg=e instanceof Error?e.message:"Could not submit verification request.";
   setError(msg.includes("duplicate key")?"A verification request is already pending. Open Verification Center for status.":msg);
  }
  finally{setVerifying(false)}
 }
 if(loading)return <div className="syb-biz-empty">Loading your SYBANO business profile…</div>;
 const locked=Boolean(company&&(company.verification_status!=="unverified"||verificationStatus==="pending"||verificationStatus==="approved"));
 const approved=company?.verification_status==="verified";
 const companyDetails=[
  {label:"Company name",value:company?.name||""},
  {label:"Business type",value:company?.business_type||""},
  {label:"Country / region",value:company?.country||"",country:true},
  {label:"Registration ID",value:company?.registration_number||""},
  {label:"Business phone",value:company?.phone||""},
  {label:"Company website",value:company?.website||""},
  {label:"Year established",value:company?.year_established?String(company.year_established):""},
  {label:"Employees",value:company?.employee_range||""},
  {label:"Annual revenue",value:company?.annual_revenue_range||""},
  {label:"Business categories",value:company?.categories||""},
  {label:"Business address",value:company?.address||""},
  {label:"About company",value:company?.description||""}
 ];
 const completedFields=companyDetails.filter(f=>Boolean(f.value.trim())).length;
 return <section className="syb-business">
  <div className="syb-business-header"><div><span className="syb-profile-overline">COMPANY INFORMATION</span><h3>Company information</h3><p>Build a credible business presence and manage your company information.</p></div><span className={"syb-business-status "+(approved?"is-verified":"")}>{approved?<ShieldCheck size={16}/>:<ShieldAlert size={16}/>} {approved?"Verified business":verificationStatus==="pending"?"Verification pending":"Not verified"}</span></div>
  <div className="syb-business-compact-head">
   <div><span className="syb-profile-section-kicker"><Building2 size={14}/> COMPANY DETAILS</span><h4>Business information</h4><p>{company?`${completedFields} of ${companyDetails.length} details provided`:"Enter the required information to create your business profile."}</p></div>
   {company&&!locked&&<button type="button" className="syb-profile-edit syb-profile-edit-blue" aria-expanded={editing} onClick={()=>{setEditing(v=>!v);setError("");setMessage("")}}><Pencil size={15}/>{editing?"Close editor":"Edit information"}</button>}
  </div>
  {company&&!editing&&<div className="syb-profile-readonly-grid">
   {companyDetails.map(d=><div key={d.label} className={"syb-profile-readonly-item "+(!d.value?"is-empty":"")}>
    <span>{d.label}</span>
    <strong>{d.country&&d.value?<><CountryFlag country={d.value} compact/> {d.value}</>:d.value||"Not added"}</strong>
   </div>)}
  </div>}
  {(!company||editing)&&  <form onSubmit={save} className="syb-business-form">
   <div className="syb-business-form-title"><div><h4>Business information</h4><p>Use your real registered business details. Required fields are marked *.</p></div><UsersRound size={22}/></div>
   <div className="syb-business-form-fields">
    <label>Company name *<input id="syb-business-name" required disabled={locked||saving} maxLength={160} minLength={2} value={form.name} onChange={e=>setForm(v=>({...v,name:e.target.value}))} placeholder="Registered business name"/></label>
    <label>Country / region *<CountryField value={form.country} disabled={locked||saving} required onChange={country=>setForm(v=>({...v,country}))} label="Company country"/></label>
    <label>Business type<select disabled={locked||saving} value={form.business_type} onChange={e=>setForm(v=>({...v,business_type:e.target.value}))}><option value="">Select business type</option>{["Manufacturer","Exporter","Importer","Wholesaler","Distributor","Retailer","Trading company","Service provider","Other"].map(t=><option value={t} key={t}>{t}</option>)}</select></label>
    <label>Business registration number<input disabled={locked||saving} maxLength={100} value={form.registration_number} onChange={e=>setForm(v=>({...v,registration_number:e.target.value}))} placeholder="Official registration number"/></label>
    <label>Business phone<input disabled={locked||saving} type="tel" maxLength={35} value={form.phone} onChange={e=>setForm(v=>({...v,phone:e.target.value}))} placeholder="International format, e.g. + country code"/></label>
    <label>Company website<input disabled={locked||saving} maxLength={220} type="url" value={form.website} onChange={e=>setForm(v=>({...v,website:e.target.value}))} placeholder="https://example.com"/></label>
    <label>Year established<input type="number" min="1800" max={new Date().getFullYear()} disabled={locked||saving} value={form.year_established} onChange={e=>setForm(v=>({...v,year_established:e.target.value}))} placeholder="e.g. 2020"/></label>
    <label>Number of employees<select disabled={locked||saving} value={form.employee_range} onChange={e=>setForm(v=>({...v,employee_range:e.target.value}))}><option value="">Not specified</option>{["1–10","11–50","51–200","201–500","501–1,000","1,001+"].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
    <label>Annual sales revenue (optional)<select disabled={locked||saving} value={form.annual_revenue_range} onChange={e=>setForm(v=>({...v,annual_revenue_range:e.target.value}))}><option value="">Prefer not to say</option>{["Under USD 100K","USD 100K–1M","USD 1M–10M","Over USD 10M"].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
    <label>Business categories<input disabled={locked||saving} maxLength={500} value={form.categories} onChange={e=>setForm(v=>({...v,categories:e.target.value}))} placeholder="Electronics, robotics, machinery…"/></label>
    <label className="syb-business-full">Business address<input disabled={locked||saving} maxLength={400} value={form.address} onChange={e=>setForm(v=>({...v,address:e.target.value}))} placeholder="Street, city, region and country"/></label>
    <label className="syb-business-full">About your company<textarea disabled={locked||saving} rows={5} maxLength={2500} value={form.description} onChange={e=>setForm(v=>({...v,description:e.target.value}))} placeholder="Tell buyers what you manufacture, supply or source…"/></label>
   </div>
   <div className="syb-profile-edit-actions">{company&&<button type="button" className="syb-profile-cancel" onClick={()=>{setEditing(false);setError("");setForm({name:company.name,country:company.country,business_type:company.business_type||"",description:company.description||"",registration_number:company.registration_number||"",address:company.address||"",phone:company.phone||"",website:company.website||"",year_established:company.year_established?String(company.year_established):"",employee_range:company.employee_range||"",annual_revenue_range:company.annual_revenue_range||"",categories:company.categories||""})}}>Cancel</button>}{!locked&&<button className="syb-business-primary" disabled={saving} type="submit"><Save size={16}/>{saving?"Saving…":company?"Save changes":"Create company"}</button>}</div>

  </form>
   
  
  }
 
  <div className="syb-business-brand syb-business-photo-editor" id="syb-company-images">
   <div className="syb-business-photo-heading">
    <div><span className="syb-profile-overline">BUSINESS PHOTOS</span><h4>Company Logo & Cover Photo</h4><p>Add your official business branding. Personal profile photos are not required.</p></div>
    <div className="syb-profile-section-tools"><span className="syb-business-photo-count">{Number(Boolean(company?.logo_path))+Number(Boolean(company?.cover_path))}/2 photos</span>{company&&!locked&&<button type="button" className="syb-profile-edit syb-profile-edit-blue" onClick={()=>setPhotoEditing(v=>!v)} aria-expanded={photoEditing}><Pencil size={15}/>{photoEditing?"Close":"Edit photos"}</button>}</div>
   </div>
   {(!company||photoEditing||!company.logo_path||!company.cover_path)&&<div className="syb-business-photo-grid">
    {(photoEditing||!company?.logo_path)&&<div className="syb-business-photo-tile">
     <div className="syb-business-photo-preview syb-business-photo-preview-logo">{company?.logo_path?<img src={publicUrl(company.logo_path)} alt="Current company logo"/>:<Building2 size={38}/>}</div>
     <div className="syb-business-photo-tile-footer">
      <strong><ImagePlus size={16}/> Company Logo</strong>
      <p>Sharp logo · 2048 × 2048 px recommended</p>
      <button type="button" className="syb-business-photo-upload-button" disabled={Boolean(uploading)||locked} onClick={()=>company?logoRef.current?.click():document.getElementById("syb-business-name")?.focus()}>
       <Upload size={15}/>{uploading==="logo"?"Uploading…":company?.logo_path?"Change Logo":"Upload Company Logo"}
      </button>
     </div>
    </div>}
    {(photoEditing||!company?.cover_path)&&<div className="syb-business-photo-tile">
     <div className="syb-business-photo-preview syb-business-photo-preview-cover">{company?.cover_path?<img src={publicUrl(company.cover_path)} alt="Current company cover photo"/>:<span><ImagePlus size={33}/> Business cover banner</span>}</div>
     <div className="syb-business-photo-tile-footer">
      <strong><ImagePlus size={16}/> Cover Photo</strong>
      <p>Wide banner · 3840 × 1200 px recommended</p>
      <button type="button" className="syb-business-photo-upload-button" disabled={Boolean(uploading)||locked} onClick={()=>company?coverRef.current?.click():document.getElementById("syb-business-name")?.focus()}>
       <Upload size={15}/>{uploading==="cover"?"Uploading…":company?.cover_path?"Change Cover":"Upload Cover Photo"}
      </button>
     </div>
    </div>}
   </div>}
   {company&&!photoEditing&&<div className="syb-profile-media-saved-summary" aria-live="polite">
    {company.logo_path&&<span><CheckCircle2 size={16}/> Company Logo saved</span>}
    {company.cover_path&&<span><CheckCircle2 size={16}/> Cover Photo saved</span>}
    {!company.logo_path&&!company.cover_path&&<span><ImagePlus size={16}/> Add company branding</span>}
    {(company.logo_path||company.cover_path)&&<small>{locked?"Images are locked during business verification.":"Saved images stay hidden until you select Edit photos."}</small>}
   </div>}

   {!company&&<p className="syb-business-photo-help"><ShieldAlert size={16}/> First enter your company name and country below, then click <strong>Create business profile</strong>. The photo upload buttons will become available immediately.</p>}
   {company&&locked&&(!company.logo_path||!company.cover_path)&&<p className="syb-business-photo-help"><LockKeyhole size={16}/> Photo changes are unavailable during or after verification review.</p>}
   {(!company||photoEditing||!company?.logo_path||!company?.cover_path)&&<p className="syb-business-photo-hint">Use original high-resolution JPG, PNG or WebP (up to 5 MB). We preserve your original image without reducing its resolution.</p>}
   <input ref={logoRef} type="file" accept="image/png,image/jpeg,image/webp" hidden aria-label="Choose company logo" onChange={e=>void uploadMedia("logo",e)}/>
   <input ref={coverRef} type="file" accept="image/png,image/jpeg,image/webp" hidden aria-label="Choose company cover photo" onChange={e=>void uploadMedia("cover",e)}/>
  </div>
 <div className="syb-business-verification syb-profile-disclosure">
   <button type="button" className="syb-profile-disclosure-trigger" aria-expanded={showVerification} onClick={()=>setShowVerification(v=>!v)}><span><FileCheck2 size={19}/><strong>Business verification</strong><small>{approved?"Verified":verificationStatus==="pending"||verificationStatus==="approved"?"Pending review":verificationStatus==="rejected"?"Rejected · Resubmission available":"Not verified · Documents required for review"}</small></span><ChevronDown size={18} className={showVerification?"rotated":""}/></button>
   {showVerification&&<div className="syb-profile-disclosure-content">
   {!company?<p>Create your business profile before applying for verification.</p>:approved?<p>Your company has been marked verified.</p>:verificationStatus==="pending"?<p className="syb-business-info"><ShieldAlert size={17}/> Your verification application is pending manual review.{verificationSubmittedAt&&<> Submitted on {new Date(verificationSubmittedAt).toLocaleDateString(undefined,{dateStyle:"medium"})}.</>}</p>:<><p>{verificationStatus==="rejected"?"Your previous document was rejected. You may submit a corrected registration document.":"Submit a registration certificate or official business document (PDF/JPG/PNG, maximum 5 MB)."}</p><label className="syb-business-document">Verification document<input type="file" accept="application/pdf,image/jpeg,image/png" onChange={e=>{setVerificationFile(e.target.files?.[0]||null);setError("")}}/></label><button type="button" disabled={verifying||!verificationFile||!company.registration_number} onClick={()=>void submitVerification()} className="syb-business-secondary"><FileCheck2 size={16}/>{verifying?"Submitting…":"Submit for review"}</button></>}
  </div>}
  </div>
  {company&&<div className="syb-business-public"><ExternalLink size={17}/><div><strong>Public seller store</strong><p>{approved?"Your approved business can appear publicly.":"Your store is private until business verification is approved."}</p></div>{approved&&<Link href={"/business/"+company.id}>View store <ExternalLink size={14}/></Link>}</div>}
  {message&&<p className="syb-profile-feedback success" role="status"><Check size={16}/>{message}</p>}
  {error&&<p className="syb-profile-feedback error" role="alert">{error}</p>}
 </section>;
}
