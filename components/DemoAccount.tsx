"use client";
import {DirectTradeNotice} from "@/components/DirectTradeNotice";
import {TradeWorkflow} from "@/components/TradeWorkflow";
import {SellerProducts} from "@/components/SellerProducts";
import {SafetyCenter} from "@/components/SafetyCenter";
import {ActivityCenter} from "@/components/ActivityCenter";
import {AccountAnalyticsDashboard} from "@/components/AccountAnalyticsDashboard";
import Link from "next/link";
import {createPortal} from "react-dom";
import {SupplierProductDrafts} from "@/components/SupplierProductDrafts";
import {SupplierInboxPreview} from "@/components/SupplierInboxPreview";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { UserRound, ChevronDown, LayoutDashboard, Search, MessageSquare, Send, ClipboardList, UsersRound, PenSquare, Heart, LockKeyhole, LogOut, Store, Settings, ShieldCheck, X, Mail, Building2, Package, Globe2, Menu, Bell, CheckCircle, ArrowRight, Trash2 } from "lucide-react";
import {products} from "@/lib/catalog";
import {responsiveImage,imageSrcSet} from "@/lib/image-quality";
import { CountryFlag, CountryField, getCountry } from "@/components/CountryFlag";
import {MessagesPreview,PostBuyingRequest,RequestManager} from "@/components/BuyerWorkflows";
import {BuyerProfileEditor} from "@/components/BuyerProfileEditor";
import {VerificationPanel} from "@/components/VerificationPanel";
import {SybanoProfileEditor} from "@/components/SybanoProfileEditor";
import {SybanoSellerProducts} from "@/components/SybanoSellerProducts";
import {SybanoSellerIncomingRFQs} from "@/components/SybanoSellerIncomingRFQs";
import {SybanoLiveBuyerRequests,SybanoLiveMessages,SybanoLiveContacts} from "@/components/SybanoLiveWorkflows";
import {SybanoLiveQuotations} from "@/components/SybanoLiveQuotations";
import {SybanoLiveSafety} from "@/components/SybanoLiveSafety";
import {SybanoLiveDashboard,SybanoLiveActivity} from "@/components/SybanoLiveDashboard";
import {SybanoBuyerInsights} from "@/components/SybanoBuyerInsights";
import {SybanoBuyerReviews} from "@/components/SybanoBuyerReviews";
import {SybanoBuyerHistory} from "@/components/SybanoBuyerHistory";
import {SybanoMyShop} from "@/components/SybanoMyShop";
import {SybanoLiveFavorites} from "@/components/SybanoLiveFavorites";
import {SybanoLiveMarketplace} from "@/components/SybanoLiveMarketplace";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";

