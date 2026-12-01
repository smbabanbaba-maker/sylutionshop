import {NextRequest,NextResponse} from "next/server";
import {getSupabaseServerClient} from "@/lib/supabase/server";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
  const origin=request.nextUrl.origin;
  const code=request.nextUrl.searchParams.get("code");
  const rawNext=request.nextUrl.searchParams.get("next")||"/";
  const next=rawNext==="/member"?"/":rawNext.startsWith("/")&&!rawNext.startsWith("//")?rawNext:"/";
  if(!code)return NextResponse.redirect(new URL("/auth?error=missing-code",origin));
  try{
    const supabase=await getSupabaseServerClient();
    const {error}=await supabase.auth.exchangeCodeForSession(code);
    if(error)throw error;
    return NextResponse.redirect(new URL(next,origin));
  }catch{
    return NextResponse.redirect(new URL("/auth?error=verification-failed",origin));
  }
}
