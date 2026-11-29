"use client";
import {FormEvent,useState} from "react";
import Link from "next/link";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
export default function ResetPassword(){
 const [password,setPassword]=useState("");const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");const [error,setError]=useState("");
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setMessage("");setError("");
  try{
   if(password.length<8)throw new Error("Use at least 8 characters.");
   const sb=getSupabaseBrowserClient();
   const {data:{user}}=await sb.auth.getUser();
   if(!user)throw new Error("Password reset session not found. Request a new reset link.");
   const {error}=await sb.auth.updateUser({password});if(error)throw error;
   setMessage("Password changed successfully. You can now sign in.");
  }catch(e){setError(e instanceof Error?e.message:"Could not reset password");}finally{setBusy(false)}
 }
 return <main className="sybano-auth-page"><div className="sybano-auth-panel"><Link href="/"><img src="/sybano-logo.webp" width={215} height={65} alt="SYBANO"/></Link><h1>Choose a new password</h1>
 <form className="sybano-auth-form" onSubmit={submit}><label>New password<input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="sybano-auth-submit" type="submit" disabled={busy}>Update password</button></form>
 {error&&<p role="alert" className="sybano-auth-error">{error}</p>}{message&&<p role="status" className="sybano-auth-notice">{message}</p>}<Link href="/auth">Go to login</Link></div></main>
}
