import { factories } from '@strapi/strapi';

const UID = 'api::audit-log.audit-log';

const IGNORED_FIELDS = new Set(['updatedAt', 'publishedAt']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function valuesDiffer(before: unknown, after: unknown): boolean {
  return JSON.stringify(before) !== JSON.stringify(after);
}

/**
 * Properties of the linked movement that actually changed, named movimiento.<property>.
 * Timestamp fields are omitted so the audit list stays focused on business data.
 */
function movimientoChanges(before: unknown, after: unknown): string[] {
  if (!isRecord(before) || !isRecord(after)) {
    return valuesDiffer(before, after) ? ['movimiento'] : [];
  }

  const changes: string[] = [];
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of keys) {
    if (IGNORED_FIELDS.has(key)) continue;
    if (valuesDiffer(before[key], after[key])) {
      changes.push(`movimiento.${key}`);
    }
  }
  return changes;
}

/**
 * Compute the diff between before and after objects.
 * Returns an array of field names that changed.
 */
function computeChangedFields(beforeData: any, afterData: any): string[] {
  if (!beforeData || !afterData) {
    return [];
  }

  const changedFields: string[] = [];
  const allKeys = new Set([...Object.keys(beforeData), ...Object.keys(afterData)]);

  for (const key of allKeys) {
    if (IGNORED_FIELDS.has(key)) continue;

    const before = beforeData[key];
    const after = afterData[key];
    if (key === 'movimiento') {
      changedFields.push(...movimientoChanges(before, after));
      continue;
    }

    if (valuesDiffer(before, after)) {
      changedFields.push(key);
    }
  }

  return changedFields;
}

async function createAuditLogEntry(
  beforeData: any,
  afterData: any,
  movimientoId: number,
  userId: number
) {
  if (!beforeData || !afterData || !movimientoId || !userId) {
    return null;
  }

  const changedFields = computeChangedFields(beforeData, afterData);
  if (changedFields.length === 0) {
    return null;
  }

  return strapi.documents(UID as any).create({
    data: {
      movimiento_id: movimientoId,
      before_data: beforeData,
      after_data: afterData,
      changed_fields: changedFields,
      user_id: userId,
      timestamp: new Date(),
    } as any,
  });
}

export default factories.createCoreService(UID as any, () => ({
  /**
   * Capture an audit log entry for a movement change.
   *
   * @param beforeData - State of the entity/movement before the change
   * @param afterData - State of the entity/movement after the change
   * @param movimientoId - ID of the linked Movimiento record
   * @param userId - ID of the user making the change
   * @returns The created audit log entry, or null if capture failed
   */
  async captureAuditLog(beforeData: any, afterData: any, movimientoId: number, userId: number) {
    try {
      console.log('[AUDIT LOG] captureAuditLog called with:', {
        beforeData: beforeData ? Object.keys(beforeData) : null,
        afterData: afterData ? Object.keys(afterData) : null,
        movimientoId,
        userId,
      });

      const auditLogEntry = await createAuditLogEntry(beforeData, afterData, movimientoId, userId);
      if (auditLogEntry) {
        console.log('[AUDIT LOG] Successfully created audit log entry:', auditLogEntry.documentId);
      }
      return auditLogEntry;
    } catch (error) {
      // Log error but don't fail the update
      console.error('Error creating audit log:', error);
      return null;
    }
  },

  async captureAuditLogOrThrow(beforeData: any, afterData: any, movimientoId: number, userId: number) {
    if (!beforeData || !afterData || !movimientoId || !userId) {
      throw new Error('Audit capture requires before/after data, movimiento ID, and user ID');
    }

    return createAuditLogEntry(beforeData, afterData, movimientoId, userId);
  },

  /**
   * Capture an audit log entry when audit creation fails.
   * Stores error information with null for data fields.
   *
   * @param errorData - Object containing movimiento_id, user_id, error_message, and changed_fields
   * @returns The created error audit log entry, or null if creation failed
   */
  async captureAuditLogError(errorData: {
    movimiento_id?: number | null;
    user_id?: number | null;
    error_message: string;
    changed_fields: string[];
  }) {
    return strapi.documents(UID as any).create({
      data: {
        movimiento_id: errorData.movimiento_id ?? null,
        before_data: null,
        after_data: null,
        changed_fields: errorData.changed_fields,
        user_id: errorData.user_id ?? null,
        timestamp: new Date(),
        error_message: errorData.error_message,
      } as any,
    });
  },
}));
