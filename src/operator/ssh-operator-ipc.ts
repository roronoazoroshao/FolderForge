import {
  chmodSync, closeSync, constants, existsSync, fstatSync, lstatSync, openSync, unlinkSync,
} from 'node:fs';
import { dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createConnection, createServer, type Server, type Socket } from 'node:net';
import type { SshHelperBootstrap, SshHelperBroker } from './ssh-session-helper.js';
import type { SshSessionBroker, OperatorProofSource } from './ssh-session-broker.js';

const PROTOCOL = 'folderforge-ssh-operator-bootstrap-v1';

/**
 * Linux advisory lock is held by the parent open-file description for the
 * lifetime of the listener. The lock file is never removed: replacing its inode
 * would permit competing locks. Kernel releases the lock after process death.
 * On other supported platforms keep the previous fail-closed socket behavior.
 */
function acquireSocketBindLock(path: string, uid: number): () => void {
  if (process.platform !== 'linux') return () => {};
  const fd = openSync(path + '.bind-lock',
    constants.O_CREAT | constants.O_RDWR | constants.O_NOFOLLOW | constants.O_NONBLOCK, 0o600);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.uid !== uid || (stat.mode & 0o077) !== 0 || stat.nlink !== 1) {
      throw new Error('UNSAFE_SSH_OPERATOR_IPC_LOCK');
    }
    // No shell, untrusted arguments or inherited secret output. The inherited
    // FD shares the parent's open-file description, so the lock survives the
    // flock utility exiting and disappears automatically if the parent dies.
    const executable = existsSync('/usr/bin/flock') ? '/usr/bin/flock' : '/bin/flock';
    const result = spawnSync(executable, ['-n', '-E', '73', '3'], {
      stdio: ['ignore', 'ignore', 'ignore', fd], timeout: 2_000,
    });
    if (result.status === 73) throw new Error('SSH_OPERATOR_IPC_ALREADY_BOUND');
    if (result.error || result.status !== 0) throw new Error('SSH_OPERATOR_IPC_LOCK_UNAVAILABLE');
    return () => closeSync(fd);
  } catch (error) {
    closeSync(fd);
    throw error;
  }
}

function socketConnectionRefused(path: string): Promise<boolean> {
  return new Promise(resolve => {
    const socket = createConnection(path);
    let connected = false;
    socket.once('connect', () => {
      connected = true;
      // A live legacy listener need not implement the new locking protocol.
      // Drain its response without inspecting or retaining any proof.
      socket.resume();
      socket.end();
      resolve(false);
    });
    socket.once('error', (error: NodeJS.ErrnoException) => {
      resolve(!connected && error.code === 'ECONNREFUSED');
      socket.destroy();
    });
    const timer = setTimeout(() => {
      resolve(false);
      socket.destroy();
    }, 1_000);
    timer.unref();
    socket.once('close', () => { clearTimeout(timer); resolve(false); });
  });
}

async function recoverStaleSocket(path: string, uid: number): Promise<void> {
  const before = lstatSync(path, { throwIfNoEntry: false });
  if (!before) return;
  if (process.platform !== 'linux') throw new Error('SSH_OPERATOR_IPC_ALREADY_BOUND');
  if (!before.isSocket() || before.isSymbolicLink() ||
      before.uid !== uid || (before.mode & 0o077) !== 0) {
    throw new Error('UNSAFE_SSH_OPERATOR_IPC_SOCKET');
  }
  if (!await socketConnectionRefused(path)) throw new Error('SSH_OPERATOR_IPC_ALREADY_BOUND');
  // The Linux lifetime lock serializes all upgraded listeners. Never remove
  // an entry whose identity changed during the probe, and never remove a live
  // listener or a file of a different type.
  const after = lstatSync(path, { throwIfNoEntry: false });
  if (!after || after.dev !== before.dev || after.ino !== before.ino ||
      !after.isSocket() || after.uid !== uid || (after.mode & 0o077) !== 0) {
    throw new Error('SSH_OPERATOR_IPC_SOCKET_CHANGED');
  }
  unlinkSync(path);
}


