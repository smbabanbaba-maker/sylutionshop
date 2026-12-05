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
import "./styles/sybano-brand-final.css";
import "./styles/sybano-auth.css";
import "./styles/sybano-profile-pro.css";
import "./styles/sybano-neutral-premium.css";
import "./styles/sybano-shop-chat.css";
import "./styles/sybano-workspace-clean.css";
import "./styles/sybano-global-clarity.css";
import "./styles/sybano-real-commerce.css";
import "./styles/sybano-seller-preview.css";
import "./styles/sybano-colorful-upgrade.css";
import "./styles/sybano-freshdi-workspace.css";
import "./styles/sybano-buyer-report.css";
export const viewport: Viewport = {width:"device-width",initialScale:1,viewportFit:"cover"};
export const metadata: Metadata = {
  metadataBase: new URL("https://sybano.com"),
  title: {default:"SYBANO | Global B2B Marketplace",template:"%s | SYBANO"},
  description: "Discover real B2B suppliers, browse published wholesale products and request quotations through SYBANO.",
  applicationName:"SYBANO",
  icons:{icon:[{url:"/sybano-icon.webp",type:"image/webp"}],shortcut:"/sybano-icon.webp",apple:"/sybano-icon.webp"},
  appleWebApp:{title:"SYBANO",capable:true,statusBarStyle:"default"},
  openGraph:{title:"SYBANO | Global B2B Marketplace",description:"Explore wholesale sourcing opportunities with SYBANO.",type:"website",siteName:"SYBANO",url:"https://sybano.com",locale:"en_US"},
  twitter:{card:"summary_large_image",title:"SYBANO | Global B2B Marketplace",description:"Connect with global suppliers and explore wholesale products on SYBANO."},
  robots:{index:false,follow:false}
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<TradeNavigation mobile/></body></html>;
}
