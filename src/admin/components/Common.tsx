import * as React from 'react';
import {
  Button,
  Dialog,
  Field,
  Flex,
  IconButton,
  Modal,
  Table,
  Tbody,
  Td,
  Textarea,
  TextInput,
  Th,
  Thead,
  Tr,
  Typography,
} from '@strapi/design-system';
import { Eye, Lock, Pencil, Trash } from '@strapi/icons';
import type { AreaValue, Doc, GrupoValue, Page } from '../api';
import { NUEVO } from '../api';
import { Select } from './Select';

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

// export const Select = ({
//   label,
//   value,
//   onChange,
//   options,
//   required,
//   placeholder,
// }: {
//   label: string;
//   value: string;
//   onChange: (v: string) => void;
//   options: { value: string; label: string }[];
//   required?: boolean;
//   placeholder?: string;
// }) => (
//   <Field.Root width="100%" required={required}>
//     <Field.Label>{label}</Field.Label>
//     <SingleSelect
//       value={value || undefined}
//       placeholder={placeholder ?? 'Seleccionar…'}
//       onChange={(v: string | number) => onChange(String(v))}
//     >
//       {options.map((o) => (
//         <SingleSelectOption key={o.value} value={o.value}>
//           {o.label}
//         </SingleSelectOption>
//       ))}
//     </SingleSelect>
//   </Field.Root>
// );

export const AreaPicker = ({
  areas,
  value,
  onChange,
}: {
  areas: Doc[];
  value: AreaValue;
  onChange: (v: AreaValue) => void;
}) => (
  <Flex direction="column" alignItems="stretch" gap={3}>
    <Select
      label="Área"
      required
      value={value.id}
      onChange={(id) => onChange({ ...value, id })}
      options={[
        ...areas.map((a) => ({ value: a.documentId, label: a.name })),
        { value: NUEVO, label: '➕ Crear área nueva…' },
      ]}
    />
    {value.id === NUEVO && (
      <Flex direction="column" alignItems="stretch" gap={3} paddingLeft={4}>
        <Text label="Nombre del área nueva" required value={value.name} onChange={(name) => onChange({ ...value, name })} />
        <Text
          label="Descripción del área nueva"
          multiline
          value={value.description}
          onChange={(description) => onChange({ ...value, description })}
        />
      </Flex>
    )}
  </Flex>
);

export const GrupoPicker = ({
  grupos,
  areas,
  value,
  onChange,
}: {
  grupos: Doc[];
  areas: Doc[];
  value: GrupoValue;
  onChange: (v: GrupoValue) => void;
}) => (
  <Flex direction="column" alignItems="stretch" gap={3}>
    <Select
      label="Grupo"
      required
      value={value.id}
      onChange={(id) => onChange({ ...value, id })}
      options={[
        ...grupos.map((g) => ({ value: g.documentId, label: g.name })),
        { value: NUEVO, label: '➕ Crear grupo nuevo…' },
      ]}
    />
    {value.id === NUEVO && (
      <Flex direction="column" alignItems="stretch" gap={3} paddingLeft={4}>
        <Text label="Nombre del grupo nuevo" required value={value.name} onChange={(name) => onChange({ ...value, name })} />
        <Text
          label="Descripción del grupo nuevo"
          multiline
          value={value.description}
          onChange={(description) => onChange({ ...value, description })}
        />
        <Text
          label="Ubicación del grupo nuevo"
          multiline
          value={value.ubicacion}
          onChange={(ubicacion) => onChange({ ...value, ubicacion })}
        />
        <AreaPicker areas={areas} value={value.area} onChange={(area) => onChange({ ...value, area })} />
      </Flex>
    )}
  </Flex>
);

