import Link from "next/link";
import { redirect } from "next/navigation";
import { Settings, Store, Palette, ShieldCheck, Plug, ExternalLink, ChevronRight, Utensils, Megaphone, Coins, CreditCard, Database } from "lucide-react";
import { verifyAdmin } from "@/app/lib/admin-auth";
import { serviceConfiguration } from "@/app/data/service";
import { squareConfigurationState } from "@/app/lib/square/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import ThemeToggle from "@/app/components/theme-toggle";

export const dynamic = "force-dynamic";

const links = [
  { href: "/admin/shop", title: "Shop hours", description: "Opening hours and closures", icon: Store },
  { href: "/admin/menu", title: "Menu availability", description: "Available and sold-out items", icon: Utensils },
  { href: "/admin/promotions", title: "Offers", description: "Weekly deals and banners", icon: Megaphone },
  { href: "/admin/customers/loyalty-audit", title: "Drip Points audit", description: "Review loyalty records", icon: Coins },
];

export default async function AdminSettingsPage() {
  const auth = await verifyAdmin();
  if (!auth.ok) redirect("/admin/login?return=/admin/settings");
  const square = squareConfigurationState();
  return (
    <main className="admin-main nb-dashboard nb-settings-refresh" aria-labelledby="settings-title">
      <header className="nb-settings-header">
        <span className="nb-dashboard-heading-icon"><Settings size={25} aria-hidden="true"/></span>
        <div><h1 id="settings-title">Settings</h1><p>Business, appearance and integrations.</p></div>
        <Link href="/" target="_blank" rel="noopener noreferrer" className={buttonVariants({variant:"outline",className:"nb-settings-website min-h-10"})}>View website <ExternalLink aria-hidden="true"/></Link>
      </header>
      <div className="nb-settings-grid">
        <Card className="nb-settings-card">
          <CardHeader><CardTitle className="nb-settings-card-title"><Store aria-hidden="true"/>Business information</CardTitle></CardHeader>
          <CardContent><dl className="nb-settings-details">
            <div><dt>Business name</dt><dd>{serviceConfiguration.locationName}</dd></div>
            <div><dt>Pickup location</dt><dd>{serviceConfiguration.mapUrl ? <a href={serviceConfiguration.mapUrl} target="_blank" rel="noopener noreferrer">View on Google Maps <ExternalLink size={14} aria-hidden="true"/></a> : serviceConfiguration.address}</dd></div>
            <div><dt>Timezone</dt><dd>Australia/Sydney</dd></div>
            <div><dt>Currency</dt><dd>AUD ($)</dd></div>
            <div><dt>Order type</dt><dd>Pickup</dd></div>
          </dl><p className="nb-settings-note">Business information is configured by the website administrator.</p></CardContent>
        </Card>
        <Card className="nb-settings-card">
          <CardHeader><CardTitle className="nb-settings-card-title"><Palette aria-hidden="true"/>Appearance</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="nb-settings-row"><div><strong>Theme</strong><p>Choose Light or Dark mode.</p></div><ThemeToggle showLabel className="nb-settings-theme-button"/></div>
            <div className="nb-settings-theme-preview" aria-hidden="true"><div data-mode="light"><span/><i/><i/></div><div data-mode="dark"><span/><i/><i/></div></div>
            <p className="nb-settings-note">Your preference is saved in this browser and shared with the customer website.</p>
          </CardContent>
        </Card>
        <Card className="nb-settings-card">
          <CardHeader><CardTitle className="nb-settings-card-title"><ShieldCheck aria-hidden="true"/>Account</CardTitle></CardHeader>
          <CardContent><dl className="nb-settings-details"><div><dt>Signed in as</dt><dd>{auth.user.email ?? "Email unavailable"}</dd></div><div><dt>Access</dt><dd>Administrator</dd></div></dl><p className="nb-settings-note">Account and team permissions cannot be edited here.</p></CardContent>
        </Card>
        <Card className="nb-settings-card">
          <CardHeader><CardTitle className="nb-settings-card-title"><Plug aria-hidden="true"/>Integrations</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="nb-settings-integration"><CreditCard size={21} aria-hidden="true"/><div><strong>Square</strong><p>Orders, payments and loyalty · {square.environment}</p></div><Badge variant="outline">{square.configured?"Configured":"Setup required"}</Badge></div>
            <div className="nb-settings-integration"><Database size={21} aria-hidden="true"/><div><strong>Supabase</strong><p>Accounts and database</p></div><Badge variant="outline">Configured</Badge></div>
            <p className="nb-settings-note">Configuration only — not a live service health check. Credentials are never displayed.</p>
          </CardContent>
        </Card>
        <Card className="nb-settings-card nb-settings-wide">
          <CardHeader><CardTitle className="nb-settings-card-title"><Settings aria-hidden="true"/>Manage your business</CardTitle></CardHeader>
          <CardContent className="nb-settings-links">
            {links.map(({href,title,description,icon:Icon})=><Link key={href} href={href} className="nb-settings-link"><span className="nb-dashboard-action-icon"><Icon size={22} aria-hidden="true"/></span><div><strong>{title}</strong><p>{description}</p></div><ChevronRight size={18} aria-hidden="true"/></Link>)}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
