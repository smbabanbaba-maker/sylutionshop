"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {ArrowRight,Bell,ClipboardList,ExternalLink,FileText,Heart,LayoutDashboard,MessageSquare,Package,RefreshCw,ShieldCheck,Store,UsersRound} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
import {SybanoBuyerInsights} from "@/components/SybanoBuyerInsights";
type Role="buyer"|"supplier";
type R={id:string;title:string;status:string;created_at:string};
type P={id:string;title:string;status:string;created_at:string};
type Q={id:string;description:string;status:string;created_at:string};
type M={id:string;body:string;created_at:string};
type Summary={rfqs:R[];products:P[];quotes:Q[];messages:M[];conversations:number;business:string;companyId:string;reportCount:number};
const empty:Summary={rfqs:[],products:[],quotes:[],messages:[],conversations:0,business:"unverified",companyId:"",reportCount:0};
function when(iso:string){const d=new Date(iso);return Number.isNaN(d.getTime())?"":d.toLocaleDateString(undefined,{dateStyle:"medium"})}
function iconFor(kind:string){return kind==="product"?Package:kind==="quote"?FileText:kind==="message"?MessageSquare:ClipboardList}
export function SybanoLiveDashboard({role}:{role:Role}){
 const [summary,setSummary]=useState<Summary>(empty),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const seller=role==="supplier";
 async function load(){
  setLoading(true);
  try{
   const client=getSupabaseBrowserClient(),{data:{user},error:authError}=await client.auth.getUser();
   if(authError||!user)throw new Error("Sign in to see your account dashboard.");
   const queryResults=await Promise.all([
    client.from("sybano_companies").select("id,verification_status").eq("owner_id",user.id).limit(1),
    client.from("sybano_products").select("id,title,status,created_at").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(100),
    client.from("sybano_rfqs").select("id,title,status,created_at").eq("buyer_id",user.id).order("created_at",{ascending:false}).limit(100),
    client.from("sybano_quotations").select("id,description,status,created_at").eq(seller?"seller_id":"buyer_id",user.id).order("created_at",{ascending:false}).limit(100),
    client.from("sybano_conversations").select("id").eq(seller?"seller_id":"buyer_id",user.id).limit(100),
    client.from("sybano_reports").select("id").eq("reporter_id",user.id).limit(100)
   ]);
   const firstError=queryResults.find(result=>result.error)?.error;
   if(firstError)throw firstError;
   const [{data:companies},{data:products},{data:requests},{data:quotes},{data:conversations},{data:reports}]=queryResults;
   const ids=(conversations||[]).map(x=>x.id);
   const {data:msgs,error:msgError}=ids.length?await client.from("sybano_messages").select("id,body,created_at").in("conversation_id",ids).order("created_at",{ascending:false}).limit(100):{data:[],error:null};
   if(msgError)throw msgError;
   setSummary({rfqs:(requests||[]) as R[],products:(products||[]) as P[],quotes:(quotes||[]) as Q[],messages:(msgs||[]) as M[],conversations:ids.length,business:companies?.[0]?.verification_status||"unverified",companyId:companies?.[0]?.id||"",reportCount:reports?.length||0});
   setError("");
  }catch(e){setError(e instanceof Error?e.message:"Could not load dashboard data.")}
  finally{setLoading(false)}
 }
 useEffect(()=>{void load()},[role]);
 const links=[
  {label:seller?"My products":"Buying requests",count:seller?summary.products.length:summary.rfqs.length,icon:Package,href:"/account?tab="+(seller?"my-products":"requests"),help:seller?"Saved product listings":"Real account requests"},
  {label:"Quotations",count:summary.quotes.length,icon:FileText,href:"/account?tab=quotations",help:"Trade quotations"},
  {label:"Conversations",count:summary.conversations,icon:MessageSquare,href:"/account?tab=messages",help:"Private buyer–seller chat"},
  {label:"Business verification",count:summary.business==="verified"?"Verified":summary.business==="pending"?"Pending":"Not verified",icon:ShieldCheck,href:"/account?tab=verification",help:"Account business status"}
 ];
 const activity=useMemo(()=>[
  ...(seller?summary.products.map(x=>({id:"p"+x.id,kind:"product",title:x.title,date:x.created_at,status:x.status,href:"/account?tab=my-products"})):summary.rfqs.map(x=>({id:"r"+x.id,kind:"rfq",title:x.title,date:x.created_at,status:x.status,href:"/account?tab=requests"}))),
  ...summary.quotes.map(x=>({id:"q"+x.id,kind:"quote",title:x.description,date:x.created_at,status:x.status,href:"/account?tab=quotations"})),
  ...summary.messages.map(x=>({id:"m"+x.id,kind:"message",title:x.body,date:x.created_at,status:"Message",href:"/account?tab=messages"}))
 ].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,9),[seller,summary]);
 return <section className="syb-live-panel syb-live-dashboard">
  <header className="syb-live-panel-head"><div><span className="syb-profile-overline">SYBANO · {seller?"SELLER":"BUYER"} WORKSPACE</span><h3>Dashboard Overview</h3><p>Activity linked to your authenticated SYBANO account.</p></div><button type="button" onClick={()=>void load()}><RefreshCw size={16}/> Refresh</button></header>
  {error&&<p role="alert" className="syb-profile-feedback error">{error}</p>}
  {!seller&&<SybanoBuyerInsights/>}
  {loading?<p className="syb-live-empty">Loading account summary…</p>:<>
   {seller&&<div className="syb-live-kpi-grid">{links.map(({label,count,icon:Icon,href,help})=><Link key={label} href={href} className="syb-live-kpi"><Icon size={21}/><small>{label}</small><strong>{count}</strong><span>{help} <ArrowRight size={13}/></span></Link>)}</div>}
   {seller&&<div className="syb-dashboard-myshop-cta">
    <div className="syb-dashboard-myshop-icon"><Store size={23}/></div>
    <div><strong>Your own SYBANO Shop</strong><p>Open your storefront, manage products and share your shop link with customers.</p></div>
    <Link href="/shop"><Store size={16}/> Open My Shop <ArrowRight size={15}/></Link>
    {summary.companyId&&<Link href={"/business/"+summary.companyId} className="syb-dashboard-myshop-public"><ExternalLink size={15}/> Buyer view</Link>}
   </div>}
   <div className="syb-live-panel-actions syb-live-dashboard-shortcuts"><Link href="/#products"><Store size={16}/> Browse marketplace</Link><Link href={"/account?tab="+(seller?"add-product":"post-rfq")}><Package size={16}/>{seller?"Add product":"Post buying request"}</Link><Link href="/account?tab=profile"><UsersRound size={16}/> Company profile</Link><Link href="/account?tab=notifications"><Bell size={16}/> Activity Center</Link></div>
   <h4>Recent account activity</h4>
   {!activity.length?<p className="syb-live-empty">No activity yet. Your submitted products, messages and requests will appear here.</p>:<div className="syb-live-activity-list">{activity.map(x=>{const Icon=iconFor(x.kind);return <Link key={x.id} href={x.href}><Icon size={17}/><span><strong>{x.title}</strong><small>{when(x.date)} · {x.status}</small></span><ArrowRight size={15}/></Link>})}</div>}
   <p className="syb-live-note">Statistics show saved account records, not sales, traffic or financial earnings. Store visits and payment analytics are not yet measured.</p>
  </>}
 </section>;
}
export function SybanoLiveActivity(){
 const [items,setItems]=useState<{id:string;kind:string;title:string;date:string;status:string;href:string}[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
 async function load(){
  try{
   const client=getSupabaseBrowserClient(),{data:{user}}=await client.auth.getUser();
   if(!user)throw new Error("Sign in to view account activity.");
   const activityResults=await Promise.all([
    client.from("sybano_rfqs").select("id,title,status,created_at").eq("buyer_id",user.id).order("created_at",{ascending:false}).limit(30),
    client.from("sybano_products").select("id,title,status,created_at").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(30),
    client.from("sybano_quotations").select("id,description,status,created_at").or("buyer_id.eq."+user.id+",seller_id.eq."+user.id).order("created_at",{ascending:false}).limit(30),
    client.from("sybano_reports").select("id,category,status,created_at").eq("reporter_id",user.id).order("created_at",{ascending:false}).limit(30)
   ]);
   const queryError=activityResults.find(result=>result.error)?.error;
   if(queryError)throw queryError;
   const [{data:rfqs},{data:products},{data:quotes},{data:reports}]=activityResults;
   const data=[
    ...(rfqs||[]).map(x=>({id:"r"+x.id,kind:"rfq",title:x.title,date:x.created_at,status:x.status,href:"/account?tab=requests"})),
    ...(products||[]).map(x=>({id:"p"+x.id,kind:"product",title:x.title,date:x.created_at,status:x.status,href:"/account?tab=my-products"})),
    ...(quotes||[]).map(x=>({id:"q"+x.id,kind:"quote",title:x.description,date:x.created_at,status:x.status,href:"/account?tab=quotations"})),
    ...(reports||[]).map(x=>({id:"s"+x.id,kind:"report",title:x.category,date:x.created_at,status:x.status,href:"/account?tab=safety"}))
   ].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,50);
   setItems(data);setError("");
  }catch(e){setError(e instanceof Error?e.message:"Could not load activity.")}
  finally{setLoading(false)}
 }
 useEffect(()=>{void load()},[]);
 return <section className="syb-live-panel">
   <header className="syb-live-panel-head"><div><span className="syb-profile-overline">ACCOUNT / ACTIVITY</span><h3>Activity Center</h3><p>Account-based changes, saved across your devices.</p></div><button onClick={()=>void load()}><RefreshCw size={16}/> Refresh</button></header>
   {error&&<p role="alert" className="syb-profile-feedback error">{error}</p>}
   {loading?<p className="syb-live-empty">Loading activity…</p>:items.length?<div className="syb-live-activity-list">{items.map(x=>{const Icon=x.kind==="report"?ShieldCheck:iconFor(x.kind);return <Link href={x.href} key={x.id}><Icon size={17}/><span><strong>{x.title}</strong><small>{when(x.date)} · {x.status}</small></span><ArrowRight size={15}/></Link>})}</div>:<p className="syb-live-empty">No account activity yet.</p>}
 </section>;
}
