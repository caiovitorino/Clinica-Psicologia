import type { Psychologist } from '../types/psychologist'
import { PsychologistStatusBadge } from './PsychologistStatusBadge'

interface PsychologistTableProps {
  psychologists: Psychologist[]
}

export function PsychologistTable({ psychologists }: PsychologistTableProps) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Psicólogos cadastrados</caption>
          <thead className="border-b border-line bg-table-head text-xs text-ink-500">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                Nome
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Email
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                CRP
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Área de atuação
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Situação
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-divider bg-surface">
            {psychologists.map((psychologist) => (
              <tr key={psychologist.id} className="transition-colors hover:bg-sage-50/60">
                <td className="px-4 py-3 align-top font-medium text-ink-900">
                  {psychologist.usuario.nome}
                </td>
                <td className="px-4 py-3 align-top">
                  <span className="break-all text-ink-700">{psychologist.usuario.email}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 align-top text-ink-700">
                  {psychologist.crp}
                </td>
                <td className="px-4 py-3 align-top text-ink-700">{psychologist.area_atuacao}</td>
                <td className="px-4 py-3 align-top">
                  <PsychologistStatusBadge situacao={psychologist.usuario.situacao} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {psychologists.map((psychologist) => (
          <li key={psychologist.id} className="rounded-xl border border-line bg-surface p-4 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-ink-900">{psychologist.usuario.nome}</p>
                <p className="mt-1 break-all text-xs text-ink-500">{psychologist.usuario.email}</p>
              </div>
              <PsychologistStatusBadge situacao={psychologist.usuario.situacao} />
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="font-semibold text-ink-500">CRP</dt>
                <dd className="mt-0.5 text-ink-700">{psychologist.crp}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-500">Área de atuação</dt>
                <dd className="mt-0.5 text-ink-700">{psychologist.area_atuacao}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </>
  )
}
