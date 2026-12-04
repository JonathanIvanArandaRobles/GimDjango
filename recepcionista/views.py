import json
from decimal import Decimal
from django.shortcuts import render
from django.http import JsonResponse
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.db.models import Sum
from django.utils import timezone
from gerente.models import Producto, Proveedor, HistorialMovimientoStock, NotificacionSistema
from gerente.models import PedidoProveedor, LineaPedido, RecepcionMercaderia
from gerente.views import solo_en_turno_activo

from django.conf import settings
from django.contrib import messages
from django.core.mail import EmailMessage
from django.core.paginator import Paginator
from django.db.models import Q
from django.shortcuts import get_object_or_404, redirect
from front.models import ConsultaContacto

from front.utils import enviar_correo_brevo

from django.template.loader import render_to_string

import re
import uuid
from datetime import date, time
from gerente.models import Socio, PlanOperativo, Inscripcion, TipoClase, PlanAcceso, ClaseOperativa, HorarioOperativo, ReservaClase, AuditoriaReserva
from gerente.views import recepcionista_en_horario_de_turno

PROVEEDORES_BASE = [
    {
        'razon_social': 'Distribuidora Matanza Bebidas',
        'cuit': '30-70852963-4',
        'persona_contacto': 'Hernán Paz',
        'telefono': '+54 9 11 3344-5566',
        'email': 'contacto@matanzabebidas.com',
        'frecuencia_entrega': 'Diaria',
    },
    {
        'razon_social': 'Gatorade / Pepsico Bebidas',
        'cuit': '30-50123456-7',
        'persona_contacto': 'Luciana Gómez',
        'telefono': '+54 9 11 5522-3311',
        'email': 'pedidos@pepsicobebidas.com',
        'frecuencia_entrega': 'Martes y Jueves',
    },
    {
        'razon_social': 'Granix Mayorista',
        'cuit': '30-60987654-1',
        'persona_contacto': 'Roberto Méndez',
        'telefono': '+54 9 11 6633-4422',
        'email': 'mayorista@granix.com.ar',
        'frecuencia_entrega': 'Quincenal',
    },
    {
        'razon_social': 'NutriSport Argentina S.A.',
        'cuit': '30-71458963-9',
        'persona_contacto': 'Marcelo Silva',
        'telefono': '+54 9 11 4488-9900',
        'email': 'ventas@nutrisport.com.ar',
        'frecuencia_entrega': 'Semanal',
    },
    {
        'razon_social': 'Textil Merchandising OFC',
        'cuit': '30-71223344-5',
        'persona_contacto': 'Valeria Torres',
        'telefono': '+54 9 11 4411-2233',
        'email': 'ventas@textilofc.com.ar',
        'frecuencia_entrega': 'Mensual',
    },
    {
        'razon_social': 'FitEquipment & Accesorios',
        'cuit': '30-71998877-6',
        'persona_contacto': 'Diego Alonso',
        'telefono': '+54 9 11 6677-8899',
        'email': 'info@fitequipment.com.ar',
        'frecuencia_entrega': 'Quincenal',
    },
    {
        'razon_social': 'Suplementos del Oeste S.R.L.',
        'cuit': '30-68954123-0',
        'persona_contacto': 'Federico Zárate',
        'telefono': '+54 9 11 5011-8899',
        'email': 'administracion@supleoeste.com.ar',
        'frecuencia_entrega': 'Suspendida',
        'activo': False,
    },
]

PRODUCTOS_BASE = [
    {
        'nombre_producto': 'Agua Mineral 500 ml',
        'codigo_barras': '7790001',
        'categoria': 'bebidas',
        'proveedor': 'Distribuidora Matanza Bebidas',
        'precio_venta': Decimal('1200.00'),
        'precio_costo': Decimal('650.00'),
        'stock': 18,
        'stock_minimo': 10,
        'descripcion': 'Botella hidratación 500ml',
    },
    {
        'nombre_producto': 'Bebida Isotónica Blue 500ml',
        'codigo_barras': '7790002',
        'categoria': 'bebidas',
        'proveedor': 'Gatorade / Pepsico Bebidas',
        'precio_venta': Decimal('2400.00'),
        'precio_costo': Decimal('1400.00'),
        'stock': 7,
        'stock_minimo': 15,
        'descripcion': 'Hidratación deportiva isotónica',
    },
    {
        'nombre_producto': 'Barra Proteica Choc/Maní 60g',
        'codigo_barras': '7790003',
        'categoria': 'snacks',
        'proveedor': 'Granix Mayorista',
        'precio_venta': Decimal('3200.00'),
        'precio_costo': Decimal('1900.00'),
        'stock': 23,
        'stock_minimo': 10,
        'descripcion': '20g proteína por barra',
    },
    {
        'nombre_producto': 'Yogur Proteico Griego 300g',
        'codigo_barras': '7790004',
        'categoria': 'lacteos',
        'proveedor': 'Distribuidora Matanza Bebidas',
        'precio_venta': Decimal('3400.00'),
        'precio_costo': Decimal('2100.00'),
        'stock': 12,
        'stock_minimo': 8,
        'descripcion': 'Yogur natural alto en proteínas',
    },
    {
        'nombre_producto': 'Bebida Energizante 354ml',
        'codigo_barras': '7790005',
        'categoria': 'bebidas',
        'proveedor': 'Distribuidora Matanza Bebidas',
        'precio_venta': Decimal('2900.00'),
        'precio_costo': Decimal('1750.00'),
        'stock': 14,
        'stock_minimo': 10,
        'descripcion': 'Lata energizante pre-entreno',
    },
    {
        'nombre_producto': 'Batido Whey Protein 400ml',
        'codigo_barras': '7790006',
        'categoria': 'suplementos',
        'proveedor': 'NutriSport Argentina S.A.',
        'precio_venta': Decimal('4500.00'),
        'precio_costo': Decimal('2800.00'),
        'stock': 9,
        'stock_minimo': 5,
        'descripcion': 'Recuperador muscular listo para tomar',
    },
    {
        'nombre_producto': 'Toalla Microfibra Oeste',
        'codigo_barras': '7790007',
        'categoria': 'accesorios',
        'proveedor': 'Textil Merchandising OFC',
        'precio_venta': Decimal('5800.00'),
        'precio_costo': Decimal('3400.00'),
        'stock': 5,
        'stock_minimo': 10,
        'descripcion': 'Toalla deportiva secado rápido',
    },
    {
        'nombre_producto': 'Candado para Locker',
        'codigo_barras': '7790008',
        'categoria': 'accesorios',
        'proveedor': 'FitEquipment & Accesorios',
        'precio_venta': Decimal('3500.00'),
        'precio_costo': Decimal('2000.00'),
        'stock': 16,
        'stock_minimo': 5,
        'descripcion': 'Candado de bronce para vestuario',
    },
]


def asegurar_catalogo_base_kiosco():
    """Garantiza que los proveedores y productos base existan en MySQL con IDs reales."""
    try:
        mapa_proveedores = {}
        for p_data in PROVEEDORES_BASE:
            debe_estar_activo = p_data.get('activo', True)
            prov = Proveedor.objects.filter(razon_social__iexact=p_data['razon_social']).first()
            if not prov:
                prov = Proveedor.objects.create(
                    razon_social=p_data['razon_social'],
                    cuit=p_data['cuit'],
                    persona_contacto=p_data['persona_contacto'],
                    telefono=p_data['telefono'],
                    email=p_data['email'],
                    frecuencia_entrega=p_data['frecuencia_entrega'],
                    activo=debe_estar_activo,
                )
            elif prov.activo != debe_estar_activo:
                prov.activo = debe_estar_activo
                prov.save(update_fields=['activo'])
            mapa_proveedores[p_data['razon_social']] = prov

        for prod_data in PRODUCTOS_BASE:
            existe = Producto.objects.filter(nombre_producto__iexact=prod_data['nombre_producto']).first()
            if not existe:
                Producto.objects.create(
                    nombre_producto=prod_data['nombre_producto'],
                    codigo_barras=prod_data['codigo_barras'],
                    categoria=prod_data['categoria'],
                    proveedor=mapa_proveedores.get(prod_data['proveedor']),
                    precio_venta=prod_data['precio_venta'],
                    precio_costo=prod_data['precio_costo'],
                    stock=prod_data['stock'],
                    stock_minimo=prod_data['stock_minimo'],
                    descripcion=prod_data['descripcion'],
                    activo=True,
                )
    except Exception as exc:
        print("Aviso al verificar catálogo base:", exc)


