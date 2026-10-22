# Proposal

## Why

La etapa 1 del proyecto (`openspec/specs/project.md`) es un backoffice para cargar datos. Las entidades `area`, `grupo` y `socio` ya existen en la API, pero falta una interfaz que permita gestionarlas, creando entidades relacionadas desde el mismo formulario (algo que el Content Manager nativo de Strapi no ofrece).

## What Changes

- Tres páginas nuevas en el panel de administración de Strapi (menú lateral), una por entidad, con listado, alta, modificación y baja:
  - **Áreas**.
  - **Grupos**: el formulario permite elegir un área existente o crear una nueva sin salir del formulario.
  - **Socios**: el formulario permite elegir un grupo existente o crear uno nuevo desde el mismo formulario (y, a su vez, un área nueva para ese grupo). También permite vincular un usuario de Strapi (opcional).
- En el formulario de grupo se pueden elegir los socios referentes RSG y alterno entre los socios del grupo.
- Se usa la interfaz del admin (React + Strapi Design System) y la autenticación del propio panel; no se exponen endpoints públicos nuevos.

## Capabilities

### New Capabilities
- `dashboard-area`: Gestión (listado, alta, modificación, baja) de áreas desde el panel.
- `dashboard-grupo`: Gestión de grupos con creación de área en línea y asignación de RSG/alterno.
- `dashboard-socio`: Gestión de socios con selección o creación de grupo (y área) en línea y vínculo opcional a usuario.

### Modified Capabilities

## Impact

- Código: `src/admin/` (nuevo `app.tsx` que registra las páginas, y componentes/páginas), posiblemente `src/admin/vite.config.ts` si fuera necesario.
- Dependencias: `@strapi/design-system` y `@strapi/icons` (ya incluidas como dependencias de Strapi; se declaran explícitamente si el build lo requiere).
- Depende de los content-types `area`, `grupo` y `socio` ya implementados.
- Fuera de alcance: dashboards de movimientos, balance por cuenta, banco, proveedor y cuenta.
