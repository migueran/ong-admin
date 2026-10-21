# Tasks

## 1. Area

- [x] 1.1 Crear `src/api/area` con schema.json (name requerido, description) y core controller, service y router
- [x] 1.2 Agregar la relación `grupos` (oneToMany, mappedBy `area`)

## 2. Grupo

- [x] 2.1 Crear `src/api/grupo` con schema.json (name requerido, description, ubicacion) y core controller, service y router
- [x] 2.2 Agregar relaciones `area` (manyToOne requerida), `socios` (oneToMany, mappedBy `grupo`), `rsg` y `alterno` (oneToOne opcionales hacia socio)

## 3. Socio

- [x] 3.1 Crear `src/api/socio` con schema.json (name, surname requeridos; cuil, domicilio, description, mail, phone; active default true) y core controller, service y router
- [x] 3.2 Agregar relaciones `grupo` (manyToOne requerida, inversedBy `socios`) y `user` (oneToOne opcional a `plugin::users-permissions.user`)

## 4. Verificación

- [x] 4.1 Ejecutar `npm run build` y levantar Strapi verificando que las tablas y relaciones se crean en MySQL
- [ ] 4.2 Habilitar permisos del rol en desarrollo y probar el CRUD REST de las tres entidades con `populate`
