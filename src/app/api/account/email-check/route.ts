import { NextResponse, type NextRequest } from "next/server";
import { consumeRequestRateLimit, jsonError } from "@/lib/security/request";
import { resolveMx } from "node:dns/promises";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COMMON_DOMAINS = ["gmail.com","outlook.com","hotmail.com","yahoo.com","icloud.com","proton.me","protonmail.com","live.com","yandex.com"];
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]; row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const current = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[b.length];
}
function domainSuggestion(domain: string): string | null {
  const match = COMMON_DOMAINS.map((candidate) => ({ candidate, score: distance(domain, candidate) }))
    .filter((item) => item.score <= 1).sort((a,b) => a.score-b.score)[0];
  return match?.candidate ?? null;
}
export async function POST(request: NextRequest) {
  const limited = await consumeRequestRateLimit(request, "email-domain-check", 3600, 20);
  if (limited === "limited") return jsonError(429, "Too many email checks. Please try again later.");
  if (limited === "unavailable") return jsonError(503, "Email verification is temporarily unavailable. Please try again.");

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ valid:false, message:"Enter a valid email address." }, { status:400 }); }
  const email = body && typeof body === "object" && "email" in body && typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ valid:false, message:"Enter a valid email address." }, { status:400 });
  }
  const domain = email.split("@")[1];
  const suggestion = domainSuggestion(domain);
  if (suggestion && suggestion !== domain) {
    return NextResponse.json({ valid:false, suggestion:email.replace(/@[^@]+$/, "@"+suggestion) }, { status:422 });
  }
  try {
    const records = await resolveMx(domain);
    if (records.length === 0) return NextResponse.json({ valid:false, message:"This email domain cannot receive email. Check the address before requesting a code." }, { status:422 });
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
    if (code === "ENOTFOUND" || code === "ENODATA" || code === "NXDOMAIN") {
      return NextResponse.json({ valid:false, message:"This email domain does not appear to exist. Check the spelling." }, { status:422 });
    }
    return NextResponse.json({ valid:false, message:"We could not verify this email domain right now. Please try again." }, { status:503 });
  }
  return NextResponse.json({ valid:true }, { headers:{ "Cache-Control":"no-store" } });
}