/**
 * Unix socket is protected by a 0700 service-UID directory and a 0600 socket.
 * A plain HTTP request is never a caller. On hosts where actual peer UID cannot
 * be verified using the Node transport, the owner-only socket path is the
 * access boundary; arbitrary code running as that *same* UID is out of scope.
 */
export async function startSshOperatorIpcServer(
  broker: SshSessionBroker,
  socketPath: string,
  proofSource: OperatorProofSource = 'ssh-remote-exec',
  dashboardCredential?: string,
): Promise<{ socketPath: string; close(): Promise<void> }> {
  if (process.platform !== 'linux' && process.platform !== 'darwin') {
    throw new Error('SSH_OPERATOR_PLATFORM_UNSUPPORTED');
  }
  if (process.getuid?.() !== broker.serviceUid) throw new Error('WRONG_OPERATOR_UID');
  const path = resolve(socketPath);
  const directory = lstatSync(dirname(path));
  if (!directory.isDirectory() || directory.isSymbolicLink() ||
      directory.uid !== broker.serviceUid || (directory.mode & 0o077) !== 0) {
    throw new Error('UNSAFE_SSH_OPERATOR_IPC_DIRECTORY');
  }
  const releaseBindLock = acquireSocketBindLock(path, broker.serviceUid);
  try {
    await recoverStaleSocket(path, broker.serviceUid);
  } catch (error) {
    releaseBindLock();
    throw error;
  }

  const sockets = new Set<Socket>();
  const server: Server = createServer((socket) => {
    sockets.add(socket);
    let leaseId: string | undefined;
    try {
      const bootstrap = broker.openFromHost(broker.serviceUid, proofSource);
      leaseId = bootstrap.leaseId;
      const wire: SshHelperBootstrap & { protocol: typeof PROTOCOL } = {
        protocol: PROTOCOL, ...bootstrap,
        ...(proofSource === 'ssh-remote-exec' && dashboardCredential
          ? { dashboardCredential } : {}),
      };
      socket.write(JSON.stringify(wire) + '\n');
    } catch {
      socket.destroy();
    }
    socket.once('close', () => {
      sockets.delete(socket);
      if (leaseId) broker.revokeLease(leaseId);
    });
  });

  try {
    await new Promise<void>((done, fail) => {
      server.once('error', fail);
      server.listen(path, () => {
        server.off('error', fail);
        done();
      });
    });
    chmodSync(path, 0o600);
    const st = lstatSync(path);
    if (!st.isSocket() || st.isSymbolicLink() ||
        st.uid !== broker.serviceUid || (st.mode & 0o077) !== 0) {
      throw new Error('UNSAFE_SSH_OPERATOR_IPC_SOCKET');
    }
  } catch (e) {
    for (const socket of sockets) socket.destroy();
    // If another Dashboard wins the EADDRINUSE race, its Unix socket belongs
    // to that other listener. NEVER remove it from this failed startup.
    // Only a listener that successfully bound this path may clean it up.
    const boundHere = server.listening;
    try {
      if (boundHere) {
        await new Promise<void>(done => server.close(() => done()));
        // Node removes its bound Unix socket on close; do not unlink a successor.
      }
    } finally {
      releaseBindLock();
    }
    throw e;
  }

  let closed = false;
  return {
    socketPath: path,
    close: async () => {
      if (closed) return;
      closed = true;
      for (const socket of sockets) socket.destroy();
      try {
        await new Promise<void>((done, fail) => server.close(error => error ? fail(error) : done()));
        // Node removes its bound Unix socket on close; do not unlink a successor.
      } finally {
        releaseBindLock();
      }
    },
  };
}

/**
 * Connection runs inside the authenticated SSH remote-exec process. The
 * server has already registered the live lease and sends a one-time proof
 * on this private socket. Closing the socket revokes the associated lease.
 */
