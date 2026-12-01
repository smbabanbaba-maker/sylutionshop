"use client";
import {FormEvent,Suspense,useEffect,useState} from "react";
import Link from "next/link";
import {useRouter,useSearchParams} from "next/navigation";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";

type Mode="login"|"register";
function AccountForm(){
  const params=useSearchParams();
  const router=useRouter();
  const [mode,setMode]=useState<Mode>(params.get("mode")==="register"?"register":"login");
  const [email,setEmail]=useState("");
  const [fullName,setFullName]=useState("");
  const [otp,setOtp]=useState("");
  const [otpSent,setOtpSent]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const requestedNext=params.get("next")||"/member";
  const next=requestedNext.startsWith("/")&&!requestedNext.startsWith("//")?requestedNext:"/member";

  useEffect(()=>{
    let active=true;
    try{
      const supabase=getSupabaseBrowserClient();
      void supabase.auth.getUser().then(({data:{user}})=>{
        if(active&&user)router.replace(next);
      });
    }catch{}
    return ()=>{active=false;};
  },[router,next]);

  function changeMode(newMode:Mode){
    setMode(newMode);setOtp("");setOtpSent(false);setError("");setNotice("");
  }
  function changeEmail(value:string){
    setEmail(value);
    if(otpSent){setOtp("");setOtpSent(false);setNotice("");}
  }

  async function sendCode(){
    const supabase=getSupabaseBrowserClient();
    if(mode==="register"&&fullName.trim().length<2)throw new Error("Enter your full name.");
    const {error:sendError}=await supabase.auth.signInWithOtp({
      email:email.trim().toLowerCase(),
      options:{
        shouldCreateUser:mode==="register",
        emailRedirectTo:window.location.origin+"/auth/callback?next="+encodeURIComponent(next),
        ...(mode==="register"?{data:{full_name:fullName.trim()}}:{})
      }
    });
    if(sendError)throw sendError;
    setOtpSent(true);
    setNotice("We requested a verification email. Enter the six-digit code from your inbox. If you received a link instead, the Supabase Magic Link template must be configured to include the OTP token.");
  }

  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(busy)return;
    setBusy(true);setError("");setNotice("");
    try{
      if(!otpSent){
        await sendCode();
      }else{
        if(!/^\d{6}$/.test(otp))throw new Error("Enter your six-digit email code.");
        const supabase=getSupabaseBrowserClient();
        const address=email.trim().toLowerCase();
        // Some existing Supabase accounts receive their sign-in OTP in the
        // recovery-token channel. First try the standard email OTP route;
        // if it is rejected, retry the *same code* as a recovery OTP.
        // Supabase validates both paths server-side against the token.
        const {error:emailError}=await supabase.auth.verifyOtp({
          email:address,
          token:otp,
          type:"email"
        });
        if(emailError){
          if(mode!=="login" || emailError.code!=="otp_expired")throw emailError;
          const {error:recoveryError}=await supabase.auth.verifyOtp({
            email:address,
            token:otp,
            type:"recovery"
          });
          if(recoveryError)throw recoveryError;
        }
        router.replace(next);
        router.refresh();
      }
    }catch(err){
      setError(err instanceof Error?err.message:"Authentication could not be completed.");
    }finally{
      setBusy(false);
    }
  }

  async function resend(){
    if(busy)return;
    setBusy(true);setError("");setNotice("");
    try{
      await sendCode();
      setOtp("");
    }catch(err){
      setError(err instanceof Error?err.message:"Could not resend the verification email.");
    }finally{
      setBusy(false);
    }
  }

  return <main className="sybano-auth-page"><div className="sybano-auth-panel">
    <Link href="/" className="sybano-auth-logo"><img src="/sybano-logo.webp" alt="SYBANO" width={215} height={65}/></Link>
    <span className="sybano-auth-eyebrow">SECURE EMAIL VERIFICATION</span>
    <h1>{otpSent?"Verify your email":mode==="register"?"Create your SYBANO account":"Welcome back"}</h1>
    <p>{otpSent?"Enter the 6-digit code sent to your email.":mode==="register"?"Register securely with a one-time email code.":"Sign in using a one-time email code. No password required."}</p>
    <form onSubmit={submit} className="sybano-auth-form">
      {mode==="register"&&!otpSent&&<label>Full name<input required minLength={2} maxLength={120} autoComplete="name" value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your full name"/></label>}
      <label>Email address<input required type="email" autoComplete="email" maxLength={254} readOnly={otpSent} value={email} onChange={e=>changeEmail(e.target.value)} placeholder="you@company.com"/></label>
      {otpSent&&<label>Six-digit verification code<input required type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="123456"/></label>}
      {error&&<p role="alert" className="sybano-auth-error">{error}</p>}
      {notice&&<p role="status" className="sybano-auth-notice">{notice}</p>}
      <button disabled={busy} type="submit" className="sybano-auth-submit">{busy?"Please wait…":otpSent?"Verify email OTP":"Send email OTP"}</button>
    </form>
    <div className="sybano-auth-links">
      {otpSent?<><button type="button" disabled={busy} onClick={()=>{setOtpSent(false);setOtp("");setError("");setNotice("");}}>Change email</button><button type="button" disabled={busy} onClick={resend}>Resend code</button></>:
       <button type="button" onClick={()=>changeMode(mode==="login"?"register":"login")}>{mode==="login"?"Create a new account":"Already registered? Sign in"}</button>}
    </div>
    <p className="sybano-auth-disclaimer">SYBANO uses Supabase email verification. Product publishing, RFQs and messaging are separate features and may not yet be live.</p>
  </div></main>;
}
export default function AuthPage(){
  return <Suspense fallback={<main className="sybano-auth-page">Loading secure login…</main>}><AccountForm/></Suspense>;
}
