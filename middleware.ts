import { NextResponse, type NextRequest } from "next/server";
export function middleware(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("edition");
  const asked = q === "signature" || q === "comic" ? q : null;
  const edition = asked ?? (req.cookies.get("edition")?.value === "comic" ? "comic" : "signature");
  const url = req.nextUrl.clone();
  url.pathname = edition === "signature" ? "/signature" : "/";
  const res = edition === "signature" ? NextResponse.rewrite(url) : NextResponse.next();
  if (asked) res.cookies.set("edition", asked, { path: "/", maxAge: 31536000, sameSite: "lax" });
  return res;
}
export const config = { matcher: "/" };
