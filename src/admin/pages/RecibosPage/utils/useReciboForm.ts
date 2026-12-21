import * as React from 'react';
import { useNotification } from '@strapi/strapi/admin';
import { Doc, errMsg, UIDS, useApi } from '../../../api';
import { ahoraLocal, fechaHoraInput, fechaSiCambio, isoLocal } from '../../../components/Date';

export type ReciboFormValues = {
  cuentaId: string;
  amount: string;
  date: string;
  description: string;
  nroComprobante: string;
};

export type ReciboMovimientosApi = {
  registrar: (body: Record<string, unknown>) => Promise<unknown>;
  actualizar: (documentId: string, body: Record<string, unknown>) => Promise<unknown>;
};

const buildInitialValues = (doc: Doc | 'nuevo'): ReciboFormValues => {
  if (doc === 'nuevo') {
    return {
      cuentaId: '',
      amount: '',
      date: ahoraLocal(),
      description: '',
      nroComprobante: '',
    };
  }

  return {
    cuentaId: doc.movimiento?.cuenta?.documentId ?? '',
    amount: '',
    date: fechaHoraInput(doc.movimiento?.date),
    description: doc.description ?? '',
    nroComprobante: doc.nroComprobante ?? '',
  };
};

export const useReciboForm = (
  movApi: ReciboMovimientosApi,
  onSaved: () => Promise<void> | void
) => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [cuentas, setCuentas] = React.useState<Doc[]>([]);
  const [editing, setEditing] = React.useState<Doc | 'nuevo' | null>(null);
  const [values, setValues] = React.useState<ReciboFormValues>(buildInitialValues('nuevo'));
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    api.list(UIDS.cuenta, { pageSize: 200, sort: 'name:ASC' })
      .then((result) => {
        if (active) setCuentas(result.results);
      })
      .catch((e) => {
        if (active) toggleNotification({ type: 'danger', message: errMsg(e) });
      });
    return () => {
      active = false;
    };
    // useApi builds a stable service contract per render; account options load once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setField = <K extends keyof ReciboFormValues>(key: K, value: ReciboFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const openForm = (doc: Doc | 'nuevo') => {
    setEditing(doc);
    setError(null);
    setValues(buildInitialValues(doc));
  };

  const closeForm = () => {
    setEditing(null);
    setError(null);
  };

  const save = async () => {
    if (!editing) return;
    if (editing !== 'nuevo' && editing.movimiento?.bloqueado) return;
    if (editing === 'nuevo' && !values.cuentaId) {
      setError('Elegí una cuenta');
      return;
    }
    if (!values.date) {
      setError('La fecha es obligatoria');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (editing === 'nuevo') {
        if (!values.nroComprobante.trim()) throw new Error('Nro de comprobante es obligatorio');
        if (!(Number(values.amount) > 0)) throw new Error('El monto debe ser mayor a cero');
        await movApi.registrar({
          cuenta: values.cuentaId,
          amount: Number(values.amount),
          date: isoLocal(values.date),
          description: values.description.trim() || null,
          nroComprobante: values.nroComprobante.trim() || null,
        });
      } else {
        if (!values.nroComprobante.trim()) throw new Error('Nro de comprobante es obligatorio');
        await movApi.actualizar(editing.documentId, {
          description: values.description.trim() || null,
          nroComprobante: values.nroComprobante.trim(),
          ...fechaSiCambio(values.date, editing.movimiento?.date),
        });
      }

      toggleNotification({ type: 'success', message: 'Recibo guardado' });
      setEditing(null);
      await onSaved();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const esNuevo = editing === 'nuevo';
  const bloqueado = Boolean(editing && editing !== 'nuevo' && editing.movimiento?.bloqueado);

  return {
    cuentas,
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
