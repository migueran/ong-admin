import * as React from 'react';
import { Button, Checkbox } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import {
  UIDS,
  cuentaContableListParams,
  errMsg,
  useApi,
} from '../../api';
import type { Doc } from '../../api';
import { ordenarCuentas, type CuentaContable } from './utils';
import { useCuentaContableForm } from './utils/useCuentaContableForm';
import { ConfirmDelete, DataTable, FormModal, Select, Text } from '../../components';

const NATURALEZAS = ['DEUDORA', 'ACREEDORA'];
const TIPOS_CUENTA = ['ACTIVO', 'PASIVO', 'PATRIMONIO', 'INGRESO', 'EGRESO'];
const MONEDAS = ['ARS', 'USD'];

const CuentasContablesPage = () => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [cuentas, setCuentas] = React.useState<CuentaContable[]>([]);
  const [loading, setLoading] = React.useState(true);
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

  const form = useCuentaContableForm(cuentas, load);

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

  const parentOptions = form.parentOptions;

  return (
    <Page.Main>
      <Layouts.Header
        title="Plan de cuentas"
        subtitle="Alta, baja y modificación de cuentas contables"
        primaryAction={
          <Button startIcon={<Plus />} onClick={() => form.openForm('nueva')}>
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
            onEdit={form.openForm}
            onDelete={(doc: Doc) => setToDelete(doc as CuentaContable)}
            canEdit={(doc: Doc) => !doc.bloqueado}
            canDelete={(doc: Doc) => !doc.bloqueado}
          />
        )}
      </Layouts.Content>

      <FormModal
        open={form.editing !== null}
        title={form.editing === 'nueva' ? 'Nueva cuenta contable' : 'Editar cuenta contable'}
        saving={form.saving}
        error={form.error}
        onClose={form.closeForm}
        onSubmit={form.save}
      >
        <Text label="Código" required value={form.values.codigo} onChange={(value: string) => form.setField('codigo', value)} />
        <Text label="Nombre" required value={form.values.nombre} onChange={(value: string) => form.setField('nombre', value)} />
        <Select label="Padre" value={form.values.parentId} onChange={(value: string) => form.setField('parentId', value)} options={parentOptions} />
        <Select
          label="Naturaleza"
          required
          value={form.values.naturaleza}
          onChange={(value: string) => form.setField('naturaleza', value)}
          options={NATURALEZAS.map((value) => ({ value, label: value }))}
        />
        <Select
          label="Tipo de cuenta"
          required
          value={form.values.typeCuenta}
          onChange={(value: string) => form.setField('typeCuenta', value)}
          options={TIPOS_CUENTA.map((value) => ({ value, label: value }))}
        />
        <Select
          label="Moneda"
          required
          value={form.values.currency}
          onChange={(value: string) => form.setField('currency', value)}
          options={MONEDAS.map((value) => ({ value, label: value }))}
        />
        <Checkbox checked={form.values.isAttributable} onCheckedChange={(value: boolean) => form.setField('isAttributable', value === true)}>
          Imputable
        </Checkbox>
        <Checkbox checked={form.values.bloqueado} onCheckedChange={(value: boolean) => form.setField('bloqueado', value === true)}>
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
