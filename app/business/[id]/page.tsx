import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {SybanoStoreVisitTracker} from "@/components/SybanoStoreVisitTracker";
import {SybanoPublicStoreCatalog} from "@/components/SybanoPublicStoreCatalog";

export const dynamic="force-dynamic";
type PublicCompany={id:string;owner_id:string;name:string;country:string;business_type:string;description:string|null;website:string;logo_path:string|null;cover_path:string|null;verification_status:string};
type PublicProduct={id:string;title:string;category:string;currency:string;unit_price:number|null;min_order_quantity:number;image_paths:string[];created_at:string};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function lookup(id:string):Promise<{company:PublicCompany,products:PublicProduct[]}|null>{
 if(!UUID.test(id))return null;
 const base=process.env.NEXT_PUBLIC_SYBANO_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SYBANO_SUPABASE_PUBLISHABLE_KEY;
 if(!base||!key)return null;
 const response=await fetch(base.replace(/\/$/,"")+"/rest/v1/rpc/sybano_public_shop",{
  method:"POST",
  headers:{"apikey":key,"Content-Type":"application/json"},
  body:JSON.stringify({p_company_id:id}),cache:"no-store"
 });
 if(!response.ok)return null;
 const result=await response.json() as {company:PublicCompany;products:PublicProduct[]}|null;
 if(!result?.company?.id)return null;
 return {company:result.company,products:Array.isArray(result.products)?result.products:[]};
}
function photo(base:string,path:string|null,bucket:string){
 if(!path)return "";
 return base.replace(/\/$/,"")+"/storage/v1/object/public/"+bucket+"/"+path.split("/").map(encodeURIComponent).join("/");
}
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
 const {id}=await params;const data=await lookup(id);
 if(!data)return {title:"Seller unavailable | SYBANO",robots:{index:false,follow:false}};
 return {title:data.company.name+" | SYBANO Seller Shop",description:"Explore the shop and published products of "+data.company.name,alternates:{canonical:"/business/"+id},robots:data.company.verification_status==="verified"?undefined:{index:false,follow:false}};
}
export default async function PublicBusinessPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const data=await lookup(id);
 if(!data)notFound();
 const {company,products}=data;
 const base=process.env.NEXT_PUBLIC_SYBANO_SUPABASE_URL||"";
 const cover=photo(base,company.cover_path,"sybano-company-media"),logo=photo(base,company.logo_path,"sybano-company-media");
 return <main className="syb-public-business">
  <SybanoStoreVisitTracker companyId={company.id}/>
  <header className="syb-public-business-nav"><Link href="/"><img src="/sybano-logo.webp" width={150} height={45} alt="SYBANO"/></Link><div><span className="syb-public-nav-store">SYBANO Seller Shop</span><Link href="/">Browse marketplace</Link></div></header>
  <div className="syb-public-business-cover">{cover?<img src={cover} alt={company.name+" cover"}/>:<div className="syb-public-business-fallback"/>}</div>
  <section className="syb-public-business-intro">
   <div className="syb-public-business-brand">{logo?<img src={logo} alt={company.name+" logo"}/>:<span>{company.name.charAt(0).toUpperCase()}</span>}</div>
   <div><span className={company.verification_status==="verified"?"syb-public-verified":"syb-public-unverified"}>{company.verification_status==="verified"?"Verified business":"Not yet verified by SYBANO"}</span><h1>{company.name}</h1><p>{[company.country,company.business_type].filter(Boolean).join(" · ")}</p>{company.verification_status==="verified"?<Link className="syb-public-rfq-link syb-public-contact" href={"/account?tab=messages&seller="+company.owner_id}>Contact this seller <span aria-hidden="true">→</span></Link>:<small className="syb-store-unverified-hint">Seller messaging opens after the company passes verification.</small>}</div>
  </section>
  <SybanoPublicStoreCatalog companyId={company.id} ownerId={company.owner_id} products={products} base={base} verified={company.verification_status==="verified"}/>
  <section className="syb-public-business-panel"><h2>About this company</h2><p>{company.description||"This company has not added a description yet."}</p>
   {company.website&&/^https?:\/\//i.test(company.website)&&<a href={company.website} rel="noopener noreferrer nofollow" target="_blank">Company website</a>}
  </section>
  <p className="syb-public-business-footer">{company.verification_status==="verified"?"This company has passed SYBANO document review. It does not guarantee any transaction. Verify details before trading.":"This shop is not verified by SYBANO. Its public listing is not an endorsement. Buyer messaging and quotation requests require company approval."}</p>
 </main>;
}
