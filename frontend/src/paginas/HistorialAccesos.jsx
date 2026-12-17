import { useState, useEffect } from 'react'
import { apiGet } from '../services/api'

import './HistorialAccesos.css'

function HistorialAccesos() {

  const [accesos, setAccesos] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState('Todos')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  async function cargarAccesos() {

    setCargando(true)
    setError('')

    try {

      const datos = await apiGet('/auth/accesos')

      setAccesos(datos)

    } catch (error) {

      setError(error.message)

    } finally {

      setCargando(false)
    }
  }

  useEffect(() => {
    cargarAccesos()
  }, [])

  // Identificar el navegador
  function obtenerNavegador(browser) {

    const navegador = browser || ''

    if (/Edg\//i.test(navegador)) return 'Edge'
    if (/OPR\//i.test(navegador)) return 'Opera'
    if (/SamsungBrowser/i.test(navegador)) return 'Samsung Internet'
    if (/Chrome|CriOS/i.test(navegador)) return 'Chrome'
    if (/Firefox|FxiOS/i.test(navegador)) return 'Firefox'
    if (/Safari/i.test(navegador)) return 'Safari'

    return 'Desconocido'
  }

  // Formatear fecha y hora de Bolivia
  function formatearFecha(fecha) {

    return new Date(fecha).toLocaleString('es-BO', {
      timeZone: 'America/La_Paz',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
  }

  // Formatear dirección IP
  function formatearIP(ip) {

    if (ip === '::1') return '127.0.0.1'

    return (ip || 'Desconocida')
      .replace(/^::ffff:/, '')
  }

  // Estadísticas
  const totalIngresos = accesos.filter(
    acceso => acceso.evento === 'Ingreso'
  ).length

  const totalSalidas = accesos.filter(
    acceso => acceso.evento === 'Salida'
  ).length

  // Búsqueda y filtrado
  const accesosFiltrados = accesos.filter(acceso => {

    const texto = busqueda.trim().toLowerCase()

    const coincideBusqueda = [
      acceso.usuario,
      acceso.correo,
      acceso.ip,
      obtenerNavegador(acceso.browser),
    ].some(valor =>
      String(valor || '').toLowerCase().includes(texto)
    )

    const coincideFiltro =
      filtro === 'Todos' ||
      acceso.evento === filtro

    return coincideBusqueda && coincideFiltro
  })

  return (

    <div className="accesos-page">

      <div className="accesos-header">

        <div>

          <h1>Historial de accesos</h1>

          <p>
            Control y seguimiento de los accesos
            al sistema.
          </p>

        </div>

        <button
          className="accesos-actualizar"
          onClick={cargarAccesos}
          disabled={cargando}
        >
          {cargando ? 'Cargando...' : '↻ Actualizar'}
        </button>

      </div>

      <div className="accesos-estadisticas">

        <div className="accesos-tarjeta">

          <span>Total de registros</span>

          <h2>{accesos.length}</h2>

          <p>Accesos registrados</p>

        </div>

        <div className="accesos-tarjeta ingresos">

          <span>Ingresos</span>

          <h2>{totalIngresos}</h2>

          <p>Inicios de sesión</p>

        </div>

        <div className="accesos-tarjeta salidas">

          <span>Salidas</span>

          <h2>{totalSalidas}</h2>

          <p>Cierres de sesión</p>

        </div>

      </div>

      {error && (

        <div className="accesos-error">
          {error}
        </div>

      )}

      <div className="accesos-contenedor">

        <div className="accesos-filtros">

          <input
            type="search"
            placeholder="Buscar usuario, correo, IP..."
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
          />

          <select
            value={filtro}
            onChange={e => setFiltro(e.target.value)}
          >

            <option value="Todos">
              Todos los eventos
            </option>

            <option value="Ingreso">
              Ingresos
            </option>

            <option value="Salida">
              Salidas
            </option>

          </select>

        </div>

        <div className="accesos-tabla-scroll">

          <table className="accesos-tabla">

            <thead>

              <tr>
                <th>ID</th>
                <th>Usuario</th>
                <th>Correo electrónico</th>
                <th>Dirección IP</th>
                <th>Evento</th>
                <th>Navegador</th>
                <th>Fecha y hora</th>
              </tr>

            </thead>

            <tbody>

              {cargando ? (

                <tr>
                  <td colSpan={7}>
                    Cargando historial de accesos...
                  </td>
                </tr>

              ) : accesosFiltrados.length === 0 ? (

                <tr>
                  <td colSpan={7}>
                    No se encontraron registros
                  </td>
                </tr>

              ) : (

                accesosFiltrados.map(acceso => (

                  <tr key={acceso.id}>

                    <td>{acceso.id}</td>

                    <td>{acceso.usuario}</td>

                    <td>{acceso.correo}</td>

                    <td>
                      {formatearIP(acceso.ip)}
                    </td>

                    <td>

                      <span className={
                        acceso.evento === 'Ingreso'
                          ? 'accesos-evento ingreso'
                          : 'accesos-evento salida'
                      }>
                        {acceso.evento}
                      </span>

                    </td>

                    <td title={acceso.browser}>
                      {obtenerNavegador(acceso.browser)}
                    </td>

                    <td>
                      {formatearFecha(acceso.fechaHora)}
                    </td>

                  </tr>

                ))
              )}

            </tbody>

          </table>

        </div>

        <div className="accesos-footer">

          Mostrando {accesosFiltrados.length} de{' '}
          {accesos.length} registros

        </div>

      </div>

    </div>
  )
}

export default HistorialAccesos