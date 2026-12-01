import {Suspense} from "react";
import {SybanoRFQForm} from "@/components/SybanoRFQForm";
export const metadata={title:"Request a Quotation | SYBANO",robots:{index:false,follow:false}};
export default function RFQPage(){return <Suspense fallback={<main className="syb-rfq-page">Loading quotation request…</main>}><SybanoRFQForm/></Suspense>;}
