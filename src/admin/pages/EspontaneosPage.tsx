import * as React from 'react';
import { Alert, Button, Flex } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { TODAS, UIDS, errMsg, useApi, useMovimientosApi } from '../api';
import type { Doc } from '../api';
import { AmountInput, DateInput, DataTable, FormModal, Pager, Select, ViewModal, Text, TextMultiline } from '../components';
import { useListadoMovimientos } from '../components/useListadoMovimientos';

type Campo = {
  key: string;
  label: string;
  kind?: 'text' | 'multiline' | 'grupo';
  required?: boolean;
};

const hoy = () => new Date().toISOString().slice(0, 10);
const fecha = (v?: string) => (v ? new Date(v).toLocaleDateString('es-AR') : '-');
const money = (v: unknown) => `$ ${Number(v ?? 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
const usuario = (u?: Doc) =>
  u ? [u.firstname, u.lastname].filter(Boolean).join(' ') || u.email || '-' : '-';
const valor = (doc: Doc | null | undefined, c: Campo) =>
  c.kind === 'grupo' ? doc?.grupo?.name : doc?.[c.key];

// Página de espontáneos: forma consolidada sin componente wrapper
// Mantiene todas las funcionalidades de alta, vista y cambio de cuenta
const EspontaneosPage = () => {
  const uid = UIDS.espontaneo;
  const recurso = 'espontaneos';
  const titulo = 'Espontaneos';
  const singular = 'Espontáneo';
  const campos: Campo[] = [{ key: 'aportante', label: 'Aportante', kind: 'multiline' }];

  const api = useApi();
  const movApi = useMovimientosApi(recurso);
  const { toggleNotification } = useNotification();
  const [page, setPage] = React.useState(1);
  const [grupos, setGrupos] = React.useState<Doc[]>([]);
  const [cuentas, setCuentas] = React.useState<Doc[]>([]);

  const [editing, setEditing] = React.useState<Doc | 'nuevo' | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [viewing, setViewing] = React.useState<Doc | null>(null);

  const [cuenta, setCuenta] = React.useState('');
  const [cuentaFiltro, setCuentaFiltro] = React.useState('');
  const [desde, setDesde] = React.useState('');
  const [hasta, setHasta] = React.useState('');
  const [amount, setAmount] = React.useState('');
  const [date, setDate] = React.useState(hoy());
  const [description, setDescription] = React.useState('');
  const [extra, setExtra] = React.useState<Record<string, string>>({});

  const tieneGrupo = campos.some((c) => c.kind === 'grupo');
  const { rows, pageInfo, loading, load } = useListadoMovimientos(movApi, page, { cuenta: cuentaFiltro, desde, hasta });

  React.useEffect(() => {
    Promise.all([
      api.list(UIDS.cuenta, { pageSize: 200, sort: 'name:ASC' }),
      tieneGrupo ? api.list(UIDS.grupo, { pageSize: 200, sort: 'name:ASC' }) : Promise.resolve(null),
    ])
      .then(([c, g]) => {
        setCuentas(c.results);
        if (g) setGrupos(g.results);
      })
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
    setDate(hoy());
    setDescription('');
    setExtra({});
    setCuenta(doc === 'nuevo' ? '' : doc.movimiento?.cuenta?.documentId ?? '');
  };

  const save = async () => {
    if (editing && editing !== 'nuevo' && editing.movimiento?.bloqueado) return;
    if (!cuenta) return setError('Elegí una cuenta');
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
          date: new Date(`${date}T00:00:00`).toISOString(),
          description: description.trim() || null,
        };
        for (const c of campos) body[c.key] = extra[c.key]?.trim() || null;
        await movApi.registrar(body);
      } else if (editing && cuenta !== editing.movimiento?.cuenta?.documentId) {
        await api.update(uid, editing.documentId, { 
          movimiento: { ...editing.movimiento, cuenta } 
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
        </Flex>
        {loading ? (
          <Page.Loading />
        ) : (
          <>
            <DataTable
              headers={['Fecha', ...campos.filter((c) => c.kind !== 'multiline').map((c) => c.label), 'Cuenta', 'Monto', 'Usuario', 'Bloqueado']}
              rows={rows.map((doc) => ({
                doc,
                cells: [
                  fecha(doc.movimiento?.date),
                  ...campos.filter((c) => c.kind !== 'multiline').map((c) => valor(doc, c) ?? '-'),
                  doc.movimiento?.cuenta?.name ?? '-',
                  money(doc.movimiento?.amount),
                  usuario(doc.movimiento?.user),
                  doc.movimiento?.bloqueado ? 'Sí' : 'No',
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
        title={esNuevo ? `Nuevo ${singular.toLowerCase()}` : `Editar ${singular.toLowerCase()} (solo cuenta)`}
        saving={saving}
        disabled={bloqueado}
        error={error}
        onClose={() => setEditing(null)}
        onSubmit={save}
      >
        {bloqueado && <Alert variant="warning">Este espontáneo está bloqueado y no puede modificarse.</Alert>}
        {esNuevo ? (
          <>
            {campos.map((c) =>
              c.kind === 'grupo' ? (
                <Select
                  key={c.key}
                  label={c.label}
                  required={c.required}
                  value={extra[c.key] ?? ''}
                  onChange={(v) => setExtra((x) => ({ ...x, [c.key]: v }))}
                  options={grupos.map((g) => ({ value: g.documentId, label: g.name }))}
                />
              ) : (
                <TextMultiline
                  key={c.key}
                  label={c.label}
                  required={c.required}
                  value={extra[c.key] ?? ''}
                  onChange={(v) => setExtra((x) => ({ ...x, [c.key]: v }))}
                />
              )
            )}
            <Select
              label="Cuenta"
              required
              value={cuenta}
              onChange={setCuenta}
              options={cuentas.map((c) => ({ value: c.documentId, label: c.name }))}
            />
            <AmountInput amount={amount} onChange={setAmount} required />
            <DateInput date={date} setDate={setDate} required />
            <TextMultiline label='Descripción' value={description} onChange={setDescription} />
          </>
        ) : (
          editing && (
            <>
              {datos(editing)
                .filter(([k]) => k !== 'Cuenta')
                .map(([k, v]) => (
                  <Text key={k} label={k} disabled value={String(v ?? '-')} onChange={() => undefined} />
                ))}
              <Select
                label="Cuenta"
                required
                value={cuenta}
                onChange={setCuenta}
                disabled={bloqueado}
                options={cuentas.map((c) => ({ value: c.documentId, label: c.name }))}
              />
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
