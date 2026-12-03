import Link from "next/link";
import {House, LayoutDashboard, MessageSquare, UserRound} from "lucide-react";

// Keep primary navigation simple on mobile and desktop.
// My Shop remains available inside Seller Dashboard rather than in this main row.
const destinations = [
  {label: "Home", href: "/", Icon: House},
  {label: "Messages", href: "/account?tab=messages", Icon: MessageSquare},
  {label: "Dashboard", href: "/account?tab=overview", Icon: LayoutDashboard},
  {label: "Profile", href: "/account?tab=profile", Icon: UserRound},
];

export function TradeNavigation({mobile = false}: {mobile?: boolean}) {
  return (
    <nav className={mobile ? "trade-bottom-nav" : "trade-desktop-nav"} aria-label="Marketplace navigation">
      {destinations.map(({label, href, Icon}) => (
        <Link key={label} href={href}><Icon size={19} aria-hidden="true"/><span>{label}</span></Link>
      ))}
    </nav>
  );
}
