import { factories } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import type { OrdenListado } from '../../../utils/filtros-listado';
import { enCola, refWhere } from '../../../utils/movimientos';

const { ValidationError } = errors;
const UID = 'api::movimiento.movimiento';

const ORIGENES: { uid: string; etiqueta: string; populate?: object }[] = [
  { uid: 'api::recibo.recibo', etiqueta: 'Recibo' },
  { uid: 'api::aporte.aporte', etiqueta: 'Aporte', populate: { grupo: true } },
  { uid: 'api::espontaneo.espontaneo', etiqueta: 'Espontáneo' },
  {
    uid: 'api::correccion.correccion',
    etiqueta: 'Corrección',
    populate: { movimientoCorregido: { populate: { cuenta: true } } },
  },
  { uid: 'api::pago.pago', etiqueta: 'Pago', populate: { proveedor: true } },
];

type Filtros = { cuenta?: string; desde?: string; hasta?: string; orden?: OrdenListado };

const ordenReporte = (orden?: OrdenListado): OrdenListado => (orden === 'asc' ? 'asc' : 'desc');

const dondeReporte = (f: Filtros) => {
  const fecha: Record<string, Date> = {};
  if (f.desde) fecha.$gte = new Date(`${f.desde}T00:00:00`);
  if (f.hasta) fecha.$lte = new Date(`${f.hasta}T23:59:59.999`);
  return {
    ...(f.cuenta ? { cuenta: { documentId: f.cuenta } } : {}),
    ...(Object.keys(fecha).length ? { date: fecha } : {}),
  };
};

const POPULATE_REPORTE = {
  cuenta: true,
  user: { select: ['id', 'firstname', 'lastname', 'email'] },
};

// Agrega a cada movimiento su origen (tipo de documento) y el documento asociado.
async function conOrigen(movimientos: any[]) {
  const ids = movimientos.map((m) => m.id);
  const porMovimiento = new Map<number, { origen: string; detalle: any }>();
  if (ids.length) {
    for (const o of ORIGENES) {
      const detalles = await strapi.db.query(o.uid).findMany({
        where: { movimiento: { id: { $in: ids } } },
        populate: { movimiento: { select: ['id'] }, ...(o.populate ?? {}) } as any,
      });
      for (const d of detalles) porMovimiento.set(d.movimiento.id, { origen: o.etiqueta, detalle: d });
    }
  }
  return movimientos.map((m) => {
    const o = porMovimiento.get(m.id);
    return {
      ...m,
      origen: o?.origen ?? 'Sin origen',
      detalle: o?.detalle ?? null,
      debe: m.type === 'DEBE' ? m.amount : null,
      haber: m.type === 'HABER' ? m.amount : null,
    };
  });
}

const nombreUsuario = (u: any) =>
  u ? [u.firstname, u.lastname].filter(Boolean).join(' ') || u.email || '' : '';

export default factories.createCoreService(UID, () => ({
  async reporte(filtros: Filtros, page: number, pageSize = 20) {
    const { results, pagination } = await strapi.db.query(UID).findPage({
      page,
      pageSize,
      where: dondeReporte(filtros),
      orderBy: [{ date: ordenReporte(filtros.orden) }, { createdAt: ordenReporte(filtros.orden) }],
      populate: POPULATE_REPORTE,
    });
    return { results: await conOrigen(results), pagination };
  },

  // Toda la tabla filtrada (sin paginar) como archivo xlsx.
  async exportar(filtros: Filtros) {
    const ExcelJS = require('exceljs');
    const movimientos = await strapi.db.query(UID).findMany({
      where: dondeReporte(filtros),
      orderBy: [{ date: ordenReporte(filtros.orden) }, { createdAt: ordenReporte(filtros.orden) }],
      populate: POPULATE_REPORTE,
    });
    const filas = await conOrigen(movimientos);

    const libro = new ExcelJS.Workbook();
    const hoja = libro.addWorksheet('Movimientos');
    hoja.columns = [
      { header: 'Tipo', key: 'origen', width: 14 },
      { header: 'Fecha', key: 'fecha', width: 12 },
      { header: 'Cuenta', key: 'cuenta', width: 24 },
      { header: 'Usuario', key: 'usuario', width: 24 },
      { header: 'Debe', key: 'debe', width: 14 },
      { header: 'Haber', key: 'haber', width: 14 },
      { header: 'Saldo', key: 'saldo', width: 14 },
      { header: 'Detalle', key: 'detalle', width: 40 },
    ];
    hoja.getRow(1).font = { bold: true };
    for (const m of filas) {
      hoja.addRow({
        origen: m.origen,
        fecha: new Date(m.date),
        cuenta: m.cuenta?.name ?? '',
        usuario: nombreUsuario(m.user),
        debe: m.debe == null ? null : Number(m.debe),
        haber: m.haber == null ? null : Number(m.haber),
        saldo: m.saldo == null ? null : Number(m.saldo),
        detalle: m.detalle?.description ?? m.detalle?.nroComprobante ?? '',
      });
    }
    hoja.getColumn('fecha').numFmt = 'dd/mm/yyyy hh:mm:ss';
    return Buffer.from(await libro.xlsx.writeBuffer());
  },

  async create(params: any) {
    const data = params?.data ?? {};
    const amount = Number(data.amount);
    if (!(amount > 0)) {
      throw new ValidationError('amount debe ser mayor a cero');
    }
    if (data.type !== 'DEBE' && data.type !== 'HABER') {
      throw new ValidationError('type debe ser DEBE o HABER');
    }
    const where = refWhere(data.cuenta);
    if (!where) throw new ValidationError('cuenta es obligatoria');

    return enCola(() =>
      strapi.db.transaction(async () => {
        const cuenta = await strapi.db.query('api::cuenta.cuenta').findOne({ where });
        if (!cuenta) throw new ValidationError('cuenta no existe');

        const ultimo = await strapi.db
          .query(UID)
          .findOne({ where: { cuenta: { id: cuenta.id } }, orderBy: { id: 'desc' } });
        const previo = Number(ultimo?.saldo ?? 0);
        const signo = data.type === 'HABER' ? 1 : -1;
        const saldo = Math.round((previo + signo * amount) * 100) / 100;

        return super.create({ ...params, data: { ...data, saldo } });
      })
    );
  },
}));
