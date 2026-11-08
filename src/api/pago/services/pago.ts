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
