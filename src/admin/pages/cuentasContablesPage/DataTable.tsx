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
import { Eye, Pencil, Trash } from '@strapi/icons';
import type { Doc} from '../../api';
import { LockStatus } from '../../components/LockStatus';

export const DataTable = ({
  headers,
  rows,
  onEdit,
  onDelete,
  onView,
  showLockStatus,
  editBlocked,
  getLockStatus = () => false,
  canEdit,
  canDelete,
}: {
  headers: string[];
  rows: { doc: Doc; cells: React.ReactNode[] }[];
  onEdit?: (doc: Doc) => void;
  onDelete?: (doc: Doc) => void;
  onView?: (doc: Doc) => void;
  showLockStatus?: boolean;
  editBlocked?: boolean;
  getLockStatus?: (doc: Doc) => boolean;
  canEdit?: (doc: Doc) => boolean;
  canDelete?: (doc: Doc) => boolean;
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
              {onEdit && (!canEdit || canEdit(doc)) && (
                <IconButton label="Editar" disabled={getLockStatus(doc) && !editBlocked} onClick={() => onEdit(doc)}>
                  <Pencil />
                </IconButton>
              )}
              {onDelete && (!canDelete || canDelete(doc)) && (
                <IconButton label="Eliminar" disabled={getLockStatus(doc)} onClick={() => onDelete(doc)}>
                  <Trash />
                </IconButton>
              )}
              {showLockStatus && <LockStatus bloqueado={getLockStatus(doc)} />}
            </Flex>
          </Td>
        </Tr>
      ))}
    </Tbody>
  </Table>
);