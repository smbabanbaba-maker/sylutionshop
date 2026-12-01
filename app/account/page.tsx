import {Suspense} from "react";
import {TradeNavigation} from "@/components/TradeNavigation";
import {DemoAccountPage,DemoAccountMenu} from "@/components/DemoAccount";
export const metadata={title:"My Account",alternates:{canonical:"/account"},robots:{index:false,follow:false}};
export default function AccountPage(){return <>
 <header className="sy-account-header"><a href="/" className="sy-account-logo"><img className="sybano-account-logo" src="/sybano-logo.webp" width={200} height={57} alt="SYBANO Global B2B Marketplace"/></a><div className="trade-header-actions"><TradeNavigation/><DemoAccountMenu/></div></header>
 <Suspense fallback={<main className="sy-account-page">Loading your SYBANO workspace…</main>}><DemoAccountPage/></Suspense>
</>;}