def buscar_producto_flexible(prod_id=None, nombre=None, sku=None):
    """Encuentra el producto en MySQL por ID numérico, código o nombre exacto."""
    if prod_id is not None:
        limpio = str(prod_id).replace('demo-', '').strip()
        if limpio.isdigit():
            p = Producto.objects.filter(id_producto=int(limpio)).first()
            if p:
                return p
    if nombre:
        p = Producto.objects.filter(nombre_producto__iexact=str(nombre).strip()).first()
        if p:
            return p
    if sku:
        limpio_sku = str(sku).split('-')[-1].strip()
        if limpio_sku.isdigit():
            p = Producto.objects.filter(id_producto=int(limpio_sku)).first()
            if p:
                return p
    return None


def serializar_estado_kiosco():
    ahora = timezone.now()
    productos_qs = Producto.objects.select_related('proveedor').filter(
        activo=True
    ).exclude(proveedor__activo=False).order_by('id_producto')
    proveedores_activos = list(
        Proveedor.objects.filter(activo=True).order_by('razon_social').values_list('razon_social', flat=True)
    )
    ventas_mes_qs = HistorialMovimientoStock.objects.filter(
        tipo_movimiento='venta',
        anulada=False,
        fecha_hora__year=ahora.year,
        fecha_hora__month=ahora.month
    ).values('producto_id').annotate(total_vendido=Sum('cantidad'))
    mapa_ventas = {item['producto_id']: abs(item['total_vendido'] or 0) for item in ventas_mes_qs}

    productos_list = []
    for p in productos_qs:
        productos_list.append({
            'id': str(p.id_producto),
            'sku': f"KIO-{p.id_producto:03d}",
            'codigoBarras': p.codigo_barras or '',
            'nombre': p.nombre_producto,
            'descripcion': p.descripcion or '',
            'categoria': (p.categoria or 'bebidas').lower(),
            'proveedorId': str(p.proveedor.id_proveedor) if p.proveedor else '',
            'proveedor': p.proveedor.razon_social if p.proveedor else 'General',
            'venta': float(p.precio_venta or 0),
            'stock': int(p.stock or 0),
            'minStock': int(p.stock_minimo or 10),
            'ventasMes': int(mapa_ventas.get(p.id_producto, 0)),
            'activo': bool(p.activo),
            'imagen': p.imagen.url if p.imagen else '',
            # NOTA: El campo 'costo' fue eliminado intencionalmente para que el recepcionista no lo vea nunca.
        })

    movimientos_qs = HistorialMovimientoStock.objects.select_related('producto', 'usuario').order_by('-fecha_hora')[:120]
    movimientos_list = []
    for m in movimientos_qs:
        fecha_local = timezone.localtime(m.fecha_hora) if timezone.is_aware(m.fecha_hora) else m.fecha_hora
        movimientos_list.append({
            'id': f"db-{m.id_movimiento}",
            'fechaISO': fecha_local.isoformat(),
            'fecha': fecha_local.isoformat(),
            'hora': fecha_local.strftime('%H:%M'),
            'ticket': m.ticket,
            'productoId': str(m.producto.id_producto),
            'productoNombre': m.producto.nombre_producto,
            'sku': f"KIO-{m.producto.id_producto:03d}",
            'tipo': m.tipo_movimiento,
            'cantidad': int(m.cantidad),
            'stockDespues': int(m.stock_resultante),
            'cobro': float(m.monto_total or 0),
            'medio': m.medio_pago,
            'motivo': m.motivo or '',
            'anulada': bool(m.anulada),
            'usuario': (m.usuario.get_full_name() or m.usuario.username) if m.usuario else 'Recepción',
        })

    notifs_qs = NotificacionSistema.objects.filter(tipo='kiosco').order_by('-fecha_creacion')[:60]
    notifs_list = []
    for n in notifs_qs:
        fecha_local = timezone.localtime(n.fecha_creacion) if timezone.is_aware(n.fecha_creacion) else n.fecha_creacion
        tiene_respuesta = bool((n.respuesta_dueno or '').strip())
        notifs_list.append({
            'id': str(n.id),
            'fechaISO': fecha_local.isoformat(),
            'hora': fecha_local.strftime('%H:%M'),
            'tipo': n.titulo,
            'producto': n.producto_relacionado,
            'mensaje': n.mensaje,
            'respuesta': n.respuesta_dueno or '',
            'prioridad': n.prioridad or 'Normal',
            'leida': bool(n.leida or tiene_respuesta),
            'estado': 'Respondida' if tiene_respuesta else ('Leída' if n.leida else 'Enviada al dueño'),
        })

    return {
        'ok': True,
        'productos': productos_list,
        'proveedores_activos': proveedores_activos,
        'movimientos': movimientos_list,
        'notificaciones': notifs_list,
    }


