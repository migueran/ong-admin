import * as React from 'react';
import { useNotification } from '@strapi/strapi/admin';
import { Doc, NUEVO, UIDS, errMsg, useApi } from '../../../api';
import { ahoraLocal, fechaHoraInput, fechaSiCambio, isoLocal } from '../../../components/Date';

export const emptyProveedor = { name: '', cuit: '', domicilio: '', mail: '', phone: '', description: '' };
export type ProveedorNuevo = typeof emptyProveedor;

export type PagoFormValues = {
  proveedorId: string;
  nuevoProveedor: ProveedorNuevo;
  cuentaId: string;
  amount: string;
  date: string;
  nroComprobante: string;
  description: string;
};

export type PagosApi = {
  registrar: (body: Record<string, unknown>) => Promise<unknown>;
  actualizar: (documentId: string, body: Record<string, unknown>) => Promise<unknown>;
};

const buildInitialValues = (doc: Doc | 'nuevo'): PagoFormValues => {
  if (doc === 'nuevo') {
    return {
      proveedorId: '',
      nuevoProveedor: { ...emptyProveedor },
      cuentaId: '',
      amount: '',
      date: ahoraLocal(),
      nroComprobante: '',
      description: '',
    };
  }

  return {
    proveedorId: doc.proveedor?.documentId ?? '',
    nuevoProveedor: { ...emptyProveedor },
    cuentaId: doc.movimiento?.cuenta?.documentId ?? '',
    amount: '',
    date: fechaHoraInput(doc.movimiento?.date),
    nroComprobante: doc.nroComprobante ?? '',
    description: doc.description ?? '',
  };
};

export const usePagoForm = (
  pagosApi: PagosApi,
  onSaved: () => Promise<void> | void
) => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [proveedores, setProveedores] = React.useState<Doc[]>([]);
  const [cuentas, setCuentas] = React.useState<Doc[]>([]);
  const [editing, setEditing] = React.useState<Doc | 'nuevo' | null>(null);
  const [values, setValues] = React.useState<PagoFormValues>(buildInitialValues('nuevo'));
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      api.list(UIDS.proveedor, { pageSize: 200, sort: 'name:ASC' }),
      api.list(UIDS.cuenta, { pageSize: 200, sort: 'name:ASC' }),
    ])
      .then(([proveedoresRes, cuentasRes]) => {
        if (!active) return;
        setProveedores(proveedoresRes.results);
        setCuentas(cuentasRes.results);
      })
      .catch((e) => {
        if (active) toggleNotification({ type: 'danger', message: errMsg(e) });
      });
    return () => {
      active = false;
    };
    // useApi builds a stable service contract per render; options load once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setField = <K extends keyof PagoFormValues>(key: K, value: PagoFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const setProveedorField = (campo: keyof ProveedorNuevo, value: string) => {
    setValues((prev) => ({ ...prev, nuevoProveedor: { ...prev.nuevoProveedor, [campo]: value } }));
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
    if (editing && editing !== 'nuevo' && editing.movimiento?.bloqueado) return;
    if (editing === 'nuevo' && !values.cuentaId) return setError('Elegí una cuenta');
    setSaving(true);
    setError(null);
    try {
      if (editing === 'nuevo') {
        if (!values.proveedorId) throw new Error('Elegí un proveedor o creá uno nuevo');
        if (values.proveedorId === NUEVO && !values.nuevoProveedor.name.trim()) {
          throw new Error('El nombre del proveedor nuevo es obligatorio');
        }
        if (!(Number(values.amount) > 0)) throw new Error('El monto debe ser mayor a cero');
        if (!values.nroComprobante.trim()) throw new Error('El nro de comprobante es obligatorio');
        if (!values.date) throw new Error('La fecha es obligatoria');
        const body: Record<string, unknown> = {
          cuenta: values.cuentaId,
          amount: Number(values.amount),
          date: isoLocal(values.date),
          nroComprobante: values.nroComprobante.trim(),
          description: values.description.trim() || null,
        };
        if (values.proveedorId === NUEVO) {
          body.proveedorNuevo = Object.fromEntries(
            Object.entries(values.nuevoProveedor).map(([key, value]) => [key, value.trim() || null])
          );
        } else body.proveedor = values.proveedorId;
        await pagosApi.registrar(body);
        const nuevos = await api.list(UIDS.proveedor, { pageSize: 200, sort: 'name:ASC' });
        setProveedores(nuevos.results);
      } else if (editing) {
        if (!values.proveedorId || values.proveedorId === NUEVO) throw new Error('Elegí un proveedor existente');
        if (!values.nroComprobante.trim()) throw new Error('El nro de comprobante es obligatorio');
        if (!values.date) throw new Error('La fecha es obligatoria');
        await pagosApi.actualizar(editing.documentId, {
          proveedor: values.proveedorId,
          nroComprobante: values.nroComprobante.trim(),
          description: values.description.trim() || null,
          ...fechaSiCambio(values.date, editing.movimiento?.date),
        });
      }
      toggleNotification({ type: 'success', message: 'Pago guardado' });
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
    proveedores,
    cuentas,
    editing,
    esNuevo,
    bloqueado,
    values,
    setField,
    setProveedorField,
    saving,
    error,
    openForm,
    closeForm,
    save,
  };
};
