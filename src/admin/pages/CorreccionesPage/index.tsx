import * as React from 'react';
import { Button, Flex } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page } from '@strapi/strapi/admin';
import { ORDENES, TODAS, useCorreccionesApi, useMovimientosCorregibles } from '../../api';
import type { Doc, OrdenListado } from '../../api';
import { useListadoMovimientos } from '../../components/utils/useListadoMovimientos';
import {
  AmountInput,
  DataTable,
  DateInput,
  DateTimeInput,
  FormModal,
  Pager,
  Select,
  TextMultiline,
  ViewModal
} from '../../components';

import { fechaHora as fecha } from '../../components/Date';
import { useCorreccionForm } from './utils/useCorreccionForm';
const money = (v: unknown) => `$ ${Number(v ?? 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
const usuario = (u?: Doc) =>
  u ? [u.firstname, u.lastname].filter(Boolean).join(' ') || u.email || '-' : '-';
const tipo = (t?: string) => (t === 'DEBE' ? 'Debe' : t === 'HABER' ? 'Haber' : '-');
const movLabel = (m?: Doc) =>
  m ? `${fecha(m.date)} · ${m.cuenta?.name ?? '-'} · ${tipo(m.type)} ${money(m.amount)}` : '-';

const TIPOS = [
  { value: 'DEBE', label: 'Debe' },
  { value: 'HABER', label: 'Haber' },
];

const CorreccionesPage = () => {
  const correccionesApi = useCorreccionesApi();
  const listarMovimientos = useMovimientosCorregibles();
  const [page, setPage] = React.useState(1);
  const [viewing, setViewing] = React.useState<Doc | null>(null);
  const [cuentaFiltro, setCuentaFiltro] = React.useState('');
  const [desde, setDesde] = React.useState('');
  const [hasta, setHasta] = React.useState('');
  const [orden, setOrden] = React.useState<OrdenListado>('desc');

  const { rows, pageInfo, loading, load } = useListadoMovimientos(correccionesApi, page, { cuenta: cuentaFiltro, desde, hasta, orden });
  const form = useCorreccionForm(correccionesApi, listarMovimientos, load);

  const filtrar = (set: (v: string) => void) => (v: string) => {
    set(v);
    setPage(1);
  };

  return (
    <Page.Main>
      <Layouts.Header
        title="Rectificaciones"
        subtitle="Alta y consulta de rectificaciones de movimientos"
        primaryAction={
          <Button startIcon={<Plus />} onClick={form.openForm}>
            Nueva rectificación
          </Button>
        }
      />
      <Layouts.Content>
        <Flex gap={4} alignItems="flex-end" paddingBottom={4}>
          <Select
            label="Cuenta"
            value={cuentaFiltro}
            onChange={filtrar(setCuentaFiltro)}
            options={[{ value: TODAS, label: 'Todas' }, ...form.cuentas.map((c) => ({ value: c.documentId, label: c.name }))]}
          />
          {/* mrando //necesito un max de fecha para "Desde" y "Hasta" por defecto */}
          <DateInput label="Desde" date={desde} setDate={filtrar(setDesde)} required={false} />
          <DateInput label="Hasta" date={hasta} setDate={filtrar(setHasta)} required={false} />
          <Select label="Orden" value={orden} onChange={(v) => { setOrden(v === 'asc' ? 'asc' : 'desc'); setPage(1); }} options={ORDENES} />
        </Flex>
        {loading ? (
          <Page.Loading />
        ) : (
          <>
            <DataTable
              headers={['Fecha', 'Corrige', 'Tipo', 'Cuenta', 'Monto', 'Usuario']}
              rows={rows.map((doc) => ({
                doc,
                cells: [
                  fecha(doc.date),
                  movLabel(doc.movimientoCorregido),
                  tipo(doc.type),
                  doc.movimiento?.cuenta?.name ?? '-',
                  money(doc.movimiento?.amount),
                  usuario(doc.movimiento?.user),
                ],
              }))}
              onView={setViewing}
              getLockStatus={(doc) => !!doc.movimiento?.bloqueado}
              showLockStatus
            />
            <Pager page={pageInfo} onChange={setPage} />
          </>
        )}
      </Layouts.Content>

      <FormModal
        open={form.creating}
        title="Nueva rectificación"
        saving={form.saving}
        error={form.error}
        onClose={form.closeForm}
        onSubmit={form.save}
      >
        <Select
          label="Movimiento a Rectificar"
          required
          value={form.values.corregido}
          onChange={(value: string) => form.setField('corregido', value)}
          options={form.movimientos.map((m) => ({ value: m.documentId, label: movLabel(m) }))}
        />
        <Select label="Tipo" required value={form.values.type} onChange={(value: string) => form.setField('type', value)} options={TIPOS} />
        <Select
          label="Cuenta"
          required
          value={form.values.cuenta}
          onChange={(value: string) => form.setField('cuenta', value)}
          options={form.cuentas.map((c) => ({ value: c.documentId, label: c.name }))}
        />
        <AmountInput amount={form.values.amount} onChange={(value: string) => form.setField('amount', value)} required />
        <DateTimeInput date={form.values.date} setDate={(value: string) => form.setField('date', value)} required/>
        <TextMultiline label="Descripción" value={form.values.description} onChange={(value: string) => form.setField('description', value)} />
      </FormModal>

      <ViewModal
        open={viewing !== null}
        title="rectificación"
        onClose={() => setViewing(null)}
        fields={[
          ['Fecha', fecha(viewing?.date)],
          ['Movimiento rectificado', movLabel(viewing?.movimientoCorregido)],
          ['Tipo', tipo(viewing?.type)],
          ['Cuenta', viewing?.movimiento?.cuenta?.name],
          ['Monto', money(viewing?.movimiento?.amount)],
          ['Moneda', 'ARS'],
          ['Saldo', money(viewing?.movimiento?.saldo)],
          ['Usuario', usuario(viewing?.movimiento?.user)],
          ['Descripción', viewing?.description],
          ['Bloqueado', viewing?.movimiento?.bloqueado ? 'Sí' : 'No'],
        ]}
      />
    </Page.Main>
  );
};

export default CorreccionesPage;
