import { getAdminClientOrNull } from "@/app/lib/supabase/admin";
export async function GET(_request: Request, {params}: {params: Promise<{key:string}>}) {
  const {key}=await params;
  if(!/^[a-f0-9-]{36}\.webp$/.test(key)) return new Response(null,{status:404});
  const admin=getAdminClientOrNull();
  if(!admin) return new Response(null,{status:503});
  const {data:row}=await admin.from("promotion_banners").select("day").eq("image_key",key).limit(1).maybeSingle();
  if(!row) return new Response(null,{status:404});
  const {data,error}=await admin.storage.from("promotion-artwork").download(key);
  if(error || !data) return new Response(null,{status:404});
  return new Response(data,{headers:{"Content-Type":"image/webp","X-Content-Type-Options":"nosniff","Cache-Control":"public, max-age=300"}});
}
