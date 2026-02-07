"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type GenerateResponse = {
  ok: boolean;
  message?: string;
  imageUrls?: string[];
  requestId?: string | null;
  model?: string | null;
};

export function ImageGenerator() {
  const [prompt, setPrompt] = useState(
    "星际穿越，黑洞，黑洞里冲出一辆快支离破碎的复古列车，抢视觉冲击力，电影大片，末日既视感，动感，对比色，oc渲染，光线追踪，动态模糊，景深，超现实主义，深蓝，画面通过细腻的丰富的色彩层次塑造主体与场景，质感真实，暗黑风背景的光影效果营造出氛围，整体兼具艺术幻想感，夸张的广角透视效果，耀光，反射，极致的光影，强引力，吞噬"
  );
  const [size, setSize] = useState("1920x1920");
  const [referenceImageUrl, setReferenceImageUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [requestId, setRequestId] = useState<string>("");
  const [model, setModel] = useState<string>("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("");
    setImageUrls([]);
    setRequestId("");

    try {
      const response = await fetch("/api/images/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt,
          size,
          ...(referenceImageUrl.trim() ? { image: referenceImageUrl.trim() } : {}),
        }),
      });

      const data = (await response.json()) as GenerateResponse;

      if (!response.ok || !data.ok) {
        setMessage(data.message ?? "生成失败，请稍后再试");
        return;
      }

      setImageUrls(data.imageUrls ?? []);
      setRequestId(data.requestId ?? "");
      setModel(data.model ?? "");
      setMessage("生成成功");
    } catch {
      setMessage("请求失败，请稍后再试");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label htmlFor="prompt" className="text-sm font-medium">
            提示词
          </label>
          <textarea
            id="prompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            className="min-h-40 w-full rounded-md border bg-background px-3 py-2 text-sm"
            placeholder="输入你想生成的画面描述"
            required
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="size" className="text-sm font-medium">
            尺寸
          </label>
          <select
            id="size"
            value={size}
            onChange={(event) => setSize(event.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            <option value="1920x1920">1920x1920（方形）</option>
            <option value="2560x1440">2560x1440（16:9）</option>
            <option value="1440x2560">1440x2560（9:16 竖版）</option>
            <option value="2048x2048">2048x2048（大方形）</option>
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="referenceImageUrl" className="text-sm font-medium">
            参考图 URL（可选，填写后为图生图模式）
          </label>
          <input
            id="referenceImageUrl"
            type="url"
            value={referenceImageUrl}
            onChange={(event) => setReferenceImageUrl(event.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            placeholder="https://example.com/reference.jpg"
          />
          {referenceImageUrl.trim() && (
            <div className="mt-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={referenceImageUrl.trim()}
                alt="参考图预览"
                className="max-h-40 rounded-md border object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
                onLoad={(e) => {
                  (e.target as HTMLImageElement).style.display = "block";
                }}
              />
            </div>
          )}
        </div>

        <Button className="w-full" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "生成中..." : referenceImageUrl.trim() ? "开始图生图" : "开始生图"}
        </Button>
      </form>

      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      {model ? <p className="text-xs text-muted-foreground">模型: {model}</p> : null}
      {requestId ? (
        <p className="text-xs text-muted-foreground break-all">Request ID: {requestId}</p>
      ) : null}

      {imageUrls.length > 0 ? (
        <div className="space-y-3">
          {imageUrls.map((url) => (
            <div key={url} className="space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt="生成图片"
                className="w-full rounded-lg border object-cover"
              />
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-muted-foreground underline underline-offset-4 break-all"
              >
                打开原图链接
              </a>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
