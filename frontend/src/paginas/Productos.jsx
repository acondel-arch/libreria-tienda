import { useState, useEffect } from 'react'

import {
  apiGet,
  apiPost,
  apiPatch,
  apiDelete,
} from '../services/api'

const formularioVacio = {
  nombre: '',
  categoria: '',
  precio: '',
  stock: '',
}

function Productos({ sesion }) {

  const esAdministrador =
    sesion?.rol === 'Administrador'

  const [productos, setProductos] = useState([])
  const [categorias, setCategorias] = useState([])

  const [busqueda, setBusqueda] = useState('')
  const [mostrarFormulario, setMostrarFormulario] =
    useState(false)

  const [editando, setEditando] = useState(null)

  const [formulario, setFormulario] =
    useState(formularioVacio)

  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  // Recuperar productos y categorías del backend
  async function cargarDatos() {

    setCargando(true)
    setError('')

    try {

      const [datosProductos, datosCategorias] =
        await Promise.all([
          apiGet('/productos'),
          apiGet('/categorias'),
        ])

      setProductos(datosProductos)
      setCategorias(datosCategorias)

    } catch (error) {

      setError(error.message)

    } finally {

      setCargando(false)
    }
  }

  // Cargar datos al ingresar al módulo
  useEffect(() => {
    cargarDatos()
  }, [])

  // Buscar productos
  const productosFiltrados = productos.filter(
    producto =>
      producto.nombre.toLowerCase()
        .includes(busqueda.toLowerCase()) ||

      producto.categoria.toLowerCase()
        .includes(busqueda.toLowerCase())
  )

  function cambiarCampo(e) {

    setFormulario({
      ...formulario,
      [e.target.name]: e.target.value,
    })
  }

  // Registrar o actualizar producto
  async function guardarProducto(e) {

    e.preventDefault()

    if (!esAdministrador || guardando) return

    if (
      !formulario.nombre.trim() ||
      !formulario.categoria.trim() ||
      formulario.precio === '' ||
      formulario.stock === ''
    ) {

      alert('Por favor, completa todos los campos.')
      return
    }

    const precio = Number(formulario.precio)
    const stock = Number(formulario.stock)

    if (!Number.isFinite(precio) || precio <= 0) {

      alert('El precio debe ser mayor a cero.')
      return
    }

    if (!Number.isInteger(stock) || stock < 0) {

      alert(
        'El stock debe ser un número entero mayor o igual a cero.'
      )

      return
    }

    const existe = productos.some(
      p =>
        p.nombre.toLowerCase() ===
          formulario.nombre.trim().toLowerCase() &&
        p.id !== editando
    )

    if (existe) {

      alert('Ya existe un producto con ese nombre.')
      return
    }

    const datos = {
      nombre: formulario.nombre.trim(),
      categoria: formulario.categoria.trim(),
      precio,
      stock,
    }

    setGuardando(true)

    try {

      if (editando !== null) {

        const actualizado = await apiPatch(
          `/productos/${editando}`,
          datos
        )

        setProductos(anteriores =>
          anteriores.map(p =>
            p.id === editando ? actualizado : p
          )
        )

        alert('¡Producto actualizado correctamente!')

      } else {

        const nuevo = await apiPost(
          '/productos',
          datos
        )

        setProductos(anteriores => [
          ...anteriores,
          nuevo,
        ])

        alert('¡Producto registrado correctamente!')
      }

      setBusqueda('')
      cancelarFormulario()

    } catch (error) {

      alert(error.message)

    } finally {

      setGuardando(false)
    }
  }

  // Preparar formulario para editar
  function editarProducto(producto) {

    if (!esAdministrador || guardando) return

    setFormulario({
      nombre: producto.nombre,
      categoria: producto.categoria,
      precio: producto.precio,
      stock: producto.stock,
    })

    setEditando(producto.id)
    setMostrarFormulario(true)
  }

  // Eliminar producto desde MySQL
  async function eliminarProducto(id) {

    if (!esAdministrador || guardando) return

    const confirmar = window.confirm(
      '¿Deseas eliminar este producto? También se eliminará del inventario.'
    )

    if (!confirmar) return

    setGuardando(true)

    try {

      await apiDelete(`/productos/${id}`)

      setProductos(anteriores =>
        anteriores.filter(p => p.id !== id)
      )

      if (editando === id) {
        cancelarFormulario()
      }

      alert('Producto eliminado correctamente.')

    } catch (error) {

      alert(error.message)

    } finally {

      setGuardando(false)
    }
  }

  function cancelarFormulario() {

    setFormulario(formularioVacio)
    setEditando(null)
    setMostrarFormulario(false)
  }

  function estadoProducto(stock) {

    if (Number(stock) === 0) return 'Agotado'

    if (Number(stock) <= 10) return 'Stock bajo'

    return 'Disponible'
  }

  // Mostrar carga
  if (cargando) {

    return (
      <div className="content-card">
        <h3>Cargando productos...</h3>
      </div>
    )
  }

  // Mostrar error de conexión
  if (error) {

    return (
      <div className="content-card">

        <h3>Error al cargar los productos</h3>

        <p>{error}</p>

        <button
          className="primary-button"
          onClick={cargarDatos}
        >
          Reintentar
        </button>

      </div>
    )
  }

  return (

    <div className="productos-page">

      <div className="productos-header">

        <div>

          <h2>Gestión de Productos</h2>

          <p>
            {esAdministrador
              ? 'Administra los productos de tu librería y tienda.'
              : 'Consulta los productos disponibles en la librería.'}
          </p>

        </div>

        {esAdministrador && (

          <button
            className="btn-nuevo-producto"
            disabled={guardando}
            onClick={() => {
              cancelarFormulario()
              setMostrarFormulario(true)
            }}
          >
            + Nuevo producto
          </button>

        )}

      </div>

      {/* RESUMEN DE PRODUCTOS */}

      <div className="productos-resumen">

        <div className="producto-resumen-card">

          <span>Total de productos</span>

          <strong>{productos.length}</strong>

        </div>

        <div className="producto-resumen-card">

          <span>Productos con poco stock</span>

          <strong>
            {productos.filter(
              p => Number(p.stock) <= 10
            ).length}
          </strong>

        </div>

        <div className="producto-resumen-card">

          <span>Total de unidades</span>

          <strong>
            {productos.reduce(
              (total, p) => total + Number(p.stock),
              0
            )}
          </strong>

        </div>

        <div className="producto-resumen-card">

          <span>Productos agotados</span>

          <strong>
            {productos.filter(
              p => Number(p.stock) === 0
            ).length}
          </strong>

        </div>

      </div>

      {/* FORMULARIO */}

      {esAdministrador && mostrarFormulario && (

        <div className="producto-formulario">

          <h3>
            {editando !== null
              ? 'Editar producto'
              : 'Registrar producto'}
          </h3>

          <form onSubmit={guardarProducto}>

            <div className="form-grid">

              <div>

                <label>Nombre del producto</label>

                <input
                  name="nombre"
                  value={formulario.nombre}
                  onChange={cambiarCampo}
                  placeholder="Ej. Cuaderno universitario"
                  maxLength={150}
                  disabled={guardando}
                  required
                />

              </div>

              <div>

                <label>Categoría</label>

                <select
                  name="categoria"
                  value={formulario.categoria}
                  onChange={cambiarCampo}
                  disabled={guardando}
                  required
                >

                  <option value="">
                    Seleccionar categoría
                  </option>

                  {categorias.map(categoria => (

                    <option
                      key={categoria.id}
                      value={categoria.nombre}
                    >
                      {categoria.nombre}
                    </option>

                  ))}

                </select>

              </div>

              <div>

                <label>Precio (Bs)</label>

                <input
                  name="precio"
                  type="number"
                  min="0.01"
                  max="99999999.99"
                  step="0.01"
                  value={formulario.precio}
                  onChange={cambiarCampo}
                  placeholder="0.00"
                  disabled={guardando}
                  required
                />

              </div>

              <div>

                <label>Stock</label>

                <input
                  name="stock"
                  type="number"
                  min="0"
                  max="2147483647"
                  step="1"
                  value={formulario.stock}
                  onChange={cambiarCampo}
                  placeholder="Cantidad disponible"
                  disabled={guardando}
                  required
                />

              </div>

            </div>

            <div className="form-botones">

              <button
                type="button"
                onClick={cancelarFormulario}
                disabled={guardando}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="btn-guardar"
                disabled={guardando}
              >
                {guardando
                  ? 'Guardando...'
                  : editando !== null
                    ? 'Guardar cambios'
                    : 'Registrar producto'}
              </button>

            </div>

          </form>

        </div>

      )}

      {/* TABLA DE PRODUCTOS */}

      <div className="productos-tabla-contenedor">

        <div className="productos-tabla-header">

          <h3>Lista de productos</h3>

          <input
            type="text"
            placeholder="Buscar producto o categoría..."
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
          />

        </div>

        <table className="productos-tabla">

          <thead>

            <tr>

              <th>Producto</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Stock</th>
              <th>Estado</th>

              {esAdministrador && (
                <th>Acciones</th>
              )}

            </tr>

          </thead>

          <tbody>

            {productosFiltrados.map(producto => (

              <tr key={producto.id}>

                <td>{producto.nombre}</td>

                <td>{producto.categoria}</td>

                <td>
                  Bs {Number(producto.precio).toFixed(2)}
                </td>

                <td>{producto.stock}</td>

                <td>

                  <span className={
                    Number(producto.stock) === 0
                      ? 'estado-agotado'
                      : Number(producto.stock) <= 10
                        ? 'estado-bajo'
                        : 'estado-disponible'
                  }>

                    {estadoProducto(producto.stock)}

                  </span>

                </td>

                {esAdministrador && (

                  <td>

                    <button
                      className="btn-editar"
                      disabled={guardando}
                      onClick={() =>
                        editarProducto(producto)
                      }
                    >
                      Editar
                    </button>

                    <button
                      className="btn-eliminar"
                      disabled={guardando}
                      onClick={() =>
                        eliminarProducto(producto.id)
                      }
                    >
                      Eliminar
                    </button>

                  </td>

                )}

              </tr>

            ))}

            {productosFiltrados.length === 0 && (

              <tr>

                <td colSpan={esAdministrador ? 6 : 5}>

                  No se encontraron productos.

                </td>

              </tr>

            )}

          </tbody>

        </table>

      </div>

    </div>
  )
}

export default Productos