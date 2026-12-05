"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {ArrowRight,BarChart3,ClipboardList,FileText,MessageSquare,RefreshCw,Search,ShieldCheck,UserRound,UsersRound} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";

type Request={id:string;title:string;created_at:string;status:string};
type Quote={id:string;description:string;created_at:string;status:string};
type Conversation={id:string;created_at:string};
type Message={id:string;conversation_id:string;sender_id:string;created_at:string};
type BuyerData={
 requests:Request[];quotes:Quote[];conversations:Conversation[];messages:Message[];
 profile:{display_name:string|null;country:string|null;phone_national:string|null}|null;
 sourcing:boolean;
 visits:{id:string;name:string;viewedAt:string}[];
};
const initial:BuyerData={requests:[],quotes:[],conversations:[],messages:[],profile:null,sourcing:false,visits:[]};
const DAY=24*60*60*1000;
export function SybanoBuyerInsights(){
 const [range,setRange]=useState<7|30|90>(30);
 const [data,setData]=useState<BuyerData>(initial);
 const [loading,setLoading]=useState(true),[error,setError]=useState("");
 const [reload,setReload]=useState(0);
 useEffect(()=>{
  let active=true;
  async function load(){
   setLoading(true);setError("");
   try{
    const client=getSupabaseBrowserClient();
    const {data:{user},error:authError}=await client.auth.getUser();
    if(authError||!user)throw new Error("Sign in to view your real buyer activity.");
    const start=new Date(Date.now()-range*DAY).toISOString();
    const results=await Promise.all([
     client.from("sybano_rfqs").select("id,title,created_at,status").eq("buyer_id",user.id).gte("created_at",start).order("created_at",{ascending:false}).limit(500),
     client.from("sybano_quotations").select("id,description,created_at,status").eq("buyer_id",user.id).neq("status","draft").gte("created_at",start).order("created_at",{ascending:false}).limit(500),
     client.from("sybano_conversations").select("id,created_at").eq("buyer_id",user.id).order("created_at",{ascending:false}).limit(500),
     client.from("sybano_profiles").select("display_name,country,phone_national").eq("id",user.id).maybeSingle(),
     client.from("sybano_sourcing_preferences").select("user_id").eq("user_id",user.id).maybeSingle(),
     client.from("sybano_recent_sellers").select("company_id,viewed_at").eq("user_id",user.id).order("viewed_at",{ascending:false}).limit(10)
    ]);
    const failed=results.find(x=>x.error)?.error;
    if(failed)throw failed;
    const [rfqResult,quoteResult,conversationResult,profileResult,sourcingResult,visitsResult]=results;
    const views=(visitsResult.data||[]) as {company_id:string;viewed_at:string}[];
    let visits:{id:string;name:string;viewedAt:string}[]=[];
    if(views.length){
     const {data:companyList,error:companyError}=await client.from("sybano_companies").select("id,name").in("id",views.map(x=>x.company_id)).eq("verification_status","verified");
     if(companyError)throw companyError;
     const names=new Map((companyList||[]).map(x=>[x.id,x.name]));
     visits=views.filter(x=>names.has(x.company_id)).map(x=>({id:x.company_id,name:names.get(x.company_id)||"Seller",viewedAt:x.viewed_at}));
    }
    const conversations=(conversationResult.data||[]) as Conversation[];
    let messages:Message[]=[];
    if(conversations.length){
     const {data:found,error:messageError}=await client.from("sybano_messages")
      .select("id,conversation_id,sender_id,created_at")
      .in("conversation_id",conversations.map(x=>x.id))
      .order("created_at",{ascending:false}).limit(1000);
     if(messageError)throw messageError;
     messages=(found||[]) as Message[];
    }
    if(active)setData({
     requests:(rfqResult.data||[]) as Request[],
     quotes:(quoteResult.data||[]) as Quote[],
     conversations,messages,
     profile:profileResult.data as BuyerData["profile"],
     sourcing:Boolean(sourcingResult.data),visits
    });
   }catch(e){if(active)setError(e instanceof Error?e.message:"Could not load buyer performance.")}
   finally{if(active)setLoading(false)}
  }
  void load();
  const refresh=()=>setReload(n=>n+1);
  window.addEventListener("sybano-rfqs-updated",refresh);
  window.addEventListener("sybano-account-profile-updated",refresh);
  return()=>{active=false;window.removeEventListener("sybano-rfqs-updated",refresh);window.removeEventListener("sybano-account-profile-updated",refresh)};
 },[range,reload]);
 const since=Date.now()-range*DAY;
 const isRecent=(iso:string)=>new Date(iso).getTime()>=since;
 const replies=useMemo(()=>{
  const seen=new Set<string>();
  const newest=data.messages.filter(x=>{if(seen.has(x.conversation_id))return false;seen.add(x.conversation_id);return true});
  return newest.filter(x=>x.sender_id!==""&&isRecent(x.created_at));
 },[data.messages,range]);
 // The latest message in each thread determines whether a reply is needed.
 const [userId,setUserId]=useState("");
 useEffect(()=>{let ok=true;getSupabaseBrowserClient().auth.getUser().then(x=>{if(ok)setUserId(x.data.user?.id||"")});return()=>{ok=false}},[]);
 const awaiting=replies.filter(x=>x.sender_id!==userId);
 const received=data.quotes.filter(x=>["sent","accepted","declined","expired"].includes(x.status));
 const activeMessages=data.messages.filter(x=>isRecent(x.created_at));
 const quoteBreakdown=[
  {label:"Received",value:received.length,color:"#168A52"},
  {label:"Accepted",value:data.quotes.filter(x=>x.status==="accepted").length,color:"#2563EB"},
  {label:"Declined",value:data.quotes.filter(x=>x.status==="declined").length,color:"#E57B15"},
  {label:"Expired",value:data.quotes.filter(x=>x.status==="expired").length,color:"#C52F39"}
 ];
 const topRequests=[...data.requests].sort((a,b)=>new Date(b.created_at).getTime()-new Date(a.created_at).getTime()).slice(0,5);
 const profileDone=[Boolean(data.profile?.display_name?.trim()),Boolean(data.profile?.country?.trim()),Boolean(data.profile?.phone_national?.trim()),data.sourcing].filter(Boolean).length;
 const percentage=profileDone*25;
 const segments=range===7?7:range===30?6:9;
 const bucketSize=range/segments;
 const buckets=Array.from({length:segments},(_,i)=>{
  const from=Date.now()-range*DAY+i*bucketSize*DAY;
  const to=Date.now()-range*DAY+(i+1)*bucketSize*DAY;
  return {label:new Date(from).toLocaleDateString(undefined,{month:"short",day:"numeric"}),count:data.requests.filter(x=>{const t=new Date(x.created_at).getTime();return t>=from&&t<to}).length};
 });
 const peak=Math.max(1,...buckets.map(x=>x.count));
 const metrics=[
  {label:"Supplier quotations",value:received.length,caption:"Received in this period",icon:FileText,href:"/account?tab=quotations"},
  {label:"Buying requests",value:data.requests.length,caption:"Requests created",icon:ClipboardList,href:"/account?tab=requests"},
  {label:"Messages needing reply",value:awaiting.length,caption:"Latest messages from sellers",icon:MessageSquare,href:"/account?tab=messages"},
  {label:"Supplier conversations",value:data.conversations.filter(x=>isRecent(x.created_at)).length,caption:"Conversations started",icon:UsersRound,href:"/account?tab=contacts"}
 ];
 return <section className="syb-live-panel syb-buyer-insights" aria-label="Buyer sourcing performance">
  <header className="syb-live-panel-head">
   <div><span className="syb-profile-overline">BUYER WORKSPACE / REPORT</span><h3>Report</h3><p>Based on your SYBANO account records, not estimated traffic.</p></div>
   <div className="syb-live-panel-actions">
    <label style={{display:"flex",alignItems:"center",gap:7,fontSize:13}}>Period <select aria-label="Dashboard activity period" value={range} onChange={e=>setRange(Number(e.target.value) as 7|30|90)}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></select></label>
    <button type="button" disabled={loading} onClick={()=>setReload(n=>n+1)}><RefreshCw size={15}/> Refresh</button>
   </div>
  </header>
  {error&&<p role="alert" className="syb-profile-feedback error">{error}</p>}
  {loading?<p className="syb-live-empty">Loading your real sourcing activity…</p>:error?<p className="syb-live-empty">Dashboard metrics are unavailable. Use Refresh to try again.</p>:<>
   {percentage<100&&<div style={{border:"1px solid #f3d4cd",background:"#fff5f2",padding:"12px 14px",borderRadius:12,display:"flex",alignItems:"center",flexWrap:"wrap",gap:12,marginBottom:14}}>
    <UserRound size={22}/><div style={{flex:"1 1 200px"}}><strong>Complete your buyer profile ({percentage}%)</strong><p style={{fontSize:13,margin:"4px 0 0"}}>Add your name, country, phone and sourcing preferences to help suppliers understand your needs.</p></div>
    <Link href="/account?tab=profile" className="syb-live-primary" style={{display:"inline-flex",alignItems:"center",gap:6,padding:"9px 12px",borderRadius:9}}>Update Profile <ArrowRight size={15}/></Link>
   </div>}
   <div className="syb-live-kpi-grid">{metrics.map(x=>{const Icon=x.icon;return <Link key={x.label} href={x.href} className="syb-live-kpi"><Icon size={19}/><small>{x.label}</small><strong>{x.value}</strong><span>{x.caption} <ArrowRight size={13}/></span></Link>})}</div>
   <div className="syb-buyer-report-grid" aria-label="Buyer analytics report">
    <article className="syb-buyer-report-card">
     <h4>Quotation Performance <span title="Only genuine quotations received by your buyer account are counted.">ⓘ</span></h4>
     {received.length===0?<p className="syb-buyer-report-empty">No data yet</p>:<div className="syb-buyer-report-bars">
      {quoteBreakdown.map(x=><div key={x.label} className="syb-buyer-report-bar-row">
       <span>{x.label}</span><div className="syb-buyer-report-track"><div style={{width:`${Math.round(x.value/Math.max(received.length,1)*100)}%`,background:x.color}}/></div><strong>{x.value}</strong>
      </div>)}
     </div>}
     <p className="syb-buyer-report-foot">Quotations received during the selected period. No untracked conversion rate is shown.</p>
    </article>
    <article className="syb-buyer-report-card">
     <h4>Inquiry Performance <span title="Measured from buyer conversations and stored messages only.">ⓘ</span></h4>
     {data.conversations.filter(x=>isRecent(x.created_at)).length===0?<p className="syb-buyer-report-empty">No data yet</p>:
     <div className="syb-buyer-report-statline"><div><strong>{data.conversations.filter(x=>isRecent(x.created_at)).length}</strong><span>Conversations</span></div><div><strong>{activeMessages.length}</strong><span>Messages</span></div></div>}
     <p className="syb-buyer-report-foot">Activity in your account, not marketplace-wide impressions.</p>
    </article>
    <article className="syb-buyer-report-card">
     <h4>Lead Conversion by Stage <span title="Lead-stage attribution is not currently recorded by SYBANO.">ⓘ</span></h4>
     <p className="syb-buyer-report-empty">No data yet</p>
     <p className="syb-buyer-report-foot">Lead stages will appear when tracked stages become available.</p>
    </article>
    <article className="syb-buyer-report-card">
     <h4>Lead Journey <span title="Lead journey event tracking has not been enabled.">ⓘ</span></h4>
     <p className="syb-buyer-report-empty">No data yet</p>
     <p className="syb-buyer-report-foot">No estimated journeys are displayed.</p>
    </article>
    <article className="syb-buyer-report-card">
     <h4>Lead Distribution by Country <span title="Country attribution is not collected for leads in this report.">ⓘ</span></h4>
     <p className="syb-buyer-report-empty">No data yet</p>
     <p className="syb-buyer-report-foot">Country distribution requires attributed inquiry records.</p>
    </article>
    <article className="syb-buyer-report-card">
     <h4>Top Buying Requests <span title="Most recently created requests in your account; lead volume is not available.">ⓘ</span></h4>
     {!topRequests.length?<p className="syb-buyer-report-empty">No data yet</p>:<div className="syb-buyer-report-requests">{topRequests.map(x=><div key={x.id}><span>{x.title||"Buying request"}</span><small>{new Date(x.created_at).toLocaleDateString()}</small></div>)}</div>}
     <p className="syb-buyer-report-foot">Your latest buying requests, not a ranking by lead volume.</p>
    </article>
   </div>
   <div style={{border:"1px solid var(--border,#e3e8ee)",borderRadius:12,padding:14,marginTop:14}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}><strong>Buying requests posted</strong><Link href="/account?tab=requests" style={{fontSize:13}}>View all requests <ArrowRight size={13} style={{display:"inline"}}/></Link></div>
    <div role="img" aria-label={`Buying requests created across the last ${range} days`} style={{display:"grid",gridTemplateColumns:`repeat(${segments},minmax(0,1fr))`,gap:8,alignItems:"end",height:180,paddingTop:15,borderBottom:"1px solid #dbe4e9"}}>
     {buckets.map((x,i)=><div key={i} title={x.label+": "+x.count+" requests"} style={{display:"flex",flexDirection:"column",justifyContent:"end",alignItems:"center",height:"100%",minWidth:0}}><strong style={{fontSize:12}}>{x.count}</strong><div style={{width:"72%",minHeight:3,height:Math.max(3,x.count/peak*112),background:"#159c76",borderRadius:"5px 5px 0 0"}}/></div>)}
    </div>
    <div style={{display:"grid",gridTemplateColumns:`repeat(${segments},minmax(0,1fr))`,gap:8,marginTop:7}}>{buckets.map((x,i)=><small key={i} style={{fontSize:10,textAlign:"center",overflow:"hidden"}}>{x.label}</small>)}</div>
    <p className="syb-live-note">Shows actual buying requests created during the selected period. Visits and appearances are not measured yet, so no invented figures are shown.</p>
   </div>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:12,marginTop:14}}>
    <div style={{border:"1px solid #e3e8ee",padding:14,borderRadius:12}}>
     <h4>Suppliers waiting for your reply</h4>
     {awaiting.length?<p>{awaiting.length} seller conversation{awaiting.length===1?"":"s"} may need your reply.</p>:<p>No seller messages are currently waiting for your reply.</p>}
     <Link href="/account?tab=messages">Open Messages <ArrowRight size={14} style={{display:"inline"}}/></Link>
    </div>
    <div style={{border:"1px solid #e3e8ee",padding:14,borderRadius:12}}>
     <h4>Account benefits</h4><p>Quotations received: <strong>{received.length}</strong></p><p>Buyer profile completion: <strong>{percentage}%</strong></p>
     <Link href="/account?tab=verification"><ShieldCheck size={14} style={{display:"inline"}}/> Verification Center</Link>
    </div>
    <div style={{border:"1px solid #e3e8ee",padding:14,borderRadius:12}}>
     <h4>Browsing history</h4>
     {data.visits.length?<div>{data.visits.slice(0,3).map(item=><p key={item.id}><Link href={"/business/"+item.id}>{item.name} <ArrowRight size={13} style={{display:"inline"}}/></Link></p>)}</div>:<p>No verified seller stores visited from your account yet.</p>}
     <Link href="/account?tab=history">View history</Link> · <Link href="/account?tab=products"><Search size={14} style={{display:"inline"}}/> Find products</Link>
    </div>
   </div>
   <p className="syb-live-note">Counts cover the selected period and at most 500 recent records per category. A conversation needs a reply when its most recent message was sent by the other participant; this is not an unread-message counter.</p>
  </>}
 </section>;
}
