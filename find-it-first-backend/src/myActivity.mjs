import { db, GetCommand, ITEMS, CLAIMS, scanAll, reply, user, publicItem } from "./lib.mjs";

// GET /me   (signed in) -> my posts (with claims on them) and my claims
export const handler = async (e) => {
  const u = user(e);
  const mine = await scanAll(ITEMS, "createdBy = :u", { ":u": u.id });
  const claims = await scanAll(CLAIMS);

  const myItems = await Promise.all(mine.map(async (i) => ({
    ...(await publicItem(i)),
    claims: claims.filter((c) => c.itemId === i.itemId).map((c) => ({
      claimId: c.claimId, answer: c.answer, status: c.status, createdAt: c.createdAt,
      claimantEmail: c.status === "APPROVED" ? c.claimantEmail : undefined, // revealed only after approval
    })),
  })));

  const myClaims = await Promise.all(
    claims.filter((c) => c.claimantId === u.id).map(async (c) => {
      const { Item: item } = await db.send(new GetCommand({ TableName: ITEMS, Key: { itemId: c.itemId } }));
      return {
        claimId: c.claimId, status: c.status, createdAt: c.createdAt,
        item: item ? await publicItem(item) : null,
        finderEmail: c.status === "APPROVED" && item ? item.createdByEmail : undefined,
      };
    }),
  );
  return reply(200, { myItems, myClaims });
};
