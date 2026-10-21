import { factories } from '@strapi/strapi';
import { assertSinDetalle, assertTipo, getMovimiento } from '../../../utils/movimientos';

export default factories.createCoreService('api::pago.pago', () => ({
  async create(params: any) {
    const movimiento = await getMovimiento(params?.data?.movimiento);
    assertTipo(movimiento, 'DEBE');
    await assertSinDetalle(movimiento);
    return super.create(params);
  },
}));
