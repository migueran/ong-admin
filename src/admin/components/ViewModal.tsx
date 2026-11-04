import * as React from 'react';
import { Modal, Flex, Typography, Button } from '@strapi/design-system';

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
              <Typography>
                {
                  value === null || value === undefined || value === '' ?
                  '-' :
                  value
                }
              </Typography>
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