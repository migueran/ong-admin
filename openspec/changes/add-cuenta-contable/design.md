# Design

## Context

El panel de catálogos no usa rutas admin propias. [AreasPage](/home/nippur/myGits/naranon/ong-admin/src/admin/pages/AreasPage.tsx) llama a `useApi()` contra `/content-manager/collection-types/${uid}`. El `delete` de [area.ts](/home/nippur/myGits/naranon/ong-admin/src/api/area/services/area.ts) no corre en ese camino. Las reglas que sí corren para escrituras del panel están en `strapi.documents.use` dentro de [src/index.ts](/home/nippur/myGits/naranon/ong-admin/src/index.ts).

`Cuenta` (`api::cuenta.cuenta`) es caja o banco. `Movimiento.cuenta` apunta ahí. `CuentaContable` solo está documentada en `openspec/specs/database.md`.

## Goals / Non-Goals

**Goals:**

- Persistir el árbol y rechazar escrituras inválidas aunque entren por content-manager.
- Exponer el ABM con el mismo cliente y el mismo patrón de página que Áreas.
- Dejar un validador testeable sin levantar Strapi, más helpers de payload cubiertos por `src/admin/api.test.js`.

**Non-Goals:**

- Vincular `Movimiento` a la cuenta contable, sembrar el plan de ejemplo, o cambiar `Cuenta`.
- Rellenar con ceros los segmentos del código. El orden del listado no depende del orden lexicográfico de `codigo`.

## Decisions

### Content-type y relación por documentId

UID `api::cuenta-contable.cuenta-contable`, colección `cuentas_contables`, `draftAndPublish: false`. Controller, router y service son los factories core, como Área. No agregan reglas.

La relación es `parent` manyToOne / `children` oneToMany sobre el mismo UID. No se agrega un `parentId` numérico: el panel y el resto del proyecto identifican documentos por `documentId`. `openspec/specs/database.md` queda alineado en la tarea de documentación para no seguir mostrando `parentId`.

`codigo` es string requerido y único. `nombre` requerido. `naturaleza`, `typeCuenta` y `currency` son enumeraciones con los valores de la spec. `isAttributable` y `bloqueado` son booleanos con default `false`. `level` es integer; el cliente no lo envía y el servidor lo pisa.

### Validar en el middleware de documentos

Un módulo `src/api/cuenta-contable/validar.ts` exporta la función que usa `strapi.documents.use`. `src/index.ts` solo delega cuando el UID es cuenta contable y la acción es `create`, `update` o `delete`.

En cada escritura se cargan todas las cuentas contables y se valida en memoria. El plan es chico y así el ciclo, los descendientes y el recálculo de nivel no dependen de varias queries. Se rechaza con `ValidationError`.

En update, los campos ausentes conservan el valor guardado. `parent` se normaliza desde `documentId`, `{ set }`, `{ connect }` o desconexión, que es la forma que ya arma `connect()` en [api.ts](/home/nippur/myGits/naranon/ong-admin/src/admin/api.ts). Antes de `next()`, el middleware escribe `params.data.level` calculado.

Reglas de rechazo, en el orden que importa para el mensaje:

- Cuenta `bloqueado` no se actualiza, no se elimina y no se elige como padre.
- Baja con hijos.
- Padre inexistente, padre igual a la cuenta, o padre descendiente.
- Hijo con `typeCuenta` o `currency` distintos del padre. Una cuenta con hijos no cambia esos campos ni `codigo`.
- Código raíz con punto, o hijo que no sea `codigoPadre + "." + segmento` sin otro punto.
- Código duplicado, además del unique del schema.
- `isAttributable` en una cuenta con hijos, o hijo de una cuenta imputable.
- Al reparentar, si algún descendiente deja de continuar el código de su padre, se rechaza sin cambiar el árbol. Si el código sigue siendo válido, se recalcula `level` de la cuenta movida y de sus descendientes. El nivel de los descendientes se persiste en la misma operación, después de aceptar el cambio, con `documents().update` y una bandera interna para no revalidar en cascada. Sin esa bandera, el middleware volvería a entrar.

Alternativa descartada: poner las reglas solo en el service. Content-manager no lo llama, así que el formulario podría guardar un árbol inválido.

### Página

`CuentasContablesPage` sigue a Áreas: listado, modal y confirmación de baja. Menú `tesoreria/cuentas-contables`, etiqueta "Plan de cuentas".

El listado trae todas las páginas del content-manager, ordena en el cliente recorriendo el árbol y compara segmentos como número cuando ambos son numéricos. Así `1.2` queda antes de `1.10` y cada padre queda antes que sus hijos. No se pagina el árbol: cortarlo ocultaría padres respecto de sus hijos.

El selector de padre excluye la cuenta editada, sus descendientes, las bloqueadas y las imputables. La fila bloqueada no muestra editar ni eliminar. El formulario no incluye `level`. Los errores del servidor se muestran con `errMsg` sin cerrar el modal.

Helpers en `src/admin/api.ts`: `UIDS.cuentaContable`, `buildCuentaContablePayload` y los parámetros de listado. El payload usa `connect()` para el padre y no envía `level`.

### Tests

Los tests mínimos instancian el validador con un `strapi` falso, al estilo de [area.test.js](/home/nippur/myGits/naranon/ong-admin/src/api/area/services/__tests__/area.test.js), y cubren raíz con nivel ignorado, hijo válido, hijo de imputable, baja con hijos y edición bloqueada.

La lista amplia agrega los demás rechazos de la spec de `cuenta-contable` y los casos del payload en `src/admin/api.test.js`. No hay test de página para Áreas; no se introduce uno nuevo para este ABM.

Comando: `npm test`.

## Risks / Trade-offs

- [Dos altas concurrentes con el mismo código] → el unique de base rechaza la segunda; el mensaje puede ser el de Strapi, no el del validador.
- [Recálculo de niveles de descendientes dentro del middleware] → una bandera interna evita la reentrada. Si se omite, la edición de una rama entra en bucle.
- [Cargar todas las cuentas por escritura] → aceptable para un plan chico. No escala a miles de cuentas; no es el tamaño esperado.
- [Un rol admin sin permiso del content-type] → el ABM falla al listar. Mismo supuesto que Áreas: el administrador que usa el panel tiene acceso al content-type.

## Migration Plan

No hay filas previas ni cambio de `Cuenta` o `Movimiento`. Strapi crea la tabla al sincronizar el schema. Rollback: quitar el content-type y el enlace de menú; no hay datos de producción que migrar.

## Open Questions

Ninguna. La naturaleza no se hereda: una cuenta puede ser contracuenta de su padre. El código no se rellena con ceros.
