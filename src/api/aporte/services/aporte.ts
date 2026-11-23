import { factories } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import type { FiltrosListado } from '../../../utils/filtros-listado';
import {
  assertSinDetalle,
  assertTipo,
  cambiarCuentaDetalle,
  getMovimiento,
  listadoDetalle,
  refWhere,
  registrarDetalle,
  texto,
} from '../../../utils/movimientos';

const { ValidationError } = errors;
const UID = 'api::aporte.aporte';
const POPULATE = ['movimiento', 'grupo'];

// Store for beforeUpdate hook data
const beforeUpdateData = new Map<string, any>();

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

  cambiarCuenta(documentId: string, cuenta: unknown) {
    return cambiarCuentaDetalle(UID, documentId, cuenta, POPULATE);
  },
}));

// Register lifecycle hooks for audit logging
strapi.db?.lifecycles?.subscribe?.({
  models: [UID],

  async beforeUpdate(event: any) {
    const { params } = event;
    const { documentId } = params;

    try {
      const existing = await strapi.documents(UID).findOne({ documentId, populate: POPULATE as any });
      if (existing) {
        beforeUpdateData.set(documentId, existing);
      }
    } catch (error) {
      console.error('Error fetching before data for audit log:', error);
    }
  },

  async afterUpdate(event: any) {
    const { result, params } = event;
    const { documentId } = params;

    try {
      const beforeData = beforeUpdateData.get(documentId);
      beforeUpdateData.delete(documentId);

      if (!beforeData || !result) {
        return;
      }

      const user = strapi.requestContext?.get()?.state?.user;
      if (!user || !user.id) {
        return;
      }

      const movimiento = result?.movimiento;
      if (!movimiento) {
        return;
      }

      if (movimiento?.bloqueado === true) {
        return;
      }

      const auditLogService = strapi.service('api::audit-log.audit-log');
      await auditLogService.captureAuditLog(
        {
          ...beforeData,
          movimiento: beforeData?.movimiento,
        },
        {
          ...result,
          movimiento: result?.movimiento,
        },
        movimiento?.id,
        user.id
      );
    } catch (error) {
      console.error('Error capturing audit log for Aporte update:', error);
    }
  },
});
