import * as React from 'react';
import { Button } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { UIDS, connect, emptyArea, errMsg, resolveArea, total, useApi, withRollback } from '../../api';
import type { AreaValue, Doc, Page as PageInfo } from '../../api';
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

const SIN = '__sin__';

const nombreSocio = (s?: Doc | null) => (s ? `${s.name} ${s.surname}` : '-');

const GruposPage = () => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [rows, setRows] = React.useState<Doc[]>([]);
  const [pageInfo, setPageInfo] = React.useState<PageInfo | null>(null);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [areas, setAreas] = React.useState<Doc[]>([]);

  const [editing, setEditing] = React.useState<Doc | 'nuevo' | null>(null);
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [ubicacion, setUbicacion] = React.useState('');
  const [area, setArea] = React.useState<AreaValue>(emptyArea());
  const [socios, setSocios] = React.useState<Doc[]>([]);
  const [rsg, setRsg] = React.useState(SIN);
  const [alterno, setAlterno] = React.useState(SIN);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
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

  const openForm = async (doc: Doc | 'nuevo') => {
    setError(null);
    setSocios([]);
    try {
      const areasRes = await api.list(UIDS.area, { pageSize: 200, sort: 'name:ASC' });
      setAreas(areasRes.results);
      if (doc === 'nuevo') {
        setName('');
        setDescription('');
        setUbicacion('');
        setArea(emptyArea());
        setRsg(SIN);
        setAlterno(SIN);
      } else {
        const g = doc;
        setName(g.name ?? '');
        setDescription(g.description ?? '');
        setUbicacion(g.ubicacion ?? '');
        setArea({ ...emptyArea(), id: g.area?.documentId ?? '' });
        setRsg(g.rsg?.documentId ?? SIN);
        setAlterno(g.alterno?.documentId ?? SIN);
        const s = await api.list(UIDS.socio, {
          'filters[grupo][documentId][$eq]': doc.documentId,
          pageSize: 200,
          sort: 'surname:ASC',
        });
        setSocios(s.results);
      }
      setEditing(doc);
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    }
  };

  const save = async () => {
    if (!name.trim()) return setError('El nombre es obligatorio');
    if (rsg !== SIN && rsg === alterno) return setError('El RSG y el alterno deben ser socios distintos');
    setSaving(true);
    setError(null);
    try {
      await withRollback(api, async (track) => {
        const areaId = await resolveArea(api, area, track);
        const body: Record<string, unknown> = {
          name: name.trim(),
          description: description.trim() || null,
          ubicacion: ubicacion.trim() || null,
        };
        if (editing === 'nuevo') {
          const g = await api.create(UIDS.grupo, { ...body, area: { connect: [{ documentId: areaId }] } });
          track(UIDS.grupo, g.documentId);
        } else if (editing) {
          await api.update(UIDS.grupo, editing.documentId, {
            ...body,
            area: connect(areaId),
            rsg: connect(rsg === SIN ? undefined : rsg),
            alterno: connect(alterno === SIN ? undefined : alterno),
          });
        }
      });
      toggleNotification({ type: 'success', message: 'Grupo guardado' });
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
    { value: SIN, label: '— Sin asignar —' },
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
        onClose={() => setEditing(null)}
        onSubmit={save}
      >
        <Text label="Nombre" required value={name} onChange={setName} />
        {/* <Text label="Descripción" multiline value={description} onChange={setDescription} /> */}
        <TextMultiline
          label="Descripción"
          value={description}
          onChange={setDescription}
        />
        <Text label="Ubicación" value={ubicacion} onChange={setUbicacion} />
        <AreaPicker areas={areas} value={area} onChange={setArea} />
        {editing !== 'nuevo' && editing !== null && (
          <>
            <Select label="Referente RSG" value={rsg} onChange={setRsg} options={socioOptions} />
            <Select label="Referente alterno" value={alterno} onChange={setAlterno} options={socioOptions} />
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
