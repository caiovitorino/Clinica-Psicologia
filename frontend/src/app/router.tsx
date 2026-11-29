import {
  createBrowserRouter,
  Navigate,
  Outlet,
  useRoutes,
  type RouteObject,
} from 'react-router-dom'
import { AuthProvider } from '../features/auth/context/AuthContext'
import { ProtectedRoute } from '../features/auth/components/ProtectedRoute'
import { PublicOnlyRoute } from '../features/auth/components/PublicOnlyRoute'
import { RoleGuard } from '../features/auth/components/RoleGuard'
import { useAuth } from '../features/auth/hooks/useAuth'
import { LoginPage } from '../features/auth/pages/LoginPage'
import { ROUTE_ACCESS } from '../features/auth/permissions'
import { AuditPage } from '../features/audit/pages/AuditPage'
import { AdminDashboard } from '../features/dashboard/pages/AdminDashboard'
import { PsychologistDashboard } from '../features/dashboard/pages/PsychologistDashboard'
import { PatientCreatePage } from '../features/patients/pages/PatientCreatePage'
import { PatientDetailsPage } from '../features/patients/pages/PatientDetailsPage'
import { PatientEditPage } from '../features/patients/pages/PatientEditPage'
import { PatientsPage } from '../features/patients/pages/PatientsPage'
import { PsychologistsPage } from '../features/psychologists/pages/PsychologistsPage'
import { UsersPage } from '../features/users/pages/UsersPage'
import { AppLayout } from '../layouts/AppLayout'
import { PlaceholderPage } from '../shared/components/PlaceholderPage'
import { StandalonePage } from '../shared/components/StandalonePage'

/**
 * A autenticação e o carregamento da sessão continuam sob responsabilidade do
 * ProtectedRoute. Aqui apenas o perfil real do usuário escolhe o dashboard.
 */
function DashboardRoute() {
  const { user } = useAuth()

  if (user?.perfil === 'psicologo') {
    return <PsychologistDashboard />
  }

  if (user?.perfil === 'administrador' || user?.perfil === 'atendente') {
    return <AdminDashboard />
  }

  // Perfil desconhecido não recebe dashboard. Não há redirecionamento para
  // /dashboard nem para /login: ambos gerariam loop com as guards existentes.
  return (
    <PlaceholderPage
      title="Acesso negado"
      description="Seu perfil não possui acesso a esta área."
    />
  )
}

/**
 * Árvore de rotas da aplicação, sem o provedor de autenticação.
 * Também é consumida por testes que ainda usam roteamento declarativo.
 */
export const appRoutes: RouteObject[] = [
  { path: '/', element: <Navigate to="/login" replace /> },
  {
    path: '/login',
    element: (
      <PublicOnlyRoute>
        <LoginPage />
      </PublicOnlyRoute>
    ),
  },
  {
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: '/dashboard', element: <DashboardRoute /> },
      { path: '/patients', element: <PatientsPage /> },
      { path: '/patients/new', element: <PatientCreatePage /> },
      { path: '/patients/:id', element: <PatientDetailsPage /> },
      { path: '/patients/:id/edit', element: <PatientEditPage /> },
      {
        path: '/psychologists',
        element: (
          <RoleGuard allowedPerfis={ROUTE_ACCESS['/psychologists']}>
            <PsychologistsPage />
          </RoleGuard>
        ),
      },
      {
        path: '/users',
        element: (
          <RoleGuard allowedPerfis={ROUTE_ACCESS['/users']}>
            <UsersPage />
          </RoleGuard>
        ),
      },
      {
        path: '/audit',
        element: (
          <RoleGuard allowedPerfis={ROUTE_ACCESS['/audit']}>
            <AuditPage />
          </RoleGuard>
        ),
      },
    ],
  },
  {
    path: '*',
    element: (
      <StandalonePage
        title="Página não encontrada"
        description="O endereço acessado não existe nesta aplicação."
      />
    ),
  },
]

/**
 * O AuthProvider usa useNavigate/useLocation, portanto precisa estar dentro
 * do contexto do data router. A rota pathless abaixo envolve todas as rotas.
 */
export const appRouteTree: RouteObject[] = [
  {
    element: (
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    ),
    children: appRoutes,
  },
]

export function createAppRouter() {
  return createBrowserRouter(appRouteTree)
}

/** Compatível com testes que renderizam as rotas sob MemoryRouter. */
export function AppRouter() {
  return useRoutes(appRoutes)
}
