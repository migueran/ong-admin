import { factories } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import type { FiltrosListado } from '../../../utils/filtros-listado';
import {
  assertEditable,
  assertSinDetalle,
  assertTipo,
  getMovimiento,
  listadoDetalle,
  registrarDetalle,
  texto,
  MOVIMIENTO,
} from '../../../utils/movimientos';

const { ValidationError } = errors;
const UID = 'api::recibo.recibo';
const POPULATE = ['movimiento'];
const POPULATE_AUDIT = {
  movimiento: { populate: { cuenta: true, user: { fields: ['id', 'firstname', 'lastname', 'email'] as ('id' | 'firstname' | 'lastname' | 'email')[] } } },
};
const EDITABLES = ['description', 'date', 'nroComprobante'];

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
          description: texto(body.description),
          nroComprobante,
          movimiento: movimiento.documentId,
        },
        populate: POPULATE as any,
      })
    );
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
      const beforeData = await strapi.documents(UID).findOne({
        documentId,
        populate: POPULATE_AUDIT,
      });
      if (!beforeData) throw new ValidationError('El recibo no existe');
      const movimiento = 'movimiento' in beforeData && typeof beforeData.movimiento === 'object'
        ? beforeData.movimiento : null;
      if (!movimiento || !('id' in movimiento) || typeof movimiento.id !== 'number' ||
          !('documentId' in movimiento) || typeof movimiento.documentId !== 'string' || !movimiento.documentId) {
        throw new ValidationError('El recibo no tiene movimiento');
      }
      if ('bloqueado' in movimiento && movimiento.bloqueado === true) {
        throw new ValidationError('El registro está bloqueado y no puede modificarse');
      }

      const detalle: { description?: string | null; nroComprobante?: string } = {};
      if ('description' in data) detalle.description = texto(data.description) ?? null;
      if ('nroComprobante' in data) detalle.nroComprobante = texto(data.nroComprobante);
      if ('date' in data) {
        await strapi.documents(MOVIMIENTO).update({ documentId: movimiento.documentId, data: { date: data.date } });
      }
      if (Object.keys(detalle).length) {
        // Strapi accepts null for optional text fields, although its input type omits it.
        await strapi.documents(UID).update({
          documentId,
          data: detalle as { description?: string; nroComprobante?: string },
        });
      }
      const afterData = await strapi.documents(UID).findOne({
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
