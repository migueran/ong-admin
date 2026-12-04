import * as React from 'react';
import {
  TextInput,
  Field,
} from '@strapi/design-system';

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
