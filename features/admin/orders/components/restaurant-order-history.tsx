"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search, ShoppingBag, ChevronRight, Store, Monitor, ReceiptText, UserRound } from "lucide-react";
import type {
  RestaurantOrder,
  RestaurantOrderPage,
} from "@/app/lib/admin-square-order-history";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdminMetricCard } from "@/components/admin/shared/admin-metric-card";
import AdminOfferTip from "@/app/components/admin-offer-tip";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AdminTablePagination, DEFAULT_ADMIN_PAGE_SIZE,
  type AdminPageSize,
} from "@/components/admin/shared/admin-table-pagination";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

type Channel = "all" | "website" | "square";
type Status = "all" | "Completed" | "Cancelled";

function filterOrders(
  orders: RestaurantOrder[], term: string, channel: Channel, status: Status,
) {
  const search = term.trim().toLowerCase();
  return orders.filter((order) =>
    (channel === "all" ||
      (channel === "website" ? order.channel === "Website" : order.channel === "Square / POS")) &&
    (status === "all" || order.status === status) &&
    (!search || [
      order.id, order.reference, order.customerName,
      order.channel, ...order.items.map((item) => item.name),
    ].some((value) => value.toLowerCase().includes(search))),
  );
}

function dateTime(value: string) {
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return "—";
  return new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Sydney",
    day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit",
  }).format(new Date(time));
}

function money(amount: number, currency: string) {
  return new Intl.NumberFormat("en-AU", {
    style: "currency", currency, maximumFractionDigits: 2,
  }).format(amount);
}

function StatusTag({ order }: { order: RestaurantOrder }) {
  return (
    <Badge
      variant="secondary"
      className={order.status === "Completed"
        ? "admin-history-status is-completed" : "admin-history-status is-cancelled"}
    >
      {order.status}
    </Badge>
  );
}

