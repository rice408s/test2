import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ImageGenerator } from "@/components/image-generator";
import { SESSION_COOKIE_NAME, getUserBySessionToken } from "@/lib/auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = {
  title: "生图",
};

export const dynamic = "force-dynamic";

export default async function GeneratePage() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken || !(await getUserBySessionToken(sessionToken))) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>AI 生图</CardTitle>
          <CardDescription>仅登录用户可调用服务端生图接口</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ImageGenerator />
          <div className="text-sm text-muted-foreground">
            <Link href="/" className="underline underline-offset-4">
              返回主页
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
