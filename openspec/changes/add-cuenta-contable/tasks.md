# Tasks

## 1. Content-type

- [x] 1.1 Crear `src/api/cuenta-contable/` con schema `cuentas_contables`, `draftAndPublish: false`, UID `api::cuenta-contable.cuenta-contable`, y controller, router y service core. Verificar que el schema declara `codigo` único, `nombre`, `parent` manyToOne con `children` oneToMany, `level`, `naturaleza`, `typeCuenta`, `isAttributable` default false, `bloqueado` default false y `currency`, sin `parentId` numérico.
- [x] 1.2 Actualizar la sección CuentaContable de `openspec/specs/database.md` para describir `parent` por `documentId` en lugar de `parentId` numérico. Verificar que el resto del modelo documentado no cambia y que `Movimiento.cuenta` sigue apuntando a `Cuenta`.

## 2. Validación del árbol

- [ ] 2.1 Extraer `src/api/cuenta-contable/validar.ts` y delegarlo desde `strapi.documents.use` en `src/index.ts` para create, update y delete de ese UID. Verificar que una escritura por content-manager pasa por esa función y que el middleware escribe `level` calculado antes de continuar.
- [ ] 2.2 Cubrir los tests mínimos con un `strapi` falso: raíz ignora el nivel enviado y guarda 1; hijo válido hereda tipo y moneda y continúa el código; hijo de cuenta imputable se rechaza; baja con hijos se rechaza; edición de cuenta bloqueada se rechaza. Verificar que `node --test` de ese archivo pasa.
- [ ] 2.3 Cubrir el resto de rechazos de la spec `cuenta-contable`: enum inválido, código duplicado o mal formado, ciclo, baja y uso como padre de una cuenta bloqueada, cambio de tipo, moneda o código con hijos, reparent que rompe el código de un descendiente, reparent válido que recalcula el nivel de la rama, y baja de una hoja no bloqueada. Verificar que esos tests pasan y que la bandera interna evita revalidar los updates de nivel.

## 3. Página de tesorería

- [ ] 3.1 Agregar `UIDS.cuentaContable`, `buildCuentaContablePayload` y los parámetros de listado en `src/admin/api.ts`. Verificar en `src/admin/api.test.js` que el payload no envía `level`, conecta el padre por `documentId` y rechaza un nombre vacío.
- [ ] 3.2 Crear `CuentasContablesPage` y registrarla en `src/admin/app.tsx` como `tesoreria/cuentas-contables` con etiqueta "Plan de cuentas". Verificar que el listado carga todas las páginas, ordena el árbol con cada padre antes que sus hijos, el formulario no edita `level`, la fila bloqueada no ofrece editar ni eliminar, el selector excluye la cuenta, sus descendientes, bloqueadas e imputables, y un rechazo del servidor deja el modal abierto con el error.

## 4. Integración

- [ ] 4.1 Ejecutar `npm test` y verificar que la suite completa pasa, incluidos los tests nuevos de cuenta contable y los de `src/admin/api.test.js`.

## Workflow follow-up

- Archivar el cambio cuando la implementación esté revisada.
- Verificar el resultado archivado.
