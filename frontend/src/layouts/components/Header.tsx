import { ChevronRight, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { PROFILE_LABELS } from '../../features/auth/permissions'
import { initialsFor } from '../../features/auth/utils/user'

interface HeaderProps {
  title: string
  sidebarOpen: boolean
  onToggleSidebar: () => void
}

export function Header({ title, sidebarOpen, onToggleSidebar }: HeaderProps) {
  const { user, logout, isLoggingOut } = useAuth()

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={sidebarOpen}
          aria-controls={sidebarOpen ? 'app-sidebar' : undefined}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line text-ink-700 transition-colors hover:bg-sage-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 lg:hidden"
        >
          {sidebarOpen ? (
            <X aria-hidden="true" className="h-5 w-5" />
          ) : (
            <Menu aria-hidden="true" className="h-5 w-5" />
          )}
        </button>

        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-ink-500">
            <span className="truncate">Psicogestão</span>
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate font-medium text-ink-700">{title}</span>
          </nav>
          <h1 className="truncate text-lg font-semibold text-ink-900 sm:text-xl">{title}</h1>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
          {user && (
            <>
              <div className="hidden min-w-0 text-right sm:block">
                <p className="max-w-[12rem] truncate text-xs font-medium text-ink-900">{user.nome}</p>
                <p className="truncate text-[11px] text-ink-500">{PROFILE_LABELS[user.perfil]}</p>
              </div>
              <span
                aria-hidden="true"
                className="grid h-9 w-9 place-items-center rounded-full bg-sage-100 text-xs font-semibold text-sage-800"
              >
                {initialsFor(user.nome)}
              </span>
            </>
          )}

          <button
            type="button"
            onClick={() => void logout()}
            disabled={isLoggingOut}
            aria-label={isLoggingOut ? 'Saindo da conta' : 'Sair da conta'}
            title="Sair da conta"
            className="grid h-10 w-10 place-items-center rounded-xl border border-line text-ink-700 transition-colors hover:bg-danger-50 hover:text-danger-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 disabled:cursor-not-allowed disabled:opacity-70"
          >
            <LogOut aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  )
}
