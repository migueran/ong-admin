# Tasks

## 1. Base del panel

- [x] 1.1 Crear `src/admin/app.tsx` (a partir de `app.example.tsx`) registrando el grupo de menú "Organización" con los enlaces Áreas, Grupos y Socios y sus rutas
- [x] 1.2 Crear un módulo `src/admin/api.ts` con funciones de listado, alta, modificación y baja sobre el Content Manager para area, grupo, socio y usuarios, y utilidades de manejo de errores
- [x] 1.3 Crear componentes compartidos: tabla paginada, diálogo de confirmación de baja y selector con opción "Crear nuevo"

## 2. Dashboard de áreas

- [x] 2.1 Crear la página de Áreas con listado, alta y modificación (nombre obligatorio, descripción)
- [x] 2.2 Implementar la baja con confirmación y bloqueo si el área tiene grupos

## 3. Dashboard de grupos

- [x] 3.1 Crear la página de Grupos con listado y formulario de alta/modificación (nombre, descripción, ubicación)
- [x] 3.2 Implementar el selector de área con creación de área nueva en el mismo formulario y compensación si falla el alta del grupo
- [x] 3.3 Agregar en la edición los selectores RSG y alterno (solo socios del grupo, distintos entre sí)
- [x] 3.4 Implementar la baja con confirmación y bloqueo si el grupo tiene socios

## 4. Dashboard de socios

- [x] 4.1 Crear la página de Socios con listado, filtros por grupo y por activo, y formulario de alta/modificación con todos los datos
- [x] 4.2 Implementar el selector de grupo con creación de grupo nuevo (y área nueva o existente) en el mismo formulario, con compensación si falla algún paso
- [x] 4.3 Agregar el selector opcional de usuario de Strapi, excluyendo los ya vinculados a otro socio
- [x] 4.4 Implementar la baja con confirmación y bloqueo si el socio es RSG o alterno

## 5. Verificación

- [x] 5.1 Ejecutar `npm run build` sin errores de TypeScript
- [x] 5.2 Levantar el panel y probar manualmente en el navegador el ABM de las tres entidades, la creación en línea y los bloqueos de baja
