import { scanAll, ITEMS, reply, publicItem } from "./lib.mjs";

// GET /items?type=FOUND|LOST&category=BAGS   (public)
export const handler = async (e) => {
  const q = e.queryStringParameters ?? {};
  const type = q.type === "LOST" ? "LOST" : "FOUND";
  let filter = "#t = :t AND #s = :s AND #ttl > :now";
  const values = { ":t": type, ":s": "OPEN", ":now": Math.floor(Date.now() / 1000) };
  if (q.category) { filter += " AND category = :c"; values[":c"] = q.category.toUpperCase(); }
  const items = await scanAll(ITEMS, filter, values, { "#t": "type", "#s": "status", "#ttl": "ttl" });
  items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return reply(200, await Promise.all(items.slice(0, 100).map(publicItem)));
};
