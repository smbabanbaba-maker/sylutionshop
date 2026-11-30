import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
export async function middleware(request:NextRequest) {
  let response=NextResponse.next({request});
  const url=(process.env.NEXT_PUBLIC_SYBANO_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key=(process.env.NEXT_PUBLIC_SYBANO_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  if(!url || !key)return response;
  const supabase=createServerClient(url,key,{cookies:{
    getAll(){return request.cookies.getAll()},
    setAll(changes){
      changes.forEach(({name,value})=>request.cookies.set(name,value));
      response=NextResponse.next({request});
      changes.forEach(({name,value,options})=>response.cookies.set(name,value,options));
    }
  }});
  // Validate token claims with Supabase Auth; never trust client-side role claims.
  await supabase.auth.getClaims();
  return response;
}
export const config={matcher:["/auth/:path*","/member/:path*"]};