@login_required
def api_kiosco_sync(request):
    permitido, mensaje_error = recepcionista_en_horario_de_turno(request.user)
    if not permitido:
        return JsonResponse({'ok': False, 'error': mensaje_error}, status=403)

    asegurar_catalogo_base_kiosco()

    if request.method == 'GET':
        return JsonResponse(serializar_estado_kiosco())

    if request.method != 'POST':
        return JsonResponse({'ok': False, 'error': 'Método no permitido'}, status=405)

    try:
        data = json.loads(request.body.decode('utf-8'))
    except Exception:
        return JsonResponse({'ok': False, 'error': 'JSON inválido'}, status=400)

    operacion = data.get('operacion')
    usuario = request.user if request.user.is_authenticated else None

    with transaction.atomic():
        if operacion == 'venta':
            medio_pago = data.get('medio_pago') or 'Efectivo'
            items = data.get('items') or []
            
            # 1. Generar número de ticket único y correlativo de forma segura en el servidor
            ultimo_mov = HistorialMovimientoStock.objects.filter(
                tipo_movimiento='venta',
                ticket__startswith='#'
            ).order_by('-id_movimiento').first()
            
            siguiente_num = 1828
            if ultimo_mov and ultimo_mov.ticket:
                try:
                    siguiente_num = int(ultimo_mov.ticket.replace('#', '')) + 1
                except ValueError:
                    pass
            ticket = f"#{siguiente_num}"
            creados = []

            for it in items:
                cant = abs(int(it.get('cantidad') or 0))
                if cant <= 0:
                    continue
                
                # 2. Bloquear la fila del producto con select_for_update para evitar sobreventas simultáneas
                prod_id_limpio = str(it.get('id') or '').replace('demo-', '').strip()
                prod = None
                if prod_id_limpio.isdigit():
                    prod = Producto.objects.select_for_update().filter(id_producto=int(prod_id_limpio)).first()
                if not prod:
                    prod_obj_flex = buscar_producto_flexible(it.get('id'), it.get('nombre'), it.get('sku'))
                    if prod_obj_flex:
                        prod = Producto.objects.select_for_update().filter(id_producto=prod_obj_flex.id_producto).first()
                
                if not prod:
                    continue
                
                if int(prod.stock or 0) < cant:
                    return JsonResponse({'ok': False, 'error': f"Stock insuficiente para {prod.nombre_producto} (disponible: {prod.stock})"}, status=400)

                prod.stock = int(prod.stock or 0) - cant
                prod.save(update_fields=['stock'])

                monto_linea = Decimal(str(prod.precio_venta or 0)) * Decimal(str(cant))
                mov = HistorialMovimientoStock.objects.create(
                    producto=prod,
                    tipo_movimiento='venta',
                    cantidad=-cant,
                    stock_resultante=prod.stock,
                    ticket=ticket,
                    medio_pago=medio_pago,
                    monto_total=monto_linea,
                    motivo=f"Venta mostrador ({ticket})",
                    anulada=False,
                    usuario=usuario,
                )
                creados.append({'id_movimiento': f"db-{mov.id_movimiento}", 'productoId': str(prod.id_producto), 'stock': prod.stock})

            estado = serializar_estado_kiosco()
            estado['creados'] = creados
            estado['ticketGenerado'] = ticket
            return JsonResponse(estado)

        elif operacion == 'anular_venta':
            ticket = data.get('ticket')
            motivo = (data.get('motivo') or 'Cancelada en mostrador').strip()
            movs = HistorialMovimientoStock.objects.select_related('producto').filter(
                ticket=ticket,
                tipo_movimiento='venta',
                anulada=False
            )
            for mov in movs:
                prod = mov.producto
                cant_devuelta = abs(int(mov.cantidad or 0))
                prod.stock = int(prod.stock or 0) + cant_devuelta
                prod.save(update_fields=['stock'])

                mov.anulada = True
                mov.stock_resultante = prod.stock
                mov.motivo = motivo
                mov.save(update_fields=['anulada', 'stock_resultante', 'motivo'])

            return JsonResponse(serializar_estado_kiosco())

        elif operacion == 'recepcion':
            proveedor_nombre = (data.get('proveedor') or '').strip()
            remito = (data.get('remito') or '').strip()
            observacion = (data.get('observacion') or '').strip()
            
            remito_ref = f" (Remito {remito})" if remito else ""
            obs_ref = f" - Obs: {observacion}" if observacion else ""
            lineas = data.get('lineas') or []

            prov_obj = Proveedor.objects.filter(razon_social__iexact=proveedor_nombre).first()
            pedidos_abiertos = list(
                PedidoProveedor.objects.filter(
                    proveedor=prov_obj,
                    estado__in=['enviado', 'parcial']
                ).order_by('fecha_creacion')
            ) if prov_obj else []

            recepciones_por_pedido = {}

            for l in lineas:
                cant = abs(int(l.get('cant') or l.get('cantidad') or 0))
                if cant <= 0:
                    continue
                prod = buscar_producto_flexible(l.get('id') or l.get('productoId'), l.get('nombre'))
                if not prod:
                    continue

                # 1. Sumar stock físico en MySQL
                prod.stock = int(prod.stock or 0) + cant
                prod.save(update_fields=['stock'])

                # 2. Cruzar cantidades contra pedidos abiertos del proveedor (FIFO)
                restante = cant
                pedidos_impactados = []

                for ped in pedidos_abiertos:
                    if restante <= 0:
                        break
                    linea_ped = LineaPedido.objects.filter(
                        pedido=ped,
                        producto=prod
                    ).first()
                    if not linea_ped:
                        continue

                    pendiente = max(0, int(linea_ped.cantidad_pedida or 0) - int(linea_ped.cantidad_recibida or 0))
                    if pendiente <= 0:
                        continue

                    aplicar = min(pendiente, restante)
                    linea_ped.cantidad_recibida = int(linea_ped.cantidad_recibida or 0) + aplicar
                    linea_ped.save(update_fields=['cantidad_recibida'])
                    restante -= aplicar
                    pedidos_impactados.append(ped.numero_pedido)
                    recepciones_por_pedido.setdefault(ped.id_pedido, ped)

                ref_pedido = f" [{', '.join(pedidos_impactados)}]" if pedidos_impactados else ""

                # 3. Registrar movimiento de stock auditado
                HistorialMovimientoStock.objects.create(
                    producto=prod,
                    tipo_movimiento='compra_recibida',
                    cantidad=cant,
                    stock_resultante=prod.stock,
                    motivo=f"Recepción {proveedor_nombre}{remito_ref}{obs_ref}",
                    anulada=False,
                    usuario=usuario,
                )

            # 4. Registrar la recepción en RecepcionMercaderia y actualizar el estado de cada pedido
            if prov_obj and recepciones_por_pedido:
                recepcion_db = RecepcionMercaderia.objects.create(
                    proveedor=prov_obj,
                    remito=remito,
                    usuario_receptor=usuario,
                )
                recepcion_db.pedidos_afectados.set(list(recepciones_por_pedido.values()))

                for ped in recepciones_por_pedido.values():
                    lineas_ped = ped.lineas.all()
                    completo = all(
                        int(lp.cantidad_recibida or 0) >= int(lp.cantidad_pedida or 0)
                        for lp in lineas_ped
                    )
                    ped.estado = 'recibido' if completo else 'parcial'
                    ped.save(update_fields=['estado'])

            return JsonResponse(serializar_estado_kiosco())

        elif operacion == 'anular_recepcion':
            raw_id = str(data.get('movimiento_id') or '').replace('db-', '').strip()
            motivo = (data.get('motivo') or 'Error de carga').strip()
            mov = None
            if raw_id.isdigit():
                mov = HistorialMovimientoStock.objects.select_related('producto').filter(
                    id_movimiento=int(raw_id),
                    tipo_movimiento='compra_recibida',
                    anulada=False
                ).first()
            if not mov:
                prod_buscado = buscar_producto_flexible(data.get('producto_id'), data.get('nombre'))
                if prod_buscado:
                    mov = HistorialMovimientoStock.objects.select_related('producto').filter(
                        producto=prod_buscado,
                        tipo_movimiento='compra_recibida',
                        anulada=False
                    ).order_by('-fecha_hora').first()

            if mov:
                prod = mov.producto
                cant_restar = abs(int(mov.cantidad or 0))
                prod.stock = max(0, int(prod.stock or 0) - cant_restar)
                prod.save(update_fields=['stock'])

                mov.anulada = True
                mov.stock_resultante = prod.stock
                mov.motivo = f"{mov.motivo} | Cancelada: {motivo}"
                mov.save(update_fields=['anulada', 'stock_resultante', 'motivo'])

            return JsonResponse(serializar_estado_kiosco())

        elif operacion == 'ajuste':
            prod = buscar_producto_flexible(data.get('producto_id'), data.get('nombre'))
            tipo = data.get('tipo') or 'merma'
            cant = abs(int(data.get('cantidad') or 0))
            motivo = (data.get('motivo') or 'Ajuste en mostrador').strip()

            if prod and cant > 0:
                signo = 1 if tipo in ('devolucion', 'sobrante', 'ajuste_positivo') else -1
                prod.stock = max(0, int(prod.stock or 0) + (signo * cant))
                prod.save(update_fields=['stock'])

                HistorialMovimientoStock.objects.create(
                    producto=prod,
                    tipo_movimiento=tipo,
                    cantidad=signo * cant,
                    stock_resultante=prod.stock,
                    motivo=motivo,
                    anulada=False,
                    usuario=usuario,
                )

            return JsonResponse(serializar_estado_kiosco())

        elif operacion == 'enviar_notificacion':
            NotificacionSistema.objects.create(
                tipo='kiosco',
                titulo=(data.get('tipo') or 'Aviso de Kiosco').strip(),
                producto_relacionado=(data.get('producto') or 'General (Sin producto)').strip(),
                mensaje=(data.get('mensaje') or '').strip(),
                prioridad=(data.get('prioridad') or 'Normal').strip(),
                leida=False,
            )
            return JsonResponse(serializar_estado_kiosco())

        elif operacion == 'responder_notificacion':
            notif_id = str(data.get('id') or '').replace('db-', '').strip()
            respuesta = (data.get('respuesta') or '').strip()
            if notif_id.isdigit() and respuesta:
                NotificacionSistema.objects.filter(id=int(notif_id)).update(
                    respuesta_dueno=respuesta,
                    leida=True
                )
            return JsonResponse(serializar_estado_kiosco())

    return JsonResponse({'ok': False, 'error': 'Operación no reconocida'}, status=400)

















# =========================================================================
# MÓDULO DE CLASES Y RESERVAS (SINCRONIZACIÓN TRANSACCIONAL CON MYSQL)
# =========================================================================
CATEGORIA_ESTILO = {
    'Pilates': ('bg-[#e0f2fe]/95 text-[#075985] border border-sky-300', '🪷'),
    'Spinning': ('bg-[#ede9fe]/95 text-[#5b21b6] border border-purple-300', '🚴'),
    'Funcional': ('bg-[#d1fae5]/95 text-[#065f46] border border-emerald-300', '🏋️'),
    'Yoga': ('bg-[#f3e8ff]/95 text-[#6b21a8] border border-purple-300', '🧘'),
    'Boxeo': ('bg-[#fee2e2]/95 text-[#991b1b] border border-rose-300', '🥊'),
}

