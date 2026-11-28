import { notFound } from "next/navigation";
import type {Metadata} from "next";
import { ProductDetail } from "@/components/Marketplace";
import { getProduct, products } from "@/lib/catalog";
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params;
 const product=getProduct(slug);
 if(!product)return {title:"Product Not Found"};
 const title=product.name;
 const description=product.description.slice(0,155);
 const canonical="/products/"+encodeURIComponent(slug);
 return {title,description,alternates:{canonical},openGraph:{title:title+" | SYBANO",description,url:"https://sybano.com"+canonical,type:"website"}};
}
export function generateStaticParams(){return products.map(p=>({slug:p.slug}));}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const product=getProduct(slug);if(!product)notFound();return <ProductDetail product={product}/>;}
