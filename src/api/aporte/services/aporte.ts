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
