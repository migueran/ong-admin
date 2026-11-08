import { factories } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import type { FiltrosListado } from '../../../utils/filtros-listado';
import {
  assertSinDetalle,
  assertTipo,
  cambiarCuentaDetalle,
  getMovimiento,
  listadoDetalle,
  registrarDetalle,
  texto,
} from '../../../utils/movimientos';

const { ValidationError } = errors;
const CORRECCION = 'api::correccion.correccion';
const POPULATE = ['movimiento', 'movimientoCorregido'];

export default factories.createCoreService('api::correccion.correccion', () => ({
  async create(params: any) {
    const data = params?.data ?? {};
    if (data.type !== 'DEBE' && data.type !== 'HABER') {
      throw new ValidationError('type debe ser DEBE o HABER');
    }
    const movimiento = await getMovimiento(data.movimiento);
    assertTipo(movimiento, data.type);
    const corregido = await getMovimiento(data.movimientoCorregido, 'movimientoCorregido');
    if (corregido.id === movimiento.id) {
      throw new ValidationError('movimientoCorregido debe ser distinto de movimiento');
    }
    await assertSinDetalle(movimiento);
    return super.create(params);
  },

  listado(page: number, filtros: FiltrosListado = {}) {
    return listadoDetalle(CORRECCION, page, { movimientoCorregido: { populate: { cuenta: true } } }, filtros);
  },

  // Movimientos recientes para elegir cuál corregir.
  movimientos() {
    return strapi.db.query('api::movimiento.movimiento').findMany({
      orderBy: { date: 'desc' },
      limit: 200,
      populate: { cuenta: true },
    });
  },

  // Crea el movimiento (DEBE o HABER, ARS, usuario logueado) y la corrección en una sola transacción.
  async registrar(body: any, user: { id: number }) {
    if (body.type !== 'DEBE' && body.type !== 'HABER') {
      throw new ValidationError('type debe ser DEBE o HABER');
    }
    const corregido = await getMovimiento(body.movimientoCorregido, 'movimientoCorregido');

    return registrarDetalle(user, body, async (movimiento) =>
      strapi.documents(CORRECCION).create({
        data: {
          type: body.type,
          date: body.date,
          description: texto(body.description),
          movimiento: movimiento.documentId,
          movimientoCorregido: corregido.documentId,
        },
        populate: POPULATE as any,
      })
    );
  },

  cambiarCuenta(documentId: string, cuenta: unknown) {
    return cambiarCuentaDetalle(CORRECCION, documentId, cuenta, POPULATE);
  },
}));
