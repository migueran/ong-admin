# Design

## Context

Strapi 5 con admin en React 18 (`src/admin/`, hoy solo archivos `*.example`). El Content Manager nativo permite CRUD de los content-types pero no crear entidades relacionadas desde el mismo formulario. Las entidades `area`, `grupo` y `socio` ya existen con sus relaciones (grupo.area y socio.grupo requeridas; rsg/alterno/user opcionales).

## Goals / Non-Goals

**Goals:**
- Páginas de ABM para las tres entidades dentro del admin, con creación en línea de área y grupo.

**Non-Goals:**
- Dashboards de movimientos y demás entidades; reportes; frontoffice público.

## Decisions

- **Dónde**: páginas propias registradas en `src/admin/app.tsx` mediante `app.addMenuLink`, con un grupo de menú "Organización" (Áreas, Grupos, Socios). Se escribe en el propio proyecto (sin plugin separado) por simplicidad.
- **UI**: `@strapi/design-system` (tablas, formularios, diálogo de confirmación, combobox con búsqueda) y `@strapi/icons`.
- **Datos**: `useFetchClient` del admin contra la API del Content Manager (`/content-manager/collection-types/api::<x>.<x>`), que usa la sesión del admin y respeta los permisos RBAC del panel; no requiere habilitar permisos del rol Public/Authenticated.
- **Creación en línea**: el formulario ofrece un selector con la opción "Crear nuevo"; al elegirla muestra los campos del registro nuevo. Al guardar se crea en orden área → grupo → socio, reusando los ids recién creados. Si un paso falla, se eliminan (compensación) los registros creados en ese envío y se muestra el error. No hay transacción real entre llamadas HTTP; se acepta ese límite.
- **Bajas**: el panel consulta si hay dependientes (grupos de un área, socios de un grupo, referentes) y bloquea la baja con mensaje; no se modifica el comportamiento de la API.
- **Referentes**: el selector de RSG/alterno solo ofrece socios del grupo editado; la validación rsg ≠ alterno se hace en el formulario. Se muestra en la edición del grupo (en el alta aún no hay socios).
- **Usuarios**: el selector de usuario ofrece solo usuarios no vinculados a otro socio (más el actual en edición).
- **i18n**: textos en español fijos, sin catálogo de traducciones.

## Risks / Trade-offs

- Las reglas (baja bloqueada, rsg ≠ alterno, usuario único) se aplican solo en el panel; la API REST/Content Manager nativo no las impone.
- Compensación no atómica: ante un corte entre pasos pueden quedar registros huérfanos.
- Las páginas dependen de las APIs internas del Content Manager, que pueden cambiar entre versiones mayores de Strapi.
- El Content Manager nativo sigue disponible y permite operaciones que saltean estas reglas.
