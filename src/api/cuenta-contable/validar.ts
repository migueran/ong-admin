import { AsyncLocalStorage } from 'node:async_hooks';
import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';

const { ValidationError } = errors;

export const CUENTA_CONTABLE = 'api::cuenta-contable.cuenta-contable';

type CuentaContable = {
  id?: number;
  documentId: string;
  codigo?: unknown;
  nombre?: unknown;
  parent?: unknown;
  level?: unknown;
  naturaleza?: unknown;
  typeCuenta?: unknown;
  isAttributable?: unknown;
  bloqueado?: unknown;
  currency?: unknown;
};

type Registro = Record<string, unknown>;
type MiddlewareDocumentos = Parameters<Core.Strapi['documents']['use']>[0];
type NextDocumentos = Parameters<MiddlewareDocumentos>[1];
type ResultadoDocumentos = ReturnType<MiddlewareDocumentos>;

const actualizacionInterna = new AsyncLocalStorage<boolean>();

function esRegistro(value: unknown): value is Registro {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function tiene(value: Registro, key: string) {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function cuentasDesde(value: unknown): CuentaContable[] {
  if (!Array.isArray(value)) throw new ValidationError('No se pudieron cargar las cuentas contables');
  return value.map((cuenta) => {
    if (!esRegistro(cuenta) || typeof cuenta.documentId !== 'string') {
      throw new ValidationError('Hay una cuenta contable con documentId inválido');
    }
    return cuenta as CuentaContable;
  });
}

function parentEnPayload(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value === 'string' && value) return value;
  if (!esRegistro(value)) throw new ValidationError('El padre debe identificarse por documentId');

  if (typeof value.documentId === 'string' && value.documentId) return value.documentId;
  if (tiene(value, 'set')) {
    const set = value.set;
    if (Array.isArray(set)) return set.length ? parentEnPayload(set[0]) : null;
    return parentEnPayload(set);
  }
  if (tiene(value, 'connect')) {
    const connect = value.connect;
    if (Array.isArray(connect)) return connect.length ? parentEnPayload(connect[0]) : null;
    return parentEnPayload(connect);
  }
  if (tiene(value, 'disconnect')) {
    const disconnect = value.disconnect;
    if (disconnect === true || (Array.isArray(disconnect) && disconnect.length > 0)) return null;
  }
  throw new ValidationError('El padre debe identificarse por documentId');
}

function textoRequerido(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(`${field} es obligatorio`);
  }
  return value;
}

function enumRequerido(value: unknown, field: string, values: readonly string[]): string {
  if (typeof value !== 'string' || !values.includes(value)) {
    throw new ValidationError(`${field} tiene un valor inválido`);
  }
  return value;
}

function booleano(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') throw new ValidationError(`${field} debe ser booleano`);
  return value;
}

function continuation(parentCode: string, childCode: string) {
  const prefix = `${parentCode}.`;
  const segment = childCode.startsWith(prefix) ? childCode.slice(prefix.length) : '';
  return segment.length > 0 && !segment.includes('.');
}

function nivelesDescendientes(
  cuenta: CuentaContable,
  level: number,
  cuentas: CuentaContable[],
  padreDocumentId: (item: CuentaContable) => string | null
) {
  const levels: Array<{ documentId: string; level: number }> = [];
  const visited = new Set<string>();

  const visitar = (padre: CuentaContable, nivelPadre: number) => {
    const codigoPadre = textoRequerido(padre.codigo, 'codigo');
    for (const hija of cuentas) {
      if (hija.documentId === cuenta.documentId || padreDocumentId(hija) !== padre.documentId) continue;
      if (visited.has(hija.documentId)) throw new ValidationError('La jerarquía de cuentas contiene un ciclo');
      visited.add(hija.documentId);

      const codigoHija = textoRequerido(hija.codigo, 'codigo');
      if (!continuation(codigoPadre, codigoHija)) {
        throw new ValidationError('El código de una cuenta descendiente no continúa el de su padre');
      }
      if (hija.typeCuenta !== padre.typeCuenta || hija.currency !== padre.currency) {
        throw new ValidationError('Las cuentas descendientes deben conservar tipo y moneda');
      }

      const nivelHija = nivelPadre + 1;
      if (hija.bloqueado === true && hija.level !== nivelHija) {
        throw new ValidationError('No se puede cambiar el nivel de una cuenta bloqueada');
      }
      if (hija.level !== nivelHija) levels.push({ documentId: hija.documentId, level: nivelHija });
      visitar(hija, nivelHija);
    }
  };

  visitar(cuenta, level);
  return levels;
}

