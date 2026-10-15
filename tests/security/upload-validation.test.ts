import { describe, expect, it } from 'vitest';
import {
  MAX_RESOURCE_FILE_BYTES,
  UploadValidationError,
  validatePdfUpload,
} from '../../packages/core/src/storage/local-storage';

function pdf(content = ''): Buffer {
  return Buffer.from(`%PDF-1.7\n${content}\n%%EOF`, 'latin1');
}

describe('SR-13: Resource upload validation', () => {
  it('accepts a valid unencrypted PDF with a single extension', () => {
    expect(
      validatePdfUpload({
        filename: 'graphs-summary.pdf',
        mime: 'application/pdf',
        bytes: pdf(),
      }),
    ).toMatchObject({ filename: 'graphs-summary.pdf', mime: 'application/pdf' });
  });

  it('rejects executable disguises and double extensions', () => {
    expect(() =>
      validatePdfUpload({ filename: 'lecture.pdf.exe', mime: 'application/pdf', bytes: pdf() }),
    ).toThrow(UploadValidationError);
    expect(() =>
      validatePdfUpload({ filename: 'lecture.exe.pdf', mime: 'application/pdf', bytes: pdf() }),
    ).toThrow(UploadValidationError);
  });

  it('rejects MIME spoofing, invalid signatures, and oversized content', () => {
    expect(() =>
      validatePdfUpload({ filename: 'notes.pdf', mime: 'application/octet-stream', bytes: pdf() }),
    ).toThrow(UploadValidationError);
    expect(() =>
      validatePdfUpload({
        filename: 'notes.pdf',
        mime: 'application/pdf',
        bytes: Buffer.from('MZ executable'),
      }),
    ).toThrow(UploadValidationError);

    const oversized = Buffer.alloc(MAX_RESOURCE_FILE_BYTES + 1);
    oversized.write('%PDF-1.7');
    oversized.write('%%EOF', oversized.length - 5);
    expect(() =>
      validatePdfUpload({ filename: 'notes.pdf', mime: 'application/pdf', bytes: oversized }),
    ).toThrow(UploadValidationError);
  });

  it('rejects encrypted and active-content PDFs', () => {
    expect(() =>
      validatePdfUpload({
        filename: 'encrypted.pdf',
        mime: 'application/pdf',
        bytes: pdf('/Encrypt 3 0 R'),
      }),
    ).toThrow('Encrypted PDFs are not accepted.');
    expect(() =>
      validatePdfUpload({
        filename: 'active.pdf',
        mime: 'application/pdf',
        bytes: pdf('/JavaScript'),
      }),
    ).toThrow('Active PDF content is not accepted.');
  });
});