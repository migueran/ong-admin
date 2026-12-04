import {
  Field,
  SingleSelect,
  SingleSelectOption,
} from '@strapi/design-system';

export const Select = ({
  label,
  value,
  onChange,
  options,
  required,
  placeholder,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
}) => (
  <Field.Root width="100%" required={required}>
    <Field.Label>{label}</Field.Label>
    <SingleSelect
      disabled={disabled}
      value={value || undefined}
      placeholder={placeholder ?? 'Seleccionar…'}
      onChange={(v: string | number) => onChange(String(v))}
    >
      {options.map((o) => (
        <SingleSelectOption key={o.value} value={o.value}>
          {o.label}
        </SingleSelectOption>
      ))}
    </SingleSelect>
  </Field.Root>
);
