import * as React from 'react';
import { Button } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { UIDS, errMsg, total, useApi } from '../../api';
import type { Doc, Page as PageInfo } from '../../api';
import {
  AreaPicker,
  ConfirmDelete,
  DataTable,
  FormModal,
  Select,
  Pager,
  Text,
  TextMultiline
} from '../../components';
import { SIN_RESPONSABLE, useGrupoForm } from './utils/useGrupoForm';

const nombreSocio = (s?: Doc | null) => (s ? `${s.name} ${s.surname}` : '-');

const GruposPage = () => {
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
      const res = await api.list(UIDS.grupo, {
        page,
        sort: 'name:ASC',
        'populate[0]': 'area',
        'populate[1]': 'rsg',
        'populate[2]': 'alterno',
      });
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


  const {
    areas,
    socios,
    editing,
    values,
    setField,
    saving,
    error,
    openForm,
    closeForm,
    save,
  } = useGrupoForm(load);

  const askDelete = async (doc: Doc) => {
    try {
      const n = await total(api, UIDS.socio, { 'filters[grupo][documentId][$eq]': doc.documentId });
      if (n > 0) {
        toggleNotification({
          type: 'danger',
          message: `No se puede eliminar el grupo "${doc.name}": tiene ${n} socio(s)`,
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
      await api.remove(UIDS.grupo, toDelete.documentId);
      toggleNotification({ type: 'success', message: 'Grupo eliminado' });
      setToDelete(null);
      if (rows.length === 1 && page > 1) setPage(page - 1);
      else await load();
    } catch (e) {
      setToDelete(null);
      toggleNotification({ type: 'danger', message: errMsg(e) });
    }
  };

  const socioOptions = [
    { value: SIN_RESPONSABLE, label: '— Sin asignar —' },
    ...socios.map((s) => ({ value: s.documentId, label: nombreSocio(s) })),
  ];

  return (
    <Page.Main>
      <Layouts.Header
        title="Grupos"
        subtitle="Alta, baja y modificación de grupos"
        primaryAction={
          <Button startIcon={<Plus />} onClick={() => openForm('nuevo')}>
            Nuevo grupo
          </Button>
        }
      />
      <Layouts.Content>
        {loading ? (
          <Page.Loading />
        ) : (
          <>
            <DataTable
              headers={['Nombre', 'Área', 'Ubicación', 'RSG', 'Alterno']}
              rows={rows.map((doc) => ({
                doc,
                cells: [doc.name, doc.area?.name ?? '-', doc.ubicacion ?? '-', nombreSocio(doc.rsg), nombreSocio(doc.alterno)],
              }))}
              onEdit={openForm}
              onDelete={askDelete}
            />
            <Pager page={pageInfo} onChange={setPage} />
          </>
        )}
      </Layouts.Content>

      <FormModal
        open={editing !== null}
        title={editing === 'nuevo' ? 'Nuevo grupo' : 'Editar grupo'}
        saving={saving}
        error={error}
        onClose={closeForm}
        onSubmit={save}
      >
        <Text label="Nombre" required value={values.name} onChange={(v) => setField('name', v)} />
        {/* <Text label="Descripción" multiline value={description} onChange={setDescription} /> */}
        <TextMultiline
          label="Descripción"
          value={values.description}
          onChange={(v) => setField('description', v)}
        />
        <Text label="Ubicación" value={values.ubicacion} onChange={(v) => setField('ubicacion', v)} />
        <AreaPicker areas={areas} value={values.area} onChange={(v) => setField('area', v)} />
        {editing !== 'nuevo' && editing !== null && (
          <>
            <Select label="Referente RSG" value={values.rsg} onChange={(v) => setField('rsg', v)} options={socioOptions} />
            <Select label="Referente alterno" value={values.alterno} onChange={(v) => setField('alterno', v)} options={socioOptions} />
          </>
        )}
      </FormModal>

      <ConfirmDelete
        open={toDelete !== null}
        message={`¿Eliminar el grupo "${toDelete?.name ?? ''}"?`}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </Page.Main>
  );
};

export default GruposPage;
