import * as React from 'react';
import { Button, Flex } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { TODAS, UIDS, errMsg, useApi, useCorreccionesApi, useMovimientosCorregibles } from '../api';
import type { Doc } from '../api';
import { useListadoMovimientos } from '../components/useListadoMovimientos';
import {
  AmountInput,
  DataTable,
  DateInput,
  FormModal,
  Pager,
  Select,
  TextMultiline,
  ViewModal
} from '../components';

const hoy = () => new Date().toISOString().slice(0, 10);
const fecha = (v?: string) => (v ? new Date(v).toLocaleDateString('es-AR') : '-');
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
  const api = useApi();
  const correccionesApi = useCorreccionesApi();
  const listarMovimientos = useMovimientosCorregibles();
  const { toggleNotification } = useNotification();
  const [page, setPage] = React.useState(1);
  const [movimientos, setMovimientos] = React.useState<Doc[]>([]);
  const [cuentas, setCuentas] = React.useState<Doc[]>([]);

  const [creating, setCreating] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [viewing, setViewing] = React.useState<Doc | null>(null);

  const [corregido, setCorregido] = React.useState('');
  const [type, setType] = React.useState('');
  const [cuenta, setCuenta] = React.useState('');
  const [cuentaFiltro, setCuentaFiltro] = React.useState('');
  const [desde, setDesde] = React.useState('');
  const [hasta, setHasta] = React.useState('');
  const [amount, setAmount] = React.useState('');
  const [date, setDate] = React.useState(hoy());
  const [description, setDescription] = React.useState('');

  const { rows, pageInfo, loading, load } = useListadoMovimientos(correccionesApi, page, { cuenta: cuentaFiltro, desde, hasta });

  React.useEffect(() => {
    Promise.all([api.list(UIDS.cuenta, { pageSize: 200, sort: 'name:ASC' }), listarMovimientos()])
      .then(([c, m]) => {
        setCuentas(c.results);
        setMovimientos(m);
      })
      .catch((e) => toggleNotification({ type: 'danger', message: errMsg(e) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtrar = (set: (v: string) => void) => (v: string) => {
    set(v);
    setPage(1);
  };

  const openForm = () => {
    setCreating(true);
    setError(null);
    setCorregido('');
    setType('');
    setAmount('');
    setDate(hoy());
    setDescription('');
    setCuenta('');
    listarMovimientos().then(setMovimientos).catch(() => undefined);
  };

  const save = async () => {
    if (!cuenta) return setError('Elegí una cuenta');
    setSaving(true);
    setError(null);
    try {
      if (!corregido) throw new Error('Elegí el movimiento a corregir');
      if (!type) throw new Error('Elegí Debe o Haber');
      if (!(Number(amount) > 0)) throw new Error('El monto debe ser mayor a cero');
      if (!date) throw new Error('La fecha es obligatoria');
      await correccionesApi.registrar({
        movimientoCorregido: corregido,
        type,
        cuenta,
        amount: Number(amount),
        date: new Date(`${date}T00:00:00`).toISOString(),
        description: description.trim() || null,
      });
      toggleNotification({ type: 'success', message: 'Rectificación guardada' });
      setCreating(false);
      await load();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const toggleLock = async (doc: Doc) => {
    try {
      await api.update(UIDS.correccion, doc.documentId, { bloqueado: !doc.bloqueado });
      await load();
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    }
  };

  return (
    <Page.Main>
      <Layouts.Header
        title="Rectificaciones"
        subtitle="Alta y consulta de rectificaciones de movimientos"
        primaryAction={
          <Button startIcon={<Plus />} onClick={openForm}>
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
            options={[{ value: TODAS, label: 'Todas' }, ...cuentas.map((c) => ({ value: c.documentId, label: c.name }))]}
          />
          {/* mrando //necesito un max de fecha para "Desde" y "Hasta" por defecto */}
          <DateInput label="Desde" date={desde} setDate={filtrar(setDesde)} required={false} />
          <DateInput label="Hasta" date={hasta} setDate={filtrar(setHasta)} required={false} />
        </Flex>
        {loading ? (
          <Page.Loading />
        ) : (
          <>
            <DataTable
              headers={['Fecha', 'Corrige', 'Tipo', 'Cuenta', 'Monto', 'Usuario', 'Bloqueado']}
              rows={rows.map((doc) => ({
                doc,
                cells: [
                  fecha(doc.date),
                  movLabel(doc.movimientoCorregido),
                  tipo(doc.type),
                  doc.movimiento?.cuenta?.name ?? '-',
                  money(doc.movimiento?.amount),
                  usuario(doc.movimiento?.user),
                  doc.bloqueado ? 'Sí' : 'No',
                ],
              }))}
              onView={setViewing}
              onToggleLock={toggleLock}
            />
            <Pager page={pageInfo} onChange={setPage} />
          </>
        )}
      </Layouts.Content>

      <FormModal
        open={creating}
        title="Nueva rectificación"
        saving={saving}
        error={error}
        onClose={() => setCreating(false)}
        onSubmit={save}
      >
        <Select
          label="Movimiento a Rectificar"
          required
          value={corregido}
          onChange={setCorregido}
          options={movimientos.map((m) => ({ value: m.documentId, label: movLabel(m) }))}
        />
        <Select label="Tipo" required value={type} onChange={setType} options={TIPOS} />
        <Select
          label="Cuenta"
          required
          value={cuenta}
          onChange={setCuenta}
          options={cuentas.map((c) => ({ value: c.documentId, label: c.name }))}
        />
        <AmountInput amount={amount} onChange={setAmount} required />
        <DateInput date={date} setDate={setDate} required/>
        <TextMultiline label="Descripción" value={description} onChange={setDescription} />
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
          ['Bloqueado', viewing?.bloqueado ? 'Sí' : 'No'],
        ]}
      />
    </Page.Main>
  );
};

export default CorreccionesPage;
