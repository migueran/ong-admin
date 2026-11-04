import * as React from 'react';
import { Button } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { UIDS, errMsg, useApi } from '../api';
import type { Doc, Page as PageInfo } from '../api';
import { ConfirmDelete, DataTable, FormModal, Pager, ViewModal, Text, TextMultiline } from '../components';

const CAMPOS = ['name', 'cuit', 'domicilio', 'mail', 'phone', 'description'] as const;
type Form = Record<(typeof CAMPOS)[number], string>;

const fromDoc = (doc?: Doc): Form =>
  Object.fromEntries(CAMPOS.map((c) => [c, doc?.[c] ?? ''])) as Form;

const ProveedoresPage = () => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [rows, setRows] = React.useState<Doc[]>([]);
  const [pageInfo, setPageInfo] = React.useState<PageInfo | null>(null);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);

  const [editing, setEditing] = React.useState<Doc | 'nuevo' | null>(null);
  const [form, setForm] = React.useState<Form>(fromDoc());
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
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

  const openForm = (doc: Doc | 'nuevo') => {
    setEditing(doc);
    setForm(fromDoc(doc === 'nuevo' ? undefined : doc));
    setError(null);
  };

  const set = (campo: keyof Form) => (v: string) => setForm((f) => ({ ...f, [campo]: v }));

  const save = async () => {
    if (!form.name.trim()) return setError('El nombre es obligatorio');
    setSaving(true);
    setError(null);
    try {
      const body = Object.fromEntries(CAMPOS.map((c) => [c, form[c].trim() || null]));
      if (editing === 'nuevo') await api.create(UIDS.proveedor, body);
      else if (editing) await api.update(UIDS.proveedor, editing.documentId, body);
      toggleNotification({ type: 'success', message: 'Proveedor guardado' });
      setEditing(null);
      await load();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const toggleLock = async (doc: Doc) => {
    try {
      await api.update(UIDS.proveedor, doc.documentId, { bloqueado: !doc.bloqueado });
      await load();
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    }
  };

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
          <Button startIcon={<Plus />} onClick={() => openForm('nuevo')}>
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
              headers={['Nombre', 'CUIT', 'Mail', 'Teléfono', 'Bloqueado']}
              rows={rows.map((doc) => ({
                doc,
                cells: [doc.name, doc.cuit ?? '-', doc.mail ?? '-', doc.phone ?? '-', doc.bloqueado ? 'Sí' : 'No'],
              }))}
              onView={setViewing}
              onEdit={openForm}
              onDelete={setToDelete}
              onToggleLock={toggleLock}
            />
            <Pager page={pageInfo} onChange={setPage} />
          </>
        )}
      </Layouts.Content>

      <FormModal
        open={editing !== null}
        title={editing === 'nuevo' ? 'Nuevo proveedor' : 'Editar proveedor'}
        saving={saving}
        error={error}
        onClose={() => setEditing(null)}
        onSubmit={save}
      >
        <Text label="Nombre" required value={form.name} onChange={set('name')} />
        <Text label="CUIT" value={form.cuit} onChange={set('cuit')} />
        <Text label="Domicilio" value={form.domicilio} onChange={set('domicilio')} />
        <Text label="Mail" value={form.mail} onChange={set('mail')} />
        <Text label="Teléfono" value={form.phone} onChange={set('phone')} />
        <TextMultiline label="Descripción" value={form.description} onChange={set('description')} />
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
          ['Bloqueado', viewing?.bloqueado ? 'Sí' : 'No'],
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
