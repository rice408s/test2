import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ImageHistory } from "@/components/image-history";
import { SESSION_COOKIE_NAME, getUserBySessionToken } from "@/lib/auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = {
  title: "生成历史",
};

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken || !(await getUserBySessionToken(sessionToken))) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <Card className="w-full max-w-4xl">
        <CardHeader>
          <CardTitle>生成历史</CardTitle>
          <CardDescription>查看你之前使用 AI 生成的所有图片</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ImageHistory />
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
