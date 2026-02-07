"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type GeneratedImage = {
  id: string;
  prompt: string;
  size: string;
  model: string;
  imageUrl: string;
  requestId: string | null;
  sourceImageUrl: string | null;
  createdAt: string;
};

const PAGE_SIZE = 20;

export function ImageHistory() {
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchHistory() {
      setLoading(true);
      setError("");

      try {
        const res = await fetch(
          `/api/images/history?page=${page}&pageSize=${PAGE_SIZE}`
        );
        const data = await res.json();

        if (!res.ok || !data.ok) {
          if (!cancelled) setError(data.message ?? "获取历史记录失败");
          return;
        }

        if (!cancelled) {
          setImages(data.images);
          setTotal(data.total);
        }
      } catch {
        if (!cancelled) setError("请求失败，请稍后再试");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchHistory();
    return () => {
      cancelled = true;
    };
  }, [page]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  if (loading) {
    return <p className="text-sm text-muted-foreground">加载中...</p>;
  }

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (images.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">暂无生成记录，快去试试 AI 生图吧！</p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((img) => (
          <Card key={img.id} className="overflow-hidden">
            <a href={img.imageUrl} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.imageUrl}
                alt={img.prompt}
                className="aspect-square w-full object-cover"
              />
            </a>
            <CardHeader className="p-3 pb-1">
              <CardTitle className="line-clamp-2 text-sm">{img.prompt}</CardTitle>
              <CardDescription className="text-xs">
                {img.sourceImageUrl && (
                  <span className="mr-1 inline-block rounded bg-primary/10 px-1.5 py-0.5 text-primary">
                    图生图
                  </span>
                )}
                {img.size} &middot; {new Date(img.createdAt).toLocaleString("zh-CN")}
              </CardDescription>
            </CardHeader>
            <CardContent className="px-3 pb-3 pt-0">
              <p className="text-xs text-muted-foreground">{img.model}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            上一页
          </Button>
          <span className="text-sm text-muted-foreground">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            下一页
          </Button>
        </div>
      )}
    </div>
  );
}
