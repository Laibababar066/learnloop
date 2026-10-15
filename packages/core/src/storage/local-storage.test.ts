import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { LocalStorageAdapter } from './local-storage';

const directories: string[] = [];

afterEach(async () => {
  await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

describe('SR-14: Private local storage', () => {
  it('stores files under unpredictable keys and returns the exact bytes', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'learnloop-storage-'));
    directories.push(root);
    const storage = new LocalStorageAdapter(root);
    const content = Buffer.from('private bytes');
    const key = await storage.put(content);

    expect(key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(await storage.get(key)).toEqual(content);
  });

  it('rejects storage roots under public directories and traversal keys', async () => {
    expect(() => new LocalStorageAdapter(path.resolve(process.cwd(), 'apps/web/public/files'))).toThrow(
      'outside all public directories',
    );
    const root = await mkdtemp(path.join(os.tmpdir(), 'learnloop-storage-'));
    directories.push(root);
    const storage = new LocalStorageAdapter(root);

    await expect(storage.get('../secret.pdf')).rejects.toThrow('Invalid storage key.');
    await expect(storage.delete('..\\secret.pdf')).rejects.toThrow('Invalid storage key.');
  });
});