"use client";
import { useState } from "react";
import { CircleHelp } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function AdminOfferTip({text}: {text:string}) {
 const [open,setOpen]=useState(false);
 return <TooltipProvider delay={200}><Tooltip open={open} onOpenChange={setOpen}>
 <TooltipTrigger type="button" aria-label={text} className="nb-offer-tip" onClick={()=>setOpen(true)}><CircleHelp size={15} aria-hidden="true"/></TooltipTrigger>
 <TooltipContent className="max-w-[240px] leading-relaxed" sideOffset={6}>{text}</TooltipContent>
 </Tooltip></TooltipProvider>;
}
