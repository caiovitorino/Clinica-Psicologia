import { Eye, Pencil } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Patient } from '../types/patient'
import { formatPatientDate } from '../utils/patientFormat'
import { PatientSituationAction } from './PatientSituationAction'
import { PatientStatusBadge } from './PatientStatusBadge'

interface PatientTableProps {
  patients: Patient[]
  onSituationChange?: (patient: Patient) => void | Promise<void>
  isSituationPending?: boolean
  pendingPatientId?: number | null
}

const actionClassName =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-2.5 py-2 text-xs font-semibold text-ink-700 transition-colors hover:border-sage-300 hover:bg-sage-50 hover:text-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400'

function PatientContacts({ patient }: { patient: Patient }) {
  if (!patient.email && !patient.telefone) return null

  return (
    <div className="mt-0.5 flex flex-col gap-0.5 text-xs text-ink-500">
      {patient.email && <span className="break-all">{patient.email}</span>}
      {patient.telefone && <span>{patient.telefone}</span>}
    </div>
  )
}

export function PatientTable({
  patients,
  onSituationChange,
  isSituationPending = false,
  pendingPatientId = null,
}: PatientTableProps) {
  function isPendingFor(patient: Patient) {
    return isSituationPending && pendingPatientId === patient.id
  }

  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Pacientes cadastrados</caption>
          <thead className="border-b border-line bg-table-head text-xs text-ink-500">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                Paciente
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">
                Nascimento
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Situação
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-divider bg-surface">
            {patients.map((patient) => (
              <tr key={patient.id} className="transition-colors hover:bg-sage-50/60">
                <td className="px-4 py-3 align-top">
                  <p className="font-medium text-ink-900">{patient.nome}</p>
                  <PatientContacts patient={patient} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 align-top text-ink-700">
                  {formatPatientDate(patient.data_nascimento)}
                </td>
                <td className="px-4 py-3 align-top">
                  <PatientStatusBadge situacao={patient.situacao} />
                </td>
                <td className="px-4 py-3 align-top text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      to={`/patients/${patient.id}`}
                      aria-label={`Visualizar ${patient.nome}`}
                      title="Visualizar"
                      className={actionClassName}
                    >
                      <Eye aria-hidden="true" className="h-4 w-4 shrink-0" />
                      <span className="hidden lg:inline">Visualizar</span>
                    </Link>
                    <Link
                      to={`/patients/${patient.id}/edit`}
                      aria-label={`Editar ${patient.nome}`}
                      title="Editar"
                      className={actionClassName}
                    >
                      <Pencil aria-hidden="true" className="h-4 w-4 shrink-0" />
                      <span className="hidden lg:inline">Editar</span>
                    </Link>
                    <PatientSituationAction
                      patient={patient}
                      isPending={isPendingFor(patient)}
                      onConfirm={() => onSituationChange?.(patient)}
                      className={actionClassName}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {patients.map((patient) => (
          <li key={patient.id} className="rounded-xl border border-line bg-surface p-4 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-ink-900">{patient.nome}</p>
                <p className="mt-1 text-xs text-ink-500">
                  Nascimento: {formatPatientDate(patient.data_nascimento)}
                </p>
              </div>
              <PatientStatusBadge situacao={patient.situacao} />
            </div>

            <PatientContacts patient={patient} />

            <div className="mt-4 flex gap-2 border-t border-line pt-3">
              <Link
                to={`/patients/${patient.id}`}
                aria-label={`Visualizar ${patient.nome}`}
                className={`${actionClassName} flex-1`}
              >
                <Eye aria-hidden="true" className="h-4 w-4 shrink-0" />
                Visualizar
              </Link>
              <Link
                to={`/patients/${patient.id}/edit`}
                aria-label={`Editar ${patient.nome}`}
                className={`${actionClassName} flex-1`}
              >
                <Pencil aria-hidden="true" className="h-4 w-4 shrink-0" />
                Editar
              </Link>
              <PatientSituationAction
                patient={patient}
                isPending={isPendingFor(patient)}
                onConfirm={() => onSituationChange?.(patient)}
                className={`${actionClassName} flex-1`}
              />
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
