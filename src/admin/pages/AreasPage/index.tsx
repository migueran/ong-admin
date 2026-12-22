import * as React from 'react';
import { Button } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { UIDS, areaListParams, errMsg, total, useApi } from '../../api';
import type { Doc, Page as PageInfo } from '../../api';
import { ConfirmDelete, DataTable, FormModal, Pager, Text, TextMultiline } from '../../components';
import { useAreaForm } from './utils/useAreaForm';

const AreasPage = () => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [rows, setRows] = React.useState<Doc[]>([]);
  const [pageInfo, setPageInfo] = React.useState<PageInfo | null>(null);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);

  const [toDelete, setToDelete] = React.useState<Doc | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.list(UIDS.area, areaListParams(page));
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

  const form = useAreaForm(load);

  const askDelete = async (doc: Doc) => {
    try {
      const grupos = await total(api, UIDS.grupo, { 'filters[area][documentId][$eq]': doc.documentId });
      if (grupos > 0) {
        toggleNotification({
          type: 'danger',
          message: `No se puede eliminar el área "${doc.name}": tiene ${grupos} grupo(s) asociado(s)`,
        });
        return;
      }
      setToDelete(doc);
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await api.remove(UIDS.area, toDelete.documentId);
      toggleNotification({ type: 'success', message: 'Área eliminada' });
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
        title="Áreas"
        subtitle="Alta, baja y modificación de áreas"
        primaryAction={
          <Button startIcon={<Plus />} onClick={() => form.openForm('nueva')}>
            Nueva área
          </Button>
        }
      />
      <Layouts.Content>
        {loading ? (
          <Page.Loading />
        ) : (
          <>
            <DataTable
              headers={['Nombre', 'Descripción']}
              rows={rows.map((doc) => ({ doc, cells: [doc.name, doc.description ?? '-'] }))}
              onEdit={form.openForm}
              onDelete={askDelete}
            />
            <Pager page={pageInfo} onChange={setPage} />
          </>
        )}
      </Layouts.Content>

      <FormModal
        open={form.editing !== null}
        title={form.editing === 'nueva' ? 'Nueva área' : 'Editar área'}
        saving={form.saving}
        error={form.error}
        onClose={form.closeForm}
        onSubmit={form.save}
      >
        <Text label="Nombre" required value={form.values.name} onChange={(value: string) => form.setField('name', value)} />
        <TextMultiline label="Descripción" value={form.values.description} onChange={(value: string) => form.setField('description', value)} />
        {/* <Text label="Descripción" multiline value={description} onChange={setDescription} /> */}
      </FormModal>

      <ConfirmDelete
        open={toDelete !== null}
        message={`¿Eliminar el área "${toDelete?.name ?? ''}"?`}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </Page.Main>
  );
};

export default AreasPage;
