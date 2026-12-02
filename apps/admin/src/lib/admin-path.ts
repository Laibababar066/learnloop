export const ADMIN_BASE_PATH = '/admin';

export function adminPath(path: string): string {
  return `${ADMIN_BASE_PATH}${path.startsWith('/') ? path : `/${path}`}`;
}