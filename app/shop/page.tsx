import type {Metadata} from "next";
import Link from "next/link";
import {ArrowLeft,Store} from "lucide-react";
import {SybanoMyShop} from "@/components/SybanoMyShop";
export const metadata:Metadata={title:"My Shop | SYBANO",description:"Manage and share your seller shop.",robots:{index:false,follow:false}};
export default function MyShopPage(){
 return <main className="syb-owner-shop-page">
  <header className="syb-owner-shop-nav"><Link href="/account?tab=overview" className="syb-owner-shop-back"><ArrowLeft size={18}/> Dashboard</Link><Link href="/" className="syb-owner-shop-brand"><Store size={18}/> SYBANO</Link></header>
  <SybanoMyShop/>
 </main>;
}
