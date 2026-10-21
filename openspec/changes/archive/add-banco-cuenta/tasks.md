# Tasks

## 1. Banco

- [x] 1.1 Crear `src/api/banco` con schema.json (name requerido, cuit, description, relación `cuentas`) y core controller, service y router

## 2. Cuenta

- [x] 2.1 Crear `src/api/cuenta` con schema.json (name requerido, cbu, description, relación `banco` manyToOne opcional) y core controller, service y router

## 3. Verificación

- [x] 3.1 Regenerar tipos, ejecutar `npm run build` y levantar Strapi verificando que las tablas y relaciones se crean en MySQL
- [ ] 3.2 Habilitar permisos del rol en desarrollo y probar el CRUD REST de ambas entidades con `populate`
