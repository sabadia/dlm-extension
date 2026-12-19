import { describe, expect, it } from 'vitest';
import { silentLog } from '../log/log';
import { DownloadsService } from './service';

const connected = {
  get: () =>
    Promise.resolve({
      kind: 'connected',
      targetId: 'local',
      baseUrl: 'http://127.0.0.1:50123',
      version: '0.9.1',
    } as const),
};

describe('DownloadsService.test', () => {
  it('asks the daemon who the token is, and downloads nothing', async () => {
    const asked: string[] = [];
    const service = new DownloadsService({
      secrets: { get: () => Promise.resolve('t') },
      connection: connected,
      log: silentLog,
      whoami: (base, token) => {
        asked.push(`${base} ${token}`);
        return Promise.resolve({ scope: 'extension' });
      },
    });
    await service.test();
    expect(asked).toEqual(['http://127.0.0.1:50123 t']);
  });

  it('refuses a read-only token, which cannot hand downloads over', async () => {
    const service = new DownloadsService({
      secrets: { get: () => Promise.resolve('t') },
      connection: connected,
      log: silentLog,
      whoami: () => Promise.resolve({ scope: 'read' }),
    });
    await expect(service.test()).rejects.toThrow('read-only');
  });

  it('refuses when DLM is not connected, or the token is gone', async () => {
    const away = new DownloadsService({
      secrets: { get: () => Promise.resolve('t') },
      connection: { get: () => Promise.resolve({ kind: 'app-not-running' } as const) },
      log: silentLog,
    });
    await expect(away.test()).rejects.toThrow('DLM is not connected.');
    const noToken = new DownloadsService({
      secrets: { get: () => Promise.resolve(undefined) },
      connection: connected,
      log: silentLog,
    });
    await expect(noToken.test()).rejects.toThrow('DLM is not connected.');
  });
});
