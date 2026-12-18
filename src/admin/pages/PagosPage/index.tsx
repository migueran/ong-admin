import * as React from 'react';
import { Alert, Button, Flex } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { NUEVO, ORDENES, TODAS, UIDS, errMsg, useApi, usePagosApi } from '../../api';
import type { Doc, OrdenListado } from '../../api';
import { AmountInput, ConfirmDelete, DataTable, DateInput, DateTimeInput, FormModal, Pager, Select, Text, TextMultiline, ViewModal } from '../../components';
import { useListadoMovimientos } from '../../components/utils/useListadoMovimientos';
import { ahoraLocal, fechaHora, fechaHoraInput, fechaSiCambio, isoLocal } from '../../components/Date';
const money = (v: unknown) => `$ ${Number(v ?? 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
const usuario = (u?: Doc) =>
  u ? [u.firstname, u.lastname].filter(Boolean).join(' ') || u.email || '-' : '-';

const emptyProveedor = { name: '', cuit: '', domicilio: '', mail: '', phone: '', description: '' };
type ProveedorNuevo = typeof emptyProveedor;

const PagosPage = () => {
  const api = useApi();
  const pagosApi = usePagosApi();
  const { toggleNotification } = useNotification();
  const [page, setPage] = React.useState(1);
  const [proveedores, setProveedores] = React.useState<Doc[]>([]);
  const [cuentas, setCuentas] = React.useState<Doc[]>([]);

  const [editing, setEditing] = React.useState<Doc | 'nuevo' | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [toDelete, setToDelete] = React.useState<Doc | null>(null);
  const [viewing, setViewing] = React.useState<Doc | null>(null);

  const [proveedor, setProveedor] = React.useState('');
  const [nuevoProv, setNuevoProv] = React.useState<ProveedorNuevo>(emptyProveedor);
  const [cuenta, setCuenta] = React.useState('');
  const [cuentaFiltro, setCuentaFiltro] = React.useState('');
  const [desde, setDesde] = React.useState('');
  const [hasta, setHasta] = React.useState('');
  const [orden, setOrden] = React.useState<OrdenListado>('desc');
  const [amount, setAmount] = React.useState('');
  const [date, setDate] = React.useState(ahoraLocal());
  const [nroComprobante, setNroComprobante] = React.useState('');
  const [description, setDescription] = React.useState('');

  const { rows, pageInfo, loading, load } = useListadoMovimientos(pagosApi, page, { cuenta: cuentaFiltro, desde, hasta, orden });

  React.useEffect(() => {
    Promise.all([
      api.list(UIDS.proveedor, { pageSize: 200, sort: 'name:ASC' }),
      api.list(UIDS.cuenta, { pageSize: 200, sort: 'name:ASC' }),
    ])
      .then(([p, c]) => {
        setProveedores(p.results);
        setCuentas(c.results);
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
    setProveedor('');
    setNuevoProv(emptyProveedor);
    setAmount('');
    setDate(ahoraLocal());
    setNroComprobante('');
    setDescription('');
    setCuenta(doc === 'nuevo' ? '' : doc.movimiento?.cuenta?.documentId ?? '');
    if (doc !== 'nuevo') {
      setProveedor(doc.proveedor?.documentId ?? '');
      setDate(fechaHoraInput(doc.movimiento?.date));
      setNroComprobante(doc.nroComprobante ?? '');
      setDescription(doc.description ?? '');
    }
  };

  const setProv = (campo: keyof ProveedorNuevo) => (v: string) => setNuevoProv((p) => ({ ...p, [campo]: v }));

  const save = async () => {
    if (editing && editing !== 'nuevo' && editing.movimiento?.bloqueado) return;
    if (editing === 'nuevo' && !cuenta) return setError('Elegí una cuenta');
    setSaving(true);
    setError(null);
    try {
      if (editing === 'nuevo') {
        if (!proveedor) throw new Error('Elegí un proveedor o creá uno nuevo');
        if (proveedor === NUEVO && !nuevoProv.name.trim()) throw new Error('El nombre del proveedor nuevo es obligatorio');
        if (!(Number(amount) > 0)) throw new Error('El monto debe ser mayor a cero');
        if (!nroComprobante.trim()) throw new Error('El nro de comprobante es obligatorio');
        if (!date) throw new Error('La fecha es obligatoria');
        const body: Record<string, unknown> = {
          cuenta,
          amount: Number(amount),
          date: isoLocal(date),
          nroComprobante: nroComprobante.trim(),
          description: description.trim() || null,
        };
        if (proveedor === NUEVO) {
          body.proveedorNuevo = Object.fromEntries(
            Object.entries(nuevoProv).map(([k, v]) => [k, v.trim() || null])
          );
        } else body.proveedor = proveedor;
        await pagosApi.registrar(body);
        const nuevos = await api.list(UIDS.proveedor, { pageSize: 200, sort: 'name:ASC' });
        setProveedores(nuevos.results);
      } else if (editing) {
        if (!proveedor || proveedor === NUEVO) throw new Error('Elegí un proveedor existente');
        if (!nroComprobante.trim()) throw new Error('El nro de comprobante es obligatorio');
        if (!date) throw new Error('La fecha es obligatoria');
        await pagosApi.actualizar(editing.documentId, {
          proveedor,
          nroComprobante: nroComprobante.trim(),
          description: description.trim() || null,
          ...fechaSiCambio(date, editing.movimiento?.date),
        });
      }
      toggleNotification({ type: 'success', message: 'Pago guardado' });
      setEditing(null);
      await load();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await api.remove(UIDS.pago, toDelete.documentId);
      toggleNotification({ type: 'success', message: 'Pago eliminado' });
      setToDelete(null);
      if (rows.length === 1 && page > 1) setPage(page - 1);
      else await load();
    } catch (e) {
      setToDelete(null);
      toggleNotification({ type: 'danger', message: errMsg(e) });
    }
  };

  const cuentaOptions = cuentas.map((c) => ({ value: c.documentId, label: c.name }));
  const esNuevo = editing === 'nuevo';
  const bloqueado = !!editing && editing !== 'nuevo' && !!editing.movimiento?.bloqueado;
  const proveedorActual = editing && editing !== 'nuevo' ? editing.proveedor : null;
  const proveedorOptions = proveedores.map((p) => ({ value: p.documentId, label: p.name }));
  if (proveedorActual?.documentId && !proveedorOptions.some((p) => p.value === proveedorActual.documentId)) {
    proveedorOptions.push({ value: proveedorActual.documentId, label: proveedorActual.name });
  }

  return (
    <Page.Main>
      <Layouts.Header
        title="Pagos"
        subtitle="Alta, baja y modificación de pagos a proveedores"
        primaryAction={
          <Button startIcon={<Plus />} onClick={() => openForm('nuevo')}>
            Nuevo pago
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
          <Select label="Orden" value={orden} onChange={(v) => { setOrden(v === 'asc' ? 'asc' : 'desc'); setPage(1); }} options={ORDENES} />
        </Flex>
        {loading ? (
          <Page.Loading />
        ) : (
          <>
            <DataTable
              headers={['Fecha', 'Comprobante', 'Proveedor', 'Cuenta', 'Monto', 'Usuario']}
              rows={rows.map((doc) => ({
                doc,
                cells: [
                  fechaHora(doc.movimiento?.date),
                  doc.nroComprobante,
                  doc.proveedor?.name ?? '-',
                  doc.movimiento?.cuenta?.name ?? '-',
                  money(doc.movimiento?.amount),
                  usuario(doc.movimiento?.user),
                ],
              }))}
              onView={setViewing}
              onEdit={openForm}
              onDelete={setToDelete}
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
        title={esNuevo ? 'Nuevo pago' : 'Editar pago'}
        saving={saving}
        disabled={bloqueado}
        error={error}
        onClose={() => setEditing(null)}
        onSubmit={save}
      >
        {bloqueado && <Alert variant="warning">Este pago está bloqueado y no puede modificarse.</Alert>}
        {esNuevo && (
          <>
            <Select
              label="Proveedor"
              required
              value={proveedor}
              onChange={setProveedor}
              options={[
                ...proveedores.map((p) => ({ value: p.documentId, label: p.name })),
                { value: NUEVO, label: '➕ Crear proveedor nuevo…' },
              ]}
            />
            {proveedor === NUEVO && (
              <>
                <Text label="Nombre del proveedor nuevo" required value={nuevoProv.name} onChange={setProv('name')} />
                <Text label="CUIT" value={nuevoProv.cuit} onChange={setProv('cuit')} />
                <Text label="Domicilio" value={nuevoProv.domicilio} onChange={setProv('domicilio')} />
                <Text label="Mail" value={nuevoProv.mail} onChange={setProv('mail')} />
                <Text label="Teléfono" value={nuevoProv.phone} onChange={setProv('phone')} />
                {/* <Text label="Descripción" multiline value={nuevoProv.description} onChange={setProv('description')} /> */}
                <TextMultiline label="Descripción" value={nuevoProv.description} onChange={setProv('description')} />
              </>
            )}
          </>
        )}
        {esNuevo ? (
          <>
            <Select label="Cuenta" required value={cuenta} onChange={setCuenta} options={cuentaOptions} />
            <AmountInput amount={amount} onChange={setAmount} required />
            <DateTimeInput date={date} setDate={setDate} required/>
            <Text label="Nro de comprobante" required value={nroComprobante} onChange={setNroComprobante} />
            <TextMultiline label="Descripción" value={description} onChange={setDescription} />
            {/* <Text label="Descripción" multiline value={description} onChange={setDescription} /> */}
          </>
        ) : (
          editing && (
            <>
              <Select label="Proveedor" required value={proveedor} onChange={setProveedor} disabled={bloqueado}
                options={proveedorOptions} />
              <DateTimeInput date={date} setDate={setDate} required disabled={bloqueado} />
              <Text label="Nro de comprobante" required value={nroComprobante} onChange={setNroComprobante} disabled={bloqueado} />
              <TextMultiline label="Descripción" value={description} onChange={setDescription} disabled={bloqueado} />
              <Text label="Cuenta" disabled value={editing.movimiento?.cuenta?.name ?? '-'} onChange={() => undefined} />
              <Text label="Monto" disabled value={money(editing.movimiento?.amount)} onChange={() => undefined} />
              <Text label="Saldo" disabled value={money(editing.movimiento?.saldo)} onChange={() => undefined} />
              <Text label="Usuario" disabled value={usuario(editing.movimiento?.user)} onChange={() => undefined} />
            </>
          )
        )}
      </FormModal>

      <ViewModal
        open={viewing !== null}
        title={`Pago ${viewing?.nroComprobante ?? ''}`}
        onClose={() => setViewing(null)}
        fields={[
          ['Fecha', fechaHora(viewing?.movimiento?.date)],
          ['Comprobante', viewing?.nroComprobante],
          ['Proveedor', viewing?.proveedor?.name],
          ['Cuenta', viewing?.movimiento?.cuenta?.name],
          ['Monto', money(viewing?.movimiento?.amount)],
          ['Saldo', money(viewing?.movimiento?.saldo)],
          ['Usuario', usuario(viewing?.movimiento?.user)],
          ['Descripción', viewing?.description],
          ['Bloqueado', viewing?.movimiento?.bloqueado ? 'Sí' : 'No'],
        ]}
      />

      <ConfirmDelete
        open={toDelete !== null}
        message={`¿Eliminar el pago "${toDelete?.nroComprobante ?? ''}" y su movimiento?`}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </Page.Main>
  );
};

export default PagosPage;
