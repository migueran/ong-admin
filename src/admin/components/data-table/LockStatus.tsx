import * as React from 'react';
import { Typography } from '@strapi/design-system';

export const LockStatus = ({ bloqueado }: { bloqueado: boolean }) => (
  <Typography textColor={bloqueado ? 'danger600' : 'success600'}>
    <span role="img" aria-label={bloqueado ? 'Bloqueado' : 'Desbloqueado'} title={bloqueado ? 'Bloqueado' : 'Desbloqueado'}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="6" width="10" height="8" rx="2" />
        {bloqueado ? <path d="M5 6V4a3 3 0 0 1 6 0v2" /> : <path d="M5 6V4a3 3 0 0 1 5.85-.94" />}
        <path d="M8 9v2" />
      </svg>
    </span>
  </Typography>
);
