from django.contrib.auth.models import Group
from django.db.models import Sum, F, RestrictedError
from django.shortcuts import render, get_object_or_404, redirect
from django.utils.text import slugify
from django.contrib import messages
from collections import defaultdict
from decimal import Decimal, InvalidOperation
from django.utils import timezone
from front.models import Resena, FotoInstalacion, FotoComunidad, Profesor, Plan, BeneficioPlan, HistorialPrecioPlan
from front.models import Clase, HorarioClase, ConfiguracionContacto, PreguntaFrecuente
from .forms import ClaseLandingForm, CarruselFormSet, RedSocialFormSet
from gerente.models import Empleado, PlanOperativo, Usuario, Localidad, Domicilio, Especialidad, TipoClase, PlanAcceso

import json
from django.db import transaction
from django.http import JsonResponse
from gerente.models import Producto, Proveedor, HistorialMovimientoStock
from gerente.models import PedidoProveedor, LineaPedido, RecepcionMercaderia, NotificacionSistema

from datetime import datetime, timedelta
from functools import wraps
from django.contrib.auth import logout
from django.utils import timezone
from gerente.models import TurnoEmpleado

from django.contrib.auth.decorators import login_required

from django.db.models.deletion import ProtectedError, RestrictedError
from django.shortcuts import get_object_or_404, redirect, render
from .forms import PlanOperativoForm
from .models import PlanOperativo

from socio.models import Queja

def recepcionista_en_horario_de_turno(user, tolerancia_minutos=10):
    """
    Verifica si el recepcionista está dentro de su franja horaria en TurnoEmpleado,
    otorgando 10 minutos de tolerancia antes del inicio y después del cierre.
    """
    if not user.is_authenticated:
        return False, "Debes iniciar sesión."

    # El Dueño / Gerente / Superusuario tiene acceso libre 24/7
    if user.is_superuser or user.groups.filter(name__in=['Dueño', 'Gerente', 'Administrador']).exists():
        return True, None

    if not hasattr(user, 'perfil_empleado'):
        return False, "Tu usuario no posee un perfil de empleado activo."

    ahora_local = timezone.localtime(timezone.now())
    fecha_hoy = ahora_local.date()
    dia_actual = ahora_local.weekday()  # 0 = Lunes ... 5 = Sábado, 6 = Domingo
    ahora_naive = ahora_local.replace(tzinfo=None)
    margen = timedelta(minutes=tolerancia_minutos)

    turnos_hoy = TurnoEmpleado.objects.filter(
        empleado=user.perfil_empleado,
        dia_semana=dia_actual
    )

    for turno in turnos_hoy:
        inicio_dt = datetime.combine(fecha_hoy, turno.hora_inicio) - margen
        fin_dt = datetime.combine(fecha_hoy, turno.hora_fin) + margen

        if inicio_dt <= ahora_naive <= fin_dt:
            return True, None

    if turnos_hoy.exists():
        franjas = ", ".join([
            f"{t.hora_inicio.strftime('%H:%M')} a {t.hora_fin.strftime('%H:%M')} hs"
            for t in turnos_hoy
        ])
        return (
            False,
            f"Acceso fuera de horario. Tu turno de hoy es de {franjas} "
            f"(habilitado desde {tolerancia_minutos} min antes)."
        )

    return False, "No tenés turnos asignados para el día de hoy."


