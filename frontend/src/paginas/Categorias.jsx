import { useState, useEffect } from 'react'

import {
  apiGet,
  apiPost,
  apiPatch,
  apiDelete,
} from '../services/api'

function Categorias() {

  const [categorias, setCategorias] = useState([])

  const [busqueda, setBusqueda] = useState('')

  const [mostrarFormulario, setMostrarFormulario] =
    useState(false)

  const [editando, setEditando] = useState(null)

  const [nombre, setNombre] = useState('')
  const [descripcion, setDescripcion] = useState('')

  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  // Recuperar categorías desde MySQL
  async function cargarCategorias() {

    setCargando(true)
    setError('')

    try {

      const datos = await apiGet('/categorias')

      setCategorias(datos)

    } catch (error) {

      setError(error.message)

    } finally {

      setCargando(false)
    }
  }

  // Cargar categorías al ingresar
  useEffect(() => {

    cargarCategorias()

  }, [])

  function limpiarFormulario() {

    setNombre('')
    setDescripcion('')
    setEditando(null)
    setMostrarFormulario(false)
  }

  // Registrar o actualizar categoría
  async function guardarCategoria(e) {

    e.preventDefault()

    if (guardando) return

    if (!nombre.trim()) {

      alert('Debes ingresar el nombre de la categoría.')
      return
    }

    const repetida = categorias.some(
      c =>
        c.nombre.toLowerCase() ===
          nombre.trim().toLowerCase() &&
        c.id !== editando
    )

    if (repetida) {

      alert('Esta categoría ya existe.')
      return
    }

    const datos = {
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
    }

    setGuardando(true)

    try {

      if (editando !== null) {

        const actualizada = await apiPatch(
          `/categorias/${editando}`,
          datos
        )

        setCategorias(anteriores =>
          anteriores.map(c =>
            c.id === editando
              ? actualizada
              : c
          )
        )

        alert('Categoría actualizada correctamente.')

      } else {

        const nueva = await apiPost(
          '/categorias',
          datos
        )

        setCategorias(anteriores => [
          ...anteriores,
          nueva,
        ])

        alert('Categoría registrada correctamente.')
      }

      setBusqueda('')
      limpiarFormulario()

    } catch (error) {

      alert(error.message)

    } finally {

      setGuardando(false)
    }
  }

  // Preparar edición
  function editarCategoria(categoria) {

    if (guardando) return

    setEditando(categoria.id)
    setNombre(categoria.nombre)
    setDescripcion(categoria.descripcion ?? '')
    setMostrarFormulario(true)
  }

  // Eliminar categoría
  async function eliminarCategoria(id) {

    if (guardando) return

    const confirmar = window.confirm(
      '¿Deseas eliminar esta categoría?'
    )

    if (!confirmar) return

    setGuardando(true)

    try {

      await apiDelete(`/categorias/${id}`)

      setCategorias(anteriores =>
        anteriores.filter(c => c.id !== id)
      )

      if (editando === id) {
        limpiarFormulario()
      }

      alert('Categoría eliminada correctamente.')

    } catch (error) {

      alert(error.message)

    } finally {

      setGuardando(false)
    }
  }

  // Buscar categorías
  const filtradas = categorias.filter(c =>
    c.nombre.toLowerCase()
      .includes(busqueda.toLowerCase())
  )

  // Mostrar carga
  if (cargando) {

    return (
      <section className="content-card">
        <h3>Cargando categorías...</h3>
      </section>
    )
  }

  // Mostrar error de conexión
  if (error) {

    return (
      <section className="content-card">

        <h3>Error al cargar las categorías</h3>

        <p>{error}</p>

        <button
          className="primary-button"
          onClick={cargarCategorias}
        >
          Reintentar
        </button>

      </section>
    )
  }

  return (

    <div className="categorias-modulo">

      <section className="content-card">

        <div className="section-header">

          <div>

            <h2>Gestión de categorías</h2>

            <p>
              Organiza los productos de tu librería y tienda.
            </p>

          </div>

          <button
            className="primary-button"
            disabled={guardando}
            onClick={() => {
              limpiarFormulario()
              setMostrarFormulario(true)
            }}
          >
            + Nueva categoría
          </button>

        </div>

        <div className="categorias-resumen">

          <strong>{categorias.length}</strong>

          <span>Categorías registradas</span>

        </div>

      </section>

      {/* FORMULARIO */}

      {mostrarFormulario && (

        <section className="content-card">

          <h2>
            {editando !== null
              ? 'Editar categoría'
              : 'Nueva categoría'}
          </h2>

          <form
            onSubmit={guardarCategoria}
            className="categorias-form"
          >

            <label>

              Nombre de la categoría

              <input
                value={nombre}
                onChange={e => setNombre(e.target.value)}
                placeholder="Ej. Útiles escolares"
                maxLength={100}
                disabled={guardando}
                required
              />

            </label>

            <label>

              Descripción

              <textarea
                value={descripcion}
                onChange={e =>
                  setDescripcion(e.target.value)
                }
                placeholder="Descripción de la categoría"
                rows="3"
                disabled={guardando}
              />

            </label>

            <div className="categorias-acciones">

              <button
                type="submit"
                className="primary-button"
                disabled={guardando}
              >

                {guardando
                  ? 'Guardando...'
                  : editando !== null
                    ? 'Guardar cambios'
                    : 'Guardar categoría'}

              </button>

              <button
                type="button"
                onClick={limpiarFormulario}
                disabled={guardando}
              >
                Cancelar
              </button>

            </div>

          </form>

        </section>

      )}

      {/* TABLA DE CATEGORÍAS */}

      <section className="content-card">

        <div className="categorias-tabla-header">

          <h2>Lista de categorías</h2>

          <input
            type="search"
            placeholder="Buscar categoría..."
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
          />

        </div>

        <div className="categorias-tabla-scroll">

          <table className="productos-tabla">

            <thead>

              <tr>

                <th>N.º</th>
                <th>Nombre</th>
                <th>Descripción</th>
                <th>Acciones</th>

              </tr>

            </thead>

            <tbody>

              {filtradas.map((categoria, index) => (

                <tr key={categoria.id}>

                  <td>{index + 1}</td>

                  <td>
                    <strong>{categoria.nombre}</strong>
                  </td>

                  <td>{categoria.descripcion}</td>

                  <td>

                    <button
                      className="btn-editar"
                      disabled={guardando}
                      onClick={() =>
                        editarCategoria(categoria)
                      }
                    >
                      Editar
                    </button>

                    <button
                      className="btn-eliminar"
                      disabled={guardando}
                      onClick={() =>
                        eliminarCategoria(categoria.id)
                      }
                    >
                      Eliminar
                    </button>

                  </td>

                </tr>

              ))}

              {filtradas.length === 0 && (

                <tr>

                  <td colSpan="4">
                    No se encontraron categorías.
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

export default Categorias