import { Mail, Phone, UserCheck, Users, UserX } from 'lucide-react'
import { usePatients } from '../../patients/hooks/usePatients'
import { DashboardMetricCard } from '../components/DashboardMetricCard'
import {
  DashboardBackgroundUpdate,
  DashboardErrorState,
  DashboardLoadingState,
} from '../components/DashboardStates'
import { DashboardSection } from '../components/DashboardSection'
import { calculatePsychologistPatientMetrics } from '../utils/dashboardMetrics'

export function PsychologistDashboard() {
  const patientsQuery = usePatients()
  const patients = patientsQuery.data

  function handleRetry() {
    if (!patientsQuery.isFetching) {
      void patientsQuery.refetch()
    }
  }

  if (patientsQuery.isError && patients === undefined) {
    return (
      <DashboardErrorState
        message="Verifique a conexão e tente novamente."
        isRetrying={patientsQuery.isFetching}
        onRetry={handleRetry}
      />
    )
  }

  if (patients === undefined) {
    return <DashboardLoadingState />
  }

  const metrics = calculatePsychologistPatientMetrics(patients)

  return (
    <div className="space-y-8">
      {patientsQuery.isFetching && <DashboardBackgroundUpdate />}

      <DashboardSection
        title="Meus pacientes"
        description="Visão exclusiva do psicólogo. Os pacientes exibidos já vêm isolados pela API."
      >
        <DashboardMetricCard
          title="Total de pacientes"
          value={metrics.total}
          icon={Users}
        />
        <DashboardMetricCard
          title="Pacientes ativos"
          value={metrics.ativos}
          icon={UserCheck}
        />
        <DashboardMetricCard
          title="Pacientes inativos"
          value={metrics.inativos}
          icon={UserX}
        />
        <DashboardMetricCard
          title="Com telefone informado"
          value={metrics.comTelefone}
          icon={Phone}
        />
        <DashboardMetricCard
          title="Com e-mail informado"
          value={metrics.comEmail}
          icon={Mail}
        />
      </DashboardSection>
    </div>
  )
}
