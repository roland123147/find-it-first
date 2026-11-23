import { db, UpdateCommand, ITEMS, reply, user, isConflict } from "./lib.mjs";

// POST /items/{id}/returned   (signed in, poster only) -> closes a found or lost post
export const handler = async (e) => {
  const u = user(e);
  try {
    await db.send(new UpdateCommand({
      TableName: ITEMS, Key: { itemId: e.pathParameters.id },
      UpdateExpression: "SET #s = :r", ConditionExpression: "createdBy = :u AND #s <> :r",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: { ":r": "RETURNED", ":u": u.id },
    }));
  } catch (err) {
    if (isConflict(err)) return reply(403, { error: "Not allowed." });
    throw err;
  }
  return reply(200, { status: "RETURNED" });
};
