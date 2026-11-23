import { randomUUID } from "node:crypto";
import { db, PutCommand, ITEMS, CATEGORIES, reply, user, body, clean } from "./lib.mjs";

const LOOKS_SENSITIVE = /(?:\d[\s-]?){8,}/; // phone-like or ID-like numbers

// POST /items   (signed in)
export const handler = async (e) => {
  const u = user(e);
  const b = body(e);
  const type = b.type === "LOST" ? "LOST" : "FOUND";
  const category = String(b.category ?? "").toUpperCase();
  const title = clean(b.title, 80);
  const place = clean(b.place, 80);
  const description = clean(b.description, 500);
  const secretQuestion = clean(b.secretQuestion, 120);

  if (!CATEGORIES.includes(category) || !title || !place)
    return reply(400, { error: "Add a category, a title and a place." });
  if (type === "FOUND" && !secretQuestion)
    return reply(400, { error: "Add one question only the owner could answer." });
  if (LOOKS_SENSITIVE.test(`${title} ${description} ${secretQuestion}`))
    return reply(400, { error: "Please don't include phone or ID numbers." });

  const photoKey = b.photoKey ? String(b.photoKey) : null;
  if (photoKey && !photoKey.startsWith(`photos/${u.id}/`)) return reply(400, { error: "Invalid photo." });

  const now = new Date();
  const item = {
    itemId: randomUUID(), type, status: "OPEN", category, title, place, description, photoKey,
    secretQuestion: type === "FOUND" ? secretQuestion : undefined,
    createdBy: u.id, createdByEmail: u.email, createdAt: now.toISOString(),
    ttl: Math.floor(now.getTime() / 1000) + 90 * 86400, // hidden from lists after 90 days, then deleted
  };
  await db.send(new PutCommand({ TableName: ITEMS, Item: item }));
  return reply(201, { itemId: item.itemId });
};
