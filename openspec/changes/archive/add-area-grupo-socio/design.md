# Design

## Context

Proyecto Strapi 5.59 con MySQL; `src/api` está vacío. El modelo de datos de referencia es `openspec/specs/database.md`. Se usan los usuarios nativos de `plugin::users-permissions.user`.

## Goals / Non-Goals

**Goals:**
- Definir los schemas `area`, `grupo` y `socio` con sus relaciones, usando API generada por Strapi (core controller/service/router).

**Non-Goals:**
- Lógica de movimientos/aportes, dashboards, ni customización de roles de usuario.

## Decisions

- Un content-type por entidad en `src/api/<nombre>/content-types/<nombre>/schema.json`, con `draftAndPublish: false` (son datos maestros).
- Nombres singular/plural: `area/areas`, `grupo/grupos`, `socio/socios`.
- `area` ←oneToMany→ `grupo` (`grupo.area` manyToOne, requerido).
- `grupo` ←oneToMany→ `socio` (`socio.grupo` manyToOne, requerido; `grupo.socios` inverso).
- `grupo.rsg` y `grupo.alterno`: oneToOne hacia `socio`, opcionales, unidireccionales (sin inverso, para evitar ambigüedad con dos relaciones al mismo destino).
- `socio.user`: oneToOne hacia `plugin::users-permissions.user`, opcional, unidireccional; no se modifica el modelo de usuario.
- Campos: `name`/`surname` string requeridos; `cuil` string; `domicilio`, `description`, `ubicacion` text; `mail` email; `phone` string; `active` boolean default true.
- Los campos de la base (snake_case `user_id`, etc.) los genera Strapi; no se escriben migraciones manuales.

## Risks / Trade-offs

- No se valida que rsg/alterno pertenezcan al grupo ni que sean distintos entre sí (supuesto; puede agregarse luego con un lifecycle).
- Eliminar un grupo con socios: Strapi no lo impide; se acepta por ahora.
- `cuil` sin restricción de unicidad ni formato (supuesto) por falta de definición.
