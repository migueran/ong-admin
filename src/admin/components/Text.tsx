import * as React from 'react';
import { Field, Textarea, TextInput } from '@strapi/design-system';

export const Text = ({
  label,
  value,
  onChange,
  required,
  multiline,
  type,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  multiline?: boolean;
  type?: string;
  disabled?: boolean;
}) => (
  <Field.Root width="100%" required={required}>
    <Field.Label>{label}</Field.Label>
    {multiline ? (
      <Textarea disabled={disabled} value={value} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value)} />
    ) : (
      <TextInput disabled={disabled} type={type} value={value} onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)} />
    )}
  </Field.Root>
);