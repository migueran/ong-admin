import * as React from 'react';
import {
  Field,
  TextInput,
  Box,
  Typography,
} from '@strapi/design-system';

export const AmountInput = ({
  amount,
  onChange,
  required = true,
  label = 'Monto',
  disabled = false,
  }: {
    amount: string,
    onChange: (value: string) => void,
    required?: boolean,
    label?: string,
    disabled?: boolean
  }
) => (
  <Field.Root width="100%" required={required}>
    <Field.Label>{label}</Field.Label>
    <TextInput
      disabled={disabled}
      type="number"
      value={amount}
      startAction={
        <Box paddingLeft={2} paddingRight={1}>
          <Typography variant="pi" textColor="neutral600" fontWeight="bold">
            $ARS
          </Typography>
        </Box>
      }
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
    />
  </Field.Root>
);

  // <Text label="Monto (ARS)" required type="number" value={amount} onChange={setAmount} />
