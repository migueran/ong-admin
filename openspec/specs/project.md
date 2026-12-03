# Project Overview

## Description
ongAdmin es un CMS Headless construido sobre Strapi. Proporciona una arquitectura basada en APIs (REST) para la gestión de contenido, roles de acceso y modelos de datos extensibles.

Este sistema proporciona herramientas para el cobro de los aportes de las grupo por la sede nacional de la ONG:
- Movimientos en cuenta del tipo:
  - Aportes (de grupo): Registro e historial de cada grupo.
  - Recibo por venta de libros.
  - Aporte espontaneo anonimo.
  - Pago a proveedores.
- Herramientas de control de cambios: Audit log
- Correcciones: herramientas para rectificar movimientos ya cargados post balance.
- Grupo: nombre, area, domicilio, Socio referente RSG Y referente alterno de cada grupo.
- Area: nombre y descripción.
- Socios: socios activos, Nombre y datos.
- Cuentas: Banco y caja en efectivo.
- Banco.
- Proveedores.
- Usuarios: con el rol admin, writer, reader.
- Balance y cierre de año fiscal.
- Plan de Cuentas: cada Movimiento esta asociado a una cuenta administrativa, con un sistema de herencia: por ejemplo 1: Activo, 1.1:banco, 1.1.1: caja ahorro banco provincia, 1.1.2: caja efectivo, 2:Pasivo, 2.1: Proveedores, 2.1.1: servicios, 2.1.1.1: Edenor(luz)

### Seguridad en los datos y concordancia de movimientos
- Cada movimiento corresponde a solo un tipo.
- Los movimientos se bloquean automaticamente al hacer un balance. No hay bloqueo desde la aplicación.
  - los movimientos no bloqueados se pueden modificar desde el sistema, y se genera automaticamnte un auditlog.
  - los movimientos bloqueados se modifican con una corrección, que anula el modificado y generá un nuevo movimiento corregido.
  - el sistema, internamente, maneja con metodos distintos los cambios y correcciones para cuando se modifica el saldo (o sea cambia monto o cuenta destino) porque debe modificar el saldo en los siguientes movimientos.


## Tech Stack
- **Framework:** Strapi (5.59.0)
- **Runtime:** Node.js (>=20)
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
