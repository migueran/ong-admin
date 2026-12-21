import * as React from 'react';
import { Alert, Button, Flex } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page } from '@strapi/strapi/admin';
import { ORDENES, TODAS, useMovimientosApi } from '../../api';
import type { Doc, OrdenListado } from '../../api';
import { AmountInput, DateInput, DateTimeInput, DataTable, FormModal, Pager, Select, ViewModal, Text, TextMultiline } from '../../components';
import { useListadoMovimientos } from '../../components/utils/useListadoMovimientos';
import { fechaHora as fecha } from '../../components/Date';
import { useEspontaneoForm } from './utils/useEspontaneoForm';

type Campo = {
  key: string;
  label: string;
  kind?: 'text' | 'multiline';
  required?: boolean;
};

const money = (v: unknown) => `$ ${Number(v ?? 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
const usuario = (u?: Doc) =>
  u ? [u.firstname, u.lastname].filter(Boolean).join(' ') || u.email || '-' : '-';
const valor = (doc: Doc | null | undefined, c: Campo) => doc?.[c.key];

const EspontaneosPage = () => {
  const recurso = 'espontaneos';
  const titulo = 'Espontaneos';
  const singular = 'Espontáneo';
  const campos: Campo[] = [{ key: 'aportante', label: 'Aportante', kind: 'multiline' }];

  const movApi = useMovimientosApi(recurso);
  const [page, setPage] = React.useState(1);
  const [viewing, setViewing] = React.useState<Doc | null>(null);
  const [cuentaFiltro, setCuentaFiltro] = React.useState('');
  const [desde, setDesde] = React.useState('');
  const [hasta, setHasta] = React.useState('');
  const [orden, setOrden] = React.useState<OrdenListado>('desc');

  const { rows, pageInfo, loading, load } = useListadoMovimientos(movApi, page, { cuenta: cuentaFiltro, desde, hasta, orden });
  const {
    cuentas,
    editing,
    esNuevo,
    bloqueado,
    values,
    setField,
    saving,
    error,
    openForm,
    closeForm,
    save,
  } = useEspontaneoForm(movApi, load);

  const filtrar = (set: (v: string) => void) => (v: string) => {
    set(v);
    setPage(1);
  };

  const datos = (doc: Doc | null | undefined): [string, React.ReactNode][] => [
    ['Fecha', fecha(doc?.movimiento?.date)],
    ...campos.map((c): [string, React.ReactNode] => [c.label, valor(doc, c)]),
    ['Descripción', doc?.description],
    ['Cuenta', doc?.movimiento?.cuenta?.name],
    ['Monto', money(doc?.movimiento?.amount)],
    ['Saldo', money(doc?.movimiento?.saldo)],
    ['Usuario', usuario(doc?.movimiento?.user)],
    ['Bloqueado', doc?.movimiento?.bloqueado ? 'Sí' : 'No'],
  ];

  return (
    <Page.Main>
      <Layouts.Header
        title={titulo}
        subtitle={`Alta y modificación de ${titulo.toLowerCase()}`}
        primaryAction={
          <Button startIcon={<Plus />} onClick={() => openForm('nuevo')}>
            Nuevo {singular.toLowerCase()}
          </Button>
        }
      />
      <Layouts.Content>
        <Flex gap={4} alignItems="flex-end" paddingBottom={4}>
          <Select
            label="Cuenta"
            value={cuentaFiltro}
            onChange={filtrar(setCuentaFiltro)}
            options={[{ value: TODAS, label: 'Todas' }, ...cuentas.map((c) => ({ value: c.documentId, label: c.name }))]}
          />
          <DateInput label="Desde" date={desde} setDate={filtrar(setDesde)} required={false} />
          <DateInput label="Hasta" date={hasta} setDate={filtrar(setHasta)} required={false} />
          <Select label="Orden" value={orden} onChange={(v) => { setOrden(v === 'asc' ? 'asc' : 'desc'); setPage(1); }} options={ORDENES} />
        </Flex>
        {loading ? (
          <Page.Loading />
        ) : (
          <>
            <DataTable
              headers={['Fecha', ...campos.map((c) => c.label), 'Cuenta', 'Monto', 'Usuario']}
              rows={rows.map((doc) => ({
                doc,
                cells: [
                  fecha(doc.movimiento?.date),
                  ...campos.map((c) => valor(doc, c) ?? '-'),
                  doc.movimiento?.cuenta?.name ?? '-',
                  money(doc.movimiento?.amount),
                  usuario(doc.movimiento?.user),
                ],
              }))}
              onView={setViewing}
              onEdit={openForm}
              getLockStatus={(doc) => !!doc.movimiento?.bloqueado}
              showLockStatus
              editBlocked
            />
            <Pager page={pageInfo} onChange={setPage} />
          </>
        )}
      </Layouts.Content>

      <FormModal
        open={editing !== null}
        title={esNuevo ? `Nuevo ${singular.toLowerCase()}` : `Editar ${singular.toLowerCase()}`}
        saving={saving}
        disabled={bloqueado}
        error={error}
        onClose={closeForm}
        onSubmit={save}
      >
        {bloqueado && <Alert variant="warning">Este espontáneo está bloqueado y no puede modificarse.</Alert>}
        {esNuevo ? (
          <>
            {campos.map((c) => (
                <TextMultiline
                  key={c.key}
                  label={c.label}
                  required={c.required}
                  value={c.key === 'aportante' ? values.aportante : ''}
                  onChange={(v) => setField('aportante', v)}
                />
              ))}
            <Select
              label="Cuenta"
              required
              value={values.cuentaId}
              onChange={(v) => setField('cuentaId', v)}
              options={cuentas.map((c) => ({ value: c.documentId, label: c.name }))}
            />
            <AmountInput amount={values.amount} onChange={(v) => setField('amount', v)} required />
            <DateTimeInput date={values.date} setDate={(v) => setField('date', v)} required />
            <TextMultiline label='Descripción' value={values.description} onChange={(v) => setField('description', v)} />
          </>
        ) : (
          editing && (
            <>
              <DateTimeInput date={values.date} setDate={(v) => setField('date', v)} required disabled={bloqueado} />
              <TextMultiline label="Aportante" disabled={bloqueado} value={values.aportante} onChange={(v) => setField('aportante', v)} />
              <TextMultiline label="Descripción" disabled={bloqueado} value={values.description} onChange={(v) => setField('description', v)} />
              {datos(editing)
                .filter(([k]) => !['Fecha', 'Aportante', 'Descripción'].includes(k))
                .map(([k, v]) => (
                  <Text key={k} label={k} disabled value={String(v ?? '-')} onChange={() => undefined} />
                ))}
            </>
          )
        )}
      </FormModal>

      <ViewModal
        open={viewing !== null}
        title={`${singular} ${viewing ? fecha(viewing.movimiento?.date) : ''}`}
        onClose={() => setViewing(null)}
        fields={datos(viewing)}
      />
    </Page.Main>
  );
};

export default EspontaneosPage;