IMAGEN_FALLBACK_TIPO = {
    'Pilates': 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=700&q=80',
    'Spinning': 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=700&q=80',
    'Funcional': 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=700&q=80',
    'Yoga': 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=700&q=80',
    'Boxeo': 'https://images.unsplash.com/photo-1549719386-74dfcbf7dbed?auto=format&fit=crop&w=700&q=80',
}

DIAS_CORTO_PY = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']


def _py_day_to_js(py_day):
    """Convierte 0=Lun..6=Dom (Python/Django) a 0=Dom, 1=Lun..6=Sáb (JS Date.getDay)."""
    return (int(py_day) + 1) % 7


def _normalizar_telefono_wa(raw_cel):
    digitos = re.sub(r'\D', '', raw_cel or '')
    if not digitos:
        return '', 'Sin teléfono'
    wa = digitos if digitos.startswith('54') else (f'549{digitos}' if len(digitos) == 10 else digitos)
    return wa, raw_cel.strip()


def _semana_iso_key(fecha_obj):
    iso = fecha_obj.isocalendar()
    return f"{iso.year}-W{iso.week:02d}"


def _horarios_se_solapan(h_a, h_b):
    return h_a.hora_inicio < h_b.hora_fin and h_b.hora_inicio < h_a.hora_fin


def _resumen_horarios_clase(horarios):
    if not horarios:
        return 'Sin horarios asignados'
    dias = sorted({h.dia_semana for h in horarios})
    horas = sorted({h.hora_inicio.strftime('%H:%M') for h in horarios})
    if dias == [0, 1, 2, 3, 4, 5]:
        dias_txt = 'Lun a Sáb'
    elif dias == [0, 1, 2, 3, 4]:
        dias_txt = 'Lun a Vie'
    else:
        dias_txt = ', '.join(DIAS_CORTO_PY[d] for d in dias)
    horas_txt = f"Turno {horas[0]} hs" if len(horas) == 1 else f"Turnos de {horas[0]} a {horas[-1]} hs"
    return f"{dias_txt} • {horas_txt}"


def asegurar_catalogo_base_reservas():
    """
    Si aún no hay tipos de clase ni clases operativas en MySQL, crea el catálogo base
    con horarios reales y vincula accesos por defecto a los planes operativos existentes.
    """
    try:
        if TipoClase.objects.exists() and ClaseOperativa.objects.exists():
            return

        tipos_def = [
            ('Pilates', 'Clases de Pilates Reformer con reserva previa.', True),
            ('Spinning', 'Ciclismo indoor cardiovascular.', True),
            ('Funcional', 'Circuitos de fuerza, coordinación y HIIT.', True),
            ('Yoga', 'Movilidad, respiración y equilibrio.', True),
            ('Musculación', 'Acceso libre al salón de musculación (sin reserva).', False),
        ]
        mapa_tipos = {}
        for nombre, desc, req_res in tipos_def:
            t_obj, _ = TipoClase.objects.get_or_create(
                nombre_tipo=nombre,
                defaults={'descripcion': desc, 'requiere_reserva': req_res, 'activo': True},
            )
            mapa_tipos[nombre] = t_obj

        if not ClaseOperativa.objects.exists():
            clases_base = [
                ('Pilates Reformer', 'Pilates', 'Trabajo de alineación postural, control de core y flexibilidad en camillas reformer.', [0, 1, 2, 3, 4, 5], [8, 9, 10, 18, 19, 20], 12),
                ('Spinning Power', 'Spinning', 'Entrenamiento cardiovascular en bicicletas fijas con intervalos de ritmo y resistencia.', [0, 2, 4, 5], [8, 9, 18, 19, 20], 25),
                ('Entrenamiento Funcional', 'Funcional', 'Circuitos dinámicos de fuerza, coordinación y resistencia metabólica.', [0, 1, 2, 3, 4], [9, 10, 18, 19, 20], 20),
                ('Yoga Flow', 'Yoga', 'Secuencias fluidas de movilidad, respiración y equilibrio físico-mental.', [1, 3, 5], [9, 10, 18, 19], 20),
                ('HIIT & Cross Training', 'Funcional', 'Entrenamiento de alta intensidad enfocado en potencia atlética y resistencia aeróbica.', [0, 2, 4], [8, 18, 19, 20], 15),
            ]
            for nombre_c, tipo_key, desc_c, dias_py, horas_int, cupo in clases_base:
                cls_obj = ClaseOperativa.objects.create(
                    tipo_clase=mapa_tipos[tipo_key],
                    nombre_clase=nombre_c,
                    descripcion_clase=desc_c,
                    activo=True,
                )
                horarios_bulk = [
                    HorarioOperativo(
                        clase=cls_obj,
                        dia_semana=d,
                        hora_inicio=time(h, 0),
                        hora_fin=time(h + 1, 0),
                        cupo_maximo=cupo,
                        activo=True,
                    )
                    for d in dias_py
                    for h in horas_int
                ]
                HorarioOperativo.objects.bulk_create(horarios_bulk)

        # Vincular PlanAcceso por defecto si todavía no se configuraron accesos
        if not PlanAcceso.objects.exists():
            tipos_reservables = [t for t in mapa_tipos.values() if t.requiere_reserva]
            tipo_musc = mapa_tipos.get('Musculación')
            for plan in PlanOperativo.objects.filter(activo=True):
                n_low = (plan.nombre_plan or '').lower()
                if 'solo' in n_low and ('muscul' in n_low or 'gim' in n_low or 'gym' in n_low):
                    if tipo_musc:
                        PlanAcceso.objects.get_or_create(plan=plan, tipo_clase=tipo_musc, defaults={'max_clases_semana': None})
                    continue
                if 'pase libre' in n_low:
                    tope = None
                elif '2' in n_low:
                    tope = 2
                else:
                    tope = 3
                if tipo_musc and ('gym' in n_low or 'gim' in n_low or 'muscul' in n_low or 'libre' in n_low):
                    PlanAcceso.objects.get_or_create(plan=plan, tipo_clase=tipo_musc, defaults={'max_clases_semana': None})
                for tr in tipos_reservables:
                    if 'pilates' in n_low and 'clases' not in n_low and tr.nombre_tipo != 'Pilates':
                        continue
                    PlanAcceso.objects.get_or_create(plan=plan, tipo_clase=tr, defaults={'max_clases_semana': tope})
    except Exception as exc:
        print("Aviso al verificar catálogo base de reservas:", exc)


def _info_plan_y_cuota_socio(socio, hoy):
    insc = (
        socio.inscripciones
        .select_related('plan')
        .prefetch_related('plan__accesos__tipo_clase')
        .exclude(estado__in=['pendiente', 'anulada'])
        .order_by('-fecha_fin', '-id')
        .first()
    )
    if not insc or not insc.plan:
        return False, None, {
            'nombre': 'Sin plan activo',
            'alcance': 'Sin membresía registrada',
            'incluyeClases': False,
            'accesos': {},
        }

    cuota_paga = (insc.estado == 'activa') and (insc.fecha_fin >= hoy)
    plan = insc.plan
    accesos_reservables = {}
    for acc in plan.accesos.all():
        if acc.tipo_clase.activo and acc.tipo_clase.requiere_reserva:
            accesos_reservables[str(acc.tipo_clase_id)] = {
                'tipoNombre': acc.tipo_clase.nombre_tipo,
                'maxClasesSemana': acc.max_clases_semana,  # None = Ilimitado
            }

    incluye_clases = len(accesos_reservables) > 0
    if not incluye_clases:
        alcance = 'Su plan solo habilita Musculación'
    else:
        topes = {v['maxClasesSemana'] for v in accesos_reservables.values()}
        if topes == {None}:
            alcance = 'Acceso ilimitado a clases habilitadas'
        elif len(topes) == 1:
            t_val = next(iter(topes))
            alcance = f'Hasta {t_val} días/sem por cada tipo de clase'
        else:
            alcance = 'Según tope por disciplina del plan'

    return cuota_paga, insc.fecha_fin, {
        'nombre': plan.nombre_plan,
        'alcance': alcance,
        'incluyeClases': incluye_clases,
        'accesos': accesos_reservables,
    }


