import { useFetchClient } from '@strapi/strapi/admin';

export const UIDS = {
  area: 'api::area.area',
  grupo: 'api::grupo.grupo',
  socio: 'api::socio.socio',
  user: 'plugin::users-permissions.user',
  cuentaContable: 'api::cuenta-contable.cuenta-contable',
  proveedor: 'api::proveedor.proveedor',
  pago: 'api::pago.pago',
  correccion: 'api::correccion.correccion',
  cuenta: 'api::cuenta.cuenta',
  aporte: 'api::aporte.aporte',
  espontaneo: 'api::espontaneo.espontaneo',
  recibo: 'api::recibo.recibo',
} as const;

export type Doc = { id: number; documentId: string; [campo: string]: any };
export type Page = { page: number; pageCount: number; total: number };
export type Params = Record<string, string | number | boolean>;

const base = (uid: string) => `/content-manager/collection-types/${uid}`;

const query = (params: Params) => {
  const parts = Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
};

export const errMsg = (e: any): string =>
  e?.response?.data?.error?.message ?? e?.message ?? 'Error inesperado';

export const connect = (documentId?: string) => ({
  set: documentId ? [{ documentId }] : [],
});

export function useApi() {
  const { get, post, put, del } = useFetchClient();

  return {
    async list(uid: string, params: Params = {}) {
      const { data } = await get(`${base(uid)}${query({ pageSize: 10, ...params })}`);
      return data as { results: Doc[]; pagination: Page };
    },
    async create(uid: string, body: Record<string, unknown>) {
      const { data } = await post(base(uid), body);
      return data.data as Doc;
    },
    async update(uid: string, documentId: string, body: Record<string, unknown>) {
      const { data } = await put(`${base(uid)}/${documentId}`, body);
      return data.data as Doc;
    },
    async remove(uid: string, documentId: string) {
      await del(`${base(uid)}/${documentId}`);
    },
  };
}

export type Api = ReturnType<typeof useApi>;

// Endpoints propios de movimientos (montados en src/index.ts), autenticados con la sesión del panel.
export function useMovimientosApi(recurso: string) {
  const { get, post, put } = useFetchClient();
  return {
    async list(page: number, filtros: FiltrosReporte = {}) {
      const q = [...filtrosQuery({ ...filtros, cuenta: filtros.cuenta === TODAS ? undefined : filtros.cuenta }), `page=${page}`].join('&');
      const { data } = await get(`/${recurso}?${q}`);
      return data as { results: Doc[]; pagination: Page };
    },
    async registrar(body: Record<string, unknown>) {
      const { data } = await post(`/${recurso}`, body);
      return data.data as Doc;
    },
    async actualizar(documentId: string, body: Record<string, unknown>) {
      const { data } = await put(`/${recurso}/${documentId}`, { data: body });
      return data.data as Doc;
    },
  };
}

export function useMovimientosCorregibles() {
  const { get } = useFetchClient();
  return async () => {
    const { data } = await get('/correcciones/movimientos');
    return data.data as Doc[];
  };
}

export type OrdenListado = 'asc' | 'desc';
export const ORDENES: { value: OrdenListado; label: string }[] = [
  { value: 'desc', label: 'Más reciente' },
  { value: 'asc', label: 'Más antiguo' },
];
export type FiltrosReporte = { cuenta?: string; desde?: string; hasta?: string; orden?: OrdenListado };
export const TODAS = '__todas__';

