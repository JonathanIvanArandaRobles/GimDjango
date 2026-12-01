from django.contrib.auth.decorators import login_required
from django.shortcuts import render

from django.contrib import messages
from django.contrib.auth import update_session_auth_hash
from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render
from django.utils import timezone

from gerente.models import Asistencia
from .forms import PerfilSocioForm, UsuarioPerfilForm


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
    return render(request, 'notificacion_cliente.html', {'active_tab': 'notificaciones'})


@login_required
def ayuda_socio(request):
    return render(request, 'ayuda_cliente.html', {'active_tab': 'ayuda'})