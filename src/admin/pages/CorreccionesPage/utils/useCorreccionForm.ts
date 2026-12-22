import * as React from 'react';
import { useNotification } from '@strapi/strapi/admin';
import { Doc, UIDS, errMsg, useApi } from '../../../api';
import { ahoraLocal, isoLocal } from '../../../components/Date';

export type CorreccionFormValues = {
  corregido: string;
  type: string;
  cuenta: string;
  amount: string;
  date: string;
  description: string;
};

export type CorreccionesApi = {
  registrar: (body: Record<string, unknown>) => Promise<unknown>;
};

const emptyValues = (): CorreccionFormValues => ({
  corregido: '',
  type: '',
  cuenta: '',
  amount: '',
  date: ahoraLocal(),
  description: '',
});

export const useCorreccionForm = (
  correccionesApi: CorreccionesApi,
  listarMovimientos: () => Promise<Doc[]>,
  onSaved: () => Promise<void> | void,
) => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [creating, setCreating] = React.useState(false);
  const [movimientos, setMovimientos] = React.useState<Doc[]>([]);
  const [cuentas, setCuentas] = React.useState<Doc[]>([]);
  const [values, setValues] = React.useState<CorreccionFormValues>(emptyValues());
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    Promise.all([api.list(UIDS.cuenta, { pageSize: 200, sort: 'name:ASC' }), listarMovimientos()])
      .then(([cuentasRes, movimientosRes]) => {
        if (!active) return;
        setCuentas(cuentasRes.results);
        setMovimientos(movimientosRes);
      })
      .catch((e) => {
        if (active) toggleNotification({ type: 'danger', message: errMsg(e) });
      });
    return () => {
      active = false;
    };
    // useApi y listarMovimientos cambian de identidad en cada render; la carga inicial es única.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setField = <K extends keyof CorreccionFormValues>(key: K, value: CorreccionFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const openForm = () => {
    setCreating(true);
    setError(null);
    setValues(emptyValues());
    listarMovimientos().then(setMovimientos).catch(() => undefined);
  };

  const closeForm = () => setCreating(false);

  const save = async () => {
    if (!values.cuenta) return setError('Elegí una cuenta');
    setSaving(true);
    setError(null);
    try {
      if (!values.corregido) throw new Error('Elegí el movimiento a corregir');
      if (!values.type) throw new Error('Elegí Debe o Haber');
      if (!(Number(values.amount) > 0)) throw new Error('El monto debe ser mayor a cero');
      if (!values.date) throw new Error('La fecha es obligatoria');
      await correccionesApi.registrar({
        movimientoCorregido: values.corregido,
        type: values.type,
        cuenta: values.cuenta,
        amount: Number(values.amount),
        date: isoLocal(values.date),
        description: values.description.trim() || null,
      });
      toggleNotification({ type: 'success', message: 'Rectificación guardada' });
      setCreating(false);
      await onSaved();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  return {
    creating,
    movimientos,
    cuentas,
    values,
    setField,
    saving,
    error,
    openForm,
    closeForm,
    save,
  };
};
