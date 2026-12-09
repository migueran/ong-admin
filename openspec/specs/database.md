# Diseño de la Base de Datos
Este documento describe la estructura, tablas, tipos de datos y relaciones de la base de datos del proyecto.

---
## Data Models & ERD
### Tipos Globales
```typescript
// export type UserRole = 'admin' | 'writer' | 'reader';
export enum Currency = {
  ARS = 'ARS',
  USD = 'USD'
};
export enum TipoMovimiento {
  DEBE = 'DEBE',   // O 'DEBITO' / 'INGRESO'
  HABER = 'HABER', // O 'CREDITO' / 'EGRESO'
}
export enum TipoNaturaleza {
  DEUDORA = 'DEUDORA',
  ACREEDORA = 'ACREEDORA',
}
export enum TipoCuentaContable {
  ACTIVO = 'ACTIVO',
  PASIVO = 'PASIVO',
  PATRIMONIO = 'PATRIMONIO',
  INGRESO = 'INGRESO',
  EGRESO = 'EGRESO',
}
```

### Socio
- **Model:**
```typescript
  interface Socio {
    id: number;
    userId: User['id'] | null;
    name: string;
    surname: string;
    cuil: string;
    domicilio: string;
    description: string;
    mail: string;
    phone: string;
    active: boolean;
  }
```
- **Entity:**
```mermaid
  erDiagram
      SOCIO {
          int id PK
          int user_id FK "nullable"
          int grupo_id FK
          varchar name
          varchar surname
          varchar cuil
          text domicilio
          text description
          text mail
          text phone
          boolean active
      }
      USUARIO o|--o| SOCIO : "vinculado a (opcional)"
      GRUPO ||--o{ SOCIO : "asociado a"
```
### Grupo
- **Model:**
```typescript
  interface Grupo {
    id: number;
    name: string;
    rsgId: Socio['id'] | null;
    alternoId: Socio['id'] | null;
    areaId: Area['id'];
    description: string;
    ubicacion: string;
  }
```
- **Entity:**
```mermaid
  erDiagram
      GRUPO {
          int id PK
          int rsg_id FK "nullable"
          int alterno_id FK "nullable"
          int area_id FK
          varchar name
          text description
          text ubicacion
      }
      SOCIO o|--o| GRUPO : "referente RSG de (opcional)"
      SOCIO o|--o| GRUPO : "referente alterno de (opcional)"
      AREA ||--o{ GRUPO : "pertenece a"
```
### Area
- **Model:**
```typescript
  interface Area {
    id: number;
    name: string;
    description: string;
  }
```
- **Entity:**
```mermaid
  erDiagram
      AREA {
          int id PK
          varchar name
          text description
      }
```
### CuentaContable
- **Model:**
```typescript
  interface CuentaContable {
    id: number;
    codigo: string;
    nombre: string;
    parent: string | null; // documentId de CuentaContable
    level: number;
    naturaleza: TipoNaturaleza;
    typeCuenta: TipoCuentaContable;
    isAttributable: boolean;
    bloqueado: boolean;
    currency: Currency
  }
```
- **Entity:**
```mermaid
  erDiagram
      CUENTACONTABLE {
        int id PK
        varchar codigo
        varchar nombre
        string parent_document_id FK "documentId"
        int level
        varchar naturaleza "enum: DEUDORA | ACREEDORA"
        varchar type_cuenta "enum: ACTIVO | PASIVO | PATRIMONIO | INGRESO | EGRESO"
        boolean is_attributable
        boolean bloqueado "default false"
        varchar currency "enum: ARS | USD"
      }
      CUENTACONTABLE ||--o{ CUENTACONTABLE : "parent por documentId"
```
### Movimiento
- **Model:**
```typescript
  interface Movimiento {
    id: number;
    cuenta: Cuenta['id'];
    date: Date | string;
    type: TipoMovimiento;
    amount: number;
    currency: Currency;
    saldo: number;
    bloqueado: boolean; // default false
    userId: AdminUser['id']; // usuario admin logueado
  }
```
- **Entity:**
```mermaid
  erDiagram
      MOVIMIENTO {
          int id PK
          int cuenta_id FK
          timestamp date
          varchar type "enum: DEBE | HABER"
          decimal amount
          varchar currency "enum: ARS | USD"
          decimal saldo
          boolean bloqueado "default false"
          int user_id FK "admin::user"
      }
      CUENTA ||--o{ MOVIMIENTO : "asociado a"
```
### Aporte
- **Model:**
```typescript
  interface Aporte {
    id: number;
    movimientoId: Movimiento['id'];
    description: string;
    grupoId: Grupo['id'];
  }
```
- **Entity:**
```mermaid
  erDiagram
      APORTE {
          int id PK
          int movimiento_id FK
          text description
          int grupo_id FK
      }
      MOVIMIENTO ||--|| APORTE : "asociado a"
      GRUPO ||--o{ APORTE : "asociado a"
```
### Espontaneo
- **Model:**
```typescript
  interface Espontaneo {
    id: number;
    movimientoId: Movimiento['id'];
    description: string;
    aportante: string;
  }
```
- **Entity:**
```mermaid
  erDiagram
      ESPONTANEO {
          int id PK
          int movimiento_id FK
          text description
          text aportante
      }
      MOVIMIENTO ||--|| ESPONTANEO : "asociado a"
```
### Recibo
- **Model:**
```typescript
  interface Recibo {
    id: number;
    nroComprobante: string;
    movimientoId: Movimiento['id'];
    description: string;
  }
```
- **Entity:**
```mermaid
  erDiagram
      RECIBO {
          int id PK
          int movimiento_id FK
          text nro_comprobante
          text description
      }
      MOVIMIENTO ||--|| RECIBO : "asociado a"
```
### Proveedor
- **Model:**
```typescript
  interface Proveedor {
    id: number;
    cuit: string;
    name: string;
    domicilio: string;
    mail: string;
    phone: string;
    description: string;
  }
```
- **Entity:**
```mermaid
  erDiagram
      PROVEEDOR {
          int id PK
          varchar cuit
          varchar name
          text domicilio
          text mail
          text phone
          text description
      }
```
### Pago
- **Model:**
```typescript
  interface Pago {
    id: number;
    text: nroComprobante;
    proveedorId: Proveedor['id'];
    movimientoId: Movimiento['id'];
    description: string;
  }
```
- **Entity:**
```mermaid
  erDiagram
      PAGO {
          int id PK
          text nro_comprobante
          int proveedor_id FK
          int movimiento_id FK
          text description
      }
      PROVEEDOR ||--o{ PAGO : "asociado a"
      MOVIMIENTO ||--|| PAGO : "asociado a"
```
### Correccion
- **Model:**
```typescript
  interface Correccion {
    id: number;
    movimientoId: Movimiento['id'];
    movimientoCorregidoId: Movimiento['id'];
    type: TipoMovimiento;
    date: Date | string;
    description: string;
  }
```
- **Entity:**
```mermaid
  erDiagram
      CORRECCION {
          int id PK
          int movimiento_id FK
          int movimiento_corregido_id FK
          varchar type "enum: DEBE | HABER"
          timestamp date
          text description
      }
      MOVIMIENTO ||--|| CORRECCION : "asociado a"
      MOVIMIENTO ||--|| CORRECCION : "asociado al movimiento"
```

