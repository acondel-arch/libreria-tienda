import { useState, useEffect } from 'react'
import { api } from '../api'
import './Reportes.css'
import {
  generarPDFVentas,
  generarPDFInventario
} from '../services/pdf'
const zonaHoraria = 'America/La_Paz'

function obtenerFecha(valor) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: zonaHoraria,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(valor))

  const parte = tipo =>
    partes.find(p => p.type === tipo)?.value

  return `${parte('year')}-${parte('month')}-${parte('day')}`
}

function Reportes() {
  const [ventas, setVentas] = useState([])
  const [productos, setProductos] = useState([])
  const [resumen, setResumen] = useState(null)
  const [inventario, setInventario] = useState(null)
  const [graficoVentas, setGraficoVentas] = useState([])
  const [pagos, setPagos] = useState([])
  const [rankingProductos, setRankingProductos] = useState([])
  const [movimientos, setMovimientos] = useState(null)
  const [filtro, setFiltro] = useState('Todos')
  const [recarga, setRecarga] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const dinero = n => `Bs ${Number(n || 0).toFixed(2)}`

  const periodo =
    filtro === 'Hoy' ? 'hoy' :
      filtro === 'Mes' ? 'mes' : 'todos'

  useEffect(() => {
    let activo = true

    async function cargarDatos() {
      setCargando(true)
      setError('')

      try {
        const [
          datosResumen,
          datosVentasDia,
          datosPagos,
          datosRanking,
          datosInventario,
          datosMovimientos,
          datosVentas,
        ] = await Promise.all([
          api(`/reportes/resumen?periodo=${periodo}`),
          api(`/reportes/ventas-por-dia?periodo=${periodo}`),
          api(`/reportes/metodos-pago?periodo=${periodo}`),
          api(`/reportes/productos-mas-vendidos?periodo=${periodo}`),
          api('/reportes/inventario'),
          api(`/reportes/movimientos?periodo=${periodo}`),
          api('/ventas'),
        ])

        if (!activo) return

        setResumen(datosResumen)
        setGraficoVentas(
          [...datosVentasDia]
            .sort((a, b) => a.fecha.localeCompare(b.fecha))
            .slice(-7)
        )
        setPagos(datosPagos)
        setRankingProductos(datosRanking)
        setInventario(datosInventario)
        setProductos(datosInventario.productos)
        setMovimientos(datosMovimientos)
        setVentas(datosVentas)

      } catch (error) {
        if (activo) setError(error.message)
      } finally {
        if (activo) setCargando(false)
      }
    }

    cargarDatos()

    return () => {
      activo = false
    }
  }, [periodo, recarga])

  function actualizar() {
    setRecarga(valor => valor + 1)
  }

  const fechaHoy = obtenerFecha(new Date())

  const ventasFiltradas = ventas.filter(v => {
    const fecha = obtenerFecha(v.fecha)

    if (filtro === 'Hoy') return fecha === fechaHoy

    if (filtro === 'Mes') {
      return fecha.startsWith(fechaHoy.slice(0, 7))
    }

    return true
  })

  const totalVentas = resumen?.totalVentas || 0
  const ingresos = resumen?.ingresosTotales || 0
  const promedio = resumen?.ventaPromedio || 0
  const unidades = inventario?.resumen.totalUnidades || 0
  const bajoStock = inventario?.alertas || []

  const maxVenta = Math.max(
    1,
    ...graficoVentas.map(v => Number(v.ingresos))
  )

  return (
    <div className="reportes-modulo">

      <div className="reportes-encabezado">
        <div>
          <h2>Reportes y estadísticas</h2>
          <p>Consulta los resultados de tu librería y tienda.</p>
        </div>

        <button
          className="reportes-boton"
          onClick={actualizar}
          disabled={cargando}
        >
          Actualizar datos
        </button>
      </div>

      <div className="reportes-filtro">
        <label>
          Periodo de ventas:
          <select
            value={filtro}
            onChange={e => setFiltro(e.target.value)}
          >
            <option value="Todos">Todas las fechas</option>
            <option value="Hoy">Hoy</option>
            <option value="Mes">Este mes</option>
          </select>
        </label>
      </div>

      {cargando ? (
        <section className="reportes-panel">
          Cargando reportes...
        </section>
      ) : error ? (
        <section className="reportes-panel" role="alert">
          <p>{error}</p>
          <button
            className="reportes-boton"
            onClick={actualizar}
          >
            Reintentar
          </button>
        </section>
      ) : (
        <>

          <div className="reportes-resumen">

            <div className="reportes-tarjeta">
              <span>Total de ventas</span>
              <strong>{totalVentas}</strong>
              <small>Operaciones registradas</small>
            </div>

            <div className="reportes-tarjeta">
              <span>Ingresos por ventas</span>
              <strong>{dinero(ingresos)}</strong>
              <small>En el periodo seleccionado</small>
            </div>

            <div className="reportes-tarjeta">
              <span>Promedio por venta</span>
              <strong>{dinero(promedio)}</strong>
              <small>Importe promedio</small>
            </div>

            <div className="reportes-tarjeta">
              <span>Unidades en inventario</span>
              <strong>{unidades}</strong>
              <small>{bajoStock.length} productos con alerta</small>
            </div>

          </div>

          <div className="reportes-graficos">

            <section className="reportes-panel">

              <h3>Ventas por fecha</h3>
              <p>Ingresos de las últimas 7 fechas con ventas.</p>

              {graficoVentas.length === 0 ? (
                <div className="reportes-vacio">
                  No hay ventas en el periodo seleccionado.
                </div>
              ) : (
                <div className="reportes-barras">

                  {graficoVentas.map(v => (
                    <div
                      className="reportes-barra-item"
                      key={v.fecha}
                    >
                      <span>{v.fecha}</span>

                      <div className="reportes-barra-fondo">
                        <div
                          className="reportes-barra-relleno"
                          style={{
                            width: `${v.ingresos / maxVenta * 100}%`,
                          }}
                        />
                      </div>

                      <strong>{dinero(v.ingresos)}</strong>
                    </div>
                  ))}

                </div>
              )}

            </section>

            <section className="reportes-panel">

              <h3>Métodos de pago</h3>
              <p>Distribución de las ventas registradas.</p>

              {totalVentas === 0 ? (
                <div className="reportes-vacio">
                  Todavía no hay ventas en este periodo.
                </div>
              ) : (
                <div className="reportes-barras">

                  {pagos.map(p => (
                    <div
                      className="reportes-barra-item"
                      key={p.metodoPago}
                    >
                      <span>{p.metodoPago}</span>

                      <div className="reportes-barra-fondo">
                        <div
                          className="reportes-barra-relleno dorado"
                          style={{
                            width: `${p.cantidadVentas / totalVentas * 100}%`,
                          }}
                        />
                      </div>

                      <strong>{p.cantidadVentas}</strong>
                    </div>
                  ))}

                </div>
              )}

            </section>

          </div>

          <div className="reportes-graficos">

            <section className="reportes-panel">

              <h3>Productos más vendidos</h3>
              <p>Clasificación por cantidad de unidades vendidas.</p>

              <div className="reportes-tabla-scroll">
                <table className="reportes-tabla">

                  <thead>
                    <tr>
                      <th>Posición</th>
                      <th>Producto</th>
                      <th>Unidades</th>
                    </tr>
                  </thead>

                  <tbody>
                    {rankingProductos.map((p, i) => (
                      <tr key={p.id}>
                        <td>{i + 1}</td>
                        <td>{p.nombre}</td>
                        <td>{p.cantidadVendida}</td>
                      </tr>
                    ))}

                    {rankingProductos.length === 0 && (
                      <tr>
                        <td colSpan="3" className="reportes-vacio">
                          Sin ventas registradas.
                        </td>
                      </tr>
                    )}
                  </tbody>

                </table>
              </div>

            </section>

            <section className="reportes-panel">

              <h3>Estado del inventario</h3>
              <p>Productos que requieren reposición.</p>

              <div className="reportes-indicadores">

                <div>
                  <span>Disponibles</span>
                  <strong>
                    {productos.filter(p => p.stock > 10).length}
                  </strong>
                </div>

                <div>
                  <span>Bajo stock</span>
                  <strong>
                    {productos.filter(
                      p => p.stock > 0 && p.stock <= 10
                    ).length}
                  </strong>
                </div>

                <div>
                  <span>Agotados</span>
                  <strong>
                    {productos.filter(p => p.stock === 0).length}
                  </strong>
                </div>

              </div>

              <h4>Productos con alerta</h4>

              {bajoStock.length === 0 ? (
                <p>Todos los productos tienen stock suficiente.</p>
              ) : (
                <div className="reportes-alertas">
                  {bajoStock.map(p => (
                    <div key={p.id}>
                      <span>{p.nombre}</span>
                      <strong>{p.stock} unidades</strong>
                    </div>
                  ))}
                </div>
              )}

            </section>

          </div>

          <section className="reportes-panel">

            <h3>Movimientos de inventario</h3>
            <p>Resumen de movimientos en el periodo seleccionado.</p>

            <div className="reportes-indicadores">

              <div>
                <span>Movimientos</span>
                <strong>{movimientos?.totalMovimientos || 0}</strong>
              </div>

              <div>
                <span>Entradas</span>
                <strong>{movimientos?.totalEntradas || 0}</strong>
              </div>

              <div>
                <span>Salidas</span>
                <strong>{movimientos?.totalSalidas || 0}</strong>
              </div>

            </div>

          </section>

          <section className="reportes-panel">

            <h3>Exportar reportes</h3>
            <p>Descarga los reportes del sistema en formato PDF.</p>

            <div className="reportes-exportar">

              <button
                className="reportes-boton"
                onClick={() => generarPDFVentas(ventasFiltradas, filtro)}
              >
                Descargar ventas PDF
              </button>

              <button
                className="reportes-boton secundario"
                onClick={() => generarPDFInventario(productos)}
              >
                Descargar inventario PDF
              </button>

            </div>

            <p className="reportes-nota">
              Los reportes utilizan los datos almacenados
              en la base de datos MySQL.
            </p>

          </section>

        </>
      )}

    </div>
  )
}

export default Reportes