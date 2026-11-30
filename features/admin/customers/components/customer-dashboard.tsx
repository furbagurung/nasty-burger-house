"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, UsersRound, Monitor, Store, Link2 } from "lucide-react";
import type { AdminCustomer } from "@/app/lib/admin-customers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminMetricCard } from "@/components/admin/shared/admin-metric-card";
import AdminOfferTip from "@/app/components/admin-offer-tip";
import CustomerDataTable from "./customer-data-table";

type Filter = "all" | "website" | "square" | "both";

export default function AdminCustomerDashboard({
  customers,
}: {
  customers: AdminCustomer[];
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const websiteCount = customers.filter(
    (customer) => customer.websiteAccount,
  ).length;
  const squareCount = customers.filter((customer) =>
    Boolean(customer.squareCustomerId),
  ).length;
  const bothCount = customers.filter(
    (customer) => customer.source === "both",
  ).length;

  const visibleCustomers = useMemo(() => {
    const search = query.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "website" && customer.websiteAccount) ||
        (filter === "square" && Boolean(customer.squareCustomerId)) ||
        (filter === "both" && customer.source === "both");

      if (!matchesFilter) return false;
      if (!search) return true;

      return [
        customer.name,
        customer.email,
        customer.phone,
        customer.squareCustomerId ?? "",
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(search));
    });
  }, [customers, filter, query]);

  return (
    <main className="admin-main admin-customer-main nb-dashboard nb-customers-refresh">
      <section
        className="admin-customer-toolbar"
        aria-label="Customer directory controls"
      >
        <div className="admin-customer-toolbar__intro flex items-center gap-3"><span className="nb-dashboard-heading-icon"><UsersRound size={24} aria-hidden="true"/></span><div><h1 className="text-xl font-bold">Customers</h1><p className="flex items-center gap-1">Customer directory <AdminOfferTip text="Website and Square records. Linked customers belong to both sources; totals overlap."/></p></div></div>
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
          <Link href="/admin/customers/loyalty-audit"
            className="inline-flex min-h-8 items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            Audit Drip Points <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <Label className="admin-customer-search" htmlFor="admin-customer-search">
          <span className="sr-only">Search customers</span>
          <Search size={18} aria-hidden="true" />
          <Input
            id="admin-customer-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, email or phone"
            autoComplete="off"
          />
        </Label>
      </section>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Customer directory summary">
        <AdminMetricCard label="Customers" value={customers.length} icon={<UsersRound size={20}/>} tone="brand"/>
        <AdminMetricCard label="Website" value={websiteCount} icon={<Monitor size={20}/>}/>
        <AdminMetricCard label="Square" value={squareCount} icon={<Store size={20}/>}/>
        <AdminMetricCard label="Linked accounts" value={bothCount} icon={<Link2 size={20}/>}/>
      </section>
      <div className="admin-filter-bar" role="group" aria-label="Customer filters">
        {([
          ["all", `All (${customers.length})`],
          ["website", `Website (${websiteCount})`],
          ["square", `Square (${squareCount})`],
          ["both", `Linked (${bothCount})`],
        ] as Array<[Filter, string]>).map(([value, label]) => (
          <Button
            variant={filter === value ? "default" : "outline"}
            className={filter === value ? "is-active" : ""}
            type="button"
            key={value}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {label}
          </Button>
        ))}
      </div>

      <CustomerDataTable key={`${filter}:${query.trim().toLowerCase()}`} data={visibleCustomers} />
    </main>
  );
}
