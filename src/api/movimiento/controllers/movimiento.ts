import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::movimiento.movimiento', () => ({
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