export default function RestaurantOrderHistory({
  initial,
  customerId,
}: {
  initial: RestaurantOrderPage;
  customerId?: string;
}) {
  const [orders, setOrders] = useState(initial.orders);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [channel, setChannel] = useState<Channel>("all");
  const [status, setStatus] = useState<Status>("all");
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState<AdminPageSize>(DEFAULT_ADMIN_PAGE_SIZE);
  const fetchBusy = useRef(false);
  const [selected,setSelected]=useState<RestaurantOrder|null>(null);
  const completed=orders.filter(order=>order.status==="Completed");
  const currency=completed[0]?.currency ?? "AUD";
  const singleCurrency=completed.every(order=>order.currency===currency);
  const loadedTotal=completed.reduce((sum,order)=>sum+order.amount,0);

  const visible = useMemo(
    () => filterOrders(orders, search, channel, status),
    [orders, search, channel, status],
  );
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(pageIndex, pageCount - 1);
  const pageOrders = visible.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  async function goToPage(nextPage: number) {
    if (nextPage < 0 || loading) return;
    if (nextPage * pageSize < visible.length) {
      setPageIndex(nextPage);
      return;
    }
    if (!cursor || fetchBusy.current) return;

    fetchBusy.current = true;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ cursor });
      if (customerId) params.set("customer", customerId);
      const response = await fetch(`/api/admin/order-history?${params.toString()}`, {
        cache: "no-store",
      });
      const body = (await response.json()) as {
        ok?: boolean;
        orders?: RestaurantOrder[];
        nextCursor?: string | null;
        error?: string;
      };
      if (!response.ok || !body.ok || !Array.isArray(body.orders)) {
        throw new Error(body.error || "Could not load more orders.");
      }

      const ids = new Set(orders.map((order) => order.id));
      const combined = [...orders, ...body.orders.filter((order) => !ids.has(order.id))];
      const matching = filterOrders(combined, search, channel, status);
      setOrders(combined);
      setCursor(body.nextCursor ?? null);
      if (nextPage * pageSize < matching.length) {
        setPageIndex(nextPage);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load more orders.");
    } finally {
      fetchBusy.current = false;
      setLoading(false);
    }
  }


  return (
    <main className="admin-main admin-history-main nb-dashboard nb-orders-refresh">
      <section className="admin-history-heading">
        <div className="flex min-w-0 items-center gap-3"><span className="nb-dashboard-heading-icon"><ShoppingBag size={24} aria-hidden="true"/></span><div><h1 className="text-xl font-bold">Orders</h1><p className="flex items-center gap-1">Website and POS history <AdminOfferTip text="Read-only Square history. Search and filters cover loaded orders; Next loads older records."/></p></div></div>
        {customerId && (
          <Button variant="outline" render={<Link href="/admin/orders" />}>
            All orders
          </Button>
        )}
      </section>

      {customerId && (
        <p className="admin-history-customer-note">
          Square-linked purchases only. Some sales have no customer ID.
        </p>
      )}

      <section aria-label="Loaded order summary" className="space-y-2">
        <p className="flex items-center gap-1 text-sm text-muted-foreground">Loaded orders <AdminOfferTip text="These cards summarize loaded records, not all sales for today. Totals include completed orders only."/></p>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <AdminMetricCard label="Completed orders" value={completed.length} icon={<ShoppingBag size={20}/>} tone="brand"/>
          <AdminMetricCard label="Completed total" value={singleCurrency?money(loadedTotal,currency):"Multiple currencies"} icon={<ReceiptText size={20}/>}/>
          <AdminMetricCard label="Website orders" value={completed.filter(o=>o.channel==="Website").length} icon={<Monitor size={20}/>}/>
          <AdminMetricCard label="POS orders" value={completed.filter(o=>o.channel==="Square / POS").length} icon={<Store size={20}/>}/>
        </div>
      </section>
      <section className="admin-history-toolbar" aria-label="Order history filters">
        <label className="admin-history-search">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">Search loaded orders</span>
          <Input
            type="search"
            placeholder="Search orders, customers, items"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPageIndex(0); }}
            autoComplete="off"
          />
        </label>
        <Select value={channel} onValueChange={(value) => {
          if (value === "all" || value === "website" || value === "square") {
            setChannel(value);
            setPageIndex(0);
          }
        }}>
