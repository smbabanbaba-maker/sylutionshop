import {redirect} from "next/navigation";
import type {Metadata} from "next";
export const metadata:Metadata={title:"Explore real SYBANO products",robots:{index:false,follow:false}};
/* Historic sample-only product slugs are intentionally not public marketplace inventory. */
export default function LegacySampleProductPage(){redirect("/#products")}
