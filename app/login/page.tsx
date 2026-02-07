import Link from "next/link";
import { AuthPanel } from "@/components/auth-panel";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = {
  title: "登录 / 注册",
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>账号登录</CardTitle>
          <CardDescription>支持注册新账号并登录</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <AuthPanel />
          <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground">
            <Link href="/" className="underline underline-offset-4">
              返回首页
            </Link>
            <Link href="/generate" className="underline underline-offset-4">
              去生图页
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