<SelectTrigger aria-label="Filter by sales channel"><SelectValue>{channel === "all" ? "All channels" : channel === "website" ? "Website" : "Square / POS"}</SelectValue></SelectTrigger>
          <SelectContent side="bottom" alignItemWithTrigger={false}>
            <SelectItem value="all">All channels</SelectItem>
            <SelectItem value="website">Website</SelectItem>
            <SelectItem value="square">Square / POS</SelectItem>
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(value) => {
          if (value === "all" || value === "Completed" || value === "Cancelled") {
            setStatus(value);
            setPageIndex(0);
          }
        }}>
          <SelectTrigger aria-label="Filter by status"><SelectValue>{status === "all" ? "All statuses" : status}</SelectValue></SelectTrigger>
          <SelectContent side="bottom" alignItemWithTrigger={false}>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="Completed">Completed</SelectItem>
            <SelectItem value="Cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </section>

      <div className="admin-history-count" role="status">
        {visible.length} matching · {orders.length} loaded{cursor ? " · Older orders available" : ""}
      </div>

      {visible.length === 0 ? (
        <Card className="admin-history-empty">
          <ShoppingBag size={24} aria-hidden="true" />
          <p>{orders.length ? "No orders match these filters." : "No orders found."}</p>
        </Card>
      ) : (
        <>
          <Card className="admin-history-table-card">
            <Table className="admin-history-table">
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Date</TableHead>
                  <TableHead scope="col">Customer</TableHead>
                  <TableHead scope="col">Channel</TableHead>
                  <TableHead scope="col">Total</TableHead>
                  <TableHead scope="col">Status</TableHead>
                  <TableHead scope="col"><span className="sr-only">Details</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>{dateTime(order.closedAt)}</TableCell>
                    <TableCell><strong>{order.customerName}</strong></TableCell>
                    <TableCell>{order.channel}</TableCell>
                    <TableCell className="admin-history-total">{money(order.amount, order.currency)}</TableCell>
                    <TableCell><StatusTag order={order} /></TableCell>
                    <TableCell><Button variant="ghost" size="icon" className="min-h-11 min-w-11" aria-label={`View order ${order.reference}`} onClick={()=>setSelected(order)}><ChevronRight aria-hidden="true"/></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <div className="admin-history-mobile">
            {pageOrders.map((order) => (
              <Card className="admin-history-mobile-card" key={order.id}>
                <div className="admin-history-mobile-top">
                  <div><strong>{order.customerName}</strong><span>{dateTime(order.closedAt)}</span></div>
                  <strong className="admin-history-total">{money(order.amount, order.currency)}</strong>
                </div>
                <div className="admin-history-mobile-meta">
                  <span>{order.channel}</span>
                  <StatusTag order={order} />
                </div>
                <div className="admin-history-mobile-bottom">
                  <Button variant="outline" className="min-h-11 w-full" onClick={()=>setSelected(order)}>View order <ChevronRight aria-hidden="true"/></Button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <AdminTablePagination
        pageIndex={currentPage}
        pageSize={pageSize}
        total={visible.length}
        hasMore={Boolean(cursor)}
        loading={loading}
        onPageChange={(next) => { void goToPage(next); }}
        onPageSizeChange={(next) => { setPageSize(next); setPageIndex(0); }}
      />
      {error && <p className="admin-history-error" role="alert">{error}</p>}
      <Sheet open={selected!==null} onOpenChange={open=>{if(!open)setSelected(null)}}>
        <SheetContent side="right" className="nb-order-detail w-full sm:max-w-md overflow-y-auto motion-reduce:transition-none">
          {selected && <><SheetHeader className="pr-12"><SheetTitle className="break-all">Order {selected.reference}</SheetTitle><SheetDescription>{dateTime(selected.closedAt)} · Sydney time</SheetDescription><div className="mt-2"><StatusTag order={selected}/></div></SheetHeader><div className="space-y-4 px-4 pb-6">
            <Card className="p-4 shadow-none"><h3 className="flex items-center gap-2 font-semibold"><UserRound size={16}/> Customer</h3><p>{selected.customerName}</p><p className="text-sm text-muted-foreground">{selected.channel}</p>{selected.customerId && <Link className="underline text-sm" href={`/admin/orders?customer=${encodeURIComponent(selected.customerId)}`} onClick={()=>setSelected(null)}>View customer orders</Link>}</Card>
            <Card className="p-4 shadow-none"><h3 className="font-semibold">Items ({selected.items.reduce((sum,item)=>sum+item.quantity,0)})</h3>{selected.items.length? <ul className="divide-y divide-border">{selected.items.map((item,i)=><li key={i} className="flex justify-between gap-3 py-3"><span className="min-w-0 break-words">{item.quantity} × {item.name}</span><span className="shrink-0 tabular-nums">{money(item.amount,selected.currency)}</span></li>)}</ul>:<p className="text-muted-foreground">Item details unavailable.</p>}<div className="nb-order-detail-total flex justify-between gap-2 rounded-lg p-3 font-semibold"><span>Order total</span><span>{money(selected.amount,selected.currency)}</span></div></Card>
            <Card className="p-4 shadow-none"><h3 className="font-semibold">Square order ID</h3><p className="break-all text-sm text-muted-foreground">{selected.id}</p></Card>
          </div></>}
        </SheetContent>
      </Sheet>
      <p className="admin-history-footnote">
        Read-only Square history. Guest sales may not identify the buyer.
        Search and filters cover loaded orders; Next loads older records.
      </p>
    </main>
  );
}
