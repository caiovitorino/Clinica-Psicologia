import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { pageTitleForPath } from './navigation'

interface AppLayoutProps {
  children?: ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  const [isSidebarOpen, setSidebarOpen] = useState(false)
  const { pathname } = useLocation()

  const closeSidebar = useCallback(() => setSidebarOpen(false), [])
  const toggleSidebar = useCallback(() => setSidebarOpen((open) => !open), [])

  useEffect(() => {
    setSidebarOpen(false)
  }, [pathname])

  return (
    <div className="min-h-screen bg-canvas">
      <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />

      <div className="min-w-0 lg:pl-72">
        <Header
          title={pageTitleForPath(pathname)}
          sidebarOpen={isSidebarOpen}
          onToggleSidebar={toggleSidebar}
        />
        <main className="mx-auto w-full max-w-7xl min-w-0 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  )
}