// export const FormModal = ({
//   open,
//   title,
//   saving,
//   error,
//   onClose,
//   onSubmit,
//   children,
// }: {
//   open: boolean;
//   title: string;
//   saving: boolean;
//   error: string | null;
//   onClose: () => void;
//   onSubmit: () => void;
//   children: React.ReactNode;
// }) => (
//   <Modal.Root open={open} onOpenChange={(o: boolean) => !o && onClose()}>
//     <Modal.Content>
//       <Modal.Header>
//         <Modal.Title>{title}</Modal.Title>
//       </Modal.Header>
//       <Modal.Body>
//         <Flex direction="column" alignItems="stretch" gap={4}>
//           {error && (
//             <Alert variant="danger" closeLabel="Cerrar" onClose={() => undefined}>
//               {error}
//             </Alert>
//           )}
//           {children}
//         </Flex>
//       </Modal.Body>
//       <Modal.Footer>
//         <Modal.Close>
//           <Button variant="tertiary">Cancelar</Button>
//         </Modal.Close>
//         <Button loading={saving} onClick={onSubmit}>
//           Guardar
//         </Button>
//       </Modal.Footer>
//     </Modal.Content>
//   </Modal.Root>
// );

export const ConfirmDelete = ({
  open,
  message,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
}) => (
  <Dialog.Root open={open} onOpenChange={(o: boolean) => !o && onCancel()}>
    <Dialog.Content>
      <Dialog.Header>Confirmar baja</Dialog.Header>
      <Dialog.Body>{message}</Dialog.Body>
      <Dialog.Footer>
        <Dialog.Cancel>
          <Button fullWidth variant="tertiary">
            Cancelar
          </Button>
        </Dialog.Cancel>
        <Dialog.Action>
          <Button fullWidth variant="danger-light" onClick={onConfirm}>
            Eliminar
          </Button>
        </Dialog.Action>
      </Dialog.Footer>
    </Dialog.Content>
  </Dialog.Root>
);

export const Pager = ({ page, onChange }: { page: Page | null; onChange: (p: number) => void }) => {
  if (!page || page.pageCount <= 1) return null;
  return (
    <Flex gap={3} justifyContent="center" paddingTop={4}>
      <Button variant="tertiary" disabled={page.page <= 1} onClick={() => onChange(page.page - 1)}>
        Anterior
      </Button>
      <Typography>
        Página {page.page} de {page.pageCount}
      </Typography>
      <Button variant="tertiary" disabled={page.page >= page.pageCount} onClick={() => onChange(page.page + 1)}>
        Siguiente
      </Button>
    </Flex>
  );
};

export const ViewModal = ({
  open,
  title,
  fields,
  onClose,
}: {
  open: boolean;
  title: string;
  fields: [string, React.ReactNode][];
  onClose: () => void;
}) => (
  <Modal.Root open={open} onOpenChange={(o: boolean) => !o && onClose()}>
    <Modal.Content>
      <Modal.Header>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Flex direction="column" alignItems="stretch" gap={3}>
          {fields.map(([label, value]) => (
            <Flex key={label} direction="column" alignItems="flex-start" gap={1}>
              <Typography variant="sigma">{label}</Typography>
              <Typography>{value === null || value === undefined || value === '' ? '-' : value}</Typography>
            </Flex>
          ))}
        </Flex>
      </Modal.Body>
      <Modal.Footer>
        <Modal.Close>
          <Button variant="tertiary">Cerrar</Button>
        </Modal.Close>
      </Modal.Footer>
    </Modal.Content>
  </Modal.Root>
);

export const DataTable = ({
  headers,
  rows,
  onEdit,
  onDelete,
  onView,
  onToggleLock,
}: {
  headers: string[];
  rows: { doc: Doc; cells: React.ReactNode[] }[];
  onEdit: (doc: Doc) => void;
  onDelete?: (doc: Doc) => void;
  onView?: (doc: Doc) => void;
  onToggleLock?: (doc: Doc) => void;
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
              <IconButton label="Editar" disabled={!!doc.bloqueado} onClick={() => onEdit(doc)}>
                <Pencil />
              </IconButton>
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
            </Flex>
          </Td>
        </Tr>
      ))}
    </Tbody>
  </Table>
);
