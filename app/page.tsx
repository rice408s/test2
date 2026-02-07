import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  deleteSession,
  getUserBySessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ImageIcon, LogOut, History } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Home() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    redirect("/login");
  }

  const user = await getUserBySessionToken(sessionToken);
  if (!user) {
    redirect("/login");
  }

  async function logoutAction() {
    "use server";

    const store = await cookies();
    const token = store.get(SESSION_COOKIE_NAME)?.value;

    if (token) {
      await deleteSession(token);
    }

    store.set(SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: new Date(0),
    });

    redirect("/login");
  }

  const displayName = user.displayName || user.email.split("@")[0];
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted">
      <header className="border-b bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium">{displayName}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <form action={logoutAction}>
            <Button variant="ghost" size="sm" type="submit">
              <LogOut className="mr-2 h-4 w-4" />
              退出登录
            </Button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">
            你好，{displayName}
          </h1>
          <p className="mt-1 text-muted-foreground">
            欢迎回来，请选择要使用的功能。
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link href="/generate" className="group">
            <Card className="h-full transition-shadow hover:shadow-lg">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <ImageIcon className="h-5 w-5 text-primary" />
                </div>
                <CardTitle>AI 生图</CardTitle>
                <CardDescription>
                  使用 AI 模型根据文字描述生成图片
                </CardDescription>
              </CardHeader>
              <CardContent>
                <span className="text-sm text-primary group-hover:underline">
                  开始使用 &rarr;
                </span>
              </CardContent>
            </Card>
          </Link>

          <Link href="/history" className="group">
            <Card className="h-full transition-shadow hover:shadow-lg">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <History className="h-5 w-5 text-primary" />
                </div>
                <CardTitle>生成历史</CardTitle>
                <CardDescription>
                  查看之前生成的所有图片记录
                </CardDescription>
              </CardHeader>
              <CardContent>
                <span className="text-sm text-primary group-hover:underline">
                  查看记录 &rarr;
                </span>
              </CardContent>
            </Card>
          </Link>
        </div>
      </main>
    </div>
  );
}
