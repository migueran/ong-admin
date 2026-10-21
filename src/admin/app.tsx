import type { StrapiApp } from '@strapi/strapi/admin';
import { Earth, House, User } from '@strapi/icons';

export default {
  config: {
    locales: [],
  },
  register(app: StrapiApp) {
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
      to: 'organizacion/socios',
      icon: User,
      intlLabel: { id: 'ong.menu.socios', defaultMessage: 'Socios' },
      permissions: [],
      Component: () => import('./pages/SociosPage'),
    });
  },
  bootstrap() {},
};
