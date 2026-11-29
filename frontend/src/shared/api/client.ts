import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL ?? '/api'

let authToken: string | null = null
let unauthorizedHandler: (() => void) | null = null

export const apiClient = axios.create({
  baseURL,
  timeout: 10_000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

export function configureApiToken(token: string | null): void {
  authToken = token
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

function withAuthToken(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`
  }
  return config
}

apiClient.interceptors.request.use(withAuthToken)

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (error instanceof AxiosError) {
      const config = error.config as InternalAxiosRequestConfig | undefined
      const status = error.response?.status
      const hadAuthHeader = Boolean(config?.headers?.Authorization)
      const isLoginRequest = Boolean(config?.url?.includes('/auth/login'))

      if (status === 401 && hadAuthHeader && !isLoginRequest) {
        configureApiToken(null)
        unauthorizedHandler?.()
      }
    }

    return Promise.reject(error)
  },
)
