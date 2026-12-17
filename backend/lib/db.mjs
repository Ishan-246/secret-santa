// DynamoDB access shared by every Lambda. One table, see CLAUDE.md for the item layout.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';

export const TABLE = process.env.TABLE_NAME;

// Created once per Lambda container and reused across requests.
export const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});

// Key builders, so the "GROUP#..." strings are written in one place.
export const keys = {
  meta: (groupId) => ({ PK: `GROUP#${groupId}`, SK: 'META' }),
  member: (groupId, userId) => ({ PK: `GROUP#${groupId}`, SK: `MEMBER#${userId}` }),
  exclusion: (groupId, a, b) => {
    const [x, y] = [a, b].sort();
    return { PK: `GROUP#${groupId}`, SK: `EXCL#${x}#${y}` };
  },
  match: (groupId, santaId) => ({ PK: `GROUP#${groupId}`, SK: `MATCH#${santaId}` }),
  invite: (code) => ({ PK: `INVITE#${code}`, SK: 'INVITE' }),
  userIndex: (userId, groupId) => ({ GSI1PK: `USER#${userId}`, GSI1SK: `GROUP#${groupId}` }),
};

export async function getItem(key) {
  const res = await ddb.send(new GetCommand({ TableName: TABLE, Key: key }));
  return res.Item;
}
