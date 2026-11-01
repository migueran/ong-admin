## ADDED Requirements

### Requirement: Alta de pago con movimiento
El formulario de alta de pago SHALL crear en una misma operación el Pago y su Movimiento. El Movimiento MUST tener `type = DEBE`, `currency = ARS`, `user` = usuario admin logueado, y `saldo` calculado. Esos campos MUST NOT mostrarse ni enviarse desde el formulario; el servidor los fija.

#### Scenario: Alta exitosa
- **WHEN** el usuario completa proveedor, cuenta, monto, fecha y nro de comprobante y guarda
- **THEN** se crean Movimiento (DEBE, ARS, usuario logueado) y Pago vinculados

#### Scenario: Fallo parcial
- **WHEN** falla la creación de cualquiera de los registros
- **THEN** no queda ningún registro parcial

#### Scenario: Valores forzados
- **WHEN** una petición envía `type`, `currency` o `user` distintos
- **THEN** el servidor los ignora y aplica DEBE, ARS y el usuario autenticado

### Requirement: Proveedor inline
El formulario de pago SHALL permitir seleccionar un proveedor existente o crear uno nuevo desde el mismo formulario.

#### Scenario: Proveedor inexistente
- **WHEN** el usuario elige "nuevo proveedor" y completa sus datos
- **THEN** el proveedor se crea junto con el pago y el movimiento

### Requirement: Modificación limitada a cuenta
La modificación de un pago SHALL permitir cambiar únicamente la `cuenta` del movimiento asociado, recalculando el saldo. Cualquier otro campo MUST rechazarse.

#### Scenario: Cambio de cuenta
- **WHEN** el usuario cambia la cuenta de un pago no bloqueado
- **THEN** el movimiento se mueve a la nueva cuenta y su saldo se recalcula

#### Scenario: Cambio de otro campo
- **WHEN** una petición modifica monto, fecha o proveedor
- **THEN** la API responde error de validación

### Requirement: Bloqueo de pago
`Pago.bloqueado` SHALL ser boolean con default `false`. Un pago bloqueado MUST NOT poder modificarse ni eliminarse.

#### Scenario: Pago bloqueado
- **WHEN** se intenta modificar o eliminar un pago con `bloqueado = true`
- **THEN** la operación es rechazada

### Requirement: Baja de pago
La baja de un pago SHALL eliminar también su movimiento, solo si el pago no está bloqueado y el movimiento es el último de su cuenta (para no corromper la cadena de saldos).

#### Scenario: Baja de movimiento intermedio
- **WHEN** el movimiento del pago no es el último de su cuenta
- **THEN** la baja es rechazada con mensaje explicativo

### Requirement: Visualización de saldo y usuario
El `saldo` SHALL mostrarse solo en la vista y en la modificación, nunca en el alta. El usuario del movimiento SHALL mostrarse en los listados de movimientos (incluido el de pagos).

#### Scenario: Alta sin saldo
- **WHEN** el usuario abre el formulario de alta
- **THEN** no ve saldo, tipo, moneda ni usuario

#### Scenario: Listado
- **WHEN** el usuario ve el listado de pagos/movimientos
- **THEN** cada fila muestra el usuario que lo registró
