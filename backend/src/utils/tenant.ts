/**
 * Strips immutable tenant-ownership and system fields from incoming payloads
 * so clients cannot reassign records to another gym or user on create/update.
 */
export function stripTenantFields<T extends Record<string, any>>(
  payload: T,
): Omit<T, '_id' | 'gymId' | 'ownerId' | 'userId' | '__v' | 'createdAt' | 'updatedAt'> {
  const sanitized = { ...(payload ?? {}) } as Record<string, any>;
  delete sanitized._id;
  delete sanitized.gymId;
  delete sanitized.ownerId;
  delete sanitized.userId;
  delete sanitized.__v;
  delete sanitized.createdAt;
  delete sanitized.updatedAt;
  return sanitized as Omit<
    T,
    '_id' | 'gymId' | 'ownerId' | 'userId' | '__v' | 'createdAt' | 'updatedAt'
  >;
}
