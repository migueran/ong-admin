import * as React from 'react';
import { useNotification } from '@strapi/strapi/admin';
import { errMsg } from '../../api';
import type { Doc, FiltrosReporte, Page, useMovimientosApi } from '../../api';

type MovimientosApi = ReturnType<typeof useMovimientosApi>;

export function useListadoMovimientos(api: MovimientosApi, page: number, filtros: FiltrosReporte) {
  const { toggleNotification } = useNotification();
  const [rows, setRows] = React.useState<Doc[]>([]);
  const [pageInfo, setPageInfo] = React.useState<Page | null>(null);
  const [loading, setLoading] = React.useState(true);
  const latest = React.useRef(0);
  const apiRef = React.useRef(api);
  const notificationRef = React.useRef(toggleNotification);
  apiRef.current = api;
  notificationRef.current = toggleNotification;
  const { cuenta, desde, hasta, orden } = filtros;

  const load = React.useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    try {
      const res = await apiRef.current.list(page, { cuenta, desde, hasta, orden });
      if (request !== latest.current) return;
      setRows(res.results);
      setPageInfo(res.pagination);
    } catch (e) {
      if (request !== latest.current) return;
      setRows([]);
      setPageInfo(null);
      notificationRef.current({ type: 'danger', message: errMsg(e) });
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [page, cuenta, desde, hasta, orden]);

  const loadRef = React.useRef(load);
  loadRef.current = load;
  const reload = React.useCallback(() => loadRef.current(), []);

  React.useEffect(() => {
    void load();
    return () => { latest.current += 1; };
  }, [load]);

  return { rows, pageInfo, loading, load: reload };
}
