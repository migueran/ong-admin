import * as React from 'react';
import { useNotification } from '@strapi/strapi/admin';
import { Doc, GrupoValue, UIDS, connect, emptyGrupo, errMsg, resolveGrupo, useApi, withRollback } from '../../../api';

export const SIN_USUARIO = '__sin__';

export type SocioFormValues = {
  name: string;
  surname: string;
  cuil: string;
  domicilio: string;
  description: string;
  mail: string;
  phone: string;
  active: boolean;
};

const emptyForm = (): SocioFormValues => ({
  name: '',
  surname: '',
  cuil: '',
  domicilio: '',
  description: '',
  mail: '',
  phone: '',
  active: true,
});

export const useSocioForm = (onSaved: () => Promise<void> | void) => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [grupos, setGrupos] = React.useState<Doc[]>([]);
  const [areas, setAreas] = React.useState<Doc[]>([]);
  const [usuarios, setUsuarios] = React.useState<Doc[]>([]);
  const [editing, setEditing] = React.useState<Doc | 'nuevo' | null>(null);
  const [form, setForm] = React.useState<SocioFormValues>(emptyForm());
  const [grupo, setGrupo] = React.useState<GrupoValue>(emptyGrupo());
  const [usuario, setUsuario] = React.useState(SIN_USUARIO);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const reloadGrupos = async () => {
    const res = await api.list(UIDS.grupo, { pageSize: 200, sort: 'name:ASC' });
    setGrupos(res.results);
  };

  React.useEffect(() => {
    let active = true;
    api.list(UIDS.grupo, { pageSize: 200, sort: 'name:ASC' })
      .then((res) => {
        if (active) setGrupos(res.results);
      })
      .catch((e) => {
        if (active) toggleNotification({ type: 'danger', message: errMsg(e) });
      });
    return () => {
      active = false;
    };
    // useApi builds a stable service contract per render; group options load once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setField = (campo: keyof SocioFormValues) => (value: string) => {
    setForm((current) => ({ ...current, [campo]: value }));
  };

  const setActive = (active: boolean) => {
    setForm((current) => ({ ...current, active }));
  };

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
      const ocupados = new Set(linked.results.map((socio) => socio.user?.documentId).filter((id) => id && id !== actual));
      setUsuarios(usersRes.results.filter((user) => !ocupados.has(user.documentId)));

      if (doc === 'nuevo') {
        setForm(emptyForm());
        setGrupo(emptyGrupo());
        setUsuario(SIN_USUARIO);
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
        setUsuario(actual ?? SIN_USUARIO);
      }
      setEditing(doc);
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    }
  };

  const closeForm = () => {
    setEditing(null);
    setError(null);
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
          const socio = await api.create(UIDS.socio, {
            ...body,
            grupo: { connect: [{ documentId: grupoId }] },
            ...(usuario !== SIN_USUARIO ? { user: { connect: [{ documentId: usuario }] } } : {}),
          });
          track(UIDS.socio, socio.documentId);
        } else if (editing) {
          await api.update(UIDS.socio, editing.documentId, {
            ...body,
            grupo: connect(grupoId),
            user: connect(usuario === SIN_USUARIO ? undefined : usuario),
          });
        }
      });
      toggleNotification({ type: 'success', message: 'Socio guardado' });
      setEditing(null);
      await Promise.all([onSaved(), reloadGrupos()]);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  return {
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
  };
};
