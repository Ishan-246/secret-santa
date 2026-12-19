// DELETE /groups/{id}
// Organiser only. Deletes the group's META, members (and with them each
// member's "my groups" index row), off-limits pairs, matches and invite code.
// 204 with no body; 403 if not the organiser; 404 if no such group.
import { handler, groupIdParam } from '../../lib/http.mjs';
import { getCallerId } from '../../lib/auth.mjs';
import { loadGroupForOrganiser } from '../../lib/db.mjs';
import { deleteGroupItems } from '../../lib/deleteGroup.mjs';

export const lambdaHandler = handler(async (event) => {
  const userId = getCallerId(event);
  const groupId = groupIdParam(event);
  const meta = await loadGroupForOrganiser(groupId, userId);

  const deleted = await deleteGroupItems(groupId, meta);
  console.log(JSON.stringify({ level: 'info', msg: 'group deleted', items: deleted }));
  return { statusCode: 204 };
});
