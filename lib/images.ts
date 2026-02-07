import "server-only";
import { randomUUID } from "crypto";
import { dbQuery } from "@/lib/db";

declare global {
  var __imagesSchemaReadyPromise: Promise<void> | undefined;
}

type DbGeneratedImageRow = {
  id: string;
  user_id: string;
  prompt: string;
  size: string;
  model: string;
  image_url: string;
  request_id: string | null;
  source_image_url: string | null;
  created_at: Date;
};

export type GeneratedImage = {
  id: string;
  userId: string;
  prompt: string;
  size: string;
  model: string;
  imageUrl: string;
  requestId: string | null;
  sourceImageUrl: string | null;
  createdAt: string;
};

function toGeneratedImage(row: DbGeneratedImageRow): GeneratedImage {
  return {
    id: row.id,
    userId: row.user_id,
    prompt: row.prompt,
    size: row.size,
    model: row.model,
    imageUrl: row.image_url,
    requestId: row.request_id,
    sourceImageUrl: row.source_image_url,
    createdAt: row.created_at.toISOString(),
  };
}

export async function ensureImagesSchema() {
  if (!global.__imagesSchemaReadyPromise) {
    global.__imagesSchemaReadyPromise = (async () => {
      await dbQuery(`
        create table if not exists generated_images (
          id text primary key,
          user_id text not null references app_users(id) on delete cascade,
          prompt text not null,
          size text not null,
          model text not null,
          image_url text not null,
          request_id text,
          created_at timestamptz not null default now()
        )
      `);

      await dbQuery(
        `alter table generated_images add column if not exists source_image_url text`
      );

      await dbQuery(
        `create index if not exists generated_images_user_id_idx on generated_images (user_id)`
      );
      await dbQuery(
        `create index if not exists generated_images_created_at_idx on generated_images (created_at desc)`
      );
    })();
  }

  await global.__imagesSchemaReadyPromise;
}

export async function saveGeneratedImage(params: {
  userId: string;
  prompt: string;
  size: string;
  model: string;
  imageUrl: string;
  requestId: string | null;
  sourceImageUrl?: string | null;
}) {
  await ensureImagesSchema();

  await dbQuery(
    `insert into generated_images (id, user_id, prompt, size, model, image_url, request_id, source_image_url)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      randomUUID(),
      params.userId,
      params.prompt,
      params.size,
      params.model,
      params.imageUrl,
      params.requestId,
      params.sourceImageUrl ?? null,
    ]
  );
}

export async function getGeneratedImagesByUser(
  userId: string,
  limit: number = 20,
  offset: number = 0
): Promise<{ images: GeneratedImage[]; total: number }> {
  await ensureImagesSchema();

  const countResult = await dbQuery<{ count: string }>(
    `select count(*)::text as count from generated_images where user_id = $1`,
    [userId]
  );
  const total = parseInt(countResult.rows[0]?.count ?? "0", 10);

  const result = await dbQuery<DbGeneratedImageRow>(
    `select id, user_id, prompt, size, model, image_url, request_id, source_image_url, created_at
     from generated_images
     where user_id = $1
     order by created_at desc
     limit $2 offset $3`,
    [userId, limit, offset]
  );

  return {
    images: result.rows.map(toGeneratedImage),
    total,
  };
}
