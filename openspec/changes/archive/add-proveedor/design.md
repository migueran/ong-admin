# Design

## Context

Proyecto Strapi 5 con MySQL. Modelo de referencia: `openspec/specs/database.md`. Mismo patrón que las demás entidades en `src/api/<nombre>`.

## Goals / Non-Goals

**Goals:**
- Definir el schema `proveedor` con API generada por Strapi.

**Non-Goals:**
- Relación con Pago (se define en el cambio de Pago).

## Decisions

- `draftAndPublish: false` (dato maestro); nombres `proveedor/proveedores`.
- Campos: `name` string requerido; `cuit`, `phone` string; `mail` email; `domicilio`, `description` text.

## Risks / Trade-offs

- `cuit` sin validación de formato ni unicidad (supuesto por falta de definición).
