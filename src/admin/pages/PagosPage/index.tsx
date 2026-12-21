import * as React from 'react';
import { Alert, Button, Flex } from '@strapi/design-system';
import { Plus } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { NUEVO, ORDENES, TODAS, UIDS, errMsg, useApi, usePagosApi } from '../../api';
import type { Doc, OrdenListado } from '../../api';
import { AmountInput, ConfirmDelete, DataTable, DateInput, DateTimeInput, FormModal, Pager, Select, Text, TextMultiline, ViewModal } from '../../components';
import { useListadoMovimientos } from '../../components/utils/useListadoMovimientos';
import { fechaHora } from '../../components/Date';
import { usePagoForm } from './utils/usePagoForm';
const money = (v: unknown) => `$ ${Number(v ?? 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
const usuario = (u?: Doc) =>
  u ? [u.firstname, u.lastname].filter(Boolean).join(' ') || u.email || '-' : '-';

const PagosPage = () => {
  const api = useApi();
  const pagosApi = usePagosApi();
  const { toggleNotification } = useNotification();
  const [page, setPage] = React.useState(1);
  const [toDelete, setToDelete] = React.useState<Doc | null>(null);
  const [viewing, setViewing] = React.useState<Doc | null>(null);
  const [cuentaFiltro, setCuentaFiltro] = React.useState('');
  const [desde, setDesde] = React.useState('');
  const [hasta, setHasta] = React.useState('');
  const [orden, setOrden] = React.useState<OrdenListado>('desc');

  const { rows, pageInfo, loading, load } = useListadoMovimientos(pagosApi, page, { cuenta: cuentaFiltro, desde, hasta, orden });
  const {
    proveedores,
    cuentas,
    editing,
    esNuevo,
    bloqueado,
    values,
    setField,
    setProveedorField,
    saving,
    error,
    openForm,
    closeForm,
    save,
  } = usePagoForm(pagosApi, load);

  const filtrar = (set: (v: string) => void) => (v: string) => {
    set(v);
    setPage(1);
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
        onClose={closeForm}
        onSubmit={save}
      >
        {bloqueado && <Alert variant="warning">Este pago está bloqueado y no puede modificarse.</Alert>}
        {esNuevo && (
          <>
            <Select
              label="Proveedor"
              required
              value={values.proveedorId}
              onChange={(v) => setField('proveedorId', v)}
              options={[
                ...proveedores.map((p) => ({ value: p.documentId, label: p.name })),
                { value: NUEVO, label: '➕ Crear proveedor nuevo…' },
              ]}
            />
            {values.proveedorId === NUEVO && (
              <>
                <Text label="Nombre del proveedor nuevo" required value={values.nuevoProveedor.name} onChange={(v) => setProveedorField('name', v)} />
                <Text label="CUIT" value={values.nuevoProveedor.cuit} onChange={(v) => setProveedorField('cuit', v)} />
                <Text label="Domicilio" value={values.nuevoProveedor.domicilio} onChange={(v) => setProveedorField('domicilio', v)} />
                <Text label="Mail" value={values.nuevoProveedor.mail} onChange={(v) => setProveedorField('mail', v)} />
                <Text label="Teléfono" value={values.nuevoProveedor.phone} onChange={(v) => setProveedorField('phone', v)} />
                {/* <Text label="Descripción" multiline value={values.nuevoProveedor.description} onChange={(v) => setProveedorField('description', v)} /> */}
                <TextMultiline label="Descripción" value={values.nuevoProveedor.description} onChange={(v) => setProveedorField('description', v)} />
              </>
            )}
          </>
        )}
        {esNuevo ? (
          <>
            <Select label="Cuenta" required value={values.cuentaId} onChange={(v) => setField('cuentaId', v)} options={cuentaOptions} />
            <AmountInput amount={values.amount} onChange={(v) => setField('amount', v)} required />
            <DateTimeInput date={values.date} setDate={(v) => setField('date', v)} required/>
            <Text label="Nro de comprobante" required value={values.nroComprobante} onChange={(v) => setField('nroComprobante', v)} />
            <TextMultiline label="Descripción" value={values.description} onChange={(v) => setField('description', v)} />
            {/* <Text label="Descripción" multiline value={description} onChange={setDescription} /> */}
          </>
        ) : (
          editing && (
            <>
              <Select label="Proveedor" required value={values.proveedorId} onChange={(v) => setField('proveedorId', v)} disabled={bloqueado}
                options={proveedorOptions} />
              <DateTimeInput date={values.date} setDate={(v) => setField('date', v)} required disabled={bloqueado} />
              <Text label="Nro de comprobante" required value={values.nroComprobante} onChange={(v) => setField('nroComprobante', v)} disabled={bloqueado} />
              <TextMultiline label="Descripción" value={values.description} onChange={(v) => setField('description', v)} disabled={bloqueado} />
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
