import { factories } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import { assertSinDetalle, assertTipo, getMovimiento } from '../../../utils/movimientos';

const { ValidationError } = errors;

export default factories.createCoreService('api::correccion.correccion', () => ({
  async create(params: any) {
    const data = params?.data ?? {};
    if (data.type !== 'DEBE' && data.type !== 'HABER') {
      throw new ValidationError('type debe ser DEBE o HABER');
    }
    const movimiento = await getMovimiento(data.movimiento);
    assertTipo(movimiento, data.type);
    const corregido = await getMovimiento(data.movimientoCorregido, 'movimientoCorregido');
    if (corregido.id === movimiento.id) {
      throw new ValidationError('movimientoCorregido debe ser distinto de movimiento');
    }
    await assertSinDetalle(movimiento);
    return super.create(params);
  },
}));
