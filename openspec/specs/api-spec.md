# Especificación de la API

Este documento detalla los endpoints, contratos de datos y códigos de estado para los servicios del proyecto.

## 🚀 Base URL
*   **Desarrollo:** `http://localhost:1337/api/`
*   **Producción:** `https://naranom.ong/administracion`
---

## 🔒 Autenticación
Todas las rutas protegidas requieren el encabezado:
`Authorization: Bearer <JWT_TOKEN>`

## Endpoints (RESTful Standard)
### Auth
  - `POST /auth/login`
  - `POST /auth/register`

### Users
  - `GET /users`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `GET /users/[id]`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `POST /users`
    *   **Método:** `POST`
    *   **Autenticación Requerida:** Sí

  - `PUT /users/[id]`
    *   **Método:** `PUT`
    *   **Autenticación Requerida:** Sí

  - `DELETE /users/[id]`
    *   **Método:** `DELETE`
    *   **Autenticación Requerida:** Sí

### Socio
  - `GET /socios`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `GET /socios/[id]`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `POST /socios`
    *   **Método:** `POST`
    *   **Autenticación Requerida:** Sí

  - `PUT /socios/[id]`
    *   **Método:** `PUT`
    *   **Autenticación Requerida:** Sí

  - `DELETE /socios/[id]`
    *   **Método:** `DELETE`
    *   **Autenticación Requerida:** Sí

### Grupo
  - `GET /grupos`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `GET /grupos/[id]`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `POST /grupos`
    *   **Método:** `POST`
    *   **Autenticación Requerida:** Sí

  - `PUT /grupos/[id]`
    *   **Método:** `PUT`
    *   **Autenticación Requerida:** Sí

  - `DELETE /grupos/[id]`
    *   **Método:** `DELETE`
    *   **Autenticación Requerida:** Sí

### Movimiento
  - `GET /movimientos`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

    - `GET /movimientos?startDate=2026-01-01&endDate=2026-01-31`
      *   **Método:** `GET`
      *   **Autenticación Requerida:** Sí

    - `GET /movimientos?grupoId=[id]`
      *   **Método:** `GET`
      *   **Autenticación Requerida:** Sí

  - `GET /movimientos/[id]`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `POST /movimientos`
    *   **Método:** `POST`
    *   **Autenticación Requerida:** Sí

  - `PUT /movimientos/[id]`
    *   **Método:** `PUT`
    *   **Autenticación Requerida:** Sí
    * **Nota:**: Una modificacion de un movimiento no bloqueado genera automaticamente un audit log con el registro de los cambios. Un movimiento bloqueado no se puede modificar, se anula y genera otro movimiento con los datos modificados y una correccion que los enlaza.

  - `DELETE /movimientos/[id]`
    *   **Método:** `DELETE`
    *   **Autenticación Requerida:** Sí
    *   **Nota:** siempre rechazado; los movimientos no se pueden eliminar (solo se anulan internamente mediante una corrección).

  - `GET /movimientos/reporte?cuenta=[documentId]&desde=YYYY-MM-DD&hasta=YYYY-MM-DD&page=[n]` (admin)
    *   **Descripción:** movimientos paginados con `origen` (Recibo, Aporte, Espontáneo, Corrección, Pago, Sin origen), `detalle`, `debe` y `haber`.

  - `GET /movimientos/exportar?cuenta=&desde=&hasta=` (admin)
    *   **Descripción:** descarga `movimientos.xlsx` con todos los movimientos filtrados.

### Correccion
  - `GET /correcciones`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

    - `GET /correcciones?startDate=2026-01-01&endDate=2026-01-31`
      *   **Método:** `GET`
      *   **Autenticación Requerida:** Sí

    - `GET /correcciones?MovimientoId=[id]`
      *   **Método:** `GET`
      *   **Autenticación Requerida:** Sí

    - `GET /correcciones?UserId=[id]`
      *   **Método:** `GET`
      *   **Autenticación Requerida:** Sí

  - `GET /correcciones/[id]`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `POST /correcciones`
    *   **Método:** `POST`
    *   **Autenticación Requerida:** Sí

  - `PUT /correcciones/[id]`
    *   **Método:** `PUT`
    *   **Autenticación Requerida:** Sí

  - `DELETE /correcciones/[id]`
    *   **Método:** `DELETE`
    *   **Autenticación Requerida:** Sí
    *   **Nota:** siempre rechazado; los correcciones no se pueden eliminar.

  - `GET /correcciones/reporte?cuenta=[documentId]&desde=YYYY-MM-DD&hasta=YYYY-MM-DD&page=[n]` (admin)
    *   **Descripción:** correcciones paginados con `origen` (Recibo, Aporte, Espontáneo, Movimiento, Pago, Sin origen), `detalle`, `debe` y `haber`.

