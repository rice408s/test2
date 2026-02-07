import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getUserBySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { getGeneratedImagesByUser } from "@/lib/images";

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const user = sessionToken ? await getUserBySessionToken(sessionToken) : null;

    if (!user) {
      return NextResponse.json(
        { ok: false, message: "请先登录" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
    const pageSize = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("pageSize") ?? "20", 10))
    );
    const offset = (page - 1) * pageSize;

    const { images, total } = await getGeneratedImagesByUser(
      user.id,
      pageSize,
      offset
    );

    return NextResponse.json({ ok: true, images, total });
  } catch {
    return NextResponse.json(
      { ok: false, message: "获取历史记录失败" },
      { status: 500 }
    );
  }
}
