import {redirect} from "next/navigation";
import {getSupabaseServerClient} from "@/lib/supabase/server";
import {SecureAccountActions} from "@/components/SecureAccountActions";
export const dynamic="force-dynamic";
export const metadata={title:"Secure Member Account",robots:{index:false,follow:false}};
export default async function MemberPage(){
 const supabase=await getSupabaseServerClient();
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)redirect("/auth?next=/member");
 return <main className="sybano-auth-page"><section className="sybano-member-panel">
   <img src="/sybano-logo.webp" width={225} height={64} alt="SYBANO"/>
   <span className="sybano-auth-eyebrow">AUTHENTICATED ACCOUNT</span>
   <h1>Welcome to SYBANO</h1>
   <p>Your email: <strong>{user.email}</strong></p>
   <p className="sybano-member-status">Signed in securely with Supabase Auth.</p>
   <p className="sybano-auth-disclaimer">Account authentication is connected. This page does not claim seller approval, product publishing, real messages, or orders. Those features must be enabled only after database RLS and end-to-end tests.</p>
   <SecureAccountActions/>
 </section></main>;
}
