from django.contrib.auth.decorators import login_required
from django.shortcuts import render

from django.contrib import messages
from django.contrib.auth import update_session_auth_hash
from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render
from django.utils import timezone

from gerente.models import Asistencia
from .forms import PerfilSocioForm, UsuarioPerfilForm

from django.contrib import messages
from django.contrib.auth import update_session_auth_hash
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone

from front.models import ConfiguracionContacto, ConsultaContacto
from gerente.models import Asistencia, AuditoriaReserva, HorarioOperativo, NotificacionSistema, Pago, ReservaClase
    
from .forms import PerfilSocioForm, QuejaForm, ResenaGimnasioForm, UsuarioPerfilForm, ValoracionProfesorForm
    
from .models import PreferenciaNotificacionSocio, Queja, ResenaGimnasio, ValoracionProfesor



@login_required
def inicio_socio(request):
    perfil_socio = getattr(request.user, 'perfil_socio', None)
    ultima_inscripcion = None
    if perfil_socio:
        ultima_inscripcion = (
            perfil_socio.inscripciones.select_related('plan')
            .filter(activo=True)
            .exclude(estado__in=['pendiente', 'anulada'])
            .order_by('-fecha_fin', '-id')
            .first()
        )
    return render(request, 'inicio_panel_del_cliente.html', {
        'active_tab': 'inicio',
        'perfil_socio': perfil_socio,
        'ultima_inscripcion': ultima_inscripcion,
    })


@login_required
def clases_reservas_socio(request):
    return render(request, 'clases_y_reservas_panel_del_cliente.html', {'active_tab': 'clases_reservas'})


@login_required
def membresia_socio(request):
    return render(request, 'mi_membres_a_panel_del_cliente.html', {'active_tab': 'membresia'})


@login_required
def pagos_socio(request):
    return render(request, 'pagos_panel_del_cliente.html', {'active_tab': 'pagos'})


@login_required
def rutina_socio(request):
    return render(request, 'mi_rutina_panel_del_cliente.html', {'active_tab': 'rutina'})


@login_required
def progreso_socio(request):
    return render(request, 'mi_progreso_panel_del_cliente.html', {'active_tab': 'progreso'})


