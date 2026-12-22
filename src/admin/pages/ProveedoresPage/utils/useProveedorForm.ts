import * as React from 'react';
import { useNotification } from '@strapi/strapi/admin';
import { Doc, UIDS, errMsg, useApi } from '../../../api';

const CAMPOS = ['name', 'cuit', 'domicilio', 'mail', 'phone', 'description'] as const;
export type ProveedorForm = Record<(typeof CAMPOS)[number], string>;

const fromDoc = (doc?: Doc): ProveedorForm =>
  Object.fromEntries(CAMPOS.map((campo) => [campo, doc?.[campo] ?? ''])) as ProveedorForm;

export const useProveedorForm = (onSaved: () => Promise<void> | void) => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [editing, setEditing] = React.useState<Doc | 'nuevo' | null>(null);
  const [values, setValues] = React.useState<ProveedorForm>(fromDoc());
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const setField = (campo: keyof ProveedorForm) => (value: string) => {
    setValues((current) => ({ ...current, [campo]: value }));
  };

  const openForm = (doc: Doc | 'nuevo') => {
    setEditing(doc);
    setValues(fromDoc(doc === 'nuevo' ? undefined : doc));
    setError(null);
  };

  const closeForm = () => setEditing(null);

  const save = async () => {
    if (!values.name.trim()) return setError('El nombre es obligatorio');
    setSaving(true);
    setError(null);
    try {
      const body = Object.fromEntries(CAMPOS.map((campo) => [campo, values[campo].trim() || null]));
      if (editing === 'nuevo') await api.create(UIDS.proveedor, body);
      else if (editing) await api.update(UIDS.proveedor, editing.documentId, body);
      toggleNotification({ type: 'success', message: 'Proveedor guardado' });
      setEditing(null);
      await onSaved();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  return { editing, values, setField, saving, error, openForm, closeForm, save };
};
