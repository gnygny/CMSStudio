import { escapeHtml } from './security';

export type PostNavigationStyle = 'arrows' | 'numbered' | 'both';

export interface PostNavEntryRef {
  id: string;
  slug: string;
  title: string;
  monthFolder?: string;
}

export type PostNavPageItem =
  | {
      kind: 'page';
      pageNumber: number;
      entry: PostNavEntryRef;
      isCurrent: boolean;
    }
  | {
      kind: 'ellipsis';
      key: string;
    };

export interface PostNavigationModel {
  currentIndex: number;
  currentNumber: number;
  totalPosts: number;
  previous: PostNavEntryRef | null;
  next: PostNavEntryRef | null;
  pageItems: PostNavPageItem[];
}

export interface RenderPostNavigationOptions {
  style: PostNavigationStyle;
  showTitles?: boolean;
  resolveHref: (entry: PostNavEntryRef) => string;
}

/**
 * Computes Previous/Next links and smart numbered page items for post-to-post reading navigation.
 */
export function buildPostNavigationModel(
  posts: PostNavEntryRef[],
  currentIndex: number
): PostNavigationModel | null {
  const totalPosts = posts.length;
  if (totalPosts <= 1 || currentIndex < 0 || currentIndex >= totalPosts) {
    return null;
  }

  const previous = currentIndex > 0 ? posts[currentIndex - 1] : null;
  const next = currentIndex < totalPosts - 1 ? posts[currentIndex + 1] : null;

  const pageItems: PostNavPageItem[] = [];
  if (totalPosts <= 9) {
    for (let i = 0; i < totalPosts; i++) {
      pageItems.push({
        kind: 'page',
        pageNumber: i + 1,
        entry: posts[i],
        isCurrent: i === currentIndex,
      });
    }
  } else {
    const visibleIndices = new Set<number>([0, totalPosts - 1]);
    for (let i = Math.max(0, currentIndex - 2); i <= Math.min(totalPosts - 1, currentIndex + 2); i++) {
      visibleIndices.add(i);
    }
    const sorted = Array.from(visibleIndices).sort((a, b) => a - b);
    for (let i = 0; i < sorted.length; i++) {
      const idx = sorted[i];
      if (i > 0 && idx - sorted[i - 1] > 1) {
        pageItems.push({ kind: 'ellipsis', key: `gap-${sorted[i - 1]}-${idx}` });
      }
      pageItems.push({
        kind: 'page',
        pageNumber: idx + 1,
        entry: posts[idx],
        isCurrent: idx === currentIndex,
      });
    }
  }

  return {
    currentIndex,
    currentNumber: currentIndex + 1,
    totalPosts,
    previous,
    next,
    pageItems,
  };
}

/**
 * Renders accessible, zero-JS static HTML for optional Continue Reading post navigation
 * supporting Previous/Next arrow cards, numbered page links, or both combined.
 */
export function renderPostNavigationHtml(
  posts: PostNavEntryRef[],
  currentIndex: number,
  options: RenderPostNavigationOptions
): string {
  const model = buildPostNavigationModel(posts, currentIndex);
  if (!model) return '';

  const style: PostNavigationStyle = options.style || 'both';
  const showTitles = options.showTitles !== false;
  const sections: string[] = [];

  if (style === 'arrows' || style === 'both') {
    const prevCard = model.previous
      ? `<a class="vsl-post-nav-card is-prev" rel="prev" href="${escapeHtml(options.resolveHref(model.previous))}">` +
          `<span class="vsl-post-nav-dir"><span class="vsl-post-nav-arrow" aria-hidden="true">&#8592;</span> Previous Post</span>` +
          (showTitles
            ? `<span class="vsl-post-nav-title">${escapeHtml(model.previous.title)}</span>`
            : '') +
        `</a>`
      : `<div class="vsl-post-nav-card is-prev is-disabled" aria-disabled="true">` +
          `<span class="vsl-post-nav-dir"><span class="vsl-post-nav-arrow" aria-hidden="true">&#8592;</span> Previous Post</span>` +
          (showTitles ? `<span class="vsl-post-nav-title">First publication</span>` : '') +
        `</div>`;

    const nextCard = model.next
      ? `<a class="vsl-post-nav-card is-next" rel="next" href="${escapeHtml(options.resolveHref(model.next))}">` +
          `<span class="vsl-post-nav-dir">Next Post <span class="vsl-post-nav-arrow" aria-hidden="true">&#8594;</span></span>` +
          (showTitles
            ? `<span class="vsl-post-nav-title">${escapeHtml(model.next.title)}</span>`
            : '') +
        `</a>`
      : `<div class="vsl-post-nav-card is-next is-disabled" aria-disabled="true">` +
          `<span class="vsl-post-nav-dir">Next Post <span class="vsl-post-nav-arrow" aria-hidden="true">&#8594;</span></span>` +
          (showTitles ? `<span class="vsl-post-nav-title">Latest publication</span>` : '') +
        `</div>`;

    sections.push(`<div class="vsl-post-nav-arrows">${prevCard}${nextCard}</div>`);
  }

  if (style === 'numbered' || style === 'both') {
    const prevMini = model.previous
      ? `<a class="vsl-post-nav-num vsl-post-nav-step" rel="prev" href="${escapeHtml(options.resolveHref(model.previous))}" aria-label="Previous post: ${escapeHtml(model.previous.title)}" title="${escapeHtml(model.previous.title)}">&#8592;</a>`
      : `<span class="vsl-post-nav-num vsl-post-nav-step is-disabled" aria-disabled="true">&#8592;</span>`;

    const nextMini = model.next
      ? `<a class="vsl-post-nav-num vsl-post-nav-step" rel="next" href="${escapeHtml(options.resolveHref(model.next))}" aria-label="Next post: ${escapeHtml(model.next.title)}" title="${escapeHtml(model.next.title)}">&#8594;</a>`
      : `<span class="vsl-post-nav-num vsl-post-nav-step is-disabled" aria-disabled="true">&#8594;</span>`;

    const numbersHtml = model.pageItems
      .map((item) => {
        if (item.kind === 'ellipsis') {
          return `<span class="vsl-post-nav-ellipsis" aria-hidden="true">&#8230;</span>`;
        }
        if (item.isCurrent) {
          return `<span class="vsl-post-nav-num is-current" aria-current="page" title="${escapeHtml(item.entry.title)}">${item.pageNumber}</span>`;
        }
        return `<a class="vsl-post-nav-num" href="${escapeHtml(options.resolveHref(item.entry))}" aria-label="Post ${item.pageNumber}: ${escapeHtml(item.entry.title)}" title="${escapeHtml(item.entry.title)}">${item.pageNumber}</a>`;
      })
      .join('');

    sections.push(
      `<div class="vsl-post-nav-pages" aria-label="Browse posts by number">` +
        `<div class="vsl-post-nav-pages-list">${prevMini}${numbersHtml}${nextMini}</div>` +
        `<span class="vsl-post-nav-counter">Post ${model.currentNumber} of ${model.totalPosts}</span>` +
      `</div>`
    );
  }

  return `<nav class="vsl-post-nav" aria-label="Continue reading posts" data-vsl-post-nav="${escapeHtml(style)}">${sections.join('')}</nav>`;
}
