"use client";
import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { campaignPrice, type BannerContent } from "../lib/promotions/banner-content";

export default function AdminBannerEditor({initial}: {initial: BannerContent[]}) {
  const [banners,setBanners]=useState(initial);
  const [day,setDay]=useState(initial[0]?.day ?? "Wednesday");
  const row=banners.find(b=>b.day===day);
  return <div className="space-y-4"><div className="flex flex-wrap gap-2">{banners.map(b=><Button key={b.day} variant={day===b.day?"default":"outline"} onClick={()=>setDay(b.day)}>{b.day} · {b.enabled?"Enabled":"Draft"}</Button>)}</div>{row?<Editor key={row.day} initial={row} onSaved={next=>setBanners(previous=>previous.map(b=>b.day===next.day?next:b))}/>:<p>Campaign database setup required.</p>}</div>;
}
function Editor({initial,onSaved}:{initial:BannerContent;onSaved:(next:BannerContent)=>void}) {
 const [headline,setHeadline]=useState(initial.headline),[accent,setAccent]=useState(initial.accent),[price,setPrice]=useState((initial.priceCents/100).toFixed(2)),[enabled,setEnabled]=useState(initial.enabled);
 const [file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(initial.image),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function selectImage(source:File|undefined) {
   if(!source) return;
   setMessage("");setBusy(true);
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
       const next=new File([blob],"combo.webp",{type:"image/webp"});setFile(next);
       const reader=new FileReader();reader.onload=()=>setPreview(String(reader.result));reader.readAsDataURL(next);
     }finally{bitmap.close();}
   }catch(e){setMessage(e instanceof Error?e.message:"Image failed.");}finally{setBusy(false);}
 }
 async function save(e:React.FormEvent){
   e.preventDefault();setBusy(true);setMessage("");
   try{
     const form=new FormData();
     for(const [k,v] of Object.entries({day:initial.day,headline,accent,priceCents:String(Math.round(Number(price)*100)),enabled:String(enabled),updatedAt:initial.updatedAt}))form.set(k,v);
     if(file)form.set("image",file);
     const response=await fetch("/api/admin/promotion-banners",{method:"PATCH",body:form});
     const data=await response.json();
     if(!response.ok||!data.banner)throw Error(data.error??"Save failed.");
     onSaved(data.banner);setFile(null);setMessage("Campaign saved.");
   }catch(e){setMessage(e instanceof Error?e.message:"Save failed.");}finally{setBusy(false);}
 }
 return <form className="grid gap-4 lg:grid-cols-2" onSubmit={save}>
 <div className="space-y-3">
 <label className="block space-y-1"><span>Headline</span><Input required maxLength={32} value={headline} onChange={e=>setHeadline(e.target.value)}/></label>
 <label className="block space-y-1"><span>Gold accent text</span><Input required maxLength={20} value={accent} onChange={e=>setAccent(e.target.value)}/></label>
 <label className="block space-y-1"><span>Advertised price (AUD)</span><Input type="number" min="0" max="1000" step="0.01" required value={price} readOnly={initial.day==="Monday" || initial.day==="Wednesday"} onChange={e=>setPrice(e.target.value)}/></label>
 <label className="block space-y-1"><span>Combo photograph (transparent PNG or WebP)</span><Input type="file" accept="image/png,image/webp" disabled={busy} onChange={e=>void selectImage(e.target.files?.[0])}/></label>
 <label className="flex items-center gap-2"><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/> Enable scheduled banner</label>
 <p className="text-sm text-muted-foreground">{initial.day==="Monday"?"Monday checkout price is fixed; the existing campaign switch still controls ordering.":initial.day==="Wednesday"?"Wednesday checkout follows the fixed A$18.99 price and shop trading hours. Upload artwork and enable to activate.":"Advertising only: online checkout is not configured for this day."}</p>
 <Button disabled={busy} type="submit">{busy?"Working…":"Save campaign"}</Button>
 {message&&<p role="status" className="text-sm">{message}</p>}
 </div>
 <div className="space-y-2"><p className="font-semibold">Content preview</p><div className="nb-promo-banner relative grid min-h-40 grid-cols-2 items-center overflow-hidden rounded-xl p-4"><div className="space-y-2"><span className="nb-promo-day inline-flex rounded px-2 py-1 text-xs font-bold">{initial.day} only</span><p className="text-lg font-bold">{headline}</p><p className="font-semibold">{accent}</p><p className="font-bold">{campaignPrice(Math.round(Number(price)*100))}</p></div><div className="relative min-h-32">{preview&&<Image src={preview} unoptimized alt="Combo artwork preview" fill className="object-contain"/>}</div></div><p className="text-xs text-muted-foreground">Admin preview uses Inter; customer banner uses the existing brand typography.</p></div>
 </form>;
}
