"use client";
import {useEffect,useMemo,useState} from "react";
import {ExternalLink,Package,Search,ShieldAlert} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";

type ResearchItem={id:string;title:string;category:string;source_url:string|null;origin_label:string;created_at:string};
export function SybanoSourcingResearch({externalSearch=""}:{externalSearch?:string}){
 const [items,setItems]=useState<ResearchItem[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [filter,setFilter]=useState("");
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const client=getSupabaseBrowserClient();
    const {data,error:dbError}=await client.from("sybano_sourcing_showcase")
      .select("id,title,category,source_url,origin_label,created_at")
      .eq("is_visible",true).order("created_at",{ascending:false}).limit(100);
    if(dbError)throw dbError;
    if(active)setItems((data||[]) as ResearchItem[]);
   }catch(e){if(active)setError(e instanceof Error?e.message:"Research previews are unavailable.")}
   finally{if(active)setLoading(false)}
  }
  void load();return()=>{active=false}
 },[]);
 const keyword=(externalSearch||filter).trim().toLowerCase();
 const filtered=useMemo(()=>items.filter(p=>(p.title+" "+p.category).toLowerCase().includes(keyword)),[items,keyword]);
 if(loading)return <section className="syb-research-showcase" aria-label="Research products"><p className="syb-research-state">Loading sourcing research…</p></section>;
 if(error)return <section className="syb-research-showcase" aria-label="Research products"><p className="syb-research-state" role="alert">Research previews cannot be loaded. Please try refreshing.</p></section>;
 if(!items.length)return null;
 return <section className="syb-research-showcase" id="sourcing-research" aria-label="Sourcing research - not yet for sale">
   <header className="syb-research-heading">
    <div><span className="syb-research-overline"><Search size={14}/> PRODUCT SOURCING RESEARCH</span>
      <h2>Explore product ideas <span>({items.length})</span></h2>
      <p>These are research references gathered for SYLUTION. They are <strong>not approved SYBANO listings</strong> and are not confirmed as stocked, priced, supplied or available for purchase.</p>
    </div>
    <span className="syb-research-notlive"><ShieldAlert size={15}/> Not for sale</span>
   </header>
   {!externalSearch&&<label className="syb-research-search"><Search size={17}/><input value={filter} onChange={e=>setFilter(e.target.value)} type="search" aria-label="Search sourcing research" placeholder="Search research ideas…"/></label>}
   {!filtered.length?<p className="syb-research-state">No research items match your search.</p>:<div className="syb-research-grid">
    {filtered.map(item=><article className="syb-research-card" key={item.id}>
      <div className="syb-research-placeholder"><Package size={32}/><span>Research · No verified photo</span></div>
      <div className="syb-research-card-body">
       <strong>{item.title}</strong>
       <small>{item.category}</small>
       <span className="syb-research-card-status">Research only · Availability unconfirmed</span>
       <span className="syb-research-no-price">Price not verified</span>
       {item.source_url?.startsWith("https://")?<a href={item.source_url} target="_blank" rel="noopener noreferrer nofollow" aria-label={"View third-party research source for "+item.title}>Research source <ExternalLink size={13}/></a>:<small>Research source not available</small>}
      </div>
    </article>)}
   </div>}
   <p className="syb-research-disclaimer"><ShieldAlert size={15}/> Source links point to third-party marketplaces and may show different vendors, prices or specifications. No purchase, RFQ or seller-verification claims are made for these research entries.</p>
  </section>;
}
