import {NextResponse,type NextRequest} from "next/server";
import {consumeCustomerAvatarRateLimit,isAllowedMutationOrigin,jsonError} from "@/lib/security/request";
import {verifiedProductImageExtension} from "@/lib/security/image-signature";
import {createAdminSupabaseClient} from "@/lib/supabase/admin";
import {createServerSupabaseClient} from "@/lib/supabase/server";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function POST(request:NextRequest){
 if(!isAllowedMutationOrigin(request))return jsonError(403,"Request origin is not allowed.");
 const client=await createServerSupabaseClient();if(!client)return jsonError(503,"Account services are not configured.");
 const {data:{user},error:userError}=await client.auth.getUser();if(userError||!user)return jsonError(401,"Sign in first.");
 const limited=await consumeCustomerAvatarRateLimit(3600,5);
 if(limited==="limited")return jsonError(429,"Too many profile photo uploads. Please try later.");
 if(limited==="unavailable")return jsonError(503,"Photo upload is temporarily unavailable. Please try again later.");
 const form=await request.formData().catch(()=>null);const file=form?.get("avatar");
 if(!(file instanceof File)||file.size<12||file.size>2*1024*1024)return jsonError(400,"Choose an image up to 2 MB.");
 const mime=file.type.toLowerCase(),bytes=new Uint8Array(await file.arrayBuffer()),extension=verifiedProductImageExtension(mime,bytes);
 if(!extension)return jsonError(400,"Image file type or content is not supported.");
 const admin=createAdminSupabaseClient();if(!admin)return jsonError(503,"Secure photo storage is not configured. Please contact the store administrator.");
 const path=user.id+"/"+crypto.randomUUID()+"."+extension;
 const {error:uploadError}=await admin.storage.from("customer-avatars").upload(path,bytes,{contentType:mime,cacheControl:"3600",upsert:false});
 if(uploadError)return jsonError(503,"Profile photo upload failed. Please try again.");
 return NextResponse.json({path},{headers:{"Cache-Control":"no-store"}});
}

/** Serve customer avatars through this application origin; Storage URLs never reach the browser. */
export async function GET(request: NextRequest) {
 const path = request.nextUrl.searchParams.get("path") ?? "";
 if (!path || path.length > 240 || path.includes("..") || path.startsWith("/") || path.includes("\\\\")) return jsonError(400, "Profile photo path is invalid.");
 const client = await createServerSupabaseClient();
 if (!client) return jsonError(503, "Account services are not configured.");
 const { data: { user }, error } = await client.auth.getUser();
 if (error || !user || !path.startsWith(user.id + "/")) return jsonError(404, "Profile photo was not found.");
 const admin = createAdminSupabaseClient();
 if (!admin) return jsonError(503, "Secure photo storage is not configured.");
 const { data, error: signError } = await admin.storage.from("customer-avatars").createSignedUrl(path, 60);
 if (signError || !data?.signedUrl) return jsonError(404, "Profile photo was not found.");
 const upstream = await fetch(data.signedUrl, { cache: "no-store" });
 if (!upstream.ok) return jsonError(404, "Profile photo was not found.");
 const contentType = upstream.headers.get("content-type")?.split(";")[0]?.toLowerCase() ?? "";
 if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(contentType)) return jsonError(415, "Profile photo format is not supported.");
 return new Response(await upstream.arrayBuffer(), { headers: { "Content-Type": contentType, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=300" } });
}
