'use strict';

module.exports = {
  async up(knex, db) {
    const aporte = db.metadata.get('api::aporte.aporte');
    const movimiento = db.metadata.get('api::movimiento.movimiento');
    const relacion = aporte.attributes.movimiento.joinTable;

    if (!(await knex.schema.hasTable(aporte.tableName))) return;
    if (!relacion || !(await knex.schema.hasTable(movimiento.tableName)) ||
        !(await knex.schema.hasTable(relacion.name)) ||
        !(await knex.schema.hasColumn(aporte.tableName, 'bloqueado'))) {
      return;
      // throw new Error('No se puede migrar el bloqueo de aportes: falta la columna o relación original');
    }

    const aportesBloqueados = () => knex(aporte.tableName)
      .where(`${aporte.tableName}.bloqueado`, true);
    const sinMovimiento = await aportesBloqueados()
      .leftJoin(relacion.name, `${relacion.name}.${relacion.joinColumn.name}`, `${aporte.tableName}.id`)
      .leftJoin(movimiento.tableName, `${movimiento.tableName}.id`, `${relacion.name}.${relacion.inverseJoinColumn.name}`)
      .whereNull(`${movimiento.tableName}.id`)
      .first(`${aporte.tableName}.id`);
    if (sinMovimiento) throw new Error(`El aporte bloqueado ${sinMovimiento.id} no tiene movimiento asociado`);

    if (!(await knex.schema.hasColumn(movimiento.tableName, 'bloqueado'))) {
      await knex.schema.alterTable(movimiento.tableName, (table) => {
        table.boolean('bloqueado').defaultTo(false);
      });
    }

    const ids = aportesBloqueados()
      .join(relacion.name, `${relacion.name}.${relacion.joinColumn.name}`, `${aporte.tableName}.id`)
      .select(`${relacion.name}.${relacion.inverseJoinColumn.name}`);
    await knex(movimiento.tableName).whereIn('id', ids).update({ bloqueado: true });
  },
};
