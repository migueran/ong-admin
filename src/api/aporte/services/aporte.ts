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
} from '../../../utils/movimientos';

const { ValidationError } = errors;
const UID = 'api::aporte.aporte';
const POPULATE = ['movimiento', 'grupo'];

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
          date: body.date,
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
      console.error('Error updating Aporte or capturing audit log:', error);
      throw error;
    }
  },
}));
