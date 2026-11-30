"use client";
import { useState, useRef } from "react";
import Image from "next/image";
import { Check, CalendarDays, Eye, Type, Tag, Image as ImageIcon, Upload, Save, LockKeyhole } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { campaignPrice, type BannerContent } from "../lib/promotions/banner-content";

export default function AdminBannerEditor({initial}: {initial: BannerContent[]}) {
  const [banners,setBanners]=useState(initial);
  const [day,setDay]=useState(initial.find(b=>b.day==="Monday")?.day ?? initial[0]?.day ?? "Wednesday");
  const [working,setWorking]=useState(false);
  const row=banners.find(b=>b.day===day);
  return <div className="space-y-5">
    <div className="nb-promotions-days" role="group" aria-label="Choose campaign weekday">{banners.map(b=><Button key={b.day} type="button" variant="outline" className="nb-promotions-day" aria-pressed={day===b.day} disabled={working} onClick={()=>setDay(b.day)}><strong>{b.day.slice(0,3)}</strong><span>{b.enabled&&<Check size={13} aria-hidden="true"/>}{b.enabled?"Enabled":"Draft"}</span></Button>)}</div>
    {row?<Editor key={row.day} initial={row} onWorking={setWorking} onSaved={next=>setBanners(previous=>previous.map(b=>b.day===next.day?next:b))}/>:<p role="status">Campaign database setup required.</p>}</div>;
}
function Editor({initial,onSaved,onWorking}:{initial:BannerContent;onSaved:(next:BannerContent)=>void;onWorking:(busy:boolean)=>void}) {
 const [headline,setHeadline]=useState(initial.headline),[accent,setAccent]=useState(initial.accent),[price,setPrice]=useState((initial.priceCents/100).toFixed(2)),[enabled,setEnabled]=useState(initial.enabled);
 const [file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(initial.image),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const inputRef=useRef<HTMLInputElement>(null);
 const [filename,setFilename]=useState("");
 const fixed=initial.day==="Monday"||initial.day==="Wednesday";
 const dirty=headline!==initial.headline||accent!==initial.accent||Math.round(Number(price)*100)!==initial.priceCents||enabled!==initial.enabled||Boolean(file);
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
     onSaved(data.banner);setFile(null);setPreview(data.banner.image);setHeadline(data.banner.headline);setAccent(data.banner.accent);setFilename("");if(inputRef.current)inputRef.current.value="";setMessage("Campaign saved.");
   }catch(e){setMessage(e instanceof Error?e.message:"Save failed.");}finally{setBusy(false);onWorking(false);}
 }
 return <form className="nb-promotions-editor" onSubmit={save}>
 <fieldset disabled={busy} className="min-w-0 space-y-4">
 <legend className="sr-only">Campaign content for {initial.day}</legend>
 <label className="nb-promotions-field"><span><Type size={18} aria-hidden="true"/> Headline</span><Input required maxLength={32} value={headline} onChange={e=>setHeadline(e.target.value)}/></label>
 <label className="nb-promotions-field"><span><Tag size={18} aria-hidden="true"/> Accent text</span><Input required maxLength={20} value={accent} onChange={e=>setAccent(e.target.value)}/></label>
 <label className="nb-promotions-field"><span><Tag size={18} aria-hidden="true"/> Price (AUD)</span><div className="relative min-w-0"><Input className={fixed?"pr-9":undefined} type="number" min="0" max="1000" step="0.01" required value={price} readOnly={fixed} onChange={e=>setPrice(e.target.value)}/>{fixed&&<LockKeyhole size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true"/>}</div></label>
 <div className="nb-promotions-field"><span><ImageIcon size={18} aria-hidden="true"/> Artwork</span><div className="nb-promotions-upload">
 <div className="nb-promotions-upload-thumb">{preview?<Image src={preview} alt="" fill unoptimized className="object-contain"/>:<ImageIcon size={22} aria-hidden="true"/>}</div><div className="flex-1 min-w-0"><p className="truncate font-medium">{filename|| (initial.image?"Current combo artwork":"No image selected")}</p><p className="text-xs text-muted-foreground">PNG or WebP · transparent</p></div>
 <Input ref={inputRef} className="sr-only" tabIndex={-1} aria-label="Upload combo artwork" type="file" accept="image/png,image/webp" onChange={e=>void selectImage(e.target.files?.[0])}/>
 <Button type="button" variant="outline" onClick={()=>inputRef.current?.click()} className="min-h-11 shrink-0"><Upload size={15}/>{preview?"Change":"Upload"}</Button>
 </div></div>
 <div className="flex items-start gap-3 pt-2"><Switch className="nb-promotions-switch mt-1" aria-label="Enable scheduled banner" checked={enabled} onCheckedChange={setEnabled}/><div><p className="font-semibold">Enable Banner</p><p className="text-sm text-muted-foreground">Show this promotional banner on {initial.day}.</p></div></div>
 <p className="text-xs text-muted-foreground">{initial.day==="Monday"?"Fixed checkout price. The campaign preference above controls Monday ordering.":initial.day==="Wednesday"?"Fixed checkout price. Upload artwork and enable to activate Wednesday ordering during trading hours.":"Advertising only. Online checkout is not configured for this day."}</p>
 <div className="flex flex-wrap items-center gap-3 border-t pt-4"><Button className="nb-promotions-primary min-h-11" disabled={busy||!dirty} type="submit"><Save size={17}/>{busy?"Working…":"Save Campaign"}</Button>{dirty&&!busy&&<span className="text-xs text-muted-foreground">Unsaved changes</span>}{message&&<p role="status" className="text-sm">{message}</p>}</div>
 </fieldset>
 <div className="nb-promotions-preview space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-bold"><Eye size={21} aria-hidden="true"/> Live Preview</h3><span className="nb-promotions-price"><CalendarDays size={15} aria-hidden="true"/>{initial.day} Only</span></div>
 <div className="nb-promo-banner nb-promotions-preview-art"><div className="min-w-0 space-y-2"><span className="nb-promo-day inline-flex rounded-md px-2.5 py-1 text-xs font-bold">{initial.day} Only</span><p className="nb-promotions-preview-title">{headline||"Headline"}</p><p className="font-semibold">{accent}</p><p className="nb-promotions-preview-price">{campaignPrice(Math.round(Number(price)*100))}</p></div><div className="relative self-stretch min-h-28">{preview?<Image src={preview} unoptimized alt="Combo artwork preview" fill className="object-contain"/>:<div className="flex h-full items-center justify-center text-white"><ImageIcon size={40} aria-label="Artwork not uploaded"/></div>}</div></div>
 <p className="text-xs text-muted-foreground">Content preview uses Inter. The customer banner retains its metallic brand typography.</p></div>
 </form>;
}
