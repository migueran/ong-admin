import IngresoPage from '../components/IngresoPage';
import { UIDS } from '../api';

const AportesPage = () => (
  <IngresoPage
    uid={UIDS.aporte}
    recurso="aportes"
    titulo="Aportes"
    singular="Aporte"
    campos={[{ key: 'grupo', label: 'Grupo', kind: 'grupo', required: true }]}
  />
);

export default AportesPage;
