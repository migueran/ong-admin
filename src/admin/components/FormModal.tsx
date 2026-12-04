import * as React from 'react';
import {
  Modal,
  Button,
  Flex,
  Alert,
} from '@strapi/design-system';

export const FormModal = ({
  open,
  title,
  saving,
  error,
  onClose,
  onSubmit,
  disabled,
  children,
}: {
  open: boolean;
  title: string;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) => (
  <Modal.Root open={open} onOpenChange={(o: boolean) => !o && onClose()}>
    <Modal.Content>
      <Modal.Header>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Flex direction="column" alignItems="stretch" gap={4}>
          {error && (
            <Alert variant="danger" closeLabel="Cerrar" onClose={() => undefined}>
              {error}
            </Alert>
          )}
          {children}
        </Flex>
      </Modal.Body>
      <Modal.Footer>
        <Modal.Close>
          <Button variant="tertiary">Cancelar</Button>
        </Modal.Close>
        <Button loading={saving} disabled={disabled} onClick={onSubmit}>
          Guardar
        </Button>
      </Modal.Footer>
    </Modal.Content>
  </Modal.Root>
);