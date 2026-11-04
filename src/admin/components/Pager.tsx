import { Flex, Button, Typography } from '@strapi/design-system';
import type { Page } from '../api';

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