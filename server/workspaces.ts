import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FlatFileCmsStore } from './storage';

export interface WorkspaceRecord {
  id: string;
  name: string;
  slug: string;
  folderName: string;
  isDefault: boolean;
  createdAt: string;
  lastOpenedAt: string;
}

export interface WorkspaceSummary extends WorkspaceRecord {
  postCount: number;
  pageCount: number;
  mediaCount: number;
  requiresSetup: boolean;
  active: boolean;
}

interface WorkspaceRegistryFile {
  version: 1;
  activeWorkspaceId: string;
  workspaces: WorkspaceRecord[];
}

const VALID_FOLDER_SLUG = /^[a-z0-9][a-z0-9_-]{0,47}$/;

export function sanitizeWorkspaceSlug(raw: string): string {
  const cleaned = String(raw || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned;
}

export function isValidWorkspaceSlug(slug: string): boolean {
  if (!slug || !VALID_FOLDER_SLUG.test(slug)) return false;
  if (slug === '.' || slug === '..' || slug === 'registry' || slug.includes('..')) return false;
  return true;
}

function safeResolveChild(baseDir: string, childName: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolvedChild = path.resolve(resolvedBase, childName);
  if (resolvedChild !== resolvedBase && !resolvedChild.startsWith(resolvedBase + path.sep)) {
    throw new Error('Workspace path escapes allowed root directory');
  }
  return resolvedChild;
}

export class WorkspaceManager {
  private readonly defaultVaultDir: string;
  private readonly workspacesRootDir: string;
  private readonly registryPath: string;
  private registry: WorkspaceRegistryFile;
  private readonly stores = new Map<string, FlatFileCmsStore>();

  constructor(defaultVaultDir: string, workspacesRootDir?: string) {
    this.defaultVaultDir = path.resolve(defaultVaultDir);
    if (workspacesRootDir) {
      this.workspacesRootDir = path.resolve(workspacesRootDir);
    } else {
      const parentDir = path.dirname(this.defaultVaultDir);
      const baseName = path.basename(this.defaultVaultDir);
      const inTmp = this.defaultVaultDir.startsWith(path.resolve(os.tmpdir()));
      this.workspacesRootDir = inTmp
        ? path.join(parentDir, `${baseName}-workspaces`)
        : path.join(parentDir, 'verselio-workspaces');
    }
    this.registryPath = path.join(this.workspacesRootDir, 'registry.json');
    this.registry = this.loadOrInitRegistry();
  }

  public getWorkspacesRootDir(): string {
    return this.workspacesRootDir;
  }

  private ensureRegistryDir(): void {
    fs.mkdirSync(this.workspacesRootDir, { recursive: true, mode: 0o700 });
  }

  private loadOrInitRegistry(): WorkspaceRegistryFile {
    const now = new Date().toISOString();
    const defaultFolderName = path.basename(this.defaultVaultDir) || 'verselio-store';
    const defaultRecord: WorkspaceRecord = {
      id: 'ws-default',
      name: 'Verselio Studio',
      slug: 'default',
      folderName: defaultFolderName,
      isDefault: true,
      createdAt: now,
      lastOpenedAt: now,
    };

    if (fs.existsSync(this.registryPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(this.registryPath, 'utf8')) as WorkspaceRegistryFile;
        if (parsed && Array.isArray(parsed.workspaces) && parsed.workspaces.length > 0) {
          const sanitized = parsed.workspaces.filter(
            (w) =>
              w &&
              typeof w.id === 'string' &&
              typeof w.name === 'string' &&
              typeof w.folderName === 'string' &&
              (w.isDefault || isValidWorkspaceSlug(w.slug))
          );
          if (sanitized.length === 0) {
            sanitized.unshift(defaultRecord);
          }
          const activeId = sanitized.some((w) => w.id === parsed.activeWorkspaceId)
            ? parsed.activeWorkspaceId
            : sanitized[0].id;
          return {
            version: 1,
            activeWorkspaceId: activeId,
            workspaces: sanitized,
          };
        }
      } catch {
        // Fall through to clean registry initialization
      }
    }

    // Try reading existing siteName from default store if already present
    try {
      const defStore = this.getStoreForRecord(defaultRecord);
      const existingName = defStore.getState().siteSettings?.siteName?.trim();
      if (existingName) {
        defaultRecord.name = existingName;
      }
    } catch {
      // ignore if unreadable
    }

    const fresh: WorkspaceRegistryFile = {
      version: 1,
      activeWorkspaceId: defaultRecord.id,
      workspaces: [defaultRecord],
    };
    this.persistRegistry(fresh);
    return fresh;
  }

  private persistRegistry(reg: WorkspaceRegistryFile = this.registry): void {
    this.ensureRegistryDir();
    const tmpPath = `${this.registryPath}.tmp-${process.pid}`;
    fs.writeFileSync(tmpPath, JSON.stringify(reg, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpPath, this.registryPath);
  }

  public resolveWorkspaceDir(record: WorkspaceRecord): string {
    if (record.isDefault || record.id === 'ws-default') {
      return this.defaultVaultDir;
    }
    if (!isValidWorkspaceSlug(record.slug)) {
      throw new Error('Invalid workspace folder identifier');
    }
    return safeResolveChild(this.workspacesRootDir, record.slug);
  }

  private getStoreForRecord(record: WorkspaceRecord): FlatFileCmsStore {
    const existing = this.stores.get(record.id);
    if (existing) return existing;
    const dir = this.resolveWorkspaceDir(record);
    const created = new FlatFileCmsStore(dir);
    this.stores.set(record.id, created);
    return created;
  }

  public getWorkspaceById(workspaceId: string): WorkspaceRecord | undefined {
    const cleanId = String(workspaceId || '').trim();
    return this.registry.workspaces.find((w) => w.id === cleanId);
  }

  public getStoreById(workspaceId: string): { workspace: WorkspaceRecord; store: FlatFileCmsStore } {
    const target = this.getWorkspaceById(workspaceId);
    if (!target) {
      throw new Error('Selected CMS workspace was not found.');
    }
    return { workspace: target, store: this.getStoreForRecord(target) };
  }

  public getActiveWorkspace(): WorkspaceRecord {
    return (
      this.registry.workspaces.find((w) => w.id === this.registry.activeWorkspaceId) ||
      this.registry.workspaces[0]
    );
  }

  public getActiveStore(): FlatFileCmsStore {
    return this.getStoreForRecord(this.getActiveWorkspace());
  }

  public listWorkspaces(): { activeWorkspaceId: string; workspaces: WorkspaceSummary[] } {
    const envPassConfigured = Boolean(process.env.VERSELIO_ADMIN_PASSWORD?.trim());
    const activeId = this.registry.activeWorkspaceId;
    const summaries: WorkspaceSummary[] = this.registry.workspaces.map((w) => {
      try {
        const st = this.getStoreForRecord(w);
        const state = st.getState();
        const authRec = st.getAuthRecord();
        const displayName =
          w.isDefault && state.siteSettings?.siteName?.trim()
            ? state.siteSettings.siteName.trim()
            : w.name;
        return {
          ...w,
          name: displayName,
          postCount: state.posts.length,
          pageCount: state.pages.length,
          mediaCount: state.media.length,
          requiresSetup: !envPassConfigured && !authRec.claimed,
          active: w.id === activeId,
        };
      } catch {
        return {
          ...w,
          postCount: 0,
          pageCount: 0,
          mediaCount: 0,
          requiresSetup: !envPassConfigured,
          active: w.id === activeId,
        };
      }
    });

    return {
      activeWorkspaceId: activeId,
      workspaces: summaries,
    };
  }

  public selectWorkspace(workspaceId: string): { workspace: WorkspaceRecord; store: FlatFileCmsStore } {
    const cleanId = String(workspaceId || '').trim();
    const target = this.registry.workspaces.find((w) => w.id === cleanId);
    if (!target) {
      throw new Error('Selected CMS workspace was not found.');
    }
    const store = this.getStoreForRecord(target);
    target.lastOpenedAt = new Date().toISOString();
    this.registry.activeWorkspaceId = target.id;
    this.persistRegistry();
    return { workspace: target, store };
  }

  public createWorkspace(
    rawName: string,
    rawSlug?: string
  ): { workspace: WorkspaceRecord; store: FlatFileCmsStore } {
    const MAX_WORKSPACES = 25;
    if (this.registry.workspaces.length >= MAX_WORKSPACES) {
      throw new Error(`Maximum of ${MAX_WORKSPACES} isolated CMS workspaces reached.`);
    }
    const name = String(rawName || '').trim().slice(0, 64);
    if (name.length < 2) {
      throw new Error('CMS name must be at least 2 characters.');
    }

    const baseSlug = sanitizeWorkspaceSlug(rawSlug?.trim() ? rawSlug : name);
    if (!isValidWorkspaceSlug(baseSlug)) {
      throw new Error('Folder name must use letters, numbers, hyphens, or underscores (no slashes or dots).');
    }

    let slug = baseSlug;
    let suffix = 2;
    const usedSlugs = new Set(this.registry.workspaces.map((w) => w.slug.toLowerCase()));
    while (usedSlugs.has(slug.toLowerCase()) || fs.existsSync(safeResolveChild(this.workspacesRootDir, slug))) {
      slug = `${baseSlug.slice(0, 42)}-${suffix++}`;
    }

    const now = new Date().toISOString();
    const record: WorkspaceRecord = {
      id: `ws-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
      name,
      slug,
      folderName: `verselio-workspaces/${slug}`,
      isDefault: false,
      createdAt: now,
      lastOpenedAt: now,
    };

    const dir = this.resolveWorkspaceDir(record);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const store = new FlatFileCmsStore(dir);
    store.updateState((s) => {
      s.siteSettings.siteName = name;
    });
    this.stores.set(record.id, store);

    this.registry.workspaces.push(record);
    this.registry.activeWorkspaceId = record.id;
    this.persistRegistry();

    return { workspace: record, store };
  }

  public cloneWorkspace(
    sourceId: string,
    rawName: string,
    rawSlug?: string
  ): { workspace: WorkspaceRecord; store: FlatFileCmsStore; source: WorkspaceRecord } {
    const MAX_WORKSPACES = 25;
    if (this.registry.workspaces.length >= MAX_WORKSPACES) {
      throw new Error(`Maximum of ${MAX_WORKSPACES} isolated CMS workspaces reached.`);
    }
    const source = this.getWorkspaceById(sourceId);
    if (!source) {
      throw new Error('Source CMS workspace was not found.');
    }

    const name = String(rawName || '').trim().slice(0, 64);
    if (name.length < 2) {
      throw new Error('Cloned CMS name must be at least 2 characters.');
    }

    const baseSlug = sanitizeWorkspaceSlug(rawSlug?.trim() ? rawSlug : name);
    if (!isValidWorkspaceSlug(baseSlug)) {
      throw new Error('Folder name must use letters, numbers, hyphens, or underscores (no slashes or dots).');
    }

    let slug = baseSlug;
    let suffix = 2;
    const usedSlugs = new Set(this.registry.workspaces.map((w) => w.slug.toLowerCase()));
    while (usedSlugs.has(slug.toLowerCase()) || fs.existsSync(safeResolveChild(this.workspacesRootDir, slug))) {
      slug = `${baseSlug.slice(0, 42)}-${suffix++}`;
    }

    // Ensure source store has been initialized on disk and includes default startup media before duplicating
    const srcStore = this.getStoreForRecord(source);
    srcStore.ensureDefaultStartupMedia(true);
    const srcDir = path.resolve(this.resolveWorkspaceDir(source));
    const destDir = safeResolveChild(this.workspacesRootDir, slug);
    const rootWithSep = path.resolve(this.workspacesRootDir) + path.sep;
    if (!destDir.startsWith(rootWithSep)) {
      throw new Error('Destination workspace folder escapes allowed workspaces directory.');
    }
    if (destDir === srcDir || destDir.startsWith(srcDir + path.sep)) {
      throw new Error('Cannot clone a CMS folder into itself.');
    }
    if (!fs.existsSync(srcDir)) {
      throw new Error('Source CMS folder does not exist on disk.');
    }

    this.ensureRegistryDir();
    fs.cpSync(srcDir, destDir, {
      recursive: true,
      force: false,
      errorOnExist: true,
      dereference: false,
    });

    const now = new Date().toISOString();
    const record: WorkspaceRecord = {
      id: `ws-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
      name,
      slug,
      folderName: `verselio-workspaces/${slug}`,
      isDefault: false,
      createdAt: now,
      lastOpenedAt: now,
    };

    const clonedStore = new FlatFileCmsStore(destDir);
    // Explicitly guarantee every physical media library file from source is duplicated into cloned CMS
    if (fs.existsSync(srcStore.dirs.media)) {
      fs.mkdirSync(clonedStore.dirs.media, { recursive: true });
      for (const entry of fs.readdirSync(srcStore.dirs.media, { withFileTypes: true })) {
        if (!entry.isFile()) continue;
        const srcMediaPath = path.join(srcStore.dirs.media, entry.name);
        const destMediaPath = path.join(clonedStore.dirs.media, entry.name);
        if (!fs.existsSync(destMediaPath)) {
          fs.copyFileSync(srcMediaPath, destMediaPath);
        }
      }
    }
    const sourceMediaSnapshot = srcStore.getState().media.map((m) => ({ ...m }));
    clonedStore.updateState((s) => {
      s.siteSettings.siteName = name;
      // Preserve every source Media Library item (both uploaded and default startup files)
      const existingIds = new Set((s.media || []).map((m) => m.id));
      const existingUrls = new Set((s.media || []).map((m) => m.url));
      for (const item of sourceMediaSnapshot) {
        if (!existingIds.has(item.id) && !existingUrls.has(item.url)) {
          s.media.push(item);
          existingIds.add(item.id);
          existingUrls.add(item.url);
        }
      }
    });
    clonedStore.ensureDefaultStartupMedia(true);
    this.stores.set(record.id, clonedStore);

    this.registry.workspaces.push(record);
    this.persistRegistry();

    return { workspace: record, store: clonedStore, source };
  }

  public deleteWorkspace(
    workspaceId: string
  ): { deleted: WorkspaceRecord; activeWorkspace: WorkspaceRecord; activeStore: FlatFileCmsStore; activeChanged: boolean } {
    const cleanId = String(workspaceId || '').trim();
    const idx = this.registry.workspaces.findIndex((w) => w.id === cleanId);
    if (idx === -1) {
      throw new Error('CMS workspace was not found.');
    }
    if (this.registry.workspaces.length <= 1) {
      throw new Error('Cannot delete the only remaining CMS workspace. Create another CMS first.');
    }

    const target = this.registry.workspaces[idx];
    const targetDir = path.resolve(this.resolveWorkspaceDir(target));
    const workspacesRoot = path.resolve(this.workspacesRootDir);
    const cwdResolved = path.resolve(process.cwd());
    const homeResolved = path.resolve(os.homedir());

    if (
      targetDir === path.parse(targetDir).root ||
      targetDir === cwdResolved ||
      targetDir === homeResolved ||
      targetDir === workspacesRoot ||
      workspacesRoot.startsWith(targetDir + path.sep)
    ) {
      throw new Error('Refused to delete an unsafe directory path.');
    }

    if (!target.isDefault && target.id !== 'ws-default') {
      if (!targetDir.startsWith(workspacesRoot + path.sep)) {
        throw new Error('Workspace folder escapes allowed workspaces directory.');
      }
    } else if (targetDir !== this.defaultVaultDir) {
      throw new Error('Default workspace path mismatch.');
    }

    this.stores.delete(target.id);
    if (fs.existsSync(targetDir)) {
      fs.rmSync(targetDir, { recursive: true, force: true });
    }

    const wasActive = this.registry.activeWorkspaceId === target.id;
    this.registry.workspaces.splice(idx, 1);
    if (wasActive || !this.registry.workspaces.some((w) => w.id === this.registry.activeWorkspaceId)) {
      this.registry.activeWorkspaceId = this.registry.workspaces[0].id;
    }
    this.persistRegistry();

    const activeWorkspace = this.getActiveWorkspace();
    const activeStore = this.getStoreForRecord(activeWorkspace);
    // Keep all original startup default media files in the Media Library after any CMS deletion
    activeStore.ensureDefaultStartupMedia(true);
    return { deleted: target, activeWorkspace, activeStore, activeChanged: wasActive };
  }
}