type DemoProfile={name:string;email:string;company:string;country:string;role:"buyer"|"supplier";joined:string};
type Rfq={product?:string;company?:string;quantity?:number;unit?:string;destinationCountry?:string;createdAt?:string;email?:string};
const PROFILE_KEY="sylution_demo_profile";
const RFQ_KEY="sylution_demo_rfqs";
const SAVE_KEY="sylution_saved_products";
const sections=[
 {id:"overview",name:"Dashboard",Icon:LayoutDashboard},
 {id:"products",name:"Find products",Icon:Search},
 {id:"messages",name:"Messages",Icon:MessageSquare},
 {id:"post-rfq",name:"Post buying request",Icon:Send},
 {id:"requests",name:"My Requests",Icon:ClipboardList},
 {id:"contacts",name:"My contacts",Icon:UsersRound},
 {id:"reviews",name:"Manage Reviews",Icon:ShieldCheck},
 {id:"history",name:"Browsing History",Icon:Search},
 {id:"profile",name:"Profile",Icon:PenSquare},
 {id:"favorites",name:"Favorites",Icon:Heart},
 {id:"verification",name:"Verification",Icon:ShieldCheck},
 {id:"report",name:"Performance Report",Icon:LayoutDashboard},
 {id:"security",name:"Account security",Icon:LockKeyhole},
 {id:"my-products",name:"My Products",Icon:Package},
 {id:"shop",name:"My Shop",Icon:Store},
 {id:"quotations",name:"Quotations",Icon:ClipboardList},

 {id:"notifications",name:"Activity Center",Icon:Bell},
 {id:"safety",name:"Report & Safety",Icon:ShieldCheck},
 {id:"add-product",name:"Add Product",Icon:Package},
 {id:"incoming",name:"Incoming Requests",Icon:ClipboardList},
 {id:"supplier",name:"Seller Dashboard",Icon:Store},
] as const;
type Section=typeof sections[number]["id"];
function readProfile():DemoProfile|null{
 try{const raw=localStorage.getItem(PROFILE_KEY);return raw?JSON.parse(raw) as DemoProfile:null;}catch{return null}
}
function getRfqs():Rfq[]{try{return JSON.parse(localStorage.getItem(RFQ_KEY)||"[]") as Rfq[]}catch{return []}}
function getSaves():string[]{try{return JSON.parse(localStorage.getItem(SAVE_KEY)||"[]") as string[]}catch{return []}}
export function DemoAccountMenu(){
 const [profile,setProfile]=useState<DemoProfile|null>(null);
 const [accountEmail,setAccountEmail]=useState<string|null>(null);
 const [accountName,setAccountName]=useState("");
 const [accountAvatar,setAccountAvatar]=useState("");
 const [accountLogoFailed,setAccountLogoFailed]=useState(false);
 const [accountCountry,setAccountCountry]=useState("");
 const [accountVerifiedEmail,setAccountVerifiedEmail]=useState(false);
 const [accountPhoneSaved,setAccountPhoneSaved]=useState(false);
 const [accountType,setAccountType]=useState<"buyer"|"supplier">("buyer");
 const [accountBusinessStatus,setAccountBusinessStatus]=useState("unverified");
 const [verificationExpanded,setVerificationExpanded]=useState(false);
 const accountInitials=accountName.trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()||"").join("")||"SY";
 const [authLoading,setAuthLoading]=useState(true);
 const [menu,setMenu]=useState(false);
 const [modal,setModal]=useState<"login"|"register"|null>(null);
 const [name,setName]=useState("");
 const [email,setEmail]=useState("");
 const [company,setCompany]=useState("");
 const [country,setCountry]=useState("");
 const [role,setRole]=useState<"buyer"|"supplier">("buyer");
 const [error,setError]=useState("");
 useEffect(()=>{setProfile(readProfile());const sync=()=>setProfile(readProfile());window.addEventListener("sylution-profile-change",sync);return()=>window.removeEventListener("sylution-profile-change",sync)},[]);
 useEffect(()=>{
  let active=true;
  let unsubscribe=()=>{};
  try{
   const supabase=getSupabaseBrowserClient();
   const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{
    if(active){setAccountEmail(session?.user?.email??null);setAuthLoading(false);}
   });
   unsubscribe=()=>subscription.unsubscribe();
   void supabase.auth.getUser().then(({data:{user}})=>{
    if(active){setAccountEmail(user?.email??null);setAuthLoading(false);}
   }).catch(()=>{if(active)setAuthLoading(false)});
  }catch{setAuthLoading(false)}
  return()=>{active=false;unsubscribe()};
 },[]);
 useEffect(()=>{
  if(!accountEmail){setAccountName("");setAccountAvatar("");setAccountLogoFailed(false);setAccountCountry("");setAccountVerifiedEmail(false);setAccountPhoneSaved(false);setAccountType("buyer");setAccountBusinessStatus("unverified");setVerificationExpanded(false);return;}
  let active=true;
  const refresh=async()=>{
   try{
    const supabase=getSupabaseBrowserClient();
    const {data:{user}}=await supabase.auth.getUser();
    if(!user||!active)return;
    const {data}=await supabase.from("sybano_profiles").select("display_name,account_type,country,phone_national").eq("id",user.id).maybeSingle();
    if(active){
      setAccountName(String(data?.display_name||user.user_metadata?.full_name||"").trim());
      setAccountCountry(String(data?.country||""));
      setAccountType(data?.account_type==="seller"?"supplier":"buyer");
      setAccountVerifiedEmail(Boolean(user.email_confirmed_at));
      setAccountPhoneSaved(Boolean(String(data?.phone_national||"").trim()));
      const {data:companies}=await supabase.from("sybano_companies").select("logo_path,verification_status,id").eq("owner_id",user.id).order("created_at",{ascending:true}).limit(1);
      const path=typeof companies?.[0]?.logo_path==="string"?companies[0].logo_path:"";
      const status=companies?.[0]?.verification_status||"unverified";
      let resolvedStatus=status;
      if(companies?.[0]?.id&&status!=="verified"){
       const {data:requests}=await supabase.from("sybano_business_verification_requests").select("status").eq("company_id",companies[0].id).order("created_at",{ascending:false}).limit(1);
       if(requests?.[0]?.status==="pending")resolvedStatus="pending";
       else if(requests?.[0]?.status==="rejected")resolvedStatus="rejected";
      }
      if(active)setAccountBusinessStatus(resolvedStatus);
      if(active){setAccountAvatar(path?supabase.storage.from("sybano-company-media").getPublicUrl(path).data.publicUrl:"");setAccountLogoFailed(false);}


    }
   }catch{}
  };
  void refresh();
  window.addEventListener("sybano-account-profile-updated",refresh);
  return()=>{active=false;window.removeEventListener("sybano-account-profile-updated",refresh)};
 },[accountEmail]);
 function saveProfile(e:React.FormEvent){
  e.preventDefault();setError("");
  if(!name.trim()||!email.includes("@")){setError("Enter your name and a valid email address.");return}
  if(!getCountry(country)){setError("Select your real country or region before continuing.");return}
  const newProfile={name:name.trim(),email:email.trim().toLowerCase(),company:company.trim(),country,role,joined:new Date().toISOString()};
  try{localStorage.setItem(PROFILE_KEY,JSON.stringify(newProfile));setProfile(newProfile);window.dispatchEvent(new Event("sylution-profile-change"));setModal(null);setMenu(false)}catch{setError("Browser storage is unavailable.")}
 }
 function begin(mode:"login"|"register"){setModal(mode);setError("");setMenu(false);setName("");setEmail("");setCompany("");setCountry("");setRole("buyer")}
 function logout(){localStorage.removeItem(PROFILE_KEY);setProfile(null);setMenu(false);window.dispatchEvent(new Event("sylution-profile-change"))}
 async function secureLogout(){
  try{await getSupabaseBrowserClient().auth.signOut()}finally{setAccountEmail(null);setMenu(false);window.location.assign("/");}
 }
 return <div className="sy-account-wrap">
  {accountEmail?<><button className="sy-account-trigger syb-premium-trigger" type="button" onClick={()=>{setMenu(v=>!v);setVerificationExpanded(false)}} aria-expanded={menu} aria-label="Open SYBANO account menu">
    <span className="sy-avatar">{accountAvatar&&!accountLogoFailed?<img className="syb-account-avatar-img" src={accountAvatar} alt="Company logo" onError={()=>setAccountLogoFailed(true)}/>:<span className="syb-account-initials">{accountInitials}</span>}</span>
    <span className="sy-user-name">{accountName||"My Account"}</span>{accountCountry&&<CountryFlag country={accountCountry} compact/>}<ChevronDown size={15}/>
   </button>
   {menu&&<><button className="sy-account-backdrop" aria-label="Close account menu" onClick={()=>setMenu(false)}/><div className="sy-account-dropdown syb-premium-dropdown">
    <div className="sy-account-card syb-premium-member">
     <span className="sy-avatar sy-avatar-large">{accountAvatar&&!accountLogoFailed?<img className="syb-account-avatar-img" src={accountAvatar} alt="Company logo" onError={()=>setAccountLogoFailed(true)}/>:<span className="syb-account-initials">{accountInitials}</span>}</span>
     <div><strong>{accountName||"SYBANO Account"}</strong><span>{accountEmail}</span><small className={"syb-premium-member-status "+(accountBusinessStatus==="verified"?"is-confirmed":accountBusinessStatus==="pending"?"is-pending":"is-unverified")}><ShieldCheck size={13}/>{accountBusinessStatus==="verified"?"Verified business":accountBusinessStatus==="pending"?"Verification pending":"Business not verified"}</small></div>
    </div>
    <div className="syb-premium-verification">
     <button type="button" className="syb-premium-verification-toggle" aria-expanded={verificationExpanded} onClick={()=>setVerificationExpanded(v=>!v)}><span><ShieldCheck size={17}/> Verification Details</span><ChevronDown className={verificationExpanded?"rotated":""} size={16}/></button>
     {verificationExpanded&&<div className="syb-premium-verification-list">
      <div className="syb-premium-verification-item"><span className={accountVerifiedEmail?"is-done":"is-not-done"}>{accountVerifiedEmail?<CheckCircle size={17}/>:<X size={17}/>}</span><div><strong>Account email</strong><small>{accountVerifiedEmail?"Email confirmed":"Email not confirmed"}</small></div></div>
      <div className="syb-premium-verification-item"><span className={accountPhoneSaved?"is-done":"is-not-done"}>{accountPhoneSaved?<ShieldCheck size={17}/>:<X size={17}/>}</span><div><strong>Phone number</strong><small>{accountPhoneSaved?"Added to profile · Email login only":"Not added"}</small></div></div>
      <div className="syb-premium-verification-item"><span className={accountBusinessStatus==="verified"?"is-done":accountBusinessStatus==="pending"?"is-pending":"is-not-done"}>{accountBusinessStatus==="verified"?<CheckCircle size={17}/>:accountBusinessStatus==="pending"?<ShieldCheck size={17}/>:<X size={17}/>}</span><div><strong>Business documents</strong><small>{accountBusinessStatus==="verified"?"Approved by SYBANO":accountBusinessStatus==="pending"?"Awaiting review":"No approved business verification"}</small></div></div>
      <Link className="syb-premium-verification-link" href="/account?tab=verification" onClick={()=>setMenu(false)}>View verification center <ArrowRight size={14}/></Link>
     </div>}
    </div>
    <nav className="syb-premium-menu-nav" aria-label="Account navigation">
     <div className="syb-premium-menu-group">
      <div className="syb-premium-menu-heading"><LayoutDashboard size={14}/> Workspace</div>
      <div className="sy-menu-links syb-premium-menu-links">
       <Link href="/account?tab=overview" onClick={()=>setMenu(false)}><LayoutDashboard size={16}/> Dashboard</Link>
       <Link href="/account?tab=profile" onClick={()=>setMenu(false)}><UserRound size={16}/> My Profile</Link>
       <Link href="/account?tab=messages" onClick={()=>setMenu(false)}><MessageSquare size={16}/> Messages</Link>
       <Link href="/account?tab=notifications" onClick={()=>setMenu(false)}><Bell size={16}/> Activity Center</Link>
      </div>
     </div>
     <div className="syb-premium-menu-group">
      <div className="syb-premium-menu-heading"><Search size={14}/> Buyer Center</div>
      <div className="sy-menu-links syb-premium-menu-links">
       <Link href="/account?tab=products" onClick={()=>setMenu(false)}><Search size={16}/> Find Products</Link>
       <Link href="/account?tab=post-rfq" onClick={()=>setMenu(false)}><Send size={16}/> Post Buying Request</Link>
       <Link href="/account?tab=requests" onClick={()=>setMenu(false)}><ClipboardList size={16}/> My Requests</Link>
       <Link href="/account?tab=contacts" onClick={()=>setMenu(false)}><UsersRound size={16}/> My Contacts</Link>
       <Link href="/account?tab=reviews" onClick={()=>setMenu(false)}><ShieldCheck size={16}/> Manage Reviews</Link>
       <Link href="/account?tab=history" onClick={()=>setMenu(false)}><Search size={16}/> Browsing History</Link>
       <Link href="/account?tab=favorites" onClick={()=>setMenu(false)}><Heart size={16}/> Saved Products</Link>
       <Link href="/account?tab=quotations" onClick={()=>setMenu(false)}><ClipboardList size={16}/> Quotations</Link>
      </div>
     </div>
     {accountType==="supplier"&&<div className="syb-premium-menu-group">
      <div className="syb-premium-menu-heading"><Store size={14}/> Seller Center</div>
      <div className="sy-menu-links syb-premium-menu-links">
       <Link href="/account?tab=supplier" onClick={()=>setMenu(false)}><Store size={16}/> Seller Dashboard</Link>
       <Link href="/account?tab=add-product" onClick={()=>setMenu(false)}><Package size={16}/> Add Product</Link>
       <Link href="/account?tab=my-products" onClick={()=>setMenu(false)}><Package size={16}/> My Products</Link>
       <Link href="/shop" onClick={()=>setMenu(false)}><Store size={16}/> My Shop</Link>
       <Link href="/account?tab=incoming" onClick={()=>setMenu(false)}><ClipboardList size={16}/> Incoming Requests</Link>
      </div>
     </div>}
     <div className="syb-premium-menu-group">
      <div className="syb-premium-menu-heading"><Settings size={14}/> Trust &amp; Settings</div>
      <div className="sy-menu-links syb-premium-menu-links">
       <Link href="/account?tab=verification" onClick={()=>setMenu(false)}><ShieldCheck size={16}/> Verification</Link>
       <Link href="/account?tab=security" onClick={()=>setMenu(false)}><LockKeyhole size={16}/> Account Security</Link>
       <Link href="/account?tab=safety" onClick={()=>setMenu(false)}><ShieldCheck size={16}/> Report &amp; Safety</Link>
       <Link href="/account?tab=report" onClick={()=>setMenu(false)}><LayoutDashboard size={16}/> Reports</Link>
      </div>
     </div>
    </nav>
    <button className="sy-logout-action" type="button" onClick={secureLogout}><LogOut size={16}/> Sign out</button>
    </div></>}</>:authLoading?null:!profile?<div className="sy-auth-actions"><Link href="/auth" className="sybano-secure-login">Log in</Link><Link href="/auth?mode=register" className="sy-signup-action sybano-secure-signup">Sign up</Link><button onClick={()=>begin("login")}>Try demo</button></div>:
   <><button className="sy-account-trigger" onClick={()=>setMenu(v=>!v)} aria-expanded={menu} aria-label="Open account menu"><span className="sy-avatar"><UserRound size={18}/></span><span className="sy-user-name">{profile.name}</span><span className="sy-account-flag" title={"Account country: "+profile.country}><CountryFlag country={profile.country} compact/></span><ChevronDown size={15}/></button>
   {menu&&<><button className="sy-account-backdrop" aria-label="Close account menu" onClick={()=>setMenu(false)}/><div className="sy-account-dropdown">
    <div className="sy-account-card"><span className="sy-avatar sy-avatar-large"><UserRound size={23}/></span><div><strong>{profile.name}</strong><span>{profile.email} · <CountryFlag country={profile.country} compact/> {profile.country}</span><small><ShieldCheck size={12}/> Demo account · Not verified</small></div></div>
    <div className="sy-menu-links">{sections.filter(s=>profile.role==="supplier"||!["add-product","my-products","incoming","shop","supplier"].includes(s.id)).map(({id,name,Icon})=><Link key={id} onClick={()=>setMenu(false)} href={id==="shop"?"/shop":"/account?tab="+id}><Icon size={16}/>{name}</Link>)}</div>
    <button className="sy-logout-action" onClick={logout}><LogOut size={16}/> Sign out of demo</button>
   </div></>}</>}
  {modal&&createPortal(<div className="sy-auth-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(null)}}><form className="sy-auth-modal" onSubmit={saveProfile}>
    <button type="button" className="sy-close" onClick={()=>setModal(null)} aria-label="Close"><X size={18}/></button>
    <span className="sy-mini-overline">SYBANO ACCOUNT PREVIEW</span>
    <h2>{modal==="register"?"Create a demo account":"Explore a demo account"}</h2>
    <p>This is a browser-only preview. It does not create a real login or verify your identity.</p>
    <label>Full name<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label>
    <label>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com"/></label>
    <label>Company name<input value={company} onChange={e=>setCompany(e.target.value)} placeholder="Your business"/></label>
    <div className="sy-auth-pair"><label>Country<CountryField value={country} onChange={setCountry} required label="Your country"/></label><label>Account type<select value={role} onChange={e=>setRole(e.target.value as "buyer"|"supplier")}><option value="buyer">Buyer</option><option value="supplier">Supplier</option></select></label></div>
    {error&&<p className="sy-error" role="alert">{error}</p>}
    <button className="sy-green-action" type="submit">{modal==="register"?"Create demo account":"Continue in demo mode"} <ArrowRight size={16}/></button>
    <small>No passwords or real authentication are used in this prototype.</small>
   </form></div>,document.body)}
 </div>;
}
export function DemoAccountPage(){
 const router=useRouter();
 const searchParams=useSearchParams();
 const [profile,setProfile]=useState<DemoProfile|null>(null);
 const [dashboardLogo,setDashboardLogo]=useState("");
 const [dashboardLogoFailed,setDashboardLogoFailed]=useState(false);
 const [authenticated,setAuthenticated]=useState(false);
 const [checkingSession,setCheckingSession]=useState(true);
 const [section,setSection]=useState<Section>("overview");
 const [rfqs,setRfqs]=useState<Rfq[]>([]);
 const [saved,setSaved]=useState<string[]>([]);
 const [name,setName]=useState("");
 const [company,setCompany]=useState("");
 const [country,setCountry]=useState("");
 const [notice,setNotice]=useState("");
 const [range,setRange]=useState<7|30|90>(7);
 useEffect(()=>{
  if(authenticated)return;
  setRfqs(getRfqs());setSaved(getSaves());
  const sync=()=>{setRfqs(getRfqs());setSaved(getSaves())};
  window.addEventListener("sylution-shortlist-change",sync);window.addEventListener("sylution-rfq-change",sync);window.addEventListener("storage",sync);
  return()=>{window.removeEventListener("sylution-shortlist-change",sync);window.removeEventListener("sylution-rfq-change",sync);window.removeEventListener("storage",sync)};
 },[authenticated]);
 useEffect(()=>{
  let active=true;
  const load=async()=>{
   try{
    const supabase=getSupabaseBrowserClient();
    const {data:{user},error:authError}=await supabase.auth.getUser();
    if(!active)return;
    if(authError||!user){router.replace("/auth?next=/account"+(searchParams.get("tab")?"%3Ftab%3D"+encodeURIComponent(searchParams.get("tab")||""):""));return;}
    const {data,error:profileError}=await supabase.from("sybano_profiles")
      .select("display_name,country,account_type,created_at").eq("id",user.id).maybeSingle();
    if(!active)return;
    if(profileError)throw profileError;
    const fullName=String(data?.display_name||user.user_metadata?.full_name||user.email?.split("@")[0]||"SYBANO member").trim();
    const member:DemoProfile={
      name:fullName,email:user.email||"",company:"",country:String(data?.country||""),
      role:data?.account_type==="seller"?"supplier":"buyer",
      joined:String(data?.created_at||user.created_at||new Date().toISOString())
    };
    const {data:companies}=await supabase.from("sybano_companies").select("name,logo_path").eq("owner_id",user.id).order("created_at",{ascending:true}).limit(1);
    const logoPath=companies?.[0]?.logo_path||"";
    setDashboardLogo(logoPath?supabase.storage.from("sybano-company-media").getPublicUrl(logoPath).data.publicUrl:"");
    setDashboardLogoFailed(false);
    if(!active)return;
    member.company=String(companies?.[0]?.name||"");
    setProfile(member);setName(member.name);setCompany(member.company);setCountry(member.country);setAuthenticated(true);
   }catch(e){
    if(active)setNotice(e instanceof Error?e.message:"Could not load your SYBANO account.");
   }finally{if(active)setCheckingSession(false);}
  };
  void load();
  return()=>{active=false};
 // The login session is the source of identity; demo browser storage is not authentication.
 },[router]);
 useEffect(()=>{
  const active=searchParams.get("tab");
  if(active==="shop"&&profile?.role==="supplier"){router.replace("/shop");return;}
  if(active==="supplier")setSection("overview");
  else if(sections.some(s=>s.id===active))setSection(active as Section);
  else setSection("overview");
 },[searchParams,profile?.role,router]);
 useEffect(()=>{
  if(!authenticated)return;
  let alive=true;
  const refresh=async()=>{
   try{
    const supabase=getSupabaseBrowserClient();
    const {data:{user}}=await supabase.auth.getUser();
    if(!user||!alive)return;
    const {data:companies}=await supabase.from("sybano_companies").select("name,logo_path").eq("owner_id",user.id).order("created_at",{ascending:true}).limit(1);
    if(!alive)return;
    const company=companies?.[0];
    const path=company?.logo_path||"";
    setDashboardLogo(path?supabase.storage.from("sybano-company-media").getPublicUrl(path).data.publicUrl:"");
    setDashboardLogoFailed(false);
    if(company?.name)setProfile(prev=>prev?{...prev,company:company.name}:prev);
   }catch{}
  };
  window.addEventListener("sybano-account-profile-updated",refresh);
  return()=>{alive=false;window.removeEventListener("sybano-account-profile-updated",refresh)};
 },[authenticated]);
 function switchTo(id:Section){if(id==="shop"){router.push("/shop");return;}setSection(id==="supplier"?"overview":id);setNotice("");router.replace("/account?tab="+(id==="supplier"?"overview":id),{scroll:false})}
 function saveDetails(e:React.FormEvent){e.preventDefault();if(!profile)return;const next={...profile,name:name.trim(),company:company.trim(),country:country.trim()};localStorage.setItem(PROFILE_KEY,JSON.stringify(next));setProfile(next);window.dispatchEvent(new Event("sylution-profile-change"));setNotice("Demo profile updated in this browser.")}
 function deleteRfq(index:number){const next=rfqs.filter((_,i)=>i!==index);localStorage.setItem(RFQ_KEY,JSON.stringify(next));setRfqs(next)}
 function unsave(slug:string){const next=saved.filter(s=>s!==slug);localStorage.setItem(SAVE_KEY,JSON.stringify(next));setSaved(next);window.dispatchEvent(new Event("sylution-shortlist-change"))}
 const favoriteProducts=products.filter(p=>saved.includes(p.slug));
 const completeness=[!!profile?.name,!!profile?.email,!!profile?.company,!!profile?.country,!!profile?.role].filter(Boolean).length*20;
 const recentRfqs=rfqs.filter(r=>r.createdAt&&Date.now()-new Date(r.createdAt).getTime()<=range*86400000).length;
 if(checkingSession)return <main className="sy-account-page"><div className="sy-account-banner"><h1>Loading your SYBANO workspace…</h1></div></main>;
 if(!authenticated)return <main className="sy-account-page"><div className="sy-account-banner"><h1>Signing in to SYBANO…</h1><Link href="/auth?next=/account">Continue to login</Link>{notice&&<p role="alert">{notice}</p>}</div></main>;
 return <main className={"sy-account-page "+((section==="supplier"||profile?.role==="supplier")?"sy-supplier-theme":"sy-buyer-theme")+((section==="messages"||section==="incoming")?" sy-messages-page":"")+((["post-rfq","add-product","verification","security"].includes(section))?" sy-focus-page":"")}>
  <div className="sy-account-banner"><span className="sy-mini-overline">{profile?.role==="supplier"?"SYBANO SELLER WORKSPACE":"SYBANO BUYER WORKSPACE"}</span>{profile?.country&&<div className="sy-account-region"><CountryFlag country={profile.country} compact/><span>{profile.country} · Your registered region</span></div>}<h1>{profile?"Welcome back, "+profile.name:"Your SYBANO workspace"}</h1><p>Manage sourcing, saved products and business information from one place.</p><div className="sy-demo-alert"><ShieldCheck size={16}/> Your SYBANO account is connected to Supabase. Real business actions are saved to your account. Sample catalog items remain demonstrations and do not represent verified sellers.</div></div>
  {!profile&&section==="messages"?<MessagesPreview onFind={()=>router.push("/#products")} onRequest={()=>router.push("/#products")}/>:!profile&&section==="requests"?<RequestManager onCreate={()=>window.location.assign("/#products")}/>:!profile?<div className="sy-account-empty"><UserRound size={36}/><h2>Explore the SYBANO member dashboard</h2><p>Use the Log in or Sign up control above to create a local demo profile and unlock the preview.</p><Link href="/#products">Browse products <ArrowRight size={16}/></Link></div>:
  <div className="sy-account-layout">
   <nav className="sy-account-sidebar" aria-label="Account navigation"><div className="sy-account-identity"><span className="sy-avatar sy-avatar-large syb-sidebar-company-mark">{dashboardLogo&&!dashboardLogoFailed?<img className="syb-account-avatar-img" src={dashboardLogo} alt="Company logo" onError={()=>setDashboardLogoFailed(true)}/>:<span className="syb-account-initials">{profile.company.trim().split(/\s+/).slice(0,2).map(w=>w.charAt(0).toUpperCase()).join("")||profile.name.trim().slice(0,2).toUpperCase()||"SY"}</span>}</span><div><strong>{profile.name}</strong><small><CountryFlag country={profile.country} compact/> {profile.country} · {profile.company||"Member account"}</small></div></div><div className="sy-dashboard-side-brand"><span className="sy-side-mark">S</span><span><strong>SYBANO</strong><small>TRADE WORKSPACE</small></span></div><button className="sy-sidebar-primary" onClick={()=>switchTo(profile.role==="supplier"?"add-product":"post-rfq")}><span className="sy-plus-sign">＋</span> {profile.role==="supplier"?"Add Product":"Post Buying Request"}</button>{profile.role==="supplier"&&<Link className="sy-sidebar-shop-link" href="/shop"><Store size={18}/> Open My Shop <ArrowRight size={15}/></Link>}{sections.filter(s=>(profile.role==="supplier"||!["add-product","my-products","incoming","shop","supplier"].includes(s.id))&&s.id!=="shop"&&s.id!=="supplier").map(({id,name,Icon})=><button key={id} type="button" aria-current={section===id?"page":undefined} className={section===id?"active":""} onClick={()=>switchTo(id==="supplier"&&profile.role==="buyer"?"profile":id)}><Icon size={17} aria-hidden="true"/>{name}</button>)}</nav>
   <div className="sy-dashboard-content">
    <div className="sy-content-topline"><div><span className="sy-mini-overline">ACCOUNT / {section.toUpperCase().replace("-"," ")}</span><h2>{sections.find(s=>s.id===section)?.name}</h2></div><span className="sy-preview-tag">SYBANO · signed-in account</span></div>
    {section==="overview"&&<SybanoLiveDashboard role={profile.role}/>}
    {section==="products"&&<div><SybanoLiveMarketplace showEmpty/><div className="sy-panel sy-promo-panel"><h3>Sample catalog — demonstration only</h3><p>Sample listings are not verified businesses and do not create real orders or transactions.</p><Link href="/#products">Browse sample catalog <ArrowRight size={16}/></Link></div></div>}
    {section==="messages"&&<SybanoLiveMessages sellerMode={profile.role==="supplier"}/>}
    {section==="post-rfq"&&<PostBuyingRequest onSaved={()=>{setNotice("Buying request saved to your SYBANO account.");}}/>}
    {section==="requests"&&<SybanoLiveBuyerRequests onCreate={()=>switchTo("post-rfq")}/>}
    {section==="contacts"&&<SybanoLiveContacts/>}
    {section==="reviews"&&<SybanoBuyerReviews/>}
    {section==="history"&&<SybanoBuyerHistory/>}
    {section==="profile"&&<SybanoProfileEditor profile={profile} onUpdate={setProfile}/>}
    {section==="favorites"&&<div className="syb-live-favorites-page"><SybanoLiveFavorites/><div className="sy-panel"><h3>Saved demo catalog products <span className="sy-count">{favoriteProducts.length}</span></h3><p className="syb-live-note">Sample catalog favorites are saved only in this browser. Real verified-seller favorites above sync with your account.</p>{favoriteProducts.length?<div className="sy-fav-grid">{favoriteProducts.map(p=><div className="sy-fav-card" key={p.slug}><Link href={"/products/"+p.slug}><img src={responsiveImage(p.image,640)} srcSet={imageSrcSet(p.image,[320,640,960])} sizes="(max-width:720px) 46vw,22vw" alt="" loading="lazy" decoding="async"/><strong>{p.name}</strong><small><CountryFlag country={p.country} compact/> {p.country} · {p.price}</small></Link><button onClick={()=>unsave(p.slug)}>Remove from shortlist</button></div>)}</div>:<p className="sy-empty-msg">No sample catalog favorites yet.</p>}</div></div>}
    {section==="verification"&&<VerificationPanel country={profile.country} role={profile.role} onProfile={()=>switchTo("profile")}/>}
    {section==="report"&&(profile.role==="buyer"?<SybanoBuyerInsights/>:<SybanoLiveDashboard role={profile.role}/>)}
    {section==="security"&&<div className="sy-panel sy-promo-panel"><LockKeyhole size={29}/><h3>Account security</h3><p>Your SYBANO account uses secure email OTP authentication. Never share your verification code with anyone.</p><div className="sy-demo-alert">Your account session is managed securely. Seller approval and access to additional marketplace services require separate checks.</div></div>}
    {profile.role==="supplier"&&section==="my-products"&&<SybanoSellerProducts mode="list"/>}
    {profile.role==="supplier"&&section==="shop"&&<SybanoMyShop/>}
    {section==="quotations"&&<SybanoLiveQuotations sellerMode={profile.role==="supplier"}/>}

    {section==="safety"&&<SybanoLiveSafety/>}
    {section==="notifications"&&<SybanoLiveActivity/>}
    {profile.role==="supplier"&&section==="add-product"&&<SybanoSellerProducts mode="add"/>}
    {profile.role==="supplier"&&section==="incoming"&&<SybanoSellerIncomingRFQs/>}
    {section==="supplier"&&<SybanoLiveDashboard role={profile.role}/>}
   </div>
  </div>}
 </main>;
}
