import type { Doc } from '../../../api';

type CuentaContable = Doc & {
  codigo: string;
  nombre: string;
  parent?: string | { documentId: string; codigo?: string } | null;
  level: number;
  naturaleza: string;
  typeCuenta: string;
  currency: string;
  isAttributable: boolean;
  bloqueado: boolean;
};

const compareCodigo = (left: string, right: string) => {
  const a = left.split('.');
  const b = right.split('.');
  for (let index = 0; index < Math.min(a.length, b.length); index += 1) {
    const aNumeric = /^\d+$/.test(a[index]);
    const bNumeric = /^\d+$/.test(b[index]);
    const comparison = aNumeric && bNumeric
      ? Number(a[index]) - Number(b[index]) || a[index].localeCompare(b[index])
      : a[index].localeCompare(b[index], undefined, { numeric: true, sensitivity: 'base' });
    if (comparison !== 0) return comparison;
  }
  return a.length - b.length;
};

const parentDocumentId = (cuenta: CuentaContable) =>
  typeof cuenta.parent === 'string' ? cuenta.parent : cuenta.parent?.documentId;

function ordenarCuentas(cuentas: CuentaContable[]) {
  const byId = new Map(cuentas.map((cuenta) => [cuenta.documentId, cuenta]));
  const children = new Map<string, CuentaContable[]>();
  const roots: CuentaContable[] = [];

  for (const cuenta of cuentas) {
    const parentId = parentDocumentId(cuenta);
    if (parentId && byId.has(parentId)) {
      const siblings = children.get(parentId) ?? [];
      siblings.push(cuenta);
      children.set(parentId, siblings);
    } else {
      roots.push(cuenta);
    }
  }

  const ordered: CuentaContable[] = [];
  const visited = new Set<string>();
  const visit = (cuenta: CuentaContable) => {
    if (visited.has(cuenta.documentId)) return;
    visited.add(cuenta.documentId);
    ordered.push(cuenta);
    (children.get(cuenta.documentId) ?? [])
      .sort((a, b) => compareCodigo(a.codigo, b.codigo))
      .forEach(visit);
  };

  roots.sort((a, b) => compareCodigo(a.codigo, b.codigo)).forEach(visit);
  cuentas
    .filter((cuenta) => !visited.has(cuenta.documentId))
    .sort((a, b) => compareCodigo(a.codigo, b.codigo))
    .forEach(visit);
  return ordered;
}

function idsDeDescendientes(cuenta: CuentaContable, cuentas: CuentaContable[]) {
  const ids = new Set([cuenta.documentId]);
  let added = true;
  while (added) {
    added = false;
    for (const candidata of cuentas) {
      const parentId = parentDocumentId(candidata);
      if (parentId && ids.has(parentId) && !ids.has(candidata.documentId)) {
        ids.add(candidata.documentId);
        added = true;
      }
    }
  }
  return ids;
}

export {
  CuentaContable,
  compareCodigo,
  parentDocumentId,
  ordenarCuentas,
  idsDeDescendientes,
};