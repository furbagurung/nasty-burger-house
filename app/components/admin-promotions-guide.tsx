"use client";

import { useEffect, useRef } from "react";
import { BookOpen, CalendarDays, CircleHelp, Pencil, Save, ToggleRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const storageKey = "nbh-promotions-guide-v1";
const steps = [
  { icon: CalendarDays, title: "Pick a day", text: "Choose the day you want to edit." },
  { icon: Pencil, title: "Edit your banner", text: "Change the title, second line and food image." },
  { icon: ToggleRight, title: "Turn it on", text: "Use Show Banner to enable the selected day." },
  { icon: Save, title: "Save changes", text: "Check the preview, then click Save Changes." },
];

export default function AdminPromotionsGuide() {
  const dialog = useRef<HTMLDialogElement>(null);
  const help = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    try {
      if (!localStorage.getItem(storageKey) && !dialog.current?.open) dialog.current?.showModal();
    } catch {
      // Private browsing or blocked storage: manual Help remains available.
    }
  }, []);
  function openGuide() { if (!dialog.current?.open) dialog.current?.showModal(); }
  function rememberDismissal() {
    try { localStorage.setItem(storageKey, "seen"); } catch { /* optional persistence */ }
    help.current?.focus();
  }
  return <div className="ml-auto shrink-0">
    <Button ref={help} variant="outline" type="button" className="min-h-11" onClick={openGuide}><CircleHelp size={17} aria-hidden="true"/> Help</Button>
    <dialog ref={dialog} className="nb-promotions-guide" aria-labelledby="nb-promotions-guide-title" onClose={rememberDismissal}>
      <div className="flex items-start gap-3">
        <span className="nb-promotions-guide-icon"><BookOpen size={24} aria-hidden="true"/></span>
        <div className="min-w-0 flex-1"><h2 id="nb-promotions-guide-title">Quick Guide</h2><p className="text-sm text-muted-foreground">Set up your weekly offers.</p></div>
        <Button type="button" variant="ghost" size="icon" aria-label="Close guide" onClick={()=>dialog.current?.close()}><X size={20}/></Button>
      </div>
      <ol className="nb-promotions-guide-steps">{steps.map(({icon:Icon,title,text},index)=><li key={title} className="flex items-start gap-3"><span className="nb-promotions-guide-icon"><Icon size={20} aria-hidden="true"/></span><div><h3>{index+1}. {title}</h3><p className="text-sm text-muted-foreground">{text}</p></div></li>)}</ol>
      <div className="nb-promotions-guide-note text-sm">Monday and Wednesday prices are fixed. Orders follow shop hours. Monday also needs its Offer Control switch on. Other days are banner-only.</div>
      <Button className="nb-promotions-guide-done min-h-11 w-full" type="button" onClick={()=>dialog.current?.close()}>Got it</Button>
    </dialog>
  </div>;
}
