import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  createSession,
  getSessionCookieOptions,
  registerUser,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body?.email === "string" ? body.email : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const displayName =
      typeof body?.displayName === "string" ? body.displayName : "";

    if (!email || !password) {
      return NextResponse.json(
        { ok: false, message: "请填写邮箱和密码" },
        { status: 400 }
      );
    }

    const result = await registerUser({ email, password, displayName });
    if (!result.ok) {
      return NextResponse.json(result, { status: 400 });
    }

    const { sessionToken, expiresAt } = await createSession(result.user.id);
    const cookieStore = await cookies();
    cookieStore.set(
      SESSION_COOKIE_NAME,
      sessionToken,
      getSessionCookieOptions(expiresAt)
    );

    return NextResponse.json({
      ok: true,
      message: "注册成功",
      user: result.user,
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: "注册失败，请稍后再试" },
      { status: 500 }
    );
  }
}
