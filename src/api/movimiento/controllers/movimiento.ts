import { factories } from '@strapi/strapi';
import { validarOrden } from '../../../utils/filtros-listado';

const UID = 'api::movimiento.movimiento';
const filtros = (q: any) => ({
  cuenta: q.cuenta || undefined,
  desde: q.desde || undefined,
  hasta: q.hasta || undefined,
  orden: validarOrden(q.orden),
});

export default factories.createCoreController(UID, ({ strapi }) => ({
  async reporte(ctx) {
    const page = Math.max(1, Number(ctx.query.page) || 1);
    ctx.body = await strapi.service(UID).reporte(filtros(ctx.query), page);
  },

  async exportar(ctx) {
    const buffer = await strapi.service(UID).exportar(filtros(ctx.query));
    ctx.set('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    ctx.set('Content-Disposition', 'attachment; filename="movimientos.xlsx"');
    ctx.body = buffer;
  },

  async create(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized('Se requiere un usuario autenticado');

    ctx.request.body = {
      ...ctx.request.body,
      data: { ...ctx.request.body?.data, user: user.documentId },
    };
    return super.create(ctx);
  },

  async update(ctx) {
    const { saldo, user, ...data } = ctx.request.body?.data ?? {};
    ctx.request.body = { ...ctx.request.body, data };
    return super.update(ctx);
  },
}));
