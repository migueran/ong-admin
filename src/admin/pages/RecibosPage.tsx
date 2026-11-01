import IngresoPage from '../components/IngresoPage';
import { UIDS } from '../api';

const RecibosPage = () => (
  <IngresoPage
    uid={UIDS.recibo}
    recurso="recibos"
    titulo="Recibos"
    singular="Recibo"
    campos={[{ key: 'nroComprobante', label: 'Nro de comprobante', required: true }]}
  />
);

export default RecibosPage;
