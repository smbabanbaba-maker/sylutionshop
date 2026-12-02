import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {SybanoStoreVisitTracker} from "@/components/SybanoStoreVisitTracker";

export const dynamic="force-dynamic";
type PublicCompany={id:string;owner_id:string;name:string;country:string;business_type:string;description:string|null;website:string;logo_path:string|null;cover_path:string|null;verification_status:string};
type PublicProduct={id:string;title:string;category:string;currency:string;unit_price:number|null;min_order_quantity:number;image_paths:string[]};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function lookup(id:string):Promise<{company:PublicCompany,products:PublicProduct[]}|null>{
 if(!UUID.test(id))return null;
 const base=process.env.NEXT_PUBLIC_SYBANO_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SYBANO_SUPABASE_PUBLISHABLE_KEY;
 if(!base||!key)return null;
 const headers={apikey:key};
 const endpoint=base.replace(/\/$/,"")+"/rest/v1/";
 const c=await fetch(endpoint+"sybano_companies?id=eq."+encodeURIComponent(id)+"&verification_status=eq.verified&select=id,owner_id,name,country,business_type,description,website,logo_path,cover_path,verification_status&limit=1",{headers,cache:"no-store"});
 if(!c.ok)return null;
 const rows=(await c.json()) as PublicCompany[];
 const company=rows[0];
 if(!company||company.verification_status!=="verified")return null;
 const p=await fetch(endpoint+"sybano_products?company_id=eq."+encodeURIComponent(id)+"&status=eq.published&select=id,title,category,currency,unit_price,min_order_quantity,image_paths&limit=24",{headers,cache:"no-store"});
 const products=p.ok?(await p.json() as PublicProduct[]):[];
 return {company,products};
}
function photo(base:string,path:string|null,bucket:string){
 if(!path)return "";
 return base.replace(/\/$/,"")+"/storage/v1/object/public/"+bucket+"/"+path.split("/").map(encodeURIComponent).join("/");
}
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
 const {id}=await params;const data=await lookup(id);
 if(!data)return {title:"Seller unavailable | SYBANO",robots:{index:false,follow:false}};
 return {title:data.company.name+" | Verified SYBANO Seller",description:"Explore the verified business profile and published products of "+data.company.name,alternates:{canonical:"/business/"+id}};
}
export default async function PublicBusinessPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const data=await lookup(id);
 if(!data)notFound();
 const {company,products}=data;
 const base=process.env.NEXT_PUBLIC_SYBANO_SUPABASE_URL||"";
 const cover=photo(base,company.cover_path,"sybano-company-media"),logo=photo(base,company.logo_path,"sybano-company-media");
 return <main className="syb-public-business">
  <SybanoStoreVisitTracker companyId={company.id}/>
  <header className="syb-public-business-nav"><Link href="/"><img src="/sybano-logo.webp" width={150} height={45} alt="SYBANO"/></Link><Link href="/">Browse marketplace</Link></header>
  <div className="syb-public-business-cover">{cover?<img src={cover} alt={company.name+" cover"}/>:<div className="syb-public-business-fallback"/>}</div>
  <section className="syb-public-business-intro">
   <div className="syb-public-business-brand">{logo?<img src={logo} alt={company.name+" logo"}/>:<span>{company.name.charAt(0).toUpperCase()}</span>}</div>
   <div><span className="syb-public-verified">Verified business</span><h1>{company.name}</h1><p>{[company.country,company.business_type].filter(Boolean).join(" · ")}</p><Link className="syb-public-rfq-link syb-public-contact" href={"/account?tab=messages&seller="+company.owner_id}>Contact this seller <span aria-hidden="true">→</span></Link></div>
  </section>
  <section className="syb-public-business-panel"><h2>About this company</h2><p>{company.description||"This company has not added a description yet."}</p>
   {company.website&&/^https?:\/\//i.test(company.website)&&<a href={company.website} rel="noopener noreferrer nofollow" target="_blank">Company website</a>}
  </section>
  <section className="syb-public-business-panel"><h2>Published products</h2>
   {products.length?<div className="syb-public-products">{products.map(p=><article key={p.id}>{p.image_paths?.[0]&&<img className="syb-public-product-image" src={photo(base,p.image_paths[0],"sybano-product-media")} alt={p.title} loading="lazy"/>}<h3>{p.title}</h3><p>{p.category}</p><span>{p.unit_price===null?"Request quotation":p.currency+" "+Number(p.unit_price).toLocaleString("en")}</span><small>Minimum order: {p.min_order_quantity}</small><Link className="syb-public-rfq-link" href={"/rfq?product="+p.id}>Contact seller · Request quote</Link></article>)}</div>:<p>No published product listings yet. This store does not accept checkout or payment through SYBANO.</p>}
  </section>
  <p className="syb-public-business-footer">Business verification confirms the company has passed the platform's review. It does not guarantee any transaction. Verify details independently before trading.</p>
 </main>;
}