export async function validarCuentaContable(
  strapi: Core.Strapi,
  contexto: unknown,
  next: NextDocumentos
): ResultadoDocumentos {
  if (actualizacionInterna.getStore()) return Promise.resolve(next());
  if (!esRegistro(contexto) || contexto.uid !== CUENTA_CONTABLE) return Promise.resolve(next());
  if (contexto.action !== 'create' && contexto.action !== 'update' && contexto.action !== 'delete') {
    return Promise.resolve(next());
  }

  const params = esRegistro(contexto.params) ? contexto.params : null;
  if (!params) throw new ValidationError('Los parámetros de la cuenta contable son inválidos');

  const cuentas = cuentasDesde(await strapi.db.query(CUENTA_CONTABLE).findMany({ populate: { parent: true } }));
  const idPorId = new Map<number, string>();
  for (const cuenta of cuentas) {
    if (typeof cuenta.id === 'number') idPorId.set(cuenta.id, cuenta.documentId);
  }
  const idPadre = (cuenta: CuentaContable) => {
    const relation = cuenta.parent;
    if (relation === null || relation === undefined) return null;
    if (typeof relation === 'string' && relation) return relation;
    if (esRegistro(relation)) {
      if (typeof relation.documentId === 'string' && relation.documentId) return relation.documentId;
      if (typeof relation.id === 'number') return idPorId.get(relation.id) ?? null;
    }
    throw new ValidationError('No se pudo resolver el documentId del padre');
  };

  const action = contexto.action;
  const documentId = params.documentId;
  const existente = action === 'create'
    ? undefined
    : typeof documentId === 'string'
      ? cuentas.find((cuenta) => cuenta.documentId === documentId)
      : undefined;

  if (action !== 'create' && !existente) throw new ValidationError('La cuenta contable no existe');
  if (action === 'delete') {
    if (existente?.bloqueado === true) throw new ValidationError('La cuenta está bloqueada y no puede eliminarse');
    if (cuentas.some((cuenta) => idPadre(cuenta) === existente?.documentId)) {
      throw new ValidationError('No se puede eliminar una cuenta con hijos');
    }
    return Promise.resolve(next());
  }

  if (action === 'update' && existente?.bloqueado === true) {
    throw new ValidationError('La cuenta está bloqueada y no puede modificarse');
  }

  const data = esRegistro(params.data) ? params.data : {};
  const campo = (name: string) => tiene(data, name) ? data[name] : existente?.[name as keyof CuentaContable];
  const codigo = textoRequerido(campo('codigo'), 'codigo');
  const nombre = textoRequerido(campo('nombre'), 'nombre');
  const naturaleza = enumRequerido(campo('naturaleza'), 'naturaleza', ['DEUDORA', 'ACREEDORA']);
  const typeCuenta = enumRequerido(campo('typeCuenta'), 'typeCuenta', ['ACTIVO', 'PASIVO', 'PATRIMONIO', 'INGRESO', 'EGRESO']);
  const currency = enumRequerido(campo('currency'), 'currency', ['ARS', 'USD']);
  const isAttributableValue = campo('isAttributable');
  const bloqueadoValue = campo('bloqueado');
  const isAttributable = isAttributableValue === undefined ? false : booleano(isAttributableValue, 'isAttributable');
  const bloqueado = bloqueadoValue === undefined ? false : booleano(bloqueadoValue, 'bloqueado');

  const parentDocumentId = tiene(data, 'parent')
    ? parentEnPayload(data.parent)
    : existente
      ? idPadre(existente)
      : null;
  const parent = parentDocumentId === null
    ? undefined
    : cuentas.find((cuenta) => cuenta.documentId === parentDocumentId);
  if (parentDocumentId !== null && !parent) throw new ValidationError('El padre no existe');
  if (parent?.bloqueado === true) throw new ValidationError('No se puede elegir una cuenta bloqueada como padre');

  const documentIdCuenta = existente?.documentId ?? '';
  const candidato: CuentaContable = {
    ...(existente ?? {}),
    documentId: documentIdCuenta,
    codigo,
    nombre,
    parent: parentDocumentId === null ? null : { documentId: parentDocumentId },
    naturaleza,
    typeCuenta,
    currency,
    isAttributable,
    bloqueado,
    level: parent ? parent.level : 1,
  };

  const cuentasPorDocumentId = new Map(cuentas.map((cuenta) => [cuenta.documentId, cuenta]));
  if (documentIdCuenta) cuentasPorDocumentId.set(documentIdCuenta, candidato);

  if (parent) {
    if (parent.documentId === documentIdCuenta) throw new ValidationError('Una cuenta no puede ser su propio padre');
    let ancestor: CuentaContable | undefined = parent;
    const visited = new Set<string>();
    while (ancestor) {
      if (ancestor.documentId === documentIdCuenta) throw new ValidationError('No se puede crear un ciclo en la jerarquía');
      if (visited.has(ancestor.documentId)) throw new ValidationError('La jerarquía de cuentas contiene un ciclo');
      visited.add(ancestor.documentId);
      ancestor = ancestor.documentId === documentIdCuenta ? undefined : cuentasPorDocumentId.get(idPadre(ancestor) ?? '');
    }
    if (parent.typeCuenta !== typeCuenta || parent.currency !== currency) {
      throw new ValidationError('La cuenta hija debe conservar el tipo y la moneda de su padre');
    }
    if (!continuation(textoRequerido(parent.codigo, 'codigo del padre'), codigo)) {
      throw new ValidationError('El código de la cuenta debe continuar el de su padre con un segmento');
    }
  } else if (codigo.includes('.')) {
    throw new ValidationError('El código de una cuenta raíz no puede contener puntos');
  }

  if (cuentas.some((cuenta) => cuenta.documentId !== documentIdCuenta && cuenta.codigo === codigo)) {
    throw new ValidationError('El código de la cuenta ya existe');
  }

  const hijos = cuentas.filter((cuenta) => cuenta.documentId !== documentIdCuenta && idPadre(cuenta) === documentIdCuenta);
  if (existente && hijos.length > 0) {
    if (codigo !== existente.codigo) throw new ValidationError('No se puede cambiar el código de una cuenta con hijos');
    if (typeCuenta !== existente.typeCuenta) throw new ValidationError('No se puede cambiar el tipo de una cuenta con hijos');
    if (currency !== existente.currency) throw new ValidationError('No se puede cambiar la moneda de una cuenta con hijos');
  }
  if (isAttributable && hijos.length > 0) throw new ValidationError('Una cuenta con hijos no puede ser imputable');
  if (bloqueado && hijos.length > 0) throw new ValidationError('No se puede bloquear una cuenta con hijos');
  if (parent?.isAttributable === true) throw new ValidationError('No se puede elegir una cuenta imputable como padre');

  const nivel = parent
    ? typeof parent.level === 'number' ? parent.level + 1 : NaN
    : 1;
  if (!Number.isInteger(nivel)) throw new ValidationError('El nivel del padre es inválido');
  candidato.level = nivel;

  const padreAnterior = existente ? idPadre(existente) : null;
  const parentChanged = existente !== undefined && padreAnterior !== parentDocumentId;
  const niveles = parentChanged
    ? nivelesDescendientes(candidato, nivel, cuentas, idPadre)
    : [];

  Object.assign(data, { level: nivel });
  params.data = data;

  const aplicar = async () => {
    const resultado = Promise.resolve(next());
    await resultado;
    if (niveles.length > 0) {
      await actualizacionInterna.run(true, async () => {
        for (const item of niveles) {
          await strapi.documents(CUENTA_CONTABLE).update({
            documentId: item.documentId,
            data: { level: item.level },
          });
        }
      });
    }
    return resultado;
  };

  return niveles.length > 0 ? strapi.db.transaction(aplicar) : aplicar();
}
