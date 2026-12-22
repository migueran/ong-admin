import * as React from 'react';
import { Button } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { UIDS, errMsg, useApi } from '../../api';
import type { Doc, Page as PageInfo } from '../../api';
import { ConfirmDelete, DataTable, FormModal, Pager, ViewModal, Text, TextMultiline } from '../../components';
import { useProveedorForm } from './utils/useProveedorForm';

const ProveedoresPage = () => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [rows, setRows] = React.useState<Doc[]>([]);
  const [pageInfo, setPageInfo] = React.useState<PageInfo | null>(null);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);

  const [toDelete, setToDelete] = React.useState<Doc | null>(null);
  const [viewing, setViewing] = React.useState<Doc | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.list(UIDS.proveedor, { page, sort: 'name:ASC' });
      setRows(res.results);
      setPageInfo(res.pagination);
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  React.useEffect(() => {
    load();
  }, [load]);

  const form = useProveedorForm(load);
  const set = form.setField;

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await api.remove(UIDS.proveedor, toDelete.documentId);
      toggleNotification({ type: 'success', message: 'Proveedor eliminado' });
      setToDelete(null);
      if (rows.length === 1 && page > 1) setPage(page - 1);
      else await load();
    } catch (e) {
      setToDelete(null);
      toggleNotification({ type: 'danger', message: errMsg(e) });
    }
  };

  return (
    <Page.Main>
      <Layouts.Header
        title="Proveedores"
        subtitle="Alta, baja, lectura y modificación de proveedores"
        primaryAction={
          <Button startIcon={<Plus />} onClick={() => form.openForm('nuevo')}>
            Nuevo proveedor
          </Button>
        }
      />
      <Layouts.Content>
        {loading ? (
          <Page.Loading />
        ) : (
          <>
            <DataTable
              headers={['Nombre', 'CUIT', 'Mail', 'Teléfono']}
              rows={rows.map((doc) => ({
                doc,
                cells: [doc.name, doc.cuit ?? '-', doc.mail ?? '-', doc.phone ?? '-'],
              }))}
              onView={setViewing}
              onEdit={form.openForm}
              onDelete={setToDelete}
            />
            <Pager page={pageInfo} onChange={setPage} />
          </>
        )}
      </Layouts.Content>

      <FormModal
        open={form.editing !== null}
        title={form.editing === 'nuevo' ? 'Nuevo proveedor' : 'Editar proveedor'}
        saving={form.saving}
        error={form.error}
        onClose={form.closeForm}
        onSubmit={form.save}
      >
        <Text label="Nombre" required value={form.values.name} onChange={set('name')} />
        <Text label="CUIT" value={form.values.cuit} onChange={set('cuit')} />
        <Text label="Domicilio" value={form.values.domicilio} onChange={set('domicilio')} />
        <Text label="Mail" value={form.values.mail} onChange={set('mail')} />
        <Text label="Teléfono" value={form.values.phone} onChange={set('phone')} />
        <TextMultiline label="Descripción" value={form.values.description} onChange={set('description')} />
        {/* <Text label="Descripción" multiline value={form.description} onChange={set('description')} /> */}
      </FormModal>

      <ViewModal
        open={viewing !== null}
        title={viewing?.name ?? ''}
        onClose={() => setViewing(null)}
        fields={[
          ['Nombre', viewing?.name],
          ['CUIT', viewing?.cuit],
          ['Domicilio', viewing?.domicilio],
          ['Mail', viewing?.mail],
          ['Teléfono', viewing?.phone],
          ['Descripción', viewing?.description],
        ]}
      />

      <ConfirmDelete
        open={toDelete !== null}
        message={`¿Eliminar el proveedor "${toDelete?.name ?? ''}"?`}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </Page.Main>
  );
};

export default ProveedoresPage;
