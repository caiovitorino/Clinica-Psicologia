import {
  AlertCircle,
  ClipboardList,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  UserRound,
  Users,
  UserX,
} from 'lucide-react'
import { usePatients } from '../../patients/hooks/usePatients'
import { usePsychologists } from '../../psychologists/hooks/usePsychologists'
import { useUsers } from '../../users/hooks/useUsers'
import { DashboardMetricCard } from '../components/DashboardMetricCard'
import {
  DashboardBackgroundUpdate,
  DashboardErrorState,
  DashboardLoadingState,
} from '../components/DashboardStates'
import { DashboardSection } from '../components/DashboardSection'
import { calculateAdminDashboardMetrics } from '../utils/dashboardMetrics'

export function AdminDashboard() {
  const usersQuery = useUsers()
  const psychologistsQuery = usePsychologists()
  const patientsQuery = usePatients()

  const users = usersQuery.data
  const psychologists = psychologistsQuery.data
  const patients = patientsQuery.data

  const failedWithoutData =
    (usersQuery.isError && users === undefined) ||
    (psychologistsQuery.isError && psychologists === undefined) ||
    (patientsQuery.isError && patients === undefined)

  function retryMissingQueries() {
    if ((usersQuery.isError || users === undefined) && !usersQuery.isFetching) {
      void usersQuery.refetch()
    }
    if (
      (psychologistsQuery.isError || psychologists === undefined) &&
      !psychologistsQuery.isFetching
    ) {
      void psychologistsQuery.refetch()
    }
    if ((patientsQuery.isError || patients === undefined) && !patientsQuery.isFetching) {
      void patientsQuery.refetch()
    }
  }

  if (failedWithoutData) {
    const isRetrying =
      usersQuery.isFetching || psychologistsQuery.isFetching || patientsQuery.isFetching

    return (
      <DashboardErrorState
        message="Verifique a conexão e tente novamente."
        isRetrying={isRetrying}
        onRetry={retryMissingQueries}
      />
    )
  }

  if (users === undefined || psychologists === undefined || patients === undefined) {
    return <DashboardLoadingState />
  }

  const metrics = calculateAdminDashboardMetrics(users, psychologists, patients)
  const isBackgroundFetching =
    usersQuery.isFetching || psychologistsQuery.isFetching || patientsQuery.isFetching

  return (
    <div className="space-y-8">
      {isBackgroundFetching && <DashboardBackgroundUpdate />}

      <DashboardSection
        title="Usuários"
        description="Contas cadastradas, situação e distribuição por perfil de acesso."
      >
        <DashboardMetricCard
          title="Total de usuários"
          value={metrics.usuarios.total}
          icon={Users}
        />
        <DashboardMetricCard
          title="Usuários ativos"
          value={metrics.usuarios.ativos}
          description="Contas habilitadas para acesso."
          icon={UserCheck}
        />
        <DashboardMetricCard
          title="Usuários inativos"
          value={metrics.usuarios.inativos}
          icon={UserX}
        />
        <DashboardMetricCard
          title="Usuários bloqueados"
          value={metrics.usuarios.bloqueados}
          icon={AlertCircle}
        />
        <DashboardMetricCard
          title="Administradores"
          value={metrics.usuarios.administradores}
          icon={ShieldCheck}
        />
        <DashboardMetricCard
          title="Psicólogos (perfil)"
          value={metrics.usuarios.psicologos}
          icon={Stethoscope}
        />
        <DashboardMetricCard
          title="Atendentes"
          value={metrics.usuarios.atendentes}
          icon={ClipboardList}
        />
        <DashboardMetricCard
          title="Sem último login"
          value={metrics.usuarios.semUltimoLogin}
          icon={UserRound}
        />
      </DashboardSection>

      <DashboardSection
        title="Psicólogos"
        description="Registros profissionais e situação da conta de usuário associada."
      >
        <DashboardMetricCard
          title="Total de psicólogos"
          value={metrics.psicologos.total}
          icon={Stethoscope}
        />
        <DashboardMetricCard
          title="Contas ativas"
          value={metrics.psicologos.contasAtivas}
          icon={UserCheck}
        />
        <DashboardMetricCard
          title="Contas inativas"
          value={metrics.psicologos.contasInativas}
          icon={UserX}
        />
        <DashboardMetricCard
          title="Contas bloqueadas"
          value={metrics.psicologos.contasBloqueadas}
          icon={AlertCircle}
        />
      </DashboardSection>

      <DashboardSection
        title="Pacientes"
        description="Pacientes cadastrados trazidos pelas APIs existentes, sem indicadores de agenda."
      >
        <DashboardMetricCard
          title="Total de pacientes"
          value={metrics.pacientes.total}
          icon={Users}
        />
        <DashboardMetricCard
          title="Pacientes ativos"
          value={metrics.pacientes.ativos}
          icon={UserCheck}
        />
        <DashboardMetricCard
          title="Pacientes inativos"
          value={metrics.pacientes.inativos}
          icon={UserX}
        />
      </DashboardSection>
    </div>
  )
}
