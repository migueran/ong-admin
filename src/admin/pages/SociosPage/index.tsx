import * as React from 'react';
import { Badge, Button, Checkbox, Flex } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { UIDS, errMsg, total, useApi } from '../../api';
import type { Doc, Page as PageInfo, Params } from '../../api';
import { ConfirmDelete, DataTable, FormModal, GrupoPicker, Pager, Select, Text, TextMultiline } from '../../components';
import { SIN_USUARIO, useSocioForm } from './utils/useSocioForm';

const TODOS = '__todos__';

const SociosPage = () => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [rows, setRows] = React.useState<Doc[]>([]);
  const [pageInfo, setPageInfo] = React.useState<PageInfo | null>(null);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [filtroGrupo, setFiltroGrupo] = React.useState(TODOS);
  const [filtroActivo, setFiltroActivo] = React.useState(TODOS);
  const [toDelete, setToDelete] = React.useState<Doc | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const params: Params = {
        page,
        sort: 'surname:ASC',
        'populate[0]': 'grupo',
        'populate[1]': 'user',
      };
      if (filtroGrupo !== TODOS) params['filters[grupo][documentId][$eq]'] = filtroGrupo;
      if (filtroActivo !== TODOS) params['filters[active][$eq]'] = filtroActivo;
      const res = await api.list(UIDS.socio, params);
      setRows(res.results);
      setPageInfo(res.pagination);
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filtroGrupo, filtroActivo]);

  React.useEffect(() => {
    load();
  }, [load]);

  const {
    grupos,
    areas,
    usuarios,
    editing,
    form,
    setField,
    setActive,
    grupo,
    setGrupo,
    usuario,
    setUsuario,
    saving,
    error,
    openForm,
    closeForm,
    save,
  } = useSocioForm(load);

  const askDelete = async (doc: Doc) => {
    try {
      const n = await total(api, UIDS.grupo, {
        'filters[$or][0][rsg][documentId][$eq]': doc.documentId,
        'filters[$or][1][alterno][documentId][$eq]': doc.documentId,
      });
      if (n > 0) {
        toggleNotification({
          type: 'danger',
          message: `No se puede eliminar a ${doc.name} ${doc.surname}: es RSG o alterno de un grupo`,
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
      await api.remove(UIDS.socio, toDelete.documentId);
      toggleNotification({ type: 'success', message: 'Socio eliminado' });
      setToDelete(null);
      if (rows.length === 1 && page > 1) setPage(page - 1);
      else await load();
    } catch (e) {
      setToDelete(null);
      toggleNotification({ type: 'danger', message: errMsg(e) });
    }
  };

  const usuarioLabel = (u: Doc) => (u.email ? `${u.username} (${u.email})` : u.username);

  return (
    <Page.Main>
      <Layouts.Header
        title="Socios"
        subtitle="Alta, baja y modificación de socios"
        primaryAction={
          <Button startIcon={<Plus />} onClick={() => openForm('nuevo')}>
            Nuevo socio
          </Button>
        }
      />
      <Layouts.Content>
        <Flex gap={4} paddingBottom={4} alignItems="flex-end">
          <Select
            label="Filtrar por grupo"
            value={filtroGrupo}
            onChange={(v) => {
              setPage(1);
              setFiltroGrupo(v);
            }}
            options={[{ value: TODOS, label: 'Todos los grupos' }, ...grupos.map((g) => ({ value: g.documentId, label: g.name }))]}
          />
          <Select
            label="Estado"
            value={filtroActivo}
            onChange={(v) => {
              setPage(1);
              setFiltroActivo(v);
            }}
            options={[
              { value: TODOS, label: 'Todos' },
              { value: 'true', label: 'Activos' },
              { value: 'false', label: 'Inactivos' },
            ]}
          />
        </Flex>
        {loading ? (
          <Page.Loading />
        ) : (
          <>
            <DataTable
              headers={['Apellido', 'Nombre', 'Grupo', 'Activo', 'Usuario']}
              rows={rows.map((doc) => ({
                doc,
                cells: [
                  doc.surname,
                  doc.name,
                  doc.grupo?.name ?? '-',
                  doc.active ? <Badge key="a">Activo</Badge> : <Badge key="i">Inactivo</Badge>,
                  doc.user?.username ?? '-',
                ],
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
        title={editing === 'nuevo' ? 'Nuevo socio' : 'Editar socio'}
        saving={saving}
        error={error}
        onClose={closeForm}
        onSubmit={save}
      >
        <Text label="Nombre" required value={form.name} onChange={setField('name')} />
        <Text label="Apellido" required value={form.surname} onChange={setField('surname')} />
        <Text label="CUIL" value={form.cuil} onChange={setField('cuil')} />
        <Text label="Domicilio" value={form.domicilio} onChange={setField('domicilio')} />
        <Text label="Mail" value={form.mail} onChange={setField('mail')} />
        <Text label="Teléfono" value={form.phone} onChange={setField('phone')} />
        <TextMultiline label="Descripción" value={form.description} onChange={setField('description')} />
        {/* <Text label="Descripción" multiline value={form.description} onChange={setField('description')} /> */}
        <Checkbox checked={form.active} onCheckedChange={(v: boolean) => setActive(v === true)}>
          Activo
        </Checkbox>
        <GrupoPicker grupos={grupos} areas={areas} value={grupo} onChange={setGrupo} />
        <Select
          label="Usuario de Strapi (opcional)"
          value={usuario}
          onChange={setUsuario}
          options={[{ value: SIN_USUARIO, label: '— Sin usuario —' }, ...usuarios.map((u) => ({ value: u.documentId, label: usuarioLabel(u) }))]}
        />
      </FormModal>

      <ConfirmDelete
        open={toDelete !== null}
        message={`¿Eliminar a "${toDelete?.name ?? ''} ${toDelete?.surname ?? ''}"?`}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </Page.Main>
  );
};

export default SociosPage;
