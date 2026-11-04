import * as React from 'react';
import { Button } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { UIDS, errMsg, useApi, useMovimientosApi } from '../api';
import type { Doc, Page as PageInfo } from '../api';
import { AmountInput, DateInput, DataTable, FormModal, Pager, Select, ViewModal, Text, TextMultiline } from './index';

export type Campo = {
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

// Página de ingreso (movimiento HABER): alta, vista y cambio de cuenta; sin baja.
const IngresoPage = ({
  uid,
  recurso,
  titulo,
  singular,
  campos,
}: {
  uid: string;
  recurso: string;
  titulo: string;
  singular: string;
  campos: Campo[];
}) => {
  const api = useApi();
  const movApi = useMovimientosApi(recurso);
  const { toggleNotification } = useNotification();
  const [rows, setRows] = React.useState<Doc[]>([]);
  const [pageInfo, setPageInfo] = React.useState<PageInfo | null>(null);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [grupos, setGrupos] = React.useState<Doc[]>([]);
  const [cuentas, setCuentas] = React.useState<Doc[]>([]);

  const [editing, setEditing] = React.useState<Doc | 'nuevo' | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [viewing, setViewing] = React.useState<Doc | null>(null);

  const [cuenta, setCuenta] = React.useState('');
  const [amount, setAmount] = React.useState('');
  const [date, setDate] = React.useState(hoy());
  const [description, setDescription] = React.useState('');
  const [extra, setExtra] = React.useState<Record<string, string>>({});

  const tieneGrupo = campos.some((c) => c.kind === 'grupo');

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await movApi.list(page);
      setRows(res.results);
      setPageInfo(res.pagination);
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  React.useEffect(() => {
    load();
  }, [load]);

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
        await movApi.cambiarCuenta(editing.documentId, cuenta);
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

  const toggleLock = async (doc: Doc) => {
    try {
      await api.update(uid, doc.documentId, { bloqueado: !doc.bloqueado });
      await load();
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    }
  };

  const esNuevo = editing === 'nuevo';
  const datos = (doc: Doc | null | undefined): [string, React.ReactNode][] => [
    ['Fecha', fecha(doc?.date)],
    ...campos.map((c): [string, React.ReactNode] => [c.label, valor(doc, c)]),
    ['Descripción', doc?.description],
    ['Cuenta', doc?.movimiento?.cuenta?.name],
    ['Monto', money(doc?.movimiento?.amount)],
    ['Saldo', money(doc?.movimiento?.saldo)],
    ['Usuario', usuario(doc?.movimiento?.user)],
    ['Bloqueado', doc?.bloqueado ? 'Sí' : 'No'],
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
        {loading ? (
          <Page.Loading />
        ) : (
          <>
            <DataTable
              headers={['Fecha', ...campos.filter((c) => c.kind !== 'multiline').map((c) => c.label), 'Cuenta', 'Monto', 'Usuario', 'Bloqueado']}
              rows={rows.map((doc) => ({
                doc,
                cells: [
                  fecha(doc.date),
                  ...campos.filter((c) => c.kind !== 'multiline').map((c) => valor(doc, c) ?? '-'),
                  doc.movimiento?.cuenta?.name ?? '-',
                  money(doc.movimiento?.amount),
                  usuario(doc.movimiento?.user),
                  doc.bloqueado ? 'Sí' : 'No',
                ],
              }))}
              onView={setViewing}
              onEdit={openForm}
              onToggleLock={toggleLock}
            />
            <Pager page={pageInfo} onChange={setPage} />
          </>
        )}
      </Layouts.Content>

      <FormModal
        open={editing !== null}
        title={esNuevo ? `Nuevo ${singular.toLowerCase()}` : `Editar ${singular.toLowerCase()} (solo cuenta)`}
        saving={saving}
        error={error}
        onClose={() => setEditing(null)}
        onSubmit={save}
      >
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
                <Text
                  key={c.key}
                  label={c.label}
                  required={c.required}
                  multiline={c.kind === 'multiline'}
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
            {/* <Text label="Descripción" multiline value={description} onChange={setDescription} /> */}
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
                options={cuentas.map((c) => ({ value: c.documentId, label: c.name }))}
              />
            </>
          )
        )}
      </FormModal>

      <ViewModal
        open={viewing !== null}
        title={`${singular} ${viewing ? fecha(viewing.date) : ''}`}
        onClose={() => setViewing(null)}
        fields={datos(viewing)}
      />
    </Page.Main>
  );
};

export default IngresoPage;
