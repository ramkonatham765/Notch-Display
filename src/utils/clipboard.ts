import { ClipboardItem } from '../types/vayli';

const SECRET_PREFIXES = ['1password:', 'bitwarden:', 'keepass:', 'otpauth://', 'sk_live_', 'ghp_'];

export function isPasswordManagerLike(text: string, sourceApp = ''): boolean {
  const lowerApp = sourceApp.toLowerCase();
  if (
    lowerApp.includes('1password') ||
    lowerApp.includes('bitwarden') ||
    lowerApp.includes('keepass') ||
    lowerApp.includes('dashlane')
  ) {
    return true;
  }
  const trimmed = text.trim().toLowerCase();
  return SECRET_PREFIXES.some((prefix) => trimmed.startsWith(prefix));
}

export function sortClipboardItems(items: ClipboardItem[]): ClipboardItem[] {
  return [...items].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.copiedAt - a.copiedAt;
  });
}

export function filterClipboardItems(
  items: ClipboardItem[],
  query: string,
  kindFilter: 'all' | 'text' | 'link' | 'image',
  skipPasswords = true
): ClipboardItem[] {
  const q = query.trim().toLowerCase();
  return sortClipboardItems(items).filter((item) => {
    if (skipPasswords && isPasswordManagerLike(item.content, item.sourceApp)) {
      return false;
    }
    if (kindFilter !== 'all' && item.kind !== kindFilter) {
      return false;
    }
    if (!q) return true;
    const haystack = `${item.title ?? ''} ${item.content} ${item.sourceApp}`.toLowerCase();
    return haystack.includes(q);
  });
}