### Audit Log
  - `GET /audit-logs`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

    - `GET /audit-logs?startDate=2026-01-01&endDate=2026-01-31`
      *   **Método:** `GET`
      *   **Autenticación Requerida:** Sí

    - `GET /audit-logs?MovimientoId=[id]`
      *   **Método:** `GET`
      *   **Autenticación Requerida:** Sí

    - `GET /audit-logs?UserId=[id]`
      *   **Método:** `GET`
      *   **Autenticación Requerida:** Sí

  - `GET /audit-logs/[id]`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `POST /audit-logs`
    *   **Método:** `POST`
    *   **Autenticación Requerida:** Sí

  - `PUT /audit-logs/[id]`
    *   **Método:** `PUT`
    *   **Autenticación Requerida:** Sí

  - `DELETE /audit-logs/[id]`
    *   **Método:** `DELETE`
    *   **Autenticación Requerida:** Sí
    *   **Nota:** siempre rechazado; los audit-logs no se pueden eliminar.

  - `GET /audit-logs/reporte?cuenta=[documentId]&desde=YYYY-MM-DD&hasta=YYYY-MM-DD&page=[n]` (admin)
    *   **Descripción:** audit-logs paginados con `origen` (Recibo, Aporte, Espontáneo, Movimiento, Pago, Sin origen), `detalle`, `debe` y `haber`.

### Aporte
  - `GET /aportes`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

    - `GET /aportes?startDate=2026-01-01&endDate=2026-01-31`
      *   **Método:** `GET`
      *   **Autenticación Requerida:** Sí

    - `GET /aportes?grupoId=[id]`
      *   **Método:** `GET`
      *   **Autenticación Requerida:** Sí

  - `GET /aportes/[id]`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `POST /aportes`
    *   **Método:** `POST`
    *   **Autenticación Requerida:** Sí

  - `PUT /aportes/[id]`
    *   **Método:** `PUT`
    *   **Autenticación Requerida:** Sí
    *   **Descripción:** `data.date` modifica la fecha del movimiento asociado; el aporte no almacena una fecha propia.

  - `DELETE /aportes/[id]`
    *   **Método:** `DELETE`
    *   **Autenticación Requerida:** Sí

### Espontaneo
  - `GET /espontaneos`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

    - `GET /espontaneos?startDate=2026-01-01&endDate=2026-01-31`
      *   **Método:** `GET`
      *   **Autenticación Requerida:** Sí

  - `GET /espontaneos/[id]`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `POST /espontaneos`
    *   **Método:** `POST`
    *   **Autenticación Requerida:** Sí

  - `PUT /espontaneos/[id]`
    *   **Método:** `PUT`
    *   **Autenticación Requerida:** Sí
    *   **Descripción:** acepta `data.description`, `data.aportante` y `data.date`; la fecha y el bloqueo pertenecen al movimiento asociado.

  - `DELETE /espontaneos/[id]`
    *   **Método:** `DELETE`
    *   **Autenticación Requerida:** Sí

### Recibo
  - `GET /recibos`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

    - `GET /recibos?startDate=2026-01-01&endDate=2026-01-31`
      *   **Método:** `GET`
      *   **Autenticación Requerida:** Sí

  - `GET /recibos/[id]`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `POST /recibos`
    *   **Método:** `POST`
    *   **Autenticación Requerida:** Sí

  - `PUT /recibos/[id]`
    *   **Método:** `PUT`
    *   **Autenticación Requerida:** Sí
    *   **Descripción:** acepta `data.description`, `data.nroComprobante` y `data.date`. La fecha y el bloqueo pertenecen al movimiento asociado. Rechaza cambios si el movimiento está bloqueado y registra la actualización en auditoría.

  - `DELETE /recibos/[id]`
    *   **Método:** `DELETE`
    *   **Autenticación Requerida:** Sí

