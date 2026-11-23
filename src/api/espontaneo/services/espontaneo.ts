import { factories } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import type { FiltrosListado } from '../../../utils/filtros-listado';
import {
  assertSinDetalle,
  assertTipo,
  getMovimiento,
  listadoDetalle,
  registrarDetalle,
  texto,
} from '../../../utils/movimientos';

const { ValidationError } = errors;
const UID = 'api::espontaneo.espontaneo';
const POPULATE = ['movimiento'];

export default factories.createCoreService(UID, () => ({
  async create(params: any) {
    const movimiento = await getMovimiento(params?.data?.movimiento);
    assertTipo(movimiento, 'HABER');
    await assertSinDetalle(movimiento);
    return super.create(params);
  },

  listado(page: number, filtros: FiltrosListado = {}) {
    return listadoDetalle(UID, page, {}, filtros);
  },

  // Crea el movimiento (HABER, ARS, usuario logueado) y el detalle en una sola transacción.
  async registrar(body: any, user: { id: number }) {
    return registrarDetalle(user, { ...body, type: 'HABER' }, (movimiento) =>
      strapi.documents(UID).create({
        data: {
          date: body.date,
          description: texto(body.description),
          aportante: texto(body.aportante),
          movimiento: movimiento.documentId,
        },
        populate: POPULATE as any,
      })
    );
  },

  /**
   * Update an Espontáneo and capture audit log
   * @param params - Update params including documentId and data
   * @returns Updated entity
   */
  async update(params: any = {}) {
    try {
      // Get user from params (passed by controller)
      const user = params.user || {};
      
      // 1. Fetch before state
      const beforeData = await strapi.documents(UID).findOne({
        documentId: params.documentId,
        populate: POPULATE as any,
      });

      // 2. Perform update (remove user from params before calling super)
      const { user: _, ...updateParams } = params;
      const result = await super.update(updateParams);

      // 3. Fetch after state
      const afterData = await strapi.documents(UID).findOne({
        documentId: params.documentId,
        populate: POPULATE as any,
      });

      // 4. Capture audit log
      const movimientoData = (beforeData as any)?.movimiento;
      const movimientoDocumentId = movimientoData?.documentId;
      if (movimientoDocumentId && user?.id) {
        await strapi.service('api::audit-log.audit-log').captureAuditLog(
          beforeData,
          afterData,
          movimientoDocumentId,
          user.id
        );
      }

      return result;
    } catch (error) {
      console.error('Error updating Espontáneo or capturing audit log:', error);

      // Try to create error audit log
      try {
        const changedFields = params.data ? Object.keys(params.data) : [];
        const errorMessage = error instanceof Error ? error.message : String(error);
        const userId = params.user?.id ?? null;
        await strapi.service('api::audit-log.audit-log').captureAuditLogError({
          movimiento_id: null,
          user_id: userId,
          error_message: errorMessage,
          changed_fields: changedFields,
        });
      } catch (auditError) {
        console.error('Failed to create error audit-log:', auditError);
      }

      throw error;
    }
  },
}));
