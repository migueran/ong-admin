import { factories } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import {
  MOVIMIENTO,
  assertEsUltimo,
  assertSinDetalle,
  assertTipo,
  calcularSaldo,
  enCola,
  getMovimiento,
  refWhere,
} from '../../../utils/movimientos';

const { ValidationError } = errors;
const PAGO = 'api::pago.pago';
const PROVEEDOR = 'api::proveedor.proveedor';
const CUENTA = 'api::cuenta.cuenta';

const texto = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

async function getCuenta(value: unknown) {
  const where = refWhere(value);
  if (!where) throw new ValidationError('cuenta es obligatoria');
  const cuenta = await strapi.db.query(CUENTA).findOne({ where });
  if (!cuenta) throw new ValidationError('cuenta no existe');
  return cuenta;
}

export default factories.createCoreService(PAGO, () => ({
  async create(params: any) {
    const movimiento = await getMovimiento(params?.data?.movimiento);
    assertTipo(movimiento, 'DEBE');
    await assertSinDetalle(movimiento);
    return super.create(params);
  },

  async listado(page: number, pageSize = 10) {
    return strapi.db.query(PAGO).findPage({
      page,
      pageSize,
      orderBy: { date: 'desc' },
      populate: {
        proveedor: true,
        movimiento: {
          populate: {
            cuenta: true,
            user: { select: ['id', 'firstname', 'lastname', 'email'] },
          },
        },
      },
    });
  },

  // Crea (opcionalmente) el proveedor, el movimiento y el pago en una sola transacción.
  // type, currency y user los fija el servidor; se ignora lo que envíe el cliente.
  async registrar(body: any, user: { id: number }) {
    if (!user?.id) throw new ValidationError('Usuario no autenticado');
    const amount = Number(body.amount);
    if (!(amount > 0)) throw new ValidationError('amount debe ser mayor a cero');
    const nroComprobante = texto(body.nroComprobante);
    if (!nroComprobante) throw new ValidationError('nroComprobante es obligatorio');
    if (!body.date || Number.isNaN(Date.parse(body.date))) throw new ValidationError('date es obligatoria');

    return strapi.db.transaction(async () => {
      const cuenta = await getCuenta(body.cuenta);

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
        const existente = await strapi.db.query(PROVEEDOR).findOne({ where });
        if (!existente) throw new ValidationError('proveedor no existe');
        proveedor = existente;
      }

      const movimiento = await strapi.service(MOVIMIENTO).create({
        data: { date: body.date, type: 'DEBE', amount, currency: 'ARS', cuenta: cuenta.id, user: user.id },
      });

      return strapi.documents(PAGO).create({
        data: {
          nroComprobante,
          date: body.date,
          description: texto(body.description),
          proveedor: proveedor.documentId,
          movimiento: movimiento.documentId,
        },
        populate: ['proveedor', 'movimiento'],
      });
    });
  },

  // Solo cambia la cuenta. Se recrea el movimiento para que sea el último de la cuenta destino.
  async cambiarCuenta(documentId: string, cuentaRef: unknown) {
    return enCola(() =>
      strapi.db.transaction(async () => {
        const pago = await strapi.db
          .query(PAGO)
          .findOne({ where: { documentId }, populate: { movimiento: { populate: { cuenta: true, user: true } } } });
        if (!pago) throw new ValidationError('pago no existe');
        if (pago.bloqueado) throw new ValidationError('El registro está bloqueado y no puede modificarse');

        const actual = pago.movimiento;
        const destino = await getCuenta(cuentaRef);
        if (destino.id === actual.cuenta.id) return pago;
        await assertEsUltimo(actual, actual.cuenta.id);

        const saldo = await calcularSaldo(destino.id, actual.type, Number(actual.amount));
        const nuevo = await strapi.documents(MOVIMIENTO).create({
          data: {
            date: actual.date,
            type: actual.type,
            amount: actual.amount,
            currency: actual.currency,
            cuenta: destino.id,
            user: actual.user.id,
            saldo,
          },
        });
        await strapi.db.query(PAGO).update({ where: { id: pago.id }, data: { movimiento: nuevo.id } });
        await strapi.documents(MOVIMIENTO).delete({ documentId: actual.documentId });
        return strapi.documents(PAGO).findOne({ documentId, populate: ['proveedor', 'movimiento'] });
      })
    );
  },
}));
