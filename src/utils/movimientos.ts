import { errors } from '@strapi/utils';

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

// Serializa el cálculo de saldo dentro del proceso.
let cola: Promise<unknown> = Promise.resolve();
export function enCola<T>(fn: () => Promise<T>): Promise<T> {
  const resultado = cola.then(fn, fn);
  cola = resultado.catch(() => undefined);
  return resultado;
}
