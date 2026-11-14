import { prisma } from '../db/client';
import type { Role, ResourceStatus } from '@prisma/client';

/**
 * Resource Access Policy (SR-08)
 *
 * Central policy module for resource visibility.
 * Deny by default — only explicitly allowed actions pass.
 *
 * Rules:
 * - PUBLISHED: anyone can view
 * - DRAFT / PENDING_SCAN / PENDING_REVIEW / QUARANTINED: only owner, moderator, or admin
 * - REJECTED: only owner (to see rejection reason) or moderator/admin
 * - Non-existent: returns null (caller should 404, NOT 403 — enumeration resistance)
 */

export interface ResourceViewer {
  userId?: string;
  role?: Role;
}

export interface ResourceForPolicy {
  id: string;
  ownerId: string;
  status: ResourceStatus;
}

/**
 * Check if a resource is visible to a viewer (synchronous, in-memory).
 *
 * Rules:
 * - PUBLISHED: anyone can view
 * - DRAFT / PENDING_SCAN / PENDING_REVIEW / QUARANTINED: only owner, moderator, or admin
 * - REJECTED: only owner (to see rejection reason) or moderator/admin
 */
export function isResourceVisible(viewer: ResourceViewer, resource: ResourceForPolicy): boolean {
  if (resource.status === 'PUBLISHED') return true;
  if (!viewer.userId) return false;
  if (resource.ownerId === viewer.userId) return true;
  if (viewer.role === 'MODERATOR' || viewer.role === 'ADMIN') return true;
  return false;
}

/**
 * Check if a viewer can see a resource by ID or object.
 * Returns the resource if allowed, null if not.
 *
 * This function NEVER throws — callers should return 404 on null
 * to prevent resource enumeration (SR-31 principle applied to resources).
 */
export async function canViewResource(
  viewer: ResourceViewer,
  resourceOrId: string | ResourceForPolicy,
): Promise<ResourceForPolicy | null> {
  const resource =
    typeof resourceOrId === 'string'
      ? await prisma.resource.findUnique({
          where: { id: resourceOrId },
          select: {
            id: true,
            ownerId: true,
            status: true,
          },
        })
      : resourceOrId;

  if (!resource) return null;

  return isResourceVisible(viewer, resource) ? resource : null;
}

/**
 * Check if a viewer can edit a resource.
 * Admin can edit any resource; otherwise only owner in DRAFT or REJECTED status.
 */
export function canEditResource(viewer: ResourceViewer, resource: ResourceForPolicy): boolean {
  if (!viewer.userId) return false;
  if (viewer.role === 'ADMIN') return true;

  // Only owner can edit
  if (resource.ownerId !== viewer.userId) return false;

  // Can only edit draft or rejected resources
  return resource.status === 'DRAFT' || resource.status === 'REJECTED';
}

/**
 * Get a full resource with all detail-page data, policy-checked.
 * Returns null if resource doesn't exist or viewer has no access.
 */
export async function getResourceDetail(viewer: ResourceViewer, resourceId: string) {
  // First check policy
  const policyCheck = await canViewResource(viewer, resourceId);
  if (!policyCheck) return null;

  // Fetch full resource with relations
  const resource = await prisma.resource.findUnique({
    where: { id: resourceId },
    include: {
      owner: {
        select: {
          id: true,
          fullName: true,
          verificationStatus: true,
          university: {
            select: { shortName: true, name: true },
          },
        },
      },
      course: {
        select: {
          id: true,
          name: true,
          code: true,
          universityId: true,
          university: {
            select: {
              id: true,
              shortName: true,
              name: true,
            },
          },
        },
      },
      files: {
        select: {
          id: true,
          filename: true,
          mime: true,
          sizeBytes: true,
          scanStatus: true,
        },
      },
      _count: {
        select: {
          savedBy: true,
          orders: true,
        },
      },
    },
  });

  return resource;
}