def _promover_primero_fifo(horario_obj, fecha_obj, usuario_op):
    ocupados = ReservaClase.objects.filter(
        horario=horario_obj,
        fecha_reserva=fecha_obj,
        estado__in=['CONFIRMADA', 'PROVISIONAL'],
        activo=True,
    ).count()
    if ocupados >= horario_obj.cupo_maximo:
        return None

    primero = (
        ReservaClase.objects.select_for_update()
        .select_related('socio__usuario', 'horario__clase')
        .filter(
            horario=horario_obj,
            fecha_reserva=fecha_obj,
            estado='EN_ESPERA',
            activo=True,
        )
        .order_by('created_at', 'id_reserva')
        .first()
    )
    if not primero:
        return None

    hoy = timezone.localdate()
    _, fecha_fin, _ = _info_plan_y_cuota_socio(primero.socio, hoy)
    cubierta = bool(fecha_fin and primero.fecha_reserva <= fecha_fin)
    primero.estado = 'CONFIRMADA' if cubierta else 'PROVISIONAL'
    primero.fecha_limite_pago = None if cubierta else fecha_fin
    primero.promoted_at = timezone.now()
    primero.save(update_fields=['estado', 'fecha_limite_pago', 'promoted_at'])

    AuditoriaReserva.objects.create(
        accion='PROMOCION_FIFO',
        reserva=primero,
        socio=primero.socio,
        horario=horario_obj,
        fecha_clase=fecha_obj,
        motivo=f'Promoción automática -> {primero.estado}',
        usuario=usuario_op,
    )

    wa_tel, tel_display = _normalizar_telefono_wa(primero.socio.usuario.celular)
    return {
        'socioNombre': f"{primero.socio.usuario.first_name} {primero.socio.usuario.last_name}".strip() or primero.socio.usuario.username,
        'telefono': wa_tel,
        'telefonoDisplay': tel_display,
        'claseNombre': horario_obj.clase.nombre_clase,
        'fecha': fecha_obj.isoformat(),
        'turno': horario_obj.hora_inicio.strftime('%H:%M'),
        'estado': primero.estado,
    }


def serializar_estado_reservas():
    hoy = timezone.localdate()

    # 1. Solo clases operativas activas cuyo TipoClase requiera reserva (excluye Musculación)
    clases_qs = (
        ClaseOperativa.objects
        .select_related('tipo_clase', 'profesor__usuario')
        .prefetch_related('horarios__profesor__usuario')
        .filter(activo=True, tipo_clase__activo=True, tipo_clase__requiere_reserva=True)
        .order_by('id_clase')
    )

    classes_list = []
    for c in clases_qs:
        horarios_activos = [h for h in c.horarios.all() if h.activo]
        tipo_nombre = c.tipo_clase.nombre_tipo
        pill_bg, pill_emoji = CATEGORIA_ESTILO.get(tipo_nombre, CATEGORIA_ESTILO['Funcional'])

        profe_titular = 'Staff Oeste Fitness'
        if c.profesor:
            u_p = c.profesor.usuario
            profe_titular = f"Prof. {u_p.first_name} {u_p.last_name}".strip()

        horarios_json = []
        cupos_distintos = set()
        for h in horarios_activos:
            profe_h = profe_titular
            if h.profesor:
                u_h = h.profesor.usuario
                profe_h = f"Prof. {u_h.first_name} {u_h.last_name}".strip()
            cupos_distintos.add(int(h.cupo_maximo))
            horarios_json.append({
                'id': str(h.id_horario),
                'diaJS': _py_day_to_js(h.dia_semana),
                'horaInicio': h.hora_inicio.strftime('%H:%M'),
                'horaFin': h.hora_fin.strftime('%H:%M'),
                'cupoMaximo': int(h.cupo_maximo),
                'profesor': profe_h,
            })

        if not cupos_distintos:
            spots_summary = 'Sin turnos activos'
            spots_max = 0
        elif len(cupos_distintos) == 1:
            spots_max = next(iter(cupos_distintos))
            spots_summary = f'{spots_max} cupos por turno'
        else:
            spots_max = max(cupos_distintos)
            spots_summary = f'{min(cupos_distintos)} a {spots_max} cupos según turno'

        classes_list.append({
            'id': str(c.id_clase),
            'tipoClaseId': str(c.tipo_clase_id),
            'name': c.nombre_clase,
            'category': tipo_nombre,
            'schedule': _resumen_horarios_clase(horarios_activos),
            'allowedDays': sorted({_py_day_to_js(h.dia_semana) for h in horarios_activos}),
            'shifts': sorted({h.hora_inicio.strftime('%H:%M') for h in horarios_activos}),
            'horarios': horarios_json,
            'spotsTotal': spots_max,
            'spotsSummary': spots_summary,
            'trainer': profe_titular,
            'description': c.descripcion_clase or f'Clases de {c.nombre_clase} en Oeste Fitness.',
            'pillBg': pill_bg,
            'pillEmoji': pill_emoji,
            'image': c.imagen.url if c.imagen else IMAGEN_FALLBACK_TIPO.get(tipo_nombre, IMAGEN_FALLBACK_TIPO['Funcional']),
        })

    # 2. Socios activos con su estado de cuota y matriz PlanAcceso
    socios_qs = (
        Socio.objects.select_related('usuario')
        .prefetch_related('inscripciones__plan__accesos__tipo_clase')
        .filter(usuario__is_active=True)
        .order_by('usuario__last_name', 'usuario__first_name')
    )
    clients_list = []
    for s in socios_qs:
        u = s.usuario
        cuota_paga, fecha_fin, plan_dict = _info_plan_y_cuota_socio(s, hoy)
        wa_tel, tel_display = _normalizar_telefono_wa(u.celular)
        clients_list.append({
            'id': str(s.usuario_id),
            'name': f"{u.first_name} {u.last_name}".strip() or u.username,
            'dni': u.dni,
            'code': f"Socio #{s.usuario_id:04d}",
            'telefono': wa_tel,
            'telefonoDisplay': tel_display,
            'cuotaPaga': cuota_paga,
            'cuotaPagadaHasta': fecha_fin.isoformat() if fecha_fin else '',
            'plan': plan_dict,
        })

    # 3. Reservas vigentes (CONFIRMADA, PROVISIONAL, EN_ESPERA)
    reservas_qs = (
        ReservaClase.objects
        .select_related('horario__clase__tipo_clase', 'socio__usuario')
        .filter(activo=True, estado__in=['CONFIRMADA', 'PROVISIONAL', 'EN_ESPERA'])
        .order_by('fecha_reserva', 'horario__hora_inicio', 'created_at')
    )
    reservas_list = []
    for r in reservas_qs:
        u = r.socio.usuario
        h = r.horario
        reservas_list.append({
            'id': str(r.id_reserva),
            'batchId': r.batch_id,
            'horarioId': str(r.horario_id),
            'claseId': str(h.clase_id),
            'tipoClaseId': str(h.clase.tipo_clase_id),
            'claseNombre': h.clase.nombre_clase,
            'socioId': str(r.socio_id),
            'socioNombre': f"{u.first_name} {u.last_name}".strip() or u.username,
            'fecha': r.fecha_reserva.isoformat(),
            'turno': h.hora_inicio.strftime('%H:%M'),
            'horaFin': h.hora_fin.strftime('%H:%M'),
            'diasLabel': r.dias_label or r.fecha_reserva.strftime('%d/%m'),
            'estado': r.estado,
            'fechaLimitePago': r.fecha_limite_pago.isoformat() if r.fecha_limite_pago else None,
            'createdAt': r.created_at.isoformat(),
        })

    return {
        'ok': True,
        'hoy': hoy.isoformat(),
        'classes': classes_list,
        'clients': clients_list,
        'reservas': reservas_list,
    }


