import IngresoPage from '../components/IngresoPage';
import { UIDS } from '../api';

const EspontaneosPage = () => (
  <IngresoPage
    uid={UIDS.espontaneo}
    recurso="espontaneos"
    titulo="Espontaneos"
    singular="Espontáneo"
    campos={[{ key: 'aportante', label: 'Aportante', kind: 'multiline' }]}
  />
);

export default EspontaneosPage;
