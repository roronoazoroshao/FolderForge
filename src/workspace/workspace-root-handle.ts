import {
  closeSync, constants, fstatSync, ftruncateSync, lstatSync, mkdirSync, openSync, readFileSync, readSync, realpathSync, statfsSync, statSync, writeFileSync,
  type BigIntStats,
} from 'node:fs';
import { isAbsolute } from 'node:path';

export interface WorkspaceRootGrant {
  readonly canonicalRoot: string;
  readonly workspaceFingerprint: string;
}

export interface WorkspaceRootHandle {
  readDirectLeaf(name: string): Buffer;
  /** Read a lexical relative path through held directory identities. */
  readRelativeLeaf(path: string): Buffer;
  /** Prepare a lexical regular leaf for an identity-bound text edit or exclusive creation. */
  prepareRelativeLeafEdit(path: string, allowCreation?: boolean): { before: string; commit(after: string, markStarted: () => void): void };
  /** Recheck the held root, last nested directory chain and any prepared edit leaf. */
  assertCurrent(): void;
  close(): void;
}

// Linux UAPI values on x86-64 and arm64; Node does not export O_PATH.
// O_PATH|O_NOFOLLOW obtains an identity without opening a device/FIFO for I/O.
const LINUX_O_PATH = 0o10000000;
const PROC_SUPER_MAGIC = 0x9fa0;
// Match the existing file_read per-response payload bound, not a usage quota.
const TEXT_LIMIT = 2_000_000;
const PROC_FDS = '/proc/self/fd';

function unavailable(): never {
  throw new Error('WORKSPACE_ROOT_FD_UNAVAILABLE');
}

function fingerprint(stat: BigIntStats): string {
  return `${stat.dev}:${stat.ino}:${stat.birthtimeNs}`;
}

export function supportsWorkspaceRootHandlePlatform(): boolean {
  return process.platform === 'linux' && ['x64', 'arm64'].includes(process.arch);
}

function verifyProcfs(): void {
  if (!supportsWorkspaceRootHandlePlatform() ||
      !constants.O_DIRECTORY || !constants.O_NOFOLLOW || !constants.O_NONBLOCK) unavailable();
  try {
    if (statfsSync(PROC_FDS).type !== PROC_SUPER_MAGIC) unavailable();
  } catch {
    unavailable();
  }
}

function verifiedProcFd(fd: number, identity: BigIntStats): string {
  verifyProcfs();
  const path = `${PROC_FDS}/${fd}`;
  try {
    if (fingerprint(statSync(path, { bigint: true })) !== fingerprint(identity)) unavailable();
  } catch {
    unavailable();
  }
  return path;
}

function verifyAttachment(root: string, expected: string): void {
  try {
    if (isAbsolute(root) && realpathSync.native(root) === root) {
      const stat = lstatSync(root, { bigint: true });
      if (stat.isDirectory() && stat.ino > 0n && stat.dev >= 0n && stat.birthtimeNs > 0n &&
          fingerprint(stat) === expected) return;
    }
  } catch {
    // An inaccessible/missing attachment is not equivalent authority.
  }
  throw new Error('WORKSPACE_ROOT_ATTACHMENT_CHANGED');
}

/**
 * Linux descriptor-backed regular-leaf read/edit primitive for a server-private persisted grant.
 *
 * This is not an OS sandbox, mount/hardlink policy, or
 * authorization issuer. Callers must obtain the fingerprint from a persisted
 * owner grant, revalidate live authority on each callback, and enforce existing
 * path/secret policy around returned content. Never fall back to a pathname
 * read when this primitive is required. Do not expose descriptors to callers.
 */
