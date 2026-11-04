import {
  Button,
  Dialog,
} from '@strapi/design-system';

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