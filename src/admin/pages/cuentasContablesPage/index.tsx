import * as React from 'react';
import { Button, Checkbox } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import {
  UIDS,
  buildCuentaContablePayload,
  cuentaContableListParams,
  errMsg,
  useApi,
} from '../../api';
import type { Doc } from '../../api';
import { ConfirmDelete, FormModal, Select, Text } from '../../components';
import { DataTable } from './DataTable';


const SIN_PADRE = '__sin_padre__';
const NATURALEZAS = ['DEUDORA', 'ACREEDORA'];
const TIPOS_CUENTA = ['ACTIVO', 'PASIVO', 'PATRIMONIO', 'INGRESO', 'EGRESO'];
const MONEDAS = ['ARS', 'USD'];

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

const CuentasContablesPage = () => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [cuentas, setCuentas] = React.useState<CuentaContable[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [editing, setEditing] = React.useState<CuentaContable | 'nueva' | null>(null);
  const [codigo, setCodigo] = React.useState('');
  const [nombre, setNombre] = React.useState('');
  const [parentId, setParentId] = React.useState(SIN_PADRE);
  const [naturaleza, setNaturaleza] = React.useState('DEUDORA');
  const [typeCuenta, setTypeCuenta] = React.useState('ACTIVO');
  const [currency, setCurrency] = React.useState('ARS');
  const [isAttributable, setIsAttributable] = React.useState(false);
  const [bloqueado, setBloqueado] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [toDelete, setToDelete] = React.useState<CuentaContable | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const all: CuentaContable[] = [];
      let page = 1;
      let pageCount = 1;
      do {
        const result = await api.list(UIDS.cuentaContable, cuentaContableListParams(page));
        all.push(...result.results as CuentaContable[]);
        pageCount = result.pagination.pageCount;
        page += 1;
      } while (page <= pageCount);
      setCuentas(ordenarCuentas(all));
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const openForm = (doc: Doc | 'nueva') => {
    const cuenta = doc === 'nueva' ? null : doc as CuentaContable;
    setEditing(cuenta ?? 'nueva');
    setCodigo(cuenta?.codigo ?? '');
    setNombre(cuenta?.nombre ?? '');
    setParentId(cuenta ? parentDocumentId(cuenta) ?? SIN_PADRE : SIN_PADRE);
    setNaturaleza(cuenta?.naturaleza ?? 'DEUDORA');
    setTypeCuenta(cuenta?.typeCuenta ?? 'ACTIVO');
    setCurrency(cuenta?.currency ?? 'ARS');
    setIsAttributable(cuenta?.isAttributable === true);
    setBloqueado(cuenta?.bloqueado === true);
    setError(null);
  };

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const body = buildCuentaContablePayload({
        codigo,
        nombre,
        parentDocumentId: parentId === SIN_PADRE ? '' : parentId,
        naturaleza,
        typeCuenta,
        currency,
        isAttributable,
        bloqueado,
      });
      if (editing === 'nueva') await api.create(UIDS.cuentaContable, body);
      else await api.update(UIDS.cuentaContable, editing.documentId, body);
      toggleNotification({ type: 'success', message: 'Cuenta contable guardada' });
      setEditing(null);
      await load();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await api.remove(UIDS.cuentaContable, toDelete.documentId);
      toggleNotification({ type: 'success', message: 'Cuenta contable eliminada' });
      setToDelete(null);
      await load();
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    }
  };

  const excludedParents = editing && editing !== 'nueva'
    ? idsDeDescendientes(editing, cuentas)
    : new Set<string>();
  const parentOptions = [
    { value: SIN_PADRE, label: '— Sin padre —' },
    ...cuentas
      .filter((cuenta) =>
        !cuenta.bloqueado &&
        !cuenta.isAttributable &&
        !excludedParents.has(cuenta.documentId)
      )
      .map((cuenta) => ({
        value: cuenta.documentId,
        label: `${cuenta.codigo} — ${cuenta.nombre}`,
      })),
  ];

  return (
    <Page.Main>
      <Layouts.Header
        title="Plan de cuentas"
        subtitle="Alta, baja y modificación de cuentas contables"
        primaryAction={
          <Button startIcon={<Plus />} onClick={() => openForm('nueva')}>
            Nueva cuenta
          </Button>
        }
      />
      <Layouts.Content>
        {loading ? (
          <Page.Loading />
        ) : (
          <DataTable
            headers={['Código', 'Nombre', 'Padre', 'Nivel', 'Tipo', 'Moneda', 'Imputable', 'Bloqueada']}
            rows={cuentas.map((cuenta) => ({
              doc: cuenta,
              cells: [
                cuenta.codigo,
                cuenta.nombre,
                (typeof cuenta.parent === 'string'
                  ? cuentas.find((item) => item.documentId === cuenta.parent)?.codigo
                  : cuenta.parent?.codigo) ?? '-',
                cuenta.level,
                cuenta.typeCuenta,
                cuenta.currency,
                cuenta.isAttributable ? 'Sí' : 'No',
                cuenta.bloqueado ? 'Sí' : 'No',
              ],
            }))}
            onEdit={openForm}
            onDelete={(doc) => setToDelete(doc as CuentaContable)}
            canEdit={(doc) => !doc.bloqueado}
            canDelete={(doc) => !doc.bloqueado}
          />
        )}
      </Layouts.Content>

      <FormModal
        open={editing !== null}
        title={editing === 'nueva' ? 'Nueva cuenta contable' : 'Editar cuenta contable'}
        saving={saving}
        error={error}
        onClose={() => setEditing(null)}
        onSubmit={save}
      >
        <Text label="Código" required value={codigo} onChange={setCodigo} />
        <Text label="Nombre" required value={nombre} onChange={setNombre} />
        <Select label="Padre" value={parentId} onChange={setParentId} options={parentOptions} />
        <Select
          label="Naturaleza"
          required
          value={naturaleza}
          onChange={setNaturaleza}
          options={NATURALEZAS.map((value) => ({ value, label: value }))}
        />
        <Select
          label="Tipo de cuenta"
          required
          value={typeCuenta}
          onChange={setTypeCuenta}
          options={TIPOS_CUENTA.map((value) => ({ value, label: value }))}
        />
        <Select
          label="Moneda"
          required
          value={currency}
          onChange={setCurrency}
          options={MONEDAS.map((value) => ({ value, label: value }))}
        />
        <Checkbox checked={isAttributable} onCheckedChange={(value: boolean) => setIsAttributable(value === true)}>
          Imputable
        </Checkbox>
        <Checkbox checked={bloqueado} onCheckedChange={(value: boolean) => setBloqueado(value === true)}>
          Bloqueada
        </Checkbox>
      </FormModal>

      <ConfirmDelete
        open={toDelete !== null}
        message={`¿Eliminar la cuenta "${toDelete?.codigo ?? ''} — ${toDelete?.nombre ?? ''}"?`}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </Page.Main>
  );
};

export default CuentasContablesPage;
