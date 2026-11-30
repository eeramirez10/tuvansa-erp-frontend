import axios from "axios"

type ErrorPayload = {
  error?: {
    message?: string
    code?: string
  }
  message?: string
}

export function getApiErrorMessage(error: unknown) {
  if (!axios.isAxiosError<ErrorPayload>(error)) {
    return error instanceof Error ? error.message : "Ocurrió un error inesperado."
  }

  return (
    error.response?.data.error?.message ??
    error.response?.data.message ??
    "No fue posible comunicarse con el servidor."
  )
}

export const isApiNotFound = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 404

export const isApiSessionRequired = (error: unknown) =>
  apiErrorCode(error) === "WEB_SESSION_REQUIRED"

export const apiErrorCode = (error: unknown) =>
  axios.isAxiosError<ErrorPayload>(error) ? error.response?.data.error?.code : undefined
