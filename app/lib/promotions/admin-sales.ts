import "server-only";
import { unstable_cache } from "next/cache";
import { getSquareConfig, squareRequest } from "../square/api";
import { addSalesDays,sydneyMidnightUtc,sydneyToday } from "../admin-sales-range";
import { summarizePromotionSales,type SaleOrder } from "./sales-summary";
async function load(from:string,to:string){
 const {locationId}=getSquareConfig();if(!locationId)throw Error("Square not configured");
 const orders:SaleOrder[]=[];let cursor:string|undefined;
 for(let page=0;page<20;page++){
  const response=await squareRequest<{orders?:SaleOrder[];cursor?:string}>("/v2/orders/search",{method:"POST",body:JSON.stringify({location_ids:[locationId],limit:500,return_entries:false,query:{filter:{state_filter:{states:["COMPLETED"]},date_time_filter:{closed_at:{start_at:from,end_at:to}}},sort:{sort_field:"CLOSED_AT",sort_order:"DESC"}},...(cursor?{cursor}:{})})});
  orders.push(...(response.orders??[]));cursor=response.cursor;
  if(!cursor)return summarizePromotionSales(orders,from,to);
 }
 throw Error("Reporting limit reached");
}
const cached=unstable_cache(load,["nbh-promotion-sales-v1"],{revalidate:300});
export async function loadPromotionSales(days:7|30){
 const today=sydneyToday(new Date());
 const from=sydneyMidnightUtc(addSalesDays(today,1-days)).toISOString(),to=sydneyMidnightUtc(addSalesDays(today,1)).toISOString();
 try{return {available:true as const,days,...await cached(from,to)};}
 catch{return {available:false as const,days};}
}
