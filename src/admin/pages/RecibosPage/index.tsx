import * as React from 'react';
import { Alert, Button, Flex } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { ORDENES, TODAS, UIDS, errMsg, useApi, useMovimientosApi } from '../../api';
import type { Doc, OrdenListado } from '../../api';
import { AmountInput, DateInput, DateTimeInput, DataTable, FormModal, Pager, Select, ViewModal, Text, TextMultiline } from '../../components';
import { useListadoMovimientos } from '../../components/utils/useListadoMovimientos';
import { ahoraLocal, fechaHora as fecha, fechaHoraInput, fechaSiCambio, isoLocal } from '../../components/Date';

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

const RecibosPage = () => {
  const recurso = 'recibos';
  const titulo = 'Recibos';
  const singular = 'Recibo';
  const campos: Campo[] = [{ key: 'nroComprobante', label: 'Nro de comprobante', required: true }];

  const api = useApi();
  const movApi = useMovimientosApi(recurso);
  const { toggleNotification } = useNotification();
  const [page, setPage] = React.useState(1);
  const [cuentas, setCuentas] = React.useState<Doc[]>([]);

  const [editing, setEditing] = React.useState<Doc | 'nuevo' | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [viewing, setViewing] = React.useState<Doc | null>(null);

  const [cuenta, setCuenta] = React.useState('');
  const [cuentaFiltro, setCuentaFiltro] = React.useState('');
  const [desde, setDesde] = React.useState('');
  const [hasta, setHasta] = React.useState('');
  const [orden, setOrden] = React.useState<OrdenListado>('desc');
  const [amount, setAmount] = React.useState('');
  const [date, setDate] = React.useState(ahoraLocal());
  const [description, setDescription] = React.useState('');
  const [extra, setExtra] = React.useState<Record<string, string>>({});

  const { rows, pageInfo, loading, load } = useListadoMovimientos(movApi, page, { cuenta: cuentaFiltro, desde, hasta, orden });

  React.useEffect(() => {
    api.list(UIDS.cuenta, { pageSize: 200, sort: 'name:ASC' })
      .then((c) => setCuentas(c.results))
      .catch((e) => toggleNotification({ type: 'danger', message: errMsg(e) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtrar = (set: (v: string) => void) => (v: string) => {
    set(v);
    setPage(1);
  };

  const openForm = (doc: Doc | 'nuevo') => {
    setEditing(doc);
    setError(null);
    setAmount('');
    setDate(ahoraLocal());
    setDescription('');
    setExtra({});
    setCuenta(doc === 'nuevo' ? '' : doc.movimiento?.cuenta?.documentId ?? '');
    if (doc !== 'nuevo') {
      setDate(fechaHoraInput(doc.movimiento?.date));
      setDescription(doc.description ?? '');
      setExtra({ nroComprobante: doc.nroComprobante ?? '' });
    }
  };

  const save = async () => {
    if (editing && editing !== 'nuevo' && editing.movimiento?.bloqueado) return;
    if (editing === 'nuevo' && !cuenta) return setError('Elegí una cuenta');
    if (!date) return setError('La fecha es obligatoria');
    setSaving(true);
    setError(null);
    try {
      if (editing === 'nuevo') {
        for (const c of campos) {
          if (c.required && !extra[c.key]?.trim()) throw new Error(`${c.label} es obligatorio`);
        }
        if (!(Number(amount) > 0)) throw new Error('El monto debe ser mayor a cero');
        if (!date) throw new Error('La fecha es obligatoria');
        const body: Record<string, unknown> = {
          cuenta,
          amount: Number(amount),
          date: isoLocal(date),
          description: description.trim() || null,
        };
        for (const c of campos) body[c.key] = extra[c.key]?.trim() || null;
        await movApi.registrar(body);
      } else if (editing) {
        if (!extra.nroComprobante?.trim()) throw new Error('Nro de comprobante es obligatorio');
        await movApi.actualizar(editing.documentId, {
          description: description.trim() || null,
          nroComprobante: extra.nroComprobante.trim(),
          ...fechaSiCambio(date, editing.movimiento?.date),
        });
      }
      toggleNotification({ type: 'success', message: `${singular} guardado` });
      setEditing(null);
      await load();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const esNuevo = editing === 'nuevo';
  const bloqueado = !!editing && editing !== 'nuevo' && !!editing.movimiento?.bloqueado;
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
              headers={['Fecha', ...campos.filter((c) => c.kind !== 'multiline').map((c) => c.label), 'Cuenta', 'Monto', 'Usuario']}
              rows={rows.map((doc) => ({
                doc,
                cells: [
                  fecha(doc.movimiento?.date),
                  ...campos.filter((c) => c.kind !== 'multiline').map((c) => valor(doc, c) ?? '-'),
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
        onClose={() => setEditing(null)}
        onSubmit={save}
      >
        {bloqueado && <Alert variant="warning">Este recibo está bloqueado y no puede modificarse.</Alert>}
        {esNuevo ? (
          <>
            {campos.map((c) => (
              <TextMultiline
                key={c.key}
                label={c.label}
                required={c.required}
                value={extra[c.key] ?? ''}
                onChange={(v) => setExtra((x) => ({ ...x, [c.key]: v }))}
              />
            ))}
            <Select
              label="Cuenta"
              required
              value={cuenta}
              onChange={setCuenta}
              options={cuentas.map((c) => ({ value: c.documentId, label: c.name }))}
            />
            <AmountInput amount={amount} onChange={setAmount} required />
            <DateTimeInput date={date} setDate={setDate} required />
            <TextMultiline label='Descripción' value={description} onChange={setDescription} />
          </>
        ) : (
          editing && (
            <>
              <DateTimeInput date={date} setDate={setDate} required disabled={bloqueado} />
              <Text label="Nro de comprobante" required disabled={bloqueado} value={extra.nroComprobante ?? ''}
                onChange={(v) => setExtra((x) => ({ ...x, nroComprobante: v }))} />
              <TextMultiline label="Descripción" disabled={bloqueado} value={description} onChange={setDescription} />
              {datos(editing)
                .filter(([k]) => !['Fecha', 'Nro de comprobante', 'Descripción'].includes(k))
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

export default RecibosPage;
