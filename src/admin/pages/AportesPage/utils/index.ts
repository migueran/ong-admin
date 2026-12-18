import { Doc } from "../../../api";
import { ahoraLocal, fechaHoraInput } from "../../../components/Date";

type FormValues = {
  cuentaId: string;
  grupoId: string;
  amount: string;
  date: string;
  description: string;
};

const INITIAL_VALUES: FormValues = {
  cuentaId: '',
  grupoId: '',
  amount: '',
  date: '',
  description: '',
};

const buildInitialValues = (doc: Doc | 'nuevo'): FormValues => {
  if (doc === 'nuevo') {
    return {
      ...INITIAL_VALUES,
      date: ahoraLocal(),
    };
  }

  return {
    cuentaId: doc.movimiento?.cuenta?.documentId ?? '',
    grupoId: doc.grupo?.documentId ?? '',
    amount: '',
    date: fechaHoraInput(doc.movimiento?.date),
    description: doc.description ?? '',
  };
};

type MovimientosApi = {
  registrar: (body: Record<string, unknown>) => Promise<unknown>;
  actualizar: (documentId: string, body: Record<string, unknown>) => Promise<unknown>;
};

export { FormValues, INITIAL_VALUES, buildInitialValues, MovimientosApi };
