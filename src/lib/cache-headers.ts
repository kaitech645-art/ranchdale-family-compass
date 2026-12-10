const PRIVATE_PATH_PREFIXES = [
  '/_serverFn',
  '/api/',
  '/dashboard',
  '/admin',
  '/staff',
  '/auth',
  '/reset-password',
  '/uniforms/account',
  '/uniforms/checkout',
  '/uniforms/orders',
] as const;

export function isPrivateOrServerFnPath(pathname: string): boolean {
  return PRIVATE_PATH_PREFIXES.some(
    (prefix) =>
      pathname === prefix ||
      pathname.startsWith(prefix.endsWith('/') ? prefix : `${prefix}/`),
  );
}

export function applyPrivateNoStoreHeaders(request: Request, response: Response): Response {
  const url = new URL(request.url, 'http://localhost');
  if (!isPrivateOrServerFnPath(url.pathname)) {
    return response;
  }

  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'private, no-store');
  headers.set('Pragma', 'no-cache');
  const existingVary = headers.get('Vary');
  if (!existingVary) {
    headers.set('Vary', 'Authorization, Cookie');
  } else if (!existingVary.toLowerCase().includes('authorization')) {
    headers.set('Vary', `${existingVary}, Authorization`);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
