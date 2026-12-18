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

type Campo = {
  key: string;
  label: string;
  kind?: 'text' | 'multiline' | 'grupo';
  required?: boolean;
};

const money = (v: unknown) =>
    `$ ${Number(v ?? 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;

const usuario = (u?: Doc) =>
  u ? [u.firstname, u.lastname].filter(Boolean).join(' ') || u.email || '-' : '-';
// const valor = (doc: Doc | null | undefined, c: Campo) =>
//   c.kind === 'grupo' ? doc?.grupo?.name : doc?.[c.key];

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

  // const recurso = 'aportes';
  // const titulo = 'Aportes';
  // const singular = 'Aporte';
  const campos: Campo[] = [{ key: 'grupo', label: 'Grupo', kind: 'grupo', required: true }];

  // const api = useApi();
  // const movApi = useMovimientosApi(recurso);
  // const { toggleNotification } = useNotification();
//   const [page, setPage] = React.useState(1);
  // const [grupos, setGrupos] = React.useState<Doc[]>([]);
  // const [cuentas, setCuentas] = React.useState<Doc[]>([]);

  // const [editing, setEditing] = React.useState<Doc | 'nuevo' | null>(null);
  // const [saving, setSaving] = React.useState(false);
  // const [error, setError] = React.useState<string | null>(null);
  // const [viewing, setViewing] = React.useState<Doc | null>(null);

  // const [cuenta, setCuenta] = React.useState('');
  // // const [cuentaFiltro, setCuentaFiltro] = React.useState('');
  // // const [desde, setDesde] = React.useState('');
  // // const [hasta, setHasta] = React.useState('');
  // // const [orden, setOrden] = React.useState<OrdenListado>('desc');
  // const [amount, setAmount] = React.useState('');
  // const [date, setDate] = React.useState(ahoraLocal());
  // const [description, setDescription] = React.useState('');
  // const [extra, setExtra] = React.useState<Record<string, string>>({});

  // const tieneGrupo = campos.some((c) => c.kind === 'grupo');
  // const { rows, pageInfo, loading, load } = useListadoMovimientos(movApi, page, { cuenta: cuentaFiltro, desde, hasta, orden });

  // React.useEffect(() => {
  //   Promise.all([
  //     api.list(UIDS.cuenta, { pageSize: 200, sort: 'name:ASC' }),
  //     tieneGrupo ? api.list(UIDS.grupo, { pageSize: 200, sort: 'name:ASC' }) : Promise.resolve(null),
  //   ])
  //     .then(([c, g]) => {
  //       setCuentas(c.results);
  //       if (g) setGrupos(g.results);
  //     })
  //     .catch((e) => toggleNotification({ type: 'danger', message: errMsg(e) }));
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, []);

  // const filtrar = (set: (v: string) => void) => (v: string) => {
  //   set(v);
  //   setPage(1);
  // };

  // const openForm = (doc: Doc | 'nuevo') => {
  //   setEditing(doc);
  //   setError(null);
  //   setAmount('');
  //   setDate(ahoraLocal());
  //   setDescription('');
  //   setExtra({});
  //   setCuenta(doc === 'nuevo' ? '' : doc.movimiento?.cuenta?.documentId ?? '');
  //   if (doc !== 'nuevo') {
  //     setDate(fechaHoraInput(doc.movimiento?.date));
  //     setDescription(doc.description ?? '');
  //     setExtra({ grupo: doc.grupo?.documentId ?? '' });
  //   }
  // };

  // const save = async () => {
  //   if (editing && editing !== 'nuevo' && editing.movimiento?.bloqueado) return;
  //   if (editing === 'nuevo' && !cuenta) return setError('Elegí una cuenta');
  //   if (editing && editing !== 'nuevo') {
  //     if (!extra.grupo) return setError('grupo es obligatorio');
  //     if (!date) return setError('La fecha es obligatoria');
  //   }
  //   setSaving(true);
  //   setError(null);
  //   try {
  //     if (editing === 'nuevo') {
  //       for (const c of campos) {
  //         if (c.required && !extra[c.key]?.trim()) throw new Error(`${c.label} es obligatorio`);
  //       }
  //       if (!(Number(amount) > 0)) throw new Error('El monto debe ser mayor a cero');
  //       if (!date) throw new Error('La fecha es obligatoria');
  //       const body: Record<string, unknown> = {
  //         cuenta,
  //         amount: Number(amount),
  //         date: isoLocal(date),
  //         description: description.trim() || null,
  //       };
  //       for (const c of campos) body[c.key] = extra[c.key]?.trim() || null;
  //       await movApi.registrar(body);
  //     } else if (editing) {
  //       await movApi.actualizar(editing.documentId, {
  //         description: description.trim() || null,
  //         grupo: extra.grupo,
  //         ...fechaSiCambio(date, editing.movimiento?.date),
  //       });
  //     }
  //     toggleNotification({ type: 'success', message: `${singular} guardado` });
  //     setEditing(null);
  //     await load();
  //   } catch (e) {
  //     setError(errMsg(e));
  //   } finally {
  //     setSaving(false);
  //   }
  // };

  // const esNuevo = editing === 'nuevo';
  // const bloqueado = !!editing && editing !== 'nuevo' && !!editing.movimiento?.bloqueado;
  // const datos = (doc: Doc | null | undefined): [string, React.ReactNode][] => [
  //   ['Fecha', fecha(doc?.movimiento?.date)],
  //   ...campos.map((c): [string, React.ReactNode] => [c.label, valor(doc, c)]),
  //   ['Descripción', doc?.description],
  //   ['Cuenta', doc?.movimiento?.cuenta?.name],
  //   ['Monto', money(doc?.movimiento?.amount)],
  //   ['Saldo', money(doc?.movimiento?.saldo)],
  //   ['Usuario', usuario(doc?.movimiento?.user)],
  //   ['Bloqueado', doc?.movimiento?.bloqueado ? 'Sí' : 'No'],
  // ];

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
