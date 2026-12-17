import { useState, useEffect } from 'react'

import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom'

import {
  apiGet,
  apiPost,
  obtenerToken,
  obtenerSesion,
  eliminarSesion,
} from './services/api'

import './App.css'

import Productos from './paginas/Productos'
import Categorias from './paginas/Categorias'
import Ventas from './paginas/Ventas'
import Inventario from './paginas/Inventario'
import Usuarios from './paginas/Usuarios'
import Reportes from './paginas/Reportes'
import Login from './paginas/Login'
import HistorialAccesos from './paginas/HistorialAccesos'

// Rutas exclusivas del administrador
// Rutas exclusivas del administrador
function RutaAdministrador({ sesion, children }) {

  if (sesion?.rol !== 'Administrador') {
    return <Navigate to="/" replace />
  }

  return children
}

// Obtener fecha según el horario de Bolivia
function obtenerFecha(fecha) {

  return new Intl.DateTimeFormat('es-BO', {
    timeZone: 'America/La_Paz',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(fecha))
}

function App() {

  const navigate = useNavigate()
  const location = useLocation()
  const [menuAbierto, setMenuAbierto] = useState(false)

  useEffect(() => {
    setMenuAbierto(false)
  }, [location.pathname])

  // Sesión del usuario
  const [sesion, setSesion] = useState(
    obtenerSesion
  )

  const [verificando, setVerificando] =
    useState(true)

  const [errorSesion, setErrorSesion] =
    useState('')

  const [intentoSesion, setIntentoSesion] =
    useState(0)

  // Datos del dashboard
  const [productos, setProductos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [ventas, setVentas] = useState([])

  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  // Verificar sesión al iniciar la aplicación
  useEffect(() => {

    let activo = true

    async function verificarSesion() {

      setVerificando(true)
      setErrorSesion('')

      if (!obtenerToken()) {

        eliminarSesion()

        if (activo) {
          setSesion(null)
          setVerificando(false)
        }

        return
      }

      try {

        const usuario = await apiGet('/auth/perfil')

        if (activo) {

          localStorage.setItem(
            'sesion_libreria',
            JSON.stringify(usuario)
          )

          setSesion(usuario)
        }

      } catch (error) {

        if (activo) {

          if (error.status === 401) {

            eliminarSesion()
            setSesion(null)

          } else {

            setErrorSesion(error.message)
          }
        }

      } finally {

        if (activo) {
          setVerificando(false)
        }
      }
    }

    verificarSesion()

    return () => {
      activo = false
    }

  }, [intentoSesion])

  // Detectar token expirado
  useEffect(() => {

    function sesionExpirada() {

      eliminarSesion()

      setSesion(null)
      setProductos([])
      setCategorias([])
      setVentas([])

      navigate('/login', { replace: true })
    }

    window.addEventListener(
      'sesion-expirada',
      sesionExpirada
    )

    return () => {

      window.removeEventListener(
        'sesion-expirada',
        sesionExpirada
      )
    }

  }, [navigate])

  // Cargar información de Inicio
  useEffect(() => {

    if (
      !sesion ||
      verificando ||
      errorSesion ||
      location.pathname !== '/'
    ) {
      return
    }

    let activo = true

    async function cargarDatos() {

      setCargando(true)
      setError('')

      try {

        const [
          datosProductos,
          datosCategorias,
          datosVentas,
        ] = await Promise.all([

          apiGet('/productos'),
          apiGet('/categorias'),
          apiGet('/ventas'),

        ])

        if (activo) {

          setProductos(datosProductos)
          setCategorias(datosCategorias)
          setVentas(datosVentas)
        }

      } catch (error) {

        if (activo) {
          setError(error.message)
        }

      } finally {

        if (activo) {
          setCargando(false)
        }
      }
    }

    cargarDatos()

    return () => {
      activo = false
    }

  }, [sesion, location.pathname, verificando, errorSesion])

  // Iniciar sesión
  function iniciarSesion(usuario) {

    setSesion(usuario)

    navigate('/', { replace: true })
  }

  // Cerrar sesión
  async function cerrarSesion() {

  try {

    if (obtenerToken()) {
      await apiPost('/auth/logout')
    }

  } catch (error) {

    alert(
      'No se pudo registrar la salida en el servidor: ' +
      error.message
    )

  } finally {

    eliminarSesion()

    setSesion(null)
    setProductos([])
    setCategorias([])
    setVentas([])
    setErrorSesion('')

    navigate('/login', { replace: true })
  }
}

  // Menú de navegación
const menu = [

  { nombre: 'Inicio', icono: '⌂', ruta: '/' },

  { nombre: 'Usuarios', icono: '♙', ruta: '/usuarios' },

  { nombre: 'Productos', icono: '▣', ruta: '/productos' },

  { nombre: 'Categorías', icono: '▦', ruta: '/categorias' },

  { nombre: 'Ventas', icono: 'Bs', ruta: '/ventas' },

  { nombre: 'Inventario', icono: '▤', ruta: '/inventario' },

  { nombre: 'Reportes', icono: '▥', ruta: '/reportes' },

  { nombre: 'Historial de accesos', icono: '◷', ruta: '/accesos' },

]

  // Página actual
  const pagina = menu.find(
    item => item.ruta === location.pathname
  )?.nombre || 'Inicio'

  // Estadísticas
  const totalProductos = productos.length

  const totalCategorias = categorias.length

  const productosBajoStock = productos.filter(
    producto => Number(producto.stock) <= 10
  )

  const totalBajoStock = productosBajoStock.length

  // Ventas del día
  const hoy = obtenerFecha(new Date())

  const ventasHoy = ventas.filter(venta => {

    const fecha = new Date(venta.fecha)

    if (Number.isNaN(fecha.getTime())) {
      return false
    }

    return obtenerFecha(fecha) === hoy
  })

  const ingresosHoy = ventasHoy.reduce(
    (suma, venta) => suma + Number(venta.total),
    0
  )

  // Formato monetario
  const dinero = valor =>
    `Bs ${Number(valor).toFixed(2)}`

  // Esperar validación del token
  if (verificando) {

    return (

      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>

        <h3>Verificando sesión...</h3>

      </div>
    )
  }

  // Error de conexión al verificar sesión
  if (errorSesion) {

    return (

      <div style={{
        padding: '40px',
        textAlign: 'center',
      }}>

        <h2>No se pudo verificar la sesión</h2>

        <p>{errorSesion}</p>

        <button
          className="primary-button"
          onClick={() =>
            setIntentoSesion(i => i + 1)
          }
        >
          Reintentar
        </button>

        <button onClick={cerrarSesion}>
          Volver al login
        </button>

      </div>
    )
  }

  // Mostrar login si no hay sesión
  if (!sesion) {

    return (

      <Routes>

        <Route
          path="/login"
          element={
            <Login onLogin={iniciarSesion} />
          }
        />

        <Route
          path="*"
          element={
            <Navigate to="/login" replace />
          }
        />

      </Routes>
    )
  }

  // Evitar regresar al login
  if (location.pathname === '/login') {

    return <Navigate to="/" replace />
  }

  return (

    <div className="app-container">
      <div className="mobile-header">

        <button
          type="button"
          className="mobile-menu-button"
          aria-label="Abrir o cerrar menú"
          aria-expanded={menuAbierto}
          aria-controls="menu-lateral"
          onClick={() => setMenuAbierto(!menuAbierto)}
        >
          {menuAbierto ? '✕' : '☰'}
        </button>

        <strong>Librería & Tienda</strong>

      </div>

      {menuAbierto && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Cerrar menú"
          onClick={() => setMenuAbierto(false)}
        />
      )}

      {/* MENÚ LATERAL */}

      <aside
        id="menu-lateral"
        className={`sidebar ${menuAbierto ? 'sidebar-open' : ''}`}
      >

        <div className="brand">

          <div className="brand-icon">L</div>

          <div>

            <h2>Librería & Tienda</h2>

            <span>Panel administrativo</span>

          </div>

        </div>

        <p className="menu-title">
          MENÚ PRINCIPAL
        </p>

        <nav className="menu">

          {menu.filter(item =>

            sesion.rol === 'Administrador' ||

            [
              'Inicio',
              'Productos',
              'Ventas',
              'Inventario',
            ].includes(item.nombre)

          ).map(item => (

            <button
              key={item.nombre}
              className={
                location.pathname === item.ruta
                  ? 'menu-item active'
                  : 'menu-item'
              }
              onClick={() => {
                navigate(item.ruta)
                setMenuAbierto(false)
              }}
            >

              <span className="menu-icon">
                {item.icono}
              </span>

              {item.nombre}

            </button>

          ))}

        </nav>

        <button
          className="menu-item"
          onClick={cerrarSesion}
        >

          <span className="menu-icon">↪</span>

          Cerrar sesión

        </button>

        <div className="sidebar-footer">

          <div className="user-avatar">

            {sesion.nombre.charAt(0).toUpperCase()}

          </div>

          <div>

            <strong>{sesion.nombre}</strong>

            <span>{sesion.rol}</span>

          </div>

        </div>

      </aside>

      {/* CONTENIDO PRINCIPAL */}

      <main className="main-content">

        <header className="topbar">

          <div>

            <h1>{pagina}</h1>

            <p>
              Bienvenida al sistema de gestión
              de tu negocio.
            </p>

          </div>

          <div className="topbar-date">

            <span>●</span> Sesión activa

          </div>

        </header>

        <Routes>

          {/* INICIO */}

          <Route
            path="/"
            element={

              cargando ? (

                <section className="content-card">
                  <h3>Cargando información...</h3>
                </section>

              ) : error ? (

                <section className="content-card">

                  <h3>Error al cargar los datos</h3>

                  <p>{error}</p>

                  <button
                    className="primary-button"
                    onClick={() => window.location.reload()}
                  >
                    Reintentar
                  </button>

                </section>

              ) : (

                <>

                  {/* ESTADÍSTICAS */}

                  <section className="stats-grid">

                    <div className="stat-card">

                      <div className="stat-icon green">
                        ▣
                      </div>

                      <div>

                        <p>Total de productos</p>

                        <h2>{totalProductos}</h2>

                        <span>Productos registrados</span>

                      </div>

                    </div>

                    <div className="stat-card">

                      <div className="stat-icon gold">
                        Bs
                      </div>

                      <div>

                        <p>Ventas del día</p>

                        <h2>{dinero(ingresosHoy)}</h2>

                        <span>
                          {ventasHoy.length} ventas realizadas
                        </span>

                      </div>

                    </div>

                    <div className="stat-card">

                      <div className="stat-icon blue">
                        ▦
                      </div>

                      <div>

                        <p>Categorías</p>

                        <h2>{totalCategorias}</h2>

                        <span>Categorías registradas</span>

                      </div>

                    </div>

                    <div className="stat-card">

                      <div className="stat-icon red">
                        !
                      </div>

                      <div>

                        <p>Bajo stock</p>

                        <h2>{totalBajoStock}</h2>

                        <span>Productos por reponer</span>

                      </div>

                    </div>

                  </section>

                  {/* TABLA DE PRODUCTOS */}

                  <section className="content-card">

                    <div className="section-header">

                      <div>

                        <h2>Productos registrados</h2>

                        <p>
                          Resumen de productos disponibles
                          en el sistema
                        </p>

                      </div>

                      <button
                        className="primary-button"
                        onClick={() => navigate('/productos')}
                      >
                        + Ver productos
                      </button>

                    </div>

                    <div className="table-container">

                      <table>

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

                          {productos.length === 0 ? (

                            <tr>

                              <td
                                colSpan="5"
                                style={{
                                  textAlign: 'center',
                                }}
                              >

                                No hay productos registrados.

                              </td>

                            </tr>

                          ) : (

                            productos.map(producto => (

                              <tr key={producto.id}>

                                <td>

                                  <strong>
                                    {producto.nombre}
                                  </strong>

                                </td>

                                <td>{producto.categoria}</td>

                                <td>
                                  {dinero(producto.precio)}
                                </td>

                                <td>{producto.stock}</td>

                                <td>

                                  <span className={
                                    producto.stock <= 10
                                      ? 'status low'
                                      : 'status available'
                                  }>

                                    {Number(producto.stock) === 0
                                      ? 'Agotado'
                                      : producto.stock <= 10
                                        ? 'Bajo stock'
                                        : 'Disponible'}

                                  </span>

                                </td>

                              </tr>

                            ))

                          )}

                        </tbody>

                      </table>

                    </div>

                  </section>

                  {/* ALERTA DE INVENTARIO */}

                  {totalBajoStock > 0 && (

                    <section className="alert-card">

                      <div className="alert-icon">
                        !
                      </div>

                      <div>

                        <h3>
                          Atención: productos con bajo stock
                        </h3>

                        <p>

                          Tienes {totalBajoStock} producto(s)
                          que necesitan reposición. Revisa
                          el módulo de inventario.

                        </p>

                      </div>

                      <button
                        onClick={() => navigate('/inventario')}
                      >

                        Revisar inventario →

                      </button>

                    </section>

                  )}

                </>

              )

            }
          />

          {/* PRODUCTOS */}

          <Route
            path="/productos"
            element={
              <Productos sesion={sesion} />
            }
          />

          {/* CATEGORÍAS */}

          <Route
            path="/categorias"
            element={

              <RutaAdministrador sesion={sesion}>

                <Categorias />

              </RutaAdministrador>

            }
          />

          {/* VENTAS */}

          <Route
            path="/ventas"
            element={
              <Ventas sesion={sesion} />
            }
          />

          {/* INVENTARIO */}

          <Route
            path="/inventario"
            element={
              <Inventario sesion={sesion} />
            }
          />

          {/* USUARIOS */}

          <Route
            path="/usuarios"
            element={

              <RutaAdministrador sesion={sesion}>

                <Usuarios />

              </RutaAdministrador>

            }
          />

          {/* REPORTES */}

          <Route
            path="/reportes"
            element={

              <RutaAdministrador sesion={sesion}>

                <Reportes />

              </RutaAdministrador>

            }
          />

          {/* HISTORIAL DE ACCESOS */}

          <Route
            path="/accesos"
            element={

              <RutaAdministrador sesion={sesion}>

                <HistorialAccesos />

              </RutaAdministrador>

            }
          />

          {/* RUTAS INEXISTENTES */}

          <Route
            path="*"
            element={
              <Navigate to="/" replace />
            }
          />

        </Routes>

        <footer className="footer">

          Librería & Tienda © 2026 - Sistema de gestión

        </footer>

      </main>

    </div>
  )
}

export default App