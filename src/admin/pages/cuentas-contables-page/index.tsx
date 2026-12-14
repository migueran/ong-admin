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
import { ordenarCuentas, parentDocumentId, idsDeDescendientes, type CuentaContable } from './utils';
import { ConfirmDelete, DataTable, FormModal, Select, Text } from '../../components';

const SIN_PADRE = '__sin_padre__';
const NATURALEZAS = ['DEUDORA', 'ACREEDORA'];
const TIPOS_CUENTA = ['ACTIVO', 'PASIVO', 'PATRIMONIO', 'INGRESO', 'EGRESO'];
const MONEDAS = ['ARS', 'USD'];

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
            onDelete={(doc: Doc) => setToDelete(doc as CuentaContable)}
            canEdit={(doc: Doc) => !doc.bloqueado}
            canDelete={(doc: Doc) => !doc.bloqueado}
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
