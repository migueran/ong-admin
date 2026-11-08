import { AsyncLocalStorage } from 'node:async_hooks';
import { errors } from '@strapi/utils';
import type { FiltrosListado } from './filtros-listado';

const { ValidationError } = errors;

const MOVIMIENTO_UID = 'api::movimiento.movimiento';
const DETALLES = [
  'api::aporte.aporte',
  'api::espontaneo.espontaneo',
  'api::recibo.recibo',
  'api::pago.pago',
  'api::correccion.correccion',
] as const;

export type TipoMovimiento = 'DEBE' | 'HABER';

// Las relaciones llegan por la API REST como documentId (string) o id (number).
export const refWhere = (value: unknown) => {
  if (typeof value === 'number') return { id: value };
  if (typeof value === 'string' && value) return { documentId: value };
  return null;
};

export async function getMovimiento(value: unknown, campo = 'movimiento') {
  const where = refWhere(value);
  if (!where) throw new ValidationError(`${campo} es obligatorio`);
  const movimiento = await strapi.db.query(MOVIMIENTO_UID).findOne({ where });
  if (!movimiento) throw new ValidationError(`${campo} no existe`);
  return movimiento;
}

export function assertTipo(movimiento: { type: string }, tipo: TipoMovimiento) {
  if (movimiento.type !== tipo) {
    throw new ValidationError(`El movimiento debe ser de tipo ${tipo}`);
  }
}

export async function assertSinDetalle(movimiento: { id: number }) {
  for (const uid of DETALLES) {
    const existente = await strapi.db.query(uid).findOne({
      where: { movimiento: { id: movimiento.id } },
    });
    if (existente) {
      throw new ValidationError('El movimiento ya está asociado a otro detalle');
    }
  }
}

export const MOVIMIENTO = MOVIMIENTO_UID;

// Los movimientos no pueden borrarse salvo desde flujos internos (baja de pago/corrección, cambio de cuenta).
const bajaInterna = new AsyncLocalStorage<boolean>();
export const bajaInternaActiva = () => bajaInterna.getStore() === true;
export const eliminarMovimiento = (documentId: string) =>
  bajaInterna.run(true, () => strapi.documents(MOVIMIENTO_UID).delete({ documentId }));

export async function ultimoMovimiento(cuentaId: number) {
  return strapi.db
    .query(MOVIMIENTO_UID)
    .findOne({ where: { cuenta: { id: cuentaId } }, orderBy: { id: 'desc' } });
}

export async function assertEsUltimo(movimiento: { id: number }, cuentaId: number) {
  const ultimo = await ultimoMovimiento(cuentaId);
  if (ultimo?.id !== movimiento.id) {
    throw new ValidationError('Solo se puede operar sobre el último movimiento de la cuenta');
  }
}

export async function calcularSaldo(cuentaId: number, type: TipoMovimiento, amount: number) {
  const previo = Number((await ultimoMovimiento(cuentaId))?.saldo ?? 0);
  const signo = type === 'HABER' ? 1 : -1;
  return Math.round((previo + signo * amount) * 100) / 100;
}

// Campos que Strapi agrega por su cuenta en las actualizaciones.
const CAMPOS_SISTEMA = ['id', 'documentId', 'createdBy', 'updatedBy', 'createdAt', 'updatedAt', 'publishedAt', 'locale'];

// Un registro bloqueado solo admite ser desbloqueado; `permitidos` limita los campos editables.
export function assertEditable(
  existente: { bloqueado?: boolean },
  data: Record<string, unknown> = {},
  permitidos: string[] | null
) {
  const campos = Object.keys(data).filter((k) => !CAMPOS_SISTEMA.includes(k));
  if (existente.bloqueado) {
    if (campos.length !== 1 || campos[0] !== 'bloqueado' || data.bloqueado !== false) {
      throw new ValidationError('El registro está bloqueado y no puede modificarse');
    }
    return;
  }
  if (permitidos && campos.some((k) => !permitidos.includes(k))) {
    throw new ValidationError(`Solo se puede modificar: ${permitidos.join(', ')}`);
  }
}

