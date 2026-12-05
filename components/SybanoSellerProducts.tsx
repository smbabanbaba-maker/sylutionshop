"use client";
import {ChangeEvent,FormEvent,useEffect,useState} from "react";
import Link from "next/link";
import {ArrowRight,Box,Check,Eye,ImagePlus,Package,Save,Send,Trash2,X} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
import {CountryFlag} from "@/components/CountryFlag";
import {ALL_CURRENCIES,POPULAR_CURRENCIES,getCountryCurrencies,getCurrencyLabel} from "@/lib/countryCurrencies";
type Company={id:string;name:string;verification_status:string};
type Product={
 id:string;company_id:string;title:string;description:string;category:string;currency:string;unit:string;
 min_order_quantity:number;unit_price:number|null;image_paths:string[];status:string;created_at:string
};
type Editor={title:string;description:string;category:string;currency:string;unit:string;min_order_quantity:string;unit_price:string};
const initial:Editor={title:"",description:"",category:"",currency:"USD",unit:"piece",min_order_quantity:"1",unit_price:""};

type TestPhoto={src:string;page:string;credit:string;description:string};
function previewReference(item:Product):TestPhoto|null{
 if(!item.title.startsWith("[TEST / NOT FOR SALE]"))return null;
 if(item.title.includes("ESP32-C3"))return {
   src:"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/ESP32-C3_RISC-V_NodeMCU_board.jpg/330px-ESP32-C3_RISC-V_NodeMCU_board.jpg",
   page:"https://commons.wikimedia.org/wiki/File:ESP32-C3_RISC-V_NodeMCU_board.jpg",
   credit:"Popolon · CC BY-SA 4.0",description:"Illustration of a related ESP32-C3 board; not the DevKitM-1 item or a SYLUTION seller photo"
 };
 if(item.title.includes("HC-SR04"))return {
   src:"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/HC-SR04_ultrasonic_distance_sensor_module_pcb.jpg/960px-HC-SR04_ultrasonic_distance_sensor_module_pcb.jpg",
   page:"https://commons.wikimedia.org/wiki/File:HC-SR04_ultrasonic_distance_sensor_module_pcb.jpg",
   credit:"Suyash Dwivedi · CC BY-SA 4.0",description:"Reference photo of an HC-SR04 type sensor, not SYLUTION inventory"
 };
 if(item.title.includes("NEMA17"))return {
   src:"https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Nema_17_Stepper_Motor.jpg/960px-Nema_17_Stepper_Motor.jpg",
   page:"https://commons.wikimedia.org/wiki/File:Nema_17_Stepper_Motor.jpg",
   credit:"oomlout · CC BY-SA 2.0",description:"Reference photo of a NEMA 17 motor family, not proof of the exact vendor's motor"
 };
 return null;
}

