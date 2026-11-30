"use client";

import * as React from "react";
import {
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import type { AdminCustomer } from "@/app/lib/admin-customers";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Link from "next/link";
import { ChevronRight, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { customerColumns, customerDripPoints, customerLastActivity, formatDateTime, sourceLabel } from "./customer-columns";
import { customerTableFeatures } from "./customer-data-table-features";
import {
  AdminTablePagination, DEFAULT_ADMIN_PAGE_SIZE,
  type AdminPageSize,
} from "@/components/admin/shared/admin-table-pagination";

export default function CustomerDataTable({
  data,
}: {
  data: AdminCustomer[];
}) {
  const [selected,setSelected]=React.useState<AdminCustomer|null>(null);
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [pageIndex, setPageIndex] = React.useState(0);
  const [pageSize, setPageSize] = React.useState<AdminPageSize>(DEFAULT_ADMIN_PAGE_SIZE);

  const table = useTable({
    features: customerTableFeatures,
    data,
    columns: customerColumns,
    getRowId: (row) => row.id,
    onSortingChange: (update) => {
      setSorting(update);
      setPageIndex(0);
    },
    state: {
      sorting,
    },
  });

  const rows = table.getRowModel().rows;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(pageIndex, pageCount - 1);
  const pageRows = rows.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  return (
    <div className="admin-customer-table-section">
      <Card
      className="admin-customer-table-wrap py-0"
      aria-label="Customer directory"
    >
      <Table className="admin-customer-table">
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const sorted = header.column.getIsSorted();

                return (
                  <TableHead
                    key={header.id}
                    colSpan={header.colSpan}
                    scope="col"
                    aria-sort={
                      sorted === "asc"
                        ? "ascending"
                        : sorted === "desc"
                          ? "descending"
                          : "none"
                    }
                    data-sorted={sorted ? "true" : "false"}
                  >
                    {header.isPlaceholder ? null : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                );
              })}
              <TableHead scope="col"><span className="sr-only">Details</span></TableHead>
            </TableRow>
          ))}
        </TableHeader>

        <TableBody>
          {pageRows.length > 0 ? (
            pageRows.map((row) => (
              <TableRow key={row.id}>
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id} data-column={cell.column.id}>
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
                <TableCell data-column="details"><Button variant="ghost" size="icon" className="min-h-11 min-w-11" aria-label={`View ${row.original.name}`} onClick={()=>setSelected(row.original)}><ChevronRight aria-hidden="true"/></Button></TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell
                className="admin-customer-table-empty"
                colSpan={customerColumns.length+1}
              >
                <strong>No customers match this view.</strong>
                <span>Try another search or filter.</span>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      </Card>
      <Sheet open={selected!==null} onOpenChange={open=>{if(!open)setSelected(null)}}><SheetContent side="right" className="nb-order-detail overflow-y-auto motion-reduce:transition-none">
        {selected && <><SheetHeader className="pr-12"><SheetTitle className="flex items-center gap-2 break-words"><UserRound size={20} aria-hidden="true"/>{selected.name}</SheetTitle><SheetDescription>{sourceLabel(selected)}</SheetDescription></SheetHeader><div className="space-y-4 px-4 pb-6">
        <Card className="p-4 shadow-none"><h3 className="font-semibold">Contact</h3><dl className="space-y-3 text-sm"><div><dt className="text-muted-foreground">Email</dt><dd className="break-all">{selected.email||"Not available"}</dd></div><div><dt className="text-muted-foreground">Phone</dt><dd>{selected.phone||"Not available"}</dd></div></dl></Card>
        <Card className="p-4 shadow-none"><h3 className="font-semibold">Drip Points</h3><div className="nb-order-detail-total rounded-lg p-3 text-2xl font-bold tabular-nums">{customerDripPoints(selected)?.toLocaleString("en-AU")??"—"}</div><p className="text-sm text-muted-foreground">{selected.squareDripPoints!==null?"Square balance":selected.websiteAccount?"Website balance":"Balance unavailable"}</p><p className="text-sm">Square loyalty: {selected.squareEnrolled?"Enrolled":"Not confirmed"}</p>{selected.squareLifetimePoints!==null&&<p className="text-sm">Lifetime Square points: {selected.squareLifetimePoints.toLocaleString("en-AU")}</p>}</Card>
        <Card className="p-4 shadow-none"><h3 className="font-semibold">Account activity</h3><p className="text-sm">{selected.websiteAccount?"Website sign in":"Square activity"}: {formatDateTime(customerLastActivity(selected))}</p><p className="text-sm text-muted-foreground">Sydney time</p>{selected.websiteAccount&&<p className="text-sm">Website orders: {selected.orderCount.toLocaleString("en-AU")}</p>}{selected.squareCustomerId&&<Button variant="outline" className="min-h-11" render={<Link href={`/admin/orders?customer=${encodeURIComponent(selected.squareCustomerId)}`}/>} onClick={()=>setSelected(null)}>View orders <ChevronRight aria-hidden="true"/></Button>}</Card>
        </div></>}
      </SheetContent></Sheet>
      <AdminTablePagination
        pageIndex={currentPage}
        pageSize={pageSize}
        total={rows.length}
        onPageChange={setPageIndex}
        onPageSizeChange={(next) => {
          setPageSize(next);
          setPageIndex(0);
        }}
      />
    </div>
  );
}
