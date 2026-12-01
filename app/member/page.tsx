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
   <p className="sybano-member-status">You are securely signed in to your SYBANO account.</p>
   <p className="sybano-auth-disclaimer">Your SYBANO account is active. Marketplace services and seller features are available as they are enabled for your account.</p>
   <SecureAccountActions/>
 </section></main>;
}
