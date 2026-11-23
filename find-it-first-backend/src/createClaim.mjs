import { db, GetCommand, PutCommand, ITEMS, CLAIMS, reply, user, body, clean, isConflict } from "./lib.mjs";

// POST /items/{id}/claims {answer}   (signed in)
export const handler = async (e) => {
  const u = user(e);
  const itemId = e.pathParameters.id;
  const answer = clean(body(e).answer, 300);
  if (!answer) return reply(400, { error: "Write your answer." });

  const { Item: item } = await db.send(new GetCommand({ TableName: ITEMS, Key: { itemId } }));
  if (!item || item.type !== "FOUND" || item.status !== "OPEN")
    return reply(409, { error: "This item can't be claimed." });
  if (item.createdBy === u.id) return reply(400, { error: "You posted this item." });

  try {
    await db.send(new PutCommand({
      TableName: CLAIMS,
      Item: {
        claimId: `${itemId}_${u.id}`, itemId, claimantId: u.id, claimantEmail: u.email,
        answer, status: "PENDING", createdAt: new Date().toISOString(),
      },
      ConditionExpression: "attribute_not_exists(claimId)", // one claim per person per item
    }));
  } catch (err) {
    if (isConflict(err)) return reply(409, { error: "You already claimed this item." });
    throw err;
  }
  return reply(201, { ok: true });
};
