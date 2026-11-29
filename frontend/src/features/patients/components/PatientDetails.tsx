import type { ReactNode } from 'react'
import type { Patient } from '../types/patient'
import { formatPatientDate, formatPatientDateTime } from '../utils/patientFormat'
import { PatientStatusBadge } from './PatientStatusBadge'

interface DetailItemProps {
  label: string
  value: ReactNode
}

function DetailItem({ label, value }: DetailItemProps) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold tracking-wide text-ink-500 uppercase">{label}</dt>
      <dd className="mt-1 break-words text-sm text-ink-900">{value}</dd>
    </div>
  )
}

interface DetailsSectionProps {
  title: string
  children: ReactNode
}

function DetailsSection({ title, children }: DetailsSectionProps) {
  return (
    <section className="border-t border-line pt-5 first:border-t-0 first:pt-0">
      <h3 className="text-sm font-semibold text-ink-900">{title}</h3>
      <dl className="mt-4 grid gap-5 sm:grid-cols-2">{children}</dl>
    </section>
  )
}

export function PatientDetails({ patient }: { patient: Patient }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 className="truncate text-xl font-semibold text-ink-900">{patient.nome}</h3>
          <p className="mt-1 text-xs text-ink-500">Registro nº {patient.id}</p>
        </div>
        <PatientStatusBadge situacao={patient.situacao} />
      </div>

      <DetailsSection title="Dados pessoais">
        <DetailItem label="Nome" value={patient.nome} />
        <DetailItem label="Data de nascimento" value={formatPatientDate(patient.data_nascimento)} />
        <DetailItem label="Situação" value={<PatientStatusBadge situacao={patient.situacao} />} />
      </DetailsSection>

      <DetailsSection title="Contato">
        <DetailItem label="E-mail" value={patient.email ?? 'Não informado'} />
        <DetailItem label="Telefone" value={patient.telefone ?? 'Não informado'} />
        <DetailItem
          label="Contato de emergência"
          value={patient.contato_emergencia ?? 'Não informado'}
        />
      </DetailsSection>

      <DetailsSection title="Observações administrativas">
        <DetailItem
          label="Observações"
          value={
            patient.observacoes_administrativas ? (
              <span className="whitespace-pre-line">{patient.observacoes_administrativas}</span>
            ) : (
              'Nenhuma observação administrativa registrada.'
            )
          }
        />
      </DetailsSection>

      <DetailsSection title="Registro">
        <DetailItem label="Criado em" value={formatPatientDateTime(patient.criado_em)} />
        <DetailItem label="Atualizado em" value={formatPatientDateTime(patient.atualizado_em)} />
      </DetailsSection>
    </div>
  )
}
