import { factories } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import { enCola, refWhere } from '../../../utils/movimientos';

const { ValidationError } = errors;
const UID = 'api::movimiento.movimiento';

export default factories.createCoreService(UID, () => ({
  async create(params: any) {
    const data = params?.data ?? {};
    const amount = Number(data.amount);
    if (!(amount > 0)) {
      throw new ValidationError('amount debe ser mayor a cero');
    }
    if (data.type !== 'DEBE' && data.type !== 'HABER') {
      throw new ValidationError('type debe ser DEBE o HABER');
    }
    const where = refWhere(data.cuenta);
    if (!where) throw new ValidationError('cuenta es obligatoria');

    return enCola(() =>
      strapi.db.transaction(async () => {
        const cuenta = await strapi.db.query('api::cuenta.cuenta').findOne({ where });
        if (!cuenta) throw new ValidationError('cuenta no existe');

        const ultimo = await strapi.db
          .query(UID)
          .findOne({ where: { cuenta: { id: cuenta.id } }, orderBy: { id: 'desc' } });
        const previo = Number(ultimo?.saldo ?? 0);
        const signo = data.type === 'HABER' ? 1 : -1;
        const saldo = Math.round((previo + signo * amount) * 100) / 100;

        return super.create({ ...params, data: { ...data, saldo } });
      })
    );
  },
}));
