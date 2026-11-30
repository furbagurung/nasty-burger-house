import { mondayBbqPromotion, wednesdayPeriPromotion } from "./schedule";
export type SaleOrder = {id?:string;reference_id?:string;state?:string;closed_at?:string;metadata?:Record<string,string>;line_items?:Array<{name?:string;quantity?:string;total_money?:{amount?:number;currency?:string}}>};
export function summarizePromotionSales(orders:SaleOrder[],from:string,to:string){
 const offers=[mondayBbqPromotion,wednesdayPeriPromotion].map(p=>({id:p.id,name:p.name,orders:0,quantity:0,revenueCents:0}));
 const recent:Array<{reference:string;date:string;name:string;quantity:number;revenueCents:number}>=[];
 const seen=new Set<string>();let totalOrders=0;let skippedLines=0;
 for(const order of orders){
  if(!order.id||seen.has(order.id)||order.state!=="COMPLETED"||!order.closed_at||!/^NBH-[A-Z0-9]{8,40}$/.test(order.reference_id??"")||!order.metadata?.nbh_promotion)continue;
  const time=Date.parse(order.closed_at);
  if(!Number.isFinite(time)||time<Date.parse(from)||time>=Date.parse(to))continue;
  seen.add(order.id);let matched=false;
  const ids=order.metadata.nbh_promotion.split(",");
  for(const offer of offers){
   if(!ids.includes(offer.id))continue;
   let qty=0,cents=0;
   for(const line of order.line_items??[]){
    if(line.name!==offer.name)continue;
    const quantity=Number(line.quantity),amount=line.total_money?.amount;
    if(!Number.isSafeInteger(quantity)||quantity<=0||line.total_money?.currency!=="AUD"||typeof amount!=="number"||!Number.isSafeInteger(amount)||amount<0){skippedLines++;continue;}
    qty+=quantity;cents+=amount;
   }
   if(!qty)continue;
   matched=true;offer.orders++;offer.quantity+=qty;offer.revenueCents+=cents;
   recent.push({reference:order.reference_id!,date:order.closed_at,name:offer.name,quantity:qty,revenueCents:cents});
  }
  if(matched)totalOrders++;
 }
 return {offers,totalOrders,totalQuantity:offers.reduce((n,o)=>n+o.quantity,0),totalRevenueCents:offers.reduce((n,o)=>n+o.revenueCents,0),recent:recent.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,20),skippedLines};
}
