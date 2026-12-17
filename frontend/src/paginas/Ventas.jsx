import { useState, useEffect } from 'react'
import { api } from '../api'
import './Ventas.css'

function Ventas() {
  const [productos, setProductos] = useState([])
  const [ventas, setVentas] = useState([])
  const [carrito, setCarrito] = useState([])
  const [productoId, setProductoId] = useState('')
  const [cantidad, setCantidad] = useState(1)
  const [cliente, setCliente] = useState('')
  const [metodoPago, setMetodoPago] = useState('Efectivo')
  const [ventaDetalle, setVentaDetalle] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  async function cargarDatos() {
    try {
      setError('')

      const [datosProductos, datosVentas] =
        await Promise.all([
          api('/productos'),
          api('/ventas'),
        ])

      setProductos(datosProductos)
      setVentas(datosVentas)
    } catch (error) {
      setError(error.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarDatos()
  }, [])

  const dinero = valor => `Bs ${Number(valor).toFixed(2)}`

  const fecha = valor =>
    new Date(valor).toLocaleString('es-BO', {
      timeZone: 'America/La_Paz',
    })

  const total = carrito.reduce(
    (suma, item) => suma + item.precio * item.cantidad, 0
  )

  const totalVendido = ventas.reduce(
    (suma, venta) => suma + Number(venta.total), 0
  )

  function agregarProducto() {
    if (guardando) return

    const producto = productos.find(
      p => p.id === Number(productoId)
    )

    const cantidadNueva = Number(cantidad)

    if (!producto) {
      alert('Selecciona un producto.')
      return
    }

    if (!Number.isInteger(cantidadNueva) || cantidadNueva <= 0) {
      alert('Ingresa una cantidad válida.')
      return
    }

    const existente = carrito.find(p => p.id === producto.id)
    const cantidadActual = existente ? existente.cantidad : 0

    if (cantidadActual + cantidadNueva > producto.stock) {
      alert('La cantidad supera el stock disponible.')
      return
    }

    if (existente) {
      setCarrito(carrito.map(p =>
        p.id === producto.id
          ? { ...p, cantidad: p.cantidad + cantidadNueva }
          : p
      ))
    } else {
      setCarrito([
        ...carrito,
        { ...producto, cantidad: cantidadNueva },
      ])
    }

    setProductoId('')
    setCantidad(1)
  }

  function quitarProducto(id) {
    if (guardando) return
    setCarrito(carrito.filter(p => p.id !== id))
  }

  async function registrarVenta() {
    if (guardando) return

    if (carrito.length === 0) {
      alert('Agrega al menos un producto.')
      return
    }

    setGuardando(true)

    try {
      const inventarioActual = await api('/productos')
      setProductos(inventarioActual)

      for (const item of carrito) {
        const producto = inventarioActual.find(
          p => p.id === item.id
        )

        if (!producto || producto.stock < item.cantidad) {
          throw new Error(`Stock insuficiente para ${item.nombre}.`)
        }

        if (Number(producto.precio) !== Number(item.precio)) {
          throw new Error(
            `El precio de ${item.nombre} cambió. Vacía el carrito y vuelve a agregarlo.`
          )
        }
      }

      const venta = await api('/ventas', {
        method: 'POST',
        body: {
          cliente: cliente.trim() || 'Consumidor final',
          metodoPago,
          productos: carrito.map(p => ({
            idProducto: p.id,
            cantidad: p.cantidad,
          })),
        },
      })

      setCarrito([])
      setCliente('')
      setProductoId('')
      setCantidad(1)
      setMetodoPago('Efectivo')
      setVentaDetalle(venta)

      alert('¡Venta registrada y stock actualizado correctamente!')

      await cargarDatos()
    } catch (error) {
      alert(error.message)
    } finally {
      setGuardando(false)
    }
  }

  if (cargando) return <p>Cargando ventas...</p>

  return (
    <div className="ventas-modulo">

      {error && (
        <div className="ventas-panel" role="alert">
          {error}
          <button onClick={cargarDatos}>Reintentar</button>
        </div>
      )}

      <div className="ventas-resumen">

        <div className="ventas-tarjeta">
          <span>Ventas registradas</span>
          <strong>{ventas.length}</strong>
          <small>Total de operaciones</small>
        </div>

        <div className="ventas-tarjeta">
          <span>Ingresos registrados</span>
          <strong>{dinero(totalVendido)}</strong>
          <small>Importe acumulado</small>
        </div>

        <div className="ventas-tarjeta">
          <span>Productos en carrito</span>
          <strong>
            {carrito.reduce((s, p) => s + p.cantidad, 0)}
          </strong>
          <small>Unidades seleccionadas</small>
        </div>

      </div>

      <section className="ventas-panel">

        <div className="ventas-encabezado">
          <h2>Nueva venta</h2>
          <p>Registra los productos vendidos en la tienda.</p>
        </div>

        <div className="ventas-campos">

          <label>
            Cliente
            <input
              type="text"
              placeholder="Nombre del cliente (opcional)"
              value={cliente}
              onChange={e => setCliente(e.target.value)}
              disabled={guardando}
            />
          </label>

          <label>
            Método de pago
            <select
              value={metodoPago}
              onChange={e => setMetodoPago(e.target.value)}
              disabled={guardando}
            >
              <option>Efectivo</option>
              <option>QR</option>
              <option>Transferencia</option>
            </select>
          </label>

        </div>

        <h3>Agregar productos</h3>

        <div className="ventas-agregar">

          <label>
            Producto
            <select
              value={productoId}
              onChange={e => setProductoId(e.target.value)}
              disabled={guardando}
            >
              <option value="">Seleccionar producto</option>

              {productos.map(p => (
                <option
                  key={p.id}
                  value={p.id}
                  disabled={p.stock === 0}
                >
                  {p.nombre} - {dinero(p.precio)}
                  {' '}(Stock: {p.stock})
                </option>
              ))}
            </select>
          </label>

          <label>
            Cantidad
            <input
              type="number"
              min="1"
              step="1"
              value={cantidad}
              onChange={e => setCantidad(e.target.value)}
              disabled={guardando}
            />
          </label>

          <button
            type="button"
            className="ventas-boton"
            onClick={agregarProducto}
            disabled={guardando || Boolean(error)}
          >
            + Agregar
          </button>

        </div>

        <h3>Detalle de la venta</h3>

        <div className="ventas-tabla-scroll">
          <table className="ventas-tabla">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Precio</th>
                <th>Cantidad</th>
                <th>Subtotal</th>
                <th>Acción</th>
              </tr>
            </thead>

            <tbody>
              {carrito.length === 0 ? (
                <tr>
                  <td colSpan="5" className="ventas-vacio">
                    Todavía no agregaste productos.
                  </td>
                </tr>
              ) : carrito.map(p => (
                <tr key={p.id}>
                  <td>{p.nombre}</td>
                  <td>{dinero(p.precio)}</td>
                  <td>{p.cantidad}</td>
                  <td>{dinero(p.precio * p.cantidad)}</td>
                  <td>
                    <button
                      className="ventas-eliminar"
                      onClick={() => quitarProducto(p.id)}
                      disabled={guardando}
                    >
                      Quitar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ventas-total">
          <span>Total a pagar</span>
          <strong>{dinero(total)}</strong>
        </div>

        <div className="ventas-botones-final">

          <button
            className="ventas-cancelar"
            onClick={() => setCarrito([])}
            disabled={carrito.length === 0 || guardando}
          >
            Vaciar carrito
          </button>

          <button
            className="ventas-boton"
            onClick={registrarVenta}
            disabled={
              carrito.length === 0 || guardando || Boolean(error)
            }
          >
            {guardando ? 'Registrando...' : 'Registrar venta'}
          </button>

        </div>

      </section>

      <section className="ventas-panel">

        <div className="ventas-encabezado">
          <h2>Historial de ventas</h2>
          <p>Consulta las ventas registradas.</p>
        </div>

        <div className="ventas-tabla-scroll">
          <table className="ventas-tabla">
            <thead>
              <tr>
                <th>N.º</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Pago</th>
                <th>Total</th>
                <th>Detalle</th>
              </tr>
            </thead>

            <tbody>
              {ventas.length === 0 ? (
                <tr>
                  <td colSpan="6" className="ventas-vacio">
                    Aún no hay ventas registradas.
                  </td>
                </tr>
              ) : ventas.map(venta => (
                <tr key={venta.id}>
                  <td>{venta.id}</td>
                  <td>{fecha(venta.fecha)}</td>
                  <td>{venta.cliente}</td>
                  <td>{venta.metodoPago}</td>
                  <td>{dinero(venta.total)}</td>
                  <td>
                    <button
                      className="ventas-ver"
                      onClick={() => setVentaDetalle(venta)}
                    >
                      Ver detalle
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </section>

      {ventaDetalle && (
        <div
          className="ventas-modal-fondo"
          onClick={() => setVentaDetalle(null)}
        >
          <div
            className="ventas-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Detalle de venta"
            onClick={e => e.stopPropagation()}
          >
            <h2>Detalle de venta N.º {ventaDetalle.id}</h2>

            <p><strong>Fecha:</strong> {fecha(ventaDetalle.fecha)}</p>
            <p><strong>Cliente:</strong> {ventaDetalle.cliente}</p>
            <p><strong>Pago:</strong> {ventaDetalle.metodoPago}</p>
            <p><strong>ID vendedor:</strong> {ventaDetalle.usuarioId}</p>

            <div className="ventas-tabla-scroll">
              <table className="ventas-tabla">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Cant.</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>

                <tbody>
                  {ventaDetalle.productos.map(p => (
                    <tr key={p.id}>
                      <td>{p.nombre}</td>
                      <td>{p.cantidad}</td>
                      <td>{dinero(p.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="ventas-total">
              <span>Total</span>
              <strong>{dinero(ventaDetalle.total)}</strong>
            </div>

            <button
              className="ventas-boton"
              onClick={() => setVentaDetalle(null)}
            >
              Cerrar
            </button>

          </div>
        </div>
      )}

    </div>
  )
}

export default Ventas