@login_required
def perfil_socio(request):
    user = request.user
    perfil = getattr(user, 'perfil_socio', None)
    hoy = timezone.localdate()

    if request.method == 'POST':
        accion = request.POST.get('accion', 'actualizar_perfil')

        if accion == 'cambiar_password':
            actual = request.POST.get('current_password', '')
            nueva = request.POST.get('new_password', '')
            confirmar = request.POST.get('confirm_password', '')

            if not user.check_password(actual):
                messages.error(request, 'La contraseña actual ingresada es incorrecta.')
            elif len(nueva) < 8:
                messages.error(request, 'La nueva contraseña debe tener al menos 8 caracteres.')
            elif nueva != confirmar:
                messages.error(request, 'Las contraseñas nuevas no coinciden.')
            else:
                user.set_password(nueva)
                user.save()
                update_session_auth_hash(request, user)
                messages.success(request, 'Tu contraseña se actualizó correctamente.')
            return redirect('socio_perfil')

        usuario_form = UsuarioPerfilForm(request.POST, request.FILES, instance=user)
        socio_form = PerfilSocioForm(request.POST, instance=perfil) if perfil else None

        if usuario_form.is_valid() and (socio_form is None or socio_form.is_valid()):
            usuario_obj = usuario_form.save(commit=False)
            if request.POST.get('eliminar_foto') == '1' and not request.FILES.get('foto_perfil'):
                usuario_obj.foto_perfil = None
            usuario_obj.save()
            if socio_form is not None:
                socio_form.save()
            messages.success(request, 'Tus datos personales fueron actualizados con éxito.')
            return redirect('socio_perfil')

        messages.error(request, 'Revisá los campos con error antes de guardar.')
    else:
        usuario_form = UsuarioPerfilForm(instance=user)
        socio_form = PerfilSocioForm(instance=perfil) if perfil else None

    ultima_inscripcion = None
    if perfil:
        ultima_inscripcion = (
            perfil.inscripciones.select_related('plan')
            .filter(activo=True)
            .exclude(estado='anulada')
            .order_by('-fecha_fin', '-id')
            .first()
        )

    if ultima_inscripcion and ultima_inscripcion.estado == 'activa' and ultima_inscripcion.fecha_fin >= hoy:
        estado_socio = 'Activo Regular'
        estado_membresia = 'MEMBRESÍA ACTIVA'
    elif ultima_inscripcion and ultima_inscripcion.estado == 'pendiente':
        estado_socio = 'Pago Pendiente'
        estado_membresia = 'PAGO PENDIENTE'
    elif ultima_inscripcion:
        estado_socio = 'Cuota Vencida'
        estado_membresia = 'MEMBRESÍA VENCIDA'
    else:
        estado_socio = 'Sin Plan Activo'
        estado_membresia = 'SIN MEMBRESÍA'

    edad = None
    fecha_nac_str = '—'
    if user.fecha_nacimiento:
        fn = user.fecha_nacimiento
        edad = hoy.year - fn.year - ((hoy.month, hoy.day) < (fn.month, fn.day))
        fecha_nac_str = fn.strftime('%d/%m/%Y')

    sede_txt = 'San Justo, Buenos Aires'
    if getattr(user, 'domicilio_id', None) and user.domicilio and user.domicilio.localidad:
        sede_txt = f'{user.domicilio.localidad.nombre_localidad}, Buenos Aires'

    foto_url = user.foto_perfil.url if getattr(user, 'foto_perfil', None) else ''

    historial_accesos = list(
        Asistencia.objects.filter(usuario=user, activo=True).order_by('-fecha_hora_ingreso')[:5]
    )
    accesos_mes = Asistencia.objects.filter(
        usuario=user,
        activo=True,
        fecha_hora_ingreso__year=hoy.year,
        fecha_hora_ingreso__month=hoy.month,
    ).count()

    socio_ctx = {
        'estado': estado_socio,
        'numero_socio': f'OF-{user.pk:04d}',
        'sede': sede_txt,
        'dni': user.dni or user.username,
        'edad': edad if edad is not None else '—',
        'fecha_nacimiento': fecha_nac_str,
        'celular': user.celular or '',
        'foto_perfil': {'url': foto_url},
    }
    membresia_ctx = {
        'estado': estado_membresia,
        'nombre_plan': ultima_inscripcion.plan.nombre_plan if ultima_inscripcion else 'Sin plan asignado',
    }

    return render(request, 'mi_perfil_panel_del_cliente.html', {
        'active_tab': 'perfil',
        'usuario_form': usuario_form,
        'socio_form': socio_form,
        'socio': socio_ctx,
        'membresia': membresia_ctx,
        'historial_accesos': historial_accesos,
        'metricas': {'accesos_mes': accesos_mes},
    })
    
    
    