export function SybanoSellerProducts({mode}:{mode:"add"|"list"}){
 const [userId,setUserId]=useState("");
 const [company,setCompany]=useState<Company|null>(null);
 const [items,setItems]=useState<Product[]>([]);
 const [profileCountry,setProfileCountry]=useState("");
 const [preferredCurrencies,setPreferredCurrencies]=useState<string[]>([]);
 const [form,setForm]=useState<Editor>(initial);
 const [editingId,setEditingId]=useState<string|null>(null);
 const [previewId,setPreviewId]=useState<string|null>(null);
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[uploading,setUploading]=useState(false);
 const [notice,setNotice]=useState(""),[error,setError]=useState("");
 const [showEditor,setShowEditor]=useState(mode==="add");
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const supabase=getSupabaseBrowserClient();
    const {data:{user},error:authError}=await supabase.auth.getUser();
    if(authError||!user)throw new Error("Sign in to manage product listings.");
    if(!active)return;
    setUserId(user.id);
    const {data:ownerProfile}=await supabase.from("sybano_profiles").select("country").eq("id",user.id).maybeSingle();
    if(!active)return;
    const homeCountry=String(ownerProfile?.country||"");
    const localCurrencies=getCountryCurrencies(homeCountry).map(c=>c.code);
    setProfileCountry(homeCountry);
    setPreferredCurrencies(localCurrencies);
    setForm(v=>({...v,currency:localCurrencies[0]||"USD"}));
    const {data:companies,error:companyError}=await supabase.from("sybano_companies").select("id,name,verification_status").eq("owner_id",user.id).order("created_at",{ascending:true}).limit(1);
    if(companyError)throw companyError;
    const current=(companies?.[0] as Company|undefined)||null;
    if(!active)return;setCompany(current);
    if(current){
     const {data,error:productsError}=await supabase.from("sybano_products").select("id,company_id,title,description,category,currency,unit,min_order_quantity,unit_price,image_paths,status,created_at").eq("company_id",current.id).eq("owner_id",user.id).order("created_at",{ascending:false});
     if(productsError)throw productsError;
     if(active)setItems((data||[]) as Product[]);
    }
   }catch(e){if(active)setError(e instanceof Error?e.message:"Could not load your listings.");}
   finally{if(active)setLoading(false)}
  }
  void load();return()=>{active=false};
 },[]);
 function edit(item:Product){setEditingId(item.id);setForm({title:item.title,description:item.description,category:item.category,currency:item.currency,unit:item.unit,min_order_quantity:String(item.min_order_quantity),unit_price:item.unit_price===null?"":String(item.unit_price)});setShowEditor(true);setError("");setNotice("");}
 function fresh(){setEditingId(null);setForm({...initial,currency:preferredCurrencies[0]||"USD"});setShowEditor(true);setError("");setNotice("");}
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(saving||!company)return;
  if(form.title.trim().length<3||form.title.trim().length>200||!form.category.trim()){setError("Add a product title and category.");return}
  if(!Number.isFinite(Number(form.min_order_quantity))||Number(form.min_order_quantity)<=0){setError("Enter a valid minimum order quantity.");return}
  if(form.unit_price.trim()!==""&&(!Number.isFinite(Number(form.unit_price))||Number(form.unit_price)<0)){setError("Enter a valid unit price.");return}
  if(!/^[A-Z]{3}$/.test(form.currency)){setError("Use a 3-letter currency code.");return}
  setSaving(true);setError("");setNotice("");
  try{
   const supabase=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||!user||user.id!==userId)throw new Error("Your session expired.");
   const payload={company_id:company.id,owner_id:user.id,title:form.title.trim(),description:form.description.trim(),category:form.category.trim(),currency:form.currency,unit:form.unit.trim()||"piece",min_order_quantity:Number(form.min_order_quantity),unit_price:form.unit_price.trim()?Number(form.unit_price):null,updated_at:new Date().toISOString()};
   let record:Product;
   if(editingId){
    const old=items.find(i=>i.id===editingId);
    if(!old||!["draft","submitted","rejected"].includes(old.status))throw new Error("This listing is not editable.");
    const {data,error:dbError}=await supabase.from("sybano_products").update({...payload,status:"draft"}).eq("id",editingId).eq("owner_id",user.id).select("id,company_id,title,description,category,currency,unit,min_order_quantity,unit_price,image_paths,status,created_at").single();
    if(dbError)throw dbError;record=data as Product;
    setItems(list=>list.map(p=>p.id===editingId?record:p));
   }else{
    const {data,error:dbError}=await supabase.from("sybano_products").insert({...payload,status:"draft"}).select("id,company_id,title,description,category,currency,unit,min_order_quantity,unit_price,image_paths,status,created_at").single();
    if(dbError)throw dbError;record=data as Product;
    setItems(list=>[record,...list]);
   }
   setEditingId(record.id);setNotice("Product draft saved to SYBANO database. It is not published.");
  }catch(e){setError(e instanceof Error?e.message:"Could not save product.");}
  finally{setSaving(false)}
 }
 async function imageUpload(e:ChangeEvent<HTMLInputElement>){
  const file=e.target.files?.[0];e.target.value="";
  if(!file||!editingId||uploading)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024||file.size===0){setError("Select a JPG, PNG or WebP image up to 5 MB.");return}
  const item=items.find(i=>i.id===editingId);
  if(!item||item.image_paths.length>=8){setError("Each product supports up to 8 images.");return}
  setUploading(true);setError("");setNotice("");
  try{
   const supabase=getSupabaseBrowserClient();
   const {data:{user}}=await supabase.auth.getUser();
   if(!user||user.id!==userId)throw new Error("Sign in again.");
   const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
   const path=user.id+"/"+item.id+"/"+crypto.randomUUID()+"."+ext;
   const bucket=supabase.storage.from("sybano-product-media");
   const {error:uploadError}=await bucket.upload(path,file,{contentType:file.type,upsert:false});
   if(uploadError)throw uploadError;
   const {data,error:dbError}=await supabase.from("sybano_products").update({image_paths:[...item.image_paths,path],updated_at:new Date().toISOString()}).eq("id",item.id).eq("owner_id",user.id).select("id,company_id,title,description,category,currency,unit,min_order_quantity,unit_price,image_paths,status,created_at").single();
   if(dbError){await bucket.remove([path]);throw dbError}
   setItems(list=>list.map(p=>p.id===item.id?data as Product:p));setNotice("Product image saved.");
  }catch(e){setError(e instanceof Error?e.message:"Could not upload image.");}
  finally{setUploading(false)}
 }
 async function submit(item:Product){
  if(item.status!=="draft"||saving)return;
  if(item.title.startsWith("[TEST / NOT FOR SALE]")){setError("TEST products are private previews and cannot be submitted.");return;}
  if(!item.image_paths?.length){setError("Upload at least one genuine product photo before submission.");return;}
  if(!item.description.trim()||item.description.trim().length<30){setError("Write a complete product description before submission.");return;}
  setSaving(true);setError("");setNotice("");
  try{
   const supabase=getSupabaseBrowserClient();
   const {data:{user}}=await supabase.auth.getUser();
   if(!user||user.id!==userId)throw new Error("Sign in again.");
   const {data,error:dbError}=await supabase.from("sybano_products").update({status:"submitted",updated_at:new Date().toISOString()}).eq("id",item.id).eq("owner_id",user.id).select("id,company_id,title,description,category,currency,unit,min_order_quantity,unit_price,image_paths,status,created_at").single();
   if(dbError)throw dbError;
   setItems(list=>list.map(p=>p.id===item.id?data as Product:p));setNotice("Product submitted for review. It is not publicly available until approved.");
  }catch(e){setError(e instanceof Error?e.message:"Could not submit listing.");}
  finally{setSaving(false)}
 }
 async function remove(item:Product){
  if(item.status!=="draft"||saving)return;
  if(!window.confirm("Delete this draft product?"))return;
  setSaving(true);setError("");setNotice("");
  try{
   const supabase=getSupabaseBrowserClient();
   const {data:{user}}=await supabase.auth.getUser();
   if(!user||user.id!==userId)throw new Error("Sign in again.");
   const {error:dbError}=await supabase.from("sybano_products").delete().eq("id",item.id).eq("owner_id",user.id);
   if(dbError)throw dbError;
   setItems(list=>list.filter(p=>p.id!==item.id));
   if(editingId===item.id){setEditingId(null);setForm(initial)}
   setNotice("Draft product deleted.");
   if(item.image_paths.length)void supabase.storage.from("sybano-product-media").remove(item.image_paths.filter(x=>x.startsWith(user.id+"/")));
  }catch(e){setError(e instanceof Error?e.message:"Could not delete draft.");}
  finally{setSaving(false)}
 }
 const image=(path:string)=>getSupabaseBrowserClient().storage.from("sybano-product-media").getPublicUrl(path).data.publicUrl;
 const previewItem=items.find(p=>p.id===previewId);
 const testPhoto=previewItem?previewReference(previewItem):null;
 if(loading)return <div className="syb-biz-empty">Loading product management…</div>;
 if(!company&&error)return <div className="syb-business-verification" role="alert"><h3>Could not load your products</h3><p>{error}</p><Link className="syb-business-primary" href="/account?tab=overview">Return to dashboard <ArrowRight size={16}/></Link></div>;
 if(!company)return <div className="syb-business-verification"><h3>Create your business profile first</h3><p>Go to Profile → Business profile to register your company before adding products.</p><Link className="syb-business-primary" href="/account?tab=profile">Open Business Profile <ArrowRight size={16}/></Link></div>;
 return <section className="syb-seller-products">
  <header className="syb-business-header"><div><span className="syb-profile-overline">SYBANO / SELLER CENTER</span><h3>{mode==="add"?"Add product":"My products"}</h3><p>Manage product drafts for {company.name}. Only approved listings can become public.</p></div><button type="button" className="syb-business-primary" onClick={fresh}><Package size={16}/> Add product</button></header>
  {showEditor&&<form className="syb-business-form" onSubmit={save}><div className="syb-business-form-title"><div><h4>{editingId?"Edit product draft":"New product draft"}</h4><p>Save details before uploading product photos.</p></div><Box size={22}/></div>
   <div className="syb-business-form-fields">
    <label className="syb-business-full">Product title *<input required minLength={3} maxLength={200} value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))} placeholder="e.g. 100W monocrystalline solar panel"/></label>
    <label>Category *<input required maxLength={100} value={form.category} onChange={e=>setForm(v=>({...v,category:e.target.value}))} placeholder="Electronics, machinery, etc."/></label>
    <label>Unit<select value={form.unit} onChange={e=>setForm(v=>({...v,unit:e.target.value}))}><option value="piece">Piece</option><option value="set">Set</option><option value="box">Box</option><option value="carton">Carton</option><option value="kilogram">Kilogram</option></select></label>
    <label>Currency
      <select value={form.currency} onChange={e=>setForm(v=>({...v,currency:e.target.value}))}>
       {preferredCurrencies.length>0&&<optgroup label={"Your country: "+profileCountry}>
        {preferredCurrencies.map(code=><option key={"home-"+code} value={code}>{getCurrencyLabel(code)} — Local</option>)}
       </optgroup>}
       <optgroup label="Common international currencies">
        {POPULAR_CURRENCIES.filter(code=>!preferredCurrencies.includes(code)).map(code=><option key={"popular-"+code} value={code}>{getCurrencyLabel(code)}</option>)}
       </optgroup>
       <optgroup label="All other currencies">
        {ALL_CURRENCIES.filter(c=>!preferredCurrencies.includes(c.code)&&!POPULAR_CURRENCIES.includes(c.code)).map(c=><option key={c.code} value={c.code}>{getCurrencyLabel(c.code)}</option>)}
       </optgroup>
      </select>
      {profileCountry&&<small className="syb-currency-country-note"><CountryFlag country={profileCountry} compact/> {preferredCurrencies.length?"Recommended from your saved profile country: "+profileCountry:"Your profile country has no listed currency; select any supported currency."}</small>}
     </label>
    <label>Unit price (optional)<input type="number" min="0" step="0.01" value={form.unit_price} onChange={e=>setForm(v=>({...v,unit_price:e.target.value}))} placeholder="Request quotation"/></label>
    <label>Minimum order quantity<input type="number" min="0.01" step="any" value={form.min_order_quantity} onChange={e=>setForm(v=>({...v,min_order_quantity:e.target.value}))}/></label>
    <label className="syb-business-full">Product description<textarea rows={5} maxLength={4500} value={form.description} onChange={e=>setForm(v=>({...v,description:e.target.value}))} placeholder="Technical specifications, manufacturing details, packaging…"/></label>
   </div><button className="syb-business-primary" type="submit" disabled={saving}><Save size={16}/>{saving?"Saving…":"Save draft"}</button>
   {editingId&&<div className="syb-seller-photo"><label><ImagePlus size={18}/> Add product photos (up to 8)<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={imageUpload}/></label><div>{items.find(p=>p.id===editingId)?.image_paths.map(p=><img key={p} src={image(p)} alt="Product photo" loading="lazy"/>)}</div></div>}
  </form>}
  {notice&&<p className="syb-profile-feedback success" role="status"><Check size={16}/>{notice}</p>}
  {error&&<p className="syb-profile-feedback error" role="alert">{error}</p>}
  <div className="syb-business-form"><div className="syb-business-form-title"><div><h4>Saved product listings ({items.length})</h4><p>Drafts and review submissions are stored in Supabase, not browser storage. Use Preview to check each card before submitting.</p></div></div>
   {!items.length?<p>No products have been added yet.</p>:<div className="syb-seller-list">{items.map(item=><article key={item.id}><div className="syb-seller-thumbnail">{item.image_paths?.[0]?<img src={image(item.image_paths[0])} alt=""/>:<Box size={24}/>}</div><div><strong>{item.title}</strong><p>{item.category} · {item.currency} {item.unit_price??"Quote on request"}</p><small>{item.status==="published"?"Published":item.status==="submitted"?"Under review":item.status==="draft"?"Draft":"Status: "+item.status}</small></div><div className="syb-seller-actions"><button type="button" onClick={()=>setPreviewId(item.id)} aria-label={"Preview "+item.title}><Eye size={13}/> Preview</button>{["draft","submitted","rejected"].includes(item.status)&&<button onClick={()=>edit(item)}>Edit</button>}{item.status==="draft"&&<button onClick={()=>void submit(item)}><Send size={13}/> Submit</button>}{item.status==="draft"&&<button aria-label="Delete product" onClick={()=>void remove(item)}><Trash2 size={15}/></button>}</div></article>)}</div>}
  </div>
  {previewItem&&<div className="syb-product-preview-scrim" role="presentation">
   <section className="syb-product-preview-panel" role="dialog" aria-modal="true" aria-labelledby="syb-preview-heading">
    <div className="syb-product-preview-header">
     <div><small>SELLER-ONLY PREVIEW</small><h4 id="syb-preview-heading">How this product will appear</h4></div>
     <button type="button" className="syb-product-preview-close" onClick={()=>setPreviewId(null)} aria-label="Close product preview"><X size={20}/></button>
    </div>
    <div className="syb-product-preview-body">
     <div className="syb-product-preview-photo">
      {previewItem.image_paths?.[0]?<img src={image(previewItem.image_paths[0])} alt={previewItem.title}/>:
       testPhoto?<div className="syb-test-reference-photo"><img src={testPhoto.src} alt={testPhoto.description}/><span>Example image only · Not the seller's stock photo</span><a href={testPhoto.page} target="_blank" rel="noopener noreferrer">{testPhoto.credit} · source & licence</a></div>:
       <div className="syb-product-preview-no-photo"><ImagePlus size={30}/><strong>No product photo uploaded</strong><span>Add a genuine product photo in Edit Product to replace this placeholder.</span></div>}
     </div>
     <div className="syb-product-preview-details">
      <span className="syb-product-preview-badge">{previewItem.status==="published"?"PUBLISHED":previewItem.status==="submitted"?"SUBMITTED · UNDER REVIEW":previewItem.status==="rejected"?"REJECTED · NEEDS EDITING":"DRAFT · NOT VISIBLE TO BUYERS"}</span>
      <h3>{previewItem.title}</h3>
      <p className="syb-product-preview-category">{previewItem.category}</p>
      <strong className="syb-product-preview-price">{previewItem.unit_price===null?"Request quotation":previewItem.currency+" "+Number(previewItem.unit_price).toLocaleString("en")}</strong>
      <p className="syb-product-preview-moq">MOQ: {previewItem.min_order_quantity} {previewItem.unit}{previewItem.min_order_quantity===1?"":"s"}</p>
      <h4>Product description</h4>
      <p className="syb-product-preview-description">{previewItem.description||"No description added yet."}</p>
      <p className="syb-product-preview-warning">This preview is private to your account. Only approved and published products can appear to marketplace buyers.</p>
     </div>
    </div>
    <div className="syb-product-preview-footer"><button type="button" className="syb-business-primary" onClick={()=>{edit(previewItem);setPreviewId(null)}}><Save size={15}/> Edit this draft</button><button type="button" onClick={()=>setPreviewId(null)}>Close</button></div>
   </section>
  </div>}
  <p className="syb-business-info">SYBANO does not collect purchase payments. Product publication requires platform review and an approved company.</p>
 </section>;
}
