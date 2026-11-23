import { db, GetCommand, ITEMS, reply, publicItem } from "./lib.mjs";

// GET /items/{id}   (public)
export const handler = async (e) => {
  const r = await db.send(new GetCommand({ TableName: ITEMS, Key: { itemId: e.pathParameters.id } }));
  if (!r.Item) return reply(404, { error: "Not found" });
  return reply(200, await publicItem(r.Item));
};