export async function openSshOperatorIpcClient(
  socketPath: string,
  expectedUid: number,
  opts: { handshakeTimeoutMs?: number } = {},
): Promise<SshHelperBroker & { disconnected: Promise<void> }> {
  // The broker must return its bootstrap proof within a bounded interval.
  // Never let a stalled host-owned IPC service hang the SSH launcher indefinitely.
  const handshakeTimeoutMs = opts.handshakeTimeoutMs ?? 5_000;
  if (!Number.isSafeInteger(handshakeTimeoutMs) ||
      handshakeTimeoutMs < 1 || handshakeTimeoutMs > 10_000) {
    throw new Error('INVALID_SSH_OPERATOR_IPC_TIMEOUT');
  }
  if (typeof process.getuid !== 'function' || process.getuid() !== expectedUid) {
    throw new Error('WRONG_OPERATOR_UID');
  }
  const path = resolve(socketPath);
  const parent = lstatSync(dirname(path));
  const node = lstatSync(path);
  if (!parent.isDirectory() || parent.isSymbolicLink() ||
      parent.uid !== expectedUid || (parent.mode & 0o077) !== 0 ||
      !node.isSocket() || node.isSymbolicLink() ||
      node.uid !== expectedUid || (node.mode & 0o077) !== 0) {
    throw new Error('UNSAFE_SSH_OPERATOR_IPC_SOCKET');
  }

  const socket = createConnection(path);
  const disconnected = new Promise<void>(resolveClose => socket.once('close', () => resolveClose()));
  const bootstrap = await new Promise<SshHelperBootstrap>((resolveReady, rejectReady) => {
    let bytes = '';
    let resolved = false;
    const fail = (error: Error) => {
      if (resolved) return;
      resolved = true;
      socket.destroy();
      rejectReady(error);
    };
    socket.once('error', fail);
    socket.once('close', () => fail(new Error('SSH_OPERATOR_IPC_CLOSED')));
    socket.setTimeout(handshakeTimeoutMs, () => fail(new Error('SSH_OPERATOR_IPC_TIMEOUT')));
    socket.on('data', chunk => {
      if (resolved) return;
      bytes += chunk.toString('utf8');
      if (bytes.length > 2048) {
        fail(new Error('SSH_OPERATOR_IPC_TOO_LARGE'));
        return;
      }
      const newline = bytes.indexOf('\n');
      if (newline === -1) return;
      try {
        const record = JSON.parse(bytes.slice(0, newline)) as Record<string, unknown>;
        if (record.protocol !== PROTOCOL ||
            typeof record.bootstrapSecret !== 'string' ||
            typeof record.leaseId !== 'string' ||
            typeof record.expiresAt !== 'number' ||
            (record.dashboardCredential !== undefined &&
              (typeof record.dashboardCredential !== 'string' ||
                record.dashboardCredential.length > 512 ||
                [...record.dashboardCredential].some(char => {
                  const code = char.charCodeAt(0);
                  return code < 32 || code === 127;
                })))) {
          throw new Error('SSH_OPERATOR_IPC_INVALID_PROOF');
        }
        resolved = true;
        // The live socket carries the revocation lease: do not time out the
        // channel after the initial handshake has succeeded.
        socket.setTimeout(0);
        resolveReady({
          bootstrapSecret: record.bootstrapSecret,
          leaseId: record.leaseId,
          expiresAt: record.expiresAt,
          ...(typeof record.dashboardCredential === 'string'
            ? { dashboardCredential: record.dashboardCredential } : {}),
        });
      } catch (e) {
        fail(e instanceof Error ? e : new Error('SSH_OPERATOR_IPC_INVALID_PROOF'));
      }
    });
  });

  let delivered = false;
  return {
    disconnected,
    serviceUid: expectedUid,
    openFromHost: (uid: number) => {
      if (uid !== expectedUid) throw new Error('WRONG_OPERATOR_UID');
      if (delivered || socket.destroyed) throw new Error('SSH_OPERATOR_BOOTSTRAP_ALREADY_USED');
      delivered = true;
      return bootstrap;
    },
    revokeLease: (leaseId: string) => {
      if (leaseId !== bootstrap.leaseId) throw new Error('SSH_OPERATOR_LEASE_MISMATCH');
      socket.end();
      socket.destroy();
    },
  };
}
