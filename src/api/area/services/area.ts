import { factories } from '@strapi/strapi';
import { errors } from '@strapi/utils';

const UID = 'api::area.area';
const GRUPO_UID = 'api::grupo.grupo';
const { ValidationError } = errors;

export default factories.createCoreService(UID, () => ({
  async delete(documentId: string, params: any = {}) {
    const groups = await strapi.db.query(GRUPO_UID).count({
      where: { area: { documentId } },
    });
    if (groups > 0) {
      throw new ValidationError('No se puede eliminar un área con grupos asociados');
    }
    return super.delete(documentId, params);
  },
}));
