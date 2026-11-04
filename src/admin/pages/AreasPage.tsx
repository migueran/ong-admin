import * as React from 'react';
import { Button } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { UIDS, errMsg, total, useApi } from '../api';
import type { Doc, Page as PageInfo } from '../api';
import { ConfirmDelete, DataTable, FormModal, Pager, Text, TextMultiline } from '../components';

const AreasPage = () => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [rows, setRows] = React.useState<Doc[]>([]);
  const [pageInfo, setPageInfo] = React.useState<PageInfo | null>(null);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);

  const [editing, setEditing] = React.useState<Doc | 'nueva' | null>(null);
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [toDelete, setToDelete] = React.useState<Doc | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.list(UIDS.area, { page, sort: 'name:ASC' });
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

  const openForm = (doc: Doc | 'nueva') => {
    setEditing(doc);
    setName(doc === 'nueva' ? '' : doc.name ?? '');
    setDescription(doc === 'nueva' ? '' : doc.description ?? '');
    setError(null);
  };

  const save = async () => {
    if (!name.trim()) return setError('El nombre es obligatorio');
    setSaving(true);
    setError(null);
    try {
      const body = { name: name.trim(), description: description.trim() || null };
      if (editing === 'nueva') await api.create(UIDS.area, body);
      else if (editing) await api.update(UIDS.area, editing.documentId, body);
      toggleNotification({ type: 'success', message: 'Área guardada' });
      setEditing(null);
      await load();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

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
          <Button startIcon={<Plus />} onClick={() => openForm('nueva')}>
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
              onEdit={openForm}
              onDelete={askDelete}
            />
            <Pager page={pageInfo} onChange={setPage} />
          </>
        )}
      </Layouts.Content>

      <FormModal
        open={editing !== null}
        title={editing === 'nueva' ? 'Nueva área' : 'Editar área'}
        saving={saving}
        error={error}
        onClose={() => setEditing(null)}
        onSubmit={save}
      >
        <Text label="Nombre" required value={name} onChange={setName} />
        <TextMultiline label="Descripción" value={description} onChange={setDescription} />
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
