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
const PAGO = 'api::pago.pago';
const PROVEEDOR = 'api::proveedor.proveedor';
const POPULATE = ['proveedor', 'movimiento'];

export default factories.createCoreService(PAGO, () => ({
  async create(params: any) {
    const movimiento = await getMovimiento(params?.data?.movimiento);
    assertTipo(movimiento, 'DEBE');
    await assertSinDetalle(movimiento);
    return super.create(params);
  },

  listado(page: number, filtros: FiltrosListado = {}) {
    return listadoDetalle(PAGO, page, { proveedor: true }, filtros);
  },

  // Crea (opcionalmente) el proveedor, el movimiento y el pago en una sola transacción.
  async registrar(body: any, user: { id: number }) {
    const nroComprobante = texto(body.nroComprobante);
    if (!nroComprobante) throw new ValidationError('nroComprobante es obligatorio');

    return registrarDetalle(user, { ...body, type: 'DEBE' }, async (movimiento) => {
      let proveedor: any;
      if (body.proveedorNuevo) {
        const nuevo = body.proveedorNuevo;
        if (!texto(nuevo.name)) throw new ValidationError('El nombre del proveedor nuevo es obligatorio');
        proveedor = await strapi.documents(PROVEEDOR).create({
          data: {
            name: texto(nuevo.name) as string,
            cuit: texto(nuevo.cuit),
            domicilio: texto(nuevo.domicilio),
            mail: texto(nuevo.mail),
            phone: texto(nuevo.phone),
            description: texto(nuevo.description),
          },
        });
      } else {
        const where = refWhere(body.proveedor);
        if (!where) throw new ValidationError('proveedor es obligatorio');
        proveedor = await strapi.db.query(PROVEEDOR).findOne({ where });
        if (!proveedor) throw new ValidationError('proveedor no existe');
      }

      return strapi.documents(PAGO).create({
        data: {
          nroComprobante,
          date: body.date,
          description: texto(body.description),
          proveedor: proveedor.documentId,
          movimiento: movimiento.documentId,
        },
        populate: POPULATE as any,
      });
    });
  },

  /**
   * Update a Pago and capture audit log
   * @param params - Update params including documentId and data
   * @returns Updated entity
   */
  async update(params: any = {}) {
    try {
      // Get user from params (passed by controller)
      const user = params.user || {};
      
      // 1. Fetch before state
      const beforeData = await strapi.documents(PAGO).findOne({
        documentId: params.documentId,
        populate: POPULATE as any,
      });

      // 2. Perform update (remove user from params before calling super)
      const { user: _, ...updateParams } = params;
      const result = await super.update(updateParams);

      // 3. Fetch after state
      const afterData = await strapi.documents(PAGO).findOne({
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
      console.error('Error updating Pago or capturing audit log:', error);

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
