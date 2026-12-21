import * as React from 'react';
import { useNotification } from '@strapi/strapi/admin';
import { AreaValue, Doc, UIDS, connect, emptyArea, errMsg, resolveArea, useApi, withRollback } from '../../../api';

export const SIN_RESPONSABLE = '__sin__';

export type GrupoFormValues = {
  name: string;
  description: string;
  ubicacion: string;
  area: AreaValue;
  rsg: string;
  alterno: string;
};

const emptyValues = (): GrupoFormValues => ({
  name: '',
  description: '',
  ubicacion: '',
  area: emptyArea(),
  rsg: SIN_RESPONSABLE,
  alterno: SIN_RESPONSABLE,
});

export const useGrupoForm = (onSaved: () => Promise<void> | void) => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [areas, setAreas] = React.useState<Doc[]>([]);
  const [editing, setEditing] = React.useState<Doc | 'nuevo' | null>(null);
  const [values, setValues] = React.useState<GrupoFormValues>(emptyValues());
  const [socios, setSocios] = React.useState<Doc[]>([]);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const setField = <K extends keyof GrupoFormValues>(key: K, value: GrupoFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const openForm = async (doc: Doc | 'nuevo') => {
    setError(null);
    setSocios([]);
    try {
      const areasRes = await api.list(UIDS.area, { pageSize: 200, sort: 'name:ASC' });
      setAreas(areasRes.results);
      if (doc === 'nuevo') {
        setValues(emptyValues());
      } else {
        setValues({
          name: doc.name ?? '',
          description: doc.description ?? '',
          ubicacion: doc.ubicacion ?? '',
          area: { ...emptyArea(), id: doc.area?.documentId ?? '' },
          rsg: doc.rsg?.documentId ?? SIN_RESPONSABLE,
          alterno: doc.alterno?.documentId ?? SIN_RESPONSABLE,
        });
        const sociosRes = await api.list(UIDS.socio, {
          'filters[grupo][documentId][$eq]': doc.documentId,
          pageSize: 200,
          sort: 'surname:ASC',
        });
        setSocios(sociosRes.results);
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
    if (!values.name.trim()) return setError('El nombre es obligatorio');
    if (values.rsg !== SIN_RESPONSABLE && values.rsg === values.alterno) {
      return setError('El RSG y el alterno deben ser socios distintos');
    }
    setSaving(true);
    setError(null);
    try {
      await withRollback(api, async (track) => {
        const areaId = await resolveArea(api, values.area, track);
        const body: Record<string, unknown> = {
          name: values.name.trim(),
          description: values.description.trim() || null,
          ubicacion: values.ubicacion.trim() || null,
        };
        if (editing === 'nuevo') {
          const grupo = await api.create(UIDS.grupo, { ...body, area: { connect: [{ documentId: areaId }] } });
          track(UIDS.grupo, grupo.documentId);
        } else if (editing) {
          await api.update(UIDS.grupo, editing.documentId, {
            ...body,
            area: connect(areaId),
            rsg: connect(values.rsg === SIN_RESPONSABLE ? undefined : values.rsg),
            alterno: connect(values.alterno === SIN_RESPONSABLE ? undefined : values.alterno),
          });
        }
      });
      toggleNotification({ type: 'success', message: 'Grupo guardado' });
      setEditing(null);
      await onSaved();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  return {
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
  };
};
