"use client";
import { useState, useRef, useEffect, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import AdminPromotionControl from "./admin-promotion-control";
import { mondayBbqPromotion, wednesdayPeriPromotion, type PromotionAvailability } from "../lib/promotions/schedule";
import AdminOfferTip from "./admin-offer-tip";
import { Check, CalendarDays, Eye, Type, Tag, ShoppingCart, Star, Image as ImageIcon, Upload, Save, LockKeyhole } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { campaignPrice, type BannerContent, type CampaignDay } from "../lib/promotions/banner-content";

type OrderDay = "Monday" | "Wednesday";
type OrderSettings = {enabled:boolean;updatedAt:string} | null;
type DashboardProps = {initial:BannerContent[];today:string;statuses:Record<OrderDay,PromotionAvailability>;orderSettings:Record<OrderDay,OrderSettings>};
export default function AdminBannerEditor({initial,today,statuses,orderSettings}:DashboardProps) {
 const router=useRouter();
 const [refreshing,startTransition]=useTransition();
 const [banners,setBanners]=useState(initial);
 const [day,setDay]=useState<CampaignDay>(initial.find(b=>b.day===today)?.day ?? initial[0]?.day ?? "Monday");
 const [working,setWorking]=useState(false);
 const [orderWorking,setOrderWorking]=useState(false);
 const dirtyRef=useRef(false);
 const row=banners.find(b=>b.day===day);
 const orderDay=day==="Monday"||day==="Wednesday"?day:null;
 const promotion=day==="Monday"?mondayBbqPromotion:day==="Wednesday"?wednesdayPeriPromotion:null;
 const status=orderDay?statuses[orderDay]:null;
 const settings=orderDay?orderSettings[orderDay]:null;
 const visible=Boolean(row?.enabled&&row.image&&day===today&&(!orderDay||status?.visible));
 const labels={active:"Active",disabled:"Off","configuration-required":"Setup needed",scheduled:"Scheduled","shop-closed":"Shop closed","invalid-time":"Unavailable"};
 const stats=[{label:"Day",value:day,icon:CalendarDays},{label:"Banner",value:refreshing||orderWorking?"Checking…":visible?"Visible":"Hidden",icon:Eye},{label:"Orders",value:refreshing||orderWorking?"Checking…":orderDay?status?.purchasable?"Open":"Closed":"Banner only",icon:ShoppingCart},{label:"Status",value:refreshing||orderWorking?"Checking…":status?labels[status.reason]:row?.enabled?visible?"Active":"Scheduled":"Draft",icon:Star}];
 function selectDay(next:CampaignDay) {
   if(next===day)return;
   if(dirtyRef.current&&!window.confirm("Leave without saving?"))return;
   dirtyRef.current=false;setDay(next);
 }
 function saved(next:BannerContent) {
   setBanners(previous=>previous.map(b=>b.day===next.day?next:b));
   startTransition(()=>router.refresh());
 }
 return <div className="space-y-5">
 <div className="nb-promotions-days" role="group" aria-label="Choose offer day">{banners.map(b=><Button key={b.day} type="button" variant="outline" className="nb-promotions-day" aria-pressed={day===b.day} disabled={working||orderWorking||refreshing} onClick={()=>selectDay(b.day)}><strong>{b.day.slice(0,3)}</strong><span>{b.enabled&&<Check size={13} aria-hidden="true"/>}{b.enabled?"On":"Draft"}</span></Button>)}</div>
 {row?<><div className={orderDay?"nb-promotions-overview":"grid min-w-0"}>
 <Card className="nb-promotions-card"><CardContent className="nb-promotions-summary">
 <div className="nb-promotions-thumbnail nb-promo-banner">{row.image?<Image src={row.image} alt={row.headline+" artwork"} fill unoptimized className="object-contain"/>:<div className="grid min-h-36 place-items-center"><ImageIcon size={32} aria-label="No image"/></div>}</div>
 <div className="min-w-0 space-y-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-bold text-lg">{day} {row.headline} {row.accent}</h2><p className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays size={15} aria-hidden="true"/> Every {day} · Sydney time</p></div><span className="nb-promotions-price"><Tag size={16} aria-hidden="true"/> {row.priceCents?campaignPrice(row.priceCents):"No price"}</span></div>
 <dl className="nb-promotions-stats">{stats.map(({label,value,icon:Icon})=><div key={label}><Icon size={20} aria-hidden="true"/><div><dt>{label}</dt><dd>{value}</dd></div></div>)}</dl></div>
 </CardContent></Card>
 {orderDay&&promotion&&<Card className="nb-promotions-card"><CardContent className="h-full"><AdminPromotionControl key={promotion.id+settings?.updatedAt} id={promotion.id} day={day} initial={settings} onWorking={setOrderWorking}/></CardContent></Card>}
 </div>
 <Card className="nb-promotions-card"><CardContent className="space-y-5"><header className="flex items-center gap-3"><span className="nb-promotions-section-icon"><ImageIcon size={24} aria-hidden="true"/></span><h2 className="text-lg font-bold">Banner Setup · {day}</h2></header><Editor key={row.day} initial={row} onWorking={setWorking} onDirty={dirty=>{dirtyRef.current=dirty;}} onSaved={saved}/></CardContent></Card>
 </>:<p role="status">Setup needed.</p>}</div>;
}
function Editor({initial,onSaved,onWorking,onDirty}:{initial:BannerContent;onSaved:(next:BannerContent)=>void;onWorking:(busy:boolean)=>void;onDirty:(dirty:boolean)=>void}) {
 const [headline,setHeadline]=useState(initial.headline),[accent,setAccent]=useState(initial.accent),[price,setPrice]=useState((initial.priceCents/100).toFixed(2)),[enabled,setEnabled]=useState(initial.enabled);
 const [file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(initial.image),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const inputRef=useRef<HTMLInputElement>(null);
 const [filename,setFilename]=useState("");
 const fixed=initial.day==="Monday"||initial.day==="Wednesday";
 const dirty=headline!==initial.headline||accent!==initial.accent||Math.round(Number(price)*100)!==initial.priceCents||enabled!==initial.enabled||Boolean(file);
 useEffect(()=>{onDirty(dirty);},[dirty,onDirty]);
 async function selectImage(source:File|undefined) {
   if(!source) return;
   setMessage("");setBusy(true);onWorking(true);
   try{
     if(!["image/png","image/webp"].includes(source.type)||source.size>12_000_000)throw Error("Choose PNG or WebP under 12 MB.");
     const bitmap=await createImageBitmap(source);
     try{
       const canvas=document.createElement("canvas"), scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
       canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
       const context=canvas.getContext("2d");if(!context)throw Error("Image processing unavailable.");
       context.drawImage(bitmap,0,0,canvas.width,canvas.height);
       const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",0.9));
       if(!blob||blob.type!=="image/webp"||blob.size>3_000_000)throw Error("Unable to optimize image. Try a smaller WebP.");
       const next=new File([blob],"combo.webp",{type:"image/webp"});setFile(next);setFilename(source.name);
       const reader=new FileReader();reader.onload=()=>setPreview(String(reader.result));reader.readAsDataURL(next);
     }finally{bitmap.close();}
   }catch(e){setMessage(e instanceof Error?e.message:"Image failed.");}finally{setBusy(false);onWorking(false);}
 }
 async function save(e:React.FormEvent){
   e.preventDefault();setBusy(true);onWorking(true);setMessage("");
   try{
     const form=new FormData();
     for(const [k,v] of Object.entries({day:initial.day,headline,accent,priceCents:String(Math.round(Number(price)*100)),enabled:String(enabled),updatedAt:initial.updatedAt}))form.set(k,v);
     if(file)form.set("image",file);
     const response=await fetch("/api/admin/promotion-banners",{method:"PATCH",body:form});
     const data=await response.json();
     if(!response.ok||!data.banner)throw Error(data.error??"Save failed.");
     onSaved(data.banner);setFile(null);setPreview(data.banner.image);setHeadline(data.banner.headline);setAccent(data.banner.accent);setFilename("");if(inputRef.current)inputRef.current.value="";setMessage("Changes saved.");
   }catch(e){setMessage(e instanceof Error?e.message:"Save failed.");}finally{setBusy(false);onWorking(false);}
 }
 return <form className="nb-promotions-editor" onSubmit={save}>
 <fieldset disabled={busy} className="min-w-0 space-y-4">
 <legend className="sr-only">Campaign content for {initial.day}</legend>
 <label className="nb-promotions-field"><span><Type size={18} aria-hidden="true"/> Title</span><Input required maxLength={32} value={headline} onChange={e=>setHeadline(e.target.value)}/></label>
 <label className="nb-promotions-field"><span><Tag size={18} aria-hidden="true"/> Second line</span><Input required maxLength={20} value={accent} onChange={e=>setAccent(e.target.value)}/></label>
 <div className="nb-promotions-field"><span><label htmlFor="offer-price" className="flex items-center gap-2"><Tag size={18} aria-hidden="true"/> Price (AUD)</label>{fixed&&<AdminOfferTip text="This offer has a fixed checkout price."/>}</span><div className="relative min-w-0"><Input id="offer-price" className={fixed?"pr-9":undefined} type="number" min="0" max="1000" step="0.01" required value={price} readOnly={fixed} onChange={e=>setPrice(e.target.value)}/>{fixed&&<LockKeyhole size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true"/>}</div></div>
 <div className="nb-promotions-field"><span><ImageIcon size={18} aria-hidden="true"/> Image <AdminOfferTip text="Upload a transparent PNG or WebP, up to 12 MB."/></span><div className="nb-promotions-upload">
 <div className="nb-promotions-upload-thumb">{preview?<Image src={preview} alt="" fill unoptimized className="object-contain"/>:<ImageIcon size={22} aria-hidden="true"/>}</div><div className="flex-1 min-w-0"><p className="truncate font-medium">{filename|| (initial.image?"Current image":"No image yet")}</p></div>
 <Input ref={inputRef} className="sr-only" tabIndex={-1} aria-label="Upload combo artwork" type="file" accept="image/png,image/webp" onChange={e=>void selectImage(e.target.files?.[0])}/>
 <Button type="button" variant="outline" onClick={()=>inputRef.current?.click()} className="min-h-11 shrink-0"><Upload size={15}/>{preview?"Change":"Upload"}</Button>
 </div></div>
 <div className="flex items-start gap-3 pt-2"><Switch className="nb-promotions-switch mt-1" aria-label="Enable scheduled banner" checked={enabled} onCheckedChange={setEnabled}/><div className="flex items-center gap-1"><p className="font-semibold">Show Banner</p><AdminOfferTip text={initial.day==="Monday"?"Show on Monday. Monday Orders also needs to be on for orders.":initial.day==="Wednesday"?"Show on Wednesday. Wednesday Orders must also be on to accept orders.":"Show on "+initial.day+". Banner only; no online offer orders."}/></div></div>
 <div className="flex flex-wrap items-center gap-3 border-t pt-4"><Button className="nb-promotions-primary min-h-11" disabled={busy||!dirty} type="submit"><Save size={17}/>{busy?"Saving…":"Save"}</Button>{dirty&&!busy&&<span className="text-xs text-muted-foreground">Unsaved changes</span>}{message&&<p role="status" className="text-sm">{message}</p>}</div>
 </fieldset>
 <div className="nb-promotions-preview space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-bold"><Eye size={21} aria-hidden="true"/> Preview <AdminOfferTip text="The live banner uses the website’s brand font."/></h3><span className="nb-promotions-price"><CalendarDays size={15} aria-hidden="true"/>{initial.day} Only</span></div>
 <div className="nb-promo-banner nb-promotions-preview-art"><div className="min-w-0 space-y-2"><span className="nb-promo-day inline-flex rounded-md px-2.5 py-1 text-xs font-bold">{initial.day} Only</span><p className="nb-promotions-preview-title">{headline||"Headline"}</p><p className="font-semibold">{accent}</p><p className="nb-promotions-preview-price">{campaignPrice(Math.round(Number(price)*100))}</p></div><div className="relative self-stretch min-h-28">{preview?<Image src={preview} unoptimized alt="Combo artwork preview" fill className="object-contain"/>:<div className="flex h-full items-center justify-center text-white"><ImageIcon size={40} aria-label="Artwork not uploaded"/></div>}</div></div>
 </div>
 </form>;
}