const filtrosQuery = (f: FiltrosReporte) =>
  Object.entries(f)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`);

export function useReporteMovimientosApi() {
  const { get } = useFetchClient();
  return {
    async list(filtros: FiltrosReporte, page: number) {
      const q = [...filtrosQuery(filtros), `page=${page}`].join('&');
      const { data } = await get(`/movimientos/reporte?${q}`);
      return data as { results: Doc[]; pagination: Page };
    },
    async exportar(filtros: FiltrosReporte) {
      const q = filtrosQuery(filtros).join('&');
      const { data } = await get(`/movimientos/exportar?${q}`, { responseType: 'blob' });
      return data as Blob;
    },
  };
}

export const usePagosApi = () => useMovimientosApi('pagos');
export const useCorreccionesApi = () => useMovimientosApi('correcciones');

export type Track = (uid: string, documentId: string) => void;

// Sin transacción entre llamadas HTTP: ante un fallo se eliminan los registros creados en este envío.
export async function withRollback<T>(api: Api, fn: (track: Track) => Promise<T>): Promise<T> {
  const created: [string, string][] = [];
  try {
    return await fn((uid, id) => created.push([uid, id]));
  } catch (e) {
    for (const [uid, id] of created.reverse()) {
      try {
        await api.remove(uid, id);
      } catch {
        // mejor esfuerzo
      }
    }
    throw e;
  }
}

export const total = async (api: Api, uid: string, params: Params) =>
  (await api.list(uid, { ...params, pageSize: 1 })).pagination.total;

export const NUEVO = '__nuevo__';

export type AreaValue = { id: string; name: string; description: string };
export const emptyArea = (): AreaValue => ({ id: '', name: '', description: '' });

export const areaListParams = (page: number): Params => ({ page, sort: 'name:ASC' });

export const cuentaContableListParams = (page: number): Params => ({
  page,
  pageSize: 200,
  'populate[0]': 'parent',
});

export function buildCuentaContablePayload(input: {
  codigo: string;
  nombre: string;
  parentDocumentId: string;
  naturaleza: string;
  typeCuenta: string;
  currency: string;
  isAttributable: boolean;
  bloqueado: boolean;
}) {
  const codigo = input.codigo.trim();
  const nombre = input.nombre.trim();
  if (!codigo) throw new Error('El código es obligatorio');
  if (!nombre) throw new Error('El nombre es obligatorio');

  return {
    codigo,
    nombre,
    parent: connect(input.parentDocumentId || undefined),
    naturaleza: input.naturaleza,
    typeCuenta: input.typeCuenta,
    currency: input.currency,
    isAttributable: input.isAttributable,
    bloqueado: input.bloqueado,
  };
}

export function buildAreaPayload(name: string, description: string) {
  const normalizedName = name.trim();
  if (!normalizedName) throw new Error('El nombre es obligatorio');
  return {
    name: normalizedName,
    description: description.trim() || null,
  };
}

export type GrupoValue = {
  id: string;
  name: string;
  description: string;
  ubicacion: string;
  area: AreaValue;
};
export const emptyGrupo = (): GrupoValue => ({
  id: '',
  name: '',
  description: '',
  ubicacion: '',
  area: emptyArea(),
});

export async function resolveArea(api: Api, v: AreaValue, track: Track): Promise<string> {
  if (!v.id) throw new Error('Elegí un área o creá una nueva');
  if (v.id !== NUEVO) return v.id;
  if (!v.name.trim()) throw new Error('El nombre del área nueva es obligatorio');
  const area = await api.create(UIDS.area, {
    name: v.name.trim(),
    description: v.description.trim() || null,
  });
  track(UIDS.area, area.documentId);
  return area.documentId;
}

export async function resolveGrupo(api: Api, v: GrupoValue, track: Track): Promise<string> {
  if (!v.id) throw new Error('Elegí un grupo o creá uno nuevo');
  if (v.id !== NUEVO) return v.id;
  if (!v.name.trim()) throw new Error('El nombre del grupo nuevo es obligatorio');
  const areaId = await resolveArea(api, v.area, track);
  const grupo = await api.create(UIDS.grupo, {
    name: v.name.trim(),
    description: v.description.trim() || null,
    ubicacion: v.ubicacion.trim() || null,
    area: connect(areaId),
  });
  track(UIDS.grupo, grupo.documentId);
  return grupo.documentId;
}
