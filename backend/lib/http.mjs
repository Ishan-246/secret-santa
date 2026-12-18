// HTTP helpers shared by every Lambda.
// Errors always go back as {"error": "message"} with a 4xx status.

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function json(status, body) {
  return {
    statusCode: status,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

// Parses the JSON body. Throws 400 if it is missing or not a JSON object.
export function parseBody(event) {
  let raw = event.body ?? '';
  if (event.isBase64Encoded) raw = Buffer.from(raw, 'base64').toString('utf8');
  if (!raw) throw new HttpError(400, 'Request body is required');
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'Request body must be valid JSON');
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object');
  }
  return body;
}

// Returns a trimmed string, or throws 400 if it is missing, empty or too long.
export function requireString(body, field, maxLength) {
  const value = body[field];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, `${field} is required`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new HttpError(400, `${field} must be at most ${maxLength} characters`);
  }
  return trimmed;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// The {id} in /groups/{id}/... Anything that is not a group id shape is a 404.
export function groupIdParam(event) {
  const id = (event.pathParameters?.id ?? '').toLowerCase();
  if (!UUID.test(id)) throw new HttpError(404, 'Group not found');
  return id;
}

// Wraps a handler: HttpError becomes its status, anything else becomes 500.
// Logs the route and the error message only, never the request body.
export function handler(fn) {
  return async (event, context) => {
    try {
      return await fn(event, context);
    } catch (err) {
      if (err instanceof HttpError) {
        console.log(JSON.stringify({ level: 'warn', route: event.routeKey, status: err.status, error: err.message }));
        return json(err.status, { error: err.message });
      }
      console.error(JSON.stringify({ level: 'error', route: event.routeKey, error: err.message, name: err.name, stack: err.stack }));
      return json(500, { error: 'Something went wrong' });
    }
  };
}
