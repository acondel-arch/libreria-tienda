import { useState } from 'react'
import { apiPost } from '../services/api'
import { evaluarPassword } from '../services/password'

import './Login.css'

function RecuperarPassword({ token, onVolver }) {

  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [confirmar, setConfirmar] = useState('')

  const [mostrar, setMostrar] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const nivel = evaluarPassword(password)

  async function enviar(e) {

    e.preventDefault()

    setError('')
    setMensaje('')

    if (token) {

      if (password !== confirmar) {
        setError('Las contraseñas no coinciden')
        return
      }

      if (nivel === 'Débil' || password.length < 8) {
        setError('Utiliza una contraseña más segura')
        return
      }

      if (new TextEncoder().encode(password).length > 72) {
        setError('La contraseña es demasiado larga')
        return
      }
    }

    setCargando(true)

    try {

      const respuesta = token

        ? await apiPost(
            '/auth/restablecer-password',
            {
              token,
              password,
            }
          )

        : await apiPost(
            '/auth/recuperar-password',
            {
              correo: correo.trim().toLowerCase(),
            }
          )

      setMensaje(respuesta.mensaje)

      setPassword('')
      setConfirmar('')

    } catch (error) {

      setError(error.message)

    } finally {

      setCargando(false)
    }
  }

  return (

    <div className="login-page">

      <div className="login-panel">

        <div className="login-logo">L</div>

        <h1>Librería & Tienda</h1>

        <p className="login-subtitle">
          Seguridad de la cuenta
        </p>

        <form
          className="login-form"
          onSubmit={enviar}
        >

          <h2>
            {token
              ? 'Nueva contraseña'
              : 'Recuperar contraseña'}
          </h2>

          <p>
            {token
              ? 'Establece una nueva contraseña segura.'
              : 'Ingresa tu correo electrónico registrado.'}
          </p>

          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          {mensaje && (
            <div className="login-success" role="status">
              {mensaje}
            </div>
          )}

          {!mensaje && (

            <>

              {!token ? (

                <div className="login-field">

                  <label>Correo electrónico</label>

                  <input
                    type="email"
                    placeholder="usuario@correo.com"
                    value={correo}
                    onChange={e => setCorreo(e.target.value)}
                    required
                  />

                </div>

              ) : (

                <>

                  <div className="login-field">

                    <label>Nueva contraseña</label>

                    <div className="login-password">

                      <input
                        type={mostrar ? 'text' : 'password'}
                        value={password}
                        autoComplete="new-password"
                        onChange={e => setPassword(e.target.value)}
                        minLength={8}
                        required
                      />

                      <button
                        type="button"
                        className="login-show"
                        onClick={() => setMostrar(!mostrar)}
                      >
                        {mostrar ? 'Ocultar' : 'Mostrar'}
                      </button>

                    </div>

                    {password && (

                      <div className="password-indicador">

                        <div className="password-barra">

                          <div className={
                            nivel === 'Débil'
                              ? 'password-nivel debil'
                              : nivel === 'Intermedia'
                                ? 'password-nivel intermedia'
                                : 'password-nivel fuerte'
                          } />

                        </div>

                        <span className={
                          nivel === 'Débil'
                            ? 'password-texto debil'
                            : nivel === 'Intermedia'
                              ? 'password-texto intermedia'
                              : 'password-texto fuerte'
                        }>
                          Contraseña {nivel.toLowerCase()}
                        </span>

                      </div>
                    )}

                  </div>

                  <div className="login-field">

                    <label>Confirmar contraseña</label>

                    <input
                      type={mostrar ? 'text' : 'password'}
                      value={confirmar}
                      autoComplete="new-password"
                      onChange={e => setConfirmar(e.target.value)}
                      required
                    />

                  </div>

                </>
              )}

              <button
                type="submit"
                className="login-submit"
                disabled={cargando}
              >

                {cargando
                  ? 'Procesando...'
                  : token
                    ? 'Guardar contraseña'
                    : 'Enviar enlace'}

              </button>

            </>
          )}

          <button
            type="button"
            className="login-link"
            onClick={onVolver}
          >
            Volver al inicio de sesión
          </button>

        </form>

        <div className="login-footer">
          Librería & Tienda © 2026
        </div>

      </div>

    </div>
  )
}

export default RecuperarPassword