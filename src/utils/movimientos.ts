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

export const MOVIMIENTO = MOVIMIENTO_UID;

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
