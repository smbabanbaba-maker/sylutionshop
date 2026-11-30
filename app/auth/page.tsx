"use client";
import {FormEvent,Suspense,useEffect,useState} from "react";
import Link from "next/link";
import {useRouter,useSearchParams} from "next/navigation";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
type View="login"|"register"|"forgot"|"otp";
function AccountForm(){
  const params=useSearchParams(); const router=useRouter();
  const [mode,setMode]=useState<View>(params.get("mode")==="register"?"register":"login");
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [confirm,setConfirm]=useState(""); const [fullName,setFullName]=useState("");
  const [otp,setOtp]=useState(""); const [otpSent,setOtpSent]=useState(false);
  const [busy,setBusy]=useState(false); const [error,setError]=useState(""); const [notice,setNotice]=useState("");
  const requestedNext=params.get("next")||"/member";
  const next=requestedNext.startsWith("/")&&!requestedNext.startsWith("//")?requestedNext:"/member";
  useEffect(()=>{
    let active=true;
    try{
      const supabase=getSupabaseBrowserClient();
      void supabase.auth.getUser().then(({data:{user}})=>{if(active&&user)router.replace("/member")});
    }catch{}
    return()=>{active=false};
  },[router]);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); if(busy)return;setBusy(true);setError("");setNotice("");
    try{
      const supabase=getSupabaseBrowserClient();
      if(mode==="otp"){
        if(!otpSent){
          const {error}=await supabase.auth.signInWithOtp({email:email.trim(),options:{emailRedirectTo:window.location.origin+"/auth/callback?next="+encodeURIComponent(next)}});
          if(error)throw error;
          setOtpSent(true);
          setNotice("Check your email for your one-time code or sign-in link. The code must be enabled in your Supabase email template.");
        }else{
          if(!/^\\d{6}$/.test(otp))throw new Error("Enter the six-digit code sent to your email.");
          const {error}=await supabase.auth.verifyOtp({email:email.trim(),token:otp,type:"email"});
          if(error)throw error;
          router.replace(next);router.refresh();
        }
      }else if(mode==="forgot"){
        const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{
          redirectTo:window.location.origin+"/auth/callback?next=/auth/reset"
        });
        if(error)throw error;
        setNotice("If this email is registered, a reset link will be sent. Check your inbox.");
      }else if(mode==="register"){
        if(password.length<8)throw new Error("Use a password of at least 8 characters.");
        if(password!==confirm)throw new Error("The passwords do not match.");
        const {data,error}=await supabase.auth.signUp({
          email:email.trim(),password,
          options:{emailRedirectTo:window.location.origin+"/auth/callback?next=/member",
            data:{full_name:fullName.trim()}}
        });
        if(error)throw error;
        if(data.session){router.replace(next);router.refresh();}
        else setNotice("Check your email for a verification link to complete sign-up.");
      }else{
        const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
        if(error)throw error;
        router.replace(next);router.refresh();
      }
    }catch(err){setError(err instanceof Error?err.message:"Authentication could not be completed.");}
    finally{setBusy(false);}
  }
  function change(nextMode:View){setMode(nextMode);setError("");setNotice("");setPassword("");setConfirm("");setOtp("");setOtpSent(false);}
  return <main className="sybano-auth-page"><div className="sybano-auth-panel">
    <Link href="/" className="sybano-auth-logo"><img src="/sybano-logo.webp" alt="SYBANO" width={215} height={65}/></Link>
    <span className="sybano-auth-eyebrow">SECURE ACCOUNT</span>
    <h1>{mode==="register"?"Create your SYBANO account":mode==="forgot"?"Reset your password":mode==="otp"?"Sign in with email OTP":"Welcome back"}</h1>
    <p>{mode==="register"?"Join our global B2B marketplace.":mode==="forgot"?"Enter your email to receive a password-reset link.":mode==="otp"?"Receive a one-time code or secure sign-in link by email.":"Sign in with your email and password."}</p>
    <form onSubmit={submit} className="sybano-auth-form">
      {mode==="register"&&<label>Full name<input required minLength={2} maxLength={120} autoComplete="name" value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your full name"/></label>}
      <label>Email address<input required type="email" autoComplete="email" maxLength={254} value={email} onChange={e=>{setEmail(e.target.value);if(mode==="otp"&&otpSent){setOtpSent(false);setOtp("");setNotice("");}}} placeholder="you@company.com"/></label>
      {(mode==="login"||mode==="register")&&<label>Password<input required type="password" autoComplete={mode==="login"?"current-password":"new-password"} minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label>}
      {mode==="register"&&<label>Confirm password<input required type="password" autoComplete="new-password" minLength={8} value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>}
      {mode==="otp"&&otpSent&&<label>Six-digit email code<input required type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\\D/g,"").slice(0,6))} placeholder="123456"/></label>}
      {error&&<p role="alert" className="sybano-auth-error">{error}</p>}
      {notice&&<p role="status" className="sybano-auth-notice">{notice}</p>}
      <button disabled={busy} type="submit" className="sybano-auth-submit">{busy?"Please wait…":mode==="register"?"Create account":mode==="forgot"?"Send reset link":mode==="otp"?(otpSent?"Verify code":"Send email OTP"):"Log in"}</button>
    </form>
    <div className="sybano-auth-links">
      {mode==="login"?<><button type="button" onClick={()=>change("otp")}>Sign in with email OTP</button><button type="button" onClick={()=>change("forgot")}>Forgot password?</button><button type="button" onClick={()=>change("register")}>Create account</button></>:
       <><button type="button" onClick={()=>change("login")}>Back to login</button>{mode==="otp"&&otpSent&&<button type="button" onClick={()=>{setOtpSent(false);setOtp("");setNotice("");}}>Resend code</button>}</>}
    </div>
    <p className="sybano-auth-disclaimer">Your account uses Supabase authentication. Product publishing, business verification and trading operations remain limited until the secure database workflows are enabled.</p>
  </div></main>;
}
export default function AuthPage(){return <Suspense fallback={<main className="sybano-auth-page">Loading secure login…</main>}><AccountForm/></Suspense>}
