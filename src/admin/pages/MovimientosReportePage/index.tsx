import * as React from 'react';
import { Button, Flex, IconButton, Table, Tbody, Td, Th, Thead, Tr, Typography } from '@strapi/design-system';
import { ChevronDown, ChevronUp, Download, Eye } from '@strapi/icons';
import { Layouts, Page, useNotification } from '@strapi/strapi/admin';
import { ORDENES, UIDS, errMsg, useApi, useReporteMovimientosApi } from '../../api';
import type { Doc, OrdenListado, Page as PageInfo } from '../../api';
import { fechaHora as fecha } from '../../components/Date';
import { DateInput, Pager, Select, ViewModal, TextMultiline } from '../../components';
import { LockStatus } from '../../components/data-table/LockStatus';

const money = (v: unknown) =>
  v === null || v === undefined ? '' : `$ ${Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
const usuario = (u?: Doc) =>
  u ? [u.firstname, u.lastname].filter(Boolean).join(' ') || u.email || '-' : '-';

// Datos propios del documento asociado, según su origen.
const datosDetalle = (m: Doc): [string, React.ReactNode][] => {
  const d = m.detalle;
  if (!d) return [];
  const comunes: [string, React.ReactNode][] = [
    ['Fecha del documento', fecha(m.origen === 'Corrección' ? d.date : m.date)],
    ['Descripción', d.description],
    ['Bloqueado', m.bloqueado ? 'Sí' : 'No'],
  ];
  switch (m.origen) {
    case 'Pago':
      return [['Comprobante', d.nroComprobante], ['Proveedor', d.proveedor?.name], ...comunes];
    case 'Recibo':
      return [['Comprobante', d.nroComprobante], ...comunes];
    case 'Aporte':
      return [['Grupo', d.grupo?.name], ...comunes];
    case 'Espontáneo':
      return [['Aportante', d.aportante], ...comunes];
    case 'Corrección': {
      const c = d.movimientoCorregido;
      return [
        ['Corrige', c ? `${fecha(c.date)} · ${c.cuenta?.name ?? '-'} · ${c.type} ${money(c.amount)}` : '-'],
        ['Tipo', d.type],
        ...comunes,
      ];
    }
    default:
      return comunes;
  }
};

const datosMovimiento = (m: Doc | null): [string, React.ReactNode][] => [
  ['Tipo', m?.origen],
  ['Fecha', fecha(m?.date)],
  ['Cuenta', m?.cuenta?.name],
  ['Usuario', usuario(m?.user)],
  ['Movimiento', m?.type === 'DEBE' ? 'Debe' : 'Haber'],
  ['Monto', money(m?.amount)],
  ['Moneda', m?.currency],
  ['Saldo', money(m?.saldo)],
  ['Movimiento bloqueado', m?.bloqueado ? 'Sí' : 'No'],
  ...(m ? datosDetalle(m) : []),
];

const TODAS = '__todas__';

const HEADERS = ['', 'Tipo', 'Fecha', 'Cuenta', 'Usuario', 'Debe', 'Haber', 'Saldo', 'Acciones'];

const MovimientosReportePage = () => {
  const api = useApi();
  const reporte = useReporteMovimientosApi();
  const { toggleNotification } = useNotification();
  const [rows, setRows] = React.useState<Doc[]>([]);
  const [pageInfo, setPageInfo] = React.useState<PageInfo | null>(null);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [cuentas, setCuentas] = React.useState<Doc[]>([]);
  const [cuenta, setCuenta] = React.useState('');
  const [desde, setDesde] = React.useState('');
  const [hasta, setHasta] = React.useState('');
  const [orden, setOrden] = React.useState<OrdenListado>('desc');
  const [expandido, setExpandido] = React.useState<Set<string>>(new Set());
  const [viewing, setViewing] = React.useState<Doc | null>(null);
  const [exporting, setExporting] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await reporte.list({ cuenta: cuenta === TODAS ? '' : cuenta, desde, hasta, orden }, page);
      setRows(res.results);
      setPageInfo(res.pagination);
      setExpandido(new Set());
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, cuenta, desde, hasta, orden]);

  React.useEffect(() => {
    load();
  }, [load]);

  React.useEffect(() => {
    api
      .list(UIDS.cuenta, { pageSize: 200, sort: 'name:ASC' })
      .then((c) => setCuentas(c.results))
      .catch((e) => toggleNotification({ type: 'danger', message: errMsg(e) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtrar = (set: (v: string) => void) => (v: string) => {
    set(v);
    setPage(1);
  };

  const exportar = async () => {
    setExporting(true);
    try {
      const blob = await reporte.exportar({ cuenta: cuenta === TODAS ? '' : cuenta, desde, hasta, orden });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'movimientos.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toggleNotification({ type: 'danger', message: errMsg(e) });
    } finally {
      setExporting(false);
    }
  };

  const toggle = (id: string) =>
    setExpandido((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <Page.Main>
      <Layouts.Header
        title="Movimientos"
        subtitle="Reporte de todos los movimientos"
        primaryAction={
          <Button startIcon={<Download />} loading={exporting} onClick={exportar}>
            Exportar a Excel
          </Button>
        }
      />
      <Layouts.Content>
        <Flex gap={4} alignItems="flex-end" paddingBottom={4}>
          <Select
            label="Cuenta"
            value={cuenta}
            onChange={filtrar(setCuenta)}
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
            <Table colCount={HEADERS.length} rowCount={rows.length}>
              <Thead>
                <Tr>
                  {HEADERS.map((h, i) => (
                    <Th key={i}>
                      <Typography variant="sigma">{h}</Typography>
                    </Th>
                  ))}
                </Tr>
              </Thead>
              <Tbody>
                {rows.map((m) => {
                  const abierto = expandido.has(m.documentId);
                  const detalle = datosDetalle(m).filter(([label]) => label !== 'Bloqueado');
                  return (
                    <React.Fragment key={m.documentId}>
                      <Tr>
                        <Td>
                          <IconButton label={abierto ? 'Contraer' : 'Expandir'} onClick={() => toggle(m.documentId)}>
                            {abierto ? <ChevronUp /> : <ChevronDown />}
                          </IconButton>
                        </Td>
                        <Td><Typography>{m.origen}</Typography></Td>
                        <Td><Typography>{fecha(m.date)}</Typography></Td>
                        <Td><Typography>{m.cuenta?.name ?? '-'}</Typography></Td>
                        <Td><Typography>{usuario(m.user)}</Typography></Td>
                        <Td><Typography>{money(m.debe)}</Typography></Td>
                        <Td><Typography>{money(m.haber)}</Typography></Td>
                        <Td><Typography>{money(m.saldo)}</Typography></Td>
                        <Td>
                          <Flex gap={1}>
                            <IconButton label="Ver" onClick={() => setViewing(m)}>
                              <Eye />
                            </IconButton>
                            <LockStatus bloqueado={!!m.bloqueado} />
                          </Flex>
                        </Td>
                      </Tr>
                      {abierto && (
                        <Tr>
                          <Td colSpan={HEADERS.length}>
                            {detalle.length ? (
                              <Flex gap={6} wrap="wrap" alignItems="flex-start">
                                {detalle.map(([label, value]) => (
                                  <Flex key={label} direction="column" alignItems="flex-start" gap={1}>
                                    <Typography variant="sigma">{label}</Typography>
                                    <Typography>{value === null || value === undefined || value === '' ? '-' : value}</Typography>
                                  </Flex>
                                ))}
                              </Flex>
                            ) : (
                              <Typography textColor="neutral600">Sin documento asociado</Typography>
                            )}
                          </Td>
                        </Tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </Tbody>
            </Table>
            <Pager page={pageInfo} onChange={setPage} />
          </>
        )}
      </Layouts.Content>

      <ViewModal
        open={viewing !== null}
        title={`Movimiento · ${viewing?.origen ?? ''}`}
        onClose={() => setViewing(null)}
        fields={datosMovimiento(viewing)}
      />
    </Page.Main>
  );
};

export default MovimientosReportePage;
