import * as React from 'react';
import { useNotification } from '@strapi/strapi/admin';
import { Doc, UIDS, buildAreaPayload, errMsg, useApi } from '../../../api';

export type AreaFormValues = {
  name: string;
  description: string;
};

const emptyValues = (): AreaFormValues => ({ name: '', description: '' });

export const useAreaForm = (onSaved: () => Promise<void> | void) => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [editing, setEditing] = React.useState<Doc | 'nueva' | null>(null);
  const [values, setValues] = React.useState<AreaFormValues>(emptyValues());
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const setField = <K extends keyof AreaFormValues>(key: K, value: AreaFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const openForm = (doc: Doc | 'nueva') => {
    setEditing(doc);
    setValues(doc === 'nueva' ? emptyValues() : {
      name: doc.name ?? '',
      description: doc.description ?? '',
    });
    setError(null);
  };

  const closeForm = () => setEditing(null);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const body = buildAreaPayload(values.name, values.description);
      if (editing === 'nueva') await api.create(UIDS.area, body);
      else if (editing) await api.update(UIDS.area, editing.documentId, body);
      toggleNotification({ type: 'success', message: 'Área guardada' });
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
