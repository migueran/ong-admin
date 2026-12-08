import * as React from 'react';
import {
  TextInput,
  Field,
} from '@strapi/design-system';

const partesLocales = (v?: string) => {
  if (!v) return null;
  const local = new Date(v);
  return Number.isNaN(local.getTime()) ? null : local;
};

const dos = (n: number) => String(n).padStart(2, '0');

export const fechaInput = (v?: string) => {
  const local = partesLocales(v);
  if (!local) return '';
  return `${local.getFullYear()}-${dos(local.getMonth() + 1)}-${dos(local.getDate())}`;
};

export const fechaHoraInput = (v?: string) => {
  const local = partesLocales(v);
  if (!local) return '';
  return `${fechaInput(v)}T${dos(local.getHours())}:${dos(local.getMinutes())}:${dos(local.getSeconds())}`;
};

export const ahoraLocal = () => fechaHoraInput(new Date().toISOString());

export const isoLocal = (value: string) => {
  const fecha = new Date(value);
  if (!value || Number.isNaN(fecha.getTime())) throw new Error('La fecha es obligatoria');
  return fecha.toISOString();
};

export const fechaHora = (v?: string) =>
  partesLocales(v)?.toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'medium' }) ?? '-';

export const fechaSiCambio = (actual: string, guardada?: string) =>
  actual === fechaHoraInput(guardada) ? {} : { date: isoLocal(actual) };

export const DateInput = ({
  date,
  setDate,
  required = true,
  label = 'Fecha',
  disabled,
}: {
  date: string;
  setDate: (date: string) => void;
  required?: boolean;
  label?: string;
  disabled?: boolean;
}) => (
  <Field.Root width="100%" required={required}>
    <Field.Label>{label}</Field.Label>
      <TextInput
        required={required}
        disabled={disabled}
        type="date"
        value={date}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDate(e.target.value)}
      />
  </Field.Root>
);

export const DateTimeInput = ({
  date,
  setDate,
  required = true,
  label = 'Fecha',
  disabled,
}: {
  date: string;
  setDate: (date: string) => void;
  required?: boolean;
  label?: string;
  disabled?: boolean;
}) => (
  <Field.Root width="100%" required={required}>
    <Field.Label>{label}</Field.Label>
    <TextInput
      required={required}
      disabled={disabled}
      type="datetime-local"
      step={1}
      value={date}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDate(e.target.value)}
    />
  </Field.Root>
);
