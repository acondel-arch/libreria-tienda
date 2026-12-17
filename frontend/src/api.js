import { api as apiOriginal } from './services/api'

export function api(ruta, opciones = {}) {
  return apiOriginal(
    ruta,
    opciones.method || 'GET',
    opciones.body ?? null
  )
}