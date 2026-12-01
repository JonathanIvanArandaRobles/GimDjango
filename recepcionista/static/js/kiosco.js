  const OPERADORA_ACTUAL = (window.POS_CONFIG && window.POS_CONFIG.operadoraActual) || 'María González';
  let activePosTab = 'products'; // 'products' | 'movements' | 'notifications'
  let vistaActualPOS = 'grid';   // 'grid' | 'table'
  let medioPagoActual = 'Efectivo';
  let correlativoTicket = 1828;

  // 1. Catálogo Unificado con el Dueño (Sin precios de costo ni márgenes)
  let productos = [
    { id: '1', sku: 'BEB-001', codigoBarras: '7790001', nombre: 'Agua Mineral 500 ml', categoria: 'bebidas', proveedor: 'Distribuidora Matanza Bebidas', venta: 1200, stock: 18, minStock: 10, ventasMes: 190, imagen: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAmACkikB5Ls_2xq9MOa-s4KRqI_cGqScapcNu2Pw3J8SDMHf7sEU3-X4i5iQozt7NoyyboKFrr_1GQaUIXIuOSkLkx7HAoRD2E0IGMKMu5ZqYKeDYdoOodyloHmxp7UTttdqxaJwVgERKDWxvtXAUGrf3sNHZiG8jjtz5PT_ibpCLQx_TZlkCicO9Ys1ypAilbV1z3ZDZ6zZ53K89ILTyVcd4uqTsjz0QVFt5FwGPhtk63ifBdlPtbsQ' },
    { id: '2', sku: 'BEB-015', codigoBarras: '7790002', nombre: 'Bebida Isotónica Blue 500ml', categoria: 'bebidas', proveedor: 'Gatorade / Pepsico Bebidas', venta: 2400, stock: 7, minStock: 15, ventasMes: 215, imagen: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDm763P5W85Zq9R6w_ikvZDsgRyTTHt_yRWwmjHqAHz4BHPvc5D5A0JuHJ-ho4eb-VsdWFHH0gXtf0fseNphj-SkAQwtS6oWRG-9NvUxbppBRSWtfTJmXpJRY_K5Qpu9wctETeqsxxXo6dblNCTMrILSgmqh2kd_XV4KXli38AaN602UiHZoDqIaTYn5cU3e9EU3VpsnMlOyFEsJ72_Eglg08PqKhfE7Q8b9AtlhW1ssInxULYXKKIBwA' },
    { id: '3', sku: 'SNK-204', codigoBarras: '7790003', nombre: 'Barra Proteica Choc/Maní 60g', categoria: 'snacks', proveedor: 'Granix Mayorista', venta: 3200, stock: 23, minStock: 10, ventasMes: 148, imagen: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCnTIXmkA0txJn_8RcL1rf04QJiKxPbQ0ofBIAZMda3nA4cqJ_SWA37VzXTJ5l6V_YJcNVR4tvc_ZYKnc0271bWt6S-nF58yUYK9JyAZ10bRN-tSbloXr-n7Rcuz0btT8oJBgqbRUsMgGOnaiwmPVdTRNI6F6j8hEId-e5uJ2QXeEUBOKeGJWQm676PYI-g2zE-QQE6HmSk85qg4KqKhwVRJz5L4N-BpeIPpODYpzpCREL6OVc9xu1boQ' },
    { id: '4', sku: 'LAC-405', codigoBarras: '7790004', nombre: 'Yogur Proteico Griego 300g', categoria: 'lacteos', proveedor: 'Distribuidora Matanza Bebidas', venta: 3400, stock: 12, minStock: 8, ventasMes: 85, imagen: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=500&q=80' },
    { id: '5', sku: 'BEB-022', codigoBarras: '7790005', nombre: 'Bebida Energizante 354ml', categoria: 'bebidas', proveedor: 'Distribuidora Matanza Bebidas', venta: 2900, stock: 14, minStock: 10, ventasMes: 95, imagen: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAhKUjrFlVaSH4i1XHAY24VSlMimgxi354-sQjvKl1MI8vBaxmS1v0s_4zMCAr9czarWSzys6y0NIUPzZ_iYmijm7GkYv2LElRtNGpwMupklH8Y5CLSPZwufc9llTGUWeLWbkR9Ujg9wCMNpSpaMQFAtANWSIgoc9HdAd9RS94ZgHqtFEe19a8E6GHwIuIf7c71DJ02Toqk_Zxg8tP4n8vFMJQR0wHCGO58jVwRKLGbAO7RqyizupJGrw' },
    { id: '6', sku: 'SUP-101', codigoBarras: '7790006', nombre: 'Batido Whey Protein 400ml', categoria: 'suplementos', proveedor: 'NutriSport Argentina S.A.', venta: 4500, stock: 9, minStock: 5, ventasMes: 64, imagen: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA6g-kUECRxRgH_d9xxWbs_7FHor4H4BwUVSS40U2NPJOC37c1mh1YElf4U__3i92HJXAaTn_gKXn4ulUMmhe9YC3mK2vyHEycAkU-ctDsxzCtFssxiMSWM_-WLSVInDoMnti54SHh82t7F_PQXVqCw_RLDnsSgaWdxoD9PCYHsYxVbq_XSkkcROqDXL0-WLSnNWqS0qQkSw32Wy-zaDxbAqyUGytGr7LZZyRl9uFI3Cg6PQQZeQIQVmQ' },
    { id: '7', sku: 'ACC-301', codigoBarras: '7790007', nombre: 'Toalla Microfibra Oeste', categoria: 'accesorios', proveedor: 'Textil Merchandising OFC', venta: 5800, stock: 5, minStock: 10, ventasMes: 40, imagen: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAAQ_l2s0rEEnRq-kXxXh0q-Maf7wFu8NlMqHdJ-WELSRLOmk_GnjuUxPDK8RthMXilwNGTcBIAkaqcAXKz3GxrXu55hnPKOLda10I2UHwFv47Fsx_64brLPu-gE_Vy2YoAd-uLzuSvik27rALCfFO1kTcRaN2tFZy8Lho_X8U3qleJxd-q_v7VCbjmRFQg-_YH-Dr0Y2C3vm-VfG41iEWf0H3roSs79r2GiNAx9Ds_ortP11YJHd5DLQ' },
    { id: '8', sku: 'ACC-302', codigoBarras: '7790008', nombre: 'Candado para Locker', categoria: 'accesorios', proveedor: 'FitEquipment & Accesorios', venta: 3500, stock: 16, minStock: 5, ventasMes: 32, imagen: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA0cEp7dJMbev9ym0eIx4voagyME00ELKQzJJNveqdgfXXcDyQBzJDyPNf5BGh2rVexWPmNefd5BwC8T3ZGurmEAfuexy5LTeFURIVJlKxZkcP1i0JY__Lg0uufithNRVqWhPO9clSXR5yjg8I4rbLSaHPK1-8GhXYAOi88suN7YtzmTDbz7LiikYo5zKcgPxsJ_1wWCqzO8KmeZnL7fUdKggU83lDpMk-jhWZOT2NTRSldlbu-3gXJBw' }
  ];

  let carrito = [];

  // Datos estáticos de demostración que siempre se conservan
  let movimientosTurno = [
    { id: 'demo-mov-1', hora: '16:35', ticket: '#1827', productoId: 'demo-2', productoNombre: 'Bebida Isotónica Blue 500ml', sku: 'BEB-015', tipo: 'venta', cantidad: -2, stockDespues: 7, cobro: 4800, medio: 'Efectivo', motivo: 'Venta mostrador', anulada: false },
    { id: 'demo-mov-2', hora: '16:35', ticket: '#1827', productoId: 'demo-3', productoNombre: 'Barra Proteica Choc/Maní 60g', sku: 'SNK-204', tipo: 'venta', cantidad: -1, stockDespues: 23, cobro: 3200, medio: 'Efectivo', motivo: 'Venta mostrador', anulada: false },
    { id: 'demo-mov-3', hora: '16:10', ticket: '#1826', productoId: 'demo-2', productoNombre: 'Bebida Isotónica Blue 500ml', sku: 'BEB-015', tipo: 'venta', cantidad: -1, stockDespues: 9, cobro: 2400, medio: 'QR MODO', motivo: 'Venta mostrador', anulada: false },
    { id: 'demo-mov-4', hora: '15:42', ticket: '#1825', productoId: 'demo-3', productoNombre: 'Barra Proteica Choc/Maní 60g', sku: 'SNK-204', tipo: 'venta', cantidad: -2, stockDespues: 24, cobro: 6400, medio: 'Tarjeta POS', motivo: 'Venta mostrador', anulada: false }
  ];

  let notificacionesDueno = [
    { id: 'demo-noti-1', hora: '15:20', tipo: 'Solicitud de reposición', producto: 'Bebida Isotónica Blue 500ml', mensaje: 'Quedan solo 7 unidades en la heladera de recepción.', prioridad: 'Urgente', estado: 'Enviada al dueño' },
    { id: 'demo-noti-2', hora: '14:15', tipo: 'Nota general de turno', producto: 'General (Sin producto)', mensaje: 'Apertura de mostrador turno tarde sin novedades.', prioridad: 'Normal', estado: 'Leída' }
  ];

  // Fusión: Los datos reales de Django se agregan arriba de los datos estáticos de prueba
  (function fusionarDatosRealesConDemo() {
    // 1. Productos: conservamos los 8 de demo (con prefijo demo- si hay colisión de ID) y anteponemos los reales de BD
    productos = productos.map(p => ({ ...p, id: `demo-${p.id}` }));
    const elProds = document.getElementById('django-products-source');
    if (elProds && elProds.textContent.trim()) {
      try {
        const datosProd = JSON.parse(elProds.textContent);
        if (Array.isArray(datosProd) && datosProd.length > 0) {
          const reales = datosProd.map(p => ({
            id: String(p.id),
            sku: p.sku || `KIO-${String(p.id).padStart(3, '0')}`,
            codigoBarras: p.codigoBarras || '',
            nombre: p.nombre,
            categoria: (p.categoria || 'bebidas').toLowerCase(),
            proveedor: p.proveedor || 'General',
            venta: Number(p.venta || 0),
            stock: Number(p.stock || 0),
            minStock: Number(p.minStock || 10),
            ventasMes: Number(p.ventasMes || 0),
            imagen: p.imagen || 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?auto=format&fit=crop&w=500&q=80'
          }));
          // Evitamos duplicar si creaste en BD un producto con el mismo nombre exacto que uno demo
          const nombresReales = new Set(reales.map(r => r.nombre.toLowerCase()));
          const demosFiltrados = productos.filter(d => !nombresReales.has(d.nombre.toLowerCase()));
          productos = [...reales, ...demosFiltrados];
        }
      } catch (err) {
        console.warn('Error leyendo productos de Django:', err);
      }
    }

    // 2. Movimientos: anteponemos los movimientos reales de MySQL a los 4 de demostración
    const elMovs = document.getElementById('django-movements-source');
    if (elMovs && elMovs.textContent.trim()) {
      try {
        const datosMov = JSON.parse(elMovs.textContent);
        if (Array.isArray(datosMov) && datosMov.length > 0) {
          const datosMovLimpios = datosMov.filter(
            m => m.tipo !== 'anulacion_venta' && m.tipo !== 'anulacion_recepcion'
          );
          movimientosTurno = [...datosMovLimpios, ...movimientosTurno];
          const ticketsReales = datosMov
            .map(m => m.ticket && m.ticket.startsWith('#') ? parseInt(m.ticket.replace('#', ''), 10) : 0)
            .filter(n => !isNaN(n));
          if (ticketsReales.length > 0) {
            correlativoTicket = Math.max(correlativoTicket, ...ticketsReales) + 1;
          }
        }
      } catch (err) {
        console.warn('Error leyendo movimientos de Django:', err);
      }
    }

    // 3. Notificaciones: anteponemos los avisos reales de MySQL a los 2 de demostración
    const elNotifs = document.getElementById('django-notifications-source');
    if (elNotifs && elNotifs.textContent.trim()) {
      try {
        const datosNotif = JSON.parse(elNotifs.textContent);
        if (Array.isArray(datosNotif) && datosNotif.length > 0) {
          notificacionesDueno = [...datosNotif, ...notificacionesDueno];
        }
      } catch (err) {
        console.warn('Error leyendo notificaciones de Django:', err);
      }
    }
  })();

  function obtenerCsrfToken() {
    const match = document.cookie.match(/csrftoken=([^;]+)/);
    if (match) return match[1];
    return (window.POS_CONFIG && window.POS_CONFIG.csrfToken) || '';
  }

  const MAPA_IMAGENES_BASE = {
    'agua mineral 500 ml': 'https://lh3.googleusercontent.com/aida-public/AB6AXuAmACkikB5Ls_2xq9MOa-s4KRqI_cGqScapcNu2Pw3J8SDMHf7sEU3-X4i5iQozt7NoyyboKFrr_1GQaUIXIuOSkLkx7HAoRD2E0IGMKMu5ZqYKeDYdoOodyloHmxp7UTttdqxaJwVgERKDWxvtXAUGrf3sNHZiG8jjtz5PT_ibpCLQx_TZlkCicO9Ys1ypAilbV1z3ZDZ6zZ53K89ILTyVcd4uqTsjz0QVFt5FwGPhtk63ifBdlPtbsQ',
    'bebida isotónica blue 500ml': 'https://lh3.googleusercontent.com/aida-public/AB6AXuDm763P5W85Zq9R6w_ikvZDsgRyTTHt_yRWwmjHqAHz4BHPvc5D5A0JuHJ-ho4eb-VsdWFHH0gXtf0fseNphj-SkAQwtS6oWRG-9NvUxbppBRSWtfTJmXpJRY_K5Qpu9wctETeqsxxXo6dblNCTMrILSgmqh2kd_XV4KXli38AaN602UiHZoDqIaTYn5cU3e9EU3VpsnMlOyFEsJ72_Eglg08PqKhfE7Q8b9AtlhW1ssInxULYXKKIBwA',
    'barra proteica choc/maní 60g': 'https://lh3.googleusercontent.com/aida-public/AB6AXuCnTIXmkA0txJn_8RcL1rf04QJiKxPbQ0ofBIAZMda3nA4cqJ_SWA37VzXTJ5l6V_YJcNVR4tvc_ZYKnc0271bWt6S-nF58yUYK9JyAZ10bRN-tSbloXr-n7Rcuz0btT8oJBgqbRUsMgGOnaiwmPVdTRNI6F6j8hEId-e5uJ2QXeEUBOKeGJWQm676PYI-g2zE-QQE6HmSk85qg4KqKhwVRJz5L4N-BpeIPpODYpzpCREL6OVc9xu1boQ',
    'yogur proteico griego 300g': 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=500&q=80',
    'bebida energizante 354ml': 'https://lh3.googleusercontent.com/aida-public/AB6AXuAhKUjrFlVaSH4i1XHAY24VSlMimgxi354-sQjvKl1MI8vBaxmS1v0s_4zMCAr9czarWSzys6y0NIUPzZ_iYmijm7GkYv2LElRtNGpwMupklH8Y5CLSPZwufc9llTGUWeLWbkR9Ujg9wCMNpSpaMQFAtANWSIgoc9HdAd9RS94ZgHqtFEe19a8E6GHwIuIf7c71DJ02Toqk_Zxg8tP4n8vFMJQR0wHCGO58jVwRKLGbAO7RqyizupJGrw',
    'batido whey protein 400ml': 'https://lh3.googleusercontent.com/aida-public/AB6AXuA6g-kUECRxRgH_d9xxWbs_7FHor4H4BwUVSS40U2NPJOC37c1mh1YElf4U__3i92HJXAaTn_gKXn4ulUMmhe9YC3mK2vyHEycAkU-ctDsxzCtFssxiMSWM_-WLSVInDoMnti54SHh82t7F_PQXVqCw_RLDnsSgaWdxoD9PCYHsYxVbq_XSkkcROqDXL0-WLSnNWqS0qQkSw32Wy-zaDxbAqyUGytGr7LZZyRl9uFI3Cg6PQQZeQIQVmQ',
    'toalla microfibra oeste': 'https://lh3.googleusercontent.com/aida-public/AB6AXuAAQ_l2s0rEEnRq-kXxXh0q-Maf7wFu8NlMqHdJ-WELSRLOmk_GnjuUxPDK8RthMXilwNGTcBIAkaqcAXKz3GxrXu55hnPKOLda10I2UHwFv47Fsx_64brLPu-gE_Vy2YoAd-uLzuSvik27rALCfFO1kTcRaN2tFZy8Lho_X8U3qleJxd-q_v7VCbjmRFQg-_YH-Dr0Y2C3vm-VfG41iEWf0H3roSs79r2GiNAx9Ds_ortP11YJHd5DLQ',
    'candado para locker': 'https://lh3.googleusercontent.com/aida-public/AB6AXuA0cEp7dJMbev9ym0eIx4voagyME00ELKQzJJNveqdgfXXcDyQBzJDyPNf5BGh2rVexWPmNefd5BwC8T3ZGurmEAfuexy5LTeFURIVJlKxZkcP1i0JY__Lg0uufithNRVqWhPO9clSXR5yjg8I4rbLSaHPK1-8GhXYAOi88suN7YtzmTDbz7LiikYo5zKcgPxsJ_1wWCqzO8KmeZnL7fUdKggU83lDpMk-jhWZOT2NTRSldlbu-3gXJBw'
  };

  function aplicarEstadoServidorPOS(data) {
    if (!data || !data.ok) return;

    if (Array.isArray(data.productos) && data.productos.length > 0) {
      productos = data.productos.map(p => ({
        id: String(p.id),
        sku: p.sku,
        codigoBarras: p.codigoBarras || '',
        nombre: p.nombre,
        categoria: (p.categoria || 'bebidas').toLowerCase(),
        proveedor: p.proveedor || 'General',
        venta: Number(p.venta || 0),
        stock: Number(p.stock || 0),
        minStock: Number(p.minStock || 10),
        ventasMes: Number(p.ventasMes || 0),
        imagen: p.imagen || MAPA_IMAGENES_BASE[(p.nombre || '').toLowerCase()] || 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?auto=format&fit=crop&w=500&q=80'
      }));
    }

    if (Array.isArray(data.proveedores_activos)) {
      const selRecepcion = document.getElementById('recepcion-proveedor');
      if (selRecepcion) {
        const valorActual = selRecepcion.value;
        selRecepcion.innerHTML = '<option value="">Seleccioná el proveedor...</option>' +
          data.proveedores_activos.map(nombre => `<option value="${nombre}">${nombre}</option>`).join('');
        if (data.proveedores_activos.includes(valorActual)) selRecepcion.value = valorActual;
      }

      const selFiltroProv = document.getElementById('filter-proveedor');
      if (selFiltroProv) {
        const filtroActual = selFiltroProv.value;
        selFiltroProv.innerHTML = '<option value="TODOS">Proveedor: Todos</option>' +
          data.proveedores_activos.map(nombre => `<option value="${nombre}">${nombre}</option>`).join('');
        if (data.proveedores_activos.includes(filtroActual)) selFiltroProv.value = filtroActual;
      }
    }

    if (Array.isArray(data.movimientos)) {
      movimientosTurno = data.movimientos.map(m => {
        const partesMotivo = (m.motivo || '').split(' | Cancelada: ');
        return {
          ...m,
          motivo: partesMotivo[0],
          motivoCancelacion: partesMotivo[1] || (m.anulada ? m.motivo : '')
        };
      });

      const ticketsReales = movimientosTurno
        .map(m => m.ticket && m.ticket.startsWith('#') ? parseInt(m.ticket.replace('#', ''), 10) : 0)
        .filter(n => !isNaN(n) && n > 0);
      if (ticketsReales.length > 0) {
        correlativoTicket = Math.max(correlativoTicket, ...ticketsReales) + 1;
      }
    }

    if (Array.isArray(data.notificaciones)) {
      notificacionesDueno = data.notificaciones;
    }

    renderizarCatalogoPOS();
    if (typeof renderizarVentasTurno === 'function') renderizarVentasTurno();
    renderizarMovimientosTurno();
    renderizarNotificacionesPOS();
    if (typeof actualizarContadoresPestanasPOS === 'function') actualizarContadoresPestanasPOS();
  }

  async function sincronizarEstadoDesdeMySQL() {
    try {
      const resp = await fetch(window.POS_CONFIG.urlSync, {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      });
      if (resp.ok) {
        const data = await resp.json();
        aplicarEstadoServidorPOS(data);
      }
    } catch (err) {
      console.warn('Error al sincronizar estado inicial desde MySQL:', err);
    }
  }

  async function enviarOperacionBackend(payload) {
    try {
      const resp = await fetch(window.POS_CONFIG.urlSync, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': obtenerCsrfToken()
        },
        body: JSON.stringify(payload)
      });
      if (!resp.ok) throw new Error('Error en el servidor de Django');
      const data = await resp.json();
      aplicarEstadoServidorPOS(data);
      return data;
    } catch (err) {
      console.error('Error conectando con Django:', err);
      mostrarToast('Error de conexión. La operación no se guardó.', true);
      return { ok: false, error: 'Falla de red' };
    }
  }

  const CATEGORIAS_LABELS = {
    suplementos: 'Suplementos',
    snacks: 'Snacks',
    bebidas: 'Bebidas',
    lacteos: 'Lácteos',
    accesorios: 'Accesorios'
  };

  const TIPOS_MOV_BADGE = {
    venta:               { label: 'Venta',               clase: 'bg-primary-container/20 text-on-primary-container' },
    compra_recibida:     { label: 'Recepción',           clase: 'bg-secondary-fixed text-on-secondary-fixed-variant' },
    devolucion:          { label: 'Devolución',          clase: 'bg-primary-container/20 text-on-primary-container' },
    sobrante:            { label: 'Sobrante',            clase: 'bg-primary-container/20 text-on-primary-container' },
    merma:               { label: 'Merma',               clase: 'bg-error-container text-on-error-container' },
    faltante:            { label: 'Faltante',            clase: 'bg-error-container/60 text-on-error-container' },
    anulacion_venta:     { label: 'Anulación Venta',     clase: 'bg-surface-container text-on-surface' },
    anulacion_recepcion: { label: 'Anulación Recepción', clase: 'bg-surface-container text-on-surface' }
  };

  function formatoPesos(n) {
    return '$' + Number(n || 0).toLocaleString('es-AR');
  }

  function horaActualStr() {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  // =========================================================================
  // CONMUTADOR DE LAS 3 PESTAÑAS (PRODUCTOS | MOVIMIENTOS | NOTIFICACIONES)
  // =========================================================================
  function switchPosTab(tab) {
    activePosTab = tab;

    const tabs = {
      products: document.getElementById('subTabProductos'),
      sales: document.getElementById('subTabVentas'),
      movements: document.getElementById('subTabMovimientos'),
      notifications: document.getElementById('subTabNotificaciones')
    };
    const views = {
      products: document.getElementById('viewProductsPOS'),
      sales: document.getElementById('viewSalesPOS'),
      movements: document.getElementById('viewMovementsPOS'),
      notifications: document.getElementById('viewNotificationsPOS')
    };

    const activeCls = 'px-3.5 py-2 rounded-xl bg-primary-container text-on-primary-container font-label-md text-label-md transition-all flex items-center gap-1.5 shadow-xs cursor-pointer';
    const inactiveCls = 'px-3.5 py-2 rounded-xl text-on-surface-variant hover:text-on-surface font-label-md text-label-md transition-all flex items-center gap-1.5 cursor-pointer';

    Object.keys(tabs).forEach(k => {
      if (tabs[k]) tabs[k].className = (k === tab) ? activeCls : inactiveCls;
      if (views[k]) {
        views[k].classList.add('hidden');
        views[k].classList.remove('grid', 'flex');
      }
    });

    const filtersProductsBar = document.getElementById('filters-products-bar');
    const filtersSalesBar = document.getElementById('filters-sales-bar');
    const filtersMovementsBar = document.getElementById('filters-movements-bar');
    const filtersNotificationsBar = document.getElementById('filters-notifications-bar');
    const btnGrid = document.getElementById('btn-vista-grid');
    const btnTable = document.getElementById('btn-vista-table');
    const searchInput = document.getElementById('input-buscar-producto');

    const btnRecepcion = document.getElementById('btn-header-recepcion');
    const btnHeaderAccion = document.getElementById('btn-header-realizar-venta');
    const labelHeaderAccion = document.getElementById('label-btn-realizar-venta');
    const iconHeaderAccion = btnHeaderAccion ? btnHeaderAccion.querySelector('.material-symbols-outlined') : null;

    [filtersProductsBar, filtersSalesBar, filtersMovementsBar, filtersNotificationsBar].forEach(bar => {
      if (bar) {
        bar.classList.add('hidden');
        bar.classList.remove('flex');
      }
    });

    // Ocultar por defecto el botón de Recibir Mercadería (solo se muestra en 'movements')
    if (btnRecepcion) {
      btnRecepcion.classList.add('hidden');
      btnRecepcion.classList.remove('flex');
    }

    if (tab === 'products') {
      views.products.classList.remove('hidden');
      views.products.classList.add('grid');

      if (filtersProductsBar) {
        filtersProductsBar.classList.remove('hidden');
        filtersProductsBar.classList.add('flex');
      }

      if (btnHeaderAccion) {
        btnHeaderAccion.classList.remove('hidden');
        btnHeaderAccion.onclick = abrirModalRealizarVenta;
        if (labelHeaderAccion) labelHeaderAccion.textContent = 'Realizar venta';
        if (iconHeaderAccion) iconHeaderAccion.textContent = 'shopping_cart';
      }

      if (searchInput) {
        searchInput.value = '';
        searchInput.disabled = false;
        searchInput.placeholder = 'Buscar producto, SKU, código EAN o proveedor (F3)...';
      }

      if (vistaActualPOS === 'grid') {
        btnGrid.className = activeCls;
        btnTable.className = inactiveCls;
      } else {
        btnTable.className = activeCls;
        btnGrid.className = inactiveCls;
      }
      actualizarVistasCarrito();
      renderizarCatalogoPOS();

    } else if (tab === 'sales') {
      views.sales.classList.remove('hidden');
      views.sales.classList.add('flex');

      if (filtersSalesBar) {
        filtersSalesBar.classList.remove('hidden');
        filtersSalesBar.classList.add('flex');
      }

      if (btnHeaderAccion) {
        btnHeaderAccion.classList.remove('hidden');
        btnHeaderAccion.onclick = abrirModalRealizarVenta;
        if (labelHeaderAccion) labelHeaderAccion.textContent = 'Realizar venta';
        if (iconHeaderAccion) iconHeaderAccion.textContent = 'shopping_cart';
      }

      if (searchInput) {
        searchInput.value = '';
        searchInput.disabled = false;
        searchInput.placeholder = 'Buscar venta por #ticket, producto, SKU o medio de pago...';
      }

      btnTable.className = activeCls;
      btnGrid.className = inactiveCls + ' opacity-40 cursor-not-allowed pointer-events-none';
      actualizarVistasCarrito();
      renderizarVentasTurno();

    } else if (tab === 'movements') {
      views.movements.classList.remove('hidden');
      views.movements.classList.add('flex');

      if (filtersMovementsBar) {
        filtersMovementsBar.classList.remove('hidden');
        filtersMovementsBar.classList.add('flex');
      }

      // En "Movimientos" ocultamos "Realizar venta" y mostramos únicamente "Recibir mercadería"
      if (btnHeaderAccion) btnHeaderAccion.classList.add('hidden');
      document.getElementById('badge-carrito-header')?.classList.add('hidden');

      if (btnRecepcion) {
        btnRecepcion.classList.remove('hidden');
        btnRecepcion.classList.add('flex');
      }

      if (searchInput) {
        searchInput.value = '';
        searchInput.disabled = false;
        searchInput.placeholder = 'Buscar recepción o ajuste por producto, SKU, proveedor o remito...';
      }

      btnTable.className = activeCls;
      btnGrid.className = inactiveCls + ' opacity-40 cursor-not-allowed pointer-events-none';
      renderizarMovimientosTurno();

    } else if (tab === 'notifications') {
      views.notifications.classList.remove('hidden');
      views.notifications.classList.add('flex');

      if (filtersNotificationsBar) {
        filtersNotificationsBar.classList.remove('hidden');
        filtersNotificationsBar.classList.add('flex');
      }

      if (btnHeaderAccion) {
        btnHeaderAccion.classList.remove('hidden');
        btnHeaderAccion.onclick = abrirModalNuevaNotificacion;
        if (labelHeaderAccion) labelHeaderAccion.textContent = 'Enviar notificación';
        if (iconHeaderAccion) iconHeaderAccion.textContent = 'send';
      }
      document.getElementById('badge-carrito-header')?.classList.add('hidden');

      if (searchInput) {
        searchInput.value = '';
        searchInput.disabled = false;
        searchInput.placeholder = 'Buscar en los mensajes o productos notificados...';
      }

      btnTable.className = activeCls;
      btnGrid.className = inactiveCls + ' opacity-40 cursor-not-allowed pointer-events-none';
      renderizarNotificacionesPOS();
    }
  }

  function cambiarVistaPOS(vista) {
    if (activePosTab !== 'products') return;
    vistaActualPOS = vista;
    const activeCls = 'px-3.5 py-2 rounded-xl bg-primary-container text-on-primary-container font-label-md text-label-md transition-all flex items-center gap-1.5 shadow-xs cursor-pointer';
    const inactiveCls = 'px-3.5 py-2 rounded-xl text-on-surface-variant hover:text-on-surface font-label-md text-label-md transition-all flex items-center gap-1.5 cursor-pointer';
    document.getElementById('btn-vista-grid').className = (vista === 'grid') ? activeCls : inactiveCls;
    document.getElementById('btn-vista-table').className = (vista === 'table') ? activeCls : inactiveCls;
    renderizarCatalogoPOS();
  }

  // =========================================================================
  // RENDERIZADO DEL CATÁLOGO (TARJETAS Y TABLA)
  // =========================================================================
  function renderizarCatalogoPOS() {
    const q = (document.getElementById('input-buscar-producto')?.value || '').trim().toLowerCase();
    const cat = document.getElementById('select-filtro-categoria')?.value || 'TODOS';
    const est = document.getElementById('filter-estado')?.value || 'TODOS';
    const prov = document.getElementById('filter-proveedor')?.value || 'TODOS';
    const orden = document.getElementById('sort-by')?.value || 'mas_vendidos';

    document.getElementById('btn-clear-search')?.classList.toggle('hidden', q.length === 0);

    let lista = productos.filter(p => {
      const matchQ = !q || p.nombre.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.codigoBarras.includes(q) || p.proveedor.toLowerCase().includes(q);
      const matchCat = (cat === 'TODOS') || (p.categoria === cat);
      const matchProv = (prov === 'TODOS') || (p.proveedor === prov);
      let matchEst = true;
      if (est === 'OK') matchEst = p.stock >= p.minStock;
      if (est === 'CRITICO') matchEst = p.stock > 0 && p.stock < p.minStock;
      if (est === 'AGOTADO') matchEst = p.stock === 0;
      return matchQ && matchCat && matchProv && matchEst;
    });

    lista.sort((a, b) => {
      if (orden === 'mas_vendidos') return b.ventasMes - a.ventasMes;
      if (orden === 'stock_asc') return a.stock - b.stock;
      if (orden === 'precio_desc') return b.venta - a.venta;
      if (orden === 'precio_asc') return a.venta - b.venta;
      if (orden === 'nombre_asc') return a.nombre.localeCompare(b.nombre);
      return 0;
    });

    document.getElementById('tabProductCounter').textContent = `Productos (${productos.length})`;

    const gridContainer = document.getElementById('pos-grid-container');
    const tableContainer = document.getElementById('pos-table-container');
    const emptyState = document.getElementById('pos-empty-state');

    gridContainer.className = 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-space-md';

    if (lista.length === 0) {
      gridContainer.classList.add('hidden');
      tableContainer.classList.add('hidden');
      emptyState.classList.remove('hidden');
      emptyState.classList.add('flex');
      return;
    }

    emptyState.classList.add('hidden');
    emptyState.classList.remove('flex');

    if (vistaActualPOS === 'grid') {
      gridContainer.classList.remove('hidden');
      tableContainer.classList.add('hidden');
    } else {
      gridContainer.classList.add('hidden');
      tableContainer.classList.remove('hidden');
    }

    gridContainer.innerHTML = lista.map(p => {
      const esBajo = p.stock > 0 && p.stock < p.minStock;
      const agotado = p.stock === 0;

      const badgeStock = agotado
        ? `<span class="absolute top-2.5 right-2.5 bg-white/95 backdrop-blur-sm text-slate-800 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1.5 border border-slate-100 z-10">
             <span class="w-2 h-2 rounded-full bg-rose-600"></span> Sin stock
           </span>`
        : esBajo
          ? `<span class="absolute top-2.5 right-2.5 bg-white/95 backdrop-blur-sm text-slate-800 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1.5 border border-slate-100 z-10">
               <span class="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span> Stock: ${p.stock} un.
             </span>`
          : `<span class="absolute top-2.5 right-2.5 bg-white/95 backdrop-blur-sm text-slate-800 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1.5 border border-slate-100 z-10">
               <span class="w-2 h-2 rounded-full bg-emerald-500"></span> Stock: ${p.stock} un.
             </span>`;

      const esStockCritico = p.stock < p.minStock;
      const hoverEstadoClase = esStockCritico
        ? 'hover:border-rose-500 hover:ring-2 hover:ring-rose-500 hover:shadow-[0_8px_24px_rgba(244,63,94,0.22)]'
        : 'hover:border-emerald-500 hover:ring-2 hover:ring-emerald-500 hover:shadow-[0_8px_24px_rgba(16,185,129,0.22)]';

      return `
        <article class="bg-white rounded-3xl p-space-md shadow-[0_4px_20px_rgba(15,23,42,0.08)] transition-all duration-200 flex flex-col justify-between group relative overflow-hidden border border-slate-300 hover:-translate-y-0.5 ${hoverEstadoClase} ${agotado ? 'opacity-65' : ''}">
          <div>
            <figure onclick="${agotado ? '' : `agregarAlCarrito('${p.id}')`}" class="w-full h-36 m-0 rounded-2xl overflow-hidden bg-surface-container-low border border-slate-200 relative ${agotado ? 'cursor-not-allowed' : 'cursor-pointer'}">
              ${badgeStock}
              <img class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" src="${p.imagen}" alt="${p.nombre}" />
            </figure>
            <header class="mt-3 space-y-1">
              <div class="flex items-center justify-between text-outline">
                <span class="font-label-sm text-label-sm uppercase tracking-wider font-semibold">${CATEGORIAS_LABELS[p.categoria] || p.categoria}</span>
                <span class="font-label-sm text-label-sm font-mono">${p.sku}</span>
              </div>
              <h3 class="font-headline-sm text-headline-sm text-on-surface line-clamp-1 m-0" title="${p.nombre}">${p.nombre}</h3>
            </header>
          </div>

          <footer class="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
            <span class="font-headline-lg text-headline-lg text-on-surface font-bold tracking-tight whitespace-nowrap">${formatoPesos(p.venta)}</span>
            <div class="flex items-center gap-1.5 shrink-0">
              <button onclick="abrirModalAjuste('${p.id}')" title="Ajustar stock (Devolución / Sobrante / Merma / Faltante)" class="w-9 h-9 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface-variant flex items-center justify-center transition-colors cursor-pointer" type="button">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">tune</span>
              </button>
              <button ${agotado ? 'disabled' : `onclick="agregarAlCarrito('${p.id}')"`} class="w-9 h-9 rounded-xl ${agotado ? 'bg-surface-container text-outline cursor-not-allowed' : 'bg-primary-container text-on-primary-container hover:scale-105 active:scale-95 cursor-pointer'} flex items-center justify-center transition-all shadow-sm" type="button" title="Sumar al carrito">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">add</span>
              </button>
            </div>
          </footer>
        </article>`;
    }).join('');

    document.getElementById('pos-table-body').innerHTML = lista.map(p => {
      const esBajo = p.stock > 0 && p.stock < p.minStock;
      const agotado = p.stock === 0;
      return `
        <tr class="hover:bg-surface-container-low/60 transition-colors">
          <td class="py-3 px-4">
            <div class="flex items-center gap-3">
              <img src="${p.imagen}" alt="${p.nombre}" class="w-10 h-10 rounded-lg object-cover bg-surface-container-low" />
              <div>
                <span class="font-headline-sm text-body-md text-on-surface block">${p.nombre}</span>
                <span class="font-label-sm text-label-sm text-outline">${p.sku} · EAN: ${p.codigoBarras}</span>
              </div>
            </div>
          </td>
          <td class="py-3 px-4"><span class="px-2.5 py-1 rounded-lg bg-surface-container-low font-label-sm text-label-sm">${CATEGORIAS_LABELS[p.categoria] || p.categoria}</span></td>
          <td class="py-3 px-4 text-on-surface-variant">${p.proveedor}</td>
          <td class="py-3 px-4 text-right font-headline-sm text-headline-sm font-bold text-on-surface">${formatoPesos(p.venta)}</td>
          <td class="py-3 px-4 text-center">
            <span class="px-2.5 py-1 rounded-lg font-label-sm text-label-sm ${agotado ? 'bg-error text-on-error' : esBajo ? 'bg-error-container text-on-error-container' : 'bg-surface-container-low text-on-surface'}">
              ${p.stock} un.
            </span>
          </td>
          <td class="py-3 px-4 text-right">
            <div class="inline-flex items-center gap-1.5">
              <button type="button" onclick="abrirModalAjuste('${p.id}')" class="px-2.5 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface font-label-sm text-label-sm cursor-pointer">Ajustar</button>
              <button type="button" ${agotado ? 'disabled' : `onclick="agregarAlCarrito('${p.id}')"`} class="px-3 py-1.5 rounded-lg ${agotado ? 'bg-surface-container text-outline cursor-not-allowed' : 'bg-primary-container text-on-primary-container cursor-pointer'} font-label-sm text-label-sm font-bold">+ Sumar</button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  function manejarBusquedaPOS() {
    const q = (document.getElementById('input-buscar-producto')?.value || '').trim();
    document.getElementById('btn-clear-search')?.classList.toggle('hidden', q.length === 0);

    if (activePosTab === 'notifications') {
      renderizarNotificacionesPOS();
    } else if (activePosTab === 'sales') {
      renderizarVentasTurno();
    } else if (activePosTab === 'movements') {
      renderizarMovimientosTurno();
    } else {
      renderizarCatalogoPOS();
    }
  }

  function limpiarBusquedaPOS() {
    document.getElementById('input-buscar-producto').value = '';
    manejarBusquedaPOS();
  }

  function manejarEnterBuscadorPOS(e) {
    if (e.key === 'Enter') {
      const val = e.target.value.trim();
      const exacto = productos.find(p => p.codigoBarras === val || p.sku.toLowerCase() === val.toLowerCase());
      if (exacto) {
        e.preventDefault();
        agregarAlCarrito(exacto.id);
        e.target.value = '';
        renderizarCatalogoPOS();
      }
    }
  }

  function resetearFiltrosPOS() {
    document.getElementById('input-buscar-producto').value = '';
    document.getElementById('select-filtro-categoria').value = 'TODOS';
    document.getElementById('filter-estado').value = 'TODOS';
    document.getElementById('filter-proveedor').value = 'TODOS';
    document.getElementById('sort-by').value = 'mas_vendidos';
    renderizarCatalogoPOS();
    mostrarToast('Filtros restablecidos');
  }

  // =========================================================================
  // CARRITO DE COMPRAS EN VIVO (PANEL LATERAL Y MODAL)
  // =========================================================================
  function agregarAlCarrito(id) {
    const p = productos.find(x => String(x.id) === String(id));
    if (!p || p.stock <= 0) return;

    const item = carrito.find(x => String(x.id) === String(id));
    if (item) {
      if (item.cantidad < p.stock) {
        item.cantidad++;
        mostrarToast(`+1 ${p.nombre}`);
      } else {
        mostrarToast(`Tope de stock alcanzado (${p.stock} un.)`, true);
        return;
      }
    } else {
      carrito.push({ id: p.id, nombre: p.nombre, venta: p.venta, cantidad: 1, stockMax: p.stock, sku: p.sku });
      mostrarToast(`Agregado: ${p.nombre}`);
    }

    actualizarVistasCarrito();
  }

  function cambiarCantidadCarrito(id, delta) {
    const item = carrito.find(x => String(x.id) === String(id));
    const p = productos.find(x => String(x.id) === String(id));
    if (!item || !p) return;

    const nuevaCantidad = item.cantidad + delta;
    if (nuevaCantidad > p.stock) {
      mostrarToast(`Tope de stock disponible (${p.stock} un.)`, true);
      return;
    }

    if (nuevaCantidad <= 0) {
      eliminarDelCarrito(id);
    } else {
      item.cantidad = nuevaCantidad;
      actualizarVistasCarrito();
    }
  }

  function eliminarDelCarrito(id) {
    carrito = carrito.filter(x => String(x.id) !== String(id));
    actualizarVistasCarrito();
  }

  function vaciarCarrito() {
    carrito = [];
    actualizarVistasCarrito();
    mostrarToast('Carrito vaciado');
  }

  function calcularTotalCarrito() {
    return carrito.reduce((sum, item) => sum + (item.venta * item.cantidad), 0);
  }

  let pasoActualModalVenta = 1;

  function irAPasoModalVenta(paso) {
    if (paso === 2 && carrito.length === 0) {
      mostrarToast('Agregá al menos 1 producto antes de pasar al cobro', true);
      document.getElementById('aviso-exigir-producto')?.classList.remove('hidden');
      return;
    }

    pasoActualModalVenta = paso;
    const vista1 = document.getElementById('modal-venta-paso-1');
    const vista2 = document.getElementById('modal-venta-paso-2');
    const sub = document.getElementById('modal-subtitle-venta');

    if (paso === 1) {
      vista1?.classList.remove('hidden');
      vista1?.classList.add('flex');
      vista2?.classList.add('hidden');
      vista2?.classList.remove('flex');
      if (sub) sub.textContent = 'Seleccioná los productos que lleva el cliente';
    } else {
      vista1?.classList.add('hidden');
      vista1?.classList.remove('flex');
      vista2?.classList.remove('hidden');
      vista2?.classList.add('flex');
      if (sub) sub.textContent = 'Elegí el medio de pago y confirmá el cobro';

      const total = calcularTotalCarrito();
      sincronizarMontoRecibido(String(total), true);
    }
  }

  function actualizarVistasCarrito() {
    const total = calcularTotalCarrito();
    const totalUnidades = carrito.reduce((sum, it) => sum + it.cantidad, 0);
    const hayItems = carrito.length > 0;

    // Actualizar globito contador estilo e-commerce en el botón "Realizar venta"
    const badgeHeader = document.getElementById('badge-carrito-header');
    if (badgeHeader) {
      if (hayItems && activePosTab === 'products') {
        badgeHeader.textContent = totalUnidades;
        badgeHeader.classList.remove('hidden');
        badgeHeader.classList.add('flex', 'scale-110');
        setTimeout(() => badgeHeader.classList.remove('scale-110'), 180);
      } else {
        badgeHeader.textContent = '0';
        badgeHeader.classList.add('hidden');
        badgeHeader.classList.remove('flex');
      }
    }

    document.getElementById('modal-ticket-number').textContent = `#${correlativoTicket}`;
    document.getElementById('modal-cart-total').textContent = `${formatoPesos(total)} ARS`;
    document.getElementById('modal-btn-cobrar-label').textContent = 'Realizar pago';

    const subPaso1 = document.getElementById('modal-paso1-subtotal');
    if (subPaso1) subPaso1.textContent = `${formatoPesos(total)} ARS`;

    const resumenPaso2 = document.getElementById('modal-paso2-resumen-items');
    if (resumenPaso2) {
      resumenPaso2.textContent = hayItems
        ? `${totalUnidades} un. (${carrito.map(i => `${i.cantidad}x ${i.nombre}`).join(', ')})`
        : '0 unidades seleccionadas';
    }

    const btnIrPaso2 = document.getElementById('btn-ir-paso-2');
    const lblIrPaso2 = document.getElementById('label-btn-ir-paso-2');
    if (btnIrPaso2 && lblIrPaso2) {
      lblIrPaso2.textContent = 'Elegir método de pago';
      if (hayItems) {
        btnIrPaso2.disabled = false;
        btnIrPaso2.classList.remove('opacity-50', 'cursor-not-allowed');
      } else {
        btnIrPaso2.disabled = true;
        btnIrPaso2.classList.add('opacity-50', 'cursor-not-allowed');
      }
    }

    if (!hayItems && pasoActualModalVenta === 2) {
      irAPasoModalVenta(1);
    }

    const htmlItemsModal = hayItems
      ? carrito.map(it => `
          <div class="flex items-center justify-between py-3 px-4 rounded-2xl bg-surface-container-low border border-surface-container">
            <div class="flex flex-col min-w-0 flex-1 pr-3">
              <span class="text-base sm:text-lg font-bold text-on-surface truncate">${it.nombre}</span>
              <span class="text-xs sm:text-sm text-on-surface-variant font-medium">${formatoPesos(it.venta)} c/u · Stock disp.: ${it.stockMax}</span>
            </div>
            <div class="flex items-center gap-3 shrink-0">
              <div class="flex items-center bg-surface-container rounded-xl p-1 gap-1.5">
                <button onclick="cambiarCantidadCarrito('${it.id}', -1)" class="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface hover:bg-surface-container-lowest text-base font-black cursor-pointer" type="button">-</button>
                <span class="w-7 text-center text-base sm:text-lg text-on-surface font-extrabold">${it.cantidad}</span>
                <button onclick="cambiarCantidadCarrito('${it.id}', 1)" class="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface hover:bg-surface-container-lowest text-base font-black cursor-pointer" type="button">+</button>
              </div>
              <span class="text-lg sm:text-xl text-on-surface w-24 text-right font-extrabold whitespace-nowrap">${formatoPesos(it.venta * it.cantidad)}</span>
              <button onclick="eliminarDelCarrito('${it.id}')" class="text-outline hover:text-error p-1.5 cursor-pointer" type="button" title="Quitar">
                <span class="material-symbols-outlined text-[22px]">close</span>
              </button>
            </div>
          </div>`).join('')
      : `<div class="p-6 rounded-2xl border border-dashed border-surface-container-high text-center text-outline text-base font-medium">
           Todavía no sumaste productos. Escribí en el buscador de arriba o pasá el lector láser para agregarlos.
         </div>`;

    const contModal = document.getElementById('modal-cart-items');
    if (contModal) contModal.innerHTML = htmlItemsModal;

    const btnVaciarModal = document.getElementById('btn-vaciar-modal-venta');
    if (btnVaciarModal) btnVaciarModal.classList.toggle('hidden', !hayItems);

    if (hayItems) {
      document.getElementById('aviso-exigir-producto')?.classList.add('hidden');
    }

    const inputMonto = document.getElementById('modal-monto-recibido')?.value || '';
    sincronizarMontoRecibido(inputMonto);
    renderizarCatalogoPOS();
  }

  // =========================================================================
  // MODAL REALIZAR VENTA, MEDIOS DE PAGO Y BILLETES RÁPIDOS
  // =========================================================================
  function abrirModalRealizarVenta() {
    const modal = document.getElementById('modal-realizar-venta');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.getElementById('aviso-exigir-producto')?.classList.add('hidden');
    irAPasoModalVenta(1);
    actualizarVistasCarrito();

    const inputSearch = document.getElementById('input-buscador-modal-venta');
    if (inputSearch) {
      inputSearch.value = '';
      filtrarBuscadorInternoVenta('');
      inputSearch.focus();
    }
  }

  function cerrarModalRealizarVenta() {
    const modal = document.getElementById('modal-realizar-venta');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function filtrarBuscadorInternoVenta(val) {
    const q = (val || '').trim().toLowerCase();
    const cont = document.getElementById('resultados-buscador-modal-venta');
    if (!cont) return;

    if (!q) {
      cont.innerHTML = '';
      cont.classList.add('hidden');
      cont.classList.remove('grid');
      return;
    }

    const coincidencias = productos.filter(p =>
      p.nombre.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.codigoBarras.includes(q)
    ).slice(0, 6);

    cont.classList.remove('hidden');
    cont.classList.add('grid');

    if (!coincidencias.length) {
      cont.innerHTML = `<div class="col-span-2 p-4 text-base text-outline text-center font-medium">No hay productos que coincidan con "${val}".</div>`;
      return;
    }

    cont.innerHTML = coincidencias.map(p => {
      const agotado = p.stock <= 0;
      const enCarrito = carrito.find(c => String(c.id) === String(p.id));
      return `
        <button
          type="button"
          ${agotado ? 'disabled' : `onclick="agregarAlCarrito('${p.id}'); filtrarBuscadorInternoVenta(document.getElementById('input-buscador-modal-venta').value);"`}
          class="p-3.5 px-4 rounded-2xl bg-surface-container-lowest border ${enCarrito ? 'border-primary ring-1 ring-primary/30' : 'border-surface-container'} flex items-center justify-between text-left transition-all ${agotado ? 'opacity-50 cursor-not-allowed' : 'hover:border-primary hover:shadow-sm cursor-pointer'}"
        >
          <div class="flex flex-col min-w-0 pr-3">
            <span class="text-base sm:text-[17px] font-bold text-on-surface truncate">${p.nombre}</span>
            <span class="text-xs sm:text-sm text-on-surface-variant font-medium mt-0.5">
              Stock: ${p.stock} un. ${enCarrito ? `· <strong class="text-primary font-extrabold">En lista: ${enCarrito.cantidad}</strong>` : ''}
            </span>
          </div>
          <div class="flex items-center gap-2.5 shrink-0">
            <span class="text-base sm:text-lg font-extrabold text-primary whitespace-nowrap">${formatoPesos(p.venta)}</span>
            <span class="w-9 h-9 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center font-black text-lg shadow-2xs">+</span>
          </div>
        </button>`;
    }).join('');
  }

  function seleccionarMedioPago(medio) {
    medioPagoActual = medio;

    const botonesModal = {
      'Efectivo': document.getElementById('modal-pay-Efectivo'),
      'Tarjeta POS': document.getElementById('modal-pay-Tarjeta POS'),
      'QR MODO': document.getElementById('modal-pay-QR MODO')
    };

    const activeModal = 'flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-inverse-surface text-inverse-on-surface text-base font-extrabold shadow-md whitespace-nowrap cursor-pointer transition-all';
    const inactiveModal = 'flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-surface-container-low text-on-surface-variant hover:bg-surface-container text-base font-extrabold whitespace-nowrap cursor-pointer transition-all';

    Object.keys(botonesModal).forEach(k => {
      if (botonesModal[k]) botonesModal[k].className = (k === medio) ? activeModal : inactiveModal;
    });

    const cashModalBox = document.getElementById('modal-cash-box');
    const digitalModalBox = document.getElementById('modal-digital-box');
    const mostrarCash = (medio === 'Efectivo');

    if (cashModalBox) cashModalBox.style.display = mostrarCash ? 'flex' : 'none';
    if (digitalModalBox) {
      digitalModalBox.classList.toggle('hidden', mostrarCash);
      digitalModalBox.classList.toggle('flex', !mostrarCash);
    }

    const inputMonto = document.getElementById('modal-monto-recibido')?.value || '';
    sincronizarMontoRecibido(inputMonto);
  }

  let montoEsSugeridoExacto = true;
  const DENOMINACIONES_BILLETES = [100, 200, 500, 1000, 2000, 10000, 20000];
  let conteoBilletes = { 100: 0, 200: 0, 500: 0, 1000: 0, 2000: 0, 10000: 0, 20000: 0 };

  function resetearConteoBilletes() {
    DENOMINACIONES_BILLETES.forEach(d => { conteoBilletes[d] = 0; });
    actualizarBadgesBilletes();
  }

  function actualizarBadgesBilletes() {
    DENOMINACIONES_BILLETES.forEach(d => {
      const cant = conteoBilletes[d] || 0;
      const badge = document.getElementById(`bill-count-${d}`);
      const card = document.getElementById(`bill-card-${d}`);
      if (badge) {
        if (cant > 0) {
          badge.textContent = `×${cant}`;
          badge.classList.remove('hidden');
        } else {
          badge.classList.add('hidden');
        }
      }
      if (card) {
        if (cant > 0) {
          card.classList.add('border-primary', 'ring-1', 'ring-primary/30');
          card.classList.remove('border-surface-container');
        } else {
          card.classList.remove('border-primary', 'ring-1', 'ring-primary/30');
          card.classList.add('border-surface-container');
        }
      }
    });
  }

  function ajustarBillete(denominacion, delta) {
    const inModal = document.getElementById('modal-monto-recibido');

    if (delta > 0) {
      // Si estaba el monto sugerido "Justo" precargado, arranca el conteo de billetes desde $0
      const baseActual = montoEsSugeridoExacto ? 0 : (parseFloat(inModal?.value) || 0);
      if (montoEsSugeridoExacto) {
        resetearConteoBilletes();
      }
      conteoBilletes[denominacion] = (conteoBilletes[denominacion] || 0) + 1;
      actualizarBadgesBilletes();
      sincronizarMontoRecibido(String(baseActual + denominacion), false);
    } else {
      // Restar un billete individual
      if (montoEsSugeridoExacto) return;
      const baseActual = parseFloat(inModal?.value) || 0;
      if ((conteoBilletes[denominacion] || 0) > 0) {
        conteoBilletes[denominacion]--;
        actualizarBadgesBilletes();
        const nuevo = Math.max(0, baseActual - denominacion);
        sincronizarMontoRecibido(nuevo > 0 ? String(nuevo) : '', false);
      } else if (baseActual >= denominacion) {
        const nuevo = Math.max(0, baseActual - denominacion);
        sincronizarMontoRecibido(nuevo > 0 ? String(nuevo) : '', false);
      }
    }
  }

  function manejarInputManualEfectivo(val) {
    resetearConteoBilletes();
    sincronizarMontoRecibido(val, false);
  }

  function aplicarMontoRapido(valor) {
    const total = calcularTotalCarrito();
    resetearConteoBilletes();

    if (valor === 'limpiar') {
      sincronizarMontoRecibido('', false);
      return;
    }

    if (valor === 'exacto') {
      sincronizarMontoRecibido(String(total), true);
      return;
    }

    ajustarBillete(Number(valor), 1);
  }

  function sincronizarMontoRecibido(val, esSugerido = false) {
    montoEsSugeridoExacto = esSugerido;
    if (esSugerido) {
      resetearConteoBilletes();
    }

    const total = calcularTotalCarrito();
    const num = parseFloat(val) || 0;

    const inModal = document.getElementById('modal-monto-recibido');
    if (inModal && inModal.value !== String(val)) inModal.value = val;

    const lblVuelto = document.getElementById('modal-vuelto-label');
    const outVuelto = document.getElementById('modal-vuelto-output');

    if (outVuelto && lblVuelto) {
      if (num < total && total > 0) {
        const faltante = total - num;
        lblVuelto.textContent = 'Faltan:';
        outVuelto.textContent = `${formatoPesos(faltante)} ARS`;
        outVuelto.className = 'text-xl sm:text-2xl text-error font-black';
      } else {
        const vuelto = Math.max(0, num - total);
        lblVuelto.textContent = 'Vuelto a dar:';
        outVuelto.textContent = `${formatoPesos(vuelto)} ARS`;
        outVuelto.className = 'text-xl sm:text-2xl text-primary font-black';
      }
    }

    const btnModal = document.getElementById('modal-btn-cobrar');
    const faltaPlata = (medioPagoActual === 'Efectivo' && num < total && total > 0);

    if (btnModal) {
      if (faltaPlata || total === 0) {
        btnModal.disabled = true;
        btnModal.classList.add('opacity-50', 'cursor-not-allowed');
      } else {
        btnModal.disabled = false;
        btnModal.classList.remove('opacity-50', 'cursor-not-allowed');
      }
    }
  }

  function actualizarContadoresPestanasPOS() {
    const totalVentas = movimientosTurno.filter(m => m.tipo === 'venta' && !m.anulada).length;
    const totalMovs = movimientosTurno.filter(
      m => m.tipo !== 'venta' && m.tipo !== 'anulacion_venta' && m.tipo !== 'anulacion_recepcion' && !m.anulada
    ).length;

    const tabSales = document.getElementById('tabSalesCounter');
    if (tabSales) tabSales.textContent = totalVentas > 0 ? `Ventas (${totalVentas})` : 'Ventas';

    const tabMovs = document.getElementById('tabMovementsCounter');
    if (tabMovs) tabMovs.textContent = totalMovs > 0 ? `Movimientos (${totalMovs})` : 'Movimientos';
  }

  async function confirmarVentaActual() {
    if (carrito.length === 0) {
      mostrarToast('Elegí al menos un producto para vender', true);
      document.getElementById('aviso-exigir-producto')?.classList.remove('hidden');
      return;
    }

    const itemsParaBackend = carrito.map(it => ({
      id: it.id,
      sku: it.sku,
      nombre: it.nombre,
      cantidad: it.cantidad,
      precio_unitario: it.venta
    }));
    const ticketStr = `#${correlativoTicket}`;

    // 1. ESPERAMOS LA CONFIRMACIÓN DE DJANGO ANTES DE TOCAR LA INTERFAZ
    const resp = await enviarOperacionBackend({
      operacion: 'venta',
      ticket: ticketStr,
      medio_pago: medioPagoActual,
      items: itemsParaBackend
    });

    // Si falló el servidor, cortamos acá: el carrito no se vacía y el usuario puede reintentar
    if (!resp || !resp.ok) return;

    // 2. SI EL SERVIDOR CONFIRMÓ, LIMPIAMOS EL CARRITO (aplicarEstadoServidorPOS ya actualizó stock y tablas)
    const total = calcularTotalCarrito();

    carrito = [];
    resetearConteoBilletes();
    if (document.getElementById('modal-monto-recibido')) {
      document.getElementById('modal-monto-recibido').value = '';
    }

    cerrarModalRealizarVenta();
    actualizarVistasCarrito();
    mostrarToast(`Venta ${ticketStr} cobrada con éxito (${formatoPesos(total)})`);
  }

  // =========================================================================
  // 1. TABLA DE HISTORIAL DE VENTAS Y 2. TABLA DE MOVIMIENTOS DE MERCADERÍA
  // =========================================================================
  function formatearFechaHoraTablaPOS(fechaISO, horaFallback) {
    const d = fechaISO ? new Date(fechaISO) : new Date();
    if (isNaN(d.getTime())) {
      const hoy = new Date();
      return {
        fecha: hoy.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }),
        hora: horaFallback || hoy.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: true })
      };
    }
    return {
      fecha: d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      hora: d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: true })
    };
  }

  function renderizarVentasTurno() {
    const tbody = document.getElementById('tbody-ventas-turno');
    if (!tbody) return;

    const soloVentas = movimientosTurno.filter(m => m.tipo === 'venta');
    const totalActivo = soloVentas
      .filter(m => !m.anulada)
      .reduce((sum, m) => sum + (m.cobro || 0), 0);

    const badgeTotal = document.getElementById('badge-total-turno');
    if (badgeTotal) badgeTotal.textContent = `Total Turno: ${formatoPesos(totalActivo)} ARS`;

    const q = (document.getElementById('input-buscar-producto')?.value || '').trim().toLowerCase();
    const filtroMedio = document.getElementById('sale-filtro-medio')?.value || 'TODOS';
    const filtroMonto = document.getElementById('sale-filtro-monto')?.value || 'TODOS';
    const filtroFecha = document.getElementById('sale-filtro-fecha')?.value || 'todas';
    const filtroEstado = document.getElementById('sale-filtro-estado')?.value || 'TODOS';

    const ahora = new Date();

    const lista = soloVentas.filter(m => {
      const matchQ = !q ||
        (m.productoNombre || '').toLowerCase().includes(q) ||
        (m.sku || '').toLowerCase().includes(q) ||
        (m.ticket || '').toLowerCase().includes(q) ||
        (m.medio || '').toLowerCase().includes(q) ||
        (m.motivo || '').toLowerCase().includes(q);

      const matchMedio = (filtroMedio === 'TODOS') || (m.medio === filtroMedio);

      let matchMonto = true;
      const monto = Number(m.cobro || 0);
      if (filtroMonto === 'bajo') matchMonto = monto <= 3000;
      else if (filtroMonto === 'medio') matchMonto = monto > 3000 && monto <= 6000;
      else if (filtroMonto === 'alto') matchMonto = monto > 6000;

      let matchFecha = true;
      const fechaItem = m.fechaISO ? new Date(m.fechaISO) : ahora;
      if (filtroFecha === 'hoy') {
        matchFecha = fechaItem.toDateString() === ahora.toDateString();
      } else if (filtroFecha === 'semana') {
        const diffDias = (ahora - fechaItem) / (1000 * 60 * 60 * 24);
        matchFecha = diffDias <= 7;
      } else if (filtroFecha === 'mes') {
        matchFecha = fechaItem.getMonth() === ahora.getMonth() && fechaItem.getFullYear() === ahora.getFullYear();
      }

      let matchEstado = true;
      if (filtroEstado === 'vigentes') matchEstado = !m.anulada;
      else if (filtroEstado === 'canceladas') matchEstado = m.anulada === true;

      return matchQ && matchMedio && matchMonto && matchFecha && matchEstado;
    });

    if (!lista.length) {
      tbody.innerHTML = `<tr><td colspan="10" class="py-8 text-center text-outline font-medium text-xs">No hay ventas registradas con los filtros seleccionados.</td></tr>`;
      return;
    }

    const MEDIO_PAGO_BADGE = {
      'Efectivo':    'bg-surface-container text-on-surface',
      'QR MODO':     'bg-secondary-fixed text-on-secondary-fixed-variant',
      'Tarjeta POS': 'bg-surface-container text-on-surface'
    };

    tbody.innerHTML = lista.map(m => {
      const fh = formatearFechaHoraTablaPOS(m.fechaISO, m.hora);
      const tachadoCls = '';
      const claseMedio = MEDIO_PAGO_BADGE[m.medio] || 'bg-surface-container text-on-surface';

      const ticketDisplay = `<span class="font-headline-sm text-label-md font-bold whitespace-nowrap ${m.anulada ? 'text-error line-through' : 'text-on-surface'}">${m.ticket || '—'}</span>`;
      const medioHtml = `<span class="${claseMedio} px-2.5 py-1 rounded-md font-label-sm text-label-sm font-semibold whitespace-nowrap ${tachadoCls}">${m.medio || 'Efectivo'}</span>`;
      const totalHtml = `<span class="font-headline-sm text-headline-sm text-on-surface font-bold whitespace-nowrap ${tachadoCls}">${formatoPesos(m.cobro)}</span>`;

      const detalleHtml = m.anulada
        ? `<div class="flex flex-col"><span class="text-body-sm text-on-surface font-medium">${m.motivo || 'Recepción'}</span>
         <span class="text-xs text-error font-bold mt-0.5">Cancelada: ${m.motivoCancelacion || 'Motivo no especificado'}</span>
          </div>`
        : `<span class="text-body-sm text-on-surface font-medium">${m.motivo || '—'}</span>`;

      const accionHtml = !m.anulada
        ? `<button type="button" onclick="solicitarAnulacionVenta('${m.ticket}')" class="px-3 py-1.5 rounded-xl bg-error-container/40 hover:bg-error text-on-error-container hover:text-on-error font-label-sm text-label-sm font-bold transition-all cursor-pointer whitespace-nowrap shadow-2xs">
             Cancelar venta
           </button>`
        : `<span class="px-2.5 py-1 rounded-lg bg-error-container/30 text-error font-label-sm text-label-sm font-bold">Cancelada</span>`;

      return `
        <tr class="hover:bg-surface-container-low/60 transition-colors">
          <td class="py-3 px-4 whitespace-nowrap">${ticketDisplay}</td>
          <td class="py-3 px-4 whitespace-nowrap"><span class="font-label-md text-label-md text-on-surface font-medium">${fh.fecha}</span></td>
          <td class="py-3 px-4 whitespace-nowrap"><span class="font-label-md text-label-md text-outline">${fh.hora}</span></td>
          <td class="py-3 px-4">
            <span class="font-headline-sm text-body-md text-on-surface font-semibold block ${tachadoCls}">${m.productoNombre}</span>
            <span class="font-label-sm text-label-sm text-outline font-mono">${m.sku || ''}</span>
          </td>
          <td class="py-3 px-4 text-right font-headline-sm text-headline-sm font-bold ${m.anulada ? 'text-outline line-through' : 'text-error'} whitespace-nowrap">
            ${m.cantidad}
          </td>
          <td class="py-3 px-4 text-right font-headline-sm text-body-md text-on-surface whitespace-nowrap">
            ${m.stockDespues} un.
          </td>
          <td class="py-3 px-4 whitespace-nowrap">${medioHtml}</td>
          <td class="py-3 px-4 text-right whitespace-nowrap">${totalHtml}</td>
          <td class="py-3 px-4">${detalleHtml}</td>
          <td class="py-3 px-4 text-center whitespace-nowrap">${accionHtml}</td>
        </tr>`;
    }).join('');
  }

  function resetearFiltrosVentasPOS() {
    document.getElementById('sale-filtro-medio').value = 'TODOS';
    document.getElementById('sale-filtro-monto').value = 'TODOS';
    document.getElementById('sale-filtro-fecha').value = 'todas';
    document.getElementById('sale-filtro-estado').value = 'TODOS';
    const inputBuscador = document.getElementById('input-buscar-producto');
    if (inputBuscador) inputBuscador.value = '';
    document.getElementById('btn-clear-search')?.classList.add('hidden');
    renderizarVentasTurno();
    mostrarToast('Filtros de ventas restablecidos');
  }

  function renderizarMovimientosTurno() {
    const tbody = document.getElementById('tbody-movimientos-turno');
    if (!tbody) return;

    const soloStock = movimientosTurno.filter(
      m => m.tipo !== 'venta' && m.tipo !== 'anulacion_venta' && m.tipo !== 'anulacion_recepcion'
    );

    const q = (document.getElementById('input-buscar-producto')?.value || '').trim().toLowerCase();
    const filtroTipo = document.getElementById('mov-filtro-tipo')?.value || '';
    const filtroFecha = document.getElementById('mov-filtro-fecha')?.value || 'todas';
    const filtroEstado = document.getElementById('mov-filtro-estado')?.value || 'TODOS';

    const ahora = new Date();

    const lista = soloStock.filter(m => {
      const matchQ = !q ||
        (m.productoNombre || '').toLowerCase().includes(q) ||
        (m.sku || '').toLowerCase().includes(q) ||
        (m.motivo || '').toLowerCase().includes(q) ||
        (m.motivoCancelacion || '').toLowerCase().includes(q);

      const matchTipo = !filtroTipo || m.tipo === filtroTipo;

      let matchFecha = true;
      const fechaItem = m.fechaISO ? new Date(m.fechaISO) : ahora;
      if (filtroFecha === 'hoy') {
        matchFecha = fechaItem.toDateString() === ahora.toDateString();
      } else if (filtroFecha === 'semana') {
        const diffDias = (ahora - fechaItem) / (1000 * 60 * 60 * 24);
        matchFecha = diffDias <= 7;
      } else if (filtroFecha === 'mes') {
        matchFecha = fechaItem.getMonth() === ahora.getMonth() && fechaItem.getFullYear() === ahora.getFullYear();
      }

      let matchEstado = true;
      if (filtroEstado === 'vigentes') matchEstado = !m.anulada;
      else if (filtroEstado === 'canceladas') matchEstado = m.anulada === true;

      return matchQ && matchTipo && matchFecha && matchEstado;
    });

    const badgeCount = document.getElementById('badge-count-movimientos');
    if (badgeCount) badgeCount.textContent = `${lista.length} registros`;

    if (!lista.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="py-8 text-center text-outline font-medium text-xs">No hay recepciones ni ajustes de stock registrados. Podés cargar una entrega con el botón "Recibir mercadería".</td></tr>`;
      return;
    }

    tbody.innerHTML = lista.map(m => {
      const fh = formatearFechaHoraTablaPOS(m.fechaISO, m.hora);
      const badge = TIPOS_MOV_BADGE[m.tipo] || { label: m.tipo, clase: 'bg-surface-container text-on-surface' };
      const esRecepcion = (m.tipo === 'compra_recibida');
      const colorCant = m.anulada
        ? 'text-outline'
        : (m.cantidad > 0 ? 'text-primary' : 'text-error');
      const signo = m.cantidad > 0 ? '+' : '';

      const detalleHtml = m.anulada
        ? `<div class="flex flex-col">
             <span class="text-body-sm text-on-surface font-medium">${m.motivo || 'Recepción'}</span>
             <span class="text-xs text-error font-bold mt-0.5">Cancelada: ${m.motivoCancelacion || 'Motivo no especificado'}</span>
           </div>`
        : `<span class="text-body-sm text-on-surface font-medium">${m.motivo || '—'}</span>`;

      const accionHtml = (esRecepcion && !m.anulada)
        ? `<button type="button" onclick="solicitarAnulacionRecepcion('${m.id}')" class="px-3 py-1.5 rounded-xl bg-error-container/40 hover:bg-error text-on-error-container hover:text-on-error font-label-sm text-label-sm font-bold transition-all cursor-pointer whitespace-nowrap shadow-2xs">
             Cancelar recepción
           </button>`
        : m.anulada
          ? `<span class="px-2.5 py-1 rounded-lg bg-error-container/30 text-error font-label-sm text-label-sm font-bold">Cancelada</span>`
          : `<span class="px-2.5 py-1 rounded-lg bg-surface-container text-on-surface-variant font-label-sm text-label-sm font-semibold">Confirmado</span>`;

      return `
        <tr class="hover:bg-surface-container-low/60 transition-colors">
          <td class="py-3 px-4 whitespace-nowrap"><span class="font-label-md text-label-md text-on-surface font-medium">${fh.fecha}</span></td>
          <td class="py-3 px-4 whitespace-nowrap"><span class="font-label-md text-label-md text-outline">${fh.hora}</span></td>
          <td class="py-3 px-4">
            <span class="font-headline-sm text-body-md text-on-surface font-semibold block">${m.productoNombre}</span>
            <span class="font-label-sm text-label-sm text-outline font-mono">${m.sku || ''}</span>
          </td>
          <td class="py-3 px-4 whitespace-nowrap">
            <span class="px-2.5 py-1 rounded-lg font-label-sm text-label-sm font-semibold ${m.anulada ? 'bg-surface-container text-outline' : badge.clase}">${badge.label}</span>
          </td>
          <td class="py-3 px-4 text-right font-headline-sm text-headline-sm font-bold ${colorCant} whitespace-nowrap">
            ${signo}${m.cantidad}
          </td>
          <td class="py-3 px-4 text-right font-headline-sm text-body-md text-on-surface font-bold whitespace-nowrap">
            ${m.stockDespues} un.
          </td>
          <td class="py-3 px-4">${detalleHtml}</td>
          <td class="py-3 px-4 text-center whitespace-nowrap">${accionHtml}</td>
        </tr>`;
    }).join('');
  }

  function resetearFiltrosMovimientosPOS() {
    document.getElementById('mov-filtro-tipo').value = '';
    document.getElementById('mov-filtro-fecha').value = 'todas';
    document.getElementById('mov-filtro-estado').value = 'TODOS';
    const inputBuscador = document.getElementById('input-buscar-producto');
    if (inputBuscador) inputBuscador.value = '';
    document.getElementById('btn-clear-search')?.classList.add('hidden');
    renderizarMovimientosTurno();
    mostrarToast('Filtros de movimientos restablecidos');
  }

  let ticketPendienteAnular = null;

  function solicitarAnulacionVenta(ticket) {
    const itemsTicket = movimientosTurno.filter(m => m.ticket === ticket && m.tipo === 'venta' && !m.anulada);
    if (!itemsTicket.length) return;

    ticketPendienteAnular = ticket;
    const totalTicket = itemsTicket.reduce((sum, it) => sum + (it.cobro || 0), 0);
    const detalleTexto = itemsTicket.map(it => `${Math.abs(it.cantidad)} x ${it.productoNombre}`).join(' · ');

    document.getElementById('anular-ticket-label').textContent = ticket;
    document.getElementById('anular-ticket-resumen').innerHTML = `
      <div class="flex items-center justify-between gap-4 font-semibold">
        <span class="truncate" title="${detalleTexto}">${detalleTexto}</span>
        <span class="font-bold text-error shrink-0 whitespace-nowrap">${formatoPesos(totalTicket)}</span>
      </div>
      <span class="font-label-md text-label-md text-on-surface-variant block mt-1.5">Medio original: ${itemsTicket[0].medio || 'Efectivo'}</span>
    `;

    document.getElementById('select-motivo-anular').value = 'Error de cobro / cambio de medio de pago';
    document.getElementById('input-detalle-anular').value = '';
    toggleDetalleMotivoAnular();

    const modal = document.getElementById('modal-anular-venta');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function toggleDetalleMotivoAnular() {
    const sel = document.getElementById('select-motivo-anular').value;
    const inputDet = document.getElementById('input-detalle-anular');
    const badgeOblig = document.getElementById('badge-detalle-obligatorio');
    const esOtro = (sel === 'OTRO');

    inputDet.required = esOtro;
    badgeOblig.classList.toggle('hidden', !esOtro);
    if (esOtro) inputDet.focus();
  }

  function cerrarModalAnularVenta() {
    ticketPendienteAnular = null;
    const modal = document.getElementById('modal-anular-venta');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function confirmarAnulacionVentaModal(e) {
    e.preventDefault();
    if (!ticketPendienteAnular) return;

    const ticket = ticketPendienteAnular;
    const itemsTicket = movimientosTurno.filter(m => m.ticket === ticket && m.tipo === 'venta' && !m.anulada);
    if (!itemsTicket.length) {
      cerrarModalAnularVenta();
      return;
    }

    const selMotivo = document.getElementById('select-motivo-anular').value;
    const detalleExtra = document.getElementById('input-detalle-anular').value.trim();

    if (selMotivo === 'OTRO' && !detalleExtra) {
      mostrarToast('Especificá el motivo de la cancelación', true);
      return;
    }

    const motivoFinal = (selMotivo === 'OTRO')
      ? detalleExtra
      : (detalleExtra ? `${selMotivo} (${detalleExtra})` : selMotivo);

    // Modificamos únicamente la fila existente (sin agregar otra fila duplicada)
    itemsTicket.forEach(item => {
      item.anulada = true;
      item.motivoCancelacion = motivoFinal;
      const cantDevuelta = Math.abs(item.cantidad);

      const p = productos.find(x => String(x.id) === String(item.productoId));
      if (p) {
        p.stock += cantDevuelta;
        p.ventasMes = Math.max(0, p.ventasMes - cantDevuelta);
        item.stockDespues = p.stock;
      }
    });

    enviarOperacionBackend({
      operacion: 'anular_venta',
      ticket: ticket,
      motivo: motivoFinal
    });

    cerrarModalAnularVenta();
    renderizarVentasTurno();
    renderizarCatalogoPOS();
    mostrarToast(`Venta ${ticket} cancelada. Stock devuelto a mostrador.`);
  }

  let recepcionPendienteAnularId = null;

  function solicitarAnulacionRecepcion(movId) {
    const mov = movimientosTurno.find(m => String(m.id) === String(movId) && m.tipo === 'compra_recibida' && !m.anulada);
    if (!mov) return;

    const p = productos.find(x => String(x.id) === String(mov.productoId));
    const cantIngresada = Math.abs(Number(mov.cantidad) || 0);

    if (p && p.stock < cantIngresada) {
      mostrarToast(`No se puede cancelar: el stock actual (${p.stock} un.) es menor a los ${cantIngresada} un. recibidos`, true);
      return;
    }

    recepcionPendienteAnularId = mov.id;
    document.getElementById('anular-recepcion-resumen').innerHTML = `
      <div class="flex items-center justify-between gap-4 font-semibold">
        <span class="truncate">${mov.productoNombre} <span class="font-mono text-xs text-outline">(${mov.sku || ''})</span></span>
        <span class="font-bold text-error shrink-0 whitespace-nowrap">+${cantIngresada} un. ingresadas</span>
      </div>
      <span class="font-label-md text-label-md text-on-surface-variant block mt-1.5">${mov.motivo || 'Recepción de proveedor'} · Hora: ${mov.hora}</span>
    `;

    document.getElementById('select-motivo-anular-recepcion').value = 'Error en la cantidad contada';
    document.getElementById('input-detalle-anular-recepcion').value = '';
    toggleDetalleMotivoAnularRecepcion();

    const modal = document.getElementById('modal-anular-recepcion');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function toggleDetalleMotivoAnularRecepcion() {
    const sel = document.getElementById('select-motivo-anular-recepcion').value;
    const inputDet = document.getElementById('input-detalle-anular-recepcion');
    const badgeOblig = document.getElementById('badge-detalle-recepcion-obligatorio');
    const esOtro = (sel === 'OTRO');

    inputDet.required = esOtro;
    badgeOblig.classList.toggle('hidden', !esOtro);
    if (esOtro) inputDet.focus();
  }

  function cerrarModalAnularRecepcion() {
    recepcionPendienteAnularId = null;
    const modal = document.getElementById('modal-anular-recepcion');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  function confirmarAnulacionRecepcionModal(e) {
    e.preventDefault();
    if (!recepcionPendienteAnularId) return;

    const mov = movimientosTurno.find(m => String(m.id) === String(recepcionPendienteAnularId) && m.tipo === 'compra_recibida' && !m.anulada);
    if (!mov) {
      cerrarModalAnularRecepcion();
      return;
    }

    const selMotivo = document.getElementById('select-motivo-anular-recepcion').value;
    const detalleExtra = document.getElementById('input-detalle-anular-recepcion').value.trim();

    if (selMotivo === 'OTRO' && !detalleExtra) {
      mostrarToast('Especificá el motivo de la cancelación', true);
      return;
    }

    const motivoFinal = (selMotivo === 'OTRO')
      ? detalleExtra
      : (detalleExtra ? `${selMotivo} (${detalleExtra})` : selMotivo);

    const cantRestar = Math.abs(Number(mov.cantidad) || 0);
    const p = productos.find(x => String(x.id) === String(mov.productoId));

    if (p && p.stock < cantRestar) {
      mostrarToast(`No se puede cancelar: stock insuficiente (${p.stock} un.)`, true);
      cerrarModalAnularRecepcion();
      return;
    }

    // Actualizamos únicamente la misma fila de la recepción (sin duplicar filas)
    mov.anulada = true;
    mov.motivoCancelacion = motivoFinal;

    if (p) {
      p.stock = Math.max(0, p.stock - cantRestar);
      mov.stockDespues = p.stock;
    }

    enviarOperacionBackend({
      operacion: 'anular_recepcion',
      movimiento_id: mov.id,
      producto_id: mov.productoId,
      nombre: mov.productoNombre,
      cantidad: cantRestar,
      motivo: motivoFinal
    });

    cerrarModalAnularRecepcion();
    renderizarMovimientosTurno();
    renderizarCatalogoPOS();
    mostrarToast(`Recepción de "${mov.productoNombre}" cancelada. Stock actualizado.`);
  }

  // =========================================================================
  // CANAL DE NOTIFICACIONES HACIA EL DUEÑO / ADMINISTRACIÓN
  // =========================================================================
  function abrirModalNuevaNotificacion() {
    const modal = document.getElementById('modal-notificacion');
    if (!modal) return;
    document.getElementById('notif-mensaje').value = '';

    const selProd = document.getElementById('notif-producto');
    if (selProd) {
      selProd.innerHTML = '<option value="General (Sin producto)">General (Sin producto)</option>' +
        productos.map(p => `<option value="${p.nombre}">${p.nombre} (${p.sku})</option>`).join('');
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.getElementById('notif-mensaje').focus();
  }

  function cerrarModalNuevaNotificacion() {
    const modal = document.getElementById('modal-notificacion');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  function enviarNotificacionAlDueno(e) {
    e.preventDefault();
    const tipo = document.getElementById('notif-tipo').value;
    const producto = document.getElementById('notif-producto').value;
    const prioridad = document.getElementById('notif-prioridad').value;
    const mensaje = document.getElementById('notif-mensaje').value.trim();

    if (!mensaje) return;

    const ahora = new Date();
    notificacionesDueno.unshift({
      fechaISO: ahora.toISOString(),
      hora: horaActualStr(),
      tipo,
      producto,
      mensaje,
      prioridad,
      estado: 'Enviada al dueño'
    });

    enviarOperacionBackend({
      operacion: 'enviar_notificacion',
      tipo: tipo,
      producto: producto,
      prioridad: prioridad,
      mensaje: mensaje
    });

    cerrarModalNuevaNotificacion();
    renderizarNotificacionesPOS();
    mostrarToast('Notificación enviada a Administración');
  }

  function renderizarNotificacionesPOS() {
    const tbody = document.getElementById('tbody-notificaciones-pos');
    if (!tbody) return;

    const q = (document.getElementById('input-buscar-producto')?.value || '').trim().toLowerCase();
    const filtroCat = document.getElementById('notif-filtro-categoria')?.value || 'TODOS';
    const filtroPrio = document.getElementById('notif-filtro-prioridad')?.value || 'TODOS';
    const filtroTiempo = document.getElementById('notif-filtro-tiempo')?.value || 'todas';
    const filtroEstado = document.getElementById('notif-filtro-estado')?.value || 'TODOS';

    const ahora = new Date();

    let lista = notificacionesDueno.filter(n => {
      const matchQ = !q || n.mensaje.toLowerCase().includes(q) || n.producto.toLowerCase().includes(q) || n.tipo.toLowerCase().includes(q);
      const matchCat = (filtroCat === 'TODOS') || (n.tipo === filtroCat);
      const matchPrio = (filtroPrio === 'TODOS') || (n.prioridad === filtroPrio);
      const matchEstado = (filtroEstado === 'TODOS') || (n.estado === filtroEstado);

      let matchTiempo = true;
      const fechaObj = n.fechaISO ? new Date(n.fechaISO) : ahora;

      if (filtroTiempo === 'semana') {
        const diffDias = (ahora - fechaObj) / (1000 * 60 * 60 * 24);
        matchTiempo = diffDias <= 7;
      } else if (filtroTiempo === 'mes') {
        matchTiempo = (fechaObj.getMonth() === ahora.getMonth()) && (fechaObj.getFullYear() === ahora.getFullYear());
      } else if (filtroTiempo === 'anio') {
        matchTiempo = (fechaObj.getFullYear() === ahora.getFullYear());
      }

      return matchQ && matchCat && matchPrio && matchEstado && matchTiempo;
    });

    document.getElementById('notif-count-badge').textContent = `${lista.length} de ${notificacionesDueno.length} avisos`;

    if (!lista.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-outline font-medium text-xs">No hay notificaciones con los filtros aplicados.</td></tr>`;
      return;
    }

    const badgePrioridad = {
      'Normal': 'bg-surface-container text-on-surface',
      'Alta': 'bg-amber-100 text-amber-900 font-bold',
      'Urgente': 'bg-error-container text-on-error-container font-bold'
    };

    tbody.innerHTML = lista.map(n => {
      const fechaDisplay = n.fechaISO
        ? new Date(n.fechaISO).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' }) + ' · ' + n.hora
        : n.hora;

      return `
        <tr class="hover:bg-surface-container-low/60 transition-colors">
          <td class="py-3 px-4 font-label-md text-label-md text-outline whitespace-nowrap">${fechaDisplay}</td>
          <td class="py-3 px-4">
            <span class="font-headline-sm text-body-md text-on-surface block font-semibold">${n.tipo}</span>
            <span class="font-label-sm text-label-sm text-outline">${n.producto}</span>
          </td>
          <td class="py-3 px-4 text-body-sm text-on-surface max-w-[280px]">
            <span>${n.mensaje}</span>
          </td>
          <td class="py-3 px-4 text-body-sm max-w-[300px]">
            ${n.respuesta
              ? `<div class="p-2.5 rounded-xl bg-primary-container/15 text-on-primary-container font-medium leading-snug">
                   ${n.respuesta}
                 </div>`
              : `<span class="text-outline font-label-sm text-label-sm italic">Sin respuesta aún</span>`}
          </td>
          <td class="py-3 px-4 text-center whitespace-nowrap">
            <span class="px-2.5 py-1 rounded-full text-[11px] ${badgePrioridad[n.prioridad] || ''}">${n.prioridad}</span>
          </td>
          <td class="py-3 px-4 text-right whitespace-nowrap">
            <span class="font-label-sm text-label-sm ${n.respuesta || n.estado === 'Leída' ? 'text-primary' : 'text-amber-700'} font-semibold flex items-center justify-end gap-1">
              <span class="material-symbols-outlined text-[16px]">${n.respuesta ? 'mark_chat_read' : (n.estado === 'Leída' ? 'done_all' : 'schedule')}</span>
              ${n.respuesta ? 'Respondida' : n.estado}
            </span>
          </td>
        </tr>`;
    }).join('');
  }

  function resetearFiltrosNotificaciones() {
    document.getElementById('notif-filtro-categoria').value = 'TODOS';
    document.getElementById('notif-filtro-prioridad').value = 'TODOS';
    document.getElementById('notif-filtro-tiempo').value = 'todas';
    document.getElementById('notif-filtro-estado').value = 'TODOS';
    const inputBuscador = document.getElementById('input-buscar-producto');
    if (inputBuscador) inputBuscador.value = '';
    renderizarNotificacionesPOS();
    mostrarToast('Filtros de notificaciones restablecidos');
  }

  // =========================================================================
  // MODAL DE AJUSTE DE STOCK EN MOSTRADOR (CON AUDITORÍA)
  // =========================================================================
  function abrirModalAjuste(id) {
    const p = productos.find(x => String(x.id) === String(id));
    if (!p) return;

    document.getElementById('ajuste-prod-id').value = p.id;
    document.getElementById('ajuste-prod-nombre').textContent = `${p.nombre} · SKU: ${p.sku}`;
    document.getElementById('ajuste-stock-actual').textContent = `${p.stock} un.`;
    document.getElementById('ajuste-tipo').value = 'merma';
    document.getElementById('ajuste-cantidad').value = '';
    document.getElementById('ajuste-motivo').value = '';
    actualizarPreviewAjustePOS();

    const modal = document.getElementById('modal-ajuste');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function cerrarModalAjuste() {
    const modal = document.getElementById('modal-ajuste');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function obtenerSignoAjuste(tipo) {
    return (tipo === 'devolucion' || tipo === 'sobrante') ? 1 : -1;
  }

  function actualizarPreviewAjustePOS() {
    const id = document.getElementById('ajuste-prod-id').value;
    const p = productos.find(x => String(x.id) === String(id));
    if (!p) return;

    const tipo = document.getElementById('ajuste-tipo').value;
    const inputCant = document.getElementById('ajuste-cantidad');
    let cant = parseInt(inputCant.value, 10);
    const signo = obtenerSignoAjuste(tipo);

    if (signo === -1) {
      inputCant.max = p.stock;
      if (cant > p.stock) {
        cant = p.stock;
        inputCant.value = p.stock;
        mostrarToast(`Tope máximo para descontar: ${p.stock} un.`, true);
      }
    } else {
      inputCant.removeAttribute('max');
    }

    const cantCalculo = isNaN(cant) ? 0 : cant;
    const res = Math.max(0, p.stock + (signo * cantCalculo));

    const el = document.getElementById('ajuste-stock-resultante');
    el.textContent = `${res} un.`;
    el.className = 'font-headline-sm text-headline-sm font-bold ' +
      (res === 0 ? 'text-error' : (res < p.minStock ? 'text-amber-600' : 'text-primary'));
  }

  function guardarAjusteMostrador(e) {
    e.preventDefault();
    const id = document.getElementById('ajuste-prod-id').value;
    const p = productos.find(x => String(x.id) === String(id));
    const tipo = document.getElementById('ajuste-tipo').value;
    const cant = parseInt(document.getElementById('ajuste-cantidad').value, 10);
    const motivo = document.getElementById('ajuste-motivo').value.trim();

    if (!cant || cant <= 0) {
      mostrarToast('Ingresá una cantidad mayor a 0', true);
      return;
    }

    const signo = obtenerSignoAjuste(tipo);
    if (signo === -1 && cant > p.stock) {
      mostrarToast(`No podés descontar ${cant} un. porque el stock actual es de ${p.stock} un.`, true);
      return;
    }

    const nuevoStock = Math.max(0, p.stock + (signo * cant));
    p.stock = nuevoStock;

    movimientosTurno.unshift({
      id: 'mov-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      fechaISO: new Date().toISOString(),
      hora: horaActualStr(),
      ticket: null,
      productoId: p.id,
      productoNombre: p.nombre,
      sku: p.sku,
      tipo,
      cantidad: signo * cant,
      stockDespues: p.stock,
      cobro: null,
      medio: null,
      motivo: motivo,
      anulada: false
    });

    enviarOperacionBackend({
      operacion: 'ajuste',
      producto_id: p.id,
      nombre: p.nombre,
      tipo: tipo,
      cantidad: cant,
      motivo: motivo
    });

    cerrarModalAjuste();
    renderizarCatalogoPOS();
    renderizarMovimientosTurno();
    mostrarToast(`Stock de "${p.nombre}" actualizado a ${p.stock} un.`);
  }

  // =========================================================================
  // MODAL DE RECEPCIÓN CIEGA DE MERCADERÍA (GUIADO Y CON CONTADORES +/-)
  // =========================================================================
  function poblarSelectProveedoresRecepcion() {
    const sel = document.getElementById('recepcion-proveedor');
    if (!sel) return;
    const existentes = new Set(Array.from(sel.options).map(o => o.value).filter(Boolean));
    productos.forEach(p => {
      if (p.proveedor && !existentes.has(p.proveedor)) {
        const opt = document.createElement('option');
        opt.value = p.proveedor;
        opt.textContent = p.proveedor;
        sel.appendChild(opt);
        existentes.add(p.proveedor);
      }
    });
  }

  function abrirModalRecepcion() {
    poblarSelectProveedoresRecepcion();
    const modal = document.getElementById('modal-recepcion');
    document.getElementById('recepcion-proveedor').value = '';
    document.getElementById('recepcion-remito').value = '';
    renderLineasRecepcionMostrador();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function cerrarModalRecepcion() {
    const modal = document.getElementById('modal-recepcion');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function cambiarCantRecepcion(pid, delta) {
    const inp = document.querySelector(`#recepcion-lineas input[data-pid="${pid}"]`);
    if (!inp) return;
    const actual = parseInt(inp.value, 10) || 0;
    inp.value = Math.max(0, actual + delta);
    actualizarResumenRecepcionMostrador();
  }

  function actualizarResumenRecepcionMostrador() {
    const inputs = Array.from(document.querySelectorAll('#recepcion-lineas input[data-pid]'));
    let totalUnidades = 0;
    let totalProductos = 0;

    inputs.forEach(inp => {
      const val = Math.max(0, parseInt(inp.value, 10) || 0);
      if (val > 0) {
        totalUnidades += val;
        totalProductos++;
      }
    });

    const badge = document.getElementById('recepcion-resumen-badge');
    const btn = document.getElementById('btn-confirmar-recepcion');
    const lbl = document.getElementById('label-confirmar-recepcion');

    if (badge) {
      badge.textContent = totalUnidades > 0
        ? `${totalUnidades} un. en ${totalProductos} prod.`
        : '0 un. a ingresar';
      badge.className = totalUnidades > 0
        ? 'px-3.5 py-1 rounded-full bg-primary-container/20 text-on-primary-container text-sm font-extrabold'
        : 'px-3.5 py-1 rounded-full bg-surface-container text-outline text-sm font-extrabold';
    }

    if (btn && lbl) {
      if (totalUnidades > 0) {
        btn.disabled = false;
        btn.classList.remove('opacity-50', 'cursor-not-allowed');
        btn.classList.add('cursor-pointer', 'hover:brightness-105');
        lbl.textContent = `Confirmar ingreso (+${totalUnidades} un.)`;
      } else {
        btn.disabled = true;
        btn.classList.add('opacity-50', 'cursor-not-allowed');
        btn.classList.remove('cursor-pointer', 'hover:brightness-105');
        lbl.textContent = 'Ingresá cantidades para confirmar';
      }
    }
  }

  function renderLineasRecepcionMostrador() {
    const prov = document.getElementById('recepcion-proveedor').value;
    const cont = document.getElementById('recepcion-lineas');
    if (!prov) {
      cont.innerHTML = `
        <div class="col-span-full p-8 rounded-2xl border border-dashed border-surface-container-high text-center text-outline text-base font-medium">
          ☝️ Elegí primero el proveedor en el <strong>Paso 1</strong> para ver sus productos y cargar las cantidades que trajo.
        </div>`;
      actualizarResumenRecepcionMostrador();
      return;
    }

    const prods = productos.filter(p => p.proveedor === prov);
    if (!prods.length) {
      cont.innerHTML = `<p class="col-span-full text-base text-amber-700 font-semibold text-center py-6">Este proveedor no tiene productos asociados en catálogo.</p>`;
      actualizarResumenRecepcionMostrador();
      return;
    }

    cont.innerHTML = prods.map(p => `
      <div class="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-surface-container-low border border-surface-container">
        <div class="flex flex-col min-w-0 flex-1">
          <span class="text-base font-bold text-on-surface truncate" title="${p.nombre}">${p.nombre}</span>
          <span class="text-xs sm:text-sm text-on-surface-variant font-medium mt-0.5 truncate">
            ${p.sku} · Stock actual: <strong class="text-on-surface">${p.stock} un.</strong>
          </span>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="cambiarCantRecepcion('${p.id}', -1)" class="w-9 h-9 rounded-xl bg-surface-container hover:bg-surface-variant text-on-surface text-lg font-black flex items-center justify-center cursor-pointer">-</button>
          <input
            type="number"
            min="0"
            value="0"
            data-pid="${p.id}"
            oninput="actualizarResumenRecepcionMostrador()"
            class="w-16 bg-surface-container-lowest text-center text-lg font-black px-2 py-1.5 rounded-xl border border-surface-container outline-none focus:ring-2 focus:ring-secondary"
          />
          <button type="button" onclick="cambiarCantRecepcion('${p.id}', 1)" class="w-9 h-9 rounded-xl bg-primary-container/30 hover:bg-primary-container text-on-primary-container text-lg font-black flex items-center justify-center cursor-pointer">+</button>
        </div>
      </div>`).join('');

    actualizarResumenRecepcionMostrador();
  }

  async function guardarRecepcionMostrador(e) {
    e.preventDefault();
    const prov = document.getElementById('recepcion-proveedor').value;
    const remito = document.getElementById('recepcion-remito').value.trim();
    const observacion = document.getElementById('recepcion-observacion')?.value.trim() || '';
    const inputs = Array.from(document.querySelectorAll('#recepcion-lineas input[data-pid]'));
    const lineas = inputs
      .map(inp => ({ id: inp.getAttribute('data-pid'), cant: parseInt(inp.value, 10) || 0 }))
      .filter(l => l.cant > 0);

    if (!lineas.length) {
      mostrarToast('Ingresá al menos una cantidad recibida', true);
      return;
    }

    const resp = await enviarOperacionBackend({
      operacion: 'recepcion',
      proveedor: prov,
      remito: remito,
      observacion: observacion,
      lineas: lineas.map(l => {
        const prodObj = productos.find(x => String(x.id) === String(l.id));
        return { id: l.id, nombre: prodObj ? prodObj.nombre : '', cant: l.cant };
      })
    });

    if (!resp || !resp.ok) return;

    cerrarModalRecepcion();
    mostrarToast(`Recepción de ${prov} confirmada.`);
  }

  function mostrarToast(msg, esAlerta = false) {
    const toast = document.getElementById('toast-pos');
    const txt = document.getElementById('toast-pos-msg');
    if (!toast || !txt) return;

    txt.textContent = msg;
    toast.className = esAlerta
      ? 'fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 bg-error-container text-on-error-container rounded-xl shadow-xl transition-all'
      : 'fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 bg-inverse-surface text-inverse-on-surface rounded-xl shadow-xl transition-all';

    setTimeout(() => {
      toast.classList.add('hidden');
      toast.classList.remove('flex');
    }, 3000);
  }

  // =========================================================================
  // DETECTOR INTELIGENTE DE LECTOR DE CÓDIGO DE BARRAS EN 2DO PLANO + ATAJOS
  // =========================================================================
  document.addEventListener('DOMContentLoaded', () => {
    sincronizarEstadoDesdeMySQL();
    renderizarCatalogoPOS();
    actualizarVistasCarrito();
    seleccionarMedioPago('Efectivo');

    let barcodeBuffer = '';
    let ultimoTiempoTecla = 0;

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        cerrarModalRealizarVenta();
        cerrarModalRecepcion();
        cerrarModalAjuste();
        cerrarModalNuevaNotificacion();
        cerrarModalAnularVenta();
        cerrarModalAnularRecepcion();
        return;
      }

      // F2 o F3 enfocan directo el buscador principal para búsqueda o escaneo manual
      if (e.key === 'F2' || e.key === 'F3') {
        e.preventDefault();
        const buscador = document.getElementById('input-buscar-producto');
        if (buscador) {
          buscador.focus();
          buscador.select();
          mostrarToast('Buscador listo: escribí o pasá el lector láser');
        }
        return;
      }

      // Detector automático en segundo plano para pistola lectora USB (ráfaga rápida + Enter)
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      const escribiendoEnCampo = (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT');

      if (!escribiendoEnCampo) {
        const ahora = Date.now();
        if (ahora - ultimoTiempoTecla > 80) {
          barcodeBuffer = '';
        }
        ultimoTiempoTecla = ahora;

        if (e.key === 'Enter' && barcodeBuffer.length >= 3) {
          const codigoLeido = barcodeBuffer.trim();
          barcodeBuffer = '';
          const prod = productos.find(
            x => x.codigoBarras === codigoLeido || x.sku.toLowerCase() === codigoLeido.toLowerCase()
          );
          if (prod) {
            e.preventDefault();
            agregarAlCarrito(prod.id);
          } else {
            mostrarToast(`Código "${codigoLeido}" no encontrado`, true);
          }
        } else if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
          barcodeBuffer += e.key;
        }
      }
    });
  });