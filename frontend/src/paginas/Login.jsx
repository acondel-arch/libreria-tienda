import { useState, useRef } from 'react'
import ReCAPTCHA from 'react-google-recaptcha'
import { useSearchParams } from 'react-router-dom'
import RecuperarPassword from './RecuperarPassword'

import {
  apiPost,
  guardarSesion,
} from '../services/api'

import './Login.css'

function Login({ onLogin }) {

  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')

  const [mostrarPassword, setMostrarPassword] =
    useState(false)

  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const [captchaToken, setCaptchaToken] = useState('')
  const captchaRef = useRef(null)

  const [recuperar, setRecuperar] = useState(false)
  const [searchParams, setSearchParams] =useSearchParams()
  const tokenRecuperacion =searchParams.get('token')

  const [correosRecordados, setCorreosRecordados] =
    useState(() => {
      try {
        const datos = JSON.parse(
          localStorage.getItem('correos_recordados')
        )

        return Array.isArray(datos)
          ? datos.filter(c => typeof c === 'string')
          : []
      } catch {
        return []
      }
    })

  async function iniciarSesion(e) {

    e.preventDefault()

    setError('')

    if (!correo.trim() || !password) {
      setError(
        'Debes ingresar tu correo y contraseña'
      )
      return
    }

    if (!captchaToken) {
      setError('Completa la verificación CAPTCHA')
      return
    }
    setCargando(true)

    try {

      const respuesta = await apiPost(
        '/auth/login',
        {
          correo: correo.trim().toLowerCase(),
          password,
          captchaToken,
        }
      )

      // Guardar token y usuario
      guardarSesion(respuesta)

      // Recordar correo
      const correoActual =
        correo.trim().toLowerCase()

      const nuevosCorreos = [
        correoActual,
        ...correosRecordados.filter(
          c => c !== correoActual
        ),
      ].slice(0, 10)

      localStorage.setItem(
        'correos_recordados',
        JSON.stringify(nuevosCorreos)
      )

      setCorreosRecordados(nuevosCorreos)

      // Informar a App.jsx
      onLogin(respuesta.usuario)

    } catch (error) {

      setError(error.message)
      setCaptchaToken('')
      captchaRef.current?.reset()

    } finally {

      setCargando(false)
    }
  }

  if (recuperar || tokenRecuperacion) {

    return (

      <RecuperarPassword

        token={tokenRecuperacion}

        onVolver={() => {

          setRecuperar(false)
          setSearchParams({}, { replace: true })
          setCaptchaToken('')
          setError('')

        }}

      />

    )
  }

  return (

    <div className="login-page">

      <div className="login-panel">

        <div className="login-logo">
          L
        </div>

        <h1>Librería & Tienda</h1>

        <p className="login-subtitle">
          Sistema de gestión administrativa
        </p>

        <form
          className="login-form"
          onSubmit={iniciarSesion}
        >

          <h2>Iniciar sesión</h2>

          <p>
            Ingresa tus credenciales para continuar
          </p>

          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          <div className="login-field">

            <label htmlFor="correo">
              Correo electrónico
            </label>

            <input
              id="correo"
              type="email"
              placeholder="usuario@correo.com"
              value={correo}
              list="correos-recordados"
              autoComplete="username"
              onChange={e => setCorreo(e.target.value)}
              required
            />

            <datalist id="correos-recordados">

              {correosRecordados.map(c => (
                <option key={c} value={c} />
              ))}

            </datalist>

          </div>

          <div className="login-field">

            <label htmlFor="password">
              Contraseña
            </label>

            <div className="login-password">

              <input
                id="password"
                type={
                  mostrarPassword
                    ? 'text'
                    : 'password'
                }
                placeholder="Ingresa tu contraseña"
                value={password}
                autoComplete="current-password"
                onChange={
                  e => setPassword(e.target.value)
                }
                required
              />

              <button
                type="button"
                className="login-show"
                onClick={() =>
                  setMostrarPassword(
                    !mostrarPassword
                  )
                }
              >
                {mostrarPassword
                  ? 'Ocultar'
                  : 'Mostrar'}
              </button>

            </div>

          </div>
          <div className="login-captcha">
            <ReCAPTCHA
              ref={captchaRef}
              sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
              onChange={(token) => {
                setCaptchaToken(token || '')
                if (token) {
                  setError('')
                }
              }}
              onExpired={() => setCaptchaToken('')}
              onErrored={() => {
                setCaptchaToken('')
                setError('No se pudo cargar el CAPTCHA')
              }}
              hl="es"
            />
          </div>
          <button
            type="submit"
            className="login-submit"
            disabled={cargando || !captchaToken}
          >
            {cargando
              ? 'Verificando...'
              : 'Ingresar al sistema'}
          </button>
          <button
            type="button"
            className="login-link"
            onClick={() => setRecuperar(true)}
          >
            ¿Olvidaste tu contraseña?
          </button>
        </form>

        <div className="login-footer">
          Librería & Tienda © 2026
        </div>

      </div>

    </div>
  )
}

export default Login