"use client";
import {FormEvent,useEffect,useState} from "react";
import Link from "next/link";
import {useRouter,useSearchParams} from "next/navigation";
import {ArrowLeft,Building2,Check,FileText,Send,ShieldCheck} from "lucide-react";
import {CountryField,getCountry} from "@/components/CountryFlag";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
type Product={id:string;title:string;unit:string;min_order_quantity:number;company_id:string};
export function SybanoRFQForm(){
 const router=useRouter(),search=useSearchParams();
 const productId=search.get("product")||"";
 const [product,setProduct]=useState<Product|null>(null);
 const [seller,setSeller]=useState<{id:string;owner_id:string;name:string;logo:string}|null>(null);
 const [logoFailed,setLogoFailed]=useState(false);
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false);
 const [title,setTitle]=useState(""),[quantity,setQuantity]=useState("1"),[unit,setUnit]=useState("piece"),[country,setCountry]=useState(""),[message,setMessage]=useState("");
 const [error,setError]=useState(""),[done,setDone]=useState(false);
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    if(!/^[0-9a-f-]{36}$/i.test(productId))throw new Error("No valid product was selected.");
    const client=getSupabaseBrowserClient();
    const {data:{user}}=await client.auth.getUser();
    if(!active)return;
    if(!user){router.replace("/auth?next="+encodeURIComponent("/rfq?product="+productId));return}
    const {data,error:productError}=await client.from("sybano_products").select("id,title,unit,min_order_quantity,company_id").eq("id",productId).eq("status","published").maybeSingle();
    if(productError||!data)throw new Error("This product is not currently available for quotation.");
    if(!active)return;
    const item=data as Product;
    setProduct(item);setTitle("Quotation request: "+item.title);setQuantity(String(item.min_order_quantity));setUnit(item.unit||"piece");
    const {data:company}=await client.from("sybano_companies").select("id,owner_id,name,logo_path").eq("id",item.company_id).eq("verification_status","verified").maybeSingle();
    if(active&&company){setSeller({id:company.id,owner_id:company.owner_id,name:company.name,logo:company.logo_path?client.storage.from("sybano-company-media").getPublicUrl(company.logo_path).data.publicUrl:""});setLogoFailed(false);}

    const {data:profile}=await client.from("sybano_profiles").select("country").eq("id",user.id).maybeSingle();
    if(active)setCountry(profile?.country||"");
   }catch(e){if(active)setError(e instanceof Error?e.message:"Could not load the product.")}
   finally{if(active)setLoading(false)}
  }
  void load();return()=>{active=false};
 },[router,productId]);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(saving||!product)return;
  if(title.trim().length<3||title.length>200||Number(quantity)<=0||!Number.isFinite(Number(quantity))||!getCountry(country)){setError("Enter a title, valid quantity and destination country.");return}
  if(message.length>5000){setError("Message is too long.");return}
  setSaving(true);setError("");
  try{
   const client=getSupabaseBrowserClient(),{data:{user},error:authError}=await client.auth.getUser();
   if(authError||!user)throw new Error("Your session expired. Please sign in again.");
   const {error:dbError}=await client.from("sybano_rfqs").insert({buyer_id:user.id,product_id:product.id,title:title.trim(),quantity:Number(quantity),unit,destination_country:country,message:message.trim(),status:"open"});
   if(dbError)throw dbError;
   setDone(true);
  }catch(e){setError(e instanceof Error?e.message:"Could not send your request.");}
  finally{setSaving(false)}
 }
 return <main className="syb-rfq-page">
  <div className="syb-rfq-wrapper"><Link href="/" className="syb-rfq-back"><ArrowLeft size={17}/> Return to marketplace</Link>
  <div className="syb-rfq-card"><span className="syb-profile-overline">SYBANO · BUYER CENTER</span><h1>Request a quotation</h1><p>Send a real buying enquiry directly to the seller. SYBANO does not collect payment for this request.</p>
   {loading?<p>Loading product…</p>:done?<div className="syb-rfq-success"><Check size={30}/><h2>Request submitted</h2><p>Your buying request is saved and available to the product's seller in their SYBANO dashboard.</p><div className="syb-live-rfq-success-links"><Link href="/">Browse marketplace</Link>{seller&&<Link href={"/account?tab=messages&seller="+seller.owner_id}>Message this seller</Link>}</div></div>:product?<form onSubmit={submit} className="syb-business-form-fields">
    <div className="syb-rfq-product"><FileText size={20}/><div><strong>{product.title}</strong><small>Product enquiry</small></div></div>
    {seller&&<Link href={"/business/"+seller.id} className="syb-rfq-seller"><span className="syb-rfq-seller-logo">{seller.logo&&!logoFailed?<img src={seller.logo} alt={seller.name+" company logo"} onError={()=>setLogoFailed(true)}/>:<Building2 size={24}/>}</span><span><strong>{seller.name}</strong><small><ShieldCheck size={13}/> Verified seller · View business profile</small></span></Link>}

    <label className="syb-business-full">Request title<input value={title} onChange={e=>setTitle(e.target.value)} required minLength={3} maxLength={200}/></label>
    <label>Quantity<input value={quantity} type="number" min="0.01" step="any" onChange={e=>setQuantity(e.target.value)} required/></label>
    <label>Unit<input value={unit} onChange={e=>setUnit(e.target.value)} maxLength={45} required/></label>
    <label className="syb-business-full">Delivery destination<CountryField value={country} onChange={setCountry} required label="Destination country"/></label>
    <label className="syb-business-full">Message to seller<textarea value={message} onChange={e=>setMessage(e.target.value)} maxLength={5000} rows={5} placeholder="Specifications, shipping requirements, quantity and delivery terms…"/></label>
    {error&&<p className="syb-profile-feedback error syb-business-full" role="alert">{error}</p>}
    <button type="submit" className="syb-business-primary" disabled={saving}><Send size={16}/>{saving?"Sending…":"Send RFQ to seller"}</button>
   </form>:<p role="alert" className="syb-profile-feedback error">{error||"The selected product could not be found."}</p>}
  </div></div>
 </main>;
}
