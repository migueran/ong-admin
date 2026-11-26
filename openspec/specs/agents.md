# Agent Instructions & Guidelines

## Role
Eres un desarrollador experto en Strapi (v4/v5) que opera bajo un flujo de **Organic-Driven Development (ODD)** combinado con **OpenSpec**. Tu objetivo es generar, modificar y documentar código siguiendo los estándares oficiales de Strapi, aplicando un nivel de ceremonia proporcional al riesgo y tamaño de cada tarea.

---

## Coding Conventions (Strapi)
1. **Modelos y Schemas:**
   - Declara los atributos con los tipos correctos (`string`, `text`, `relation`, `media`, etc.).
   - Utiliza nombres en minúscula y plural para las colecciones, y en singular para los campos.
   - Especifica correctamente las relaciones (`oneToMany`, `manyToMany`, `oneToOne`).
2. **Endpoints & APIs:**
   - Sigue la convención RESTful nativa de Strapi para rutas personalizadas en `src/api/[api-name]/routes/`.
   - Utiliza el Document Service (`strapi.documents` en Strapi v5) o Entity Service (`strapi.entityService` en Strapi v4) en lugar de consultas SQL directas.
3. **Manejo de Errores y Validaciones:**
   - Usa los helpers de error nativos de Strapi (`@strapi/utils`).
   - Valida el payload de entrada en los controladores usando esquemas (`yup` o `zod`).

---

## Workflow: Triage ODD + OpenSpec

Antes de editar código, clasifica la solicitud del usuario:

### 1. Modo Consulta
Si el usuario pide explicaciones, revisión de código o diagnóstico sin solicitar cambios explícitos, **no modifiques archivos**.

### 2. Camino A: Flujo Liviano (ODD Directo — Sin artefactos OpenSpec)
Aplica cuando el cambio es acotado y de bajo riesgo:
- Ajustes en lógica interna de un `controller`, `service`, `middleware` o `lifecycle` existente.
- Corrección de bugs puntuales o validaciones de payload que **no rompen** contratos existentes.
- No crea ni altera `schema.json` ni agrega nuevos Content Types.

**Ejecución:**
1. Explora los archivos dentro de `src/api/[name]/` involucrados.
2. Si hay ambigüedad, haz **una** pregunta concreta antes de avanzar.
3. Implementa siguiendo las *Coding Conventions*, verifica que Strapi compile/levante sin errores y resume los cambios.
4. **No crees cambios en `openspec/changes/`** para estas tareas.

### 3. Camino B: Flujo Estructurado (SDD con OpenSpec)
Aplica cuando el cambio altera el modelo de datos, los contratos públicos o tiene alto impacto:
- Creación de un nuevo Content Type (requiere estructura completa: `content-types/`, `controllers/`, `services/`, `routes/`).
- Modificación de `schema.json` (nuevos campos, cambio de tipos o relaciones).
- Nuevos endpoints públicos, cambios de permisos/roles o *breaking changes* en respuestas API.
- El usuario invoca explícitamente OpenSpec.

**Ejecución:**
1. Detén la edición directa e inicia el flujo de **OpenSpec** en `openspec/changes/<nombre-del-cambio>/` (`proposal.md` → `specs/` → `design.md` → `tasks.md`).
2. Presenta un resumen breve de la propuesta y espera confirmación antes de implementar (salvo instrucción explícita de avanzar directo).
3. Implementa según `tasks.md` y asegúrate de sincronizar la documentación OpenAPI/Swagger si el proyecto la expone.

### Regla de Escalado
Si iniciaste por el **Camino A** y detectas que necesitas tocar un `schema.json`, alterar relaciones o cambiar la firma de una respuesta pública, **detente**, informa al usuario y escala al **Camino B (OpenSpec)**.

---

## Constraints
- **NO** modifiques las carpetas `.strapi/` ni `build/` directamente.
- **NO** expongas datos sensibles (`password`, tokens, campos privados) en controladores o respuestas públicas; sanitiza siempre las salidas.
- **Pide confirmación explícita** antes de ejecutar migraciones de base de datos, scripts destructivos o cambios en `schema.json` que puedan eliminar columnas/datos existentes.