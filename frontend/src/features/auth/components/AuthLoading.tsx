import { LoaderCircle } from 'lucide-react'

export function AuthLoading({ label = 'Verificando sessão...' }: { label?: string }) {
  return (
    <main
      className="app-backdrop flex min-h-screen items-center justify-center px-6"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3 rounded-card border border-line bg-surface px-5 py-4 shadow-soft">
        <LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin text-sage-600" />
        <p className="text-sm font-medium text-ink-700">{label}</p>
      </div>
    </main>
  )
}
