import { verifyAdmin } from "@/app/lib/admin-auth";
import { campaignDay, validBannerText } from "@/app/lib/promotions/banner-content";
import { parseBanner } from "@/app/lib/promotions/banner-settings";
import { randomUUID } from "node:crypto";
const reply = (body: object, status = 200) => Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function PATCH(request: Request) {
  const auth = await verifyAdmin();
  if (!auth.ok) return reply({error:"Admin access required."},401);
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply({error:"Invalid origin."},403);
  if (Number(request.headers.get("content-length")) > 3_200_000) return reply({error:"File too large."},413);
  let form: FormData;
  try { form = await request.formData(); } catch { return reply({error:"Invalid form."},400); }
  const day=form.get("day"), headline=form.get("headline"), accent=form.get("accent"), price=Number(form.get("priceCents")), enabled=form.get("enabled"), version=form.get("updatedAt");
  if (!campaignDay(day) || !validBannerText(headline,32) || !validBannerText(accent,20) || !Number.isInteger(price) || price<0 || price>100000 || ((day==="Monday" || day==="Wednesday") && price!==1899) || (enabled!=="true" && enabled!=="false") || typeof version!=="string") return reply({error:"Invalid campaign content."},422);
  const {data:current,error:readError}=await auth.admin.from("promotion_banners").select("image_key,updated_at").eq("day",day).maybeSingle();
  if(readError || !current) return reply({error:"Campaign setup required."},503);
  if(current.updated_at!==version) return reply({error:"Campaign changed. Reload and retry."},409);
  let key: string|null=current.image_key, uploaded: string|null=null;
  const file=form.get("image");
  if(file instanceof File && file.size>0){
    if(file.size>3_000_000 || file.type!=="image/webp") return reply({error:"Upload a WebP image under 3 MB."},422);
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(bytes.length<16 || String.fromCharCode(...bytes.slice(0,4))!=="RIFF" || String.fromCharCode(...bytes.slice(8,12))!=="WEBP") return reply({error:"Invalid WebP image."},422);
    uploaded=randomUUID()+".webp";
    const {error}=await auth.admin.storage.from("promotion-artwork").upload(uploaded,bytes,{contentType:"image/webp",upsert:false});
    if(error) return reply({error:"Image upload failed."},503);
    key=uploaded;
  }
  if(enabled==="true" && day!=="Monday" && (!key || price===0)) { if(uploaded) await auth.admin.storage.from("promotion-artwork").remove([uploaded]); return reply({error:"Add artwork and a price before enabling."},422); }
  const {data,error}=await auth.admin.from("promotion_banners").update({headline:headline.trim(),accent:accent.trim(),price_cents:price,enabled:enabled==="true",image_key:key,updated_at:new Date().toISOString(),updated_by:auth.user.id}).eq("day",day).eq("updated_at",version).select("day,headline,accent,price_cents,image_key,enabled,updated_at").maybeSingle();
  if(error || !data){ if(uploaded) await auth.admin.storage.from("promotion-artwork").remove([uploaded]); return reply({error:"Save failed or campaign changed. Reload and retry."},409); }
  return reply({banner:parseBanner(data)});
}
