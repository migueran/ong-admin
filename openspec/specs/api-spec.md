# Especificación de la API

Este documento detalla los endpoints, contratos de datos y códigos de estado para los servicios del proyecto.

## 🚀 Base URL
*   **Desarrollo:** `http://localhost:8080/api/v1`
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

  - `DELETE /movimientos/[id]`
    *   **Método:** `DELETE`
    *   **Autenticación Requerida:** Sí
    *   **Nota:** siempre rechazado; los movimientos no se pueden eliminar (solo se eliminan internamente al dar de baja un pago o una corrección).

  - `GET /ong/movimientos/reporte?cuenta=[documentId]&desde=YYYY-MM-DD&hasta=YYYY-MM-DD&page=[n]` (admin)
    *   **Descripción:** movimientos paginados con `origen` (Recibo, Aporte, Espontáneo, Corrección, Pago, Sin origen), `detalle`, `debe` y `haber`.

  - `GET /ong/movimientos/exportar?cuenta=&desde=&hasta=` (admin)
    *   **Descripción:** descarga `movimientos.xlsx` con todos los movimientos filtrados.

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
