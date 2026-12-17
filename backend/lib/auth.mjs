// Who is calling? API Gateway has already checked the Cognito ID token
// (JWT authorizer), so we only read the verified claims it passes on.
// The caller id always comes from here, never from the request body.
import { HttpError } from './http.mjs';

export function getCallerId(event) {
  const sub = event.requestContext?.authorizer?.jwt?.claims?.sub;
  if (!sub) throw new HttpError(403, 'Not signed in');
  return sub;
}
