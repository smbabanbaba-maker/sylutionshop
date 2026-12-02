"use client";
import Link from "next/link";
import {useState} from "react";
import {ArrowRight,Building2,Globe2,MessageSquare,Package,Search,ShieldCheck,Store} from "lucide-react";
import {DemoAccountMenu} from "@/components/DemoAccount";
import {SybanoLiveMarketplace} from "@/components/SybanoLiveMarketplace";
import {SybanoSourcingResearch} from "@/components/SybanoSourcingResearch";

export function SybanoRealHome(){
 const [search,setSearch]=useState("");
 return <div className="syb-real-home" id="home-top">
  <header className="syb-real-home-header">
   <Link href="/" aria-label="SYBANO home" className="syb-real-home-logo"><img src="/sybano-logo.webp" width={170} height={48} alt="SYBANO global B2B marketplace"/></Link>
   <nav aria-label="Marketplace navigation"><a href="#products">Products</a><a href="#suppliers">Suppliers</a><Link href="/account?tab=post-rfq">Post Buying Request</Link></nav>
   <div className="syb-real-home-account"><DemoAccountMenu/></div>
  </header>
  <main>
   <section className="syb-real-home-hero">
    <div className="syb-real-home-hero-main">
     <span className="syb-real-home-eyebrow"><Globe2 size={16}/> GLOBAL BUSINESS-TO-BUSINESS MARKETPLACE</span>
     <h1>Find real suppliers.<br/>Grow your business worldwide.</h1>
     <p>Explore real product types from external markets, compare available retailer information and discover approved SYBANO sellers. Research references are not offers from SYLUTION.</p>
     <form onSubmit={e=>{e.preventDefault();document.getElementById("products")?.scrollIntoView({behavior:"smooth"})}} className="syb-real-home-search" role="search">
      <Search size={21}/>
      <input type="search" aria-label="Search real products and suppliers" placeholder="Search products or suppliers" value={search} onChange={e=>setSearch(e.target.value)}/>
      <button type="submit">Search</button>
     </form>
     <div className="syb-real-home-hero-links"><Link href="/account?tab=post-rfq"><Package size={17}/> Post Buying Request</Link><Link href="/shop"><Store size={17}/> My Shop</Link></div>
    </div>
    <div className="syb-real-home-benefits" aria-label="How SYBANO trade works">
     <div><ShieldCheck size={22}/><strong>Clear verification</strong><span>Know whether a business is approved.</span></div>
     <div><MessageSquare size={22}/><strong>Direct communication</strong><span>Talk to sellers using your account.</span></div>
     <div><Building2 size={22}/><strong>Your own seller shop</strong><span>Share your shop link with buyers.</span></div>
    </div>
   </section>
   <div className="syb-real-home-quick"><span>Explore SYBANO</span><a href="#products"><Package size={16}/> Real Products</a><a href="#suppliers"><Building2 size={16}/> Suppliers</a><Link href="/account?tab=favorites">My Favorites</Link><Link href="/account?tab=requests">Buying Requests</Link></div>
   <section className="syb-real-home-listings" id="products">
    <SybanoSourcingResearch externalSearch={search}/>
    <SybanoLiveMarketplace showEmpty externalSearch={search}/>
   </section>
   <section className="syb-real-home-bottom" id="sell-on-sybano">
    <div><h2>Sell worldwide with your own SYBANO store</h2><p>Create your business profile, upload products, and share one public shop link. Your verification status is displayed accurately.</p></div>
    <Link href="/shop">Open My Shop <ArrowRight size={17}/></Link>
   </section>
   <section className="syb-real-home-help"><h2>How SYBANO works</h2><p>Sellers create shops and submit products for review. Buyers discover published products, save favorites, send messages to verified sellers, and request quotations. Listings appear only when actual sellers publish products.</p><Link href="/account?tab=messages">Open Messages <ArrowRight size={15}/></Link></section>
  </main>
  <footer className="syb-real-home-footer"><strong>SYBANO</strong><span>Global B2B Marketplace</span><span>Real businesses · Real published listings</span></footer>
 </div>;
}