@login_required
def api_reservas_sync(request):
    permitido, mensaje_error = recepcionista_en_horario_de_turno(request.user)
    if not permitido:
        return JsonResponse({'ok': False, 'error': mensaje_error}, status=403)

    asegurar_catalogo_base_reservas()

    if request.method == 'GET':
        return JsonResponse(serializar_estado_reservas())

    if request.method != 'POST':
        return JsonResponse({'ok': False, 'error': 'Método no permitido'}, status=405)

    try:
        data = json.loads(request.body.decode('utf-8'))
    except Exception:
        return JsonResponse({'ok': False, 'error': 'JSON inválido'}, status=400)

    operacion = data.get('operacion')
    usuario = request.user
    hoy = timezone.localdate()

    with transaction.atomic():
        # 1. CREAR RESERVAS (CONFIRMADA / PROVISIONAL / EN_ESPERA)
        if operacion == 'crear_reservas':
            clase_id = data.get('claseId')
            socio_id = data.get('socioId')
            sesiones = data.get('sesiones') or []  # [{fecha: 'YYYY-MM-DD', horarioId: '12'}]
            dias_label = (data.get('diasLabel') or '').strip()

            clase_obj = ClaseOperativa.objects.select_related('tipo_clase').filter(
                id_clase=clase_id, activo=True, tipo_clase__activo=True, tipo_clase__requiere_reserva=True
            ).first()
            socio_obj = Socio.objects.select_related('usuario').filter(usuario_id=socio_id).first()
            if not clase_obj or not socio_obj:
                return JsonResponse({'ok': False, 'error': 'Clase o socio no encontrado.'}, status=404)

            cuota_paga, fecha_fin, plan = _info_plan_y_cuota_socio(socio_obj, hoy)
            if not cuota_paga:
                return JsonResponse({'ok': False, 'error': 'Membresía con cuota pendiente de pago.'}, status=400)

            tipo_key = str(clase_obj.tipo_clase_id)
            if tipo_key not in plan['accesos']:
                msg = 'Su plan solo habilita Musculación.' if not plan['incluyeClases'] else f'Su plan no incluye clases de {clase_obj.tipo_clase.nombre_tipo}.'
                return JsonResponse({'ok': False, 'error': msg}, status=400)

            max_sem_tipo = plan['accesos'][tipo_key]['maxClasesSemana']  # None = ilimitado

            if not sesiones:
                return JsonResponse({'ok': False, 'error': 'Seleccioná al menos una fecha y horario.'}, status=400)

            # Bloquear horarios involucrados para evitar doble asignación de cupo concurrente
            horario_ids = sorted({int(s['horarioId']) for s in sesiones if str(s.get('horarioId', '')).isdigit()})
            horarios_map = {
                h.id_horario: h
                for h in HorarioOperativo.objects.select_for_update().filter(
                    id_horario__in=horario_ids, clase=clase_obj, activo=True
                )
            }

            pares_validados = []
            for s_item in sesiones:
                try:
                    f_obj = date.fromisoformat(s_item['fecha'])
                    h_id = int(s_item['horarioId'])
                except (KeyError, ValueError, TypeError):
                    return JsonResponse({'ok': False, 'error': 'Sesión con fecha u horario inválido.'}, status=400)
                h_obj = horarios_map.get(h_id)
                if not h_obj or h_obj.dia_semana != f_obj.weekday():
                    return JsonResponse({
                        'ok': False,
                        'error': f'El horario elegido no corresponde al día {f_obj.strftime("%d/%m")}.'
                    }, status=400)
                if f_obj < hoy:
                    return JsonResponse({'ok': False, 'error': 'No se pueden reservar fechas pasadas.'}, status=400)
                pares_validados.append((f_obj, h_obj))

            activas_socio = list(
                ReservaClase.objects.select_related('horario__clase').filter(
                    socio=socio_obj, activo=True, estado__in=['CONFIRMADA', 'PROVISIONAL', 'EN_ESPERA']
                )
            )

            # Validar solapamiento de rangos horarios (contra todas las actividades) y tope semanal por TipoClase
            conteo_tipo_por_sem = {}
            for r in activas_socio:
                if r.horario.clase.tipo_clase_id == clase_obj.tipo_clase_id:
                    wk = _semana_iso_key(r.fecha_reserva)
                    conteo_tipo_por_sem[wk] = conteo_tipo_por_sem.get(wk, 0) + 1

            for f_obj, h_obj in pares_validados:
                choque = next(
                    (r for r in activas_socio if r.fecha_reserva == f_obj and _horarios_se_solapan(r.horario, h_obj)),
                    None
                )
                if choque:
                    return JsonResponse({
                        'ok': False,
                        'error': f'Conflicto de horario: ya tiene {choque.horario.clase.nombre_clase} el {f_obj.strftime("%d/%m")} ({choque.horario.hora_inicio.strftime("%H:%M")} hs).'
                    }, status=400)

                if max_sem_tipo is not None:
                    wk = _semana_iso_key(f_obj)
                    nuevas_sem = sum(1 for d, _ in pares_validados if _semana_iso_key(d) == wk)
                    if conteo_tipo_por_sem.get(wk, 0) + nuevas_sem > max_sem_tipo:
                        return JsonResponse({
                            'ok': False,
                            'error': f'Según su plan, solo puede reservar hasta {max_sem_tipo} cupos por semana en {clase_obj.tipo_clase.nombre_tipo}.'
                        }, status=400)

            batch_id = f"b_{uuid.uuid4().hex[:8]}"
            creadas_estados = []
            for f_obj, h_obj in pares_validados:
                ocupados = ReservaClase.objects.filter(
                    horario=h_obj, fecha_reserva=f_obj,
                    estado__in=['CONFIRMADA', 'PROVISIONAL'], activo=True
                ).count()

                if ocupados >= h_obj.cupo_maximo:
                    estado_final, limite_pago = 'EN_ESPERA', None
                elif fecha_fin and f_obj <= fecha_fin:
                    estado_final, limite_pago = 'CONFIRMADA', None
                else:
                    estado_final, limite_pago = 'PROVISIONAL', fecha_fin

                nueva = ReservaClase.objects.create(
                    batch_id=batch_id,
                    socio=socio_obj,
                    horario=h_obj,
                    fecha_reserva=f_obj,
                    dias_label=dias_label or f_obj.strftime('%d/%m'),
                    estado=estado_final,
                    fecha_limite_pago=limite_pago,
                    activo=True,
                )
                AuditoriaReserva.objects.create(
                    accion='ALTA_RESERVA',
                    reserva=nueva,
                    socio=socio_obj,
                    horario=h_obj,
                    fecha_clase=f_obj,
                    motivo=f'Alta en estado {estado_final}',
                    usuario=usuario,
                )
                creadas_estados.append(estado_final)

            resp = serializar_estado_reservas()
            resp['creadas'] = creadas_estados
            return JsonResponse(resp)

        # 2. BAJA INDIVIDUAL AUDITADA + PROMOCIÓN FIFO
        elif operacion == 'cancelar_reserva':
            res_id = data.get('reservaId')
            motivo = (data.get('motivo') or 'Pedido del socio').strip()
            nota = (data.get('nota') or '').strip()

            target = ReservaClase.objects.select_for_update().select_related('horario__clase', 'socio').filter(
                id_reserva=res_id, activo=True
            ).exclude(estado='CANCELADA').first()
            if not target:
                return JsonResponse({'ok': False, 'error': 'Reserva no encontrada.'}, status=404)

            horario_locked = HorarioOperativo.objects.select_for_update().get(id_horario=target.horario_id)
            era_activa = target.estado in ('CONFIRMADA', 'PROVISIONAL')

            target.estado = 'CANCELADA'
            target.activo = False
            target.cancel_reason = motivo
            target.cancel_note = nota
            target.canceled_at = timezone.now()
            target.canceled_by = usuario
            target.save(update_fields=['estado', 'activo', 'cancel_reason', 'cancel_note', 'canceled_at', 'canceled_by'])

            AuditoriaReserva.objects.create(
                accion='BAJA_RESERVA',
                reserva=target,
                socio=target.socio,
                horario=horario_locked,
                fecha_clase=target.fecha_reserva,
                motivo=motivo,
                nota=nota,
                usuario=usuario,
            )

            promoted = _promover_primero_fifo(horario_locked, target.fecha_reserva, usuario) if era_activa else None
            resp = serializar_estado_reservas()
            resp['promoted'] = promoted
            return JsonResponse(resp)

        # 3. BAJA DE LOTE COMPLETO (DESDE PASO 2)
        elif operacion == 'cancelar_lote':
            batch_id = data.get('batchId')
            motivo = (data.get('motivo') or 'Pedido del socio').strip()
            nota = (data.get('nota') or '').strip()

            afectadas = list(
                ReservaClase.objects.select_for_update().select_related('horario__clase', 'socio')
                .filter(batch_id=batch_id, activo=True).exclude(estado='CANCELADA')
            )
            promoted_list = []
            for r in afectadas:
                h_locked = HorarioOperativo.objects.select_for_update().get(id_horario=r.horario_id)
                era_activa = r.estado in ('CONFIRMADA', 'PROVISIONAL')
                r.estado = 'CANCELADA'
                r.activo = False
                r.cancel_reason = motivo
                r.cancel_note = nota
                r.canceled_at = timezone.now()
                r.canceled_by = usuario
                r.save(update_fields=['estado', 'activo', 'cancel_reason', 'cancel_note', 'canceled_at', 'canceled_by'])

                AuditoriaReserva.objects.create(
                    accion='BAJA_LOTE',
                    reserva=r,
                    socio=r.socio,
                    horario=h_locked,
                    fecha_clase=r.fecha_reserva,
                    motivo=motivo,
                    nota=nota,
                    usuario=usuario,
                )
                if era_activa:
                    p = _promover_primero_fifo(h_locked, r.fecha_reserva, usuario)
                    if p:
                        promoted_list.append(p)

            resp = serializar_estado_reservas()
            resp['promotedList'] = promoted_list
            return JsonResponse(resp)

        # 4. REPROGRAMACIÓN ATÓMICA (LIBERA TURNO VIEJO Y PROMUEVE FIFO)
        elif operacion == 'reprogramar':
            old_id = data.get('reservaId')
            try:
                nueva_fecha = date.fromisoformat(data.get('nuevaFecha'))
                nuevo_horario_id = int(data.get('nuevoHorarioId'))
            except (TypeError, ValueError):
                return JsonResponse({'ok': False, 'error': 'Fecha u horario de destino inválido.'}, status=400)

            old_res = ReservaClase.objects.select_for_update().select_related('horario__clase', 'socio').filter(
                id_reserva=old_id, activo=True
            ).exclude(estado='CANCELADA').first()
            if not old_res:
                return JsonResponse({'ok': False, 'error': 'Reserva original no encontrada.'}, status=404)

            if old_res.fecha_reserva == nueva_fecha and old_res.horario_id == nuevo_horario_id:
                return JsonResponse({'ok': False, 'error': 'Seleccioná una fecha u horario distinto al turno actual.'}, status=400)

            old_horario = HorarioOperativo.objects.select_for_update().get(id_horario=old_res.horario_id)
            new_horario = HorarioOperativo.objects.select_for_update().filter(
                id_horario=nuevo_horario_id, clase_id=old_horario.clase_id, activo=True
            ).first()
            if not new_horario or new_horario.dia_semana != nueva_fecha.weekday():
                return JsonResponse({'ok': False, 'error': 'El horario seleccionado no existe para esa fecha.'}, status=400)

            # Validar solapamiento contra otras reservas del socio
            otras_dia = ReservaClase.objects.select_related('horario__clase').filter(
                socio=old_res.socio, fecha_reserva=nueva_fecha, activo=True,
                estado__in=['CONFIRMADA', 'PROVISIONAL', 'EN_ESPERA']
            ).exclude(id_reserva=old_res.id_reserva)
            for otra in otras_dia:
                if _horarios_se_solapan(otra.horario, new_horario):
                    return JsonResponse({
                        'ok': False,
                        'error': f'Conflicto de horario: ya tiene {otra.horario.clase.nombre_clase} en ese turno.'
                    }, status=400)

            era_activa = old_res.estado in ('CONFIRMADA', 'PROVISIONAL')
            old_fecha = old_res.fecha_reserva

            old_res.estado = 'CANCELADA'
            old_res.activo = False
            old_res.cancel_reason = 'Cambio de horario'
            old_res.cancel_note = f'Reprogramada para {nueva_fecha.strftime("%d/%m")} {new_horario.hora_inicio.strftime("%H:%M")} hs'
            old_res.canceled_at = timezone.now()
            old_res.canceled_by = usuario
            old_res.save(update_fields=['estado', 'activo', 'cancel_reason', 'cancel_note', 'canceled_at', 'canceled_by'])

            _, fecha_fin, _ = _info_plan_y_cuota_socio(old_res.socio, hoy)
            ocupados_nuevo = ReservaClase.objects.filter(
                horario=new_horario, fecha_reserva=nueva_fecha,
                estado__in=['CONFIRMADA', 'PROVISIONAL'], activo=True
            ).count()
            if ocupados_nuevo >= new_horario.cupo_maximo:
                nuevo_estado, limite_pago = 'EN_ESPERA', None
            elif fecha_fin and nueva_fecha <= fecha_fin:
                nuevo_estado, limite_pago = 'CONFIRMADA', None
            else:
                nuevo_estado, limite_pago = 'PROVISIONAL', fecha_fin

            nueva_res = ReservaClase.objects.create(
                batch_id=f"b_{uuid.uuid4().hex[:8]}",
                socio=old_res.socio,
                horario=new_horario,
                fecha_reserva=nueva_fecha,
                dias_label=nueva_fecha.strftime('%d/%m'),
                estado=nuevo_estado,
                fecha_limite_pago=limite_pago,
                reprogramada_desde=old_res,
                activo=True,
            )
            AuditoriaReserva.objects.create(
                accion='REPROGRAMACION',
                reserva=nueva_res,
                socio=old_res.socio,
                horario=new_horario,
                fecha_clase=nueva_fecha,
                motivo='Cambio de horario',
                nota=f'Desde {old_fecha.isoformat()} {old_horario.hora_inicio.strftime("%H:%M")} -> {nueva_fecha.isoformat()} {new_horario.hora_inicio.strftime("%H:%M")}',
                usuario=usuario,
            )

            promoted = _promover_primero_fifo(old_horario, old_fecha, usuario) if era_activa else None
            resp = serializar_estado_reservas()
            resp['promoted'] = promoted
            resp['nuevoEstado'] = nuevo_estado
            return JsonResponse(resp)

        # 5. PROMOCIÓN MANUAL DESDE LISTA DE ESPERA
        elif operacion == 'promover_espera':
            res_id = data.get('reservaId')
            target = ReservaClase.objects.select_for_update().select_related('horario__clase', 'socio__usuario').filter(
                id_reserva=res_id, estado='EN_ESPERA', activo=True
            ).first()
            if not target:
                return JsonResponse({'ok': False, 'error': 'Registro no encontrado en lista de espera.'}, status=404)

            h_locked = HorarioOperativo.objects.select_for_update().get(id_horario=target.horario_id)
            ocupados = ReservaClase.objects.filter(
                horario=h_locked, fecha_reserva=target.fecha_reserva,
                estado__in=['CONFIRMADA', 'PROVISIONAL'], activo=True
            ).count()
            if ocupados >= h_locked.cupo_maximo:
                return JsonResponse({
                    'ok': False,
                    'error': f'La sesión está completa ({ocupados}/{h_locked.cupo_maximo}). Dá de baja un inscripto primero.'
                }, status=400)

            _, fecha_fin, _ = _info_plan_y_cuota_socio(target.socio, hoy)
            cubierta = bool(fecha_fin and target.fecha_reserva <= fecha_fin)
            target.estado = 'CONFIRMADA' if cubierta else 'PROVISIONAL'
            target.fecha_limite_pago = None if cubierta else fecha_fin
            target.promoted_at = timezone.now()
            target.save(update_fields=['estado', 'fecha_limite_pago', 'promoted_at'])

            AuditoriaReserva.objects.create(
                accion='PROMOCION_MANUAL',
                reserva=target,
                socio=target.socio,
                horario=h_locked,
                fecha_clase=target.fecha_reserva,
                motivo='Promoción manual por recepción',
                usuario=usuario,
            )

            wa_tel, tel_display = _normalizar_telefono_wa(target.socio.usuario.celular)
            resp = serializar_estado_reservas()
            resp['promoted'] = {
                'socioNombre': f"{target.socio.usuario.first_name} {target.socio.usuario.last_name}".strip() or target.socio.usuario.username,
                'telefono': wa_tel,
                'telefonoDisplay': tel_display,
                'claseNombre': h_locked.clase.nombre_clase,
                'fecha': target.fecha_reserva.isoformat(),
                'turno': h_locked.hora_inicio.strftime('%H:%M'),
                'estado': target.estado,
            }
            return JsonResponse(resp)

        # 6. VENCIMIENTO AUTOMÁTICO DE RESERVAS PROVISIONALES
        elif operacion == 'vencer_provisionales':
            forzar = bool(data.get('forzarTodas', False))
            provisionales = list(
                ReservaClase.objects.select_for_update().select_related('horario__clase', 'socio')
                .filter(estado='PROVISIONAL', activo=True)
            )
            a_vencer = [
                r for r in provisionales
                if forzar or (r.fecha_limite_pago and r.fecha_limite_pago < hoy)
            ]
            promoted_list = []
            for r in a_vencer:
                h_locked = HorarioOperativo.objects.select_for_update().get(id_horario=r.horario_id)
                r.estado = 'CANCELADA'
                r.activo = False
                r.cancel_reason = 'Vencimiento de cuota (Automático)'
                r.canceled_at = timezone.now()
                r.canceled_by = usuario
                r.save(update_fields=['estado', 'activo', 'cancel_reason', 'canceled_at', 'canceled_by'])

                AuditoriaReserva.objects.create(
                    accion='VENCIMIENTO_AUTOMATICO',
                    reserva=r,
                    socio=r.socio,
                    horario=h_locked,
                    fecha_clase=r.fecha_reserva,
                    motivo='Vencimiento de cuota',
                    usuario=usuario,
                )
                p = _promover_primero_fifo(h_locked, r.fecha_reserva, usuario)
                if p:
                    promoted_list.append(p)

            resp = serializar_estado_reservas()
            resp['vencidas'] = len(a_vencer)
            resp['pendientesFuturas'] = len(provisionales) - len(a_vencer)
            resp['promotedList'] = promoted_list
            return JsonResponse(resp)

    return JsonResponse({'ok': False, 'error': 'Operación no reconocida'}, status=400)










