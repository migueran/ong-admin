# Design

## Context

Proyecto Strapi 5 con MySQL. Modelo de referencia: `openspec/specs/database.md`. Se sigue el mismo patrón que `area`, `grupo` y `socio` (content-type por entidad en `src/api/<nombre>` con core controller/service/router).

## Goals / Non-Goals

**Goals:**
- Definir los schemas `banco` y `cuenta` y su relación.

**Non-Goals:**
- Movimientos, saldos, balance por cuenta.

## Decisions

- `draftAndPublish: false` en ambos (datos maestros).
- Nombres: `banco/bancos`, `cuenta/cuentas`.
- `banco` ←oneToMany→ `cuenta`: `cuenta.banco` manyToOne opcional (inversedBy `cuentas`); `banco.cuentas` oneToMany (mappedBy `banco`).
- Campos: `name` string requerido; `cuit` y `cbu` string; `description` text.

## Risks / Trade-offs

- `cuit` y `cbu` sin validación de formato ni unicidad (supuesto por falta de definición).
- Strapi no impide borrar un banco con cuentas.
