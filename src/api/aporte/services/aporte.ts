import { factories } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import type { FiltrosListado } from '../../../utils/filtros-listado';
import {
  assertEditable,
  assertSinDetalle,
  assertTipo,
  getMovimiento,
  listadoDetalle,
  MOVIMIENTO,
  POPULATE_MOVIMIENTO_AUDIT,
  refWhere,
  registrarDetalle,
  texto,
} from '../../../utils/movimientos';

const { ValidationError } = errors;
const UID = 'api::aporte.aporte';
const POPULATE = ['movimiento', 'grupo'];
const POPULATE_AUDIT = {
  grupo: true,
  movimiento: { populate: POPULATE_MOVIMIENTO_AUDIT },
};
const EDITABLES = ['description', 'grupo', 'date'];

export default factories.createCoreService(UID, () => ({
  async create(params: any) {
    const movimiento = await getMovimiento(params?.data?.movimiento);
    assertTipo(movimiento, 'HABER');
    await assertSinDetalle(movimiento);
    return super.create(params);
  },

  listado(page: number, filtros: FiltrosListado = {}) {
    return listadoDetalle(UID, page, { grupo: true }, filtros);
  },

  // Crea el movimiento (HABER, ARS, usuario logueado) y el detalle en una sola transacción.
  async registrar(body: any, user: { id: number }) {
    const where = refWhere(body.grupo);
    if (!where) throw new ValidationError('grupo es obligatorio');
    const grupo = await strapi.db.query('api::grupo.grupo').findOne({ where });
    if (!grupo) throw new ValidationError('grupo no existe');
    return registrarDetalle(user, { ...body, type: 'HABER' }, (movimiento) =>
      strapi.documents(UID).create({
        data: {
          description: texto(body.description),
          grupo: grupo.documentId,
          movimiento: movimiento.documentId,
        },
        populate: POPULATE as any,
      })
    );
  },

  /**
   * Update an Aporte and capture audit log
   * @param params - Update params including documentId and data
   * @returns Updated entity
   */
  async update(params: any = {}) {
    let auditFailure: { error: unknown; movimientoId: number | null; userId: number | null; fields: string[] } | undefined;
    try {
      // Get user from params (passed by controller)
      const user = params.user || {};
      const documentId = params.documentId;
      const updateData = { ...(params.data || {}) };

      if (!documentId) {
        throw new Error('documentId is required');
      }

      return await strapi.db.transaction(async () => {
        const beforeData = await strapi.documents(UID).findOne({
          documentId,
          populate: POPULATE_AUDIT as any,
        });

        if (!beforeData) throw new ValidationError('El aporte no existe');
        const movimiento = 'movimiento' in beforeData && typeof beforeData.movimiento === 'object'
          ? beforeData.movimiento
          : null;
        if (movimiento && 'bloqueado' in movimiento && movimiento.bloqueado === true) {
          throw new ValidationError('El registro está bloqueado y no puede modificarse');
        }
        assertEditable(updateData, EDITABLES);

        if ('grupo' in updateData) {
          const where = refWhere(updateData.grupo);
          if (!where) throw new ValidationError('grupo es obligatorio');
          const grupo = await strapi.db.query('api::grupo.grupo').findOne({ where });
          if (!grupo) throw new ValidationError('grupo no existe');
          updateData.grupo = grupo.documentId;
        }
        if ('date' in updateData && (typeof updateData.date !== 'string' || Number.isNaN(Date.parse(updateData.date)))) {
          throw new ValidationError('date es obligatoria');
        }
        if ('description' in updateData) updateData.description = texto(updateData.description) ?? null;

        const { date, ...aporteData } = updateData;
        if (date !== undefined) {
          if (!movimiento || !('documentId' in movimiento) || typeof movimiento.documentId !== 'string' || !movimiento.documentId) {
            throw new ValidationError('El aporte no tiene movimiento');
          }
          await strapi.documents(MOVIMIENTO).update({
            documentId: movimiento.documentId,
            data: { date },
          });
        }

        if (Object.keys(aporteData).length) {
          await strapi.documents(UID).update({
            documentId,
            data: aporteData,
            populate: POPULATE as any,
          });
        }

        const afterData = await strapi.documents(UID).findOne({
          documentId,
          populate: POPULATE_AUDIT as any,
        });

        const movimientoId = movimiento && 'id' in movimiento && typeof movimiento.id === 'number' ? movimiento.id : undefined;
        const auditLogService = strapi.service('api::audit-log.audit-log');
        try {
          await auditLogService.captureAuditLogOrThrow(beforeData, afterData, movimientoId, user?.id);
        } catch (auditError) {
          auditFailure = { error: auditError, movimientoId: movimientoId ?? null, userId: user?.id ?? null, fields: Object.keys(updateData) };
          throw auditError;
        }

        return afterData;
      });
    } catch (error) {
      if (auditFailure) {
        try {
          await strapi.service('api::audit-log.audit-log').captureAuditLogError({
            movimiento_id: auditFailure.movimientoId,
            user_id: auditFailure.userId,
            error_message: auditFailure.error instanceof Error ? auditFailure.error.message : String(auditFailure.error),
            changed_fields: auditFailure.fields,
          });
        } catch (fallbackError) {
          console.error('Error creating fallback audit log for Aporte:', fallbackError);
        }
      }
      console.error('Error updating Aporte or capturing audit log:', error);
      throw error;
    }
  },
}));
