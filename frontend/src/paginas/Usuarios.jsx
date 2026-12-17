import { useState, useEffect } from 'react'
import { api } from '../api'
import { evaluarPassword } from '../services/password'
import './Usuarios.css'

const formularioVacio = {
  nombre: '',
  correo: '',
  password: '',
  rol: 'Vendedor',
  estado: 'Activo',
}

function Usuarios() {
  const [usuarios, setUsuarios] = useState([])
  const [usuarioActual, setUsuarioActual] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [editando, setEditando] = useState(null)
  const [formulario, setFormulario] = useState(formularioVacio)
  const [guardando, setGuardando] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const nivelPassword = evaluarPassword(
  formulario.password
  )

  async function cargarUsuarios() {
    try {
      setError('')

      const [datos, perfil] = await Promise.all([
        api('/usuarios'),
        api('/auth/perfil'),
      ])

      setUsuarios(datos)
      setUsuarioActual(perfil)
    } catch (error) {
      setError(error.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarUsuarios()
  }, [])

  const activos = usuarios.filter(
    u => u.estado === 'Activo'
  ).length

  const administradores = usuarios.filter(
    u => u.rol === 'Administrador'
  ).length

  const editandoPropioUsuario =
    usuarioActual !== null && editando === usuarioActual.id

  function cambiarCampo(e) {
    setFormulario({
      ...formulario,
      [e.target.name]: e.target.value,
    })
  }

  function limpiarFormulario() {
    setFormulario(formularioVacio)
    setEditando(null)
    setMostrarFormulario(false)
  }

  function nuevoUsuario() {
    setFormulario(formularioVacio)
    setEditando(null)
    setMostrarFormulario(true)
  }

  function editarUsuario(usuario) {
    setFormulario({
      nombre: usuario.nombre,
      correo: usuario.correo,
      password: '',
      rol: usuario.rol,
      estado: usuario.estado,
    })

    setEditando(usuario.id)
    setMostrarFormulario(true)
  }

  async function guardarUsuario(e) {
    e.preventDefault()

    if (guardando) return

    const nombre = formulario.nombre.trim()
    const correo = formulario.correo.trim().toLowerCase()
    const password = formulario.password

    if (!nombre || !correo) {
      alert('Completa los campos obligatorios.')
      return
    }

    if (editando === null && !password) {
      alert('Ingresa una contraseña.')
      return
    }

    if (password && evaluarPassword(password) === 'Débil') {
      alert(
        'La contraseña es débil. Utiliza al menos 8 caracteres y combina letras, números o símbolos.'
      )
      return
    }

    if (
      password &&
      new TextEncoder().encode(password).length > 72
    ) {
      alert('La contraseña supera el tamaño máximo permitido.')
      return
    }

    if (usuarios.some(u =>
      u.correo.toLowerCase() === correo && u.id !== editando
    )) {
      alert('Ya existe un usuario con ese correo.')
      return
    }

    const datos = {
      nombre,
      correo,
      rol: editandoPropioUsuario
        ? usuarioActual.rol : formulario.rol,
      estado: editandoPropioUsuario
        ? usuarioActual.estado : formulario.estado,
    }

    if (password) {
      datos.password = password
    }

    setGuardando(true)

    try {
      await api(
        editando !== null
          ? `/usuarios/${editando}`
          : '/usuarios',
        {
          method: editando !== null ? 'PATCH' : 'POST',
          body: datos,
        }
      )

      limpiarFormulario()
      alert('¡Usuario guardado correctamente!')
      await cargarUsuarios()
    } catch (error) {
      alert(error.message)
    } finally {
      setGuardando(false)
    }
  }

  async function eliminarUsuario(id) {
    if (guardando) return

    if (id === usuarioActual?.id) {
      alert('No puedes eliminar tu propio usuario.')
      return
    }

    if (!window.confirm(
      '¿Deseas desactivar este usuario? Sus datos se conservarán en la base de datos.'
    )) {
      return
    }

    setGuardando(true)

    try {
      await api(`/usuarios/${id}`, {
        method: 'DELETE',
      })

      if (editando === id) limpiarFormulario()

      alert('Usuario eliminado logicamente. Puedes reactivarlo cuando lo necesites.')
      await cargarUsuarios()
    } catch (error) {
      alert(error.message)
    } finally {
      setGuardando(false)
    }
  }

  async function cambiarEstado(usuario) {
    if (guardando) return

    if (usuario.id === usuarioActual?.id) {
      alert('No puedes desactivar tu propio usuario.')
      return
    }

    setGuardando(true)

    try {
      await api(`/usuarios/${usuario.id}/estado`, {
        method: 'PATCH',
      })

      await cargarUsuarios()
    } catch (error) {
      alert(error.message)
    } finally {
      setGuardando(false)
    }
  }

  const filtrados = usuarios.filter(u =>
    u.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    u.correo.toLowerCase().includes(busqueda.toLowerCase()) ||
    u.rol.toLowerCase().includes(busqueda.toLowerCase())
  )

  if (cargando) return <p>Cargando usuarios...</p>

  return (
    <div className="usuarios-modulo">

      {error && (
        <div className="usuarios-panel" role="alert">
          {error}
          <button onClick={cargarUsuarios}>Reintentar</button>
        </div>
      )}

      <div className="usuarios-resumen">

        <div className="usuarios-tarjeta">
          <span>Total de usuarios</span>
          <strong>{usuarios.length}</strong>
          <small>Usuarios registrados</small>
        </div>

        <div className="usuarios-tarjeta">
          <span>Usuarios activos</span>
          <strong>{activos}</strong>
          <small>Con estado activo</small>
        </div>

        <div className="usuarios-tarjeta">
          <span>Administradores</span>
          <strong>{administradores}</strong>
          <small>Rol administrador</small>
        </div>

      </div>

      <section className="usuarios-panel">

        <div className="usuarios-encabezado">
          <div>
            <h2>Gestión de usuarios</h2>
            <p>Administra los usuarios del sistema.</p>
          </div>

          <button
            className="usuarios-boton"
            onClick={nuevoUsuario}
            disabled={guardando || Boolean(error)}
          >
            + Nuevo usuario
          </button>
        </div>

        {mostrarFormulario && (
          <form
            className="usuarios-formulario"
            onSubmit={guardarUsuario}
          >
            <h3>
              {editando !== null
                ? 'Editar usuario'
                : 'Registrar usuario'}
            </h3>

            <div className="usuarios-campos">

              <label>
                Nombre completo
                <input
                  name="nombre"
                  value={formulario.nombre}
                  onChange={cambiarCampo}
                  placeholder="Ej. Ana Pérez"
                  required
                />
              </label>

              <label>
                Correo electrónico
                <input
                  type="email"
                  name="correo"
                  value={formulario.correo}
                  onChange={cambiarCampo}
                  placeholder="Ej. ana@correo.com"
                  required
                />
              </label>

              <label>
                Contraseña

                <input
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  value={formulario.password}
                  onChange={cambiarCampo}
                  placeholder={
                    editando !== null
                      ? 'Dejar vacío para conservar'
                      : 'Mínimo 8 caracteres'
                  }
                  minLength={8}
                  required={editando === null}
                />

                {formulario.password && (
                  <div className="password-indicador">

                    <div className="password-barra">
                      <div
                        className={
                          nivelPassword === 'Débil'
                            ? 'password-nivel debil'
                            : nivelPassword === 'Intermedia'
                              ? 'password-nivel intermedia'
                              : 'password-nivel fuerte'
                        }
                      />
                    </div>

                    <span
                      className={
                        nivelPassword === 'Débil'
                          ? 'password-texto debil'
                          : nivelPassword === 'Intermedia'
                            ? 'password-texto intermedia'
                            : 'password-texto fuerte'
                      }
                    >
                      Contraseña {nivelPassword.toLowerCase()}
                    </span>

                    <small>
                      Combina mayúsculas, minúsculas, números
                      y caracteres especiales.
                    </small>

                  </div>
                )}
              </label>

              <label>
                Rol
                <select
                  name="rol"
                  value={formulario.rol}
                  onChange={cambiarCampo}
                  disabled={editandoPropioUsuario}
                >
                  <option>Administrador</option>
                  <option>Vendedor</option>
                </select>
              </label>

              <label>
                Estado
                <select
                  name="estado"
                  value={formulario.estado}
                  onChange={cambiarCampo}
                  disabled={editandoPropioUsuario}
                >
                  <option>Activo</option>
                  <option>Inactivo</option>
                </select>
              </label>

            </div>

            <div className="usuarios-acciones-form">

              <button
                type="button"
                className="usuarios-cancelar"
                onClick={limpiarFormulario}
                disabled={guardando}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="usuarios-boton"
                disabled={guardando || Boolean(error)}
              >
                {guardando
                  ? 'Guardando...'
                  : editando !== null
                    ? 'Guardar cambios'
                    : 'Registrar usuario'}
              </button>

            </div>
          </form>
        )}

        <div className="usuarios-buscador">
          <input
            type="search"
            placeholder="Buscar por nombre, correo o rol..."
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
          />
        </div>

        <div className="usuarios-tabla-scroll">
          <table className="usuarios-tabla">
            <thead>
              <tr>
                <th>N.º</th>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {filtrados.map(u => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td>
                    <strong>{u.nombre}</strong>
                    {u.id === usuarioActual?.id && ' (Tú)'}
                  </td>
                  <td>{u.correo}</td>

                  <td>
                    <span className={
                      u.rol === 'Administrador'
                        ? 'usuarios-rol admin'
                        : 'usuarios-rol vendedor'
                    }>
                      {u.rol}
                    </span>
                  </td>

                  <td>
                    <button
                      className={
                        u.estado === 'Activo'
                          ? 'usuarios-estado activo'
                          : 'usuarios-estado inactivo'
                      }
                      onClick={() => cambiarEstado(u)}
                      disabled={
                        guardando ||
                        Boolean(error) ||
                        u.id === usuarioActual?.id
                      }
                      title="Cambiar estado"
                    >
                      {u.estado}
                    </button>
                  </td>

                  <td>
                    <div className="usuarios-acciones">

                      <button
                        className="usuarios-editar"
                        onClick={() => editarUsuario(u)}
                        disabled={guardando || Boolean(error)}
                      >
                        Editar
                      </button>

                      {u.id !== usuarioActual?.id && u.estado === 'Activo' && (
                        <button
                          className="usuarios-eliminar"
                          onClick={() => eliminarUsuario(u.id)}
                          disabled={guardando || Boolean(error)}
                        >
                          Eliminar
                        </button>
                      )}

                    </div>
                  </td>
                </tr>
              ))}

              {filtrados.length === 0 && (
                <tr>
                  <td colSpan="6" className="usuarios-vacio">
                    No se encontraron usuarios.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </section>
    </div>
  )
}

export default Usuarios