# =========================================================================
# VISTAS DE PÁGINAS DE LA RECEPCIONISTA
# =========================================================================

@login_required
@solo_en_turno_activo
def inicio_recepcion(request):
    return render(request, 'inicio.html', {'active_tab': 'inicio'})


@login_required
@solo_en_turno_activo
def clientes_recepcion(request):
    return render(request, 'clientes.html', {'active_tab': 'clientes'})


@login_required
@solo_en_turno_activo
def pagos_recepcion(request):
    return render(request, 'pagos.html', {'active_tab': 'pagos'})


@login_required
@solo_en_turno_activo
def clases_reservas_recepcion(request):
    asegurar_catalogo_base_reservas()
    return render(request, 'clases_reservas.html', {'active_tab': 'clases_reservas'})


@login_required
@solo_en_turno_activo
def kiosco_recepcion(request):
    # Garantiza que los 8 productos y 6 proveedores existan en MySQL antes de renderizar
    asegurar_catalogo_base_kiosco()

    ahora = timezone.now()
    productos_qs = Producto.objects.select_related('proveedor').filter(
        activo=True
    ).exclude(proveedor__activo=False).order_by('id_producto')
    proveedores_activos = list(
        Proveedor.objects.filter(activo=True).order_by('razon_social').values_list('razon_social', flat=True)
    )
    proveedores_qs = Proveedor.objects.filter(activo=True).order_by('razon_social')

    ventas_mes_qs = HistorialMovimientoStock.objects.filter(
        tipo_movimiento='venta',
        anulada=False,
        fecha_hora__year=ahora.year,
        fecha_hora__month=ahora.month
    ).values('producto_id').annotate(total_vendido=Sum('cantidad'))
    mapa_ventas = {item['producto_id']: abs(item['total_vendido'] or 0) for item in ventas_mes_qs}

    for p in productos_qs:
        p.ventas_mes_calc = mapa_ventas.get(p.id_producto, 0)

    movimientos_turno = HistorialMovimientoStock.objects.select_related('producto', 'usuario').order_by('-fecha_hora')[:100]
    notificaciones_enviadas = NotificacionSistema.objects.filter(tipo='kiosco').order_by('-fecha_creacion')[:60]

    context = {
        'active_tab': 'kiosco',
        'productos': productos_qs,
        'proveedores': proveedores_qs,
        'movimientos_turno': movimientos_turno,
        'notificaciones_enviadas': notificaciones_enviadas,
    }
    return render(request, 'kiosco.html', context)


