import * as React from 'react';
import { useNotification } from '@strapi/strapi/admin';
import { Doc, UIDS, buildCuentaContablePayload, errMsg, useApi } from '../../../api';
import { idsDeDescendientes, parentDocumentId, type CuentaContable } from './index';

export const SIN_PADRE = '__sin_padre__';

export type CuentaContableFormValues = {
  codigo: string;
  nombre: string;
  parentId: string;
  naturaleza: string;
  typeCuenta: string;
  currency: string;
  isAttributable: boolean;
  bloqueado: boolean;
};

const emptyValues = (): CuentaContableFormValues => ({
  codigo: '',
  nombre: '',
  parentId: SIN_PADRE,
  naturaleza: 'DEUDORA',
  typeCuenta: 'ACTIVO',
  currency: 'ARS',
  isAttributable: false,
  bloqueado: false,
});

export const useCuentaContableForm = (
  cuentas: CuentaContable[],
  onSaved: () => Promise<void> | void,
) => {
  const api = useApi();
  const { toggleNotification } = useNotification();
  const [editing, setEditing] = React.useState<CuentaContable | 'nueva' | null>(null);
  const [values, setValues] = React.useState<CuentaContableFormValues>(emptyValues());
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const setField = <K extends keyof CuentaContableFormValues>(key: K, value: CuentaContableFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const openForm = (doc: Doc | 'nueva') => {
    const cuenta = doc === 'nueva' ? null : doc as CuentaContable;
    setEditing(cuenta ?? 'nueva');
    setValues(cuenta ? {
      codigo: cuenta.codigo ?? '',
      nombre: cuenta.nombre ?? '',
      parentId: parentDocumentId(cuenta) ?? SIN_PADRE,
      naturaleza: cuenta.naturaleza ?? 'DEUDORA',
      typeCuenta: cuenta.typeCuenta ?? 'ACTIVO',
      currency: cuenta.currency ?? 'ARS',
      isAttributable: cuenta.isAttributable === true,
      bloqueado: cuenta.bloqueado === true,
    } : emptyValues());
    setError(null);
  };

  const closeForm = () => setEditing(null);

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const body = buildCuentaContablePayload({
        codigo: values.codigo,
        nombre: values.nombre,
        parentDocumentId: values.parentId === SIN_PADRE ? '' : values.parentId,
        naturaleza: values.naturaleza,
        typeCuenta: values.typeCuenta,
        currency: values.currency,
        isAttributable: values.isAttributable,
        bloqueado: values.bloqueado,
      });
      if (editing === 'nueva') await api.create(UIDS.cuentaContable, body);
      else await api.update(UIDS.cuentaContable, editing.documentId, body);
      toggleNotification({ type: 'success', message: 'Cuenta contable guardada' });
      setEditing(null);
      await onSaved();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const excludedParents = editing && editing !== 'nueva'
    ? idsDeDescendientes(editing, cuentas)
    : new Set<string>();
  const parentOptions = [
    { value: SIN_PADRE, label: '— Sin padre —' },
    ...cuentas
      .filter((cuenta) =>
        !cuenta.bloqueado &&
        !cuenta.isAttributable &&
        !excludedParents.has(cuenta.documentId)
      )
      .map((cuenta) => ({
        value: cuenta.documentId,
        label: `${cuenta.codigo} — ${cuenta.nombre}`,
      })),
  ];

  return { editing, values, setField, saving, error, parentOptions, openForm, closeForm, save };
};
