import * as React from 'react';
import { Alert, Button, Flex } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page } from '@strapi/strapi/admin';
import { ORDENES, TODAS, useMovimientosApi } from '../../api';
import type { Doc, OrdenListado } from '../../api';
import {
  AmountInput,
  DateInput,
  DateTimeInput,
  DataTable,
  FormModal,
  Pager,
  Select,
  ViewModal,
  TextMultiline
} from '../../components';
import { useListadoMovimientos } from '../../components/utils/useListadoMovimientos';
import { fechaHora as fecha } from '../../components/Date';
import { useAporteForm } from './utils/useAporteForm';

const money = (v: unknown) =>
    `$ ${Number(v ?? 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;

const usuario = (u?: Doc) =>
  u ? [u.firstname, u.lastname].filter(Boolean).join(' ') || u.email || '-' : '-';

const getViewFields = (doc: Doc | null): [string, React.ReactNode][] => [
  ['Fecha', fecha(doc?.movimiento?.date)],
  ['Grupo', doc?.grupo?.name],
  ['Descripción', doc?.description],
  ['Cuenta', doc?.movimiento?.cuenta?.name],
  ['Monto', money(doc?.movimiento?.amount)],
  ['Saldo', money(doc?.movimiento?.saldo)],
  ['Usuario', usuario(doc?.movimiento?.user)],
  ['Bloqueado', doc?.movimiento?.bloqueado ? 'Sí' : 'No'],
];

const AportesPage = () => {
  const movApi = useMovimientosApi('aportes');
  const [page, setPage] = React.useState(1);
  const [cuentaFiltro, setCuentaFiltro] = React.useState('');
  const [desde, setDesde] = React.useState('');
  const [hasta, setHasta] = React.useState('');
  const [orden, setOrden] = React.useState<OrdenListado>('desc');
  const [viewing, setViewing] = React.useState<Doc | null>(null);

  const { rows, pageInfo, loading, load } = useListadoMovimientos(movApi, page, {
    cuenta: cuentaFiltro,
    desde,
    hasta,
    orden,
  });

  const {
    cuentas,
    grupos,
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
  } = useAporteForm(movApi, load);

  const filtrar = (set: (v: string) => void) => (v: string) => {
    set(v);
    setPage(1);
  };

  const cuentaOptions = cuentas.map((c) => ({ value: c.documentId, label: c.name }));
  const grupoOptions = grupos.map((g) => ({ value: g.documentId, label: g.name }));

  return (
    <Page.Main>
      <Layouts.Header
        title="Aportes"
        subtitle="Alta y modificación de aportes"
        primaryAction={
          <Button startIcon={<Plus />} onClick={() => openForm('nuevo')}>
            Nuevo aporte
          </Button>
        }
      />
      <Layouts.Content>
        <Flex gap={4} alignItems="flex-end" paddingBottom={4}>
          <Select
            label="Cuenta"
            value={cuentaFiltro}
            onChange={filtrar(setCuentaFiltro)}
            options={[{ value: TODAS, label: 'Todas' }, ...cuentaOptions]}
          />
          <DateInput label="Desde" date={desde} setDate={filtrar(setDesde)} required={false} />
          <DateInput label="Hasta" date={hasta} setDate={filtrar(setHasta)} required={false} />
          <Select
            label="Orden"
            value={orden}
            onChange={(v) => {
              setOrden(v === 'asc' ? 'asc' : 'desc');
              setPage(1);
            }}
            options={ORDENES}
          />
        </Flex>
        {loading ? (
          <Page.Loading />
        ) : (
          <>
            <DataTable
              headers={['Fecha', 'Grupo', 'Cuenta', 'Monto', 'Usuario']}
              rows={rows.map((doc) => ({
                doc,
                cells: [
                  fecha(doc.movimiento?.date),
                  doc.grupo?.name ?? '-',
                  doc.movimiento?.cuenta?.name ?? '-',
                  money(doc.movimiento?.amount),
                  usuario(doc.movimiento?.user),
                ],
              }))}
              onView={setViewing}
              onEdit={openForm}
              showLockStatus
              editBlocked
              getLockStatus={(doc) => !!doc.movimiento?.bloqueado}
            />
            <Pager page={pageInfo} onChange={setPage} />
          </>
        )}
      </Layouts.Content>

      <FormModal
        open={editing !== null}
        title={esNuevo ? 'Nuevo aporte' : 'Editar aporte'}
        saving={saving}
        error={error}
        onClose={closeForm}
        onSubmit={save}
        disabled={bloqueado}
      >
        {esNuevo ? (
          <>
            <Select
              label="Grupo"
              required
              value={values.grupoId}
              onChange={(v) => setField('grupoId', v)}
              options={grupoOptions}
            />
            <Select
              label="Cuenta"
              required
              value={values.cuentaId}
              onChange={(v) => setField('cuentaId', v)}
              options={cuentaOptions}
            />
            <AmountInput amount={values.amount} onChange={(v) => setField('amount', v)} required />
            <DateTimeInput date={values.date} setDate={(v) => setField('date', v)} required />
            <TextMultiline
               label='Descripción'
               value={values.description}
               onChange={(v) => setField('description', v)}
            />
          </>
        ) : (
          editing && (
            <>
              {bloqueado && (
                <Alert variant="warning" closeLabel="Cerrar" onClose={() => undefined}>
                  Este aporte está bloqueado y no puede modificarse. Debe crear una rectificación para modificarlo.
                </Alert>
              )}
              <DateTimeInput
                date={values.date}
                setDate={(v) => setField('date', v)}
                required
                disabled={bloqueado}
              />
              <Select
                label="Grupo"
                required
                disabled={bloqueado}
                value={values.grupoId}
                onChange={(v) => setField('grupoId', v)}
                options={grupoOptions}
              />
              <TextMultiline
                label="Descripción"
                disabled={bloqueado}
                value={values.description}
                onChange={(v) => setField('description', v)}
              />
            </>
          )
        )}
      </FormModal>

      <ViewModal
        open={viewing !== null}
        title={`Aporte ${viewing ? fecha(viewing.movimiento?.date) : ''}`}
        onClose={() => setViewing(null)}
        fields={getViewFields(viewing)}
      />
    </Page.Main>
  );
};

export default AportesPage;
