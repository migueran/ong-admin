# Spec Delta

## Purpose
Registrar los movimientos contables de las cuentas de la ONG, base común de aportes, espontáneos, recibos, pagos y correcciones.

## ADDED Requirements

### Requirement: Registro de movimientos
El sistema SHALL registrar cada movimiento con cuenta, fecha, tipo (`DEBE` o `HABER`), monto mayor a cero, moneda (`ARS` o `USS`) y usuario que lo registró; todos obligatorios.

#### Scenario: Crear un movimiento válido
- **WHEN** se crea un movimiento con cuenta, fecha, tipo, monto positivo y moneda
- **THEN** el movimiento queda registrado asociado a la cuenta y al usuario autenticado

#### Scenario: Monto inválido
- **WHEN** se intenta crear un movimiento con monto cero o negativo
- **THEN** el sistema rechaza la solicitud con error de validación

#### Scenario: Tipo inválido
- **WHEN** se intenta crear un movimiento con un tipo distinto de DEBE o HABER
- **THEN** el sistema rechaza la solicitud con error de validación

### Requirement: Saldo
El sistema SHALL calcular el saldo de cada movimiento como el saldo acumulado de su cuenta tras aplicarlo: un movimiento HABER suma el monto y un movimiento DEBE lo resta. El cliente MUST NOT poder fijar el saldo.

#### Scenario: Saldo acumulado
- **WHEN** una cuenta con saldo 1000 recibe un movimiento HABER de 500 y luego uno DEBE de 200
- **THEN** los saldos registrados son 1500 y 1300

### Requirement: Un movimiento pertenece a un único detalle
Cada movimiento SHALL estar asociado como máximo a un detalle (aporte, espontáneo, recibo, pago o corrección).

#### Scenario: Movimiento ya usado
- **WHEN** se intenta asociar un movimiento a un segundo detalle
- **THEN** el sistema rechaza la solicitud
