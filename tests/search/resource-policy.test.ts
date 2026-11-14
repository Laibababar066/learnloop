import { describe, it, expect } from 'vitest';
import { isResourceVisible, canEditResource, canViewResource } from '@learnloop/core/policy';

/**
 * SR-08: Object-Level Authorization Policy Tests.
 * Deny by default. Verify unpublished resources never leak to unauthorized viewers.
 */
describe('SR-08: Resource Access Control Policy', () => {
  const publishedResource = {
    id: 'res-pub-1',
    ownerId: 'user-ayesha',
    status: 'PUBLISHED' as const,
  };

  const draftResource = {
    id: 'res-draft-1',
    ownerId: 'user-ayesha',
    status: 'DRAFT' as const,
  };

  const quarantinedResource = {
    id: 'res-quar-1',
    ownerId: 'user-ayesha',
    status: 'QUARANTINED' as const,
  };

  const rejectedResource = {
    id: 'res-rej-1',
    ownerId: 'user-ayesha',
    status: 'REJECTED' as const,
  };

  describe('isResourceVisible & canViewResource', () => {
    it('allows anonymous visitor to view PUBLISHED resources', async () => {
      const viewer = { userId: undefined, role: undefined };
      expect(isResourceVisible(viewer, publishedResource)).toBe(true);

      const asyncResult = await canViewResource(viewer, publishedResource);
      expect(asyncResult).not.toBeNull();
      expect(asyncResult?.id).toBe(publishedResource.id);
    });

    it('denies anonymous visitor from viewing DRAFT or non-published resources', async () => {
      const viewer = { userId: undefined, role: undefined };
      expect(isResourceVisible(viewer, draftResource)).toBe(false);
      expect(isResourceVisible(viewer, quarantinedResource)).toBe(false);
      expect(isResourceVisible(viewer, rejectedResource)).toBe(false);

      const asyncResult = await canViewResource(viewer, draftResource);
      expect(asyncResult).toBeNull();
    });

    it('allows owner to view their own DRAFT, QUARANTINED, and REJECTED resources', () => {
      const ownerViewer = { userId: 'user-ayesha', role: 'STUDENT' as const };
      expect(isResourceVisible(ownerViewer, draftResource)).toBe(true);
      expect(isResourceVisible(ownerViewer, quarantinedResource)).toBe(true);
      expect(isResourceVisible(ownerViewer, rejectedResource)).toBe(true);
    });

    it('denies other students from viewing an author’s non-published resource', () => {
      const otherStudent = { userId: 'user-ali', role: 'STUDENT' as const };
      expect(isResourceVisible(otherStudent, draftResource)).toBe(false);
      expect(isResourceVisible(otherStudent, quarantinedResource)).toBe(false);
      expect(isResourceVisible(otherStudent, rejectedResource)).toBe(false);
    });

    it('allows MODERATOR and ADMIN to view any resource status for auditing/moderation', () => {
      const moderator = { userId: 'mod-1', role: 'MODERATOR' as const };
      const admin = { userId: 'admin-1', role: 'ADMIN' as const };

      expect(isResourceVisible(moderator, draftResource)).toBe(true);
      expect(isResourceVisible(moderator, quarantinedResource)).toBe(true);

      expect(isResourceVisible(admin, draftResource)).toBe(true);
      expect(isResourceVisible(admin, quarantinedResource)).toBe(true);
    });
  });

  describe('canEditResource', () => {
    it('allows owner to edit their own DRAFT or REJECTED resource', () => {
      const owner = { userId: 'user-ayesha', role: 'STUDENT' as const };
      expect(canEditResource(owner, draftResource)).toBe(true);
      expect(canEditResource(owner, rejectedResource)).toBe(true);
    });

    it('denies student from directly modifying a PUBLISHED resource (must unpublish/create new version)', () => {
      const owner = { userId: 'user-ayesha', role: 'STUDENT' as const };
      expect(canEditResource(owner, publishedResource)).toBe(false);
    });

    it('denies other students from editing a resource', () => {
      const otherStudent = { userId: 'user-ali', role: 'STUDENT' as const };
      expect(canEditResource(otherStudent, draftResource)).toBe(false);
    });

    it('denies anonymous visitor from editing a resource', () => {
      const anonymous = { userId: undefined, role: undefined };
      expect(canEditResource(anonymous, draftResource)).toBe(false);
    });

    it('allows ADMIN to edit or override any resource regardless of status', () => {
      const admin = { userId: 'admin-1', role: 'ADMIN' as const };
      expect(canEditResource(admin, publishedResource)).toBe(true);
      expect(canEditResource(admin, draftResource)).toBe(true);
    });

    it('denies MODERATOR from directly editing resource content (moderators flag/remove, not modify content)', () => {
      const moderator = { userId: 'mod-1', role: 'MODERATOR' as const };
      expect(canEditResource(moderator, draftResource)).toBe(false);
    });
  });
});
