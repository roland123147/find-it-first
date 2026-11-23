import { db, GetCommand, UpdateCommand, ITEMS, CLAIMS, reply, user, body, isConflict } from "./lib.mjs";

// POST /claims/{claimId}/decision {decision: "APPROVE" | "REJECT"}   (signed in, item owner only)
export const handler = async (e) => {
  const u = user(e);
  const { decision } = body(e);
  if (!["APPROVE", "REJECT"].includes(decision)) return reply(400, { error: "Invalid decision." });

  const { Item: claim } = await db.send(new GetCommand({ TableName: CLAIMS, Key: { claimId: e.pathParameters.claimId } }));
  if (!claim) return reply(404, { error: "Not found" });
  const { Item: item } = await db.send(new GetCommand({ TableName: ITEMS, Key: { itemId: claim.itemId } }));
  if (!item || item.createdBy !== u.id) return reply(403, { error: "Not allowed." });
  if (claim.status !== "PENDING") return reply(409, { error: "Already decided." });

  if (decision === "APPROVE") {
    try {
      await db.send(new UpdateCommand({
        TableName: ITEMS, Key: { itemId: item.itemId },
        UpdateExpression: "SET #s = :c", ConditionExpression: "#s = :o",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":c": "CLAIMED", ":o": "OPEN" }, // only one claim can win
      }));
    } catch (err) {
      if (isConflict(err)) return reply(409, { error: "This item was already claimed." });
      throw err;
    }
  }
  const status = decision === "APPROVE" ? "APPROVED" : "REJECTED";
  await db.send(new UpdateCommand({
    TableName: CLAIMS, Key: { claimId: claim.claimId },
    UpdateExpression: "SET #s = :n, decidedAt = :t",
    ExpressionAttributeNames: { "#s": "status" },
    ExpressionAttributeValues: { ":n": status, ":t": new Date().toISOString() },
  }));
  return reply(200, { status });
};
