import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const MAX_RESOURCE_FILE_BYTES = 25 * 1024 * 1024;

export interface PdfUpload {
  filename: string;
  mime: string;
  bytes: Buffer;
}

export interface StoredFile {
  key: string;
  filename: string;
  mime: 'application/pdf';
  sizeBytes: number;
  sha256: string;
}

export class UploadValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UploadValidationError';
  }
}

export function validatePdfUpload(upload: PdfUpload): Omit<StoredFile, 'key' | 'sha256'> {
  const filename = upload.filename.split(/[\\/]/).pop()?.trim() ?? '';
  const parts = filename.split('.');

  if (!filename || parts.length !== 2 || parts[1]?.toLowerCase() !== 'pdf') {
    throw new UploadValidationError('Upload a single-extension PDF file.');
  }
  if (upload.mime !== 'application/pdf') {
    throw new UploadValidationError('The file must be a PDF.');
  }
  if (upload.bytes.length === 0 || upload.bytes.length > MAX_RESOURCE_FILE_BYTES) {
    throw new UploadValidationError('The PDF must be smaller than 25 MB.');
  }

  const header = upload.bytes.subarray(0, 5).toString('ascii');
  const content = upload.bytes.toString('latin1');
  if (header !== '%PDF-' || !content.includes('%%EOF')) {
    throw new UploadValidationError('The file does not contain a valid PDF signature.');
  }
  if (/\/encrypt\b/i.test(content)) {
    throw new UploadValidationError('Encrypted PDFs are not accepted.');
  }
  if (/\/(?:javascript|js|embeddedfile|launch)\b/i.test(content)) {
    throw new UploadValidationError('Active PDF content is not accepted.');
  }

  return {
    filename,
    mime: 'application/pdf',
    sizeBytes: upload.bytes.length,
  };
}

function isWithin(parent: string, candidate: string): boolean {
  const relative = path.relative(parent, candidate);
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

export class LocalStorageAdapter {
  readonly root: string;

  constructor(root?: string) {
    const workingDirectory = process.cwd();
    const workspaceRoot = /[\\/]apps[\\/](?:web|admin)$/.test(workingDirectory)
      ? path.resolve(workingDirectory, '..', '..')
      : workingDirectory;
    this.root = path.resolve(
      root ?? process.env.FILE_STORAGE_ROOT ?? path.join(workspaceRoot, 'storage', 'files'),
    );
    const publicRoots = [
      path.resolve(workingDirectory, 'public'),
      path.resolve(workspaceRoot, 'public'),
      path.resolve(workspaceRoot, 'apps', 'web', 'public'),
      path.resolve(workspaceRoot, 'apps', 'admin', 'public'),
    ];
    if (publicRoots.some((publicRoot) => isWithin(publicRoot, this.root))) {
      throw new Error('File storage must be outside all public directories.');
    }
  }

  async put(bytes: Buffer): Promise<string> {
    await mkdir(this.root, { recursive: true });
    const key = randomUUID();
    await writeFile(path.join(this.root, key), bytes, { flag: 'wx', mode: 0o600 });
    return key;
  }

  async get(key: string): Promise<Buffer> {
    this.assertKey(key);
    return readFile(path.join(this.root, key));
  }

  async delete(key: string): Promise<void> {
    this.assertKey(key);
    await rm(path.join(this.root, key), { force: true });
  }

  private assertKey(key: string): void {
    if (!/^[0-9a-f-]{36}$/i.test(key)) {
      throw new Error('Invalid storage key.');
    }
  }
}