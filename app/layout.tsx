import {TradeNavigation} from "@/components/TradeNavigation";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./styles/product.css";
import "./styles/dashboard.css";
import "./styles/brand.css";
import "./styles/workflows.css";
import "./styles/profile.css";
import "./styles/verification.css";
import "./styles/theme.css";
import "./styles/inquiry.css";
import "./styles/countries.css";
import "./styles/responsive.css";
import "./styles/catalog-home.css";
import "./styles/mobile-polish.css";
import "./styles/semantic-colors.css";
import "./styles/supplier-contact.css";
import "./styles/semantic-status.css";
import "./styles/app-wide-colors.css";
import "./styles/store-chat.css";
import "./styles/design-final-pass.css";
import "./styles/ultra-hd.css";
import "./styles/analytics-dashboard.css";
import "./styles/semantic-system.css";
import "./styles/responsive-final.css";
import "./styles/retail-red-theme.css";
import "./styles/status-meaning-final.css";
export const viewport: Viewport = {width:"device-width",initialScale:1,viewportFit:"cover"};
export const metadata: Metadata = {
  metadataBase: new URL("https://sylutionshop.vercel.app"),
  title: {default:"SYLUTION | Global B2B Marketplace",template:"%s | SYLUTION"},
  description: "Explore international wholesale products, compare suppliers and prepare sourcing requests in the SYLUTION B2B Marketplace demo.",
  applicationName:"SYLUTION",
  openGraph:{title:"SYLUTION | Global B2B Marketplace",description:"Explore wholesale sourcing opportunities with SYLUTION.",type:"website",siteName:"SYLUTION"},
  robots:{index:false,follow:false}
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<TradeNavigation mobile/></body></html>;
}
