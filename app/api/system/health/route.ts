import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export async function GET(){
 const url=process.env.NEXT_PUBLIC_SYBANO_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SYBANO_SUPABASE_PUBLISHABLE_KEY;
 const headers={"Cache-Control":"no-store"};
 if(!url||!key)return NextResponse.json({application:"SYBANO",auth:"not-configured",database:"not-configured"},{status:503,headers});
 const base=url.replace(/\/$/,"");
 try{
  const [auth,db]=await Promise.all([
   fetch(base+"/auth/v1/health",{headers:{apikey:key},cache:"no-store",signal:AbortSignal.timeout(6500)}),
   fetch(base+"/rest/v1/sybano_products?select=id&limit=1",{headers:{apikey:key,Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(6500)})
  ]);
  const healthy=auth.ok&&db.ok;
  return NextResponse.json({application:"SYBANO",auth:auth.ok?"reachable":"unavailable",database:db.ok?"reachable":"unavailable"},{status:healthy?200:503,headers});
 }catch{return NextResponse.json({application:"SYBANO",auth:"unavailable",database:"unavailable"},{status:503,headers})}
}