### Audit_log
- **Model:**
```typescript
  interface AuditLog {
    id: number;
    movimientoId: Movimiento['id'];
    beforeData: Record<string, unknown> | null;
    afterData:  Record<string, unknown> | null;
    changedFields: string[];
    userId: AdminUser['id'];
    error_message: string;
    timestamp: Date | string;
  }
```
- **Entity:**
```mermaid
  erDiagram
  AUDIT_LOG {
    int id PK
    int movimiento_id FK
    json before_data
    json after_data
    string[] changed_fields
    int user_id FK "admin::user"
    varchar error_message
    timestamp timestamp
  }
  MOVIMIENTO ||--o{ AUDIT_LOG : "registra"
```

### Banco
- **Model:**
```typescript
  interface Banco {
    id: number;
    cuit: string;
    name: string;
    description: string;
  }
```
- **Entity:**
```mermaid
  erDiagram
      BANCO {
        int id PK
        varchar cuit
        varchar name
        text description
      }
```
### Cuenta
- **Model:**
```typescript
  interface Cuenta {
    id: number;
    cbu: string;
    name: string;
    description: string;
    bancoId: Banco['id'] | null;
  }
```
- **Entity:**
```mermaid
  erDiagram
      CUENTA {
        int id PK
        int banco_id FK "nullable"
        varchar cbu
        varchar name
        text description
      }
      BANCO o|--o{ CUENTA : "pertenece a (opcional)"
```