def solo_en_turno_activo(view_func):
    """Decorador para proteger las vistas del panel de Recepción."""
    @wraps(view_func)
    def _wrapped_view(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return redirect('login_front')

        permitido, mensaje_error = recepcionista_en_horario_de_turno(request.user)
        if not permitido:
            logout(request)
            messages.error(request, mensaje_error)
            return redirect('login_front')

        return view_func(request, *args, **kwargs)
    return _wrapped_view


def solo_gerencia(view_func):
    """Exige sesión activa y rol de Dueño/Gerente/Administrador o staff."""
    @wraps(view_func)
    @login_required
    def _wrapped_view(request, *args, **kwargs):
        es_gerencia = (
            request.user.is_superuser
            or request.user.is_staff
            or request.user.groups.filter(name__in=['Dueño', 'Gerente', 'Administrador']).exists()
        )
        if not es_gerencia:
            messages.error(request, 'No tenés permisos para acceder al panel de gerencia.')
            if request.user.groups.filter(name__in=['Recepcionista', 'Recepcionistas']).exists():
                return redirect('recepcionista:inicio')
            return redirect('socio_inicio')
        return view_func(request, *args, **kwargs)
    return _wrapped_view




@solo_gerencia
def dashboard_gerencia(request):
    return render(request, 'dashboard_estrat_gico_ejecutivo.html')


@solo_gerencia
def finanzas_gerencia(request):
    return render(request, 'oeste_club_finanzas.html')


@solo_gerencia
def clientes_gerencia(request):
    return render(request, 'oeste_club_clientes.html')


@solo_gerencia
def clases_gerencia(request):
    if request.method == 'POST':
        accion = request.POST.get('accion', 'crear')
        
        # 1. ELIMINAR CLASE
        if accion == 'eliminar':
            clase_id = request.POST.get('clase_id')
            clase = get_object_or_404(Clase, id=clase_id)
            nombre_borrado = clase.nombre
            clase.delete()
            messages.success(request, f'La clase "{nombre_borrado}" fue eliminada correctamente.')
            return redirect('clases')

        # 2. CREAR O EDITAR CLASE
        nombre_clase = request.POST.get('nombre', '').strip()
        clase_id = request.POST.get('clase_id')
        
        if accion == 'editar' and clase_id:
            clase = get_object_or_404(Clase, id=clase_id)
            clase.nombre = nombre_clase
            clase.slug = slugify(nombre_clase)
            clase.save()
            # Limpiamos los horarios anteriores para guardar la grilla actualizada
            clase.horarios.all().delete()
            msg_txt = f'¡La clase "{nombre_clase}" fue actualizada con éxito!'
        else:
            clase = Clase.objects.create(
                nombre=nombre_clase,
                slug=slugify(nombre_clase)
            )
            msg_txt = f'¡La clase "{nombre_clase}" fue creada exitosamente!'

        # Guardar grilla de horarios
        dias_list = request.POST.getlist('dias[]')
        turnos_list = request.POST.getlist('turnos[]')
        duracion_list = request.POST.getlist('duracion[]')

        for d, t, dur in zip(dias_list, turnos_list, duracion_list):
            if d.strip() and t.strip():
                HorarioClase.objects.create(
                    clase=clase,
                    dias=d.strip(),
                    turnos=t.strip(),
                    duracion=dur.strip() if dur.strip() else '60 min'
                )

        messages.success(request, msg_txt)
        return redirect('clases')

    clases = Clase.objects.all().prefetch_related('horarios')
    profesores = Empleado.objects.filter(usuario__groups__name='Profesor', usuario__is_active=True)
    return render(request, 'oeste_club_clases.html', {'clases': clases, 'profesores': profesores})








@solo_gerencia
def kiosco_gerencia(request):
    if request.method == 'POST':
        accion = request.POST.get('accion')
        producto_id = request.POST.get('producto_id')

        # A. ELIMINAR O DESACTIVAR PRODUCTO (SOFT DELETE LÓGICO)
        if accion == 'eliminar':
            producto = get_object_or_404(Producto, id_producto=producto_id)
            nombre_borrado = producto.nombre_producto

            if producto.detallepagoproducto_set.exists() or producto.movimientos.exists():
                producto.activo = False
                if producto.stock > 0:
                    HistorialMovimientoStock.objects.create(
                        producto=producto,
                        tipo_movimiento='merma',
                        cantidad=-producto.stock,
                        stock_resultante=0,
                        motivo="Desactivación de producto (Baja lógica)",
                        usuario=request.user if request.user.is_authenticated else None
                    )
                    producto.stock = 0
                producto.save()
                messages.warning(request, f'El producto "{nombre_borrado}" tiene historial. Fue desactivado y ocultado del mostrador.')
            else:
                producto.delete()
                messages.success(request, f'El producto "{nombre_borrado}" fue eliminado definitivamente del catálogo.')

            return redirect('kiosco')

        # CAPTURA Y VALIDACIÓN DE DATOS DEL FORMULARIO
        nombre = request.POST.get('nombre_producto', '').strip()
        codigo_barras = request.POST.get('codigo_barras', '').strip() or None
        descripcion = request.POST.get('descripcion', '').strip()
        categoria = request.POST.get('categoria', 'suplementos')

        precio_venta_str = request.POST.get('precio_venta', '0').replace(',', '.')
        precio_costo_str = request.POST.get('precio_costo', '0').replace(',', '.') or '0'
        stock_str = request.POST.get('stock', '0')
        stock_minimo_str = request.POST.get('stock_minimo', '10')

        activo = request.POST.get('activo') == 'on'
        imagen_subida = request.FILES.get('imagen')

        proveedor_id = request.POST.get('proveedor_id')
        proveedor_obj = Proveedor.objects.filter(id_proveedor=proveedor_id).first() if proveedor_id else None
        if not proveedor_obj and proveedor_id:
            proveedor_obj = Proveedor.objects.filter(razon_social=proveedor_id).first()

        if codigo_barras:
            qs_ean = Producto.objects.filter(codigo_barras=codigo_barras)
            if accion == 'editar' and producto_id:
                qs_ean = qs_ean.exclude(id_producto=producto_id)
            if qs_ean.exists():
                messages.error(request, f'El código de barras "{codigo_barras}" ya pertenece a otro producto.')
                return redirect('kiosco')

        try:
            precio_venta = Decimal(precio_venta_str)
            precio_costo = Decimal(precio_costo_str)
            stock = int(stock_str)
            stock_minimo = int(stock_minimo_str)
        except (InvalidOperation, ValueError):
            messages.error(request, 'Precios o stock con valores numéricos inválidos.')
            return redirect('kiosco')

        # B. EDITAR PRODUCTO EXISTENTE
        if accion == 'editar' and producto_id:
            producto = get_object_or_404(Producto, id_producto=producto_id)
            producto.nombre_producto = nombre
            producto.codigo_barras = codigo_barras
            producto.descripcion = descripcion
            producto.categoria = categoria
            producto.precio_venta = precio_venta
            producto.precio_costo = precio_costo
            producto.stock_minimo = stock_minimo
            producto.activo = activo
            producto.proveedor = proveedor_obj
            if imagen_subida:
                producto.imagen = imagen_subida
            producto.save()
            messages.success(request, f'Producto "{nombre}" actualizado correctamente.')

        # C. CREAR NUEVO PRODUCTO
        elif accion == 'crear':
            nuevo_prod = Producto.objects.create(
                nombre_producto=nombre,
                codigo_barras=codigo_barras,
                descripcion=descripcion,
                categoria=categoria,
                precio_venta=precio_venta,
                precio_costo=precio_costo,
                stock=stock,
                stock_minimo=stock_minimo,
                activo=activo,
                proveedor=proveedor_obj,
                imagen=imagen_subida
            )
            if stock > 0:
                HistorialMovimientoStock.objects.create(
                    producto=nuevo_prod,
                    tipo_movimiento='stock_inicial',
                    cantidad=stock,
                    stock_resultante=stock,
                    motivo='Carga de inventario inicial',
                    usuario=request.user if request.user.is_authenticated else None
                )
            messages.success(request, f'Producto "{nombre}" agregado al inventario.')

        return redirect('kiosco')

    # CONSULTAS Y MÉTRICAS (MÉTODO GET)
    ahora = timezone.now()
    productos = Producto.objects.select_related('proveedor').all().order_by('-id_producto')
    proveedores = Proveedor.objects.filter(activo=True).order_by('razon_social')
    movimientos_db = HistorialMovimientoStock.objects.select_related('producto', 'usuario').order_by('-fecha_hora')[:150]
    pedidos_db = PedidoProveedor.objects.select_related('proveedor', 'usuario_creador').prefetch_related('lineas__producto', 'recepciones__usuario_receptor').order_by('-fecha_creacion')[:100]

    # Calcular ventas del mes actual por producto
    ventas_mes_qs = HistorialMovimientoStock.objects.filter(
        tipo_movimiento='venta',
        anulada=False,
        fecha_hora__year=ahora.year,
        fecha_hora__month=ahora.month
    ).values('producto_id').annotate(total_vendido=Sum('cantidad'))
    mapa_ventas_mes = {item['producto_id']: abs(item['total_vendido'] or 0) for item in ventas_mes_qs}
    for p in productos:
        p.ventas_mes_calc = mapa_ventas_mes.get(p.id_producto, 0)

    total_productos = productos.count()
    productos_activos = productos.filter(activo=True).count()
    stock_critico = productos.filter(activo=True, stock__lt=F('stock_minimo')).count()
    valorizacion_total = sum(p.precio_venta * p.stock for p in productos.filter(activo=True))

    context = {
        'productos': productos,
        'proveedores': proveedores,
        'movimientos_db': movimientos_db,
        'pedidos_db': pedidos_db,
        'total_productos': total_productos,
        'productos_activos': productos_activos,
        'stock_critico': stock_critico,
        'valorizacion_total': valorizacion_total,
    }
    return render(request, 'oeste_club_kiosco.html', context)




@solo_en_turno_activo
@transaction.atomic
def api_kiosco_operacion(request):
    """Endpoint transaccional para Ventas, Cancelaciones, Ajustes, Recepción Ciega y Notificaciones."""
    if request.method != 'POST':
        return JsonResponse({'ok': False, 'error': 'Método no permitido'}, status=405)

    try:
        data = json.loads(request.body.decode('utf-8'))
    except json.JSONDecodeError:
        return JsonResponse({'ok': False, 'error': 'JSON inválido'}, status=400)

    operacion = data.get('operacion')
    usuario = request.user if request.user.is_authenticated else None

    def resolver_producto(id_o_sku, nombre_fallback=None):
        """Busca primero por ID numérico real de BD; si es un ítem demo, intenta vincularlo por código o nombre."""
        val_str = str(id_o_sku or '')
        if val_str.isdigit():
            prod = Producto.objects.select_for_update().filter(id_producto=int(val_str)).first()
            if prod:
                return prod
        if nombre_fallback:
            return Producto.objects.select_for_update().filter(nombre_producto__iexact=nombre_fallback.strip()).first()
        return None

    # 1. COBRAR VENTA EN MOSTRADOR
    if operacion == 'venta':
        items = data.get('items', [])
        medio_pago = data.get('medio_pago', 'Efectivo')
        if not items:
            return JsonResponse({'ok': False, 'error': 'El carrito está vacío'}, status=400)

        ultimo_mov = HistorialMovimientoStock.objects.filter(ticket__isnull=False).order_by('-id_movimiento').first()
        correlativo = 1828
        if ultimo_mov and ultimo_mov.ticket and ultimo_mov.ticket.startswith('#'):
            try:
                correlativo = max(1828, int(ultimo_mov.ticket.replace('#', '')) + 1)
            except ValueError:
                pass
        ticket_str = data.get('ticket') or f"#{correlativo}"

        movimientos_creados = []
        for item in items:
            prod = resolver_producto(item.get('id'), item.get('nombre'))
            if not prod:
                continue  # Si es un producto puramente estático de demo que no está en BD, sigue sin fallar

            cant = int(item.get('cantidad', 1))
            if cant <= 0 or prod.stock < cant:
                return JsonResponse({'ok': False, 'error': f'Stock insuficiente en BD para {prod.nombre_producto}'}, status=400)

            prod.stock -= cant
            prod.save()

            subtotal = prod.precio_venta * cant
            mov = HistorialMovimientoStock.objects.create(
                ticket=ticket_str,
                producto=prod,
                tipo_movimiento='venta',
                cantidad=-cant,
                stock_resultante=prod.stock,
                medio_pago=medio_pago,
                monto_total=subtotal,
                motivo='Venta mostrador',
                usuario=usuario
            )
            movimientos_creados.append({
                'id': f"db-{mov.id_movimiento}",
                'ticket': ticket_str,
                'productoId': str(prod.id_producto),
                'stockDespues': prod.stock,
                'cobro': float(subtotal)
            })

        return JsonResponse({'ok': True, 'ticket': ticket_str, 'movimientos': movimientos_creados})

    # 2. CANCELAR VENTA CON MOTIVO AUDITADO
    elif operacion == 'anular_venta':
        ticket = data.get('ticket')
        motivo = (data.get('motivo') or '').strip()
        if not ticket or not motivo:
            return JsonResponse({'ok': False, 'error': 'Ticket y motivo son obligatorios'}, status=400)

        ventas_ticket = HistorialMovimientoStock.objects.select_for_update().filter(
            ticket=ticket, tipo_movimiento='venta', anulada=False
        )
        for v in ventas_ticket:
            v.anulada = True
            v.save()
            cant_devuelta = abs(v.cantidad)
            prod = Producto.objects.select_for_update().get(id_producto=v.producto_id)
            prod.stock += cant_devuelta
            prod.save()

            HistorialMovimientoStock.objects.create(
                ticket=ticket,
                producto=prod,
                tipo_movimiento='anulacion_venta',
                cantidad=cant_devuelta,
                stock_resultante=prod.stock,
                motivo=f"Cancelación {ticket}: {motivo}",
                usuario=usuario
            )
        return JsonResponse({'ok': True})

    # 3. AJUSTAR STOCK (DEVOLUCIÓN, SOBRANTE, MERMA, FALTANTE)
    elif operacion == 'ajuste':
        prod = resolver_producto(data.get('producto_id'), data.get('nombre'))
        if not prod:
            return JsonResponse({'ok': True, 'modo': 'demo_local'})

        tipo = data.get('tipo')
        cant = abs(int(data.get('cantidad', 0)))
        motivo = (data.get('motivo') or '').strip()

        signo = 1 if tipo in ('devolucion', 'sobrante', 'compra_recibida') else -1
        nuevo_stock = prod.stock + (signo * cant)
        if nuevo_stock < 0:
            return JsonResponse({'ok': False, 'error': 'El stock no puede quedar negativo'}, status=400)

        prod.stock = nuevo_stock
        prod.save()

        mov = HistorialMovimientoStock.objects.create(
            producto=prod,
            tipo_movimiento=tipo,
            cantidad=signo * cant,
            stock_resultante=prod.stock,
            motivo=motivo,
            usuario=usuario
        )
        return JsonResponse({'ok': True, 'stock': prod.stock, 'mov_id': f"db-{mov.id_movimiento}"})

    # 4. PUNTO C: RECEPCIÓN CIEGA DE MERCADERÍA CRUZADA CON PEDIDOS DEL DUEÑO
    elif operacion == 'recepcion':
        nombre_prov = (data.get('proveedor') or '').strip()
        remito = (data.get('remito') or '').strip()
        lineas = data.get('lineas', [])

        prov_obj = Proveedor.objects.filter(razon_social__iexact=nombre_prov).first()
        recepcion_obj = None
        if prov_obj:
            recepcion_obj = RecepcionMercaderia.objects.create(
                proveedor=prov_obj,
                remito=remito or None,
                usuario_receptor=usuario
            )

        # Buscar pedidos abiertos (enviado o parcial) de este proveedor, del más antiguo al más reciente
        pedidos_abiertos = list(
            PedidoProveedor.objects.select_for_update()
            .filter(proveedor__razon_social__iexact=nombre_prov, estado__in=['enviado', 'parcial'])
            .order_by('fecha_creacion')
        )

        pedidos_tocados = set()
        ref_remito = f" (Remito {remito})" if remito else ""

        for l in lineas:
            cant_recibida = int(l.get('cant') or l.get('cantidad') or 0)
            if cant_recibida <= 0:
                continue

            prod = resolver_producto(l.get('id'), l.get('nombre'))
            if not prod:
                continue

            restante = cant_recibida

            # Imputar contra líneas de pedidos abiertos de ese proveedor
            for ped in pedidos_abiertos:
                if restante <= 0:
                    break
                linea_ped = LineaPedido.objects.select_for_update().filter(pedido=ped, producto=prod).first()
                if not linea_ped:
                    continue
                pendiente = max(0, linea_ped.cantidad_pedida - linea_ped.cantidad_recibida)
                if pendiente <= 0:
                    continue

                aplicar = min(pendiente, restante)
                linea_ped.cantidad_recibida += aplicar
                linea_ped.save()
                restante -= aplicar
                pedidos_tocados.add(ped.id_pedido)

            # Actualizar el stock físico del producto y registrar el movimiento
            prod.stock += cant_recibida
            prod.save()

            HistorialMovimientoStock.objects.create(
                producto=prod,
                tipo_movimiento='compra_recibida',
                cantidad=cant_recibida,
                stock_resultante=prod.stock,
                motivo=f"Recepción {nombre_prov}{ref_remito}",
                usuario=usuario
            )

        # Actualizar el estado de cada pedido afectado (recibido completo vs recepción parcial)
        for ped_id in pedidos_tocados:
            ped = PedidoProveedor.objects.get(id_pedido=ped_id)
            if recepcion_obj:
                recepcion_obj.pedidos_afectados.add(ped)
            todas_completas = all(
                lp.cantidad_recibida >= lp.cantidad_pedida for lp in ped.lineas.all()
            )
            ped.estado = 'recibido' if todas_completas else 'parcial'
            ped.save()

        return JsonResponse({'ok': True})

    # 5. ENVIAR O LEER NOTIFICACIONES ENTRE RECEPCIÓN Y DUEÑO
    elif operacion == 'enviar_notificacion':
        noti = NotificacionSistema.objects.create(
            usuario_remitente=usuario,
            titulo=data.get('tipo', 'Nota general de turno'),
            producto_relacionado=data.get('producto', 'General (Sin producto)'),
            mensaje=(data.get('mensaje') or '').strip(),
            prioridad=data.get('prioridad', 'Normal'),
            tipo='kiosco'
        )
        return JsonResponse({'ok': True, 'id': noti.id})

    elif operacion == 'marcar_notificacion_leida':
        noti_id = data.get('id')
        estado_leida = data.get('leida', True)
        if str(noti_id).isdigit():
            NotificacionSistema.objects.filter(id=int(noti_id)).update(leida=bool(estado_leida))
        elif data.get('todas'):
            NotificacionSistema.objects.filter(leida=False).update(leida=True)
        return JsonResponse({'ok': True})

    elif operacion == 'responder_notificacion':
        noti_id = data.get('id')
        respuesta = (data.get('respuesta') or '').strip()
        if not respuesta:
            return JsonResponse({'ok': False, 'error': 'La respuesta no puede estar vacía'}, status=400)
        if str(noti_id).isdigit():
            NotificacionSistema.objects.filter(id=int(noti_id)).update(
                respuesta_dueno=respuesta,
                fecha_respuesta=timezone.now(),
                leida=True
            )
        return JsonResponse({'ok': True, 'fecha_respuesta': timezone.localtime(timezone.now()).strftime('%H:%M')})

    elif operacion == 'eliminar_notificacion':
        noti_id = data.get('id')
        if str(noti_id).isdigit():
            NotificacionSistema.objects.filter(id=int(noti_id)).delete()
        return JsonResponse({'ok': True})

    # 6. PUNTO D: GUARDAR O EDITAR PROVEEDOR EN MYSQL
    elif operacion == 'guardar_proveedor':
        razon_social = (data.get('razon_social') or '').strip()
        cuit = (data.get('cuit') or '').strip()
        contacto = (data.get('persona_contacto') or '').strip()
        telefono = (data.get('telefono') or '').strip()
        frecuencia = (data.get('frecuencia_entrega') or 'Semanal').strip()
        email = (data.get('email') or '').strip()
        cuit_original = (data.get('cuit_original') or '').strip()

        if not razon_social:
            return JsonResponse({'ok': False, 'error': 'La razón social es obligatoria'}, status=400)

        prov = None
        if cuit_original:
            prov = Proveedor.objects.filter(cuit=cuit_original).first()
        if not prov and cuit:
            prov = Proveedor.objects.filter(cuit=cuit).first()
        if not prov:
            prov = Proveedor.objects.filter(razon_social__iexact=razon_social).first()

        if prov:
            prov.razon_social = razon_social
            prov.cuit = cuit
            prov.persona_contacto = contacto
            prov.telefono = telefono
            prov.frecuencia_entrega = frecuencia
            prov.email = email
            prov.activo = True
            prov.save()
        else:
            prov = Proveedor.objects.create(
                razon_social=razon_social,
                cuit=cuit,
                persona_contacto=contacto,
                telefono=telefono,
                frecuencia_entrega=frecuencia,
                email=email,
                activo=True
            )
        return JsonResponse({'ok': True, 'id_proveedor': prov.id_proveedor})

    # 7. PUNTO D: ELIMINAR (BAJA LÓGICA) PROVEEDOR EN MYSQL
    elif operacion == 'eliminar_proveedor':
        identificador = (data.get('cuit') or '').strip()
        prov = Proveedor.objects.filter(cuit=identificador).first()
        if not prov and identificador.isdigit():
            prov = Proveedor.objects.filter(id_proveedor=int(identificador)).first()
        if not prov and data.get('razon_social'):
            prov = Proveedor.objects.filter(razon_social__iexact=data.get('razon_social').strip()).first()

        if prov:
            prov.activo = False
            prov.save()
        return JsonResponse({'ok': True})

    # 8. PUNTO D: CREAR PEDIDO A PROVEEDOR EN MYSQL
    elif operacion == 'crear_pedido':
        nombre_prov = (data.get('proveedor') or '').strip()
        estado_inicial = data.get('estado', 'borrador')
        notas = (data.get('notas') or '').strip()
        lineas = data.get('lineas', [])

        prov_obj, _ = Proveedor.objects.get_or_create(
            razon_social=nombre_prov,
            defaults={'activo': True, 'frecuencia_entrega': 'Semanal'}
        )

        ultimo_ped = PedidoProveedor.objects.order_by('-id_pedido').first()
        correlativo_ped = (ultimo_ped.id_pedido + 1) if ultimo_ped else 1
        numero_str = data.get('numero') or f"PED-{correlativo_ped:04d}"

        if PedidoProveedor.objects.filter(numero_pedido=numero_str).exists():
            numero_str = f"PED-{correlativo_ped:04d}-{int(timezone.now().timestamp()) % 1000}"

        pedido_obj = PedidoProveedor.objects.create(
            numero_pedido=numero_str,
            proveedor=prov_obj,
            estado=estado_inicial,
            notas=notas,
            usuario_creador=usuario
        )

        for l in lineas:
            prod = resolver_producto(l.get('productoId'), l.get('nombre'))
            if prod:
                LineaPedido.objects.create(
                    pedido=pedido_obj,
                    producto=prod,
                    cantidad_pedida=max(1, int(l.get('cantidad', 1))),
                    cantidad_recibida=0,
                    costo_unitario_estimado=Decimal(str(l.get('costo', prod.precio_costo or 0)))
                )

        return JsonResponse({'ok': True, 'id_pedido': pedido_obj.id_pedido, 'numero': pedido_obj.numero_pedido})

    # 9. PUNTO D: ACTUALIZAR ESTADO DE PEDIDO (ENVIAR, CANCELAR, CERRAR CON FALTANTES)
    elif operacion == 'cambiar_estado_pedido':
        numero = data.get('numero')
        nuevo_estado = data.get('estado')
        ped = PedidoProveedor.objects.filter(numero_pedido=numero).first()
        if ped and nuevo_estado in dict(PedidoProveedor.ESTADO_CHOICES):
            ped.estado = nuevo_estado
            if data.get('nota_extra'):
                ped.notas = f"{ped.notas or ''} | {data.get('nota_extra')}".strip(' |')[:200]
            ped.save()
        return JsonResponse({'ok': True})

    return JsonResponse({'ok': False, 'error': 'Operación desconocida'}, status=400)











@solo_gerencia
def personal_gerencia(request):
    if request.method == 'POST':
        accion = request.POST.get('accion')

        # 1. ALTA DE EMPLEADO (CON DATOS COMPLETOS)
        if accion == 'crear':
            nombre = request.POST.get('nombre', '').strip()
            apellido = request.POST.get('apellido', '').strip()
            dni = request.POST.get('dni', '').strip()
            email = request.POST.get('email', '').strip()
            celular = request.POST.get('celular', '').strip()
            fecha_nacimiento = request.POST.get('fecha_nacimiento')
            
            # Domicilio
            localidad_nombre = request.POST.get('localidad', '').strip()
            calle = request.POST.get('calle', '').strip()
            numero = request.POST.get('numero', '').strip()

            # Datos Operativos
            rol_nombre = request.POST.get('rol', 'Profesores')
            especialidad_nombre = request.POST.get('especialidad', '').strip()
            fecha_contratacion = request.POST.get('fecha_contratacion')
            sueldo_base = request.POST.get('sueldo', 0)

            if Usuario.objects.filter(dni=dni).exists():
                messages.error(request, f'Ya existe un usuario registrado con el DNI {dni}.')
            else:
                # A. Crear Domicilio y Localidad si se completaron
                domicilio_obj = None
                if localidad_nombre and calle and numero:
                    loc, _ = Localidad.objects.get_or_create(nombre_localidad=localidad_nombre)
                    domicilio_obj = Domicilio.objects.create(localidad=loc, calle=calle, numero=numero)

                # B. Crear Usuario Base
                usuario = Usuario.objects.create_user(
                    username=dni, password=dni, 
                    first_name=nombre, last_name=apellido, 
                    email=email, dni=dni, celular=celular,
                    fecha_nacimiento=fecha_nacimiento if fecha_nacimiento else None,
                    domicilio=domicilio_obj
                )
                
                # C. Asignar Rol y Permisos de Acceso
                if rol_nombre == 'Limpieza':
                    usuario.is_active = False # Sin acceso al sistema
                else:
                    grupo, _ = Group.objects.get_or_create(name=rol_nombre)
                    usuario.groups.add(grupo)
                usuario.save()

                # D. Crear Perfil de Empleado
                empleado = Empleado.objects.create(
                    usuario=usuario,
                    fecha_contratacion=fecha_contratacion or timezone.now().date(),
                    sueldo_base=sueldo_base or 0.00
                )

                # E. Vincular Especialidad (Si es Profesor/Instructor y eligió una)
                if rol_nombre == 'Profesor' and especialidad_nombre:
                    esp, _ = Especialidad.objects.get_or_create(nombre_especialidad=especialidad_nombre)
                    empleado.especialidades.add(esp)

                messages.success(request, f'El empleado {nombre} {apellido} fue dado de alta con éxito.')

        
        # 2. ASIGNACIÓN DETALLADA DE TURNOS DÍA POR DÍA
        elif accion == 'asignar_turnos':
            empleado_id = request.POST.get('empleado_id')
            empleado = get_object_or_404(Empleado, usuario__id=empleado_id)
            
            dias_seleccionados = request.POST.getlist('turno_dia[]')
            horarios_seleccionados = request.POST.getlist('turno_horario[]')
            
            # 1. Si se enviaron filas de turnos (Recepción, Mantenimiento o Guardia de Musculación)
            if dias_seleccionados and horarios_seleccionados:
                empleado.turnos.all().delete()
                area_asignada = 'Musculación' if empleado.usuario.groups.filter(name__in=['Profesor', 'Profesores']).exists() else 'Planta / Recepción'
                for dia_str, horario_val in zip(dias_seleccionados, horarios_seleccionados):
                    if dia_str != '' and '|' in horario_val:
                        h_ini, h_fin = horario_val.split('|')
                        TurnoEmpleado.objects.create(
                            empleado=empleado,
                            dia_semana=int(dia_str),
                            hora_inicio=h_ini,
                            hora_fin=h_fin,
                            area=area_asignada
                        )

            # 2. Si es Profesor, actualizamos también sus bloques de Clase (Pilates, Spinning, etc.)
            if empleado.usuario.groups.filter(name__in=['Profesor', 'Profesores']).exists():
                HorarioClase.objects.filter(profesor=empleado).update(profesor=None)
                for key in request.POST:
                    if key.startswith('horario_clase_') and request.POST[key] == 'on':
                        h_id = key.split('_')[-1]
                        HorarioClase.objects.filter(id=h_id).update(profesor=empleado)
            
            messages.success(request, 'Los horarios del colaborador fueron actualizados correctamente.')
            
            
            
        
        
        # 3. ELIMINAR EMPLEADO
        elif accion == 'eliminar':
            empleado_id = request.POST.get('empleado_id')
            empleado = get_object_or_404(Empleado, usuario__id=empleado_id)
            nombre_borrado = empleado.usuario.first_name
            empleado.usuario.delete()
            messages.success(request, f'El empleado {nombre_borrado} fue eliminado de la nómina.')

        return redirect('personal')

    # --- DATOS PARA ENVIAR AL HTML ---
    empleados = Empleado.objects.select_related('usuario').prefetch_related('turnos', 'especialidades', 'horarios_clases__clase').all().order_by('-fecha_contratacion')
    clases_disponibles = Clase.objects.prefetch_related('horarios__profesor__usuario').all()
    
    dias_map = {0: 'Lu', 1: 'Ma', 2: 'Mi', 3: 'Ju', 4: 'Vi', 5: 'Sáb', 6: 'Feriados'}
    
    for e in empleados:
        e.nombres_especialidades = ",".join([esp.nombre_especialidad for esp in e.especialidades.all()])
        
        if not e.usuario.is_active:
            e.rol_nombre = "Mantenimiento"
        elif e.usuario.groups.first():
            e.rol_nombre = e.usuario.groups.first().name
        else:
            e.rol_nombre = "Sin Rol"

        # Cada día y turno tiene su propio registro individual (sin agrupar)
        e.lista_turnos_visuales = []
        
        # 1. Turnos de Sala / Recepción / Musculación (uno por cada día)
        for t in e.turnos.all().order_by('dia_semana', 'hora_inicio'):
            dia_nombre = dias_map.get(t.dia_semana, 'Día')
            h_ini = t.hora_inicio.strftime('%H:%M')
            h_fin = t.hora_fin.strftime('%H:%M')
            e.lista_turnos_visuales.append(f"{dia_nombre} • {h_ini} a {h_fin} hs")
            
        # 2. Horarios de Clases Oficiales (si es profesor de disciplina)
        for h in e.horarios_clases.all():
            e.lista_turnos_visuales.append(f"{h.clase.nombre}: {h.dias} • {h.turnos}")

        if not e.lista_turnos_visuales:
            e.lista_turnos_visuales = ["Sin turno asignado"]
            
        e.str_semana_html = "<br>".join(e.lista_turnos_visuales)
        e.str_sabado = "---"

    return render(request, 'oeste_club_personal.html', {'empleados': empleados, 'clases_disponibles': clases_disponibles})











# =====================================================================
# VISTA PRINCIPAL: PLANES Y PRECIOS (OPERATIVOS Y WEB)
# =====================================================================
def _asignar_accesos_plan_operativo(plan):
    """Vincula filas de PlanAcceso al crear un PlanOperativo para habilitar Reservas."""
    tipos_reservables = list(TipoClase.objects.filter(activo=True, requiere_reserva=True))
    tipo_musc = TipoClase.objects.filter(activo=True, requiere_reserva=False).first()
    n_low = (plan.nombre_plan or '').lower()

    incluye_clases = any(
        k in n_low for k in ('clase', 'pilates', 'spinning', 'funcional', 'yoga', 'cross', 'combo', 'full', 'pase libre', '+')
    )
    incluye_musc = any(
        k in n_low for k in ('gym', 'gim', 'muscul', 'libre', 'combo', 'full')
    )

    if 'solo' in n_low and incluye_musc and not incluye_clases:
        if tipo_musc:
            PlanAcceso.objects.get_or_create(plan=plan, tipo_clase=tipo_musc, defaults={'max_clases_semana': None})
        return

    if incluye_musc and not incluye_clases:
        if tipo_musc:
            PlanAcceso.objects.get_or_create(plan=plan, tipo_clase=tipo_musc, defaults={'max_clases_semana': None})
        return

    if 'pase libre' in n_low or 'ilimitad' in n_low:
        tope = None
    elif '2' in n_low:
        tope = 2
    else:
        tope = 3

    if tipo_musc and (incluye_musc or not incluye_clases):
        PlanAcceso.objects.get_or_create(plan=plan, tipo_clase=tipo_musc, defaults={'max_clases_semana': None})

    for tr in tipos_reservables:
        if 'pilates' in n_low and 'clases' not in n_low and tr.nombre_tipo.lower() != 'pilates':
            continue
        PlanAcceso.objects.get_or_create(plan=plan, tipo_clase=tr, defaults={'max_clases_semana': tope})




@solo_gerencia
def planes_gerencia(request):
    # 1. Aseguramos que los planes fijos de la web existan y los cargamos
    p1, p2, p3 = asegurar_planes_fijos()

    if request.method == 'POST':
        accion = request.POST.get('accion')
        
        # -------------------------------------------------------------
        # LÓGICA EXISTENTE: PLANES OPERATIVOS (SISTEMA INTERNO)
        # -------------------------------------------------------------
        if accion == 'crear':
            nombre_plan = request.POST.get('nombre_plan', '').strip()
            precio = request.POST.get('precio', 0)
            duracion_dias = request.POST.get('duracion_dias', 30)
            
            nuevo_plan = PlanOperativo.objects.create(
                nombre_plan=nombre_plan,
                precio=precio,
                duracion_dias=duracion_dias,
                activo=True
            )
            _asignar_accesos_plan_operativo(nuevo_plan)
            messages.success(request, f'El plan operativo "{nombre_plan}" fue creado y vinculado a sus accesos.')
            
        elif accion == 'editar':
            plan_id = request.POST.get('plan_id')
            plan = get_object_or_404(PlanOperativo, id=plan_id)
            plan.nombre_plan = request.POST.get('nombre_plan', '').strip()
            plan.precio = request.POST.get('precio', 0)
            plan.duracion_dias = request.POST.get('duracion_dias', 30)
            plan.save()
            messages.success(request, f'El plan "{plan.nombre_plan}" fue actualizado con éxito.')

        elif accion == 'eliminar':
            plan_id = request.POST.get('plan_id')
            plan = get_object_or_404(PlanOperativo, id=plan_id)
            nombre_borrado = plan.nombre_plan
            if plan.inscripcion_set.exists():
                plan.activo = False
                plan.save(update_fields=['activo'])
                messages.warning(
                    request,
                    f'El plan "{nombre_borrado}" tiene inscripciones históricas. Fue desactivado en lugar de borrarse.'
                )
            else:
                try:
                    plan.delete()
                    messages.success(request, f'El plan "{nombre_borrado}" fue eliminado definitivamente.')
                except RestrictedError:
                    plan.activo = False
                    plan.save(update_fields=['activo'])
                    messages.warning(
                        request,
                        f'El plan "{nombre_borrado}" está en uso por otros registros y fue desactivado.'
                    )


        # -------------------------------------------------------------
        # NUEVA LÓGICA: ACTUALIZACIÓN DE PRECIOS DE LA WEB E HISTORIAL
        # -------------------------------------------------------------
        elif accion == 'actualizar_precios_web':
            usuario_actual = request.user if request.user.is_authenticated else None

            mapeo_precios = [
                (p1, 'modalidad_1_precio', p1.modalidad_1_titulo, 'p1_mod1_precio'),
                (p1, 'modalidad_2_precio', p1.modalidad_2_titulo, 'p1_mod2_precio'),
                (p2, 'modalidad_1_precio', p2.modalidad_1_titulo, 'p2_mod1_precio'),
                (p2, 'modalidad_2_precio', p2.modalidad_2_titulo, 'p2_mod2_precio'),
                (p3, 'modalidad_1_precio', p3.modalidad_1_titulo, 'p3_mod1_precio'),
                (p3, 'modalidad_2_precio', p3.modalidad_2_titulo, 'p3_mod2_precio'),
            ]

            cambios_realizados = 0

            for plan_obj, atributo_precio, nombre_modalidad, input_name in mapeo_precios:
                valor_anterior = str(getattr(plan_obj, atributo_precio) or '0').strip()
                valor_nuevo = request.POST.get(input_name, '').strip() or '0'

                if valor_nuevo != valor_anterior:
                    HistorialPrecioPlan.objects.create(
                        plan=plan_obj,
                        nombre_plan=plan_obj.nombre,
                        modalidad=nombre_modalidad,
                        precio_anterior=valor_anterior,
                        precio_nuevo=valor_nuevo,
                        usuario=usuario_actual
                    )
                    setattr(plan_obj, atributo_precio, valor_nuevo)
                    cambios_realizados += 1

            p1.save()
            p2.save()
            p3.save()

            if cambios_realizados > 0:
                messages.success(request, f'Se actualizaron {cambios_realizados} precios web y se guardó el registro en el historial.')
            else:
                messages.info(request, 'No se detectaron cambios en los importes web.')

        # Siempre redirigimos para evitar reenvío de formularios con F5
        return redirect('planes')


    # =================================================================
    # GET: PREPARAMOS EL CONTEXTO PARA RENDERIZAR LA PÁGINA
    # =================================================================
    
    # 1. Planes internos del gimnasio
    planes_operativos = PlanOperativo.objects.filter(activo=True).order_by('-id')
    
    # 2. Historial de auditoría para el nuevo modal (limitado a últimos 50)
    historial_precios = HistorialPrecioPlan.objects.select_related('plan', 'usuario').all()[:50]
    
    context = {
        'planes_operativos': planes_operativos,
        'p1': p1,         # Plan Web 1
        'p2': p2,         # Plan Web 2
        'p3': p3,         # Plan Web 3
        'historial_precios': historial_precios,
    }
    
    return render(request, 'oeste_club_planes_y_precios.html', context)








def asegurar_planes_fijos():
    """
    Garantiza que existan exactamente las 3 tarjetas fijas.
    Si se crean por primera vez, sus 6 precios inician en '0'.
    """
    Plan.objects.exclude(id__in=[1, 2, 3]).delete()

    p1, _ = Plan.objects.get_or_create(id=1, defaults={
        'nombre': 'Musculación + Clases',
        'destacado': False,
        'modalidad_1_titulo': '3 x semana',
        'modalidad_1_precio': '0',
        'modalidad_2_titulo': 'Pase libre',
        'modalidad_2_precio': '0',
    })
    p2, _ = Plan.objects.get_or_create(id=2, defaults={
        'nombre': 'Combo Pilates + Gym',
        'destacado': True,
        'modalidad_1_titulo': '2 x semana + gym libre',
        'modalidad_1_precio': '0',
        'modalidad_2_titulo': '3 x semana + gym',
        'modalidad_2_precio': '0',
    })
    p3, _ = Plan.objects.get_or_create(id=3, defaults={
        'nombre': 'Pilates',
        'destacado': False,
        'modalidad_1_titulo': '2 x semana',
        'modalidad_1_precio': '0',
        'modalidad_2_titulo': '3 x semana',
        'modalidad_2_precio': '0',
    })

    # Asegurar nombres, modalidades y recomendado fijo aunque ya existieran
    cambios_estructura = [
        (p1, 'Musculación + Clases', False, '3 x semana', 'Pase libre'),
        (p2, 'Combo Pilates + Gym', True, '2 x semana + gym libre', '3 x semana + gym'),
        (p3, 'Pilates', False, '2 x semana', '3 x semana'),
    ]
    for obj, nombre, dest, m1_tit, m2_tit in cambios_estructura:
        if (obj.nombre != nombre or obj.destacado != dest or 
            obj.modalidad_1_titulo != m1_tit or obj.modalidad_2_titulo != m2_tit):
            obj.nombre = nombre
            obj.destacado = dest
            obj.modalidad_1_titulo = m1_tit
            obj.modalidad_2_titulo = m2_tit
            obj.save()

    return p1, p2, p3






@solo_gerencia
def reportes_gerencia(request):
    return render(request, 'oeste_club_reportes.html')



@solo_gerencia
def notificaciones_gerencia(request):
    if request.method == 'POST':
        accion = request.POST.get('accion', '').strip()
        queja_id = request.POST.get('queja_id', '').strip()

        if queja_id.isdigit():
            queja = get_object_or_404(Queja, id_queja=int(queja_id), activo=True)

            if accion == 'responder_queja':
                respuesta_txt = (request.POST.get('respuesta') or '').strip()
                nuevo_estado = request.POST.get('estado', 'resuelta').strip()
                if nuevo_estado not in ('en_revision', 'resuelta'):
                    nuevo_estado = 'resuelta'

                if nuevo_estado == 'resuelta' and not respuesta_txt:
                    # Regla de negocio: no se cierra un reclamo sin explicación al socio
                    queja.estado = 'en_revision'
                    queja.save(update_fields=['estado'])
                    messages.warning(
                        request,
                        f'El reclamo #{queja.id_queja} pasó a "En revisión": debés escribir una respuesta para cerrarlo.'
                    )
                else:
                    queja.estado = nuevo_estado
                    if respuesta_txt:
                        queja.respuesta = respuesta_txt
                        queja.fecha_respuesta = timezone.now()
                        queja.leida_por_autor = False  # Enciende el badge rojo en el panel del socio
                    queja.save(update_fields=['estado', 'respuesta', 'fecha_respuesta', 'leida_por_autor'])

                    # Sincroniza el aviso espejo en NotificacionSistema
                    NotificacionSistema.objects.filter(
                        tipo='queja',
                        usuario_remitente=queja.autor,
                        mensaje=queja.descripcion,
                        leida=False,
                    ).update(leida=True)

                    etiqueta = 'resuelto' if nuevo_estado == 'resuelta' else 'actualizado en revisión'
                    messages.success(
                        request,
                        f'Reclamo #{queja.id_queja} {etiqueta}. El socio verá tu respuesta en su centro de notificaciones.'
                    )

            elif accion == 'en_revision_queja':
                if queja.estado == 'pendiente':
                    queja.estado = 'en_revision'
                    queja.save(update_fields=['estado'])
                    messages.info(request, f'Reclamo #{queja.id_queja} tomado en revisión.')

            elif accion == 'baja_logica_queja':
                queja.activo = False
                queja.save(update_fields=['activo'])
                NotificacionSistema.objects.filter(
                    tipo='queja',
                    usuario_remitente=queja.autor,
                    mensaje=queja.descripcion,
                    leida=False,
                ).update(leida=True)
                messages.warning(request, f'Reclamo #{queja.id_queja} archivado (baja lógica).')

        return redirect('notificaciones')

    notificaciones_db = (
        NotificacionSistema.objects.select_related('usuario_remitente', 'usuario_destino')
        .exclude(tipo='queja')
        .order_by('-fecha_creacion')[:100]
    )
    quejas_db = (
        Queja.objects.select_related('autor')
        .filter(activo=True)
        .order_by('-fecha_queja')[:100]
    )
    quejas_pendientes_count = sum(1 for q in quejas_db if q.estado in ('pendiente', 'en_revision'))

    return render(request, 'oeste_club_notificaciones.html', {
        'notificaciones_db': notificaciones_db,
        'quejas_db': quejas_db,
        'quejas_pendientes_count': quejas_pendientes_count,
    })



@solo_gerencia
def configuracion_gerencia(request):
    return render(request, 'oeste_club_configuraci_n.html')







# =========================================================================
# GESTIÓN WEB (CMS) - LANDINGS, CONTACTO, FAQ, TESTIMONIOS, INSTALACIONES, COMUNIDAD, PROFESORES, PLANES
# =========================================================================
@solo_gerencia
def gestion_web_gerencia(request):
    # -------------------------------------------------------------
    # 1. OBTENER DATOS BASE
    # -------------------------------------------------------------
    clases_disponibles = Clase.objects.all()
    config_contacto, _ = ConfiguracionContacto.objects.get_or_create(id=1)
    
    if not clases_disponibles.exists():
        return render(request, 'gestion_web.html', { 
            'sin_clases': True,
            'config_contacto': config_contacto 
        })

    clase_id = request.GET.get('clase_id')
    if clase_id:
        clase_actual = get_object_or_404(Clase, id=clase_id)
    else:
        clase_actual = clases_disponibles.first()
        
    # -------------------------------------------------------------
    # 4. PROCESAR FORMULARIOS CUANDO HAY UN POST
    # -------------------------------------------------------------
    if request.method == 'POST':
        seccion = request.POST.get('seccion')

        # === A. GUARDADO DE LA PESTAÑA: CONTACTO Y REDES ===
        if seccion == 'contacto':
            redes_formset = RedSocialFormSet(request.POST, instance=config_contacto)
            if redes_formset.is_valid():
                config_contacto.whatsapp = request.POST.get('whatsapp', '').strip()
                config_contacto.email = request.POST.get('email', '').strip()
                config_contacto.horario_semana = request.POST.get('horario_semana', '').strip()
                config_contacto.horario_sabados = request.POST.get('horario_sabados', '').strip()
                config_contacto.horario_feriados = request.POST.get('horario_feriados', '').strip()
                config_contacto.save()
                redes_formset.save()
                messages.success(request, '¡Información de contacto, horarios y redes sociales actualizada!')
            else:
                messages.error(request, 'Error al guardar las redes sociales. Verifica los enlaces.')
            return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-contacto')

        # === B. GESTIÓN DE FAQ ===
        elif seccion == 'faq':
            accion = request.POST.get('accion')
            faq_id = request.POST.get('faq_id')

            if accion == 'eliminar':
                faq = get_object_or_404(PreguntaFrecuente, id=faq_id)
                faq.delete()
                messages.success(request, 'La pregunta frecuente fue eliminada con éxito.')
                return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-faq')

            pregunta = request.POST.get('pregunta', '').strip()
            respuesta = request.POST.get('respuesta', '').strip()
            columna = request.POST.get('columna', '1')
            orden = request.POST.get('orden', '1')
            try:
                orden = int(orden)
            except ValueError:
                orden = 1

            if accion == 'editar' and faq_id:
                faq = get_object_or_404(PreguntaFrecuente, id=faq_id)
                faq.pregunta = pregunta
                faq.respuesta = respuesta
                if hasattr(faq, 'columna'):
                    faq.columna = int(columna)
                if hasattr(faq, 'orden'):
                    faq.orden = orden
                faq.save()
                messages.success(request, 'Pregunta frecuente actualizada correctamente.')
            else:
                nueva_faq_data = {'pregunta': pregunta, 'respuesta': respuesta}
                if hasattr(PreguntaFrecuente, 'columna'):
                    nueva_faq_data['columna'] = int(columna)
                if hasattr(PreguntaFrecuente, 'orden'):
                    nueva_faq_data['orden'] = orden
                PreguntaFrecuente.objects.create(**nueva_faq_data)
                messages.success(request, 'Nueva pregunta frecuente creada con éxito.')

            return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-faq')

        # === C. GESTIÓN DE TESTIMONIOS ===
        elif seccion == 'testimonios':
            accion = request.POST.get('accion')
            resena_id = request.POST.get('resena_id')

            if accion == 'eliminar':
                resena = get_object_or_404(Resena, id=resena_id)
                nombre_eliminado = resena.nombre
                resena.delete()
                messages.success(request, f'La reseña de "{nombre_eliminado}" fue eliminada.')
                return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-testimonios')

            nombre = request.POST.get('nombre', '').strip()
            avatar = request.POST.get('avatar', '').strip()
            texto = request.POST.get('texto', '').strip()
            tiempo = request.POST.get('tiempo', '').strip()
            link_google = request.POST.get('link_google', '').strip()
            try:
                estrellas = int(request.POST.get('estrellas', 5))
                estrellas = max(1, min(5, estrellas))
            except (ValueError, TypeError):
                estrellas = 5

            if accion == 'editar' and resena_id:
                resena = get_object_or_404(Resena, id=resena_id)
                resena.nombre = nombre
                resena.avatar = avatar
                resena.texto = texto
                resena.tiempo = tiempo
                resena.link_google = link_google
                resena.estrellas = estrellas
                resena.save()
                messages.success(request, f'Reseña de "{nombre}" actualizada correctamente.')
            else:
                Resena.objects.create(nombre=nombre, avatar=avatar, texto=texto, tiempo=tiempo, link_google=link_google, estrellas=estrellas)
                messages.success(request, f'Nueva reseña de "{nombre}" publicada con éxito.')

            return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-testimonios')

        # === D. GESTIÓN DE FOTOS DE INSTALACIONES ===
        elif seccion == 'instalaciones':
            accion = request.POST.get('accion')

            if accion == 'eliminar':
                foto_id = request.POST.get('foto_id')
                foto = get_object_or_404(FotoInstalacion, id=foto_id)
                foto.delete()
                messages.success(request, 'La foto fue eliminada de la galería.')
                return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-galerias')

            elif accion == 'actualizar_orden':
                foto_ids = request.POST.getlist('foto_ids[]')
                ordenes = request.POST.getlist('ordenes[]')
                for f_id, ord_val in zip(foto_ids, ordenes):
                    try:
                        ord_num = int(ord_val)
                        FotoInstalacion.objects.filter(id=f_id).update(orden=ord_num)
                    except (ValueError, TypeError):
                        pass
                messages.success(request, 'El orden de las fotos se guardó con éxito.')
                return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-galerias')

            elif accion == 'crear':
                seccion_foto = request.POST.get('seccion_foto', 'musculacion')
                archivo_imagen = request.FILES.get('imagen')
                orden = request.POST.get('orden', 1)
                try:
                    orden = int(orden)
                except (ValueError, TypeError):
                    orden = 1
                if archivo_imagen:
                    FotoInstalacion.objects.create(seccion=seccion_foto, imagen=archivo_imagen, orden=orden)
                    messages.success(request, f'Foto agregada a Galería {seccion_foto.capitalize()} con éxito.')
                else:
                    messages.error(request, 'Debes seleccionar un archivo de imagen.')
                return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-galerias')

        # === E. GESTIÓN DE FOTOS DE COMUNIDAD ===
        elif seccion == 'comunidad':
            accion = request.POST.get('accion')

            if accion == 'eliminar':
                foto_id = request.POST.get('foto_id')
                foto = get_object_or_404(FotoComunidad, id=foto_id)
                foto.delete()
                messages.success(request, 'La foto de comunidad fue eliminada.')
                return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-galerias')

            elif accion == 'actualizar_orden':
                foto_ids = request.POST.getlist('foto_comunidad_ids[]')
                ordenes = request.POST.getlist('ordenes_comunidad[]')
                for f_id, ord_val in zip(foto_ids, ordenes):
                    try:
                        ord_num = int(ord_val)
                        FotoComunidad.objects.filter(id=f_id).update(orden=ord_num)
                    except (ValueError, TypeError):
                        pass
                messages.success(request, 'El orden de las fotos de comunidad se guardó con éxito.')
                return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-galerias')

            elif accion == 'crear':
                archivo_imagen = request.FILES.get('imagen')
                orden = request.POST.get('orden', 1)
                try:
                    orden = int(orden)
                except (ValueError, TypeError):
                    orden = 1
                if archivo_imagen:
                    FotoComunidad.objects.create(imagen=archivo_imagen, orden=orden)
                    messages.success(request, 'Nueva foto de comunidad subida exitosamente.')
                else:
                    messages.error(request, 'Debes seleccionar un archivo de imagen.')
                return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-galerias')

        # === F. GESTIÓN DE STAFF / PROFESORES ===
        elif seccion == 'profesores':
            accion = request.POST.get('accion')
            profesor_id = request.POST.get('profesor_id')

            # 1. ELIMINAR PERFIL WEB (No borra al Empleado operativo)
            if accion == 'eliminar':
                profesor = get_object_or_404(Profesor, id=profesor_id)
                nombre_eliminado = profesor.nombre # Utiliza la @property que definimos
                profesor.delete()
                messages.success(request, f'El perfil de "{nombre_eliminado}" fue ocultado de la web.')
                return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-profesores')

            # Datos comunes a creación y edición
            disciplinas = request.POST.get('disciplinas', '').strip()
            foto_subida = request.FILES.get('foto')
            
            instagram = request.POST.get('instagram', '').strip()
            facebook = request.POST.get('facebook', '').strip()
            tiktok = request.POST.get('tiktok', '').strip()
            linkedin = request.POST.get('linkedin', '').strip()
            youtube = request.POST.get('youtube', '').strip()
            twitter = request.POST.get('twitter', '').strip()

            # 2. EDITAR PERFIL WEB (Solo se modifican datos de marketing)
            if accion == 'editar' and profesor_id:
                profesor = get_object_or_404(Profesor, id=profesor_id)
                profesor.disciplinas = disciplinas
                if foto_subida:
                    profesor.foto = foto_subida
                profesor.instagram = instagram or None
                profesor.facebook = facebook or None
                profesor.tiktok = tiktok or None
                profesor.linkedin = linkedin or None
                profesor.youtube = youtube or None
                
                if hasattr(profesor, 'twitter'):
                    profesor.twitter = twitter or None
                    
                profesor.save()
                messages.success(request, f'Ficha comercial de "{profesor.nombre}" actualizada correctamente.')
                
            # 3. PUBLICAR NUEVO PERFIL
            else:
                empleado_id = request.POST.get('empleado_id')
                
                if not empleado_id:
                    messages.error(request, 'Debes seleccionar un empleado de la nómina.')
                    return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-profesores')

                if not foto_subida:
                    messages.error(request, 'Debes seleccionar una foto comercial para publicar en la web.')
                    return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-profesores')
                
                # Buscamos el Empleado real (su PK es el ID del Usuario asociado)
                empleado_obj = get_object_or_404(Empleado, usuario_id=empleado_id)
                
                # Validación de seguridad: Asegurarnos de que no lo hayan publicado dos veces
                if hasattr(empleado_obj, 'perfil_web'):
                    messages.error(request, 'Este empleado ya tiene un perfil web publicado.')
                    return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-profesores')

                nuevo_profe = {
                    'empleado': empleado_obj,
                    'disciplinas': disciplinas, 
                    'foto': foto_subida,
                    'instagram': instagram or None, 
                    'facebook': facebook or None,
                    'tiktok': tiktok or None, 
                    'linkedin': linkedin or None, 
                    'youtube': youtube or None
                }
                
                if hasattr(Profesor, 'twitter'):
                    nuevo_profe['twitter'] = twitter or None

                Profesor.objects.create(**nuevo_profe)
                
                # Usamos el nombre del usuario vinculado
                nombre_publicado = f"{empleado_obj.usuario.first_name} {empleado_obj.usuario.last_name}"
                messages.success(request, f'El perfil de "{nombre_publicado}" ya es visible en la web.')

            return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-profesores')

        # === G. GESTIÓN DE PLANES Y MEMBRESÍAS ===
        elif seccion == 'planes':
            accion = request.POST.get('accion')
            plan_id = request.POST.get('plan_id')

            if accion == 'eliminar':
                plan = get_object_or_404(Plan, id=plan_id)
                nombre_plan = plan.nombre
                plan.delete()
                messages.success(request, f'El plan "{nombre_plan}" fue eliminado.')
                return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-planes')

            nombre = request.POST.get('nombre', '').strip()
            destacado = request.POST.get('destacado') == 'on' 
            mod1_titulo = request.POST.get('modalidad_1_titulo', '').strip()
            mod1_precio = request.POST.get('modalidad_1_precio', '').strip()
            mod2_titulo = request.POST.get('modalidad_2_titulo', '').strip()
            mod2_precio = request.POST.get('modalidad_2_precio', '').strip()
            beneficios = request.POST.getlist('beneficios[]')
            plan_operativo_id = request.POST.get('plan_operativo_id') # <-- Capturamos el select

            if accion == 'editar' and plan_id:
                plan = get_object_or_404(Plan, id=plan_id)
                plan.nombre = nombre
                plan.destacado = destacado
                plan.modalidad_1_titulo = mod1_titulo
                plan.modalidad_1_precio = mod1_precio
                plan.modalidad_2_titulo = mod2_titulo
                plan.modalidad_2_precio = mod2_precio
                plan.save()

                plan.beneficios.all().delete()
                for desc in beneficios:
                    if desc.strip():
                        BeneficioPlan.objects.create(plan=plan, descripcion=desc.strip())
                messages.success(request, f'El plan "{nombre}" se actualizó correctamente.')
            elif Plan.objects.count() >= 3:
                messages.error(request, 'Has alcanzado el límite máximo de 3 planes. Debes editar o eliminar uno existente.')
            elif not plan_operativo_id:
                messages.error(request, 'Debes seleccionar un Plan Operativo base para publicarlo en la web.')
            else:
                plan_base = get_object_or_404(PlanOperativo, id=plan_operativo_id)
                plan = Plan.objects.create(
                    plan_operativo=plan_base, # <-- Lo vinculamos acá
                    nombre=nombre, destacado=destacado,
                    modalidad_1_titulo=mod1_titulo, modalidad_1_precio=mod1_precio,
                    modalidad_2_titulo=mod2_titulo, modalidad_2_precio=mod2_precio
                )
                for desc in beneficios:
                    if desc.strip():
                        BeneficioPlan.objects.create(plan=plan, descripcion=desc.strip())
                messages.success(request, f'El nuevo plan "{nombre}" fue creado con éxito.')

            return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-planes')

        # === H. GUARDADO DE LA PESTAÑA: LANDINGS DE CLASES (POR DEFECTO) ===
        else:
            form = ClaseLandingForm(request.POST, request.FILES, instance=clase_actual)
            formset = CarruselFormSet(request.POST, request.FILES, instance=clase_actual)

            if form.is_valid() and formset.is_valid():
                form.save()
                formset.save()
                messages.success(request, '¡Contenido comercial y carrusel de imágenes actualizados!')
                return redirect(f'/gerente/cms/?clase_id={clase_actual.id}#tab-landings')

    # -------------------------------------------------------------
    # 5. PANTALLA INICIAL (GET NORMAL)
    # -------------------------------------------------------------
    else:
        form = ClaseLandingForm(instance=clase_actual)
        formset = CarruselFormSet(instance=clase_actual)
        redes_formset = RedSocialFormSet(instance=config_contacto)

    # -------------------------------------------------------------
    # 6. CONSULTAS A BASE DE DATOS PARA TODAS LAS PESTAÑAS
    # -------------------------------------------------------------
    faqs = PreguntaFrecuente.objects.all()
    if hasattr(PreguntaFrecuente, 'orden'):
        faqs = faqs.order_by('columna', 'orden') if hasattr(PreguntaFrecuente, 'columna') else faqs.order_by('orden')

    resenas = Resena.objects.all().order_by('-id')
    fotos_instalaciones = FotoInstalacion.objects.all().order_by('seccion', 'orden')
    fotos_comunidad_cms = FotoComunidad.objects.all().order_by('orden')
    profesores_cms = Profesor.objects.all().order_by('id')
    planes_cms = Plan.objects.prefetch_related('beneficios').all().order_by('id')
    
    # ---> ACÁ SE AGREGA LA LÓGICA DE EMPLEADOS ELEGIBLES <---
    empleados_elegibles = Empleado.objects.filter(
        usuario__groups__name='Profesores', 
        perfil_web__isnull=True
    ).select_related('usuario')
    
    # ---> BUSCAMOS LOS PLANES OPERATIVOS QUE AÚN NO ESTÁN EN LA WEB <---
    planes_operativos_elegibles = PlanOperativo.objects.filter(activo=True, perfil_web__isnull=True)

    # -------------------------------------------------------------
    # 7. CONTEXTO COMPLETO PARA EL TEMPLATE
    # -------------------------------------------------------------
    contexto = {
        'sin_clases': False,
        'clases_disponibles': clases_disponibles,
        'clase_actual': clase_actual,
        'form': form,
        'formset': formset, 
        'config_contacto': config_contacto,  
        'redes_formset': redes_formset,      
        'faqs': faqs,
        'resenas': resenas,
        'fotos_instalaciones': fotos_instalaciones,
        'fotos_comunidad_cms': fotos_comunidad_cms,
        'profesores_cms': profesores_cms,
        'planes_cms': planes_cms,
        'empleados_elegibles': empleados_elegibles,
        'planes_operativos_elegibles': planes_operativos_elegibles,
    }
    return render(request, 'gestion_web.html', contexto)






@solo_gerencia
def buscar_planes_crud(request):
    """Listado y búsqueda dinámica por GET usando __icontains y .exists()."""
    q = request.GET.get('q', '').strip()
    estado = request.GET.get('estado', '').strip()

    planes = PlanOperativo.objects.all().order_by('-activo', 'precio', 'id')
    if q:
        planes = planes.filter(nombre_plan__icontains=q)
    if estado == 'activos':
        planes = planes.filter(activo=True)
    elif estado == 'inactivos':
        planes = planes.filter(activo=False)

    hay_resultados = planes.exists()

    return render(request, 'gerente/buscar_planes.html', {
        'planes': planes,
        'hay_resultados': hay_resultados,
        'q': q,
        'estado': estado,
        'total_resultados': planes.count(),
    })


@solo_gerencia
def crear_plan_crud(request):
    """Alta de PlanOperativo validada con ModelForm."""
    if request.method == 'POST':
        form = PlanOperativoForm(request.POST)
        if form.is_valid():
            plan = form.save()
            messages.success(request, f'Plan "{plan.nombre_plan}" creado correctamente.')
            return redirect('gerente_buscar_planes')
        messages.error(request, 'Revisá los campos con error antes de guardar.')
    else:
        form = PlanOperativoForm()

    return render(request, 'gerente/crear_plan.html', {'form': form})


@solo_gerencia
def actualizar_plan_crud(request, id):
    """Edición por clave primaria usando get_object_or_404 e instance=plan."""
    plan = get_object_or_404(PlanOperativo, id=id)

    if request.method == 'POST':
        form = PlanOperativoForm(request.POST, instance=plan)
        if form.is_valid():
            form.save()
            messages.success(request, f'Plan "{plan.nombre_plan}" actualizado correctamente.')
            return redirect('gerente_buscar_planes')
        messages.error(request, 'Revisá los campos con error antes de guardar los cambios.')
    else:
        form = PlanOperativoForm(instance=plan)

    return render(request, 'gerente/actualizar_plan.html', {
        'form': form,
        'plan': plan,
    })


@solo_gerencia
def eliminar_plan_crud(request, id):
    """Eliminación segura en 2 pasos: GET muestra confirmación, POST ejecuta .delete()."""
    plan = get_object_or_404(PlanOperativo, id=id)

    if request.method == 'POST':
        nombre = plan.nombre_plan
        try:
            plan.delete()
            messages.success(request, f'Plan "{nombre}" eliminado definitivamente.')
        except (RestrictedError, ProtectedError):
            messages.error(
                request,
                f'No se puede eliminar "{nombre}" porque tiene inscripciones asociadas. Podés editarlo y desactivarlo.',
            )
        return redirect('gerente_buscar_planes')

    return render(request, 'gerente/eliminar_plan.html', {'plan': plan})