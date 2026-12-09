import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import { CUENTA_CONTABLE, validarCuentaContable } from './api/cuenta-contable/validar';
import { assertEditable, assertEsUltimo, bajaInternaActiva, eliminarMovimiento, MOVIMIENTO } from './utils/movimientos';

const { ValidationError } = errors;
const APORTE = 'api::aporte.aporte';
const PAGO = 'api::pago.pago';
const RECIBO = 'api::recibo.recibo';
const INGRESOS = ['api::aporte.aporte', 'api::espontaneo.espontaneo', 'api::recibo.recibo'];
const CORRECCION = 'api::correccion.correccion';
const CON_MOVIMIENTO = [PAGO, CORRECCION, ...INGRESOS];
const PROVEEDOR = 'api::proveedor.proveedor';

export default {
  register({ strapi }: { strapi: Core.Strapi }) {
    // Las rutas de api::* siempre son content-api; estas se montan como rutas de admin
    // para autenticarse con la sesión del panel (ctx.state.user = admin logueado).
    const policies = ['admin::isAuthenticatedAdmin'];
    
    const rutasAlta = (api: string, plural: string) => {
      const info = { apiName: api };
      const handler = (accion: string) => `${api}.${accion}`;
      return [
        { method: 'GET' as const, path: `/${plural}`, handler: handler('listado'), config: { policies }, info },
        { method: 'POST' as const, path: `/${plural}`, handler: handler('registrar'), config: { policies }, info },
      ];
    };

    // Recibo, Aporte, Pago y Espontáneo también admiten edición.
    const rutasConUpdate = (api: string, plural: string) => {
      const info = { apiName: api };
      const handler = (accion: string) => `${api}.${accion}`;
      return [
        ...rutasAlta(api, plural),
        { method: 'PUT' as const, path: `/${plural}/:documentId`, handler: handler('update'), config: { policies }, info },
      ];
    };

    strapi.server.routes({
      type: 'admin',
      routes: [
        ...rutasConUpdate('pago', 'pagos'),
        ...rutasAlta('correccion', 'correcciones'),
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
        ...rutasConUpdate('aporte', 'aportes'),
        ...rutasConUpdate('espontaneo', 'espontaneos'),
        ...rutasConUpdate('recibo', 'recibos'),
      ],
    });

    strapi.documents.use(async (context, next) => {
      const { uid, action, params } = context as any;
      if (uid === CUENTA_CONTABLE && ['create', 'update', 'delete'].includes(action)) {
        return validarCuentaContable(strapi, context, next);
      }
      if (uid === MOVIMIENTO && action === 'delete' && !bajaInternaActiva()) {
        throw new ValidationError('Los movimientos no pueden eliminarse');
      }
      if (uid === MOVIMIENTO && action === 'create' &&
          Object.prototype.hasOwnProperty.call(params.data ?? {}, 'bloqueado') && params.data.bloqueado !== false) {
        throw new ValidationError('El bloqueo de movimientos se realiza mediante balances');
      }
      if (uid === MOVIMIENTO && action === 'update') {
        const existente = await strapi.db.query(MOVIMIENTO).findOne({ where: { documentId: params.documentId } });
        if (existente?.bloqueado) throw new ValidationError('El movimiento está bloqueado y no puede modificarse');
        if (Object.prototype.hasOwnProperty.call(params.data ?? {}, 'bloqueado') && params.data.bloqueado !== false) {
          throw new ValidationError('El bloqueo de movimientos se realiza mediante balances');
        }
        return next();
      }
      if (uid !== PROVEEDOR && !CON_MOVIMIENTO.includes(uid)) return next();
      if (action !== 'update' && action !== 'delete') return next();

      const existente = await strapi.db.query(uid).findOne({
        where: { documentId: params.documentId },
        populate: uid !== PROVEEDOR ? { movimiento: { populate: { cuenta: true } } } : undefined,
      });
      if (!existente) return next();

      if (action === 'update') {
        if (Object.prototype.hasOwnProperty.call(params.data ?? {}, 'bloqueado')) {
          throw new ValidationError('El bloqueo de movimientos se realiza mediante balances');
        }
        if (uid !== PROVEEDOR && existente.movimiento?.bloqueado) {
          throw new ValidationError('El registro está bloqueado y no puede modificarse');
        }
        const editableFields =
          uid === APORTE
            ? ['description', 'grupo']
            : uid === PAGO
              ? ['description', 'proveedor', 'nroComprobante']
              : uid === RECIBO
                ? ['description', 'nroComprobante']
                : uid !== PROVEEDOR
                  ? ['description', 'nro_comprobante', 'aportante', 'monto']
                  : null;
        assertEditable(params.data, editableFields);
        return next();
      }

      if (uid !== PROVEEDOR && existente.movimiento?.bloqueado) {
        throw new ValidationError('El registro está bloqueado y no puede eliminarse');
      }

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
