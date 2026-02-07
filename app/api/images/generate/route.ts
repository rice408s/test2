import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getUserBySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { ensureImagesSchema, saveGeneratedImage } from "@/lib/images";

const ARK_IMAGE_ENDPOINT =
  "https://ark.cn-beijing.volces.com/api/v3/images/generations";
const DEFAULT_MODEL = "doubao-seedream-4-5-251128";

type ArkImageResponse = {
  data?: Array<{ url?: string; b64_json?: string }>;
  created?: number;
  model?: string;
  request_id?: string;
};

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const user = sessionToken ? await getUserBySessionToken(sessionToken) : null;

    if (!user) {
      return NextResponse.json(
        { ok: false, message: "请先登录后再使用生图功能" },
        { status: 401 }
      );
    }

    const apiKey = process.env.ARK_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { ok: false, message: "服务端未配置 ARK_API_KEY" },
        { status: 500 }
      );
    }

    const body = await request.json();
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    const size = typeof body?.size === "string" ? body.size : "1920x1920";
    const model =
      typeof body?.model === "string"
        ? body.model
        : process.env.ARK_IMAGE_MODEL || DEFAULT_MODEL;
    const image =
      typeof body?.image === "string" && body.image.trim()
        ? body.image.trim()
        : undefined;

    if (!prompt) {
      return NextResponse.json(
        { ok: false, message: "prompt 不能为空" },
        { status: 400 }
      );
    }

    const arkRequestBody: Record<string, unknown> = {
      model,
      prompt,
      sequential_image_generation: "disabled",
      response_format: "url",
      size,
      stream: false,
      watermark: true,
    };
    if (image) {
      arkRequestBody.image = image;
    }

    const upstreamResponse = await fetch(ARK_IMAGE_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(arkRequestBody),
      cache: "no-store",
    });

    const upstreamData = (await upstreamResponse.json()) as ArkImageResponse & {
      error?: { message?: string };
    };

    if (!upstreamResponse.ok) {
      return NextResponse.json(
        {
          ok: false,
          message:
            upstreamData?.error?.message ??
            "生图接口调用失败，请稍后重试",
        },
        { status: upstreamResponse.status }
      );
    }

    const imageUrls =
      upstreamData.data
        ?.map((item) => item.url)
        .filter((url): url is string => Boolean(url)) ?? [];

    const resolvedModel = upstreamData.model ?? model;
    const resolvedRequestId = upstreamData.request_id ?? null;

    // Save each generated image to the database
    await ensureImagesSchema();
    for (const url of imageUrls) {
      await saveGeneratedImage({
        userId: user.id,
        prompt,
        size,
        model: resolvedModel,
        imageUrl: url,
        requestId: resolvedRequestId,
        sourceImageUrl: image ?? null,
      });
    }

    return NextResponse.json({
      ok: true,
      imageUrls,
      created: upstreamData.created ?? null,
      model: resolvedModel,
      requestId: resolvedRequestId,
    });
  } catch (err) {
    console.error("[generate] unhandled error:", err);
    return NextResponse.json(
      { ok: false, message: "请求失败，请稍后再试" },
      { status: 500 }
    );
  }
}
