import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export async function GET(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)return NextResponse.json({application:"SYBANO",auth:"not-configured",database:"not-verified"},{status:503,headers:{"Cache-Control":"no-store"}});
 try {
  const response=await fetch(url.replace(/\/$/,"")+"/auth/v1/health",{
    headers:{"apikey":key},cache:"no-store",signal:AbortSignal.timeout(6500)
  });
  return NextResponse.json({application:"SYBANO",auth:response.ok?"reachable":"unavailable",database:"not-verified"},
   {status:response.ok?200:503,headers:{"Cache-Control":"no-store"}});
 }catch{
  return NextResponse.json({application:"SYBANO",auth:"unavailable",database:"not-verified"},{status:503,headers:{"Cache-Control":"no-store"}});
 }
}
