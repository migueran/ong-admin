import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import { assertEditable, assertEsUltimo, bajaInternaActiva, eliminarMovimiento, MOVIMIENTO } from './utils/movimientos';

const { ValidationError } = errors;
const PAGO = 'api::pago.pago';
const INGRESOS = ['api::aporte.aporte', 'api::espontaneo.espontaneo', 'api::recibo.recibo'];
const CORRECCION = 'api::correccion.correccion';
const CON_MOVIMIENTO = [PAGO, CORRECCION, ...INGRESOS];
const PROVEEDOR = 'api::proveedor.proveedor';

export default {
  register({ strapi }: { strapi: Core.Strapi }) {
    // Las rutas de api::* siempre son content-api; estas se montan como rutas de admin
    // para autenticarse con la sesión del panel (ctx.state.user = admin logueado).
    const policies = ['admin::isAuthenticatedAdmin'];
    
    // Helper para rutas que SI incluyen cambiarCuenta (solo Correcciones)
    const rutasConCambiarCuenta = (api: string, plural: string) => {
      const info = { apiName: api };
      const handler = (accion: string) => `${api}.${accion}`;
      return [
        { method: 'GET' as const, path: `/${plural}`, handler: handler('listado'), config: { policies }, info },
        { method: 'POST' as const, path: `/${plural}`, handler: handler('registrar'), config: { policies }, info },
        {
          method: 'PUT' as const,
          path: `/${plural}/:documentId/cuenta`,
          handler: handler('cambiarCuenta'),
          config: { policies },
          info,
        },
      ];
    };

    // Helper para rutas sin cambiarCuenta (Recibo, Aporte, Pago, Espontáneo)
    const rutasSinCambiarCuenta = (api: string, plural: string) => {
      const info = { apiName: api };
      const handler = (accion: string) => `${api}.${accion}`;
      return [
        { method: 'GET' as const, path: `/${plural}`, handler: handler('listado'), config: { policies }, info },
        { method: 'POST' as const, path: `/${plural}`, handler: handler('registrar'), config: { policies }, info },
        { method: 'PUT' as const, path: `/${plural}/:documentId`, handler: handler('update'), config: { policies }, info },
      ];
    };

    strapi.server.routes({
      type: 'admin',
      prefix: '/ong',
      routes: [
        ...rutasSinCambiarCuenta('pago', 'pagos'),
        ...rutasConCambiarCuenta('correccion', 'correcciones'),
        {
          method: 'GET' as const,
          path: '/movimientos/reporte',
          handler: 'movimiento.reporte',
          config: { policies },
          info: { apiName: 'movimiento' },
        },
        {
          method: 'GET' as const,
          path: '/movimientos/exportar',
          handler: 'movimiento.exportar',
          config: { policies },
          info: { apiName: 'movimiento' },
        },
        {
          method: 'GET' as const,
          path: '/correcciones/movimientos',
          handler: 'correccion.movimientos',
          config: { policies },
          info: { apiName: 'correccion' },
        },
        ...rutasSinCambiarCuenta('aporte', 'aportes'),
        ...rutasSinCambiarCuenta('espontaneo', 'espontaneos'),
        ...rutasSinCambiarCuenta('recibo', 'recibos'),
      ],
    });

    strapi.documents.use(async (context, next) => {
      const { uid, action, params } = context as any;
      if (uid === MOVIMIENTO && action === 'delete' && !bajaInternaActiva()) {
        throw new ValidationError('Los movimientos no pueden eliminarse');
      }
      if (uid !== PROVEEDOR && !CON_MOVIMIENTO.includes(uid)) return next();
      if (action !== 'update' && action !== 'delete') return next();

      const existente = await strapi.db.query(uid).findOne({
        where: { documentId: params.documentId },
        populate: uid !== PROVEEDOR ? { movimiento: { populate: { cuenta: true } } } : undefined,
      });
      if (!existente) return next();

      if (action === 'update') {
        // Ahora los detalles de movimiento pueden cambiar bloqueado y otros campos como cuenta
        // La cuenta se cambia a través del endpoint estándar de update() que captura audit logs
        // Allow editing of editable fields: bloqueado, description, nro_comprobante, aportante, etc.
        const editableFields = uid !== PROVEEDOR ? ['bloqueado', 'description', 'nro_comprobante', 'aportante', 'monto'] : null;
        assertEditable(existente, params.data, editableFields);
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
        if (mov) await eliminarMovimiento(mov.documentId);
        return resultado;
      });
    });
  },

  bootstrap() {},
};
