import * as React from 'react';
import { Field, Textarea } from '@strapi/design-system';

export const TextMultiline = ({
  label,
  value,
  onChange,
  required,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  disabled?: boolean;
}) => (
  <Field.Root width="100%" required={required}>
    <Field.Label>{label}</Field.Label>
      <Textarea
        disabled={disabled}
        value={value}
        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value)}
      />
  </Field.Root>
);