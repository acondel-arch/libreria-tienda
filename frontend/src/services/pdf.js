import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

const dinero = (valor) => `Bs ${Number(valor).toFixed(2)}`

function fechaLocal(fecha) {
  return new Date(fecha).toLocaleString('es-BO', {
    timeZone: 'America/La_Paz',
  })
}

function crearDocumento(titulo, periodo) {
  const doc = new jsPDF()

  doc.setFillColor(24, 61, 48)
  doc.rect(0, 0, 210, 35, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')

  doc.text('LIBRERÍA Y TIENDA', 105, 15, {
    align: 'center',
  })

  doc.setFontSize(13)
  doc.text(titulo, 105, 25, {
    align: 'center',
  })

  doc.setTextColor(40, 40, 40)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')

  doc.text(`Periodo: ${periodo}`, 14, 45)

  doc.text(
    `Fecha de generación: ${fechaLocal(new Date())}`,
    14,
    52
  )

  return doc
}

function agregarPie(doc) {
  const paginas = doc.getNumberOfPages()

  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i)

    doc.setDrawColor(190, 190, 190)
    doc.line(14, 280, 196, 280)

    doc.setFontSize(9)
    doc.setTextColor(100, 100, 100)

    doc.text(
      'Sistema de Gestión de Librería y Tienda',
      14,
      286
    )

    doc.text(
      `Página ${i} de ${paginas}`,
      196,
      286,
      { align: 'right' }
    )
  }
}

export function generarPDFVentas(ventas, periodo = 'Todos') {
  const doc = crearDocumento('REPORTE DE VENTAS', periodo)

  const total = ventas.reduce(
    (suma, venta) => suma + Number(venta.total),
    0
  )

  doc.setFontSize(11)
  doc.text(`Ventas registradas: ${ventas.length}`, 14, 62)
  doc.text(`Ingresos totales: ${dinero(total)}`, 14, 69)

  autoTable(doc, {
    startY: 77,
    head: [
      ['N.º', 'Fecha', 'Cliente', 'Pago', 'Total']
    ],
    body: ventas.map((venta) => [
      venta.id,
      fechaLocal(venta.fecha),
      venta.cliente,
      venta.metodoPago,
      dinero(venta.total),
    ]),
    foot: [
      ['', '', '', 'TOTAL', dinero(total)]
    ],
    theme: 'striped',
    headStyles: {
      fillColor: [24, 61, 48],
      textColor: [255, 255, 255],
    },
    footStyles: {
      fillColor: [24, 61, 48],
    },
    styles: {
      fontSize: 9,
      cellPadding: 3,
    },
    margin: {
      top: 15,
      bottom: 22,
    },
  })

  agregarPie(doc)

  doc.save('Reporte_Ventas_Libreria.pdf')
}

export function generarPDFInventario(productos) {
  const doc = crearDocumento(
    'REPORTE DE INVENTARIO',
    'Inventario actual'
  )

  const unidades = productos.reduce(
    (suma, p) => suma + Number(p.stock),
    0
  )

  const valorInventario = productos.reduce(
    (suma, p) => suma + Number(p.precio) * Number(p.stock),
    0
  )

  doc.setFontSize(11)

  doc.text(
    `Productos registrados: ${productos.length}`,
    14,
    62
  )

  doc.text(`Unidades disponibles: ${unidades}`, 14, 69)

  doc.text(
    `Valor del inventario: ${dinero(valorInventario)}`,
    14,
    76
  )

  autoTable(doc, {
    startY: 84,
    head: [
      ['Producto', 'Categoría', 'Precio', 'Stock', 'Estado']
    ],
    body: productos.map((p) => [
      p.nombre,
      p.categoria,
      dinero(p.precio),
      p.stock,
      p.stock === 0
        ? 'Agotado'
        : p.stock <= 10
          ? 'Bajo stock'
          : 'Disponible',
    ]),
    theme: 'striped',
    headStyles: {
      fillColor: [24, 61, 48],
      textColor: [255, 255, 255],
    },
    styles: {
      fontSize: 9,
      cellPadding: 3,
    },
    margin: {
      top: 15,
      bottom: 22,
    },
  })

  agregarPie(doc)

  doc.save('Reporte_Inventario_Libreria.pdf')
}