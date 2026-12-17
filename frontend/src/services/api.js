const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3000'

// Recuperar token JWT
export function obtenerToken() {
  return localStorage.getItem('token_libreria')
}

// Guardar sesión
export function guardarSesion(respuesta) {
  localStorage.setItem(
    'token_libreria',
    respuesta.access_token
  )

  localStorage.setItem(
    'sesion_libreria',
    JSON.stringify(respuesta.usuario)
  )
}

// Eliminar sesión
export function eliminarSesion() {
  localStorage.removeItem('token_libreria')
  localStorage.removeItem('sesion_libreria')
}

// Recuperar usuario guardado
export function obtenerSesion() {
  try {
    if (!obtenerToken()) {
      return null
    }

    return JSON.parse(
      localStorage.getItem('sesion_libreria')
    )
  } catch {
    return null
  }
}

// Realizar peticiones HTTP
export async function api(
  ruta,
  metodo = 'GET',
  datos = null
) {
  const token = obtenerToken()

  const headers = {
    Accept: 'application/json',
  }

  if (datos !== null) {
    headers['Content-Type'] = 'application/json'
  }

  if (token && ruta !== '/auth/login') {
    headers.Authorization = `Bearer ${token}`
  }

  const opciones = {
    method: metodo,
    headers,
  }

  if (datos !== null) {
    opciones.body = JSON.stringify(datos)
  }

  let respuesta

  try {
    respuesta = await fetch(
      `${API_URL}${ruta}`,
      opciones
    )
  } catch {
    throw new Error(
      'No se pudo conectar con el servidor. Verifica que el backend esté ejecutándose.'
    )
  }

  const resultado = await respuesta
    .json()
    .catch(() => null)

  if (!respuesta.ok) {

    if (
      respuesta.status === 401 &&
      ruta !== '/auth/login' &&
      token === obtenerToken()
    ) {
      eliminarSesion()

      window.dispatchEvent(
        new Event('sesion-expirada')
      )
    }

    const mensaje = Array.isArray(resultado?.message)
      ? resultado.message.join(', ')
      : resultado?.message

    const error = new Error(
      mensaje || 'Ocurrió un error en la petición'
    )

    error.status = respuesta.status

    throw error
  }

  return resultado
}

// Métodos HTTP
export const apiGet = ruta =>
  api(ruta, 'GET')

export const apiPost = (ruta, datos) =>
  api(ruta, 'POST', datos)

export const apiPatch = (ruta, datos = null) =>
  api(ruta, 'PATCH', datos)

export const apiDelete = ruta =>
  api(ruta, 'DELETE')