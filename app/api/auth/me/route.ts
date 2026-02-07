import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getUserBySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (!sessionToken) {
      return NextResponse.json({ ok: true, authenticated: false, user: null });
    }

    const user = await getUserBySessionToken(sessionToken);

    if (!user) {
      cookieStore.set(SESSION_COOKIE_NAME, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        expires: new Date(0),
      });
      return NextResponse.json({ ok: true, authenticated: false, user: null });
    }

    return NextResponse.json({ ok: true, authenticated: true, user });
  } catch {
    return NextResponse.json(
      { ok: false, message: "获取登录状态失败" },
      { status: 500 }
    );
  }
}
