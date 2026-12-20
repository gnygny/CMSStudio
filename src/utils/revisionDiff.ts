import type { ContentBlock, EntryRevision, PageEntry, PostEntry } from '../types/cms';

export interface RevisionMetaDiff {
  field: string;
  leftValue: string;
  rightValue: string;
  changed: boolean;
}

export interface RevisionDiffRow {
  leftLineNo: number | null;
  leftText: string;
  rightLineNo: number | null;
  rightText: string;
  kind: 'equal' | 'added' | 'removed' | 'changed';
}

export interface RevisionDiffResult {
  metaDiffs: RevisionMetaDiff[];
  rows: RevisionDiffRow[];
  addedCount: number;
  removedCount: number;
  changedMetaCount: number;
}

function summarizeBlockLines(blocks: ContentBlock[] | undefined, indent = ''): string[] {
  if (!Array.isArray(blocks) || blocks.length === 0) return [];
  const lines: string[] = [];
  for (const b of blocks) {
    if (!b || !b.type) continue;
    const d = b.data || {};
    switch (b.type) {
      case 'heading':
        lines.push(`${indent}[H${d.level || 2}] ${String(d.text || '').trim()}`);
        break;
      case 'paragraph':
      case 'quote':
      case 'callout':
        lines.push(`${indent}[${b.type}] ${String(d.text || '').trim()}`);
        break;
      case 'array_list':
        lines.push(`${indent}[array_list] ${(d.items || []).map((it) => `${it.label}: ${it.value}`).join(' | ')}`);
        break;
      case 'image':
        lines.push(`${indent}[image] ${d.url || '(none)'}${d.alt ? ` — alt: ${d.alt}` : ''}`);
        break;
      case 'media':
        lines.push(`${indent}[media:${d.mediaType || 'video'}] ${d.url || '(none)'}`);
        break;
      case 'code':
        lines.push(`${indent}[code:${d.language || 'text'}] ${String(d.text || '').replace(/\n/g, ' ↵ ')}`);
        break;
      case 'layout_grid':
        lines.push(`${indent}[layout_grid:${d.layoutGrid?.preset || '50-50'}]`);
        (d.layoutGrid?.columns || []).forEach((col, i) => {
          lines.push(`${indent}  (col ${i + 1}, w=${col.weight})`);
          lines.push(...summarizeBlockLines(col.blocks, `${indent}    `));
        });
        break;
      case 'resizable_box':
        lines.push(`${indent}[resizable_box:${d.resizableBox?.title || 'Container'} ${d.resizableBox?.initialWidthPct || 85}%]`);
        lines.push(...summarizeBlockLines(d.resizableBox?.blocks, `${indent}  `));
        break;
      case 'tabs':
        lines.push(`${indent}[tabs] ${(d.tabsBlock?.tabs || []).map((t) => `${t.title}: ${t.content}`).join(' || ')}`);
        break;
      case 'poll':
        lines.push(`${indent}[poll] ${d.pollBlock?.question || ''} (${(d.pollBlock?.options || []).map((o) => o.label).join(' / ')})`);
        break;
      case 'asset_ticker':
        lines.push(`${indent}[asset_ticker:${d.assetTicker?.design || ''}] ${(d.assetTicker?.assets || []).map((a) => a.symbol).join(', ')}`);
        break;
      case 'stock_ticker':
        lines.push(`${indent}[stock_ticker:${d.stockTicker?.theme || ''}] ${(d.stockTicker?.assets || []).map((a) => a.symbol).join(', ')}`);
        break;
      case 'cta_button':
        lines.push(`${indent}[cta_button] ${d.ctaButton?.label || ''} -> ${d.ctaButton?.url || ''}`);
        break;
      case 'share_buttons':
        lines.push(`${indent}[share_buttons] ${(d.shareButtons?.networks || []).join(', ')}`);
        break;
      default: {
        const snippet = JSON.stringify(d).slice(0, 140);
        lines.push(`${indent}[${b.type}] ${snippet}`);
      }
    }
  }
  return lines;
}

export function serializeEntryForDiff(
  source: Pick<
    PostEntry | PageEntry | EntryRevision,
    'editorMode' | 'contentMarkdown' | 'contentHtml' | 'blocks'
  >
): string[] {
  const mode = source.editorMode || 'blocks';
  if (mode === 'markdown') {
    return String(source.contentMarkdown || '').replace(/\r\n/g, '\n').split('\n');
  }
  if (mode === 'wysiwyg') {
    return String(source.contentHtml || '').replace(/\r\n/g, '\n').split('\n');
  }
  const blockLines = summarizeBlockLines(source.blocks);
  return blockLines.length > 0 ? blockLines : ['(no blocks)'];
}