// Serializa el cálculo de saldo dentro del proceso.
let cola: Promise<unknown> = Promise.resolve();
export function enCola<T>(fn: () => Promise<T>): Promise<T> {
  const resultado = cola.then(fn, fn);
  cola = resultado.catch(() => undefined);
  return resultado;
}

export const texto = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

export async function getCuenta(value: unknown) {
  const where = refWhere(value);
  if (!where) throw new ValidationError('cuenta es obligatoria');
  const cuenta = await strapi.db.query('api::cuenta.cuenta').findOne({ where });
  if (!cuenta) throw new ValidationError('cuenta no existe');
  return cuenta;
}

type DatosMovimiento = { cuenta: unknown; amount: unknown; date: unknown; type: TipoMovimiento };

export function validarMovimiento(m: { amount: unknown; date: unknown }) {
  const amount = Number(m.amount);
  if (!(amount > 0)) throw new ValidationError('amount debe ser mayor a cero');
  if (typeof m.date !== 'string' || Number.isNaN(Date.parse(m.date))) {
    throw new ValidationError('date es obligatoria');
  }
  return { amount, date: m.date };
}

// Crea el movimiento y su detalle en una transacción. currency y user los fija el servidor.
// `crearDetalle` recibe el movimiento creado y debe devolver el detalle; el llamador
// puede hacer otras altas (p. ej. un proveedor) dentro de la misma transacción.
export function registrarDetalle<T>(
  user: { id: number } | undefined,
  datos: DatosMovimiento,
  crearDetalle: (movimiento: { documentId: string }) => Promise<T>
) {
  if (!user?.id) throw new ValidationError('Usuario no autenticado');
  const { amount, date } = validarMovimiento(datos);
  return strapi.db.transaction(async () => {
    const cuenta = await getCuenta(datos.cuenta);
    const movimiento = await strapi.service(MOVIMIENTO_UID).create({
      data: { date, type: datos.type, amount, currency: 'ARS', cuenta: cuenta.id, user: user.id },
    });
    return crearDetalle(movimiento);
  });
}

// Solo cambia la cuenta: se recrea el movimiento para que sea el último de la cuenta destino.
export function cambiarCuentaDetalle(uid: string, documentId: string, cuentaRef: unknown, populate: object) {
  return enCola(() =>
    strapi.db.transaction(async () => {
      const detalle = await strapi.db.query(uid).findOne({
        where: { documentId },
        populate: { movimiento: { populate: { cuenta: true, user: true } } },
      });
      if (!detalle) throw new ValidationError('registro no existe');
      if (detalle.bloqueado) throw new ValidationError('El registro está bloqueado y no puede modificarse');

      const actual = detalle.movimiento;
      const destino = await getCuenta(cuentaRef);
      if (destino.id !== actual.cuenta.id) {
        await assertEsUltimo(actual, actual.cuenta.id);
        const saldo = await calcularSaldo(destino.id, actual.type, Number(actual.amount));
        const nuevo = await strapi.documents(MOVIMIENTO_UID).create({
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
        await strapi.db.query(uid).update({ where: { id: detalle.id }, data: { movimiento: nuevo.id } });
        await eliminarMovimiento(actual.documentId);
      }
      return strapi.documents(uid as any).findOne({ documentId, populate: populate as any });
    })
  );
}

export function listadoDetalle(uid: string, page: number, populate: object, filtros: FiltrosListado = {}, pageSize = 10) {
  return strapi.db.query(uid).findPage({
    page,
    pageSize,
    where: {
      ...(filtros.cuenta ? { movimiento: { cuenta: { documentId: filtros.cuenta } } } : {}),
      ...(filtros.desde || filtros.hasta
        ? { date: { ...(filtros.desde ? { $gte: filtros.desde } : {}), ...(filtros.hasta ? { $lt: filtros.hasta } : {}) } }
        : {}),
    },
    orderBy: { date: 'desc' },
    populate: {
      ...populate,
      movimiento: {
        populate: { cuenta: true, user: { select: ['id', 'firstname', 'lastname', 'email'] } },
      },
    },
  });
}
