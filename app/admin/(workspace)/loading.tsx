import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminWorkspaceLoading() {
 return <main className="admin-main admin-analytics-main space-y-4" aria-busy="true" aria-label="Loading admin page">
  <p role="status" className="text-sm text-muted-foreground">Loading page…</p>
  <div aria-hidden="true" className="space-y-4">
   <Skeleton className="h-8 w-40 max-w-full motion-reduce:animate-none"/>
   <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{Array.from({length:4},(_,i)=><Card key={i} className="min-w-0 shadow-none"><CardContent className="space-y-3"><Skeleton className="h-4 w-2/3 motion-reduce:animate-none"/><Skeleton className="h-7 w-4/5 motion-reduce:animate-none"/></CardContent></Card>)}</div>
   <Card className="shadow-none"><CardContent className="space-y-4"><Skeleton className="h-5 w-32 motion-reduce:animate-none"/>{Array.from({length:5},(_,i)=><Skeleton key={i} className="h-10 w-full motion-reduce:animate-none"/>)}</CardContent></Card>
  </div>
 </main>;
}