@login_required
def notificaciones_socio(request):
    user = request.user
    perfil = getattr(user, 'perfil_socio', None)
    hoy = timezone.localdate()
    preferencias, _ = PreferenciaNotificacionSocio.objects.get_or_create(usuario=user)
    mi_resena = (
        ResenaGimnasio.objects.filter(socio=perfil, activo=True).first()
        if perfil else None
    )

    # =====================================================================
    # ACCIONES POST (Quejas, Reseñas, Valoraciones, Preferencias y Reservas)
    # =====================================================================
    if request.method == 'POST':
        accion = request.POST.get('accion', '').strip()

        if accion == 'marcar_todas_leidas':
            NotificacionSistema.objects.filter(usuario_destino=user, leida=False).update(leida=True)
            Queja.objects.filter(autor=user, activo=True, leida_por_autor=False).update(leida_por_autor=True)
            if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
                return JsonResponse({'ok': True})
            messages.success(request, 'Todas tus notificaciones fueron marcadas como leídas.')
            return redirect('socio_notificaciones')

        if accion == 'marcar_leida':
            notif_id = request.POST.get('notif_id', '')
            if notif_id.isdigit():
                NotificacionSistema.objects.filter(id=int(notif_id), usuario_destino=user).update(leida=True)
            if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
                return JsonResponse({'ok': True})
            return redirect('socio_notificaciones')

        if accion == 'liberar_reserva' and perfil:
            reserva_id = request.POST.get('reserva_id', '')
            if reserva_id.isdigit():
                with transaction.atomic():
                    target = (
                        ReservaClase.objects.select_for_update()
                        .select_related('horario__clase')
                        .filter(id_reserva=int(reserva_id), socio=perfil, activo=True)
                        .exclude(estado='CANCELADA')
                        .first()
                    )
                    if target:
                        era_activa = target.estado in ('CONFIRMADA', 'PROVISIONAL')
                        h_locked = HorarioOperativo.objects.select_for_update().get(id_horario=target.horario_id)
                        target.estado = 'CANCELADA'
                        target.activo = False
                        target.cancel_reason = 'Liberada por el socio desde Notificaciones'
                        target.canceled_at = timezone.now()
                        target.canceled_by = user
                        target.save(update_fields=['estado', 'activo', 'cancel_reason', 'canceled_at', 'canceled_by'])

                        AuditoriaReserva.objects.create(
                            accion='BAJA_SOCIO_PANEL',
                            reserva=target,
                            socio=perfil,
                            horario=h_locked,
                            fecha_clase=target.fecha_reserva,
                            motivo='Liberada desde Centro de Notificaciones',
                            usuario=user,
                        )
                        if era_activa:
                            from recepcionista.views import _promover_primero_fifo
                            _promover_primero_fifo(h_locked, target.fecha_reserva, user)

                        messages.success(request, f'Liberaste tu cupo de {target.horario.clase.nombre_clase}.')
            return redirect('socio_notificaciones')

        if accion == 'guardar_preferencias':
            origen = request.POST.get('origen', 'modal')
            if origen == 'lateral':
                preferencias.alertas_whatsapp = request.POST.get('alertas_whatsapp') == 'on'
                preferencias.notificaciones_push = request.POST.get('notificaciones_push') == 'on'
            else:
                preferencias.aviso_lista_espera = request.POST.get('aviso_lista_espera') == 'on'
                preferencias.recordatorio_clases = request.POST.get('recordatorio_clases') == 'on'
                preferencias.avisos_mantenimiento = request.POST.get('avisos_mantenimiento') == 'on'
            preferencias.save()
            messages.success(request, 'Preferencias de alertas guardadas correctamente.')
            return redirect('socio_notificaciones')

        if accion == 'crear_queja':
            queja_form = QuejaForm(request.POST)
            if queja_form.is_valid():
                queja_obj = queja_form.save(commit=False)
                queja_obj.autor = user
                queja_obj.estado = 'pendiente'
                queja_obj.leida_por_autor = True
                queja_obj.save()

                # Avisar automáticamente al panel de notificaciones de Gerencia
                NotificacionSistema.objects.create(
                    usuario_remitente=user,
                    titulo=f"Reclamo de socio: {queja_obj.asunto[:75]}",
                    producto_relacionado='Atención al Socio / Quejas',
                    mensaje=queja_obj.descripcion,
                    prioridad='Alta',
                    tipo='queja',
                )
                messages.success(request, 'Tu reclamo/sugerencia fue registrado. Te avisaremos acá cuando sea respondido.')
            else:
                messages.error(request, 'Completá asunto y descripción para enviar tu queja o sugerencia.')
            return redirect('socio_notificaciones')

        if accion == 'eliminar_queja':
            queja_id = request.POST.get('queja_id', '')
            if queja_id.isdigit():
                Queja.objects.filter(
                    id_queja=int(queja_id),
                    autor=user,
                    estado='pendiente',
                    activo=True,
                ).update(activo=False)
                messages.info(request, 'El reclamo pendiente fue cancelado.')
            return redirect('socio_notificaciones')

        if accion == 'guardar_resena_gym':
            if not perfil:
                messages.error(request, 'Necesitás un perfil de socio activo para calificar el gimnasio.')
                return redirect('socio_notificaciones')
            resena_form = ResenaGimnasioForm(request.POST, instance=mi_resena)
            if resena_form.is_valid():
                resena_obj = resena_form.save(commit=False)
                resena_obj.socio = perfil
                resena_obj.activo = True
                resena_obj.save()
                messages.success(request, '¡Gracias por calificar a Oeste Fitness Club!')
            else:
                messages.error(request, 'Seleccioná una puntuación válida (1 a 5 estrellas).')
            return redirect('socio_notificaciones')

        if accion == 'crear_valoracion_profe':
            if not perfil:
                messages.error(request, 'Necesitás un perfil de socio activo para valorar profesores.')
                return redirect('socio_notificaciones')
            val_form = ValoracionProfesorForm(request.POST)
            if val_form.is_valid():
                val_obj = val_form.save(commit=False)
                val_obj.socio = perfil
                val_obj.save()
                profe_nom = val_obj.profesor.usuario.get_full_name() or val_obj.profesor.usuario.username
                messages.success(request, f'¡Tu calificación para Prof. {profe_nom} fue registrada!')
            else:
                messages.error(request, 'Seleccioná un profesor y una puntuación válida (1 a 5 estrellas).')
            return redirect('socio_notificaciones')

        if accion == 'eliminar_valoracion':
            val_id = request.POST.get('valoracion_id', '')
            if val_id.isdigit() and perfil:
                ValoracionProfesor.objects.filter(
                    id_valoracion=int(val_id),
                    socio=perfil,
                    activo=True,
                ).update(activo=False)
                messages.info(request, 'Valoración eliminada de tu historial.')
            return redirect('socio_notificaciones')

        return redirect('socio_notificaciones')

    # =====================================================================
    # ARMADO DEL FEED REAL DE NOTIFICACIONES (SINCRONIZADO CON MYSQL)
    # =====================================================================
    feed = []
    ahora = timezone.now()

    # 1. Reservas próximas del socio (hoy y futuras)
    clase_hoy_alerta = None
    if perfil:
        reservas_proximas = (
            ReservaClase.objects.select_related('horario__clase')
            .filter(
                socio=perfil,
                activo=True,
                fecha_reserva__gte=hoy,
                estado__in=['CONFIRMADA', 'PROVISIONAL', 'EN_ESPERA'],
            )
            .order_by('fecha_reserva', 'horario__hora_inicio')[:6]
        )
        for r in reservas_proximas:
            hora_txt = r.horario.hora_inicio.strftime('%H:%M')
            clase_nom = r.horario.clase.nombre_clase
            es_hoy = r.fecha_reserva == hoy

            if es_hoy and not clase_hoy_alerta and r.estado in ('CONFIRMADA', 'PROVISIONAL'):
                clase_hoy_alerta = {
                    'id': r.id_reserva,
                    'clase': clase_nom,
                    'hora': hora_txt,
                    'estado': r.get_estado_display(),
                }

            if r.promoted_at:
                feed.append({
                    'categoria': 'reservas',
                    'leida': False,
                    'urgente': True,
                    'borde': 'bg-primary-container',
                    'icono_bg': 'bg-primary/10 text-primary',
                    'icono': 'how_to_reg',
                    'badge_bg': 'bg-primary-fixed text-on-primary-fixed',
                    'badge': '¡Lugar Liberado!',
                    'fecha': r.promoted_at,
                    'fecha_txt': timezone.localtime(r.promoted_at).strftime('%d/%m %H:%M hs'),
                    'titulo': f"Cupo asignado desde lista de espera: {clase_nom}",
                    'cuerpo': (
                        f"Se liberó un lugar y ya quedaste en estado {r.get_estado_display()} para "
                        f"{clase_nom} el {r.fecha_reserva.strftime('%d/%m/%Y')} a las {hora_txt} hs."
                    ),
                    'reserva_id': r.id_reserva,
                    'puede_liberar': True,
                })
            elif es_hoy:
                feed.append({
                    'categoria': 'reservas',
                    'leida': False,
                    'urgente': True,
                    'borde': 'bg-error',
                    'icono_bg': 'bg-error-container text-on-error-container',
                    'icono': 'notification_important',
                    'badge_bg': 'bg-error-container text-on-error-container',
                    'badge': 'Clase Hoy',
                    'fecha': r.created_at,
                    'fecha_txt': f"Hoy · {hora_txt} hs",
                    'titulo': f"Tenés turno hoy: {clase_nom} ({hora_txt} hs)",
                    'cuerpo': (
                        f"Tu reserva figura como {r.get_estado_display()} en Sede San Justo. "
                        "Si no podés asistir, liberá tu cupo para que pase un socio en lista de espera."
                    ),
                    'reserva_id': r.id_reserva,
                    'puede_liberar': True,
                })
            elif r.estado == 'EN_ESPERA':
                feed.append({
                    'categoria': 'reservas',
                    'leida': True,
                    'urgente': False,
                    'borde': '',
                    'icono_bg': 'bg-surface-container-high text-secondary',
                    'icono': 'hourglass_top',
                    'badge_bg': 'bg-surface-container text-secondary',
                    'badge': 'En Lista de Espera',
                    'fecha': r.created_at,
                    'fecha_txt': r.fecha_reserva.strftime('%d/%m/%Y'),
                    'titulo': f"Lista de espera activa: {clase_nom} ({hora_txt} hs)",
                    'cuerpo': (
                        f"Estás en cola FIFO para {clase_nom} el {r.fecha_reserva.strftime('%d/%m/%Y')} "
                        f"a las {hora_txt} hs. Si se libera un lugar, el sistema te promoverá automáticamente."
                    ),
                    'reserva_id': r.id_reserva,
                    'puede_liberar': True,
                })

    # 2. Estado de membresía y últimos pagos
    alerta_membresia = None
    if perfil:
        ultima_insc = (
            perfil.inscripciones.select_related('plan')
            .filter(activo=True)
            .exclude(estado='anulada')
            .order_by('-fecha_fin', '-id')
            .first()
        )
        if ultima_insc:
            dias_restantes = (ultima_insc.fecha_fin - hoy).days
            duracion_total = max(1, (ultima_insc.fecha_fin - ultima_insc.fecha_inicio).days)
            porcentaje = max(0, min(100, int(((duracion_total - max(0, dias_restantes)) / duracion_total) * 100)))
            alerta_membresia = {
                'plan': ultima_insc.plan.nombre_plan,
                'fecha_fin': ultima_insc.fecha_fin.strftime('%d/%m/%Y'),
                'dias_restantes': dias_restantes,
                'porcentaje': porcentaje,
                'estado': ultima_insc.estado,
            }

            if ultima_insc.estado == 'pendiente':
                feed.append({
                    'categoria': 'membresia',
                    'leida': False,
                    'urgente': True,
                    'borde': 'bg-error',
                    'icono_bg': 'bg-error-container text-on-error-container',
                    'icono': 'pending_actions',
                    'badge_bg': 'bg-error-container text-on-error-container',
                    'badge': 'Pago Pendiente',
                    'fecha': ahora,
                    'fecha_txt': 'Acción requerida',
                    'titulo': f"Alta pendiente de acreditación: {ultima_insc.plan.nombre_plan}",
                    'cuerpo': "Tu suscripción está creada pero resta acreditar el pago en recepción o vía Mercado Pago para habilitar el molinete.",
                    'cta_url': 'socio_pagos',
                    'cta_label': 'Ver Pagos',
                    'cta_icon': 'credit_card',
                })
            elif dias_restantes < 0:
                feed.append({
                    'categoria': 'membresia',
                    'leida': False,
                    'urgente': True,
                    'borde': 'bg-error',
                    'icono_bg': 'bg-error-container text-on-error-container',
                    'icono': 'event_busy',
                    'badge_bg': 'bg-error-container text-on-error-container',
                    'badge': 'Membresía Vencida',
                    'fecha': ahora,
                    'fecha_txt': f"Venció el {ultima_insc.fecha_fin.strftime('%d/%m/%Y')}",
                    'titulo': f"Tu plan {ultima_insc.plan.nombre_plan} venció",
                    'cuerpo': "Renová tu abono para reactivar el ingreso por molinete y conservar tus reservas de clases.",
                    'cta_url': 'socio_membresia',
                    'cta_label': 'Ver Membresía',
                    'cta_icon': 'badge',
                })
            elif dias_restantes <= 10:
                feed.append({
                    'categoria': 'membresia',
                    'leida': False,
                    'urgente': True,
                    'borde': 'bg-tertiary',
                    'icono_bg': 'bg-tertiary-fixed text-on-tertiary-fixed',
                    'icono': 'calendar_clock',
                    'badge_bg': 'bg-tertiary-fixed text-on-tertiary-fixed',
                    'badge': 'Vencimiento Próximo',
                    'fecha': ahora,
                    'fecha_txt': f"Quedan {dias_restantes} día(s)",
                    'titulo': f"Próximo vencimiento: {ultima_insc.plan.nombre_plan}",
                    'cuerpo': f"Tu membresía vence el {ultima_insc.fecha_fin.strftime('%d/%m/%Y')}. Te quedan {dias_restantes} día(s) vigentes.",
                    'cta_url': 'socio_membresia',
                    'cta_label': 'Ver Membresía',
                    'cta_icon': 'credit_card',
                })

        ultimos_pagos = (
            Pago.objects.select_related('inscripcion__plan', 'medio_pago')
            .filter(socio=perfil, estado='Pagado', activo=True)
            .order_by('-fecha_pago')[:3]
        )
        for p in ultimos_pagos:
            plan_txt = p.inscripcion.plan.nombre_plan if p.inscripcion and p.inscripcion.plan else p.get_tipo_operacion_display()
            feed.append({
                'categoria': 'membresia',
                'leida': True,
                'urgente': False,
                'borde': '',
                'icono_bg': 'bg-surface-container-high text-primary',
                'icono': 'receipt_long',
                'badge_bg': 'bg-surface-container text-secondary',
                'badge': 'Pago Acreditado',
                'fecha': p.fecha_pago,
                'fecha_txt': timezone.localtime(p.fecha_pago).strftime('%d/%m/%Y %H:%M hs'),
                'titulo': f"Comprobante {p.numero_comprobante or f'#{p.pk}'} confirmado",
                'cuerpo': f"Se acreditó tu pago de ${p.monto_total:,.2f} ({p.medio_pago.nombre_medio}) por {plan_txt}.",
                'cta_url': 'socio_pagos',
                'cta_label': 'Ir a Pagos',
                'cta_icon': 'payments',
            })

    # 3. Notificaciones del sistema dirigidas al socio o comunicados generales del club (excluye kiosco/queja)
    notifs_sistema = (
        NotificacionSistema.objects.filter(
            Q(usuario_destino=user)
            | Q(usuario_destino__isnull=True, tipo__in=['comunicado', 'mantenimiento', 'club', 'general'])
        )
        .exclude(tipo__in=['kiosco', 'queja'])
        .order_by('-fecha_creacion')[:15]
    )
    for n in notifs_sistema:
        feed.append({
            'categoria': 'club',
            'leida': bool(n.leida),
            'urgente': (not n.leida) and n.prioridad in ('Alta', 'Urgente'),
            'borde': 'bg-primary' if not n.leida else '',
            'icono_bg': 'bg-surface-container-high text-on-surface',
            'icono': 'campaign',
            'badge_bg': 'bg-secondary-container text-on-secondary-fixed',
            'badge': 'Comunicado del Club',
            'fecha': n.fecha_creacion,
            'fecha_txt': timezone.localtime(n.fecha_creacion).strftime('%d/%m/%Y %H:%M hs'),
            'titulo': n.titulo,
            'cuerpo': n.mensaje,
            'notif_id': n.id if n.usuario_destino_id == user.id else None,
        })

    # 4. Quejas / Reclamos propios del socio
    mis_quejas = list(Queja.objects.filter(autor=user, activo=True).order_by('-fecha_queja')[:10])
    for q in mis_quejas:
        tiene_resp = bool((q.respuesta or '').strip())
        no_leida = not q.leida_por_autor
        feed.append({
            'categoria': 'quejas',
            'leida': not no_leida,
            'urgente': no_leida,
            'borde': 'bg-primary-container' if tiene_resp else ('bg-tertiary' if q.estado == 'en_revision' else ''),
            'icono_bg': 'bg-primary/10 text-primary' if q.estado == 'resuelta' else 'bg-tertiary-fixed text-on-tertiary-fixed',
            'icono': 'task_alt' if q.estado == 'resuelta' else 'feedback',
            'badge_bg': (
                'bg-primary-fixed text-on-primary-fixed' if q.estado == 'resuelta'
                else 'bg-tertiary-fixed text-on-tertiary-fixed'
            ),
            'badge': f"Reclamo · {q.get_estado_display()}",
            'fecha': q.fecha_respuesta or q.fecha_queja,
            'fecha_txt': timezone.localtime(q.fecha_queja).strftime('%d/%m/%Y %H:%M hs'),
            'titulo': q.asunto,
            'cuerpo': q.descripcion,
            'respuesta_club': q.respuesta if tiene_resp else '',
            'queja_id': q.id_queja if q.estado == 'pendiente' else None,
        })

    # 5. Consultas web enviadas con el mismo email del socio (privado: solo su propio correo)
    if user.email:
        mis_consultas_web = ConsultaContacto.objects.filter(email__iexact=user.email).order_by('-fecha')[:8]
        for c in mis_consultas_web:
            feed.append({
                'categoria': 'quejas',
                'leida': True,
                'urgente': False,
                'borde': 'bg-primary-container' if c.respondida else '',
                'icono_bg': 'bg-primary/10 text-primary' if c.respondida else 'bg-surface-container-high text-secondary',
                'icono': 'mark_email_read' if c.respondida else 'mail',
                'badge_bg': 'bg-primary-fixed text-on-primary-fixed' if c.respondida else 'bg-surface-container text-secondary',
                'badge': 'Consulta Web · Respondida' if c.respondida else 'Consulta Web · Pendiente',
                'fecha': c.fecha_respuesta or c.fecha,
                'fecha_txt': timezone.localtime(c.fecha).strftime('%d/%m/%Y %H:%M hs'),
                'titulo': f"Consulta web: {c.asunto}",
                'cuerpo': c.mensaje,
                'respuesta_club': c.respuesta if c.respondida else '',
            })

    # Orden cronológico: primero no leídas, luego más recientes
    feed.sort(key=lambda item: (item['leida'], -(item['fecha'].timestamp() if item.get('fecha') else 0)))

    unread_count = sum(1 for item in feed if not item['leida'])
    conteos = {
        'all': len(feed),
        'reservas': sum(1 for i in feed if i['categoria'] == 'reservas'),
        'membresia': sum(1 for i in feed if i['categoria'] == 'membresia'),
        'quejas': sum(1 for i in feed if i['categoria'] == 'quejas'),
        'club': sum(1 for i in feed if i['categoria'] == 'club'),
    }

    mis_valoraciones = (
        ValoracionProfesor.objects.select_related('profesor__usuario', 'clase')
        .filter(socio=perfil, activo=True)
        .order_by('-fecha_valoracion')[:10]
        if perfil else []
    )

    config_contacto = ConfiguracionContacto.objects.first()
    wa_numero = ''.join(ch for ch in (config_contacto.whatsapp if config_contacto else '5411539396546') if ch.isdigit())

    return render(request, 'notificacion_cliente.html', {
        'active_tab': 'notificaciones',
        'feed': feed,
        'unread_count': unread_count,
        'conteos': conteos,
        'clase_hoy_alerta': clase_hoy_alerta,
        'alerta_membresia': alerta_membresia,
        'preferencias': preferencias,
        'queja_form': QuejaForm(),
        'resena_form': ResenaGimnasioForm(instance=mi_resena),
        'valoracion_form': ValoracionProfesorForm(),
        'mi_resena': mi_resena,
        'mis_valoraciones': mis_valoraciones,
        'wa_numero': wa_numero or '5411539396546',
    })


@login_required
def ayuda_socio(request):
    return render(request, 'ayuda_cliente.html', {'active_tab': 'ayuda'})