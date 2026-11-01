import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import { assertEditable, assertEsUltimo, MOVIMIENTO } from './utils/movimientos';

const { ValidationError } = errors;
const PAGO = 'api::pago.pago';
const PROVEEDOR = 'api::proveedor.proveedor';

export default {
  register({ strapi }: { strapi: Core.Strapi }) {
    // Las rutas de api::* siempre son content-api; estas se montan como rutas de admin
    // para autenticarse con la sesión del panel (ctx.state.user = admin logueado).
    const policies = ['admin::isAuthenticatedAdmin'];
    const info = { apiName: 'pago' };
    strapi.server.routes({
      type: 'admin',
      prefix: '/ong',
      routes: [
        { method: 'GET', path: '/pagos', handler: 'pago.listado', config: { policies }, info },
        { method: 'POST', path: '/pagos', handler: 'pago.registrar', config: { policies }, info },
        {
          method: 'PUT',
          path: '/pagos/:documentId/cuenta',
          handler: 'pago.cambiarCuenta',
          config: { policies },
          info,
        },
      ],
    });

    strapi.documents.use(async (context, next) => {
      const { uid, action, params } = context as any;
      if (uid !== PAGO && uid !== PROVEEDOR) return next();
      if (action !== 'update' && action !== 'delete') return next();

      const existente = await strapi.db.query(uid).findOne({
        where: { documentId: params.documentId },
        populate: uid === PAGO ? { movimiento: { populate: { cuenta: true } } } : undefined,
      });
      if (!existente) return next();

      if (action === 'update') {
        // El pago solo admite cambiar bloqueado; la cuenta se cambia por su endpoint propio.
        assertEditable(existente, params.data, uid === PAGO ? ['bloqueado'] : null);
        return next();
      }

      if (existente.bloqueado) throw new ValidationError('El registro está bloqueado y no puede eliminarse');

      if (uid === PROVEEDOR) {
        const pagos = await strapi.db.query(PAGO).count({ where: { proveedor: { id: existente.id } } });
        if (pagos > 0) throw new ValidationError(`No se puede eliminar: tiene ${pagos} pago(s) asociado(s)`);
        return next();
      }

      return strapi.db.transaction(async () => {
        const mov = existente.movimiento;
        if (mov) await assertEsUltimo(mov, mov.cuenta.id);
        const resultado = await next();
        if (mov) await strapi.documents(MOVIMIENTO).delete({ documentId: mov.documentId });
        return resultado;
      });
    });
  },

  bootstrap() {},
};
