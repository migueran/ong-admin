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
  refWhere,
  registrarDetalle,
  texto,
} from '../../../utils/movimientos';

const { ValidationError } = errors;
const PAGO = 'api::pago.pago';
const PROVEEDOR = 'api::proveedor.proveedor';
const POPULATE = ['proveedor', 'movimiento'];
const POPULATE_AUDIT = {
  proveedor: true,
  movimiento: { populate: { cuenta: true, user: { fields: ['id', 'firstname', 'lastname', 'email'] as ('id' | 'firstname' | 'lastname' | 'email')[] } } },
};
const EDITABLES = ['description', 'proveedor', 'date', 'nroComprobante'];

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
          description: texto(body.description),
          proveedor: proveedor.documentId,
          movimiento: movimiento.documentId,
        },
        populate: POPULATE as any,
      });
    });
  },

  async update(params: any = {}) {
    const documentId = params.documentId;
    const data = params.data ?? {};
    if (!documentId) throw new ValidationError('documentId es requerido');
    if (!params.user?.id) throw new ValidationError('Usuario no autenticado');
    if (typeof data !== 'object' || Array.isArray(data)) throw new ValidationError('Los datos son inválidos');
    assertEditable(data, EDITABLES);
    if ('description' in data && data.description !== null && typeof data.description !== 'string') {
      throw new ValidationError('description debe ser texto');
    }
    if ('nroComprobante' in data && !texto(data.nroComprobante)) {
      throw new ValidationError('nroComprobante es obligatorio');
    }
    if ('date' in data && (typeof data.date !== 'string' || Number.isNaN(Date.parse(data.date)))) {
      throw new ValidationError('date es obligatoria');
    }

    return strapi.db.transaction(async () => {
      const beforeData = await strapi.documents(PAGO).findOne({
        documentId,
        populate: POPULATE_AUDIT,
      });
      if (!beforeData) throw new ValidationError('El pago no existe');
      const movimiento = 'movimiento' in beforeData && typeof beforeData.movimiento === 'object'
        ? beforeData.movimiento : null;
      if (!movimiento || !('id' in movimiento) || typeof movimiento.id !== 'number' ||
          !('documentId' in movimiento) || typeof movimiento.documentId !== 'string' || !movimiento.documentId) {
        throw new ValidationError('El pago no tiene movimiento');
      }
      if ('bloqueado' in movimiento && movimiento.bloqueado === true) {
        throw new ValidationError('El registro está bloqueado y no puede modificarse');
      }

      const detalle: { description?: string | null; nroComprobante?: string; proveedor?: string } = {};
      if ('description' in data) detalle.description = texto(data.description) ?? null;
      if ('nroComprobante' in data) detalle.nroComprobante = texto(data.nroComprobante);
      if ('proveedor' in data) {
        const where = refWhere(data.proveedor);
        if (!where) throw new ValidationError('proveedor es obligatorio');
        const proveedor = await strapi.db.query(PROVEEDOR).findOne({ where });
        if (!proveedor) throw new ValidationError('proveedor no existe');
        detalle.proveedor = proveedor.documentId;
      }
      if ('date' in data) {
        await strapi.documents(MOVIMIENTO).update({ documentId: movimiento.documentId, data: { date: data.date } });
      }
      if (Object.keys(detalle).length) {
        // Strapi accepts null for optional text fields, although its input type omits it.
        await strapi.documents(PAGO).update({
          documentId,
          data: detalle as { description?: string; nroComprobante?: string; proveedor?: string },
        });
      }
      const afterData = await strapi.documents(PAGO).findOne({
        documentId,
        populate: POPULATE_AUDIT,
      });
      await strapi.service('api::audit-log.audit-log').captureAuditLogOrThrow(
        beforeData, afterData, movimiento.id, params.user.id
      );
      return afterData;
    });
  },
}));
