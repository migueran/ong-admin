'use strict';

const TIPOS = ['recibo', 'pago', 'espontaneo', 'correccion'];

module.exports = {
  async up(knex, db) {
    const movimiento = db.metadata.get('api::movimiento.movimiento');
    const detalles = [];

    for (const tipo of TIPOS) {
      const detalle = db.metadata.get(`api::${tipo}.${tipo}`);
      if (!(await knex.schema.hasTable(detalle.tableName))) continue;
      const relacion = detalle.attributes.movimiento.joinTable;
      if (!relacion || !(await knex.schema.hasTable(movimiento.tableName)) ||
          !(await knex.schema.hasTable(relacion.name)) ||
          !(await knex.schema.hasColumn(detalle.tableName, 'bloqueado'))) {
        return;
        // throw new Error(`No se puede migrar el bloqueo de ${tipo}: falta la columna o relación original`);
      }

      const bloqueados = () => knex(detalle.tableName).where(`${detalle.tableName}.bloqueado`, true);
      const sinMovimiento = await bloqueados()
        .leftJoin(relacion.name, `${relacion.name}.${relacion.joinColumn.name}`, `${detalle.tableName}.id`)
        .leftJoin(movimiento.tableName, `${movimiento.tableName}.id`, `${relacion.name}.${relacion.inverseJoinColumn.name}`)
        .whereNull(`${movimiento.tableName}.id`)
        .first(`${detalle.tableName}.id`);
      if (sinMovimiento) throw new Error(`El ${tipo} bloqueado ${sinMovimiento.id} no tiene movimiento asociado`);
      detalles.push({ detalle, relacion });
    }

    if (!detalles.length) return;
    if (!(await knex.schema.hasColumn(movimiento.tableName, 'bloqueado'))) {
      await knex.schema.alterTable(movimiento.tableName, (table) => {
        table.boolean('bloqueado').defaultTo(false);
      });
    }

    for (const { detalle, relacion } of detalles) {
      const ids = knex(detalle.tableName)
        .where(`${detalle.tableName}.bloqueado`, true)
        .join(relacion.name, `${relacion.name}.${relacion.joinColumn.name}`, `${detalle.tableName}.id`)
        .select(`${relacion.name}.${relacion.inverseJoinColumn.name}`);
      await knex(movimiento.tableName).whereIn('id', ids).update({ bloqueado: true });
    }
  },
};
