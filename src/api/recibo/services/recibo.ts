import { factories } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import type { FiltrosListado } from '../../../utils/filtros-listado';
import {
  assertSinDetalle,
  assertTipo,
  getMovimiento,
  listadoDetalle,
  refWhere,
  registrarDetalle,
  texto,
  MOVIMIENTO,
} from '../../../utils/movimientos';

const { ValidationError } = errors;
const UID = 'api::recibo.recibo';
const MOVIMIENTO_UID = MOVIMIENTO;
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
    const nroComprobante = texto(body.nroComprobante);
    if (!nroComprobante) throw new ValidationError('nroComprobante es obligatorio');
    return registrarDetalle(user, { ...body, type: 'HABER' }, (movimiento) =>
      strapi.documents(UID).create({
        data: {
          date: body.date,
          description: texto(body.description),
          nroComprobante,
          movimiento: movimiento.documentId,
        },
        populate: POPULATE as any,
      })
    );
  },

  /**
   * Update a Recibo and capture audit log
   * @param params - Update params including documentId and data
   * @returns Updated entity
   */
  async update(params: any = {}) {
    try {
      // Get user from params (passed by controller)
      const user = params.user || {};
      const documentId = params.documentId;
      const updateData = params.data || {};
      
      if (!documentId) {
        throw new Error('documentId is required');
      }
      
      // 1. Fetch before state
      const beforeData = await strapi.documents(UID).findOne({
        documentId,
        populate: POPULATE as any,
      });

      // 2. Perform update using strapi.documents API
      const result = await strapi.documents(UID).update({
        documentId,
        data: updateData,
        populate: POPULATE as any,
      });

      // 3. Fetch after state
      const afterData = await strapi.documents(UID).findOne({
        documentId,
        populate: POPULATE as any,
      });

      // 4. Capture audit log
      const movimientoData = (beforeData as any)?.movimiento;
      if (movimientoData && user?.id) {
        // The movimiento is populated, so we should have its ID
        // Strapi's populate returns the full object with id field
        const movimientoId = (movimientoData as any)?.id;
        
        if (movimientoId) {
          await strapi.service('api::audit-log.audit-log').captureAuditLog(
            beforeData,
            afterData,
            movimientoId,
            user.id
          );
        }
      }

      return result;
    } catch (error) {
      console.error('Error updating Recibo or capturing audit log:', error);
      throw error;
    }
  },
}));
