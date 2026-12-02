import {redirect} from "next/navigation";
import type {Metadata} from "next";
export const metadata:Metadata={title:"Find verified SYBANO suppliers",robots:{index:false,follow:false}};
/* Legacy supplier slugs refer to demonstration catalog data, not registered companies. */
export default function LegacySampleSupplierPage(){redirect("/#suppliers")}
