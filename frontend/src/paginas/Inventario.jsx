import { useState, useEffect } from 'react'
import { api } from '../api'
import './Inventario.css'

function Inventario() {
  const [productos, setProductos] = useState([])
  const [movimientos, setMovimientos] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState('Todos')
  const [productoId, setProductoId] = useState('')
  const [tipo, setTipo] = useState('Entrada')
  const [cantidad, setCantidad] = useState('')
  const [motivo, setMotivo] = useState('')
  const [esAdmin, setEsAdmin] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const stockBajo = 10

  async function cargarDatos() {
    try {
      setError('')

      const [datosProductos, datosMovimientos, usuario] =
        await Promise.all([
          api('/inventario'),
          api('/inventario/movimientos'),
          api('/auth/perfil'),
        ])

      setProductos(datosProductos)
      setMovimientos(datosMovimientos)
      setEsAdmin(usuario.rol === 'Administrador')
    } catch (error) {
      setError(error.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarDatos()
  }, [])

  const totalUnidades = productos.reduce(
    (suma, p) => suma + Number(p.stock), 0
  )

  const productosBajos = productos.filter(
    p => p.stock <= stockBajo
  )

  const dinero = valor => `Bs ${Number(valor).toFixed(2)}`

  const fecha = valor =>
    new Date(valor).toLocaleString('es-BO', {
      timeZone: 'America/La_Paz',
    })

  function estadoProducto(stock) {
    if (stock === 0) return 'Agotado'
    if (stock <= stockBajo) return 'Bajo stock'
    return 'Disponible'
  }

  async function registrarMovimiento(e) {
    e.preventDefault()

    if (!esAdmin || guardando) return

    const producto = productos.find(
      p => p.id === Number(productoId)
    )

    const cantidadNumero = Number(cantidad)

    if (!producto) {
      alert('Selecciona un producto.')
      return
    }

    if (!Number.isInteger(cantidadNumero) || cantidadNumero <= 0) {
      alert('Ingresa una cantidad válida.')
      return
    }

    if (tipo === 'Salida' && cantidadNumero > producto.stock) {
      alert('No hay suficiente stock.')
      return
    }

    setGuardando(true)

    try {
      await api('/inventario/movimientos', {
        method: 'POST',
        body: {
          idProducto: Number(productoId),
          tipo,
          cantidad: cantidadNumero,
          motivo: motivo.trim() || 'Sin observación',
        },
      })

      setProductoId('')
      setCantidad('')
      setMotivo('')

      alert('¡Movimiento registrado correctamente!')

      await cargarDatos()
    } catch (error) {
      alert(error.message)
    } finally {
      setGuardando(false)
    }
  }

  const productosFiltrados = productos.filter(p => {
    const coincideBusqueda =
      p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      p.categoria.toLowerCase().includes(busqueda.toLowerCase())

    const coincideEstado =
      filtro === 'Todos' ||
      (filtro === 'Bajo stock' && p.stock > 0 && p.stock <= 10) ||
      (filtro === 'Agotados' && p.stock === 0) ||
      (filtro === 'Disponibles' && p.stock > 10)

    return coincideBusqueda && coincideEstado
  })

  if (cargando) return <p>Cargando inventario...</p>

  return (
    <div className="inventario-modulo">

      {error && (
        <div className="inventario-alerta">
          {error}
          <button onClick={cargarDatos}>Reintentar</button>
        </div>
      )}

      <div className="inventario-resumen">

        <div className="inventario-tarjeta">
          <span>Productos registrados</span>
          <strong>{productos.length}</strong>
          <small>Productos en inventario</small>
        </div>

        <div className="inventario-tarjeta">
          <span>Unidades disponibles</span>
          <strong>{totalUnidades}</strong>
          <small>Existencias totales</small>
        </div>

        <div className="inventario-tarjeta">
          <span>Productos con bajo stock o agotados</span>
          <strong>{productosBajos.length}</strong>
          <small>Necesitan atención</small>
        </div>

        <div className="inventario-tarjeta">
          <span>Valor del inventario</span>
          <strong>
            {dinero(productos.reduce(
              (suma, p) => suma + p.precio * p.stock, 0
            ))}
          </strong>
          <small>Valor según precios registrados</small>
        </div>

      </div>

      {productosBajos.length > 0 && (
        <div className="inventario-alerta">
          ⚠️ Atención: tienes {productosBajos.length} producto(s)
          con stock bajo o agotado.
        </div>
      )}

      <section className="inventario-panel">

        <h2>Control de existencias</h2>
        <p>Consulta los productos disponibles en la tienda.</p>

        <div className="inventario-filtros">
          <input
            type="search"
            placeholder="Buscar producto o categoría..."
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
          />

          <select
            value={filtro}
            onChange={e => setFiltro(e.target.value)}
          >
            <option>Todos</option>
            <option>Disponibles</option>
            <option>Bajo stock</option>
            <option>Agotados</option>
          </select>
        </div>

        <div className="inventario-tabla-scroll">
          <table className="inventario-tabla">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Estado</th>
              </tr>
            </thead>

            <tbody>
              {productosFiltrados.map(p => (
                <tr key={p.id}>
                  <td><strong>{p.nombre}</strong></td>
                  <td>{p.categoria}</td>
                  <td>{dinero(p.precio)}</td>
                  <td>{p.stock}</td>
                  <td>
                    <span className={
                      'inventario-estado ' +
                      (p.stock === 0 ? 'agotado' :
                        p.stock <= 10 ? 'bajo' : 'disponible')
                    }>
                      {estadoProducto(p.stock)}
                    </span>
                  </td>
                </tr>
              ))}

              {productosFiltrados.length === 0 && (
                <tr>
                  <td colSpan="5" className="inventario-vacio">
                    No se encontraron productos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </section>

      {esAdmin && (
        <section className="inventario-panel">

          <h2>Registrar movimiento</h2>
          <p>Registra entradas y salidas de productos.</p>

          <form
            className="inventario-formulario"
            onSubmit={registrarMovimiento}
          >
            <label>
              Producto
              <select
                value={productoId}
                onChange={e => setProductoId(e.target.value)}
                required
              >
                <option value="">Seleccionar producto</option>
                {productos.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} - Stock: {p.stock}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Tipo de movimiento
              <select
                value={tipo}
                onChange={e => setTipo(e.target.value)}
              >
                <option>Entrada</option>
                <option>Salida</option>
              </select>
            </label>

            <label>
              Cantidad
              <input
                type="number"
                min="1"
                step="1"
                placeholder="Ej. 10"
                value={cantidad}
                onChange={e => setCantidad(e.target.value)}
                required
              />
            </label>

            <label>
              Motivo u observación
              <input
                type="text"
                placeholder="Ej. Compra al proveedor"
                value={motivo}
                onChange={e => setMotivo(e.target.value)}
              />
            </label>

            <button
              type="submit"
              className="inventario-boton"
              disabled={guardando || Boolean(error)}
            >
              {guardando ? 'Registrando...' : 'Registrar movimiento'}
            </button>
          </form>

        </section>
      )}

      <section className="inventario-panel">

        <h2>Historial de movimientos</h2>
        <p>Entradas y salidas registradas.</p>

        <div className="inventario-tabla-scroll">
          <table className="inventario-tabla">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Producto</th>
                <th>Tipo</th>
                <th>Cantidad</th>
                <th>Stock anterior</th>
                <th>Stock nuevo</th>
                <th>Motivo</th>
              </tr>
            </thead>

            <tbody>
              {movimientos.length === 0 ? (
                <tr>
                  <td colSpan="7" className="inventario-vacio">
                    Todavía no hay movimientos registrados.
                  </td>
                </tr>
              ) : movimientos.map(m => (
                <tr key={m.id}>
                  <td>{fecha(m.fecha)}</td>
                  <td>{m.producto}</td>
                  <td>
                    <span className={
                      m.tipo === 'Entrada'
                        ? 'inventario-entrada'
                        : 'inventario-salida'
                    }>
                      {m.tipo}
                    </span>
                  </td>
                  <td>{m.cantidad}</td>
                  <td>{m.stockAnterior}</td>
                  <td>{m.stockNuevo}</td>
                  <td>{m.motivo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </section>
    </div>
  )
}

export default Inventario