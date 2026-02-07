"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type Mode = "login" | "register";

type AuthUser = {
  id: string;
  email: string;
  displayName: string | null;
};

type MeResponse = {
  ok: boolean;
  authenticated?: boolean;
  user?: AuthUser | null;
};

export function AuthPanel() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    void loadCurrentUser();
  }, []);

  async function loadCurrentUser() {
    setIsChecking(true);
    try {
      const response = await fetch("/api/auth/me", {
        method: "GET",
        cache: "no-store",
      });
      const data = (await response.json()) as MeResponse;
      if (data.ok && data.authenticated && data.user) {
        setCurrentUser(data.user);
      } else {
        setCurrentUser(null);
      }
    } catch {
      setCurrentUser(null);
    } finally {
      setIsChecking(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, displayName }),
      });
      const data = (await response.json()) as { ok: boolean; message?: string };

      if (!response.ok || !data.ok) {
        setMessage(data.message ?? "操作失败，请重试");
        return;
      }

      setMessage(mode === "login" ? "登录成功" : "注册成功");
      setPassword("");
      await loadCurrentUser();
      router.refresh();
    } catch {
      setMessage("请求失败，请稍后再试");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLogout() {
    setMessage("");
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      const data = (await response.json()) as { message?: string };
      setCurrentUser(null);
      setMessage(data.message ?? "已退出登录");
      router.refresh();
    } catch {
      setMessage("退出失败，请稍后再试");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isChecking) {
    return <p className="text-sm text-muted-foreground">正在检查登录状态...</p>;
  }

  if (currentUser) {
    return (
      <div className="space-y-4">
        <div className="rounded-md border bg-muted/30 p-4">
          <p className="font-medium">你已登录</p>
          <p className="mt-1 text-sm text-muted-foreground break-all">
            邮箱: {currentUser.email}
          </p>
          {currentUser.displayName ? (
            <p className="text-sm text-muted-foreground">
              昵称: {currentUser.displayName}
            </p>
          ) : null}
        </div>
        <Button
          className="w-full"
          variant="outline"
          onClick={handleLogout}
          disabled={isSubmitting}
        >
          退出登录
        </Button>
        {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant={mode === "login" ? "default" : "outline"}
          onClick={() => {
            setMode("login");
            setMessage("");
          }}
          disabled={isSubmitting}
        >
          登录
        </Button>
        <Button
          type="button"
          variant={mode === "register" ? "default" : "outline"}
          onClick={() => {
            setMode("register");
            setMessage("");
          }}
          disabled={isSubmitting}
        >
          注册
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {mode === "register" ? (
          <div className="space-y-1">
            <label className="text-sm font-medium" htmlFor="displayName">
              昵称（可选）
            </label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              placeholder="请输入昵称"
              autoComplete="nickname"
            />
          </div>
        ) : null}

        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor="email">
            邮箱
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor="password">
            密码
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            placeholder="至少 8 位"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            minLength={8}
          />
        </div>

        <Button className="w-full" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "提交中..." : mode === "login" ? "登录" : "创建账号"}
        </Button>
      </form>

      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
    </div>
  );
}
