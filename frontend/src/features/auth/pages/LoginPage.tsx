import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, HeartHandshake, LoaderCircle } from 'lucide-react'
import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useAuth } from '../hooks/useAuth'
import { safeRedirectPath } from '../permissions'
import { friendlyAuthError } from '../utils/authErrors'

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Informe o e-mail').email('Informe um e-mail válido'),
  senha: z.string().min(1, 'Informe a senha'),
})

type LoginFormValues = z.infer<typeof loginSchema>

const inputClassName =
  'w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink-900 placeholder:text-ink-500 focus:border-sage-500 focus:outline-none focus:ring-2 focus:ring-sage-300 disabled:cursor-not-allowed disabled:opacity-70'

export function LoginPage() {
  const emailId = useId()
  const senhaId = useId()
  const errorId = useId()
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', senha: '' },
    mode: 'onBlur',
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)

    try {
      const user = await login({
        email: values.email.trim().toLowerCase(),
        senha: values.senha,
      })
      const state = location.state as { from?: unknown } | null
      navigate(safeRedirectPath(state?.from, user.perfil), { replace: true })
    } catch (error) {
      setFormError(friendlyAuthError(error))
    }
  })

  return (
    <main className="app-backdrop flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <section className="w-full max-w-md rounded-card border border-line bg-surface p-6 shadow-soft sm:p-9">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sage-100 text-sage-800">
            <HeartHandshake aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold tracking-tight text-ink-900">Psicogestão</p>
            <p className="text-xs text-ink-500">Gestão clínica</p>
          </div>
        </div>

        <div className="mt-8">
          <h1 className="text-2xl font-semibold tracking-tight text-ink-900">Bem-vindo</h1>
          <p className="mt-2 text-sm leading-6 text-ink-500">Acesse sua conta para continuar</p>
        </div>

        {formError && (
          <div
            id={errorId}
            role="alert"
            className="mt-6 rounded-xl border border-danger-600/60 bg-danger-50 px-4 py-3 text-sm text-danger-600"
          >
            {formError}
          </div>
        )}

        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
          <div>
            <label htmlFor={emailId} className="mb-2 block text-sm font-medium text-ink-700">
              E-mail
            </label>
            <input
              id={emailId}
              type="email"
              autoComplete="email"
              placeholder="voce@clinica.com"
              disabled={isSubmitting}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? `${emailId}-error` : undefined}
              className={inputClassName}
              {...register('email')}
            />
            {errors.email && (
              <p id={`${emailId}-error`} className="mt-2 text-xs text-danger-600" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={senhaId} className="mb-2 block text-sm font-medium text-ink-700">
              Senha
            </label>
            <div className="relative">
              <input
                id={senhaId}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Sua senha"
                disabled={isSubmitting}
                aria-invalid={errors.senha ? true : undefined}
                aria-describedby={errors.senha ? `${senhaId}-error` : undefined}
                className={`${inputClassName} pr-12`}
                {...register('senha')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute inset-y-0 right-1.5 grid w-9 place-items-center rounded-lg text-ink-500 transition-colors hover:bg-sage-50 hover:text-ink-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <Eye aria-hidden="true" className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.senha && (
              <p id={`${senhaId}-error`} className="mt-2 text-xs text-danger-600" role="alert">
                {errors.senha.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sage-700 px-4 py-3 text-sm font-semibold text-white shadow-soft transition-colors hover:bg-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
                Entrando...
              </>
            ) : (
              'Entrar'
            )}
          </button>
        </form>
      </section>
    </main>
  )
}
