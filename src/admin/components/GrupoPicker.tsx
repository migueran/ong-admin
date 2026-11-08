import { Flex } from '@strapi/design-system';
import type { Doc, GrupoValue } from '../api';
import { NUEVO } from '../api';
import { Select } from './Select';
import { AreaPicker } from './AreaPicker';
import { Text } from './Text';
import { TextMultiline } from './TextMultiline';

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
        <TextMultiline
          label="Descripción del grupo nuevo"
          // multiline
          value={value.description}
          onChange={(description) => onChange({ ...value, description })}
        />
        <Text
          label="Ubicación del grupo nuevo"
          // multiline
          value={value.ubicacion}
          onChange={(ubicacion) => onChange({ ...value, ubicacion })}
        />
        <AreaPicker areas={areas} value={value.area} onChange={(area) => onChange({ ...value, area })} />
      </Flex>
    )}
  </Flex>
);