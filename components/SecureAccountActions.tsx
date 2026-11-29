"use client";
import {useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
export function SecureAccountActions(){
 const router=useRouter();const [busy,setBusy]=useState(false);
 async function signOut(){setBusy(true);try{await getSupabaseBrowserClient().auth.signOut();router.replace("/auth");router.refresh();}finally{setBusy(false);}}
 return <div className="sybano-member-actions"><Link href="/">Browse marketplace</Link><button type="button" onClick={signOut} disabled={busy}>Sign out</button></div>
}
