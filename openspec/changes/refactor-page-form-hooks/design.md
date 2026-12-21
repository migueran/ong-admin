# Design

## Context

Véase la propuesta. Aportes ya dispone de `useAporteForm`; recibos, espontáneos, pagos, grupos y socios tienen hooks vacíos. Áreas, proveedores y correcciones son archivos individuales; cuentas contables tiene una carpeta con utilidades. El reporte tiene un hook vacío, pero no forma parte del alcance.

Las páginas de movimientos comparten `useListadoMovimientos`; su formulario utiliza la fecha y el bloqueo del movimiento asociado. Grupos y socios cargan opciones al abrir y utilizan `withRollback` al guardar.

## Goals / Non-Goals

**Goals:**

- Separar responsabilidades sin cambiar flujos, respuestas, validaciones ni presentación.
- Mantener interfaces de hooks tipadas y verificables por comportamiento.
- Evitar que una dependencia inestable provoque recargas repetidas en el hook de aportes.

**Non-Goals:**

- Reescribir listados, eliminación, backend o reporte; introducir un motor genérico de formularios.
- Cambiar dependencias, endpoints o esquema de datos como parte de la extracción.

## Decisions

1. **Un hook por formulario.** El hook posee estado del formulario, opciones necesarias para editar, `openForm`, cierre, validación y `save`; expone valores, cambios y estados derivados necesarios para la vista. La página conserva filtros, paginación, detalles y eliminación, y proporciona una recarga posterior al guardado. Se descarta un hook universal porque las validaciones, relaciones y efectos de cada página difieren.
2. **Ubicación próxima a cada página.** Usar los archivos de hook existentes. Para cuentas contables, agregar el hook junto a sus utilidades; para páginas que hoy son archivos individuales, crear hooks próximos sin mover páginas ni cambiar sus rutas de importación innecesariamente.
3. **Tipos específicos y efectos explícitos.** Definir valores concretos por formulario, preservando los tipos y helpers existentes; no recurrir a nuevos `any`. Mantener la carga asíncrona de opciones en el momento actual y controlar limpieza y dependencias de efectos. `useApi` devuelve un objeto nuevo por render: estabilizar las dependencias necesarias o su contrato de manera compatible, y comprobar que la carga inicial no se repita indefinidamente ni use referencias obsoletas.
4. **Preservación del negocio.** Conservar payloads, conversión y comparación de fechas, comprobación de bloqueo, normalización, notificaciones y refresco. Mantener el proveedor nuevo de pagos, la unicidad de responsables de grupo, las relaciones y rollback de grupo/socio, y las restricciones de padres de cuentas contables. Mantener también las acciones de eliminación fuera del hook.
5. **Verificación observable.** Adaptar las pruebas que simulan `useState` por posición para que no dependan del orden interno; cubrir apertura, edición, cierre, validación, bloqueo, guardado y error mediante interacciones y llamadas observables. Comprobar el ciclo de efectos de aportes con montaje y rerender reales; la simulación actual que omite `useEffect` no detecta recargas. Usar el entorno de pruebas existente y no añadir dependencias salvo que resulte imprescindible y se apruebe.

## Risks / Trade-offs

- [Cambios accidentales de payload, mensajes o flujo] → Comparar alta y edición por entidad y conservar pruebas de bloqueo y fechas.
- [Referencias inestables o cierres obsoletos] → Verificar efectos, desmontaje y recarga, incluyendo rerenders y guardados repetidos.
- [Carga y rollback de relaciones] → Cubrir fallo de carga, creación anidada y rollback en grupos y socios.
- [Pruebas acopladas a la implementación actual] → Sustituir gradualmente las comprobaciones por índice por verificaciones observables, sin eliminar cobertura existente.
- [Especificación y código ya divergen en textos] → Preservar el comportamiento actual y documentar discrepancias; no cambiar requisitos silenciosamente.

## Migration Plan

Aplicar por grupos pequeños: primero recibos y espontáneos; después pagos, grupos y socios; continuar con áreas, proveedores, correcciones y cuentas contables; revisar aportes y sus efectos. Ejecutar pruebas focalizadas por grupo y la validación final de compilación y suite. Si un grupo falla, revertir únicamente sus cambios; no se necesita migración de datos.