### Pago
  - `GET /pagos`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

    - `GET /pagos?startDate=2026-01-01&endDate=2026-01-31`
      *   **Método:** `GET`
      *   **Autenticación Requerida:** Sí

    - `GET /pagos?proveedorId=[id]`
      *   **Método:** `GET`
      *   **Autenticación Requerida:** Sí

  - `GET /pagos/[id]`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `POST /pagos`
    *   **Método:** `POST`
    *   **Autenticación Requerida:** Sí

  - `PUT /pagos/[id]`
    *   **Método:** `PUT`
    *   **Autenticación Requerida:** Sí
    *   **Descripción:** acepta `data.description`, `data.proveedor`, `data.nroComprobante` y `data.date`. El proveedor debe existir; la fecha y el bloqueo pertenecen al movimiento asociado. Rechaza cambios si el movimiento está bloqueado y registra la actualización en auditoría.

  - `DELETE /pagos/[id]`
    *   **Método:** `DELETE`
    *   **Autenticación Requerida:** Sí

### Proveedor
  - `GET /proveedores`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `GET /proveedores/[id]`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `POST /proveedores`
    *   **Método:** `POST`
    *   **Autenticación Requerida:** Sí

  - `PUT /proveedores/[id]`
    *   **Método:** `PUT`
    *   **Autenticación Requerida:** Sí

  - `DELETE /proveedores/[id]`
    *   **Método:** `DELETE`
    *   **Autenticación Requerida:** Sí

### Banco
  - `GET /bancos`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `GET /bancos/[id]`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `POST /bancos`
    *   **Método:** `POST`
    *   **Autenticación Requerida:** Sí

  - `PUT /bancos/[id]`
    *   **Método:** `PUT`
    *   **Autenticación Requerida:** Sí

  - `DELETE /bancos/[id]`
    *   **Método:** `DELETE`
    *   **Autenticación Requerida:** Sí

### Cuenta
  - `GET /cuentas`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `GET /cuentas/[id]`
    *   **Método:** `GET`
    *   **Autenticación Requerida:** Sí

  - `POST /cuentas`
    *   **Método:** `POST`
    *   **Autenticación Requerida:** Sí

  - `PUT /cuentas/[id]`
    *   **Método:** `PUT`
    *   **Autenticación Requerida:** Sí

  - `DELETE /cuentas/[id]`
    *   **Método:** `DELETE`
    *   **Autenticación Requerida:** Sí

<!-- ---

## 📂 Recursos: Usuarios (`/users`)

### 1. Obtener Perfil de Usuario
Retorna la información del usuario autenticado basado en el token.
*   **Método:** `GET`
*   **Autenticación Requerida:** Sí

#### 📥 Respuesta Exitosa (`200 OK`)
```json
{
  "status": "success",
  "data": {
    "id": "usr_9f8d7e6c",
    "name": "Alex Doe",
    "email": "alex@example.com",
    "role": "admin",
    "created_at": "2026-03-15T08:30:00Z"
  }
}
```

#### ❌ Respuestas de Error
*   **`401 Unauthorized`**: Token inválido o expirado.
    ```json
    { "error": "Token de autenticación inválido o ausente." }
    ```

---

### 2. Crear Nuevo Usuario
Registra un usuario en el sistema.
*   **Método:** `POST`
*   **Autenticación Requerida:** No

##POST 📤 Cuerpo de la Petición (Payload)
```json
{
  "name": "Alex Doe",
  "email": "alex@example.com",
  "password": "PasswordSegura123!"
}
```

#### 📥 Respuesta Exitosa (`201 Created`)
```json
{
  "status": "success",
  "message": "Usuario creado correctamente.",
  "data": {
    "id": "usr_9f8d7e6c"
  }
}
```

#### ❌ Respuestas de Error
*   **`400 Bad Request`**: Campos obligatorios faltantes o correo duplicado. -->
