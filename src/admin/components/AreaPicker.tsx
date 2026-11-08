import {
  Flex,
} from '@strapi/design-system';
import type { AreaValue, Doc, GrupoValue } from '../api';
import { NUEVO } from '../api';
import { Select } from './Select';
import { Text } from './Text';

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
          // multiline
          value={value.description}
          onChange={(description) => onChange({ ...value, description })}
        />
      </Flex>
    )}
  </Flex>
);
