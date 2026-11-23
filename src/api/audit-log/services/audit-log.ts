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
      // Validate inputs
      if (!beforeData || !afterData || !movimientoId || !userId) {
        return null;
      }

      // Compute changed fields by diffing snapshots
      const changedFields = computeChangedFields(beforeData, afterData);

      // If nothing changed, don't create an audit log
      if (changedFields.length === 0) {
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

      return auditLogEntry;
    } catch (error) {
      // Log error but don't fail the update
      console.error('Error creating audit log:', error);
      return null;
    }
  },
}));
