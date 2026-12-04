import * as React from 'react';
import {
  Typography,
  IconButton,
  Table,
  Tbody,
  Td,
  Thead,
  Tr,
  Th,
  Flex,
} from '@strapi/design-system';
import { Eye, Pencil, Trash, Lock } from '@strapi/icons';
import type { Doc} from '../api';

export const DataTable = ({
  headers,
  rows,
  onEdit,
  onDelete,
  onView,
  onToggleLock,
  showLockStatus,
  editBlocked,
}: {
  headers: string[];
  rows: { doc: Doc; cells: React.ReactNode[] }[];
  onEdit?: (doc: Doc) => void;
  onDelete?: (doc: Doc) => void;
  onView?: (doc: Doc) => void;
  onToggleLock?: (doc: Doc) => void;
  showLockStatus?: boolean;
  editBlocked?: boolean;
}) => (
  <Table colCount={headers.length + 1} rowCount={rows.length}>
    <Thead>
      <Tr>
        {headers.map((h) => (
          <Th key={h}>
            <Typography variant="sigma">{h}</Typography>
          </Th>
        ))}
        <Th>
          <Typography variant="sigma">Acciones</Typography>
        </Th>
      </Tr>
    </Thead>
    <Tbody>
      {rows.map(({ doc, cells }) => (
        <Tr key={doc.documentId}>
          {cells.map((c, i) => (
            <Td key={i}>
              <Typography>{c}</Typography>
            </Td>
          ))}
          <Td>
            <Flex gap={1}>
              {onView && (
                <IconButton label="Ver" onClick={() => onView(doc)}>
                  <Eye />
                </IconButton>
              )}
              {onEdit && (
                <IconButton label="Editar" disabled={!!doc.bloqueado && !editBlocked} onClick={() => onEdit(doc)}>
                  <Pencil />
                </IconButton>
              )}
              {onDelete && (
                <IconButton label="Eliminar" disabled={!!doc.bloqueado} onClick={() => onDelete(doc)}>
                  <Trash />
                </IconButton>
              )}
              {onToggleLock && (
                <IconButton
                  label={doc.bloqueado ? 'Desbloquear' : 'Bloquear'}
                  variant={doc.bloqueado ? 'danger-light' : 'tertiary'}
                  onClick={() => onToggleLock(doc)}
                >
                  <Lock />
                </IconButton>
              )}
              {showLockStatus && !onToggleLock && (
                <Typography textColor={doc.bloqueado ? 'danger600' : 'neutral600'}>
                  <span role="img" aria-label={doc.bloqueado ? 'Bloqueado' : 'Desbloqueado'} title={doc.bloqueado ? 'Bloqueado' : 'Desbloqueado'}>
                    <Lock />
                  </span>
                </Typography>
              )}
            </Flex>
          </Td>
        </Tr>
      ))}
    </Tbody>
  </Table>
);