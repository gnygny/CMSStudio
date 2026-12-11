import type { BlueprintField, FieldCondition, PageEntry, PostEntry } from '../types/cms';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untitled';
}

export function evaluateFieldCondition(
  condition: FieldCondition | undefined,
  values: Record<string, unknown>
): boolean {
  if (!condition || !condition.field) return true;
  const raw = values[condition.field];
  const strVal = raw === undefined || raw === null ? '' : String(raw);
  const target = condition.value ?? '';

  switch (condition.operator) {
    case 'equals':
      return strVal.toLowerCase() === target.toLowerCase();
    case 'not_equals':
      return strVal.toLowerCase() !== target.toLowerCase();
    case 'contains':
      return strVal.toLowerCase().includes(target.toLowerCase());
    case 'truthy':
      return Boolean(raw) && strVal !== 'false' && strVal !== '0';
    default:
      return true;
  }
}

export function getVisibleBlueprintFields(
  fields: BlueprintField[],
  values: Record<string, unknown>
): BlueprintField[] {
  return fields.filter((field) => evaluateFieldCondition(field.condition, values));
}

export interface InboundLinkMatch {
  sourceId: string;
  sourceTitle: string;
  sourceType: 'post' | 'page';
  sourcePath: string;
  matchedTarget: string;
}

export function computeInboundLinks(
  targetId: string,
  targetSlug: string,
  targetType: 'post' | 'page',
  posts: PostEntry[],
  pages: PageEntry[]
): InboundLinkMatch[] {
  const canonicalPath = targetType === 'post' ? `/posts/${targetSlug}` : `/${targetSlug}`;
  const needles = [canonicalPath, `/${targetSlug}`, `slug:${targetSlug}`];
  const results: InboundLinkMatch[] = [];

  const scanEntry = (entry: PostEntry | PageEntry) => {
    if (entry.id === targetId) return;
    const blockStrings = entry.blocks
      .map((b) => JSON.stringify(b.data))
      .join(' ');
    const haystack = `${entry.contentMarkdown} ${entry.contentHtml} ${blockStrings}`;
    const matched = needles.find((needle) => {
      if (needle === '/') return false;
      return haystack.includes(needle);
    });
    if (matched) {
      results.push({
        sourceId: entry.id,
        sourceTitle: entry.title,
        sourceType: entry.type,
        sourcePath: entry.type === 'post' ? `/posts/${entry.slug}` : `/${entry.slug}`,
        matchedTarget: matched,
      });
    }
  };

  posts.forEach(scanEntry);
  pages.forEach(scanEntry);
  return results;
}

export function normalizeArrayFieldValue(val: unknown): Array<{ key: string; value: string }> {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => ({
      key: String(item.key ?? ''),
      value: String(item.value ?? ''),
    }));
}
