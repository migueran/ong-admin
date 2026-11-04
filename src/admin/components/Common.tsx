// import * as React from 'react';
// import {
//   Field,
//   Flex,
//   Textarea,
//   TextInput,
// } from '@strapi/design-system';
// import type { AreaValue, Doc, GrupoValue } from '../api';
// import { NUEVO } from '../api';
// import { Select } from './Select';

// const Text = ({
//   label,
//   value,
//   onChange,
//   required,
//   multiline,
//   type,
//   disabled,
// }: {
//   label: string;
//   value: string;
//   onChange: (v: string) => void;
//   required?: boolean;
//   multiline?: boolean;
//   type?: string;
//   disabled?: boolean;
// }) => (
//   <Field.Root width="100%" required={required}>
//     <Field.Label>{label}</Field.Label>
//     {multiline ? (
//       <Textarea disabled={disabled} value={value} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value)} />
//     ) : (
//       <TextInput disabled={disabled} type={type} value={value} onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)} />
//     )}
//   </Field.Root>
// );

// // export const AreaPicker = ({
// //   areas,
// //   value,
// //   onChange,
// // }: {
// //   areas: Doc[];
// //   value: AreaValue;
// //   onChange: (v: AreaValue) => void;
// // }) => (
// //   <Flex direction="column" alignItems="stretch" gap={3}>
// //     <Select
// //       label="Área"
// //       required
// //       value={value.id}
// //       onChange={(id) => onChange({ ...value, id })}
// //       options={[
// //         ...areas.map((a) => ({ value: a.documentId, label: a.name })),
// //         { value: NUEVO, label: '➕ Crear área nueva…' },
// //       ]}
// //     />
// //     {value.id === NUEVO && (
// //       <Flex direction="column" alignItems="stretch" gap={3} paddingLeft={4}>
// //         <Text label="Nombre del área nueva" required value={value.name} onChange={(name) => onChange({ ...value, name })} />
// //         <Text
// //           label="Descripción del área nueva"
// //           multiline
// //           value={value.description}
// //           onChange={(description) => onChange({ ...value, description })}
// //         />
// //       </Flex>
// //     )}
// //   </Flex>
// // );

// // export const GrupoPicker = ({
// //   grupos,
// //   areas,
// //   value,
// //   onChange,
// // }: {
// //   grupos: Doc[];
// //   areas: Doc[];
// //   value: GrupoValue;
// //   onChange: (v: GrupoValue) => void;
// // }) => (
// //   <Flex direction="column" alignItems="stretch" gap={3}>
// //     <Select
// //       label="Grupo"
// //       required
// //       value={value.id}
// //       onChange={(id) => onChange({ ...value, id })}
// //       options={[
// //         ...grupos.map((g) => ({ value: g.documentId, label: g.name })),
// //         { value: NUEVO, label: '➕ Crear grupo nuevo…' },
// //       ]}
// //     />
// //     {value.id === NUEVO && (
// //       <Flex direction="column" alignItems="stretch" gap={3} paddingLeft={4}>
// //         <Text label="Nombre del grupo nuevo" required value={value.name} onChange={(name) => onChange({ ...value, name })} />
// //         <Text
// //           label="Descripción del grupo nuevo"
// //           multiline
// //           value={value.description}
// //           onChange={(description) => onChange({ ...value, description })}
// //         />
// //         <Text
// //           label="Ubicación del grupo nuevo"
// //           multiline
// //           value={value.ubicacion}
// //           onChange={(ubicacion) => onChange({ ...value, ubicacion })}
// //         />
// //         <AreaPicker areas={areas} value={value.area} onChange={(area) => onChange({ ...value, area })} />
// //       </Flex>
// //     )}
// //   </Flex>
// // );
