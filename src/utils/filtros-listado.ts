import { errors } from '@strapi/utils';

const { ValidationError } = errors;

export type OrdenListado = 'asc' | 'desc';

export type FiltrosListado = {
  cuenta?: string;
  desde?: Date;
  hasta?: Date;
  orden?: OrdenListado;
};

export function validarOrden(value: unknown): OrdenListado {
  if (value === undefined || value === '') return 'desc';
  if (value === 'asc' || value === 'desc') return value;
  throw new ValidationError('orden debe ser asc o desc');
}

function valorOpcional(value: unknown, campo: string): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(`${campo} debe ser un texto válido`);
  }
  return value;
}

function fechaLocal(value: string | undefined, campo: string): Date | undefined {
  if (!value) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ValidationError(`${campo} debe tener formato YYYY-MM-DD`);
  }
  const [year, month, day] = value.split('-').map(Number);
  const fecha = new Date(`${value}T00:00:00`);
  if (
    Number.isNaN(fecha.getTime()) ||
    fecha.getFullYear() !== year ||
    fecha.getMonth() + 1 !== month ||
    fecha.getDate() !== day
  ) {
    throw new ValidationError(`${campo} debe ser una fecha válida`);
  }
  return fecha;
}

export function validarFiltrosListado(query: Record<string, unknown>): FiltrosListado {
  const cuenta = valorOpcional(query.cuenta, 'cuenta');
  const desde = fechaLocal(valorOpcional(query.desde, 'desde'), 'desde');
  const hasta = fechaLocal(valorOpcional(query.hasta, 'hasta'), 'hasta');
  if (desde && hasta && desde > hasta) {
    throw new ValidationError('desde no puede ser posterior a hasta');
  }
  if (hasta) hasta.setDate(hasta.getDate() + 1);
  return { cuenta, desde, hasta, orden: validarOrden(query.orden) };
}
