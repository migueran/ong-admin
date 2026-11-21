# Spec Delta

## Purpose

Permitir consultar los detalles de movimientos por cuenta y período de forma coherente entre las pantallas administrativas y sus listados paginados.

## ADDED Requirements

### Requirement: Filtrado por cuenta

El sistema SHALL permitir filtrar cada listado de recibos, pagos, rectificaciones, aportes y espontáneos por el identificador de la cuenta del movimiento asociado.

#### Scenario: Seleccionar una cuenta

- **WHEN** la persona selecciona una cuenta en uno de los listados
- **THEN** el listado muestra únicamente detalles cuyo movimiento pertenece a esa cuenta

#### Scenario: Seleccionar todas las cuentas

- **WHEN** la persona selecciona «Todas» o no selecciona una cuenta
- **THEN** el listado no restringe los resultados por cuenta

### Requirement: Filtrado por fechas

El sistema SHALL permitir filtrar cada listado por la fecha del detalle usando límites desde y hasta opcionales e inclusivos, interpretados en la zona horaria local del servidor.

#### Scenario: Fechas de límite incluidas

- **WHEN** se indican desde y hasta y existen detalles en ambos días límite
- **THEN** los detalles de esos días se incluyen junto con los comprendidos entre ellos

#### Scenario: Un solo límite

- **WHEN** se indica solo desde o solo hasta
- **THEN** se aplica únicamente el límite indicado

### Requirement: Composición y paginación de filtros

El sistema SHALL aplicar conjuntamente todos los filtros activos antes de paginar y calcular la cantidad total y el número de páginas sobre los resultados filtrados.

#### Scenario: Combinar filtros

- **WHEN** se seleccionan una cuenta y un período
- **THEN** solo se incluyen los detalles que cumplen ambas condiciones

#### Scenario: Resultados filtrados en varias páginas

- **WHEN** los resultados que cumplen los filtros ocupan más de una página
- **THEN** cada página contiene únicamente resultados coincidentes y la paginación refleja el total filtrado

#### Scenario: Cambiar un filtro desde otra página

- **WHEN** la persona cambia o limpia un filtro mientras está en una página posterior a la primera
- **THEN** el listado solicita y muestra la primera página de los resultados correspondientes a los filtros actuales

#### Scenario: Sin coincidencias

- **WHEN** ningún detalle cumple los filtros
- **THEN** el listado muestra cero resultados y una paginación coherente sin presentar datos anteriores como resultados actuales

### Requirement: Independencia del formulario

El sistema SHALL mantener independiente la cuenta del filtro de listado de la cuenta elegida para crear o editar un detalle.

#### Scenario: Abrir o cancelar un formulario

- **WHEN** la persona abre o cancela un formulario de alta o edición
- **THEN** la cuenta filtrada y los demás filtros del listado permanecen sin cambios

#### Scenario: Guardar un formulario

- **WHEN** se guarda correctamente un detalle con una cuenta elegida en el formulario
- **THEN** se conserva esa cuenta en la operación y el listado se actualiza respetando los filtros activos

### Requirement: Compatibilidad del listado

El sistema SHALL mantener las rutas de listado existentes y la estructura de respuesta con resultados y paginación, tanto con filtros como sin ellos.

#### Scenario: Consulta sin filtros

- **WHEN** un cliente solicita el listado existente sin parámetros de filtro
- **THEN** recibe el listado no filtrado con la estructura y paginación existentes

#### Scenario: Consultas superpuestas

- **WHEN** una solicitud de filtros anteriores termina después de una solicitud de filtros más recientes
- **THEN** la respuesta anterior no reemplaza los resultados correspondientes a los filtros actuales
