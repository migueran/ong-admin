import { factories } from '@strapi/strapi';

const UID = 'api::audit-log.audit-log';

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
    const before = beforeData[key];
    const after = afterData[key];

    // Simple equality check for primitives and objects
    if (JSON.stringify(before) !== JSON.stringify(after)) {
      changedFields.push(key);
    }
  }

  return changedFields;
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

      // Validate inputs
      if (!beforeData) {
        console.log('[AUDIT LOG] beforeData is falsy');
        return null;
      }
      if (!afterData) {
        console.log('[AUDIT LOG] afterData is falsy');
        return null;
      }
      if (!movimientoId) {
        console.log('[AUDIT LOG] movimientoId is falsy:', movimientoId);
        return null;
      }
      if (!userId) {
        console.log('[AUDIT LOG] userId is falsy:', userId);
        return null;
      }

      // Compute changed fields by diffing snapshots
      const changedFields = computeChangedFields(beforeData, afterData);
      console.log('[AUDIT LOG] changedFields:', changedFields);

      // If nothing changed, don't create an audit log
      if (changedFields.length === 0) {
        console.log('[AUDIT LOG] No fields changed, skipping audit log creation');
        return null;
      }

      // Create the audit log entry
      const auditLogEntry = await strapi.documents(UID as any).create({
        data: {
          movimiento_id: movimientoId,
          before_data: beforeData,
          after_data: afterData,
          changed_fields: changedFields,
          user_id: userId,
          timestamp: new Date(),
        } as any,
      });

      console.log('[AUDIT LOG] Successfully created audit log entry:', auditLogEntry?.documentId);
      return auditLogEntry;
    } catch (error) {
      // Log error but don't fail the update
      console.error('Error creating audit log:', error);
      return null;
    }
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
    try {
      const auditLogEntry = await strapi.documents(UID as any).create({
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

      return auditLogEntry;
    } catch (error) {
      console.error('Error creating error audit-log:', error);
      return null;
    }
  },
}));
