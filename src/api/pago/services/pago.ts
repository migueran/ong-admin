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
      const documentId = params.documentId;
      const updateData = params.data || {};
      
      if (!documentId) {
        throw new Error('documentId is required');
      }

      // 1. Fetch before state
      const beforeData = await strapi.documents(PAGO).findOne({
        documentId,
        populate: POPULATE as any,
      });

      // 2. Perform update using strapi.documents API
      const result = await strapi.documents(PAGO).update({
        documentId,
        data: updateData,
        populate: POPULATE as any,
      });

      // 3. Fetch after state
      const afterData = await strapi.documents(PAGO).findOne({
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
      console.error('Error updating Pago or capturing audit log:', error);
      throw error;
    }
  },
}));
