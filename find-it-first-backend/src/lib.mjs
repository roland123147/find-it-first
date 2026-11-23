import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export { GetCommand, PutCommand, ScanCommand, UpdateCommand };
export const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});
export const s3 = new S3Client({});
export const ITEMS = process.env.ITEMS_TABLE;
export const CLAIMS = process.env.CLAIMS_TABLE;
export const BUCKET = process.env.PHOTOS_BUCKET;
export const CATEGORIES = ["PHONES", "BAGS", "KEYS", "CARDS", "CLOTHING", "OTHER"];

export const reply = (statusCode, data) => ({
  statusCode,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(data),
});
export const user = (e) => {
  const c = e.requestContext?.authorizer?.jwt?.claims ?? {};
  return { id: c.sub, email: c.email };
};
export const body = (e) => {
  try { return JSON.parse(e.body ?? "{}"); } catch { return {}; }
};
export const clean = (s, max) => String(s ?? "").trim().slice(0, max);
export const isConflict = (err) => err.name === "ConditionalCheckFailedException";

export const scanAll = async (table, filter, values, names) => {
  const out = [];
  let key;
  do {
    const r = await db.send(new ScanCommand({
      TableName: table,
      FilterExpression: filter,
      ExpressionAttributeValues: values,
      ExpressionAttributeNames: names,
      ExclusiveStartKey: key,
    }));
    out.push(...(r.Items ?? []));
    key = r.LastEvaluatedKey;
  } while (key && out.length < 2000);
  return out;
};

const signPhoto = (key) =>
  key ? getSignedUrl(s3, new GetObjectCommand({ Bucket: BUCKET, Key: key }), { expiresIn: 3600 }) : null;

// What anyone may see. Never includes the poster's id or email.
// Found cards (student ID, bank cards) are masked: no photo, no description.
export const publicItem = async (i) => {
  const masked = i.category === "CARDS" && i.type === "FOUND";
  return {
    itemId: i.itemId,
    type: i.type,
    status: i.status,
    category: i.category,
    title: masked ? "Card found. Ask at the handover point." : i.title,
    place: i.place,
    description: masked ? "" : i.description,
    photoUrl: masked ? null : await signPhoto(i.photoKey),
    secretQuestion: i.secretQuestion,
    createdAt: i.createdAt,
  };
};
