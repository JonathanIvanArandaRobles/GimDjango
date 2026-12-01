    let productos = [];
    let movimientos = [];
    let esModoDemo = false;
    let filtroCategoriaActual = 'TODOS';
    let vistaActual = 'grid';
    let activeKioskTab = 'products';
    const USUARIO_ACTUAL = 'Dueño';

    const FALLBACK_IMAGES = {
        'suplementos': 'https://lh3.googleusercontent.com/aida-public/AB6AXuA6g-kUECRxRgH_d9xxWbs_7FHor4H4BwUVSS40U2NPJOC37c1mh1YElf4U__3i92HJXAaTn_gKXn4ulUMmhe9YC3mK2vyHEycAkU-ctDsxzCtFssxiMSWM_-WLSVInDoMnti54SHh82t7F_PQXVqCw_RLDnsSgaWdxoD9PCYHsYxVbq_XSkkcROqDXL0-WLSnNWqS0qQkSw32Wy-zaDxbAqyUGytGr7LZZyRl9uFI3Cg6PQQZeQIQVmQ',
        'snacks': 'https://lh3.googleusercontent.com/aida-public/AB6AXuCnTIXmkA0txJn_8RcL1rf04QJiKxPbQ0ofBIAZMda3nA4cqJ_SWA37VzXTJ5l6V_YJcNVR4tvc_ZYKnc0271bWt6S-nF58yUYK9JyAZ10bRN-tSbloXr-n7Rcuz0btT8oJBgqbRUsMgGOnaiwmPVdTRNI6F6j8hEId-e5uJ2QXeEUBOKeGJWQm676PYI-g2zE-QQE6HmSk85qg4KqKhwVRJz5L4N-BpeIPpODYpzpCREL6OVc9xu1boQ',
        'bebidas': 'https://lh3.googleusercontent.com/aida-public/AB6AXuDm763P5W85Zq9R6w_ikvZDsgRyTTHt_yRWwmjHqAHz4BHPvc5D5A0JuHJ-ho4eb-VsdWFHH0gXtf0fseNphj-SkAQwtS6oWRG-9NvUxbppBRSWtfTJmXpJRY_K5Qpu9wctETeqsxxXo6dblNCTMrILSgmqh2kd_XV4KXli38AaN602UiHZoDqIaTYn5cU3e9EU3VpsnMlOyFEsJ72_Eglg08PqKhfE7Q8b9AtlhW1ssInxULYXKKIBwA',
        'lacteos': 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=600&q=80',
        'accesorios': 'https://lh3.googleusercontent.com/aida-public/AB6AXuAAQ_l2s0rEEnRq-kXxXh0q-Maf7wFu8NlMqHdJ-WELSRLOmk_GnjuUxPDK8RthMXilwNGTcBIAkaqcAXKz3GxrXu55hnPKOLda10I2UHwFv47Fsx_64brLPu-gE_Vy2YoAd-uLzuSvik27rALCfFO1kTcRaN2tFZy8Lho_X8U3qleJxd-q_v7VCbjmRFQg-_YH-Dr0Y2C3vm-VfG41iEWf0H3roSs79r2GiNAx9Ds_ortP11YJHd5DLQ'
    };

    const TIPOS_MOVIMIENTO = {
        stock_inicial: { label: 'Stock inicial', signo: 1, color: 'bg-sky-50 text-sky-700 border-sky-200' },
        compra_recibida: { label: 'Compra', signo: 1, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
        venta: { label: 'Venta', signo: -1, color: 'bg-violet-50 text-violet-700 border-violet-200' },
        devolucion: { label: 'Devolución', signo: 1, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
        sobrante: { label: 'Sobrante', signo: 1, color: 'bg-teal-50 text-teal-700 border-teal-200' },
        merma: { label: 'Merma', signo: -1, color: 'bg-rose-50 text-rose-700 border-rose-200' },
        faltante: { label: 'Faltante', signo: -1, color: 'bg-amber-50 text-amber-700 border-amber-200' },
        anulacion_venta: { label: 'Anulación Venta', signo: 1, color: 'bg-slate-100 text-slate-700 border-slate-300' },
        ajuste_positivo: { label: 'Sobrante', signo: 1, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
        anulacion_recepcion: { label: 'Anulación Recepción', signo: -1, color: 'bg-rose-50 text-rose-700 border-rose-200' },
        ajuste_negativo: { label: 'Faltante', signo: -1, color: 'bg-amber-50 text-amber-700 border-amber-200' }
    };

    let notificacionesKiosco = [
        { id: 1, fecha: 'Hoy · 15:20', tipo: 'Solicitud de reposición', producto: 'Bebida Isotónica Blue 500ml', mensaje: 'Quedan solo 7 unidades en la heladera de recepción.', prioridad: 'Urgente', leida: false },
        { id: 2, fecha: 'Hoy · 14:15', tipo: 'Nota general de turno', producto: 'General (Sin producto)', mensaje: 'Apertura de mostrador turno tarde sin novedades.', prioridad: 'Normal', leida: true }
    ];

    const PRODUCTOS_DEMO_DUENO = [
        { id: 'demo-1', sku: 'BEB-001', codigoBarras: '7790001', nombre: 'Agua Mineral 500 ml', descripcion: 'Botella hidratación 500ml', categoria: 'bebidas', proveedorId: '', proveedor: 'Distribuidora Matanza Bebidas', venta: 1200, costo: 650, stock: 18, minStock: 10, ventasMes: 190, activo: true, imagen: FALLBACK_IMAGES['bebidas'] },
        { id: 'demo-2', sku: 'BEB-015', codigoBarras: '7790002', nombre: 'Bebida Isotónica Blue 500ml', descripcion: 'Hidratación deportiva isotónica', categoria: 'bebidas', proveedorId: '', proveedor: 'Gatorade / Pepsico Bebidas', venta: 2400, costo: 1400, stock: 7, minStock: 15, ventasMes: 215, activo: true, imagen: FALLBACK_IMAGES['bebidas'] },
        { id: 'demo-3', sku: 'SNK-204', codigoBarras: '7790003', nombre: 'Barra Proteica Choc/Maní 60g', descripcion: '20g proteína por barra', categoria: 'snacks', proveedorId: '', proveedor: 'Granix Mayorista', venta: 3200, costo: 1900, stock: 23, minStock: 10, ventasMes: 148, activo: true, imagen: FALLBACK_IMAGES['snacks'] },
        { id: 'demo-6', sku: 'SUP-101', codigoBarras: '7790006', nombre: 'Batido Whey Protein 400ml', descripcion: 'Recuperador muscular listo para tomar', categoria: 'suplementos', proveedorId: '', proveedor: 'NutriSport Argentina S.A.', venta: 4500, costo: 2800, stock: 9, minStock: 5, ventasMes: 64, activo: true, imagen: FALLBACK_IMAGES['suplementos'] }
    ];

    const MOVIMIENTOS_DEMO_DUENO = [
        { id: 'demo-m1', fecha: new Date(Date.now() - 1800000).toISOString(), productoId: 'demo-2', productoNombre: 'Bebida Isotónica Blue 500ml', sku: 'BEB-015', tipo: 'venta', cantidad: -2, stockDespues: 7, motivo: 'Venta mostrador (#1827)', usuario: 'Recepción' },
        { id: 'demo-m2', fecha: new Date(Date.now() - 3600000).toISOString(), productoId: 'demo-3', productoNombre: 'Barra Proteica Choc/Maní 60g', sku: 'SNK-204', tipo: 'venta', cantidad: -1, stockDespues: 23, motivo: 'Venta mostrador (#1827)', usuario: 'Recepción' },
        { id: 'demo-m3', fecha: new Date(Date.now() - 7200000).toISOString(), productoId: 'demo-1', productoNombre: 'Agua Mineral 500 ml', sku: 'BEB-001', tipo: 'compra_recibida', cantidad: 18, stockDespues: 18, motivo: 'Recepción Distribuidora Matanza Bebidas', usuario: 'Recepción' }
    ];

    function inicializarCatalogoDesdeDjango() {
        const nodosDjango = document.querySelectorAll('#django-products-source .django-prod-item');

        esModoDemo = false;
        const productosReales = Array.from(nodosDjango).map(el => {
            const cat = (el.getAttribute('data-categoria') || 'suplementos').toLowerCase();
            const imgRaw = el.getAttribute('data-imagen');
            return {
                id: el.getAttribute('data-id'),
                sku: el.getAttribute('data-sku') || `KIO-${el.getAttribute('data-id')}`,
                codigoBarras: el.getAttribute('data-codigo-barras') || '',
                nombre: el.getAttribute('data-nombre') || 'Producto sin nombre',
                descripcion: el.getAttribute('data-descripcion') || '',
                categoria: cat,
                proveedorId: el.getAttribute('data-proveedor-id') || '',
                proveedor: el.getAttribute('data-proveedor-nombre') || 'Sin proveedor asignado',
                venta: parseFloat((el.getAttribute('data-precio') || '0').replace(',', '.')) || 0,
                costo: parseFloat((el.getAttribute('data-costo') || '0').replace(',', '.')) || 0,
                stock: parseInt(el.getAttribute('data-stock') || '0', 10) || 0,
                minStock: parseInt(el.getAttribute('data-min-stock') || '10', 10) || 10,
                ventasMes: parseInt(el.getAttribute('data-ventas-mes') || '0', 10) || 0,
                activo: el.getAttribute('data-activo') === 'true',
                imagen: imgRaw ? imgRaw : (FALLBACK_IMAGES[cat] || FALLBACK_IMAGES['suplementos'])
            };
        });

        // Coexistencia de productos reales + productos demo
        const nombresReales = new Set(productosReales.map(r => r.nombre.toLowerCase()));
        productos = [
            ...productosReales,
            ...PRODUCTOS_DEMO_DUENO.filter(d => !nombresReales.has(d.nombre.toLowerCase()))
        ];

        // Coexistencia de movimientos reales + movimientos demo
        let movsReales = [];
        const elMovs = document.getElementById('django-owner-movements-source');
        if (elMovs && elMovs.textContent.trim()) {
            try { movsReales = JSON.parse(elMovs.textContent); } catch (e) { }
        }
        movimientos = [...movsReales, ...MOVIMIENTOS_DEMO_DUENO];

        // Coexistencia de notificaciones reales + notificaciones demo
        const elNotifs = document.getElementById('django-owner-notifications-source');
        if (elNotifs && elNotifs.textContent.trim()) {
            try {
                const notifsReales = JSON.parse(elNotifs.textContent);
                if (Array.isArray(notifsReales) && notifsReales.length > 0) {
                    notificacionesKiosco = [...notifsReales, ...notificacionesKiosco];
                }
            } catch (e) { }
        }

        // Coexistencia de Proveedores Demo + Proveedores de BD
        inyectarProveedoresDemoSiFaltan();

        // Coexistencia de Pedidos Reales de BD + Pedidos Demo
        const PEDIDOS_DEMO_DUENO = [
            {
                id: 'demo-ped-1',
                numero: 'PED-0001',
                fecha: new Date(Date.now() - 86400000).toISOString(),
                proveedor: 'Gatorade / Pepsico Bebidas',
                estado: 'enviado',
                notas: 'Entregar por recepción turno tarde',
                lineas: [{ productoId: 'demo-2', nombre: 'Bebida Isotónica Blue 500ml', sku: 'BEB-015', cantidad: 24, costo: 1400, recibida: 0 }],
                recepciones: [],
                diferencias: []
            },
            {
                id: 'demo-ped-2',
                numero: 'PED-0002',
                fecha: new Date(Date.now() - 172800000).toISOString(),
                proveedor: 'Granix Mayorista',
                estado: 'recibido',
                notas: 'Pedido mensual de barras',
                lineas: [{ productoId: 'demo-3', nombre: 'Barra Proteica Choc/Maní 60g', sku: 'SNK-204', cantidad: 30, costo: 1900, recibida: 30 }],
                recepciones: [{ fecha: new Date(Date.now() - 120000000).toISOString(), usuario: 'María González', remito: '0001-0004512', items: [{ nombre: 'Barra Proteica Choc/Maní 60g', cantidad: 30 }] }],
                diferencias: []
            }
        ];

        let pedidosReales = [];
        const elOrders = document.getElementById('django-owner-orders-source');
        if (elOrders && elOrders.textContent.trim()) {
            try { pedidosReales = JSON.parse(elOrders.textContent); } catch (e) { }
        }
        pedidos = [...pedidosReales, ...PEDIDOS_DEMO_DUENO];
        contadorPedidos = Math.max(2, pedidos.length);

        poblarSelectProveedoresExtra();
        renderizarInventario();
        filterSuppliers();
        renderizarMovimientos();
        renderizarPedidos();
        renderizarNotificacionesKiosco();
    }

    function inyectarProveedoresDemoSiFaltan() {
        const grid = document.getElementById('suppliers-grid-container');
        if (!grid) return;

        if (!grid.querySelector('.supplier-card')) {
            grid.innerHTML = '';
        }

        const PROVEEDORES_DEMO = [
            { razon: 'NutriSport Argentina S.A.', cuit: '30-71458963-9', contacto: 'Marcelo Silva', email: 'ventas@nutrisport.com.ar', tel: '+54 9 11 4488-9900', entrega: 'Semanal', rubros: 'Suplementos, Proteínas', prodCount: 1, activo: true },
            { razon: 'Gatorade / Pepsico Bebidas', cuit: '30-50123456-7', contacto: 'Luciana Gómez', email: 'pedidos@pepsicobebidas.com', tel: '+54 9 11 5522-3311', entrega: 'Martes y Jueves', rubros: 'Bebidas, Hidratación', prodCount: 1, activo: true },
            { razon: 'Granix Mayorista', cuit: '30-60987654-1', contacto: 'Roberto Méndez', email: 'mayorista@granix.com.ar', tel: '+54 9 11 6633-4422', entrega: 'Quincenal', rubros: 'Snacks Saludables', prodCount: 1, activo: true },
            { razon: 'Distribuidora Matanza Bebidas', cuit: '30-70852963-4', contacto: 'Hernán Paz', email: 'contacto@matanzabebidas.com', tel: '+54 9 11 3344-5566', entrega: 'Diaria', rubros: 'Bebidas, Lácteos', prodCount: 3, activo: true },
            { razon: 'Suplementos del Oeste S.R.L.', cuit: '30-68954123-0', contacto: 'Federico Zárate', email: 'administracion@supleoeste.com.ar', tel: '+54 9 11 5011-8899', entrega: 'Suspendida', rubros: 'Suplementos, Accesorios', prodCount: 0, activo: false }
        ];

        PROVEEDORES_DEMO.forEach(p => {
            const esActivo = p.activo !== false;
            const tarjetaExistente = Array.from(grid.querySelectorAll('.supplier-card')).find(
                c => (c.getAttribute('data-title') || '').toLowerCase() === p.razon.toLowerCase()
            );

            // Si ya existe y es un proveedor activo, la dejamos como está; si es inactivo, la reemplazamos para forzar el estilo rojo
            if (tarjetaExistente && esActivo) return;

            const card = document.createElement('div');
            card.className = `supplier-card bg-white border ${esActivo ? 'border-slate-300 hover:border-emerald-500 hover:ring-2 hover:ring-emerald-500 hover:shadow-xl' : 'border-slate-300 hover:border-rose-500 hover:ring-2 hover:ring-rose-500 hover:shadow-[0_10px_28px_rgba(244,63,94,0.28)]'} rounded-[28px] shadow-[0_4px_20px_rgba(15,23,42,0.08)] flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1`;
            card.setAttribute('data-active', esActivo ? 'true' : 'false');
            card.setAttribute('data-name', `${p.razon} ${p.cuit} ${p.contacto} ${p.email}`.toLowerCase());
            card.setAttribute('data-cat-keys', 'suplementos bebidas snacks lacteos accesorios');
            card.setAttribute('data-delivery', p.entrega.toLowerCase());
            card.setAttribute('data-products', String(p.prodCount));
            card.setAttribute('data-title', p.razon);
            card.setAttribute('data-cuit', p.cuit);
            card.setAttribute('data-contact', p.contacto);
            card.setAttribute('data-email', p.email);
            card.setAttribute('data-phone', p.tel);
            card.setAttribute('data-categories', p.rubros);

            card.innerHTML = `
            <div class="relative h-44 w-full overflow-hidden bg-gradient-to-br ${esActivo ? 'from-emerald-800 via-teal-900' : 'from-rose-900 via-rose-950'} to-slate-900 flex-shrink-0 p-5 flex flex-col justify-between">
                <div class="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-overlay" style="background-image: url('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=600&q=80');"></div>
                <div class="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent"></div>
                <div class="relative z-10 flex items-center justify-end">
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full ${esActivo ? 'bg-slate-950/60 text-emerald-400 border-emerald-500/30' : 'bg-rose-950/80 text-rose-300 border-rose-400/50'} backdrop-blur-md text-xs font-bold border shadow-sm">
                    <span class="w-2 h-2 rounded-full ${esActivo ? 'bg-emerald-400' : 'bg-rose-400'} animate-pulse"></span> ${esActivo ? 'Activo' : 'Inactivo'}
                </span>
                </div>
                <div class="relative z-10 flex items-center gap-3.5">
                <div class="w-12 h-12 rounded-2xl ${esActivo ? 'bg-emerald-600 border-emerald-400/40' : 'bg-rose-600 border-rose-400/50'} text-white flex items-center justify-center text-xl shadow-md shrink-0 border">
                    <i class="fa-solid fa-truck-fast"></i>
                </div>
                <div class="min-w-0">
                    <h3 class="text-white font-black text-base tracking-tight leading-snug truncate" title="${p.razon}">${p.razon}</h3>
                    <span class="text-[10px] font-mono-tech font-extrabold ${esActivo ? 'text-emerald-300' : 'text-rose-300'} uppercase tracking-wider block">Distribuidor Oficial</span>
                </div>
                </div>
            </div>
            <div class="p-5 flex-1 flex flex-col justify-between space-y-4 bg-white">
                <div class="space-y-3">
                <div class="text-xs text-slate-500 font-mono-tech font-semibold">CUIT: <span class="text-slate-800">${p.cuit}</span></div>
                <div class="space-y-2 text-xs">
                    <div class="flex items-center gap-2.5 text-slate-600 font-medium"><span class="w-7 h-7 rounded-xl bg-slate-100 flex items-center justify-center text-slate-800 shrink-0"><i class="fa-regular fa-user text-xs"></i></span><span>Contacto: <strong class="text-slate-900 font-bold">${p.contacto}</strong></span></div>
                    <div class="flex items-center gap-2.5 text-slate-600 font-medium"><span class="w-7 h-7 rounded-xl bg-slate-100 flex items-center justify-center text-slate-800 shrink-0"><i class="fa-regular fa-envelope text-xs"></i></span><span class="truncate">${p.email}</span></div>
                    <div class="flex items-center gap-2.5"><span class="w-7 h-7 rounded-xl bg-emerald-100/80 flex items-center justify-center text-emerald-700 shrink-0"><i class="fa-brands fa-whatsapp text-sm"></i></span><a class="text-emerald-600 font-extrabold hover:underline text-xs" href="https://wa.me/${p.tel.replace(/[^0-9]/g, '')}" target="_blank">${p.tel}</a></div>
                    <div class="flex items-center text-xs text-slate-600 font-medium">
                    <div class="flex items-center gap-2.5"><i class="fa-solid fa-truck w-7 h-7 rounded-xl bg-slate-100 flex items-center justify-center text-slate-800 text-xs shrink-0"></i><span>Entrega: <strong class="text-slate-900 font-bold">${p.entrega}</strong></span></div>
                    </div>
                </div>
                <div onclick="abrirModalDetalleProveedor('${p.cuit}')" class="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-100 transition group/prod">
                    <div class="flex items-center gap-2.5">
                    <div class="w-8 h-8 rounded-xl ${esActivo ? 'bg-slate-900' : 'bg-rose-600'} text-white flex items-center justify-center text-xs shadow-2xs"><i class="fa-solid fa-cube"></i></div>
                    <span class="text-xs font-black text-slate-900">${p.prodCount} productos</span>
                    </div>
                    <i class="fa-solid fa-chevron-right text-xs text-slate-700 group-hover/prod:text-slate-950 transition-transform group-hover/prod:translate-x-0.5"></i>
                </div>
                </div>
                <div class="pt-3.5 border-t border-slate-100 flex items-center justify-end gap-2">
                <button type="button" onclick="abrirModalDetalleProveedor('${p.cuit}')" class="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center justify-center transition cursor-pointer shadow-2xs" title="Ver Detalle"><i class="fa-regular fa-eye text-xs"></i></button>
                <button type="button" onclick="editSupplier('${p.razon.replace(/'/g, "\\'")}', '${p.cuit}', '${p.contacto}', '${p.tel}', '${p.entrega}', '${p.email}')" class="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center transition cursor-pointer shadow-sm shadow-emerald-600/20" title="Editar Proveedor"><i class="fa-solid fa-pen text-xs"></i></button>
                <button type="button" onclick="solicitarEliminarProveedor('${p.cuit}')" class="w-10 h-10 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 flex items-center justify-center transition cursor-pointer shadow-2xs" title="Eliminar Proveedor"><i class="fa-regular fa-trash-can text-xs"></i></button>
                </div>
            </div>`;

            if (tarjetaExistente) {
                tarjetaExistente.replaceWith(card);
            } else {
                grid.appendChild(card);
            }
        });
    }

    function poblarSelectProveedoresExtra() {
        const selectProv = document.getElementById('filter-proveedor');
        const selectModalProv = document.getElementById('prod-proveedor');
        if (!selectProv) return;
        const existentes = new Set(Array.from(selectProv.options).map(o => o.value));
        const existentesModal = selectModalProv
            ? new Set(Array.from(selectModalProv.options).map(o => o.textContent.trim()))
            : new Set();

        const cards = Array.from(document.querySelectorAll('#suppliers-grid-container .supplier-card'));
        const listaProveedoresVisuales = cards.map(c => c.getAttribute('data-title')).filter(Boolean);

        listaProveedoresVisuales.forEach(p => {
            if (!existentes.has(p)) {
                const opt = document.createElement('option');
                opt.value = p;
                opt.textContent = p;
                selectProv.appendChild(opt);
                existentes.add(p);
            }
            if (selectModalProv && !existentesModal.has(p)) {
                const optModal = document.createElement('option');
                optModal.value = p;
                optModal.textContent = p;
                selectModalProv.appendChild(optModal);
                existentesModal.add(p);
            }
        });
    }

    // =========================================================================
    // MOVIMIENTOS DE STOCK 
    // =========================================================================
    function registrarMovimiento(productoId, tipo, cantidad, motivo = '', usuario = USUARIO_ACTUAL) {
        const p = productos.find(item => String(item.id) === String(productoId));
        const cfg = TIPOS_MOVIMIENTO[tipo];
        const qty = Math.abs(parseInt(cantidad, 10));
        if (!p || !cfg || !qty) return { ok: false, error: 'Datos de movimiento inválidos' };

        const stockAntes = p.stock;
        const stockDespues = stockAntes + (cfg.signo * qty);
        if (stockDespues < 0) return { ok: false, error: `Stock insuficiente (actual: ${stockAntes} un.)` };

        p.stock = stockDespues;
        movimientos.unshift({
            id: 'mov-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            fecha: new Date().toISOString(), productoId: p.id, productoNombre: p.nombre, sku: p.sku,
            tipo, cantidad: cfg.signo * qty, stockAntes, stockDespues, motivo: String(motivo).trim(), usuario
        });
        return { ok: true };
    }

    function formatearFechaHora(iso) {
        return new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    }

    function renderizarMovimientos() {
        const tbody = document.getElementById('movimientos-table-body');
        if (!tbody) return;

        const busqueda = (document.getElementById('search-input')?.value || '').trim().toLowerCase();
        const filtroCat = document.getElementById('mov-filtro-categoria')?.value || 'TODOS';
        const filtroTipo = document.getElementById('mov-filtro-tipo')?.value || '';
        const filtroFecha = document.getElementById('mov-filtro-fecha')?.value || 'todos';
        const filtroUsuario = document.getElementById('mov-filtro-usuario')?.value || '';

        const ahora = new Date();

        const lista = movimientos.filter(m => {
            const coincideTexto = !busqueda || (m.productoNombre || '').toLowerCase().includes(busqueda) || (m.sku || '').toLowerCase().includes(busqueda) || (m.motivo || '').toLowerCase().includes(busqueda);
            const coincideTipo = !filtroTipo || m.tipo === filtroTipo;
            let coincideCat = true;
            if (filtroCat !== 'TODOS') {
                const prod = productos.find(p => String(p.id) === String(m.productoId));
                coincideCat = prod && prod.categoria === filtroCat;
            }
            let coincideFecha = true;
            const fechaMov = new Date(m.fecha);
            if (filtroFecha === 'hoy') coincideFecha = fechaMov.toDateString() === ahora.toDateString();
            else if (filtroFecha === '7_dias') coincideFecha = (ahora - fechaMov) <= (7 * 24 * 60 * 60 * 1000);
            else if (filtroFecha === 'este_mes') coincideFecha = fechaMov.getMonth() === ahora.getMonth() && fechaMov.getFullYear() === ahora.getFullYear();
            const coincideUsuario = !filtroUsuario || (m.usuario || '').toLowerCase().includes(filtroUsuario.toLowerCase());
            return coincideTexto && coincideTipo && coincideCat && coincideFecha && coincideUsuario;
        });

        if (!lista.length) {
            tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-slate-400 font-medium text-xs">No hay movimientos registrados.</td></tr>`;
            return;
        }

        tbody.innerHTML = lista.map(m => {
            let cfg = TIPOS_MOVIMIENTO[m.tipo] || { label: m.tipo, color: 'bg-slate-100 text-slate-700 border-slate-200' };
            if (m.anulada || m.tipo === 'anulacion_recepcion' || m.tipo === 'anulacion_venta') {
                cfg = { label: m.tipo === 'anulacion_recepcion' ? 'Anulación Recepción' : 'Anulación Venta', color: 'bg-rose-100 text-rose-800 border-rose-300 font-bold' };
            }

            const colorCant = m.cantidad > 0 ? 'text-emerald-600' : 'text-rose-600';
            const signo = m.cantidad > 0 ? '+' : '';
            
            const d = new Date(m.fecha);
            const fechaFormateada = isNaN(d.getTime()) ? m.fecha : d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
            const horaFormateada = isNaN(d.getTime()) ? '' : d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

            // Origen / Actor limpio (solo Proveedor o Socio / Mostrador)
            let origenActor = 'Mostrador';
            const motLower = (m.motivo || '').toLowerCase();
            if (m.tipo === 'compra_recibida' || motLower.includes('recepción')) {
                const baseProveedor = (m.motivo || '').split('|')[0].split('Cancelada:')[0].split(' (Remito')[0].split(' [')[0];
                origenActor = baseProveedor.replace('[CANCELADA]', '').replace(/^Recepción\s*/i, '').trim() || 'Proveedor';
            } else if (m.tipo === 'venta' || motLower.includes('venta')) {
                origenActor = 'Socio / Mostrador';
            }

            // Motivo sin redundancias (limpio y con la cancelación prolija abajo)
            let textoPrincipalMotivo = 'Recepción de mercadería';
            if (m.tipo === 'venta' || motLower.includes('venta')) {
                textoPrincipalMotivo = m.ticket ? `Venta mostrador (${m.ticket})` : 'Venta mostrador';
            } else if (m.tipo.includes('ajuste') || m.tipo === 'merma' || m.tipo === 'faltante' || m.tipo === 'sobrante') {
                textoPrincipalMotivo = m.motivo.split('|')[0].replace('[CANCELADA]', '').trim();
            }

            let motivoHtml = `<span class="text-slate-800 font-medium">${textoPrincipalMotivo}</span>`;
            if (m.anulada || motLower.includes('cancelada') || m.motivoCancelacion) {
                const razonCancelacion = m.motivoCancelacion || m.motivo.split('Cancelada:')[1] || 'Error en la cantidad contada';
                motivoHtml = `
                    <div class="flex flex-col">
                        <span class="text-slate-800 font-medium">${textoPrincipalMotivo}</span>
                        <span class="text-xs text-rose-600 font-bold mt-0.5">Cancelada: ${razonCancelacion.replace('[CANCELADA]', '').trim()}</span>
                    </div>
                `;
            }

            return `
            <tr class="hover:bg-slate-50/90 transition ${m.anulada ? 'bg-rose-50/30' : ''}">
                <td class="py-3.5 px-4 font-mono-tech text-xs whitespace-nowrap text-slate-600">${fechaFormateada}</td>
                <td class="py-3.5 px-3 font-mono-tech text-xs whitespace-nowrap text-slate-500">${horaFormateada}</td>
                <td class="py-3.5 px-4 font-bold text-slate-800 whitespace-nowrap">${m.productoNombre} <span class="text-[10px] text-slate-400 ml-1 font-mono-tech">(${m.sku})</span></td>
                <td class="py-3.5 px-3 text-center whitespace-nowrap"><span class="px-2.5 py-1 rounded-lg border text-[10px] font-bold whitespace-nowrap ${cfg.color}">${cfg.label}</span></td>
                <td class="py-3.5 px-3 text-center font-mono-tech font-bold whitespace-nowrap ${colorCant}">${signo}${m.cantidad}</td>
                <td class="py-3.5 px-3 text-center font-mono-tech font-bold text-slate-700 whitespace-nowrap">${m.stockDespues} un.</td>
                <td class="py-3.5 px-4 text-xs font-bold text-slate-700 whitespace-nowrap">${origenActor}</td>
                <td class="py-3.5 px-5 text-slate-700 text-xs">${motivoHtml}</td>
                <td class="py-3.5 px-4 text-right font-semibold text-slate-500 text-xs whitespace-nowrap">${m.usuario}</td>
            </tr>`;
        }).join('');
    }

    function resetearFiltrosMovimientos() {
        document.getElementById('search-input').value = '';
        document.getElementById('btn-clear-search').classList.add('hidden');
        if (document.getElementById('mov-filtro-categoria')) document.getElementById('mov-filtro-categoria').value = 'TODOS';
        if (document.getElementById('mov-filtro-tipo')) document.getElementById('mov-filtro-tipo').value = '';
        if (document.getElementById('mov-filtro-fecha')) document.getElementById('mov-filtro-fecha').value = 'todos';
        if (document.getElementById('mov-filtro-usuario')) document.getElementById('mov-filtro-usuario').value = '';
        renderizarMovimientos();
        mostrarToast('Filtros de movimientos restablecidos', 'info');
    }

    // =========================================================================
    // PEDIDOS A PROVEEDORES + RECEPCIÓN CIEGA
    // =========================================================================
    let pedidos = [];
    let contadorPedidos = 0;
    let lineasPedido = [];

    const ESTADOS_PEDIDO = {
        borrador: { label: 'Borrador', color: 'bg-slate-100 text-slate-700 border-slate-200' },
        enviado: { label: 'Enviado', color: 'bg-sky-50 text-sky-700 border-sky-200' },
        parcial: { label: 'Recepción parcial', color: 'bg-amber-50 text-amber-700 border-amber-200' },
        recibido: { label: 'Recepción completa', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
        cerrado: { label: 'Cerrado con faltantes', color: 'bg-orange-50 text-orange-700 border-orange-200' },
        cancelado: { label: 'Cancelado', color: 'bg-rose-50 text-rose-700 border-rose-200' }
    };

    function escaparHtml(s) {
        return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    function obtenerProveedoresLista() {
        return Array.from(document.querySelectorAll('#suppliers-grid-container .supplier-card')).map(c => ({
            nombre: c.getAttribute('data-title') || '',
            contacto: c.getAttribute('data-contact') || '',
            telefono: c.getAttribute('data-phone') || ''
        })).filter(p => p.nombre);
    }

    function poblarSelectProveedores(selectId) {
        document.getElementById(selectId).innerHTML =
            '<option value="">Elegí un proveedor...</option>' +
            obtenerProveedoresLista().map(p => `<option value="${escaparHtml(p.nombre)}">${escaparHtml(p.nombre)}</option>`).join('');
    }

    function renderizarPedidos() {
        const tbody = document.getElementById('pedidos-table-body');
        if (!tbody) return;

        const abiertos = pedidos.filter(p => p.estado === 'enviado' || p.estado === 'parcial').length;
        document.getElementById('tabOrderCounter').textContent = abiertos ? `Pedidos (${abiertos})` : 'Pedidos';

        const busqueda = (document.getElementById('search-input')?.value || '').trim().toLowerCase();
        const filtroProv = document.getElementById('ped-filtro-proveedor')?.value || '';
        const filtroEstado = document.getElementById('ped-filtro-estado')?.value || '';
        const filtroDiferencias = document.getElementById('ped-filtro-diferencias')?.value || 'todos';
        const filtroFecha = document.getElementById('ped-filtro-fecha')?.value || 'todos';

        const ahora = new Date();

        const lista = pedidos.filter(p => {
            // 1. Buscador Unificado (N° Pedido, Proveedor, Notas)
            const coincideTexto = !busqueda ||
                (p.numero || '').toLowerCase().includes(busqueda) ||
                (p.proveedor || '').toLowerCase().includes(busqueda) ||
                (p.notas || '').toLowerCase().includes(busqueda);

            // 2. Proveedor
            const coincideProv = !filtroProv || p.proveedor === filtroProv;

            // 3. Estado
            const coincideEstado = !filtroEstado || p.estado === filtroEstado;

            // 4. Diferencias / Faltantes
            let coincideDif = true;
            if (filtroDiferencias === 'con_diferencias') {
                coincideDif = p.diferencias && p.diferencias.length > 0;
            } else if (filtroDiferencias === 'sin_diferencias') {
                coincideDif = !p.diferencias || p.diferencias.length === 0;
            }

            // 5. Período / Fecha
            let coincideFecha = true;
            const fechaPed = new Date(p.fecha);
            if (filtroFecha === 'hoy') {
                coincideFecha = fechaPed.toDateString() === ahora.toDateString();
            } else if (filtroFecha === '7_dias') {
                const diffMs = ahora - fechaPed;
                coincideFecha = diffMs >= 0 && diffMs <= (7 * 24 * 60 * 60 * 1000);
            } else if (filtroFecha === 'este_mes') {
                coincideFecha = fechaPed.getMonth() === ahora.getMonth() && fechaPed.getFullYear() === ahora.getFullYear();
            }

            return coincideTexto && coincideProv && coincideEstado && coincideDif && coincideFecha;
        });

        if (!lista.length) {
            tbody.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-slate-400 font-medium text-xs">No hay pedidos que coincidan con los filtros aplicados.</td></tr>`;
            return;
        }

        tbody.innerHTML = lista.map(p => {
            const est = ESTADOS_PEDIDO[p.estado] || { label: p.estado, color: 'bg-slate-100 text-slate-700 border-slate-200' };
            const unidades = p.lineas.reduce((s, l) => s + l.cantidad, 0);
            const total = p.lineas.reduce((s, l) => s + l.cantidad * l.costo, 0);
            const puedeEnviar = ['borrador', 'enviado', 'parcial'].includes(p.estado);
            const puedeRecibir = ['enviado', 'parcial'].includes(p.estado);
            const puedeCancelar = ['borrador', 'enviado'].includes(p.estado) && !p.recepciones.length;
            return `
            <tr class="hover:bg-slate-50/90 transition">
                <td class="py-3.5 px-5 font-mono-tech font-bold text-slate-900 whitespace-nowrap">${p.numero}</td>
                <td class="py-3.5 px-4 font-bold text-slate-800">${escaparHtml(p.proveedor)}</td>
                <td class="py-3.5 px-4 font-mono-tech whitespace-nowrap text-slate-600">${formatearFechaHora(p.fecha)}</td>
                <td class="py-3.5 px-4 text-center font-mono-tech text-slate-700 whitespace-nowrap">${p.lineas.length} prod. / ${unidades} un.</td>
                <td class="py-3.5 px-4 text-right font-mono-tech font-bold text-slate-900 whitespace-nowrap">${formatearPesos(total)}</td>
                <td class="py-3.5 px-4 whitespace-nowrap">
                <span class="px-2.5 py-1 rounded-lg border text-[10px] font-bold ${est.color}">${est.label}</span>
                ${p.diferencias.length ? '<i class="fa-solid fa-triangle-exclamation text-amber-500 ml-1.5" title="Tiene diferencias para revisar"></i>' : ''}
                </td>
                <td class="py-3.5 px-5 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1.5">
                    <button type="button" onclick="abrirModalPedidoDetalle('${p.id}')" title="Ver detalle" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"><i class="fa-regular fa-eye text-xs"></i></button>
                    ${puedeEnviar ? `<button type="button" onclick="enviarPedido('${p.id}')" title="${p.estado === 'borrador' ? 'Enviar por WhatsApp' : 'Reenviar por WhatsApp'}" class="w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center cursor-pointer"><i class="fa-brands fa-whatsapp text-xs"></i></button>` : ''}
                    ${puedeCancelar ? `<button type="button" onclick="cancelarPedido('${p.id}')" title="Cancelar pedido" class="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 flex items-center justify-center cursor-pointer"><i class="fa-solid fa-ban text-xs"></i></button>` : ''}
                </div>
                </td>
            </tr>`;
        }).join('');
    }

    function resetearFiltrosPedidos() {
        document.getElementById('search-input').value = '';
        document.getElementById('btn-clear-search').classList.add('hidden');
        if (document.getElementById('ped-filtro-proveedor')) document.getElementById('ped-filtro-proveedor').value = '';
        if (document.getElementById('ped-filtro-estado')) document.getElementById('ped-filtro-estado').value = '';
        if (document.getElementById('ped-filtro-diferencias')) document.getElementById('ped-filtro-diferencias').value = 'todos';
        if (document.getElementById('ped-filtro-fecha')) document.getElementById('ped-filtro-fecha').value = 'todos';
        renderizarPedidos();
        mostrarToast('Filtros de pedidos restablecidos', 'info');
    }

    function abrirModalPedido() {
        poblarSelectProveedores('pedido-proveedor');
        lineasPedido = [];
        document.getElementById('pedido-notas').value = '';
        renderLineasPedido();
        const modal = document.getElementById('modal-pedido');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    function cerrarModalPedido() {
        const modal = document.getElementById('modal-pedido');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }

    function alCambiarProveedorPedido() {
        lineasPedido = [];
        renderLineasPedido();
    }

    function renderLineasPedido() {
        const prov = document.getElementById('pedido-proveedor').value;
        const cont = document.getElementById('pedido-lineas');
        const prods = productos.filter(p => p.proveedor === prov);

        if (!prov) {
            cont.innerHTML = `<p class="text-xs text-slate-400 text-center py-4 font-medium">Elegí un proveedor para cargar productos.</p>`;
        } else if (!prods.length) {
            cont.innerHTML = `<p class="text-xs text-amber-600 text-center py-4 font-medium">Este proveedor no tiene productos asociados en el catálogo.</p>`;
        } else if (!lineasPedido.length) {
            cont.innerHTML = `<p class="text-xs text-slate-400 text-center py-4 font-medium">Agregá productos con "+ Agregar producto" o "Sugerir bajo mínimo".</p>`;
        } else {
            cont.innerHTML = lineasPedido.map((l, i) => `
            <div class="grid grid-cols-12 gap-2 items-center">
                <select onchange="cambiarProductoLinea(${i}, this.value)" class="col-span-12 sm:col-span-6 text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900 focus:outline-none focus:border-emerald-500 cursor-pointer">
                ${prods.map(p => `<option value="${p.id}" ${String(p.id) === String(l.productoId) ? 'selected' : ''}>${escaparHtml(p.nombre)}</option>`).join('')}
                </select>
                <input type="number" min="1" value="${l.cantidad}" oninput="cambiarLineaPedido(${i}, 'cantidad', this.value)" class="col-span-5 sm:col-span-2 text-xs font-mono-tech bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900 focus:outline-none focus:border-emerald-500" />
                <input type="number" min="0" value="${l.costo}" oninput="cambiarLineaPedido(${i}, 'costo', this.value)" class="col-span-5 sm:col-span-3 text-xs font-mono-tech bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900 focus:outline-none focus:border-emerald-500" />
                <button type="button" onclick="quitarLineaPedido(${i})" class="col-span-2 sm:col-span-1 h-8 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 flex items-center justify-center cursor-pointer"><i class="fa-solid fa-xmark text-xs"></i></button>
            </div>`).join('');
        }
        actualizarTotalPedido();
    }

    function agregarLineaPedido(productoId, cantidad) {
        const prov = document.getElementById('pedido-proveedor').value;
        if (!prov) { mostrarToast('Elegí primero un proveedor', 'warning'); return; }
        const prods = productos.filter(p => p.proveedor === prov);
        if (!prods.length) { mostrarToast('Este proveedor no tiene productos asociados', 'warning'); return; }

        const usados = new Set(lineasPedido.map(l => String(l.productoId)));
        const p = productoId
            ? prods.find(x => String(x.id) === String(productoId))
            : (prods.find(x => !usados.has(String(x.id))) || prods[0]);
        if (!p) return;
        lineasPedido.push({ productoId: p.id, cantidad: cantidad || 1, costo: p.costo });
        renderLineasPedido();
    }

    function sugerirLineasPedido() {
        const prov = document.getElementById('pedido-proveedor').value;
        if (!prov) { mostrarToast('Elegí primero un proveedor', 'warning'); return; }
        const criticos = productos.filter(p => p.proveedor === prov && p.stock < p.minStock);
        if (!criticos.length) { mostrarToast('Ningún producto de este proveedor está bajo su mínimo', 'info'); return; }
        const usados = new Set(lineasPedido.map(l => String(l.productoId)));
        criticos.forEach(p => {
            if (!usados.has(String(p.id))) agregarLineaPedido(p.id, Math.max(p.minStock * 2 - p.stock, 1));
        });
    }

    function cambiarProductoLinea(i, productoId) {
        const p = productos.find(x => String(x.id) === String(productoId));
        if (!p || !lineasPedido[i]) return;
        lineasPedido[i].productoId = p.id;
        lineasPedido[i].costo = p.costo;
        renderLineasPedido();
    }

    function cambiarLineaPedido(i, campo, valor) {
        if (!lineasPedido[i]) return;
        lineasPedido[i][campo] = Math.max(0, Number(valor) || 0);
        actualizarTotalPedido();
    }

    function quitarLineaPedido(i) {
        lineasPedido.splice(i, 1);
        renderLineasPedido();
    }

    function actualizarTotalPedido() {
        const total = lineasPedido.reduce((s, l) => s + l.cantidad * l.costo, 0);
        document.getElementById('pedido-total').textContent = formatearPesos(total);
    }

    function guardarPedido(e, enviar = true) {
        if (e) e.preventDefault();
        const proveedor = document.getElementById('pedido-proveedor').value;
        if (!proveedor) { mostrarToast('Elegí un proveedor', 'warning'); return; }

        const validas = lineasPedido.filter(l => Math.floor(l.cantidad) > 0);
        if (!validas.length) { mostrarToast('Agregá al menos un producto con cantidad mayor a 0', 'warning'); return; }
        const ids = validas.map(l => String(l.productoId));
        if (new Set(ids).size !== ids.length) { mostrarToast('Hay productos repetidos en el pedido', 'warning'); return; }

        const pedido = {
            id: 'ped-' + Date.now(),
            numero: 'PED-' + String(++contadorPedidos).padStart(4, '0'),
            fecha: new Date().toISOString(),
            proveedor,
            estado: 'borrador',
            notas: document.getElementById('pedido-notas').value.trim(),
            lineas: validas.map(l => {
                const p = productos.find(x => String(x.id) === String(l.productoId));
                return { productoId: p.id, nombre: p.nombre, sku: p.sku, cantidad: Math.floor(l.cantidad), costo: l.costo, recibida: 0 };
            }),
            recepciones: [],
            diferencias: []
        };

        fetch(window.KIOSCO_CONFIG.urlOperacion, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRFToken': window.KIOSCO_CONFIG.csrfToken },
            body: JSON.stringify({
                operacion: 'crear_pedido',
                numero: pedido.numero,
                proveedor: pedido.proveedor,
                estado: enviar ? 'enviado' : 'borrador',
                notas: pedido.notas,
                lineas: pedido.lineas
            })
        }).catch(() => { });
        pedidos.unshift(pedido);
        cerrarModalPedido();
        renderizarPedidos();

        if (enviar) enviarPedido(pedido.id);
        else mostrarToast(`Pedido ${pedido.numero} guardado como borrador`, 'success');
    }

    function armarMensajePedido(ped, prov) {
        const saludo = prov && prov.contacto ? `Hola ${prov.contacto}` : 'Hola';
        const items = ped.lineas.map(l => `• ${l.cantidad} x ${l.nombre}`).join('\n');
        const notas = ped.notas ? `Notas: ${ped.notas}\n\n` : '';
        return `${saludo}, te paso el pedido ${ped.numero} de Oeste Club:\n\n${items}\n\n${notas}Por favor confirmame disponibilidad y fecha de entrega. ¡Gracias!`;
    }

    function enviarPedido(id) {
        const ped = pedidos.find(p => p.id === id);
        if (!ped) return;
        const prov = obtenerProveedoresLista().find(p => p.nombre === ped.proveedor);
        const tel = (prov ? prov.telefono : '').replace(/[^0-9]/g, '');

        if (!tel) { mostrarToast('Este proveedor no tiene WhatsApp cargado', 'warning'); return; }
        if (ped.estado === 'borrador') {
            ped.estado = 'enviado';
            ped.fechaEnvio = new Date().toISOString();
            fetch(window.KIOSCO_CONFIG.urlOperacion, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-CSRFToken': window.KIOSCO_CONFIG.csrfToken },
                body: JSON.stringify({ operacion: 'cambiar_estado_pedido', numero: ped.numero, estado: 'enviado' })
            }).catch(() => { });
        }
        renderizarPedidos();
        window.open(`https://wa.me/${tel}?text=${encodeURIComponent(armarMensajePedido(ped, prov))}`, '_blank');
    }

    function cancelarPedido(id) {
        const ped = pedidos.find(p => p.id === id);
        if (!ped || !['borrador', 'enviado'].includes(ped.estado) || ped.recepciones.length) return;
        if (!confirm(`¿Cancelar el pedido ${ped.numero}?`)) return;
        ped.estado = 'cancelado';
        fetch(window.KIOSCO_CONFIG.urlOperacion, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRFToken': window.KIOSCO_CONFIG.csrfToken },
            body: JSON.stringify({ operacion: 'cambiar_estado_pedido', numero: ped.numero, estado: 'cancelado' })
        }).catch(() => { });
        cerrarModalPedidoDetalle();
        renderizarPedidos();
        mostrarToast(`Pedido ${ped.numero} cancelado`, 'info');
    }

    function cerrarPedidoConFaltantes(id) {
        const ped = pedidos.find(p => p.id === id);
        if (!ped || ped.estado !== 'parcial') return;
        const faltantes = ped.lineas.filter(l => l.recibida < l.cantidad).map(l => `${l.cantidad - l.recibida} un. de ${l.nombre}`);
        if (!confirm(`Vas a cerrar ${ped.numero} sin recibir: ${faltantes.join(', ')}. ¿Confirmás?`)) return;
        ped.estado = 'cerrado';
        fetch(window.KIOSCO_CONFIG.urlOperacion, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRFToken': window.KIOSCO_CONFIG.csrfToken },
            body: JSON.stringify({ operacion: 'cambiar_estado_pedido', numero: ped.numero, estado: 'cerrado', nota_extra: `Faltantes: ${faltantes.join(', ')}` })
        }).catch(() => { });
        ped.diferencias.push(`Cerrado con faltantes: ${faltantes.join(', ')}`);
        cerrarModalPedidoDetalle();
        renderizarPedidos();
        mostrarToast(`Pedido ${ped.numero} cerrado con faltantes`, 'warning');
    }

    function abrirModalPedidoDetalle(id) {
        const ped = pedidos.find(p => p.id === id);
        if (!ped) return;
        const est = ESTADOS_PEDIDO[ped.estado];
        const total = ped.lineas.reduce((s, l) => s + l.cantidad * l.costo, 0);
        const puedeEnviar = ['borrador', 'enviado', 'parcial'].includes(p.estado);
        const puedeRecibir = ['enviado', 'parcial'].includes(p.estado);
        const puedeCancelar = ['borrador', 'enviado'].includes(ped.estado) && !ped.recepciones.length;

        const filas = ped.lineas.map(l => {
            const pendiente = l.cantidad - l.recibida;
            const estadoLinea = pendiente > 0
                ? `<span class="text-amber-600 font-bold">Pendiente: ${pendiente}</span>`
                : `<span class="text-emerald-600 font-bold">Completo</span>`;
            return `<tr>
            <td class="py-2.5 px-3 font-bold text-slate-800">${escaparHtml(l.nombre)}</td>
            <td class="py-2.5 px-3 text-right font-mono-tech">${l.cantidad}</td>
            <td class="py-2.5 px-3 text-right font-mono-tech">${l.recibida}</td>
            <td class="py-2.5 px-3 text-right">${ped.estado === 'borrador' || ped.estado === 'cancelado' ? '—' : estadoLinea}</td>
            </tr>`;
        }).join('');

        const recepciones = ped.recepciones.length
            ? ped.recepciones.map(r => `
                <li class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div class="flex justify-between gap-2 font-mono-tech text-slate-500"><span>${formatearFechaHora(r.fecha)} • ${escaparHtml(r.usuario)}</span><span>${r.remito ? 'Remito ' + escaparHtml(r.remito) : 'Sin remito'}</span></div>
                <div class="mt-1 font-semibold text-slate-800">${r.items.map(it => `${it.cantidad} x ${escaparHtml(it.nombre)}`).join(' · ')}</div>
                </li>`).join('')
            : `<li class="text-xs text-slate-400 font-medium">Todavía no se registraron recepciones.</li>`;

        const diferencias = ped.diferencias.length
            ? `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
                <p class="font-black uppercase text-[10px] tracking-wide">Diferencias para revisar</p>
                ${ped.diferencias.map(d => `<p>• ${escaparHtml(d)}</p>`).join('')}
            </div>` : '';

        document.getElementById('pedido-detalle-contenido').innerHTML = `
            <div class="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
                <span class="px-2.5 py-1 rounded-lg border text-[10px] font-bold ${est.color}">${est.label}</span>
                <h3 class="text-lg font-black text-slate-900 mt-2">${ped.numero} • ${escaparHtml(ped.proveedor)}</h3>
                <p class="text-xs text-slate-500 font-mono-tech">${formatearFechaHora(ped.fecha)}${ped.notas ? ' • ' + escaparHtml(ped.notas) : ''}</p>
            </div>
            <button type="button" onclick="cerrarModalPedidoDetalle()" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center cursor-pointer"><i class="fa-solid fa-xmark"></i></button>
            </div>

            <div class="my-5 rounded-2xl border border-slate-200 overflow-x-auto">
            <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 text-[10px] font-mono-tech uppercase text-slate-500">
                <tr><th class="py-2.5 px-3">Producto</th><th class="py-2.5 px-3 text-right">Pedido</th><th class="py-2.5 px-3 text-right">Recibido</th><th class="py-2.5 px-3 text-right">Estado</th></tr>
                </thead>
                <tbody class="divide-y divide-slate-200/70">${filas}</tbody>
            </table>
            </div>

            <div class="flex justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono-tech mb-5">
            <span class="text-slate-500 font-semibold">Total estimado:</span><strong class="text-slate-900">${formatearPesos(total)}</strong>
            </div>

            ${diferencias}

            <h4 class="text-xs font-black text-slate-900 uppercase tracking-wide mt-5 mb-2">Recepciones registradas</h4>
            <ul class="space-y-2 mb-6">${recepciones}</ul>

            <div class="flex flex-wrap items-center justify-end gap-2 pt-4 border-t border-slate-200">
            ${puedeCancelar ? `<button type="button" onclick="cancelarPedido('${ped.id}')" class="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 font-bold text-xs transition cursor-pointer">Cancelar pedido</button>` : ''}
            ${ped.estado === 'parcial' ? `<button type="button" onclick="cerrarPedidoConFaltantes('${ped.id}')" class="px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-xs transition cursor-pointer">Cerrar con faltantes</button>` : ''}
            ${puedeEnviar ? `<button type="button" onclick="enviarPedido('${ped.id}')" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer flex items-center gap-2"><i class="fa-brands fa-whatsapp"></i> ${ped.estado === 'borrador' ? 'Enviar' : 'Reenviar'}</button>` : ''}
            </div>`;

        const modal = document.getElementById('modal-pedido-detalle');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    function cerrarModalPedidoDetalle() {
        const modal = document.getElementById('modal-pedido-detalle');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }


    function abrirModalAjuste(id) {
        const p = productos.find(item => String(item.id) === String(id));
        if (!p) return;
        document.getElementById('ajuste-prod-id').value = p.id;
        document.getElementById('ajuste-prod-nombre').textContent = `${p.nombre} • SKU ${p.sku}`;
        document.getElementById('ajuste-stock-actual').textContent = `${p.stock} unidades`;
        document.getElementById('ajuste-tipo').value = 'devolucion';
        document.getElementById('ajuste-cantidad').value = '';
        document.getElementById('ajuste-motivo').value = '';
        actualizarPreviewAjuste();

        const modal = document.getElementById('modal-ajuste');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    function cerrarModalAjuste() {
        const modal = document.getElementById('modal-ajuste');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }

    function actualizarPreviewAjuste() {
        const p = productos.find(item => String(item.id) === document.getElementById('ajuste-prod-id').value);
        if (!p) return;
        const signo = TIPOS_MOVIMIENTO[document.getElementById('ajuste-tipo').value].signo;
        const cant = parseInt(document.getElementById('ajuste-cantidad').value, 10) || 0;
        const resultado = p.stock + (signo * cant);
        const el = document.getElementById('ajuste-stock-resultante');
        el.textContent = `${resultado} unidades`;
        el.className = 'font-bold ' + (resultado < 0 ? 'text-rose-600' : (resultado < p.minStock ? 'text-amber-600' : 'text-emerald-600'));
    }

    function guardarAjusteStock(e) {
        e.preventDefault();
        const id = document.getElementById('ajuste-prod-id').value;
        const tipo = document.getElementById('ajuste-tipo').value;
        const cant = parseInt(document.getElementById('ajuste-cantidad').value, 10);
        const motivo = document.getElementById('ajuste-motivo').value.trim();

        if (!cant || cant <= 0) { mostrarToast('Ingresá una cantidad mayor a 0', 'warning'); return; }

        const r = registrarMovimiento(id, tipo, cant, motivo);
        fetch(window.KIOSCO_CONFIG.urlOperacion, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRFToken': window.KIOSCO_CONFIG.csrfToken },
            body: JSON.stringify({ operacion: 'ajuste', producto_id: id, tipo: tipo, cantidad: cant, motivo: motivo })
        }).catch(() => { });
        if (!r.ok) { mostrarToast(r.error, 'danger'); return; }

        const p = productos.find(item => String(item.id) === String(id));
        if (document.getElementById('prod-id').value === String(id)) {
            document.getElementById('prod-stock').value = p.stock;
        }
        cerrarModalAjuste();
        renderizarInventario();
        renderizarMovimientos();
        mostrarToast(`Stock ajustado: ${p.stock} unidades`, 'success');
    }

    // =========================================================================
    // CONMUTADOR PRINCIPAL (4 PESTAÑAS)
    // =========================================================================
    function switchKioskTab(tab) {
        activeKioskTab = tab;

        const headerTitle = document.getElementById('header-main-title');
        const headerSubtitle = document.getElementById('header-main-subtitle');
        const mainActionBtn = document.getElementById('mainActionBtn');
        const mainActionBtnLabel = document.getElementById('mainActionBtnLabel');
        const searchInput = document.getElementById('search-input');

        const subTabs = {
            'products': document.getElementById('subTabProductos'),
            'providers': document.getElementById('subTabProveedores'),
            'movements': document.getElementById('subTabMovimientos'),
            'orders': document.getElementById('subTabPedidos'),
            'notifications': document.getElementById('subTabNotificaciones')
        };

        const sections = {
            'products': { wrapper: document.getElementById('section-products-wrapper'), filters: document.getElementById('filters-products-bar') },
            'providers': { wrapper: document.getElementById('viewProviders'), filters: document.getElementById('filters-providers-bar') },
            'movements': { wrapper: document.getElementById('viewMovements'), filters: document.getElementById('filters-movements-bar') },
            'orders': { wrapper: document.getElementById('viewOrders'), filters: document.getElementById('filters-orders-bar') },
            'notifications': { wrapper: document.getElementById('viewNotifications'), filters: null }
        };

        const activeTabClass = 'px-4 py-2 rounded-xl bg-emerald-600 text-white font-extrabold text-xs transition flex items-center gap-2 shadow-xs cursor-pointer';
        const inactiveTabClass = 'px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 font-bold text-xs transition flex items-center gap-2 cursor-pointer';

        Object.keys(subTabs).forEach(key => {
            if (subTabs[key]) subTabs[key].className = inactiveTabClass;
            if (sections[key] && sections[key].wrapper) {
                sections[key].wrapper.classList.add('hidden');
                sections[key].wrapper.classList.remove('flex');
            }
            if (sections[key] && sections[key].filters) {
                sections[key].filters.classList.add('hidden');
                sections[key].filters.classList.remove('flex');
            }
        });

        if (subTabs[tab]) subTabs[tab].className = activeTabClass;

        const btnGrid = document.getElementById('btn-vista-grid');
        const btnTable = document.getElementById('btn-vista-table');

        if (tab === 'providers') {
            headerTitle.textContent = 'Proveedores del Kiosco';
            headerSubtitle.textContent = 'Gestioná los proveedores y distribuidores oficiales';
            mainActionBtnLabel.textContent = 'Nuevo Proveedor';
            mainActionBtn.classList.remove('hidden');
            if (searchInput) { searchInput.placeholder = 'Buscar por nombre, CUIT, contacto o mail...'; searchInput.disabled = false; }
            sections.providers.wrapper.classList.remove('hidden');
            sections.providers.wrapper.classList.add('flex');
            sections.providers.filters.classList.remove('hidden');
            sections.providers.filters.classList.add('flex');
            if (vistaActual === 'grid') { btnGrid.className = activeTabClass; btnTable.className = inactiveTabClass; }
            else { btnTable.className = activeTabClass; btnGrid.className = inactiveTabClass; }
            sincronizarVistaProveedores();
            filterSuppliers();
        } else if (tab === 'movements') {
            headerTitle.textContent = 'Auditoría y Movimientos';
            headerSubtitle.textContent = 'Registro global de cambios de stock en el kiosco';
            mainActionBtn.classList.add('hidden');
            if (searchInput) { searchInput.placeholder = 'Buscar movimiento por producto, SKU o motivo...'; searchInput.disabled = false; }
            sections.movements.wrapper.classList.remove('hidden');
            sections.movements.wrapper.classList.add('flex');
            sections.movements.filters.classList.remove('hidden');
            sections.movements.filters.classList.add('flex');
            btnTable.className = activeTabClass;
            btnGrid.className = inactiveTabClass + ' opacity-50 cursor-not-allowed pointer-events-none';
            renderizarMovimientos();
        } else if (tab === 'orders') {
            headerTitle.textContent = 'Pedidos a Proveedores';
            headerSubtitle.textContent = 'Pedí mercadería, enviá el pedido por WhatsApp y controlá lo recibido';
            mainActionBtnLabel.textContent = 'Nuevo Pedido';
            mainActionBtn.classList.remove('hidden');
            if (searchInput) { searchInput.placeholder = 'Buscar por N° pedido, proveedor o notas...'; searchInput.disabled = false; }
            sections.orders.wrapper.classList.remove('hidden');
            sections.orders.wrapper.classList.add('flex');
            sections.orders.filters.classList.remove('hidden');
            sections.orders.filters.classList.add('flex');
            btnTable.className = activeTabClass;
            btnGrid.className = inactiveTabClass + ' opacity-50 cursor-not-allowed pointer-events-none';
            renderizarPedidos();
        } else if (tab === 'notifications') {
            headerTitle.textContent = 'Avisos de Recepción';
            headerSubtitle.textContent = 'Notificaciones de reposición, heladeras y mermas enviadas desde mostrador';
            mainActionBtn.classList.add('hidden');
            if (searchInput) { searchInput.placeholder = 'Buscar en avisos de recepción...'; searchInput.disabled = false; }
            sections.notifications.wrapper.classList.remove('hidden');
            sections.notifications.wrapper.classList.add('flex');
            btnTable.className = activeTabClass;
            btnGrid.className = inactiveTabClass + ' opacity-50 cursor-not-allowed pointer-events-none';
            renderizarNotificacionesKiosco();
        } else {
            headerTitle.textContent = 'Gestión de Inventario';
            headerSubtitle.textContent = 'Control de stock y costo de los productos del kiosco';
            mainActionBtnLabel.textContent = 'Nuevo Producto';
            mainActionBtn.classList.remove('hidden');
            if (searchInput) { searchInput.placeholder = 'Buscar producto, SKU, código EAN, categoría o proveedor...'; searchInput.disabled = false; }
            sections.products.filters.classList.remove('hidden');
            sections.products.filters.classList.add('flex');
            sections.products.wrapper.classList.remove('hidden');
            if (vistaActual === 'grid') { btnGrid.className = activeTabClass; btnTable.className = inactiveTabClass; }
            else { btnTable.className = activeTabClass; btnGrid.className = inactiveTabClass; }
            renderizarInventario();
        }
    }

    function renderizarNotificacionesKiosco() {
        const tbody = document.getElementById('notificaciones-kiosco-tbody');
        if (!tbody) return;

        const pendientes = notificacionesKiosco.filter(n => !n.leida).length;
        const counterEl = document.getElementById('tabNotifCounter');
        if (counterEl) counterEl.textContent = pendientes > 0 ? `Avisos (${pendientes})` : 'Avisos';

        const q = (document.getElementById('search-input')?.value || '').trim().toLowerCase();
        const lista = notificacionesKiosco.filter(n => !q || n.mensaje.toLowerCase().includes(q) || n.producto.toLowerCase().includes(q) || n.tipo.toLowerCase().includes(q));

        if (!lista.length) {
            tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-slate-400 font-medium text-xs">No hay avisos de recepción para mostrar.</td></tr>`;
            return;
        }

        const prioBadge = {
            'Normal': 'bg-slate-100 text-slate-700 border-slate-200',
            'Alta': 'bg-amber-50 text-amber-800 border-amber-200',
            'Urgente': 'bg-rose-50 text-rose-700 border-rose-200'
        };

        tbody.innerHTML = lista.map(n => `
            <tr class="hover:bg-slate-50/90 transition ${n.leida ? 'opacity-70' : 'bg-emerald-50/20'}">
            <td class="py-3.5 px-5 font-mono-tech whitespace-nowrap text-slate-500">${n.fecha}</td>
            <td class="py-3.5 px-4 font-bold text-slate-900">${escaparHtml(n.tipo)}</td>
            <td class="py-3.5 px-4 font-semibold text-slate-700">${escaparHtml(n.producto)}</td>
            <td class="py-3.5 px-4 text-slate-600 max-w-[300px]">${escaparHtml(n.mensaje)}</td>
            <td class="py-3.5 px-4 text-center"><span class="px-2.5 py-1 rounded-full border text-[10px] font-bold ${prioBadge[n.prioridad] || ''}">${n.prioridad}</span></td>
            <td class="py-3.5 px-4 text-center">
                ${n.leida
                ? '<span class="inline-flex items-center gap-1 text-emerald-600 font-bold text-xs"><i class="fa-solid fa-check-double"></i> Leída</span>'
                : '<span class="inline-flex items-center gap-1 text-amber-600 font-bold text-xs"><i class="fa-regular fa-clock"></i> Pendiente</span>'}
            </td>
            <td class="py-3.5 px-5 text-right">
                ${n.leida
                ? '<span class="text-slate-400 text-xs">—</span>'
                : `<button type="button" onclick="marcarNotificacionKioscoLeida(${n.id})" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer shadow-2xs">Marcar leída</button>`}
            </td>
            </tr>`).join('');
    }

    function marcarNotificacionKioscoLeida(id) {
        const n = notificacionesKiosco.find(x => x.id === id);
        if (n) n.leida = true;
        fetch(window.KIOSCO_CONFIG.urlOperacion, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRFToken': window.KIOSCO_CONFIG.csrfToken },
            body: JSON.stringify({ operacion: 'marcar_notificacion_leida', id: id })
        }).catch(() => { });
        renderizarNotificacionesKiosco();
        mostrarToast('Aviso marcado como leído', 'success');
    }

    function marcarTodasNotificacionesKioscoLeidas() {
        notificacionesKiosco.forEach(n => n.leida = true);
        fetch(window.KIOSCO_CONFIG.urlOperacion, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRFToken': window.KIOSCO_CONFIG.csrfToken },
            body: JSON.stringify({ operacion: 'marcar_notificacion_leida', todas: true })
        }).catch(() => { });
        renderizarNotificacionesKiosco();
        mostrarToast('Todos los avisos fueron marcados como leídos', 'success');
    }

    function accionPrincipalHeader() {
        if (activeKioskTab === 'providers') openSupplierModal();
        else if (activeKioskTab === 'products') abrirModalKioscoCrear();
        else if (activeKioskTab === 'orders') abrirModalPedido();
    }

    function manejarBusquedaUnificada(valor) {
        const btnClear = document.getElementById('btn-clear-search');
        if ((valor || '').trim().length > 0) btnClear.classList.remove('hidden');
        else btnClear.classList.add('hidden');

        if (activeKioskTab === 'providers') filterSuppliers();
        else if (activeKioskTab === 'movements') renderizarMovimientos();
        else if (activeKioskTab === 'orders') renderizarPedidos();
        else renderizarInventario();
    }





    // =========================================================================
    // RENDERIZADO PRODUCTOS
    // =========================================================================
    function formatearPesos(monto) { return '$ ' + Number(monto || 0).toLocaleString('es-AR', { maximumFractionDigits: 0 }); }
    function calcularMargen(venta, costo) { return (!costo || costo <= 0) ? '0.0' : (((venta - costo) / costo) * 100).toFixed(1); }

    function obtenerConfigCategoria(categoriaKey) {
        const key = (categoriaKey || '').toLowerCase();
        const mapa = {
            'suplementos': { icono: '💊', nombre: 'Suplementos', label: 'SUPLEMENTACIÓN', badgeBg: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
            'snacks': { icono: '🍫', nombre: 'Snacks', label: 'SNACKS & BARRAS', badgeBg: 'bg-purple-50 border-purple-200 text-purple-700' },
            'bebidas': { icono: '🥤', nombre: 'Bebidas', label: 'HIDRATACIÓN', badgeBg: 'bg-sky-50 border-sky-200 text-sky-700' },
            'lacteos': { icono: '🥛', nombre: 'Lácteos', label: 'LÁCTEOS & YOGURES', badgeBg: 'bg-blue-50 border-blue-200 text-blue-700' },
            'accesorios': { icono: '🧤', nombre: 'Accesorios', label: 'ACCESORIOS GYM', badgeBg: 'bg-amber-50 border-amber-200 text-amber-800' }
        };
        return mapa[key] || { icono: '📦', nombre: 'General', label: key.toUpperCase(), badgeBg: 'bg-slate-100 border-slate-200 text-slate-700' };
    }

    function renderizarInventario() {
        const busqueda = (document.getElementById('search-input')?.value || '').trim().toLowerCase();
        const estadoFiltro = document.getElementById('filter-estado')?.value || 'TODOS';
        const proveedorFiltro = document.getElementById('filter-proveedor')?.value || 'TODOS';
        const orden = document.getElementById('sort-by')?.value || 'recientes';

        let listaFiltrada = productos.filter(p => {
            const coincideTexto = p.nombre.toLowerCase().includes(busqueda) || p.sku.toLowerCase().includes(busqueda) || (p.descripcion || '').toLowerCase().includes(busqueda) || p.proveedor.toLowerCase().includes(busqueda);
            const coincideCat = (filtroCategoriaActual === 'TODOS') || (p.categoria === filtroCategoriaActual);
            const coincideProv = (proveedorFiltro === 'TODOS') || (p.proveedor === proveedorFiltro);

            let coincideEstado = true;
            if (estadoFiltro === 'OK') coincideEstado = p.activo && p.stock >= p.minStock;
            if (estadoFiltro === 'CRITICO') coincideEstado = p.activo && p.stock > 0 && p.stock < p.minStock;
            if (estadoFiltro === 'AGOTADO') coincideEstado = p.stock === 0;
            if (estadoFiltro === 'INACTIVO') coincideEstado = !p.activo;

            return coincideTexto && coincideCat && coincideProv && coincideEstado;
        });

        listaFiltrada.sort((a, b) => {
            if (orden === 'mas_vendidos') return (b.ventasMes || 0) - (a.ventasMes || 0);
            if (orden === 'menos_vendidos') return (a.ventasMes || 0) - (b.ventasMes || 0);
            if (orden === 'stock_asc') return a.stock - b.stock;
            if (orden === 'margen_desc') return parseFloat(calcularMargen(b.venta, b.costo)) - parseFloat(calcularMargen(a.venta, a.costo));
            if (orden === 'precio_desc') return b.venta - a.venta;
            if (orden === 'precio_asc') return a.venta - b.venta;
            if (orden === 'nombre_asc') return a.nombre.localeCompare(b.nombre);
            return 0;
        });

        const tabCounter = document.getElementById('tabProductCounter');
        if (tabCounter) tabCounter.textContent = `Productos (${productos.length})`;
        const emptyState = document.getElementById('empty-state');
        const gridContainer = document.getElementById('vista-grid-container');
        const tableContainer = document.getElementById('vista-table-container');

        if (listaFiltrada.length === 0) {
            if (emptyState) emptyState.classList.remove('hidden');
            if (gridContainer) gridContainer.classList.add('hidden');
            if (tableContainer) tableContainer.classList.add('hidden');
        } else {
            if (emptyState) emptyState.classList.add('hidden');
            if (vistaActual === 'grid') {
                if (gridContainer) gridContainer.classList.remove('hidden');
                if (tableContainer) tableContainer.classList.add('hidden');
            } else {
                if (gridContainer) gridContainer.classList.add('hidden');
                if (tableContainer) tableContainer.classList.remove('hidden');
            }
        }

        const gridEl = document.getElementById('productos-grid');
        if (gridEl) gridEl.innerHTML = listaFiltrada.map(p => crearHtmlTarjetaV3(p)).join('');
        const tableBody = document.getElementById('productos-table-body');
        if (tableBody) tableBody.innerHTML = listaFiltrada.map(p => crearHtmlFilaTabla(p)).join('');
        actualizarKPIs();
    }

    function crearHtmlTarjetaV3(p) {
        const margen = calcularMargen(p.venta, p.costo);
        const catInfo = obtenerConfigCategoria(p.categoria);
        const esCritico = p.stock < p.minStock;

        // 1. Píldora SUPERIOR DERECHA sobre la foto: cambia de color según el stock (Verde con tilde / Rojo con exclamación)
        const badgeStockSuperior = !p.activo
            ? `<span class="absolute top-3.5 right-3.5 z-10 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-200/95 backdrop-blur-xs text-slate-800 text-xs font-bold shadow-md">
                <span class="w-5 h-5 rounded-full bg-slate-600 text-white flex items-center justify-center text-[10px]"><i class="fa-solid fa-pause"></i></span>
                <span>Inactivo (${p.stock} un.)</span>
            </span>`
            : esCritico
                ? `<span class="absolute top-3.5 right-3.5 z-10 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-100/95 backdrop-blur-xs border border-rose-200 text-rose-950 text-xs font-bold shadow-md">
                <span class="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center text-[11px]"><i class="fa-solid fa-exclamation"></i></span>
                <span>Stock: <strong class="font-extrabold">${p.stock} un.</strong></span>
                </span>`
                : `<span class="absolute top-3.5 right-3.5 z-10 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/95 backdrop-blur-xs border border-emerald-200 text-slate-900 text-xs font-bold shadow-md">
                <span class="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px]"><i class="fa-solid fa-check"></i></span>
                <span>Stock: <strong class="font-extrabold">${p.stock} un.</strong></span>
                </span>`;

        const hoverBordeClase = esCritico
            ? 'hover:border-rose-500 hover:ring-2 hover:ring-rose-500'
            : 'hover:border-emerald-500 hover:ring-2 hover:ring-emerald-500';

        return `
            <article class="bg-white border border-slate-300 ${hoverBordeClase} rounded-[28px] p-5 shadow-[0_4px_20px_rgba(15,23,42,0.08)] hover:shadow-xl transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1 ${!p.activo ? 'opacity-70' : ''}">
            <!-- Imagen fotográfica completa de borde a borde como en la propuesta -->
                <div class="relative w-full h-56 rounded-2xl bg-slate-100 overflow-hidden">
                <button type="button" onclick="abrirModalDetalle('${p.id}')" class="absolute top-3.5 left-3.5 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-slate-700 hover:text-slate-950 flex items-center justify-center transition shadow-md cursor-pointer z-10" title="Ficha Técnica Completa">
                    <i class="fa-solid fa-ellipsis text-sm"></i>
                </button>
                ${badgeStockSuperior}
                <img src="${p.imagen}" alt="${p.nombre}" onerror="this.src='${FALLBACK_IMAGES[p.categoria] || FALLBACK_IMAGES['suplementos']}'" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>

                <!-- Categoría en cápsula + SKU a la derecha -->
                <div class="mt-4 space-y-2">
                <div class="flex items-center justify-between gap-2">
                    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-extrabold uppercase tracking-wide ${catInfo.badgeBg}">
                    <i class="fa-solid fa-dumbbell text-[10px]"></i>
                    <span>${catInfo.label}</span>
                    </span>
                    <span class="text-xs text-slate-500 font-semibold tracking-wide">SKU: ${p.sku}</span>
                </div>

                <!-- Nombre del Producto y Proveedor -->
                <h3 class="text-xl font-extrabold text-slate-900 pt-0.5 leading-snug line-clamp-1" title="${p.nombre}">${p.nombre}</h3>
                <p class="text-sm text-slate-600 flex items-center gap-2">
                    <i class="fa-solid fa-city text-emerald-600 text-xs"></i>
                    <span class="truncate">Proveedor: <strong class="text-slate-800 font-semibold">${p.proveedor}</strong></span>
                </p>
                </div>

                <!-- Bloque Financiero (P. Venta | P. Costo | Margen) -->
                <div class="mt-4 p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 grid grid-cols-3 gap-2 text-center items-center">
                <div class="pr-2">
                    <span class="text-[11px] text-slate-800 uppercase font-extrabold block tracking-wider mb-1">P. VENTA</span>
                    <span class="text-xl font-extrabold text-emerald-700 block whitespace-nowrap">${formatearPesos(p.venta)}</span>
                </div>
                <div class="border-x border-slate-200/90 px-2">
                    <span class="text-[11px] text-slate-800 uppercase font-extrabold block tracking-wider mb-1">P. COSTO</span>
                    <span class="text-base font-bold text-slate-800 block whitespace-nowrap">${formatearPesos(p.costo)}</span>
                </div>
                <div class="pl-2">
                    <span class="text-[11px] text-slate-800 uppercase font-extrabold block tracking-wider mb-1">MARGEN</span>
                    <span class="inline-block px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-100/90 text-emerald-800 whitespace-nowrap">+${margen}%</span>
                </div>
                </div>
            </div>

            <!-- Pie de tarjeta: Stock en color NEGRO NEUTRO fijo + 3 botones de acción -->
            <div class="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <div class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 border border-slate-200/80 text-xs">
                <i class="fa-solid fa-cube text-slate-900 text-sm"></i>
                <span class="font-medium text-slate-800 whitespace-nowrap">Stock: <strong class="font-black text-slate-950">${p.stock} un.</strong></span>
                </div>

                <div class="flex items-center gap-2">
                <button type="button" onclick="abrirModalDetalle('${p.id}')" class="w-10 h-10 rounded-full bg-slate-200/75 hover:bg-slate-300 text-slate-700 hover:text-slate-950 flex items-center justify-center transition cursor-pointer" title="Ver Detalle">
                    <i class="fa-regular fa-eye text-sm"></i>
                </button>
                <button type="button" onclick="abrirModalKioscoEditar('${p.id}')" class="w-10 h-10 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white flex items-center justify-center transition cursor-pointer shadow-xs" title="Editar Producto">
                    <i class="fa-solid fa-pen text-sm"></i>
                </button>
                <button type="button" onclick="solicitarEliminarProducto('${p.id}')" class="w-10 h-10 rounded-xl bg-rose-100/90 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200/70 flex items-center justify-center transition cursor-pointer" title="Eliminar / Desactivar Producto">
                    <i class="fa-regular fa-trash-can text-sm"></i>
                </button>
                </div>
            </div>
            </article>
        `;
    }

    function crearHtmlFilaTabla(p) {
        const margen = calcularMargen(p.venta, p.costo);
        const catInfo = obtenerConfigCategoria(p.categoria);
        const esCritico = p.stock < p.minStock;
        return `
            <tr class="hover:bg-slate-50/90 transition">
            <td class="py-3.5 px-5"><div class="flex items-center gap-3"><img src="${p.imagen}" alt="${p.nombre}" onerror="this.src='https://placehold.co/100x100/f8fafc/059669?text=OFC'" class="w-11 h-11 rounded-xl object-contain bg-slate-50 p-1 border border-slate-200" /><div><p class="font-extrabold text-slate-900 text-sm">${p.nombre}</p><span class="font-mono-tech text-[11px] text-slate-400 font-semibold">SKU: ${p.sku}</span></div></div></td>
            <td class="py-3.5 px-4"><span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-mono-tech font-bold ${catInfo.badgeBg}">${catInfo.icono} ${catInfo.nombre}</span></td>
            <td class="py-3.5 px-4"><span class="text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200/80 inline-block truncate max-w-[180px]" title="${p.proveedor}"><i class="fa-solid fa-truck-ramp-box text-emerald-600 mr-1.5 text-[10px]"></i>${p.proveedor}</span></td>
            <td class="py-3.5 px-4 text-center font-mono-tech"><span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold text-xs">${p.ventasMes || 0} u.</span></td>
            <td class="py-3.5 px-4 text-right font-mono-tech font-black text-emerald-600 text-sm whitespace-nowrap">${formatearPesos(p.venta)}</td>
            <td class="py-3.5 px-4 text-right font-mono-tech font-semibold text-slate-600 whitespace-nowrap">${formatearPesos(p.costo)}</td>
            <td class="py-3.5 px-4 text-center font-mono-tech"><span class="px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200">+${margen}%</span></td>
            <td class="py-3.5 px-4 text-center font-mono-tech"><span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border font-bold ${esCritico ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-slate-200 bg-slate-50 text-slate-900'}">${p.stock} un.</span></td>
            <td class="py-3.5 px-5 text-right">
                <div class="inline-flex items-center gap-1.5">
                <button type="button" onclick="abrirModalDetalle('${p.id}')" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer" title="Ver"><i class="fa-regular fa-eye text-xs"></i></button>
                <button type="button" onclick="abrirModalKioscoEditar('${p.id}')" class="w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center cursor-pointer" title="Editar"><i class="fa-solid fa-pen text-xs"></i></button>
                <button type="button" onclick="solicitarEliminarProducto('${p.id}')" class="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 flex items-center justify-center cursor-pointer" title="Eliminar"><i class="fa-regular fa-trash-can text-xs"></i></button>
                </div>
            </td>
            </tr>`;
    }

    function actualizarKPIs() {
        let totalUnidades = 0, valorVentaTotal = 0, valorCostoTotal = 0, sumaMargenes = 0, criticosCount = 0;
        const activosCount = productos.filter(p => p.activo).length;

        productos.forEach(p => {
            if (p.activo) {
                totalUnidades += p.stock;
                valorVentaTotal += (p.venta * p.stock);
                valorCostoTotal += (p.costo * p.stock);
            }
            sumaMargenes += parseFloat(calcularMargen(p.venta, p.costo));
            if (p.stock < p.minStock) criticosCount++;
        });
        const margenPromedio = productos.length > 0 ? (sumaMargenes / productos.length).toFixed(1) : '0.0';

        document.getElementById('kpi-total-productos').textContent = productos.length;
        document.getElementById('kpi-productos-activos').textContent = activosCount;
        document.getElementById('kpi-total-unidades').textContent = `${totalUnidades} unidades físicas en salón`;
        document.getElementById('kpi-valorizacion-stock').textContent = formatearPesos(valorVentaTotal);
        document.getElementById('kpi-valor-costo').textContent = `Costo inmovilizado: ${formatearPesos(valorCostoTotal)}`;
        document.getElementById('kpi-margen-promedio').textContent = `+${margenPromedio}%`;
        document.getElementById('kpi-ganancia-neta').textContent = `Ganancia proyectada: ${formatearPesos(valorVentaTotal - valorCostoTotal)}`;
        document.getElementById('kpi-stock-critico').textContent = criticosCount;
    }

    // =========================================================================
    // PROVEEDORES
    // =========================================================================
    function filterSuppliers() {
        const query = (document.getElementById('search-input')?.value || '').toLowerCase().trim();
        const deliveryFilter = (document.getElementById('filterDeliverySelect')?.value || '').toLowerCase().trim();
        const categoryFilter = (document.getElementById('filterSupplierCategory')?.value || '').toLowerCase().trim();
        const stateFilter = (document.getElementById('filterSupplierState')?.value || '').toLowerCase().trim();
        const sortBy = document.getElementById('sortSuppliersBy')?.value || 'default';
        const grid = document.getElementById('suppliers-grid-container');
        if (!grid) return;
        const cards = Array.from(grid.querySelectorAll('.supplier-card'));

        cards.forEach(card => {
            const nameText = (card.getAttribute('data-name') || '').toLowerCase();
            const catKeys = (card.getAttribute('data-cat-keys') || '').toLowerCase();
            const deliveryText = (card.getAttribute('data-delivery') || '').toLowerCase();
            const isActive = card.getAttribute('data-active') === 'true';

            const matchesSearch = query === '' || nameText.includes(query);
            const matchesDelivery = deliveryFilter === '' || deliveryText.includes(deliveryFilter);
            const matchesCategory = categoryFilter === '' || catKeys.includes(categoryFilter) || nameText.includes(categoryFilter);

            let matchesState = true;
            if (stateFilter === 'activo') matchesState = isActive;
            if (stateFilter === 'inactivo') matchesState = !isActive;

            card.style.display = (matchesSearch && matchesDelivery && matchesCategory && matchesState) ? 'flex' : 'none';
        });

        if (sortBy !== 'default') {
            const sortedCards = [...cards].sort((a, b) => {
                const prodA = parseInt(a.getAttribute('data-products') || '0', 10);
                const prodB = parseInt(b.getAttribute('data-products') || '0', 10);
                if (sortBy === 'volume_desc') return prodB - prodA;
                if (sortBy === 'volume_asc') return prodA - prodB;
                if (sortBy === 'name_asc') return (a.getAttribute('data-title') || '').localeCompare(b.getAttribute('data-title') || '');
                return 0;
            });
            sortedCards.forEach(c => grid.appendChild(c));
        }
        const countEl = document.getElementById('tabProviderCounter');
        if (countEl) countEl.textContent = `Proveedores (${cards.filter(c => c.style.display !== 'none').length})`;
        renderSuppliersTable();
    }

    function renderSuppliersTable() {
        const tbody = document.getElementById('suppliers-table-body');
        if (!tbody) return;
        const cards = Array.from(document.querySelectorAll('#suppliers-grid-container .supplier-card')).filter(c => c.style.display !== 'none');

        tbody.innerHTML = cards.map(c => {
            const title = c.getAttribute('data-title') || '', cuit = c.getAttribute('data-cuit') || '';
            const contact = c.getAttribute('data-contact') || '', email = c.getAttribute('data-email') || '';
            const phone = c.getAttribute('data-phone') || '', categories = c.getAttribute('data-categories') || '';
            const productsCount = c.getAttribute('data-products') || '0';
            const deliveryClean = (c.querySelector('.fa-truck')?.nextElementSibling?.textContent || '').replace('Entrega: ', '');
            const safeTitle = title.replace(/'/g, "\\'");
            return `
            <tr class="hover:bg-slate-50/90 transition">
                <td class="py-3.5 px-5"><p class="font-extrabold text-slate-900 text-sm">${title}</p></td>
                <td class="py-3.5 px-4 font-mono-tech text-xs text-slate-600 font-semibold whitespace-nowrap">${cuit}</td>
                <td class="py-3.5 px-4"><span class="font-bold text-slate-800">${contact}</span></td>
                <td class="py-3.5 px-4"><a href="mailto:${email}" class="text-slate-600 hover:text-emerald-600 font-medium underline decoration-slate-300 underline-offset-2">${email}</a></td>
                <td class="py-3.5 px-4 whitespace-nowrap"><a href="https://wa.me/${phone.replace(/[^0-9]/g, '')}" target="_blank" class="inline-flex items-center gap-1.5 text-emerald-600 font-extrabold hover:underline text-xs"><i class="fa-brands fa-whatsapp text-sm"></i> ${phone}</a></td>
                <td class="py-3.5 px-4"><span class="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-100 inline-block">${categories}</span></td>
                <td class="py-3.5 px-4 text-center font-mono-tech font-bold text-slate-800 whitespace-nowrap">${productsCount} prod.</td>
                <td class="py-3.5 px-4 text-center whitespace-nowrap"><span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold text-xs">${deliveryClean}</span></td>
                <td class="py-3.5 px-5 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1.5">
                    <button type="button" onclick="abrirModalDetalleProveedor('${cuit}')" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer transition" title="Ver Detalle"><i class="fa-regular fa-eye text-xs"></i></button>
                    <button type="button" onclick="editSupplier('${safeTitle}', '${cuit}', '${contact}', '${phone}', '${deliveryClean}', '${email}')" class="w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center cursor-pointer transition" title="Editar"><i class="fa-solid fa-pen text-xs"></i></button>
                    <button type="button" onclick="solicitarEliminarProveedor('${cuit}')" class="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 flex items-center justify-center cursor-pointer transition" title="Eliminar"><i class="fa-regular fa-trash-can text-xs"></i></button>
                </div>
                </td>
            </tr>`;
        }).join('');
    }

    function resetSupplierFilters() {
        document.getElementById('search-input').value = '';
        document.getElementById('btn-clear-search').classList.add('hidden');
        document.getElementById('filterDeliverySelect').value = '';
        document.getElementById('filterSupplierCategory').value = '';
        document.getElementById('sortSuppliersBy').value = 'default';
        filterSuppliers();
        mostrarToast('Filtros de proveedores restablecidos', 'info');
    }

    function sincronizarVistaProveedores() {
        const grid = document.getElementById('suppliers-grid-container');
        const table = document.getElementById('suppliers-table-container');
        if (vistaActual === 'grid') {
            if (grid) grid.classList.remove('hidden');
            if (table) table.classList.add('hidden');
        } else {
            if (grid) grid.classList.add('hidden');
            if (table) table.classList.remove('hidden');
            renderSuppliersTable();
        }
    }

    // MODALES PROVEEDOR
    let editingSupplierCard = null;
    function openSupplierModal() {
        editingSupplierCard = null;
        document.getElementById('modalSupplierTitle').innerText = 'Nuevo Proveedor';
        document.getElementById('supplierForm').reset();
        const modal = document.getElementById('supplierModal');
        modal.classList.remove('hidden'); modal.classList.add('flex');
    }
    function closeSupplierModal() { document.getElementById('supplierModal').classList.add('hidden'); document.getElementById('supplierModal').classList.remove('flex'); }

    function editSupplier(name, cuit, contact, phone, days, email = '') {
        const cards = Array.from(document.querySelectorAll('.supplier-card'));
        editingSupplierCard = cards.find(c => c.getAttribute('data-cuit') === cuit || c.getAttribute('data-title') === name) || null;
        document.getElementById('modalSupplierTitle').innerText = 'Editar Proveedor';
        document.getElementById('inputSupplierName').value = name;
        document.getElementById('inputSupplierCuit').value = cuit;
        document.getElementById('inputSupplierContact').value = contact;
        document.getElementById('inputSupplierPhone').value = phone;
        document.getElementById('inputSupplierDays').value = days;
        document.getElementById('inputSupplierEmail').value = email || (editingSupplierCard ? editingSupplierCard.getAttribute('data-email') : '');
        const modal = document.getElementById('supplierModal');
        modal.classList.remove('hidden'); modal.classList.add('flex');
    }

    function abrirModalDetalleProveedor(cuit) {
        const card = Array.from(document.querySelectorAll('.supplier-card')).find(c => c.getAttribute('data-cuit') === cuit);
        if (!card) return;
        const title = card.getAttribute('data-title') || '', contact = card.getAttribute('data-contact') || '';
        const email = card.getAttribute('data-email') || '', phone = card.getAttribute('data-phone') || '';
        const categories = card.getAttribute('data-categories') || '', productsCount = card.getAttribute('data-products') || '0';
        const delivery = (card.querySelector('.fa-truck')?.nextElementSibling?.textContent || '').replace('Entrega: ', '');
        const safeTitle = title.replace(/'/g, "\\'");

        const productosAsociados = productos.filter(p => p.proveedor.toLowerCase() === title.toLowerCase());
        const listaProdHtml = productosAsociados.length > 0
            ? productosAsociados.map(p => `<li class="flex items-center justify-between py-1.5 px-3 rounded-lg bg-white border border-slate-200 text-xs"><span class="font-bold text-slate-800">${p.nombre}</span><span class="font-mono-tech text-emerald-600 font-bold">${formatearPesos(p.venta)} (${p.stock} un.)</span></li>`).join('')
            : `<li class="text-xs text-slate-500 italic py-2">Con ${productsCount} artículos registrados en acuerdo comercial.</li>`;

        document.getElementById('detalle-contenido').innerHTML = `
            <div class="flex items-center justify-between pb-4 border-b border-slate-200">
            <div><span class="text-[10px] font-mono-tech uppercase px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold"><i class="fa-solid fa-truck-field mr-1"></i> Distribuidor • CUIT: ${cuit}</span><h3 class="text-xl font-black text-slate-900 mt-1.5">${title}</h3><p class="text-xs text-slate-500 mt-0.5">Rubros: ${categories}</p></div>
            <button type="button" onclick="cerrarModalDetalle()" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center cursor-pointer"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 my-5 text-xs">
            <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200"><span class="text-[10px] font-mono-tech uppercase text-slate-400 font-bold block">Contacto</span><strong class="text-slate-900 text-sm mt-0.5 block">${contact}</strong></div>
            <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200"><span class="text-[10px] font-mono-tech uppercase text-slate-400 font-bold block">Mail</span><a href="mailto:${email}" class="text-emerald-700 font-bold text-sm mt-0.5 block truncate hover:underline">${email}</a></div>
            <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200"><span class="text-[10px] font-mono-tech uppercase text-slate-400 font-bold block">WhatsApp</span><a href="https://wa.me/${phone.replace(/[^0-9]/g, '')}" target="_blank" class="text-emerald-600 font-extrabold text-sm mt-0.5 flex items-center gap-1.5 hover:underline"><i class="fa-brands fa-whatsapp"></i> ${phone}</a></div>
            <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200"><span class="text-[10px] font-mono-tech uppercase text-slate-400 font-bold block">Frecuencia</span><strong class="text-slate-900 text-sm mt-0.5 block">${delivery}</strong></div>
            </div>
            <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 mb-6"><span class="text-[10px] font-mono-tech uppercase text-slate-500 font-bold block">Productos en Kiosco</span><ul class="space-y-1.5">${listaProdHtml}</ul></div>
            <div class="flex flex-wrap items-center justify-end gap-2 pt-4 border-t border-slate-200">
            <button type="button" onclick="cerrarModalDetalle(); editSupplier('${safeTitle}', '${cuit}', '${contact}', '${phone}', '${delivery}', '${email}');" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5"><i class="fa-solid fa-pen"></i> Editar Proveedor</button>
            <button type="button" onclick="cerrarModalDetalle(); solicitarEliminarProveedor('${cuit}');" class="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 font-bold text-xs transition cursor-pointer flex items-center gap-1.5"><i class="fa-regular fa-trash-can"></i> Eliminar</button>
            </div>`;
        const modal = document.getElementById('modal-detalle');
        modal.classList.remove('hidden'); modal.classList.add('flex');
    }

    function solicitarEliminarProveedor(cuit) {
        const card = Array.from(document.querySelectorAll('.supplier-card')).find(c => c.getAttribute('data-cuit') === cuit);
        if (!card) return;
        document.getElementById('delete-prod-name').textContent = card.getAttribute('data-title');
        document.getElementById('delete-prod-sku').textContent = `CUIT: ${cuit}`;
        document.getElementById('delete-prod-stock-label').textContent = 'Información asociada:';
        document.getElementById('delete-prod-stock').textContent = `${card.getAttribute('data-products')} productos asociados`;
        document.getElementById('btn-confirm-delete').onclick = function () {
            fetch(window.KIOSCO_CONFIG.urlOperacion, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-CSRFToken': window.KIOSCO_CONFIG.csrfToken },
                body: JSON.stringify({ operacion: 'eliminar_proveedor', cuit: cuit, razon_social: card.getAttribute('data-title') })
            }).catch(() => { });
            card.remove();
            cerrarModalEliminar(); poblarSelectProveedoresExtra(); filterSuppliers();
            mostrarToast(`Proveedor eliminado correctamente`, 'danger');
        };
        const modal = document.getElementById('modal-eliminar');
        modal.classList.remove('hidden'); modal.classList.add('flex');
    }

    function saveSupplier(e) {
        e.preventDefault();
        const name = document.getElementById('inputSupplierName').value.trim();
        const cuit = document.getElementById('inputSupplierCuit').value.trim();
        const contact = document.getElementById('inputSupplierContact').value.trim();
        const phone = document.getElementById('inputSupplierPhone').value.trim();
        const days = document.getElementById('inputSupplierDays').value.trim() || 'Semanal';
        const email = document.getElementById('inputSupplierEmail').value.trim() || 'pedidos@proveedor.com.ar';

        const checkedCats = Array.from(document.querySelectorAll('.supplier-cat-check:checked')).map(cb => cb.value);
        const catsList = checkedCats.length > 0 ? checkedCats : ['Suplementos', 'Bebidas'];

        if (editingSupplierCard) {
            editingSupplierCard.setAttribute('data-title', name); editingSupplierCard.setAttribute('data-cuit', cuit);
            editingSupplierCard.setAttribute('data-contact', contact); editingSupplierCard.setAttribute('data-email', email);
            editingSupplierCard.setAttribute('data-phone', phone); editingSupplierCard.setAttribute('data-delivery', days.toLowerCase());
            editingSupplierCard.setAttribute('data-name', `${name} ${cuit} ${contact} ${email} ${catsList.join(' ')}`.toLowerCase());

            editingSupplierCard.querySelector('h3').textContent = name;
            editingSupplierCard.querySelector('p').textContent = `CUIT: ${cuit}`;
            editingSupplierCard.querySelector('strong').textContent = contact;
            const emailSpan = editingSupplierCard.querySelector('.fa-envelope')?.nextElementSibling;
            if (emailSpan) emailSpan.textContent = email;
            const linkWa = editingSupplierCard.querySelector('a');
            if (linkWa) { linkWa.textContent = phone; linkWa.href = `https://wa.me/${phone.replace(/[^0-9]/g, '')}`; }
            const truckSpan = editingSupplierCard.querySelector('.fa-truck')?.nextElementSibling;
            if (truckSpan) truckSpan.textContent = `Entrega: ${days}`;
            mostrarToast(`Proveedor actualizado`, 'success');
        } else {
            const newCard = document.createElement('div');
            newCard.className = "supplier-card bg-white border border-slate-300 rounded-[28px] shadow-[0_4px_20px_rgba(15,23,42,0.08)] flex flex-col overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1";
            newCard.setAttribute('data-name', `${name} ${cuit} ${contact} ${email} ${catsList.join(' ')}`.toLowerCase());
            newCard.setAttribute('data-cat-keys', 'suplementos bebidas snacks lacteos accesorios');
            newCard.setAttribute('data-delivery', days.toLowerCase());
            newCard.setAttribute('data-products', '1');
            newCard.setAttribute('data-title', name);
            newCard.setAttribute('data-cuit', cuit);
            newCard.setAttribute('data-contact', contact);
            newCard.setAttribute('data-email', email);
            newCard.setAttribute('data-phone', phone);
            newCard.setAttribute('data-categories', catsList.join(', '));

            newCard.innerHTML = `
            <div class="relative h-44 w-full overflow-hidden bg-gradient-to-br from-emerald-800 via-teal-900 to-slate-900 flex-shrink-0 p-5 flex flex-col justify-between">
                <div class="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-overlay" style="background-image: url('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=600&q=80');"></div>
                <div class="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent"></div>
                <div class="relative z-10 flex items-center justify-end">
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/60 backdrop-blur-md text-emerald-400 text-xs font-bold border border-emerald-500/30 shadow-sm">
                    <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Activo
                </span>
                </div>
                <div class="relative z-10 flex items-center gap-3.5">
                <div class="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center text-xl shadow-md shrink-0 border border-emerald-400/40">
                    <i class="fa-solid fa-truck-fast"></i>
                </div>
                <div class="min-w-0">
                    <h3 class="text-white font-black text-base tracking-tight leading-snug truncate" title="${name}">${name}</h3>
                    <span class="text-[10px] font-mono-tech font-extrabold text-emerald-300 uppercase tracking-wider block">Distribuidor Oficial</span>
                </div>
                </div>
            </div>
            <div class="p-5 flex-1 flex flex-col justify-between space-y-4 bg-white">
                <div class="space-y-3">
                <div class="text-xs text-slate-500 font-mono-tech font-semibold">CUIT: <span class="text-slate-800">${cuit}</span></div>
                <div class="space-y-2 text-xs">
                    <div class="flex items-center gap-2.5 text-slate-600 font-medium"><span class="w-7 h-7 rounded-xl bg-slate-100 flex items-center justify-center text-slate-800 shrink-0"><i class="fa-regular fa-user text-xs"></i></span><span>Contacto: <strong class="text-slate-900 font-bold">${contact}</strong></span></div>
                    <div class="flex items-center gap-2.5 text-slate-600 font-medium"><span class="w-7 h-7 rounded-xl bg-slate-100 flex items-center justify-center text-slate-800 shrink-0"><i class="fa-regular fa-envelope text-xs"></i></span><span class="truncate">${email}</span></div>
                    <div class="flex items-center gap-2.5"><span class="w-7 h-7 rounded-xl bg-emerald-100/80 flex items-center justify-center text-emerald-700 shrink-0"><i class="fa-brands fa-whatsapp text-sm"></i></span><a class="text-emerald-600 font-extrabold hover:underline text-xs" href="https://wa.me/${phone.replace(/[^0-9]/g, '')}" target="_blank">${phone}</a></div>
                    <div class="flex items-center justify-between text-xs text-slate-600 font-medium">
                    <div class="flex items-center gap-2.5"><i class="fa-solid fa-truck w-7 h-7 rounded-xl bg-slate-100 flex items-center justify-center text-slate-800 text-xs shrink-0"></i><span>Entrega: <strong class="text-slate-900 font-bold">${days}</strong></span></div>
                    </div>
                </div>
                <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div class="flex items-center gap-2.5">
                    <div class="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center text-xs shadow-2xs"><i class="fa-solid fa-cube"></i></div>
                    <span class="text-xs font-black text-slate-900">1 producto asociado</span>
                    </div>
                </div>
                </div>
                <div class="pt-3.5 border-t border-slate-100 flex items-center justify-end gap-2">
                <button type="button" onclick="abrirModalDetalleProveedor('${cuit}')" class="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition cursor-pointer shadow-2xs" title="Ver Detalle"><i class="fa-regular fa-eye text-xs"></i></button>
                <button type="button" onclick="editSupplier('${name.replace(/'/g, "\\'")}', '${cuit}', '${contact}', '${phone}', '${days}', '${email}')" class="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center transition cursor-pointer shadow-sm shadow-emerald-600/20" title="Editar Proveedor"><i class="fa-solid fa-pen text-xs"></i></button>
                <button type="button" onclick="solicitarEliminarProveedor('${cuit}')" class="w-10 h-10 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 flex items-center justify-center transition cursor-pointer shadow-2xs" title="Eliminar Proveedor"><i class="fa-regular fa-trash-can text-xs"></i></button>
                </div>
            </div>`;
            document.getElementById('suppliers-grid-container').prepend(newCard);
            mostrarToast(`Nuevo proveedor registrado con éxito`, 'success');
        }

        fetch(window.KIOSCO_CONFIG.urlOperacion, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRFToken': window.KIOSCO_CONFIG.csrfToken },
            body: JSON.stringify({
                operacion: 'guardar_proveedor',
                cuit_original: editingSupplierCard ? editingSupplierCard.getAttribute('data-cuit') : '',
                razon_social: name,
                cuit: cuit,
                persona_contacto: contact,
                telefono: phone,
                frecuencia_entrega: days,
                email: email
            })
        }).catch(() => { });
        closeSupplierModal();
        poblarSelectProveedoresExtra();
        filterSuppliers();
    }

    // =========================================================================
    // MODALES PRODUCTO (CREAR / EDITAR / ELIMINAR / DETALLE)
    // =========================================================================
    function configurarCampoStock(modoEditar) {
        const input = document.getElementById('prod-stock');
        const btn = document.getElementById('btn-ajustar-stock');
        if (!input) return;
        input.readOnly = modoEditar;
        input.classList.toggle('opacity-60', modoEditar);
        input.classList.toggle('cursor-not-allowed', modoEditar);
        if (btn) {
            if (modoEditar) {
                btn.classList.remove('hidden'); btn.classList.add('flex');
            } else {
                btn.classList.add('hidden'); btn.classList.remove('flex');
            }
        }
    }

    function abrirModalKioscoCrear() {
        document.getElementById('modal-title').textContent = 'Nuevo Producto de Kiosco';
        document.getElementById('modal-subtitle').textContent = 'Completá la ficha comercial y verificá el margen automático';
        document.getElementById('modal-icon').className = 'fa-solid fa-plus';
        document.getElementById('btn-submit-text').textContent = 'Guardar Producto';
        document.getElementById('form-producto-kiosco').reset();
        document.getElementById('prod-accion').value = 'crear';
        document.getElementById('prod-id').value = '';
        document.getElementById('prod-activo').checked = true;
        configurarCampoStock(false);
        resetearDropzoneImagen();
        calcularMargenFormulario();

        const modal = document.getElementById('modal-kiosco');
        modal.classList.remove('hidden'); modal.classList.add('flex');
    }

    function abrirModalKioscoEditar(id) {
        const p = productos.find(item => String(item.id) === String(id));
        if (!p) return;
        document.getElementById('modal-title').textContent = 'Editar Producto de Kiosco';
        document.getElementById('modal-subtitle').textContent = `Modificando SKU ${p.sku} • ${p.nombre}`;
        document.getElementById('modal-icon').className = 'fa-solid fa-pen';
        document.getElementById('btn-submit-text').textContent = 'Guardar Cambios';

        document.getElementById('prod-accion').value = 'editar';
        document.getElementById('prod-id').value = p.id;
        document.getElementById('prod-nombre').value = p.nombre;
        const inputEan = document.getElementById('prod-codigo-barras');
        if (inputEan) inputEan.value = p.codigoBarras || '';
        document.getElementById('prod-descripcion').value = p.descripcion || '';
        document.getElementById('prod-categoria').value = p.categoria;
        document.getElementById('prod-proveedor').value = p.proveedorId || p.proveedor;
        document.getElementById('prod-precio-venta').value = p.venta;
        document.getElementById('prod-precio-costo').value = p.costo;
        document.getElementById('prod-stock').value = p.stock;
        const minStockInput = document.getElementById('prod-stock-minimo');
        if (minStockInput) minStockInput.value = p.minStock;
        document.getElementById('prod-activo').checked = p.activo;
        configurarCampoStock(true);

        if (p.imagen) {
            document.getElementById('img-preview-el').src = p.imagen;
            document.getElementById('img-preview-Wrapper').classList.remove('hidden');
            document.getElementById('img-preview-Wrapper').classList.add('flex');
            document.getElementById('img-placeholder-wrapper').classList.add('hidden');
        } else { resetearDropzoneImagen(); }

        calcularMargenFormulario();
        const modal = document.getElementById('modal-kiosco');
        modal.classList.remove('hidden'); modal.classList.add('flex');
    }

    function cerrarModalKiosco() {
        document.getElementById('modal-kiosco').classList.add('hidden');
        document.getElementById('modal-kiosco').classList.remove('flex');
    }

    function guardarProductoForm(e) {
        if (!esModoDemo) return;
        e.preventDefault();
        const id = document.getElementById('prod-id').value;
        const cat = document.getElementById('prod-categoria').value;
        const previewSrc = document.getElementById('img-preview-el').src;

        if (id) {
            const idx = productos.findIndex(item => String(item.id) === String(id));
            if (idx !== -1) {
                productos[idx].nombre = document.getElementById('prod-nombre').value.trim();
                productos[idx].descripcion = document.getElementById('prod-descripcion').value.trim();
                productos[idx].categoria = cat;
                productos[idx].proveedor = document.getElementById('prod-proveedor').value;
                productos[idx].venta = parseFloat(document.getElementById('prod-precio-venta').value) || 0;
                productos[idx].costo = parseFloat(document.getElementById('prod-precio-costo').value) || 0;
                const minStockEl = document.getElementById('prod-stock-minimo');
                if (minStockEl) productos[idx].minStock = Math.max(0, parseInt(minStockEl.value, 10) || 0);
                productos[idx].activo = document.getElementById('prod-activo').checked;
                if (previewSrc && previewSrc.startsWith('data:')) productos[idx].imagen = previewSrc;
                mostrarToast(`Producto actualizado`, 'success');
            }
        } else {
            const minStockEl = document.getElementById('prod-stock-minimo');
            const nuevo = {
                id: String(Date.now()), sku: `${cat.substring(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`,
                nombre: document.getElementById('prod-nombre').value.trim(), descripcion: document.getElementById('prod-descripcion').value.trim(),
                categoria: cat, proveedor: document.getElementById('prod-proveedor').value,
                venta: parseFloat(document.getElementById('prod-precio-venta').value) || 0, costo: parseFloat(document.getElementById('prod-precio-costo').value) || 0,
                stock: 0, minStock: minStockEl ? Math.max(0, parseInt(minStockEl.value, 10) || 0) : 10,
                ventasMes: 0, activo: document.getElementById('prod-activo').checked,
                imagen: (previewSrc && previewSrc.startsWith('data:')) ? previewSrc : FALLBACK_IMAGES[cat]
            };
            productos.unshift(nuevo);

            const stockInicial = Math.max(0, parseInt(document.getElementById('prod-stock').value, 10) || 0);
            if (stockInicial > 0) registrarMovimiento(nuevo.id, 'stock_inicial', stockInicial, 'Carga inicial del producto');
            mostrarToast(`Producto creado en el catálogo`, 'success');
        }

        cerrarModalKiosco(); renderizarInventario();
    }

    function calcularMargenFormulario() {
        const costo = parseFloat(document.getElementById('prod-precio-costo').value) || 0, venta = parseFloat(document.getElementById('prod-precio-venta').value) || 0;
        const previewEl = document.getElementById('form-margen-preview'), gananciaEl = document.getElementById('form-ganancia-unitaria');
        if (costo > 0 && venta > 0) {
            const margen = calcularMargen(venta, costo);
            previewEl.textContent = `${margen >= 0 ? '+' : ''}${margen}%`;
            previewEl.className = margen >= 0 ? 'text-base font-mono-tech font-black text-emerald-600' : 'text-base font-mono-tech font-black text-rose-600';
            gananciaEl.textContent = `Ganancia neta: ${formatearPesos(venta - costo)} / un.`;
        } else {
            previewEl.textContent = '+0.0%'; previewEl.className = 'text-base font-mono-tech font-black text-slate-400';
            gananciaEl.textContent = 'Ganancia neta: $ 0 / un.';
        }
    }

    function previsualizarImagenSubida(input) {
        if (input.files && input.files[0]) {
            const reader = new FileReader();
            reader.onload = function (e) {
                document.getElementById('img-preview-el').src = e.target.result;
                document.getElementById('img-preview-name').textContent = input.files[0].name;
                document.getElementById('img-preview-Wrapper').classList.remove('hidden'); document.getElementById('img-preview-Wrapper').classList.add('flex');
                document.getElementById('img-placeholder-wrapper').classList.add('hidden');
            };
            reader.readAsDataURL(input.files[0]);
        }
    }

    function resetearDropzoneImagen() {
        document.getElementById('prod-imagen-input').value = ''; document.getElementById('img-preview-el').src = '';
        document.getElementById('img-preview-Wrapper').classList.add('hidden'); document.getElementById('img-preview-Wrapper').classList.remove('flex');
        document.getElementById('img-placeholder-wrapper').classList.remove('hidden');
    }

    function abrirModalDetalle(id) {
        const p = productos.find(item => String(item.id) === String(id));
        if (!p) return;

        const catInfo = obtenerConfigCategoria(p.categoria);
        const margen = calcularMargen(p.venta, p.costo);
        const movsProducto = movimientos.filter(m => String(m.productoId) === String(p.id)).slice(0, 10);

        const filasHistorial = movsProducto.length > 0 ? movsProducto.map(m => {
            const cfg = TIPOS_MOVIMIENTO[m.tipo] || { label: m.tipo, color: 'bg-slate-100 text-slate-700 border-slate-200' };
            return `<tr class="border-b border-slate-100 last:border-0"><td class="py-2 px-3 text-[11px] text-slate-500 whitespace-nowrap">${formatearFechaHora(m.fecha)}</td><td class="py-2 px-3"><span class="px-2 py-0.5 rounded-md border text-[9px] font-bold whitespace-nowrap ${cfg.color}">${cfg.label}</span></td><td class="py-2 px-3 text-right font-bold ${m.cantidad > 0 ? 'text-emerald-600' : 'text-rose-600'}">${m.cantidad > 0 ? '+' : ''}${m.cantidad}</td><td class="py-2 px-3 text-slate-600 text-xs truncate max-w-[150px]" title="${m.motivo}">${m.motivo || '—'}</td></tr>`;
        }).join('') : `<tr><td colspan="4" class="py-4 text-center text-xs text-slate-400">No hay movimientos recientes</td></tr>`;

        document.getElementById('detalle-contenido').innerHTML = `
            <div class="flex items-center justify-between pb-4 border-b border-slate-200">
            <div><span class="text-[10px] font-mono-tech uppercase px-2.5 py-0.5 rounded-md ${catInfo.badgeBg} border font-bold">${catInfo.icono} ${catInfo.nombre} • SKU: ${p.sku}</span><h3 class="text-xl font-black text-slate-900 mt-1.5">${p.nombre}</h3><p class="text-xs text-slate-500 mt-0.5">${p.descripcion || 'Sin descripción adicional'}</p></div>
            <button type="button" onclick="cerrarModalDetalle()" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center cursor-pointer"><i class="fa-solid fa-xmark"></i></button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 my-6 items-center">
            <div class="h-52 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center p-4"><img src="${p.imagen}" alt="${p.nombre}" class="max-h-full max-w-full object-contain" /></div>
            <div class="space-y-3 font-mono-tech text-xs">
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between"><span class="text-slate-500 font-semibold">Precio Venta:</span><strong class="text-emerald-600 text-sm">${formatearPesos(p.venta)}</strong></div>
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between"><span class="text-slate-500 font-semibold">Precio Costo:</span><strong class="text-slate-800">${formatearPesos(p.costo)}</strong></div>
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between"><span class="text-slate-500 font-semibold">Ganancia Neta / un.:</span><strong class="text-emerald-700">${formatearPesos(p.venta - p.costo)} (+${margen}%)</strong></div>
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between"><span class="text-slate-500 font-semibold">Stock Actual:</span><strong class="${p.stock < p.minStock ? 'text-rose-600' : 'text-slate-900'}">${p.stock} unidades</strong></div>
            </div>
            </div>

            <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-4 text-center font-mono-tech mb-6">
            <div><span class="text-[10px] text-slate-400 font-bold uppercase block">Capital en Estantería</span><span class="text-sm font-bold text-slate-800">${formatearPesos(p.costo * p.stock)}</span></div>
            <div><span class="text-[10px] text-slate-400 font-bold uppercase block">Facturación Proyectada</span><span class="text-sm font-extrabold text-emerald-600">${formatearPesos(p.venta * p.stock)}</span></div>
            </div>

            <div class="mb-6">
            <h4 class="text-xs font-black text-slate-900 uppercase tracking-wide mb-2 flex items-center gap-2"><i class="fa-solid fa-clock-rotate-left text-emerald-600"></i> Últimos movimientos de stock</h4>
            <div class="max-h-40 overflow-y-auto rounded-xl border border-slate-200 bg-white">
                <table class="w-full text-left text-xs font-mono-tech"><tbody class="divide-y divide-slate-100">${filasHistorial}</tbody></table>
            </div>
            </div>

            <div class="flex flex-wrap items-center justify-end gap-2 pt-4 border-t border-slate-200">
            <button type="button" onclick="cerrarModalDetalle(); abrirModalKioscoEditar('${p.id}');" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5"><i class="fa-solid fa-pen"></i> Editar Producto</button>
            <button type="button" onclick="cerrarModalDetalle(); solicitarEliminarProducto('${p.id}');" class="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 font-bold text-xs transition cursor-pointer flex items-center gap-1.5"><i class="fa-regular fa-trash-can"></i> Eliminar</button>
            </div>
        `;
        const modal = document.getElementById('modal-detalle');
        modal.classList.remove('hidden'); modal.classList.add('flex');
    }

    function cerrarModalDetalle() {
        const modal = document.getElementById('modal-detalle');
        modal.classList.add('hidden'); modal.classList.remove('flex');
    }

    function solicitarEliminarProducto(id) {
        const p = productos.find(item => String(item.id) === String(id));
        if (!p) return;
        document.getElementById('delete-prod-name').textContent = p.nombre;
        document.getElementById('delete-prod-sku').textContent = `SKU: ${p.sku}`;
        document.getElementById('delete-prod-stock-label').textContent = 'Unidades en estantería:';
        document.getElementById('delete-prod-stock').textContent = `${p.stock} un.`;

        document.getElementById('btn-confirm-delete').onclick = function () {
            if (!esModoDemo) {
                document.getElementById('eliminar-prod-id').value = p.id;
                document.getElementById('form-eliminar-producto').submit();
            } else {
                productos = productos.filter(item => String(item.id) !== String(id));
                cerrarModalEliminar(); renderizarInventario();
                mostrarToast(`Producto "${p.nombre}" eliminado`, 'danger');
            }
        };
        const modal = document.getElementById('modal-eliminar');
        modal.classList.remove('hidden'); modal.classList.add('flex');
    }

    function cerrarModalEliminar() {
        const modal = document.getElementById('modal-eliminar');
        modal.classList.add('hidden'); modal.classList.remove('flex');
    }

    // =========================================================================
    // CONTROLES DE VISTAS (TARJETAS / TABLAS), FILTROS Y NOTIFICACIONES TOAST
    // =========================================================================
    function cambiarVista(vista) {
        if (activeKioskTab === 'movements' || activeKioskTab === 'orders') return;

        vistaActual = vista;
        const btnGrid = document.getElementById('btn-vista-grid');
        const btnTable = document.getElementById('btn-vista-table');

        const activeTabClass = 'px-4 py-2 rounded-xl bg-emerald-600 text-white font-extrabold text-xs transition flex items-center gap-2 shadow-xs cursor-pointer';
        const inactiveTabClass = 'px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 font-bold text-xs transition flex items-center gap-2 cursor-pointer';

        if (vista === 'grid') {
            btnGrid.className = activeTabClass;
            btnTable.className = inactiveTabClass;
        } else {
            btnTable.className = activeTabClass;
            btnGrid.className = inactiveTabClass;
        }

        if (activeKioskTab === 'providers') {
            sincronizarVistaProveedores();
        } else if (activeKioskTab === 'products') {
            renderizarInventario();
        }
    }

    function setFiltroCategoria(categoria) {
        filtroCategoriaActual = categoria;
        const selectCat = document.getElementById('select-filtro-categoria');
        if (selectCat && selectCat.value !== categoria) {
            selectCat.value = categoria;
        }
        renderizarInventario();
    }

    function filtrarPorStockCritico() {
        if (activeKioskTab !== 'products') {
            switchKioskTab('products');
        }
        document.getElementById('filter-estado').value = 'CRITICO';
        renderizarInventario();
        mostrarToast('Filtrando productos bajo su stock mínimo', 'warning');
    }

    function limpiarBusqueda() {
        document.getElementById('search-input').value = '';
        document.getElementById('btn-clear-search').classList.add('hidden');
        if (activeKioskTab === 'providers') {
            filterSuppliers();
        } else if (activeKioskTab === 'movements') {
            renderizarMovimientos();
        } else if (activeKioskTab === 'orders') {
            renderizarPedidos();
        } else {
            renderizarInventario();
        }
    }

    function resetearFiltros() {
        limpiarBusqueda();
        document.getElementById('filter-estado').value = 'TODOS';
        document.getElementById('filter-proveedor').value = 'TODOS';
        document.getElementById('sort-by').value = 'recientes';
        setFiltroCategoria('TODOS');
        mostrarToast('Filtros restablecidos', 'info');
    }

    function mostrarToast(mensaje, tipo = 'success') {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const toast = document.createElement('div');

        const estilos = {
            'success': 'bg-white border-emerald-300 text-slate-900',
            'warning': 'bg-white border-amber-300 text-slate-900',
            'danger': 'bg-white border-rose-300 text-slate-900',
            'info': 'bg-white border-slate-200 text-slate-800'
        };
        const iconos = {
            'success': '<i class="fa-solid fa-circle-check text-emerald-600 text-sm"></i>',
            'warning': '<i class="fa-solid fa-triangle-exclamation text-amber-500 text-sm"></i>',
            'danger': '<i class="fa-regular fa-trash-can text-rose-600 text-sm"></i>',
            'info': '<i class="fa-solid fa-circle-info text-blue-600 text-sm"></i>'
        };

        toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-xl text-xs font-bold animate-modal ${estilos[tipo]}`;
        toast.innerHTML = `${iconos[tipo]} <span>${mensaje}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.25s ease';
            setTimeout(() => toast.remove(), 250);
        }, 3200);
    }


    
    
    
    // =========================================================================
    // SINCRONIZACIÓN EN TIEMPO REAL CON MYSQL (VENTAS, RECEPCIONES Y STOCK)
    // =========================================================================
    async function sincronizarKioscoDuenoDesdeMySQL() {
        try {
            const resp = await fetch(window.KIOSCO_CONFIG.urlSync, {
                method: 'GET',
                headers: { 'Accept': 'application/json' }
            });
            if (!resp.ok) return;
            const data = await resp.json();
            if (!data || !data.ok) return;

            // 1. Actualizar catálogo de productos y stock real en el panel del dueño
            if (Array.isArray(data.productos) && data.productos.length > 0 && typeof productos !== 'undefined') {
                const mapaImgs = {};
                productos.forEach(p => {
                    if (p.nombre && p.imagen) mapaImgs[p.nombre.toLowerCase()] = p.imagen;
                });

                productos = data.productos.map(p => ({
                    id: String(p.id),
                    sku: p.sku,
                    codigoBarras: p.codigoBarras || '',
                    nombre: p.nombre,
                    descripcion: p.descripcion || '',
                    categoria: (p.categoria || 'bebidas').toLowerCase(),
                    proveedorId: p.proveedorId || '',
                    proveedor: p.proveedor || 'General',
                    venta: Number(p.venta || 0),
                    costo: Number(p.costo || 0),
                    stock: Number(p.stock || 0),
                    minStock: Number(p.minStock || 10),
                    ventasMes: Number(p.ventasMes || 0),
                    activo: p.activo !== false,
                    imagen: p.imagen || mapaImgs[(p.nombre || '').toLowerCase()] || 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?auto=format&fit=crop&w=500&q=80'
                }));
            }

            // 2. Actualizar tabla de Registro de Movimientos de Stock del dueño
            if (Array.isArray(data.movimientos) && typeof movimientos !== 'undefined') {
                movimientos = data.movimientos.map(m => ({
                    id: m.id,
                    fecha: m.fechaISO || m.fecha,
                    productoId: String(m.productoId),
                    productoNombre: m.productoNombre,
                    sku: m.sku,
                    tipo: m.tipo,
                    cantidad: Number(m.cantidad),
                    stockDespues: Number(m.stockDespues),
                    motivo: m.anulada ? `[CANCELADA] ${m.motivo}` : m.motivo,
                    usuario: m.usuario || 'Recepción'
                }));
            }

            // 3. Re-renderizar KPIs, tarjetas de productos y tabla de movimientos del dueño
            if (typeof actualizarKPIs === 'function') actualizarKPIs();
            if (typeof renderizarInventario === 'function') renderizarInventario();
            if (typeof renderizarMovimientos === 'function') renderizarMovimientos();
        } catch (err) {
            console.warn('Error sincronizando kiosco del dueño con MySQL:', err);
        }
    }

    
    // =========================================================================
    // INICIALIZACIÓN AL CARGAR LA PÁGINA
    // =========================================================================
    
    document.addEventListener('DOMContentLoaded', () => {
        const activeMenu = document.querySelector('aside nav a[data-menu="kiosco"]');
        if (activeMenu) {
            activeMenu.classList.remove('text-slate-700', 'hover:bg-slate-50');
            activeMenu.classList.add('bg-emerald-50', 'text-emerald-800', 'font-bold', 'border', 'border-emerald-200/80', 'shadow-sm');
            const icon = activeMenu.querySelector('.material-symbols-outlined, svg, i');
            if (icon) {
                icon.classList.remove('text-slate-700', 'text-slate-500');
                icon.classList.add('text-emerald-600');
            }
        }

        inicializarCatalogoDesdeDjango();

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                cerrarModalKiosco();
                closeSupplierModal();
                cerrarModalDetalle();
                cerrarModalEliminar();
                cerrarModalAjuste();
                cerrarModalPedido();
                cerrarModalPedidoDetalle();
            }
        });
        sincronizarKioscoDuenoDesdeMySQL();
        // Si el dueño tiene otra pestaña abierta y vuelve a esta, refresca el stock automáticamente
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) sincronizarKioscoDuenoDesdeMySQL();
        });
    });