/**
 * Deterministic LCS line diff aligned for side-by-side comparison.
 * Pairs consecutive removed + added runs into 'changed' rows for crisp visual scanning.
 */
export function computeSideBySideLines(leftLines: string[], rightLines: string[]): {
  rows: RevisionDiffRow[];
  addedCount: number;
  removedCount: number;
} {
  const m = leftLines.length;
  const n = rightLines.length;

  // Guard extremely long inputs with a clean line-by-line fallback
  if (m * n > 90000) {
    const maxLen = Math.max(m, n);
    const rows: RevisionDiffRow[] = [];
    let addedCount = 0;
    let removedCount = 0;
    for (let i = 0; i < maxLen; i++) {
      const l = i < m ? leftLines[i] : null;
      const r = i < n ? rightLines[i] : null;
      if (l === r) {
        rows.push({ leftLineNo: i + 1, leftText: l || '', rightLineNo: i + 1, rightText: r || '', kind: 'equal' });
      } else if (l !== null && r !== null) {
        removedCount++;
        addedCount++;
        rows.push({ leftLineNo: i + 1, leftText: l, rightLineNo: i + 1, rightText: r, kind: 'changed' });
      } else if (l !== null) {
        removedCount++;
        rows.push({ leftLineNo: i + 1, leftText: l, rightLineNo: null, rightText: '', kind: 'removed' });
      } else {
        addedCount++;
        rows.push({ leftLineNo: null, leftText: '', rightLineNo: i + 1, rightText: r || '', kind: 'added' });
      }
    }
    return { rows, addedCount, removedCount };
  }

  const dp: Uint32Array[] = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (leftLines[i] === rightLines[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  type Op = { type: 'equal' | 'removed' | 'added'; leftIdx?: number; rightIdx?: number; text: string };
  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (leftLines[i] === rightLines[j]) {
      ops.push({ type: 'equal', leftIdx: i, rightIdx: j, text: leftLines[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: 'removed', leftIdx: i, text: leftLines[i] });
      i++;
    } else {
      ops.push({ type: 'added', rightIdx: j, text: rightLines[j] });
      j++;
    }
  }
  while (i < m) {
    ops.push({ type: 'removed', leftIdx: i, text: leftLines[i] });
    i++;
  }
  while (j < n) {
    ops.push({ type: 'added', rightIdx: j, text: rightLines[j] });
    j++;
  }

  const rows: RevisionDiffRow[] = [];
  let addedCount = 0;
  let removedCount = 0;
  let k = 0;
  while (k < ops.length) {
    if (ops[k].type === 'equal') {
      rows.push({
        leftLineNo: (ops[k].leftIdx ?? 0) + 1,
        leftText: ops[k].text,
        rightLineNo: (ops[k].rightIdx ?? 0) + 1,
        rightText: ops[k].text,
        kind: 'equal',
      });
      k++;
      continue;
    }
    const removedRun: Op[] = [];
    const addedRun: Op[] = [];
    while (k < ops.length && ops[k].type !== 'equal') {
      if (ops[k].type === 'removed') removedRun.push(ops[k]);
      else addedRun.push(ops[k]);
      k++;
    }
    removedCount += removedRun.length;
    addedCount += addedRun.length;
    const pairMax = Math.max(removedRun.length, addedRun.length);
    for (let p = 0; p < pairMax; p++) {
      const rem = removedRun[p];
      const add = addedRun[p];
      if (rem && add) {
        rows.push({
          leftLineNo: (rem.leftIdx ?? 0) + 1,
          leftText: rem.text,
          rightLineNo: (add.rightIdx ?? 0) + 1,
          rightText: add.text,
          kind: 'changed',
        });
      } else if (rem) {
        rows.push({
          leftLineNo: (rem.leftIdx ?? 0) + 1,
          leftText: rem.text,
          rightLineNo: null,
          rightText: '',
          kind: 'removed',
        });
      } else if (add) {
        rows.push({
          leftLineNo: null,
          leftText: '',
          rightLineNo: (add.rightIdx ?? 0) + 1,
          rightText: add.text,
          kind: 'added',
        });
      }
    }
  }

  return { rows, addedCount, removedCount };
}

export function computeRevisionDiff(
  left: Pick<EntryRevision, 'title' | 'slug' | 'status' | 'editorMode' | 'contentMarkdown' | 'contentHtml' | 'blocks'> & {
    excerpt?: string;
    tags?: string[];
  },
  right: Pick<PostEntry | PageEntry | EntryRevision, 'title' | 'slug' | 'status' | 'editorMode' | 'contentMarkdown' | 'contentHtml' | 'blocks'> & {
    excerpt?: string;
    tags?: string[];
  }
): RevisionDiffResult {
  const fields: Array<{ field: string; leftValue: string; rightValue: string }> = [
    { field: 'Title', leftValue: String(left.title || ''), rightValue: String(right.title || '') },
    { field: 'Slug', leftValue: String(left.slug || ''), rightValue: String(right.slug || '') },
    { field: 'Status', leftValue: String(left.status || ''), rightValue: String(right.status || '') },
    {
      field: 'Editor Mode',
      leftValue: left.editorMode === 'wysiwyg' ? 'code' : String(left.editorMode || 'blocks'),
      rightValue: right.editorMode === 'wysiwyg' ? 'code' : String(right.editorMode || 'blocks'),
    },
  ];
  if (typeof left.excerpt === 'string' || typeof right.excerpt === 'string') {
    fields.push({
      field: 'Excerpt',
      leftValue: String(left.excerpt || ''),
      rightValue: String(right.excerpt || ''),
    });
  }
  if (Array.isArray(left.tags) || Array.isArray(right.tags)) {
    fields.push({
      field: 'Tags',
      leftValue: (left.tags || []).join(', '),
      rightValue: (right.tags || []).join(', '),
    });
  }

  const metaDiffs: RevisionMetaDiff[] = fields.map((f) => ({
    ...f,
    changed: f.leftValue !== f.rightValue,
  }));

  const leftLines = serializeEntryForDiff(left);
  const rightLines = serializeEntryForDiff(right);
  const { rows, addedCount, removedCount } = computeSideBySideLines(leftLines, rightLines);

  return {
    metaDiffs,
    rows,
    addedCount,
    removedCount,
    changedMetaCount: metaDiffs.filter((m) => m.changed).length,
  };
}

/**
 * Produces concise, human-readable bullet points summarizing a revision
 * (and how it differs from the previous snapshot when provided).
 */
export function buildRevisionBulletSummary(
  rev: EntryRevision,
  previous?: EntryRevision
): string[] {
  const bullets: string[] = [];
  const modeLabel =
    rev.editorMode === 'wysiwyg'
      ? 'Code HTML'
      : rev.editorMode === 'markdown'
        ? 'Markdown'
        : 'Block Editor';
  const blockCount = Array.isArray(rev.blocks) ? rev.blocks.length : 0;

  if (!previous) {
    bullets.push(`Status: ${rev.status} · Mode: ${modeLabel}`);
    if (rev.editorMode === 'blocks') {
      const types = Array.from(new Set((rev.blocks || []).map((b) => b.type))).slice(0, 4);
      bullets.push(
        blockCount > 0
          ? `${blockCount} content block${blockCount === 1 ? '' : 's'}${types.length ? ` (${types.join(', ')})` : ''}`
          : 'Empty block canvas'
      );
    } else {
      const len = String(rev.editorMode === 'markdown' ? rev.contentMarkdown : rev.contentHtml || '').trim().length;
      bullets.push(`${len.toLocaleString()} characters stored`);
    }
    if (rev.note) bullets.push(`Note: ${rev.note}`);
    return bullets;
  }

  if (rev.title !== previous.title) {
    bullets.push(`Title updated to "${rev.title || '(untitled)'}"`);
  }
  if (rev.slug !== previous.slug) {
    bullets.push(`Slug changed: /${previous.slug} → /${rev.slug}`);
  }
  if (rev.status !== previous.status) {
    bullets.push(`Status changed: ${previous.status} → ${rev.status}`);
  }
  if (rev.editorMode !== previous.editorMode) {
    bullets.push(`Editor switched to ${modeLabel}`);
  }

  const diff = computeRevisionDiff(previous, rev);
  if (diff.addedCount > 0 || diff.removedCount > 0) {
    bullets.push(
      `Content delta: +${diff.addedCount} added, −${diff.removedCount} removed line${diff.addedCount + diff.removedCount === 1 ? '' : 's'}`
    );
  } else if (bullets.length === 0) {
    bullets.push('Metadata or snapshot checkpoint saved (no line changes)');
  }

  if (rev.editorMode === 'blocks') {
    const prevCount = Array.isArray(previous.blocks) ? previous.blocks.length : 0;
    if (blockCount !== prevCount) {
      const delta = blockCount - prevCount;
      bullets.push(`Blocks: ${blockCount} total (${delta > 0 ? `+${delta}` : delta})`);
    }
  }
  if (rev.note) {
    bullets.push(`Note: ${rev.note}`);
  }
  return bullets;
}