@login_required
@solo_en_turno_activo
def caja_recepcion(request):
    return render(request, 'caja.html', {'active_tab': 'caja'})


@login_required
@solo_en_turno_activo
def perfil_recepcion(request):
    return render(request, 'perfil.html', {'active_tab': 'perfil'})















@login_required
@solo_en_turno_activo
def consultas_recepcion(request):
    """Bandeja de consultas web del front con paginación (5/pág) y respuesta directa por SMTP."""
    if request.method == 'POST':
        consulta_id = request.POST.get('consulta_id')
        asunto_resp = (request.POST.get('asunto_respuesta') or '').strip()
        cuerpo_resp = (request.POST.get('mensaje_respuesta') or '').strip()
        page_actual = request.POST.get('page', '1')
        estado_actual = request.POST.get('estado', '')

        consulta = get_object_or_404(ConsultaContacto, id=consulta_id)

        if not cuerpo_resp:
            messages.error(request, 'Escribí un mensaje antes de enviar la respuesta.')
        else:
            asunto_final = asunto_resp or f"Re: {consulta.asunto} — Oeste Fitness Club"
            remitente_nombre = (request.user.get_full_name() or request.user.username).strip()
            html_respuesta = render_to_string('email_respuesta_cliente.html', {
                'nombre': consulta.nombre,
                'asunto_original': consulta.asunto,
                'respuesta': cuerpo_resp,
                'mensaje_original': consulta.mensaje,
                'remitente_nombre': remitente_nombre,
            })
            try:
                reply_destino = getattr(settings, 'CONTACT_EMAIL', '') or settings.DEFAULT_FROM_EMAIL
                if getattr(settings, 'BREVO_API_KEY', ''):
                    ok_envio = enviar_correo_brevo(
                        asunto_final,
                        html_respuesta,
                        consulta.email,
                        reply_to=reply_destino,
                    )
                    if not ok_envio:
                        raise RuntimeError('Brevo no pudo enviar el correo. Verificá API Key y remitente.')
                else:
                    correo = EmailMessage(
                        subject=asunto_final,
                        body=html_respuesta,
                        from_email=settings.DEFAULT_FROM_EMAIL,
                        to=[consulta.email],
                        reply_to=[reply_destino],
                    )
                    correo.content_subtype = 'html'
                    correo.send(fail_silently=False)

                consulta.respondida = True
                consulta.respuesta = cuerpo_resp
                consulta.fecha_respuesta = timezone.now()
                consulta.respondida_por = request.user
                consulta.save(update_fields=['respondida', 'respuesta', 'fecha_respuesta', 'respondida_por'])

                messages.success(request, f'Respuesta enviada por correo a {consulta.email}.')
            except Exception as exc:
                messages.error(request, f'No se pudo enviar el correo a {consulta.email}: {exc}')

        query_params = []
        if estado_actual:
            query_params.append(f'estado={estado_actual}')
        if page_actual and page_actual != '1':
            query_params.append(f'page={page_actual}')
        qs_str = f"?{'&'.join(query_params)}" if query_params else ''
        return redirect(f"{request.path}{qs_str}")

    estado = request.GET.get('estado', '').strip()
    q = request.GET.get('q', '').strip()

    base_qs = ConsultaContacto.objects.select_related('respondida_por').all().order_by('-fecha')
    total_consultas = base_qs.count()
    total_pendientes = base_qs.filter(respondida=False).count()
    total_respondidas = base_qs.filter(respondida=True).count()

    consultas_qs = base_qs
    if estado == 'pendientes':
        consultas_qs = consultas_qs.filter(respondida=False)
    elif estado == 'respondidas':
        consultas_qs = consultas_qs.filter(respondida=True)

    if q:
        consultas_qs = consultas_qs.filter(
            Q(nombre__icontains=q)
            | Q(apellido__icontains=q)
            | Q(email__icontains=q)
            | Q(asunto__icontains=q)
            | Q(mensaje__icontains=q)
        )

    paginator = Paginator(consultas_qs, 5)
    page_number = request.GET.get('page')
    mensajes = paginator.get_page(page_number)

    return render(request, 'consultas.html', {
        'active_tab': 'consultas',
        'mensajes': mensajes,
        'estado': estado,
        'q': q,
        'total_consultas': total_consultas,
        'total_pendientes': total_pendientes,
        'total_respondidas': total_respondidas,
    })