"use client";
import {useCallback,useEffect,useState} from "react";
import Link from "next/link";
import {CheckCircle2,ClipboardCheck,FileText,LockKeyhole,Package,RefreshCw,ShieldCheck,XCircle} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";

type Product={id:string;title:string;status:string;company_id:string;category:string;created_at:string};
type Request={id:string;company_id:string;document_path:string;tax_document_path:string|null;import_document_path:string|null;status:string;created_at:string};
type Company={id:string;name:string;country:string;verification_status:string;registration_number:string|null};
type Report={id:string;category:string;details:string;status:string;created_at:string};
type Data={products:Product[];requests:Request[];companies:Company[];reports:Report[]};
const initial:Data={products:[],requests:[],companies:[],reports:[]};
function friendly(s:string){const t=new Date(s);return Number.isNaN(t.getTime())?"":t.toLocaleDateString(undefined,{dateStyle:"medium"})}
export function SybanoAdminConsole(){
 const [allowed,setAllowed]=useState(false),[ready,setReady]=useState(false),[data,setData]=useState<Data>(initial);
 const [error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(""),[documentLinks,setDocumentLinks]=useState<Record<string,string>>({});
 const load=useCallback(async()=>{
  setError("");try{
   const client=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await client.auth.getUser();
   if(authError||!user){setAllowed(false);return}
   // UI check is not the security boundary: every query and RPC is guarded by Supabase RLS.
   if(user.app_metadata?.sybano_staff!==true){setAllowed(false);return}
   setAllowed(true);
   const [products,requests,companies,reports]=await Promise.all([
    client.from("sybano_products").select("id,title,status,company_id,category,created_at").eq("status","submitted").order("created_at",{ascending:true}).limit(100),
    client.from("sybano_business_verification_requests").select("id,company_id,document_path,tax_document_path,import_document_path,status,created_at").eq("status","pending").order("created_at",{ascending:true}).limit(100),
    client.from("sybano_companies").select("id,name,country,verification_status,registration_number").limit(300),
    client.from("sybano_reports").select("id,category,details,status,created_at").in("status",["submitted","under_review"]).order("created_at",{ascending:true}).limit(100)
   ]);
   const failure=[products,requests,companies,reports].find(x=>x.error);
   if(failure?.error)throw failure.error;
   setData({products:(products.data||[]) as Product[],requests:(requests.data||[]) as Request[],companies:(companies.data||[]) as Company[],reports:(reports.data||[]) as Report[]});
  }catch(e){setError(e instanceof Error?e.message:"Unable to load moderation data")}
  finally{setReady(true)}
 },[]);
 useEffect(()=>{void load()},[load]);
 const companyById=new Map(data.companies.map(c=>[c.id,c]));
 async function review(type:"product"|"business"|"report",id:string,decision:string){
  if(busy)return;
  if(!window.confirm("Confirm "+decision+" for this "+type+"?"))return;
  setBusy(type+id);setNotice("");setError("");
  try{
   const client=getSupabaseBrowserClient();
   const name=type==="product"?"sybano_staff_review_product":type==="business"?"sybano_staff_review_business":"sybano_staff_review_report";
   const params=type==="business"?{p_request_id:id,p_decision:decision}:{p_id:id,p_decision:decision};
   const {error}=await client.rpc(name,params);
   if(error)throw error;
   setNotice("Review saved. Related seller and marketplace status will update on next load.");
   await load();
  }catch(e){setError(e instanceof Error?e.message:"Review failed")}
  finally{setBusy("")}
 }
 async function openDocument(request:Request,path:string){
  if(!path)return;
  setBusy("document"+request.id);setError("");
  try{
   const {data,error}=await getSupabaseBrowserClient().storage.from("sybano-verification-docs").createSignedUrl(path,120);
   if(error||!data?.signedUrl)throw error||new Error("Document cannot be opened.");
   setDocumentLinks(old=>({...old,[request.id+path]:data.signedUrl}));
   window.open(data.signedUrl,"_blank","noopener,noreferrer");
  }catch(e){setError(e instanceof Error?e.message:"Cannot access private document")}
  finally{setBusy("")}
 }
 return <main className="syb-admin-console" style={{maxWidth:1160,margin:"0 auto",padding:"22px 16px 100px"}}>
  <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}>
   <div><small>SYBANO / TRUST & OPERATIONS</small><h1 style={{fontSize:26,margin:"6px 0"}}>Admin Dashboard</h1><p style={{margin:0,color:"#667085"}}>Protected approval queue for your connected Supabase marketplace.</p></div>
   <Link href="/account?tab=overview">Back to account</Link>
  </header>
  {!ready?<p role="status">Checking your staff permission…</p>:!allowed?
   <section style={{marginTop:20,border:"1px solid #e2e6e5",borderRadius:12,padding:22}}><LockKeyhole size={24}/><h2 style={{fontSize:19}}>Restricted SYBANO staff area</h2><p>Sign in with a staff-authorized account. For security, ordinary users cannot approve sellers, products or their own documents. Staff permissions are assigned by the project owner through trusted Supabase Auth app metadata.</p><Link href="/auth?next=%2Fadmin">Sign in</Link></section>:
   <>
    <div style={{display:"flex",gap:12,marginTop:20,flexWrap:"wrap",alignItems:"center"}}>
     {([{title:"Products awaiting review",value:data.products.length},{title:"KYC waiting",value:data.requests.length},{title:"Reports waiting",value:data.reports.length}] as const).map(x=><div key={x.title} style={{background:"#f4f8f5",border:"1px solid #e1e9e3",borderRadius:10,padding:16,minWidth:160}}><strong style={{fontSize:25,display:"block"}}>{x.value}</strong><small>{x.title}</small></div>)}
     <button type="button" onClick={()=>void load()} disabled={!!busy} style={{padding:10}}><RefreshCw size={15}/> Refresh</button>
    </div>
    <section style={{marginTop:24}}><h2 style={{fontSize:19}}><ShieldCheck size={19}/> Business verification</h2>
     {!data.requests.length?<p>No pending document reviews.</p>:data.requests.map(r=>{
      const c=companyById.get(r.company_id);
      return <article key={r.id} style={{background:"#fff",border:"1px solid #e1e7e3",borderRadius:9,padding:15,marginBottom:10}}>
       <strong>{c?.name||"Company "+r.company_id}</strong><p style={{margin:"5px 0"}}>{c?.country||""} · Registration: {c?.registration_number||"Not provided"} · {friendly(r.created_at)}</p>
       <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        {([{path:r.document_path,label:"Business document"},{path:r.tax_document_path,label:"Tax document"},{path:r.import_document_path,label:"Import document"}]).filter(x=>x.path).map(x=><button key={x.label} onClick={()=>void openDocument(r,x.path!)} disabled={!!busy} type="button"><FileText size={14}/>{x.label}</button>)}
       </div>
       <p style={{fontSize:12,color:"#667085"}}>Inspect the submitted original document before approving. This is a private 2-minute signed link.</p>
       <div style={{display:"flex",gap:9}}><button disabled={!!busy} onClick={()=>void review("business",r.id,"approved")}><CheckCircle2 size={15}/> Approve</button><button disabled={!!busy} onClick={()=>void review("business",r.id,"rejected")}><XCircle size={15}/> Reject</button></div>
      </article>
     })}</section>
    <section style={{marginTop:24}}><h2 style={{fontSize:19}}><Package size={19}/> Product moderation</h2>
     {!data.products.length?<p>No submitted products awaiting review.</p>:data.products.map(p=><article key={p.id} style={{background:"#fff",border:"1px solid #e1e7e3",borderRadius:9,padding:15,marginBottom:10}}>
      <strong>{p.title}</strong><p>{p.category} · {companyById.get(p.company_id)?.name||"Unknown supplier"} · {friendly(p.created_at)}</p>
      <p style={{fontSize:12,color:"#667085"}}>Product publishing requires a verified seller company.</p>
      <div style={{display:"flex",gap:9}}><button disabled={!!busy||companyById.get(p.company_id)?.verification_status!=="verified"} onClick={()=>void review("product",p.id,"published")}><CheckCircle2 size={15}/> Publish</button><button disabled={!!busy} onClick={()=>void review("product",p.id,"rejected")}><XCircle size={15}/> Reject</button></div>
     </article>)}</section>
    <section style={{marginTop:24}}><h2 style={{fontSize:19}}><ClipboardCheck size={19}/> User reports</h2>
     {!data.reports.length?<p>No unresolved reports.</p>:data.reports.map(r=><article key={r.id} style={{background:"#fff",border:"1px solid #e1e7e3",borderRadius:9,padding:15,marginBottom:10}}>
      <strong>{r.category}</strong><p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{r.details}</p>
      <div style={{display:"flex",gap:9}}>{(["under_review","resolved","closed"] as const).map(s=><button key={s} type="button" disabled={!!busy||r.status===s} onClick={()=>void review("report",r.id,s)}>{s.replace("_"," ")}</button>)}</div>
     </article>)}</section>
   </>}
  {error&&<p role="alert" style={{color:"#b42318",marginTop:15}}>{error}</p>}
  {notice&&<p role="status" style={{color:"#067647",marginTop:15}}>{notice}</p>}
 </main>;
}
