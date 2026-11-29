interface StandalonePageProps {
  title: string
  description: string
}

export function StandalonePage({ title, description }: StandalonePageProps) {
  return (
    <main className="app-backdrop flex min-h-screen items-center justify-center px-6 py-12">
      <section className="w-full max-w-lg rounded-card border border-line bg-surface p-8 shadow-soft sm:p-10">
        <span className="inline-flex items-center rounded-full bg-sage-100 px-3 py-1 text-xs font-semibold tracking-wide text-sage-800 uppercase">
          PsicoGestão
        </span>
        <h1 className="mt-5 text-2xl font-semibold text-ink-900 sm:text-3xl">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-ink-500">{description}</p>
      </section>
    </main>
  )
}
