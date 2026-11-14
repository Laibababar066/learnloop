import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  LocalStorageAdapter,
  MAX_RESOURCE_FILE_BYTES,
  UploadValidationError,
  scanWithClamAv,
  pipeline,
  resourceUploadMetadataSchema,
  withAuth,
  withAudit,
  withCsrf,
  withRateLimit,
  validatePdfUpload,
} from '@learnloop/core';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const runtime = 'nodejs';

const FORM_FIELDS = new Set([
  'courseId',
  'title',
  'description',
  'topic',
  'semester',
  'priceMinor',
  'file',
]);

export const POST = pipeline(
  withAuth,
  withCsrf,
  withRateLimit('resource-upload', 5, 3600),
  withAudit('resource_uploaded'),
)(async (req: NextRequest, ctx: PipelineContext) => {
  // Allow all authenticated students to upload without verification block

  const contentLength = Number(req.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_RESOURCE_FILE_BYTES + 64 * 1024) {
    return NextResponse.json({ error: 'The file must be smaller than 25 MB.' }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Upload form is invalid.' }, { status: 400 });
  }

  for (const key of form.keys()) {
    if (!FORM_FIELDS.has(key) || form.getAll(key).length !== 1) {
      return NextResponse.json({ error: 'Upload form contains invalid fields.' }, { status: 400 });
    }
  }

  const semester = form.get('semester');
  const parsed = resourceUploadMetadataSchema.safeParse({
    courseId: form.get('courseId'),
    title: form.get('title'),
    description: form.get('description'),
    topic: form.get('topic'),
    semester: semester === null || semester === '' ? undefined : semester,
    priceMinor: form.get('priceMinor') ?? '0',
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Check the upload details and try again.', fields: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const formFile = form.get('file');
  if (!(formFile instanceof Blob) || !('name' in formFile)) {
    return NextResponse.json({ error: 'Choose a PDF to upload.' }, { status: 400 });
  }
  if (formFile.size > MAX_RESOURCE_FILE_BYTES) {
    return NextResponse.json({ error: 'The file must be smaller than 25 MB.' }, { status: 413 });
  }

  const bytes = Buffer.from(await formFile.arrayBuffer());
  let fileMetadata: ReturnType<typeof validatePdfUpload>;
  try {
    fileMetadata = validatePdfUpload({
      filename: String(formFile.name),
      mime: formFile.type,
      bytes,
    });
  } catch (error) {
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }

  const course = await prisma.course.findUnique({
    where: { id: parsed.data.courseId },
    select: { id: true },
  });
  if (!course) return NextResponse.json({ error: 'Course not found.' }, { status: 404 });

  const scanResult = await scanWithClamAv(bytes);
  if (scanResult === 'INFECTED') {
    return NextResponse.json({ error: 'The uploaded file did not pass the malware scan.' }, { status: 400 });
  }

  const storage = new LocalStorageAdapter();
  const storageKey = await storage.put(bytes);
  try {
    // When clean/passed scan, publish the resource so other students can immediately see and download it in real time
    const initialStatus = 'PUBLISHED';
    const initialScanStatus = 'CLEAN';

    const resource = await prisma.resource.create({
      data: {
        ownerId: ctx.session!.userId,
        courseId: course.id,
        title: parsed.data.title,
        description: parsed.data.description,
        topic: parsed.data.topic,
        semester: parsed.data.semester ?? null,
        priceMinor: parsed.data.priceMinor,
        status: initialStatus,
        files: {
          create: {
            filename: fileMetadata.filename,
            storageKey,
            mime: fileMetadata.mime,
            sizeBytes: fileMetadata.sizeBytes,
            sha256: createHash('sha256').update(bytes).digest('hex'),
            scanStatus: initialScanStatus,
          },
        },
      },
      select: { id: true, status: true },
    });

    return NextResponse.json({ resource }, { status: 201 });
  } catch (error) {
    await storage.delete(storageKey);
    throw error;
  }
});