export function openWorkspaceRootHandle(grant: WorkspaceRootGrant, assertCurrent: () => void): WorkspaceRootHandle {
  verifyProcfs();
  // Snapshot only the exact caller-authorized immutable identity.
  const { canonicalRoot, workspaceFingerprint } = grant;
  assertCurrent();
  verifyAttachment(canonicalRoot, workspaceFingerprint);
  let rootFd: number;
  try {
    rootFd = openSync(canonicalRoot, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW);
  } catch {
    throw new Error('WORKSPACE_ROOT_ATTACHMENT_CHANGED');
  }

  let activeFd: number | undefined = rootFd;
  // Keep the last successful nested chain attached to this handle until
  // caller revalidation after its async broker await, a new read, or close.
  const directories: { fd: number; name: string; stat: BigIntStats }[] = [];
  let editLeaf: { fd: number; name: string; stat: BigIntStats } | undefined;
  // First missing lexical component beneath the still-held existing ancestors.
  // An entry appearing during the broker await must not become our edit target.
  let pendingCreate: string | undefined;

  function clearDirectories(): void {
    let firstError: unknown;
    let failed = false;
    while (directories.length) {
      const directory = directories.pop()!;
      try { closeSync(directory.fd); } catch (error) {
        if (!failed) firstError = error;
        failed = true;
      }
    }
    if (failed) throw firstError;
  }

  function verifyDirectories(rootProcPath: string): string {
    let parent = rootProcPath;
    for (const directory of directories) {
      try {
        const held = fstatSync(directory.fd, { bigint: true });
        const attached = lstatSync(`${parent}/${directory.name}`, { bigint: true });
        if (!held.isDirectory() || !attached.isDirectory() ||
            fingerprint(held) !== fingerprint(directory.stat) ||
            fingerprint(attached) !== fingerprint(directory.stat)) {
          throw new Error('WORKSPACE_ROOT_ATTACHMENT_CHANGED');
        }
      } catch {
        throw new Error('WORKSPACE_ROOT_ATTACHMENT_CHANGED');
      }
      parent = verifiedProcFd(directory.fd, directory.stat);
    }
    return parent;
  }

  function verifyCurrent(): { fd: number; stat: BigIntStats; procPath: string; parentProcPath: string } {
    if (activeFd === undefined) throw new Error('WORKSPACE_ROOT_HANDLE_CLOSED');
    assertCurrent();
    if (activeFd === undefined) throw new Error('WORKSPACE_ROOT_HANDLE_CLOSED');
    verifyAttachment(canonicalRoot, workspaceFingerprint);
    const stat = fstatSync(activeFd, { bigint: true });
    if (!stat.isDirectory() || fingerprint(stat) !== workspaceFingerprint) {
      throw new Error('WORKSPACE_ROOT_ATTACHMENT_CHANGED');
    }
    const procPath = verifiedProcFd(activeFd, stat);
    const parent = verifyDirectories(procPath);
    if (pendingCreate) assertAbsent(parent, pendingCreate);
    if (editLeaf) {
      try {
        const attached = lstatSync(`${parent}/${editLeaf.name}`, { bigint: true });
        const held = fstatSync(editLeaf.fd, { bigint: true });
        if (!attached.isFile() || !held.isFile() ||
            fingerprint(attached) !== fingerprint(editLeaf.stat) || fingerprint(held) !== fingerprint(editLeaf.stat)) {
          throw new Error('WORKSPACE_ROOT_ATTACHMENT_CHANGED');
        }
      } catch {
        throw new Error('WORKSPACE_ROOT_ATTACHMENT_CHANGED');
      }
    }
    return { fd: activeFd, stat, procPath, parentProcPath: parent };
  }

  function close(): void {
    if (activeFd === undefined) return;
    const fd = activeFd;
    activeFd = undefined;
    try {
      if (editLeaf) closeSync(editLeaf.fd);
    } finally {
      editLeaf = undefined;
      pendingCreate = undefined;
      try { clearDirectories(); } finally { closeSync(fd); }
    }
  }

  try {
    verifyCurrent();
  } catch (error) {
    close();
    throw error;
  }

  function safeSegment(name: string): boolean {
    return typeof name === 'string' && !!name && name !== '.' && name !== '..' &&
      !name.includes('/') && !name.includes('\\') && !name.includes('\0');
  }

  function readLeaf(procPath: string, rootStat: BigIntStats, name: string): Buffer {
    const leafFd = openSync(`${procPath}/${name}`, LINUX_O_PATH | constants.O_NOFOLLOW);
    let bytes: Buffer;
    try {
      const leafStat = fstatSync(leafFd, { bigint: true });
      // O_PATH never opens a nonregular entry for I/O; reject *before* reopening.
      if (!leafStat.isFile() || leafStat.dev !== rootStat.dev) throw new Error('WORKSPACE_ROOT_UNSAFE_LEAF');
      if (leafStat.size > BigInt(TEXT_LIMIT)) throw new Error('WORKSPACE_ROOT_FILE_TOO_LARGE');
      // The only followed link is an identity-verified procfs descriptor link,
      // never an untrusted workspace path. A later leaf rename cannot retarget it.
      const dataFd = openSync(verifiedProcFd(leafFd, leafStat), constants.O_RDONLY | constants.O_NONBLOCK);
      try {
        const dataStat = fstatSync(dataFd, { bigint: true });
        if (!dataStat.isFile() || fingerprint(dataStat) !== fingerprint(leafStat)) {
          throw new Error('WORKSPACE_ROOT_UNSAFE_LEAF');
        }
        const chunks: Buffer[] = [];
        let total = 0;
        while (total <= TEXT_LIMIT) {
          // Bound the actual read even if an authorized file grows after fstat.
          const chunk = Buffer.allocUnsafe(Math.min(65_536, TEXT_LIMIT + 1 - total));
          const count = readSync(dataFd, chunk, 0, chunk.length, null);
          if (count === 0) break;
          total += count;
          if (total > TEXT_LIMIT) throw new Error('WORKSPACE_ROOT_FILE_TOO_LARGE');
          chunks.push(chunk.subarray(0, count));
        }
        bytes = Buffer.concat(chunks, total);
      } finally {
        closeSync(dataFd);
      }
    } finally {
      closeSync(leafFd);
    }
    return bytes;
  }

  function readDirectLeaf(name: string): Buffer {
    if (!safeSegment(name)) throw new Error('WORKSPACE_ROOT_UNSAFE_LEAF');
    if (editLeaf || pendingCreate) throw new Error('WORKSPACE_ROOT_EDIT_ALREADY_PREPARED');
    clearDirectories();
    const { stat: rootStat, procPath } = verifyCurrent();
    const bytes = readLeaf(procPath, rootStat, name);
    // An authority change or root replacement while reading suppresses delivery.
    verifyCurrent();
    return bytes;
  }

  function splitLeaf(path: string): { name: string; segments: string[] } {
    if (typeof path !== 'string') throw new Error('WORKSPACE_ROOT_UNSAFE_LEAF');
    const segments = path.split('/');
    const name = segments.pop();
    if (name === undefined || !safeSegment(name) || !segments.every(safeSegment)) {
      throw new Error('WORKSPACE_ROOT_UNSAFE_LEAF');
    }
    return { name, segments };
  }

  function openNestedDirectory(directoryName: string, parent: string, rootStat: BigIntStats, expected?: BigIntStats): string {
    // Open each lexical component from its already-verified parent.
    // O_PATH never performs data I/O; O_NOFOLLOW rejects symlink identity.
    const fd = openSync(`${parent}/${directoryName}`, LINUX_O_PATH | constants.O_NOFOLLOW);
    let stat: BigIntStats;
    let procPath: string;
    try {
      stat = fstatSync(fd, { bigint: true });
      if (!stat.isDirectory() || stat.dev !== rootStat.dev) {
        throw new Error('WORKSPACE_ROOT_UNSAFE_DIRECTORY');
      }
      if (expected && fingerprint(stat) !== fingerprint(expected)) throw new Error('WORKSPACE_ROOT_ATTACHMENT_CHANGED');
      procPath = verifiedProcFd(fd, stat);
    } catch (error) {
      closeSync(fd);
      throw error;
    }
    directories.push({ fd, name: directoryName, stat });
    return procPath;
  }

  function openNestedDirectories(segments: string[], rootStat: BigIntStats, rootProcPath: string): string {
    let parent = rootProcPath;
    for (const directoryName of segments) parent = openNestedDirectory(directoryName, parent, rootStat);
    return verifyDirectories(rootProcPath);
  }

  function assertAbsent(parent: string, name: string): void {
    try {
      lstatSync(`${parent}/${name}`);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
      throw error;
    }
    throw new Error('WORKSPACE_ROOT_EDIT_CONTEXT_CHANGED');
  }

  function prepareRelativeLeafCreation(missingDirectories: string[], name: string) {
    pendingCreate = missingDirectories[0] ?? name;
    verifyCurrent();
    let committed = false;
    return {
      before: '',
      commit(after: string, markStarted: () => void): void {
        if (committed) throw new Error('WORKSPACE_ROOT_EDIT_ALREADY_COMMITTED');
        const { stat: rootStat } = verifyCurrent();
        committed = true;
        pendingCreate = undefined;
        // Create missing components one at a time under the verified parent.
        // Refuse an existing directory name (mkdir must succeed) or an
        // existing leaf (O_EXCL must succeed). No asynchronous yield here.
        // Node lacks atomic mkdir-and-open: the created directory's identity
        // is first observed by lstat, not returned by mkdir. Attachment is
        // rechecked, but post-mkdir substitution and last-check races remain.
        for (const directoryName of missingDirectories) {
          const { parentProcPath: parent } = verifyCurrent();
          const path = `${parent}/${directoryName}`;
          mkdirSync(path);
          markStarted();
          const expected = lstatSync(path, { bigint: true });
          openNestedDirectory(directoryName, parent, rootStat, expected);
          verifyCurrent();
        }
        const { parentProcPath: parent } = verifyCurrent();
        const fd = openSync(`${parent}/${name}`,
          constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW | constants.O_WRONLY | constants.O_NONBLOCK, 0o666);
        try {
          markStarted();
          const stat = fstatSync(fd, { bigint: true });
          if (!stat.isFile() || stat.dev !== rootStat.dev) throw new Error('WORKSPACE_ROOT_UNSAFE_LEAF');
          editLeaf = { fd, name, stat };
        } catch (error) {
          closeSync(fd);
          throw error;
        }
        verifyCurrent();
        writeFileSync(fd, after, 'utf8');
        verifyCurrent();
      },
    };
  }

  function prepareRelativeLeafEdit(path: string, allowCreation = false) {
    if (editLeaf || pendingCreate) throw new Error('WORKSPACE_ROOT_EDIT_ALREADY_PREPARED');
    const { name, segments } = splitLeaf(path);
    clearDirectories();
    const { stat: rootStat, procPath: rootProcPath } = verifyCurrent();
    let fd: number;
    try {
      const parent = openNestedDirectories(segments, rootStat, rootProcPath);
      fd = openSync(`${parent}/${name}`, LINUX_O_PATH | constants.O_NOFOLLOW);
    } catch (error) {
      if (!allowCreation || (error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      // Successful opens remain held; absence is anchored at exactly the
      // next lexical component, not inferred from a pathname existence check.
      return prepareRelativeLeafCreation(segments.slice(directories.length), name);
    }
    let stat: BigIntStats;
    try {
      stat = fstatSync(fd, { bigint: true });
      if (!stat.isFile() || stat.dev !== rootStat.dev) throw new Error('WORKSPACE_ROOT_UNSAFE_LEAF');
    } catch (error) {
      closeSync(fd);
      throw error;
    }
    editLeaf = { fd, name, stat };
    verifyCurrent();
    // As with the previous pathname edit, no new input-size cap is imposed.
    // Use the verified regular inode, never a caller-controlled leaf path.
    const checkVersion = (current: BigIntStats): void => {
      if (!current.isFile() || fingerprint(current) !== fingerprint(stat)) {
        throw new Error('WORKSPACE_ROOT_ATTACHMENT_CHANGED');
      }
      if (current.size !== stat.size || current.mtimeNs !== stat.mtimeNs || current.ctimeNs !== stat.ctimeNs) {
        throw new Error('WORKSPACE_ROOT_EDIT_CONTEXT_CHANGED');
      }
    };
    const readFd = openSync(verifiedProcFd(fd, stat), constants.O_RDONLY | constants.O_NONBLOCK);
    let before: string;
    try {
      checkVersion(fstatSync(readFd, { bigint: true }));
      before = readFileSync(readFd, 'utf8');
      checkVersion(fstatSync(readFd, { bigint: true }));
    } finally {
      closeSync(readFd);
    }
    verifyCurrent();
    let committed = false;
    return {
      before,
      commit(after: string, markStarted: () => void): void {
        if (committed) throw new Error('WORKSPACE_ROOT_EDIT_ALREADY_COMMITTED');
        verifyCurrent();
        checkVersion(fstatSync(fd, { bigint: true }));
        // Do not truncate at open; verify inode, version and attachment again
        // before the first destructive operation on this exact descriptor.
        const writeFd = openSync(verifiedProcFd(fd, stat), constants.O_WRONLY | constants.O_NONBLOCK);
        try {
          verifyCurrent();
          checkVersion(fstatSync(writeFd, { bigint: true }));
          committed = true;
          markStarted();
          ftruncateSync(writeFd, 0);
          writeFileSync(writeFd, after, 'utf8');
          verifyCurrent();
        } finally {
          closeSync(writeFd);
        }
      },
    };
  }

  return Object.freeze({
    readDirectLeaf,
    readRelativeLeaf(path: string): Buffer {
      if (editLeaf || pendingCreate) throw new Error('WORKSPACE_ROOT_EDIT_ALREADY_PREPARED');
      const { name, segments } = splitLeaf(path);
      if (segments.length === 0) return readDirectLeaf(name);
      clearDirectories();
      const { stat: rootStat, procPath: rootProcPath } = verifyCurrent();
      try {
        // Refuse a detached/replaced intermediate before reading any leaf data.
        const procPath = openNestedDirectories(segments, rootStat, rootProcPath);
        const bytes = readLeaf(procPath, rootStat, name);
        verifyCurrent();
        return bytes;
      } catch (error) {
        clearDirectories();
        throw error;
      }
    },
    prepareRelativeLeafEdit,
    assertCurrent: () => { verifyCurrent(); },
    close,
  });
}
