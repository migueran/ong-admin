import * as React from 'react';
import {
  TextInput,
  Field,
} from '@strapi/design-system';

export const fechaInput = (v?: string) => {
  if (!v) return '';
  const local = new Date(v);
  if (Number.isNaN(local.getTime())) return '';
  return `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, '0')}-${String(local.getDate()).padStart(2, '0')}`;
};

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
