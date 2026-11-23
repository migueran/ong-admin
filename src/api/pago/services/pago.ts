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
const PAGO = 'api::pago.pago';
const PROVEEDOR = 'api::proveedor.proveedor';
const POPULATE = ['proveedor', 'movimiento'];

// Store for beforeUpdate hook data
const beforeUpdateData = new Map<string, any>();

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

  cambiarCuenta(documentId: string, cuenta: unknown) {
    return cambiarCuentaDetalle(PAGO, documentId, cuenta, POPULATE);
  },
}));

// Register lifecycle hooks for audit logging
strapi.db?.lifecycles?.subscribe?.({
  models: [PAGO],

  async beforeUpdate(event: any) {
    const { params } = event;
    const { documentId } = params;

    try {
      const existing = await strapi.documents(PAGO).findOne({ documentId, populate: POPULATE as any });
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
      console.error('Error capturing audit log for Pago update:', error);
    }
  },
});
