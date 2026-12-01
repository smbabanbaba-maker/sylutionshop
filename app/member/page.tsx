import {redirect} from "next/navigation";
export const dynamic="force-dynamic";
export const metadata={title:"SYBANO Marketplace",robots:{index:false,follow:false}};
export default function MemberPage(){
  // Legacy member landing page: take everyone straight to the marketplace.
  redirect("/");
}
