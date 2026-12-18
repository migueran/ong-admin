import * as React from 'react';
import { Doc, errMsg, UIDS, useApi } from '../../../api';
import { ahoraLocal, fechaHoraInput, fechaSiCambio, isoLocal } from '../../../components/Date';
import { useNotification } from '@strapi/strapi/admin';

type MovimientosApi = {
  registrar: (body: Record<string, unknown>) => Promise<unknown>;
  actualizar: (documentId: string, body: Record<string, unknown>) => Promise<unknown>;
};

type FormValues = {
  cuentaId: string;
  grupoId: string;
  amount: string;
  date: string;
  description: string;
};

const INITIAL_VALUES: FormValues = {
  cuentaId: '',
  grupoId: '',
  amount: '',
  date: '',
  description: '',
};

const buildInitialValues = (doc: Doc | 'nuevo'): FormValues => {
  if (doc === 'nuevo') {
    return {
      ...INITIAL_VALUES,
      date: ahoraLocal(),
    };
  }

  return {
    cuentaId: doc.movimiento?.cuenta?.documentId ?? '',
    grupoId: doc.grupo?.documentId ?? '',
    amount: '',
    date: fechaHoraInput(doc.movimiento?.date),
    description: doc.description ?? '',
  };
};

export const useAporteForm = (
  movApi: MovimientosApi,
  onSaved: () => Promise<void> | void
) => {
  const api = useApi();
  const { toggleNotification } = useNotification();

  const [cuentas, setCuentas] = React.useState<Doc[]>([]);
  const [grupos, setGrupos] = React.useState<Doc[]>([]);
  const [editing, setEditing] = React.useState<Doc | 'nuevo' | null>(null);
  const [values, setValues] = React.useState<FormValues>(INITIAL_VALUES);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;

    Promise.all([
      api.list(UIDS.cuenta, { pageSize: 200, sort: 'name:ASC' }),
      api.list(UIDS.grupo, { pageSize: 200, sort: 'name:ASC' }),
    ])
      .then(([c, g]) => {
        if (!active) return;
        setCuentas(c.results);
        setGrupos(g.results);
      })
      .catch((e) => {
        if (!active) return;
        toggleNotification({ type: 'danger', message: errMsg(e) });
      });

    return () => {
      active = false;
    };
  }, [api, toggleNotification]);

  const setField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const openForm = React.useCallback((doc: Doc | 'nuevo') => {
    setEditing(doc);
    setError(null);
    setValues(buildInitialValues(doc));
  }, []);

  const closeForm = React.useCallback(() => {
    setEditing(null);
    setError(null);
  }, []);

  const validate = (doc: Doc | 'nuevo', current: FormValues): string | null => {
    if (doc === 'nuevo') {
      if (!current.grupoId.trim()) return 'Grupo es obligatorio';
      if (!current.cuentaId) return 'Elegí una cuenta';
      if (!(Number(current.amount) > 0)) return 'El monto debe ser mayor a cero';
      if (!current.date) return 'La fecha es obligatoria';
      return null;
    }

    if (!current.grupoId.trim()) return 'Grupo es obligatorio';
    if (!current.date) return 'La fecha es obligatoria';
    return null;
  };

  const save = React.useCallback(async () => {
    if (!editing) return;
    if (editing !== 'nuevo' && editing.movimiento?.bloqueado) return;

    const validationError = validate(editing, values);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      if (editing === 'nuevo') {
        await movApi.registrar({
          cuenta: values.cuentaId,
          grupo: values.grupoId.trim(),
          amount: Number(values.amount),
          date: isoLocal(values.date),
          description: values.description.trim() || null,
        });
      } else {
        await movApi.actualizar(editing.documentId, {
          description: values.description.trim() || null,
          grupo: values.grupoId.trim(),
          ...fechaSiCambio(values.date, editing.movimiento?.date),
        });
      }

      toggleNotification({ type: 'success', message: 'Aporte guardado' });
      setEditing(null);
      await onSaved();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  }, [editing, values, movApi, onSaved, toggleNotification]);

  const esNuevo = editing === 'nuevo';
  const bloqueado = Boolean(editing && editing !== 'nuevo' && editing.movimiento?.bloqueado);

  return {
    cuentas,
    grupos,
    editing,
    esNuevo,
    bloqueado,
    values,
    setField,
    saving,
    error,
    openForm,
    closeForm,
    save,
  };
};
