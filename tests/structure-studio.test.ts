import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import {
  addMenuBranchNode,
  buildSmoothBranchCurve,
  findMenuNodeById,
  getPrimaryHeaderMenu,
  linkPageToMenuBranch,
  moveBlocksBetweenPages,
  moveMenuBranchNode,
  removeMenuBranchNode,
  reparentPageNode,
  resolveLinkedPageForMenuItem,
  summarizeBlockPreview,
} from '../src/utils/siteStructureGraph';
import { FlatFileCmsStore } from '../server/storage';
import { buildStaticSiteZip } from '../server/exporter';

test('addMenuBranchNode, removeMenuBranchNode, and moveMenuBranchNode maintain valid cycle-free trees', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-struct-menu-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const initial = store.getState();

    // Add top-level menu branch
    const addedRoot = addMenuBranchNode(initial.menus, null, {
      id: 'mi-docs',
      label: 'Docs',
      linkType: 'custom',
      target: '/docs',
    });
    const headerAfterRoot = getPrimaryHeaderMenu(addedRoot.menus);
    assert.ok(findMenuNodeById(headerAfterRoot.items, 'mi-docs'));

    // Add sub-menu under Docs
    const addedSub = addMenuBranchNode(addedRoot.menus, 'mi-docs', {
      id: 'mi-guides',
      label: 'Guides',
      linkType: 'custom',
      target: '/guides',
    });
    const docsNode = findMenuNodeById(getPrimaryHeaderMenu(addedSub.menus).items, 'mi-docs');
    assert.equal(docsNode?.children?.length, 1);
    assert.equal(docsNode?.children?.[0].id, 'mi-guides');

    // Attempt cycle (move parent Docs under its own child Guides) — must be a no-op
    const cycleAttempt = moveMenuBranchNode(addedSub.menus, 'mi-docs', 'mi-guides');
    assert.equal(cycleAttempt, addedSub.menus);

    // Promote sub-menu Guides to top-level (null parent)
    const promoted = moveMenuBranchNode(addedSub.menus, 'mi-guides', null);
    const topIds = getPrimaryHeaderMenu(promoted).items.map((i) => i.id);
    assert.ok(topIds.includes('mi-guides'));
    assert.equal(findMenuNodeById(getPrimaryHeaderMenu(promoted).items, 'mi-docs')?.children?.length, 0);

    // Remove Docs branch cleanly
    const removed = removeMenuBranchNode(promoted, 'mi-docs');
    assert.equal(findMenuNodeById(getPrimaryHeaderMenu(removed).items, 'mi-docs'), null);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('reparentPageNode and linkPageToMenuBranch handle page hierarchy safely and guard 404/cycles', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-struct-pages-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const state = store.getState();
    const non404 = state.pages.filter((p) => !p.is404);
    assert.ok(non404.length >= 2, 'Expected at least 2 seeded non-404 pages');
    const [pageA, pageB] = non404;

    // Nest pageB under pageA
    const nested = reparentPageNode(state.pages, pageB.id, pageA.id);
    assert.equal(nested.find((p) => p.id === pageB.id)?.parentId, pageA.id);

    // Prevent ancestor cycle: trying to reparent pageA under pageB must be rejected
    const cycle = reparentPageNode(nested, pageA.id, pageB.id);
    assert.equal(cycle, nested);

    // Protect 404 page from being reparented
    const page404 = state.pages.find((p) => p.is404);
    if (page404) {
      const moved404 = reparentPageNode(state.pages, page404.id, pageA.id);
      assert.equal(moved404, state.pages);
    }

    // Link pageB under top-level menu and confirm resolution
    const linkedMenus = linkPageToMenuBranch(state.menus, pageB, null);
    const headerItems = getPrimaryHeaderMenu(linkedMenus).items;
    const match = headerItems.find((m) => resolveLinkedPageForMenuItem(m, state.pages)?.id === pageB.id);
    assert.ok(match, 'Page should resolve cleanly from linked menu node');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('moveBlocksBetweenPages transfers blocks across pages with ID collision protection and reorders in-page', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-struct-blocks-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const state = store.getState();
    const non404 = state.pages.filter((p) => !p.is404);
    assert.ok(non404.length >= 2, 'Expected at least 2 seeded pages');
    const [srcOrig, dstOrig] = non404;

    const seededPages = state.pages.map((p) =>
      p.id === srcOrig.id
        ? {
            ...p,
            blocks: [
              { id: 'blk-src-1', type: 'heading' as const, data: { text: 'Source Heading', level: 2 as const } },
              { id: 'blk-src-2', type: 'paragraph' as const, data: { text: 'Source Paragraph' } },
            ],
          }
        : p.id === dstOrig.id
          ? {
              ...p,
              blocks: [
                { id: 'blk-src-1', type: 'paragraph' as const, data: { text: 'Colliding ID block' } },
              ],
            }
          : p
    );

    const movingBlock = seededPages.find((p) => p.id === srcOrig.id)!.blocks[0];
    const moved = moveBlocksBetweenPages(seededPages, srcOrig.id, dstOrig.id, [movingBlock.id]);
    assert.equal(moved.movedCount, 1);

    const updatedSrc = moved.pages.find((p) => p.id === srcOrig.id)!;
    const updatedDst = moved.pages.find((p) => p.id === dstOrig.id)!;
    assert.equal(updatedSrc.blocks.length, 1);
    assert.equal(updatedDst.blocks.length, 2);
    assert.equal(updatedDst.blocks[1].data.text, movingBlock.data.text);
    // ID collision should have produced a unique ID
    assert.notEqual(updatedDst.blocks[0].id, updatedDst.blocks[1].id);

    // Reorder within destination page (move last block to index 0)
    const lastId = updatedDst.blocks[updatedDst.blocks.length - 1].id;
    const reordered = moveBlocksBetweenPages(moved.pages, dstOrig.id, dstOrig.id, [lastId], 0);
    assert.equal(reordered.movedCount, 1);
    assert.equal(reordered.pages.find((p) => p.id === dstOrig.id)!.blocks[0].id, lastId);

    // Helpers check
    const curve = buildSmoothBranchCurve(100, 120, 260, 220);
    assert.match(curve, /^M 100 120 C /);
    const summary = summarizeBlockPreview(movingBlock);
    assert.ok(summary.typeLabel.length > 0 && summary.headline.length > 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('saving updated site structure and moved blocks re-renders into static HTML5 export', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-struct-export-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const initial = store.getState();
    const aboutPage = initial.pages.find((p) => p.slug === 'about');
    const securityPage = initial.pages.find((p) => p.slug === 'security');
    assert.ok(aboutPage && securityPage, 'Expected seeded about and security pages');

    const uniqueMarker = 'STRUCTURE_MOVED_BLOCK_VERIFY_9021';
    const seededPages = initial.pages.map((p) =>
      p.id === aboutPage.id
        ? {
            ...p,
            editorMode: 'blocks' as const,
            blocks: [
              ...p.blocks,
              {
                id: 'blk-structure-move-test',
                type: 'paragraph' as const,
                data: { text: uniqueMarker },
              },
            ],
          }
        : p.id === securityPage.id
          ? { ...p, editorMode: 'blocks' as const }
          : p
    );

    const { pages: pagesAfterMove } = moveBlocksBetweenPages(
      seededPages,
      aboutPage.id,
      securityPage.id,
      ['blk-structure-move-test']
    );

    const firstMenuId = getPrimaryHeaderMenu(initial.menus).items[0]?.id || null;
    const { menus: menusWithBranch } = addMenuBranchNode(initial.menus, firstMenuId, {
      id: 'mi-structure-verify',
      label: 'Architecture Hub',
      linkType: 'custom',
      target: 'https://architecture.verselio.example/overview',
    });

    const nextState = store.updateState((s) => {
      s.menus = menusWithBranch;
      s.pages = pagesAfterMove;
    });

    const artifacts = await buildStaticSiteZip(nextState);
    const zip = await JSZip.loadAsync(artifacts.zipBuffer);
    const indexHtml = await zip.file('index.html')?.async('string');
    const aboutHtml = await zip.file('about.html')?.async('string');
    const securityHtml = await zip.file('security.html')?.async('string');

    assert.ok(indexHtml?.includes('Architecture Hub'), 'New sub-menu branch should render in static navigation');
    assert.ok(!aboutHtml?.includes(uniqueMarker), 'Moved block should no longer render on source page');
    assert.ok(securityHtml?.includes(uniqueMarker), 'Moved block should render on target page');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
