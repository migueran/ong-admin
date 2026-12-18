import * as React from 'react';
import { Badge, Button, Checkbox, Flex } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { UIDS, connect, emptyGrupo, errMsg, resolveGrupo, total, useApi, withRollback } from '../../api';
import type { Doc, GrupoValue, Page as PageInfo, Params } from '../../api';
import { ConfirmDelete, DataTable, FormModal, GrupoPicker, Pager, Select, Text, TextMultiline } from '../../components';

const TODOS = '__todos__';
const SIN = '__sin__';

const emptyForm = () => ({
  name: '',
  surname: '',
  cuil: '',
  domicilio: '',
  description: '',
  mail: '',
  phone: '',
  active: true,
});

const SociosPage = () => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [rows, setRows] = React.useState<Doc[]>([]);
  const [pageInfo, setPageInfo] = React.useState<PageInfo | null>(null);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [filtroGrupo, setFiltroGrupo] = React.useState(TODOS);
  const [filtroActivo, setFiltroActivo] = React.useState(TODOS);
  const [grupos, setGrupos] = React.useState<Doc[]>([]);
  const [areas, setAreas] = React.useState<Doc[]>([]);
  const [usuarios, setUsuarios] = React.useState<Doc[]>([]);

  const [editing, setEditing] = React.useState<Doc | 'nuevo' | null>(null);
  const [form, setForm] = React.useState(emptyForm());
  const [grupo, setGrupo] = React.useState<GrupoValue>(emptyGrupo());
  const [usuario, setUsuario] = React.useState(SIN);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [toDelete, setToDelete] = React.useState<Doc | null>(null);

  const set = (campo: keyof ReturnType<typeof emptyForm>) => (v: string) => setForm((f) => ({ ...f, [campo]: v }));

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

  const loadGrupos = React.useCallback(async () => {
    try {
      const res = await api.list(UIDS.grupo, { pageSize: 200, sort: 'name:ASC' });
      setGrupos(res.results);
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    loadGrupos();
  }, [loadGrupos]);

  const openForm = async (doc: Doc | 'nuevo') => {
    setError(null);
    try {
      const [areasRes, gruposRes, usersRes, linked] = await Promise.all([
        api.list(UIDS.area, { pageSize: 200, sort: 'name:ASC' }),
        api.list(UIDS.grupo, { pageSize: 200, sort: 'name:ASC' }),
        api.list(UIDS.user, { pageSize: 200, sort: 'username:ASC' }),
        api.list(UIDS.socio, { pageSize: 500, 'filters[user][$notNull]': true, 'populate[0]': 'user' }),
      ]);
      setAreas(areasRes.results);
      setGrupos(gruposRes.results);
      const actual = doc === 'nuevo' ? null : doc.user?.documentId ?? null;
      const ocupados = new Set(linked.results.map((s) => s.user?.documentId).filter((id) => id && id !== actual));
      setUsuarios(usersRes.results.filter((u) => !ocupados.has(u.documentId)));

      if (doc === 'nuevo') {
        setForm(emptyForm());
        setGrupo(emptyGrupo());
        setUsuario(SIN);
      } else {
        setForm({
          name: doc.name ?? '',
          surname: doc.surname ?? '',
          cuil: doc.cuil ?? '',
          domicilio: doc.domicilio ?? '',
          description: doc.description ?? '',
          mail: doc.mail ?? '',
          phone: doc.phone ?? '',
          active: doc.active !== false,
        });
        setGrupo({ ...emptyGrupo(), id: doc.grupo?.documentId ?? '' });
        setUsuario(actual ?? SIN);
      }
      setEditing(doc);
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    }
  };

  const save = async () => {
    if (!form.name.trim()) return setError('El nombre es obligatorio');
    if (!form.surname.trim()) return setError('El apellido es obligatorio');
    setSaving(true);
    setError(null);
    try {
      await withRollback(api, async (track) => {
        const grupoId = await resolveGrupo(api, grupo, track);
        const body: Record<string, unknown> = {
          name: form.name.trim(),
          surname: form.surname.trim(),
          cuil: form.cuil.trim() || null,
          domicilio: form.domicilio.trim() || null,
          description: form.description.trim() || null,
          mail: form.mail.trim() || null,
          phone: form.phone.trim() || null,
          active: form.active,
        };
        if (editing === 'nuevo') {
          const s = await api.create(UIDS.socio, {
            ...body,
            grupo: { connect: [{ documentId: grupoId }] },
            ...(usuario !== SIN ? { user: { connect: [{ documentId: usuario }] } } : {}),
          });
          track(UIDS.socio, s.documentId);
        } else if (editing) {
          await api.update(UIDS.socio, editing.documentId, {
            ...body,
            grupo: connect(grupoId),
            user: connect(usuario === SIN ? undefined : usuario),
          });
        }
      });
      toggleNotification({ type: 'success', message: 'Socio guardado' });
      setEditing(null);
      await Promise.all([load(), loadGrupos()]);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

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
        onClose={() => setEditing(null)}
        onSubmit={save}
      >
        <Text label="Nombre" required value={form.name} onChange={set('name')} />
        <Text label="Apellido" required value={form.surname} onChange={set('surname')} />
        <Text label="CUIL" value={form.cuil} onChange={set('cuil')} />
        <Text label="Domicilio" value={form.domicilio} onChange={set('domicilio')} />
        <Text label="Mail" value={form.mail} onChange={set('mail')} />
        <Text label="Teléfono" value={form.phone} onChange={set('phone')} />
        <TextMultiline label="Descripción" value={form.description} onChange={set('description')} />
        {/* <Text label="Descripción" multiline value={form.description} onChange={set('description')} /> */}
        <Checkbox checked={form.active} onCheckedChange={(v: boolean) => setForm((f) => ({ ...f, active: v === true }))}>
          Activo
        </Checkbox>
        <GrupoPicker grupos={grupos} areas={areas} value={grupo} onChange={setGrupo} />
        <Select
          label="Usuario de Strapi (opcional)"
          value={usuario}
          onChange={setUsuario}
          options={[{ value: SIN, label: '— Sin usuario —' }, ...usuarios.map((u) => ({ value: u.documentId, label: usuarioLabel(u) }))]}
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
