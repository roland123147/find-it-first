import { randomUUID } from "node:crypto";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { s3, BUCKET, reply, user, body } from "./lib.mjs";

const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// POST /uploads {contentType}   (signed in) -> form fields for a direct S3 upload, max 600 KB
export const handler = async (e) => {
  const { id } = user(e);
  const { contentType } = body(e);
  const ext = TYPES[contentType];
  if (!ext) return reply(400, { error: "Use a JPEG, PNG or WebP photo." });
  const key = `photos/${id}/${randomUUID()}.${ext}`;
  const post = await createPresignedPost(s3, {
    Bucket: BUCKET,
    Key: key,
    Fields: { "Content-Type": contentType },
    Conditions: [["content-length-range", 1, 600000], ["eq", "$Content-Type", contentType]],
    Expires: 300,
  });
  return reply(200, { key, url: post.url, fields: post.fields });
};
