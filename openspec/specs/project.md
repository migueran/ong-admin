# Project Overview

## Description
ongAdmin es un CMS Headless construido sobre Strapi. Proporciona una arquitectura basada en APIs (REST) para la gestión de contenido, roles de acceso y modelos de datos extensibles.

Este sistema proporciona herramientas para el cobro de los aportes de las grupo por la sede nacional de la ONG:
- Movimientos en cuenta del tipo:
  - Aportes (de grupo): Registro e historial de cada grupo.
  - Recibo por venta de libros.
  - Aporte espontaneo anonimo.
  - Pago a proveedores.
- Grupo: nombre, area, domicilio, Socio referente RSG Y referente alterno de cada grupo.
- Area: nombre y descripción.
- Socios: socios activos, Nombre y datos.
- Cuentas: Banco y caja en efectivo.
- Banco.
- Proveedores.
- Usuarios: con el rol admin, writer, reader.

## Tech Stack
- **Framework:** Strapi (v4/v5)
- **Runtime:** Node.js (>=18.x)
- **Database:** MySQL
- **Language:** TypeScript
- **Package Manager:** npm / pnpm

## Tareas
- **etapa 1**
  Objetivo: crear un **Panel Admin Headless** (Backoffice) para la ingesta a la BD.
  - Crear los dashboards para cargar cada uno de los movimientos posibles.
  - Crear un detalle por movimiento.
  - Crear dashboard para cargar los grupos y Socios.
  - Crear dashboard para cargar obtener un balance por cuenta.
- **etapa 2**
  - agregar agenda de eventos.
  - agregar stock de libros.
  - crear los endpoints necesarios para alimentar un Frontoffice.

## Design Rules
- **Controllers & Services:** Mantener los controladores delgados (*thin controllers*); la lógica de negocio debe residir en los servicios (`src/api/ongadmin/services/`).
- **Custom Plugins:** Los plugins propios deben ubicarse en `src/plugins/`.
- **Middlewares & Policies:** Ubicados en `src/middlewares/` y `src/policies/` respectivamente. Evitar lógica de autorización directa en controladores.

## Environments & Configuration
- Las configuraciones del entorno se encuentran en `config/` (`database.js`, `server.js`, `admin.js`, `plugins.js`).
- Uso estricto de variables de entorno (`.env`) para secretos y credenciales.

## Documentación Adicional
Para detalles específicos del desarrollo, consulta los siguientes módulos:
* [Contratos de la API](./api-spec.md)
* [Diseño de la Base de Datos](./database.md)
