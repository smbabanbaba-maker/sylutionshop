"use client";
import {useEffect} from "react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";
export function SybanoStoreVisitTracker({companyId}:{companyId:string}){
 useEffect(()=>{
  let active=true;
  async function track(){
   try{
    const client=getSupabaseBrowserClient();
    const {data:{user}}=await client.auth.getUser();
    if(!active||!user)return;
    // The database only accepts verified, non-self seller visits for this account.
    await client.from("sybano_recent_sellers").upsert(
     {user_id:user.id,company_id:companyId,viewed_at:new Date().toISOString()},
     {onConflict:"user_id,company_id"}
    );
   }catch{
    // Reading a public seller profile must never fail because analytics is unavailable.
   }
  }
  void track();
  return()=>{active=false};
 },[companyId]);
 return null;
}
