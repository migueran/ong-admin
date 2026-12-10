import type { StrapiApp } from '@strapi/strapi/admin';
import { Book, Briefcase, Earth, House, Pencil, ShoppingCart, User } from '@strapi/icons';

export default {
  config: {
    locales: [],
  },
  register(app: StrapiApp) {
    app.addMenuLink({
      to: 'tesoreria/movimientos',
      icon: Book,
      intlLabel: { id: 'ong.menu.movimientos', defaultMessage: 'Movimientos' },
      permissions: [],
      Component: () => import('./pages/MovimientosReportePage'),
    });
    app.addMenuLink({
      to: 'tesoreria/cuentas-contables',
      icon: Book,
      intlLabel: { id: 'ong.menu.cuentas-contables', defaultMessage: 'Plan de cuentas' },
      permissions: [],
      Component: () => import('./pages/cuentas-contables-page'),
    });
    app.addMenuLink({
      to: 'organizacion/socios',
      icon: User,
      intlLabel: { id: 'ong.menu.socios', defaultMessage: 'Socios' },
      permissions: [],
      Component: () => import('./pages/SociosPage'),
    });
    app.addMenuLink({
      to: 'organizacion/areas',
      icon: Earth,
      intlLabel: { id: 'ong.menu.areas', defaultMessage: 'Áreas' },
      permissions: [],
      Component: () => import('./pages/AreasPage'),
    });
    app.addMenuLink({
      to: 'organizacion/grupos',
      icon: House,
      intlLabel: { id: 'ong.menu.grupos', defaultMessage: 'Grupos' },
      permissions: [],
      Component: () => import('./pages/GruposPage'),
    });
    app.addMenuLink({
      to: 'tesoreria/aportes',
      icon: House,
      intlLabel: { id: 'ong.menu.aportes', defaultMessage: 'Aportes' },
      permissions: [],
      Component: () => import('./pages/AportesPage'),
    });
    app.addMenuLink({
      to: 'tesoreria/recibos',
      icon: ShoppingCart,
      intlLabel: { id: 'ong.menu.recibos', defaultMessage: 'Recibos' },
      permissions: [],
      Component: () => import('./pages/RecibosPage'),
    });
    app.addMenuLink({
      to: 'tesoreria/espontaneos',
      icon: User,
      intlLabel: { id: 'ong.menu.espontaneos', defaultMessage: 'Espontáneos' },
      permissions: [],
      Component: () => import('./pages/EspontaneosPage'),
    });
    app.addMenuLink({
      to: 'tesoreria/proveedores',
      icon: Briefcase,
      intlLabel: { id: 'ong.menu.proveedores', defaultMessage: 'Proveedores' },
      permissions: [],
      Component: () => import('./pages/ProveedoresPage'),
    });
    app.addMenuLink({
      to: 'tesoreria/pagos',
      icon: ShoppingCart,
      intlLabel: { id: 'ong.menu.pagos', defaultMessage: 'Pagos' },
      permissions: [],
      Component: () => import('./pages/PagosPage'),
    });
    app.addMenuLink({
      to: 'tesoreria/correcciones',
      icon: Pencil,
      intlLabel: { id: 'ong.menu.correcciones', defaultMessage: 'Rectificaciones' },
      permissions: [],
      Component: () => import('./pages/CorreccionesPage'),
    });
  },
  bootstrap() {},
};
