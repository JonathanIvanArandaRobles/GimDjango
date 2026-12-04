from django.shortcuts import render, get_object_or_404

from django.core.mail import EmailMessage, send_mail
from django.template.loader import render_to_string
from .forms import ContactoForm

from .utils import enviar_correo_brevo

from .models import Clase, Plan, Profesor, Resena, ConsultaContacto
from .models import FotoInstalacion, FotoComunidad, PreguntaFrecuente, ConfiguracionContacto
from gerente.views import asegurar_planes_fijos

from django.shortcuts import render, redirect, get_object_or_404
from django.http import JsonResponse
from django.contrib.auth import authenticate, login, get_user_model

import os
import re, time
from datetime import date, timedelta
from decimal import Decimal

from django.conf import settings
from django.contrib import messages
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import Group
from django.contrib.auth.tokens import default_token_generator
from django.core.cache import cache
from django.db import transaction
from django.http import JsonResponse
from django.shortcuts import redirect
from django.urls import reverse
from django.utils import timezone
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from gerente.models import Domicilio, Inscripcion, Localidad, MedioPago, Pago, PlanOperativo, Socio, Usuario
from gerente.views import recepcionista_en_horario_de_turno
from recepcionista.services.mercadopago import consultar_estado_webhook, crear_preferencia_web
from recepcionista.views_pagos import (
    _activar_inscripcion_y_reservas,
    _asegurar_catalogo_base_pagos,
    _registrar_auditoria_pago,
    _turno_actual_label,
)



def inicio(request):
    # 1. Traemos todos los datos de la base de datos
    # Trae todas las clases de la base de datos
    clases = Clase.objects.all()
    # Trae todos los planes de la base de datos 
    planes = Plan.objects.all()  
    # Obtenemos los profesores
    profesores = Profesor.objects.all()  
    # Obtenemos las reseñas cargadas
    resenas = Resena.objects.all()  
    
    asegurar_planes_fijos()
    planes = Plan.objects.all().order_by('id')
    
    # Traemos las fotos de cada galería
    # 1. Hacés las consultas filtradas por sector y ordenadas
    fotos_musculacion = FotoInstalacion.objects.filter(seccion='musculacion').order_by('orden')
    fotos_cardio = FotoInstalacion.objects.filter(seccion='cardio').order_by('orden')
    

    # 2. Los empaquetamos en un diccionario (el nombre 'profesores' debe coincidir con el de tu for en HTML)
    contexto = {
        'clases': clases, 
        'planes': planes, # Enviamos la variable al HTML
        'profesores': profesores,  # Lo pasamos al template
        'resenas': resenas,  # Pasamos las reseñas al template
        'fotos_musculacion': fotos_musculacion,
        'fotos_cardio': fotos_cardio
    }

    # Las envía a tu archivo HTML principal
    return render(request, 'index_front.html', contexto)

def clase_detalle(request, slug):
    # Busca la clase por su slug en MySQL. Si no existe, devuelve 404.
    clase = get_object_or_404(Clase, slug=slug)

    # Trae TODAS las clases para rellenar el menú del Header
    todas_las_clases = Clase.objects.all()
    
    # IMPORTANTE: Asegurate de que clase_detalle.html esté junto a index_front.html
    return render(request, 'clase_detalle.html', {
        'clase': clase,
        'clases': todas_las_clases  # Esto hace que funcione el dropdown
    })

def about(request):
    clases = Clase.objects.all()
    # Traemos las fotos de la comunidad
    fotos_comunidad = FotoComunidad.objects.all()

    # 2. Los empaquetamos en un diccionario (debe coincidir con el de tu for en HTML)
    contexto = {
        'clases': clases,
        'fotos_comunidad': fotos_comunidad
    }
    return render(request, 'about_front.html', contexto)




def contacto(request):
    clases = Clase.objects.all()
    faqs_col1 = PreguntaFrecuente.objects.filter(columna=1)
    faqs_col2 = PreguntaFrecuente.objects.filter(columna=2)

    if request.method == 'POST':
        form = ContactoForm(request.POST)
        if form.is_valid():
            contacto_obj = form.save()
            nombre_completo = f"{contacto_obj.nombre} {contacto_obj.apellido}".strip()

            # 1. Notificación HTML al gimnasio / recepción
            template_html = render_to_string('email-template.html', {
                'nombre': nombre_completo,
                'celular': contacto_obj.celular or 'No especificó',
                'email': contacto_obj.email,
                'asunto': contacto_obj.asunto,
                'mensaje': contacto_obj.mensaje,
                'fecha': contacto_obj.fecha,
            })
            destinatario_admin = getattr(settings, 'CONTACT_EMAIL', '') or settings.DEFAULT_FROM_EMAIL
            asunto_admin = f"NUEVA CONSULTA - OESTE CLUB: {contacto_obj.asunto}"

            # 2. Acuse de recibo automático al cliente (HTML)
            html_acuse = render_to_string('email_acuse_cliente.html', {
                'nombre': contacto_obj.nombre,
                'asunto': contacto_obj.asunto,
                'mensaje': contacto_obj.mensaje,
                'fecha': contacto_obj.fecha,
            })
            asunto_cliente = 'Hemos recibido tu consulta — Oeste Fitness Club'

            if getattr(settings, 'BREVO_API_KEY', ''):
                if destinatario_admin:
                    enviar_correo_brevo(
                        asunto_admin,
                        template_html,
                        destinatario_admin,
                        reply_to=contacto_obj.email,
                    )
                enviar_correo_brevo(asunto_cliente, html_acuse, contacto_obj.email)
            else:
                if destinatario_admin:
                    email_admin = EmailMessage(
                        subject=asunto_admin,
                        body=template_html,
                        from_email=settings.DEFAULT_FROM_EMAIL,
                        to=[destinatario_admin],
                        reply_to=[contacto_obj.email],
                    )
                    email_admin.content_subtype = 'html'
                    email_admin.send(fail_silently=True)

                send_mail(
                    subject=asunto_cliente,
                    message=(
                        f"Hola {contacto_obj.nombre},\n\n"
                        "¡Muchas gracias por comunicarte con Oeste Fitness Club! "
                        "Recibimos correctamente tu consulta y nuestro equipo de recepción te responderá a la brevedad.\n\n"
                        f"Resumen de tu consulta ({contacto_obj.asunto}):\n"
                        f"\"{contacto_obj.mensaje}\"\n\n"
                        "Atentamente,\nEl equipo de Oeste Fitness Club · San Justo."
                    ),
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[contacto_obj.email],
                    html_message=html_acuse,
                    fail_silently=True,
                )

            messages.success(request, '¡Tu consulta fue enviada con éxito! Revisá tu correo.')
            return redirect(f"{reverse('contacto_front')}?enviado=1#form")
        else:
            messages.error(request, 'Revisá los campos obligatorios antes de enviar tu consulta.')
    else:
        form = ContactoForm()

    config = ConfiguracionContacto.objects.first()
    consulta_enviada = request.GET.get('enviado') == '1'

    contexto = {
        'clases': clases,
        'faqs_col1': faqs_col1,
        'faqs_col2': faqs_col2,
        'info_contacto': config,
        'form': form,
        'consulta_enviada': consulta_enviada,
    }
    return render(request, 'contacto_front.html', contexto)











    
    
    

def _solo_digitos_front(valor):
    return re.sub(r'\D', '', str(valor or ''))


def _obtener_catalogo_planes_registro():
    """
    Vincula las 3 categorías visuales del Front con los PlanOperativo reales en MySQL.
    Garantiza que el monto cobrado siempre provenga del servidor.
    """
    _asegurar_catalogo_base_pagos()
    planes_op = list(PlanOperativo.objects.filter(activo=True).order_by('precio', 'id'))

    def buscar_plan(palabras_si, palabras_no=()):
        for p in planes_op:
            n = (p.nombre_plan or '').lower()
            if all(k in n for k in palabras_si) and not any(k in n for k in palabras_no):
                return p
        return planes_op[0] if planes_op else None

    p_gim_3 = buscar_plan(('3',), ('clase', 'pilates', 'combo', '+'))
    p_gim_libre = buscar_plan(('libre',), ('clase', 'pilates', 'combo', '+'))
    p_combo_2 = buscar_plan(('2',), ('solo',))
    p_combo_3 = buscar_plan(('3', 'libre')) or buscar_plan(('3', '+'))
    p_pil_2 = buscar_plan(('solo', '2')) or buscar_plan(('pilates', '2'), ('gym', 'gim', 'combo', '+'))
    p_pil_3 = buscar_plan(('solo', '3')) or buscar_plan(('pilates', '3'), ('gym', 'gim', 'combo', '+'))

    def fmt_precio(plan_obj):
        val = int(round(float(plan_obj.precio))) if plan_obj else 0
        return f"{val:,}".replace(",", ".")

    return {
        'musculacion': {
            'key': 'musculacion',
            'nombre': 'MUSCULACIÓN + CLASES',
            'mod1': {'id': p_gim_3.id, 'titulo': '3 X SEMANA', 'desc': 'Acceso 3 días semanales', 'precio': fmt_precio(p_gim_3)},
            'mod2': {'id': p_gim_libre.id, 'titulo': 'PASE LIBRE', 'desc': 'Acceso todos los días', 'precio': fmt_precio(p_gim_libre)},
        },
        'combo': {
            'key': 'combo',
            'nombre': 'COMBO PILATES + GYM',
            'mod1': {'id': p_combo_2.id, 'titulo': '2 X SEMANA + GYM LIBRE', 'desc': 'Pilates 2 días + Gym pase libre', 'precio': fmt_precio(p_combo_2)},
            'mod2': {'id': p_combo_3.id, 'titulo': '3 X SEMANA + GYM LIBRE', 'desc': 'Pilates 3 días + Gym pase libre', 'precio': fmt_precio(p_combo_3)},
        },
        'pilates': {
            'key': 'pilates',
            'nombre': 'PILATES',
            'mod1': {'id': p_pil_2.id, 'titulo': '2 X SEMANA', 'desc': '2 clases semanales en grupos reducidos', 'precio': fmt_precio(p_pil_2)},
            'mod2': {'id': p_pil_3.id, 'titulo': '3 X SEMANA', 'desc': '3 clases semanales en grupos reducidos', 'precio': fmt_precio(p_pil_3)},
        },
    }


def validar_disponibilidad(request):
    """Endpoint AJAX en tiempo real para bloquear Email o DNI duplicados en gerente.Usuario."""
    email = request.GET.get('email', '').strip().lower()
    dni = _solo_digitos_front(request.GET.get('dni', ''))

    if email:
        existe = Usuario.objects.filter(email__iexact=email).exists()
        return JsonResponse({'existe': existe})

    if dni:
        existe = Usuario.objects.filter(dni=dni).exists() or Usuario.objects.filter(username=dni).exists()
        return JsonResponse({'existe': existe})

    return JsonResponse({'existe': False})


def registro(request):
    clases = Clase.objects.all()
    catalogo = _obtener_catalogo_planes_registro()
    plan_seleccionado = request.GET.get('plan', 'musculacion')
    if plan_seleccionado not in catalogo:
        plan_seleccionado = 'musculacion'

    errores = []
    form_data = {}

    if request.method == 'POST':
        form_data = request.POST
        nombre = request.POST.get('nombre', '').strip()
        apellido = request.POST.get('apellido', '').strip()
        dni = _solo_digitos_front(request.POST.get('dni', ''))
        nacimiento_str = request.POST.get('nacimiento', '').strip()
        calle = request.POST.get('calle', '').strip()
        altura = request.POST.get('altura', '').strip()
        piso = request.POST.get('piso', '').strip() or None
        depto = request.POST.get('depto', '').strip() or None
        localidad_nombre = request.POST.get('localidad', '').strip()
        celular = request.POST.get('celular', '').strip()
        email = request.POST.get('email', '').strip().lower()
        tel_emergencia = request.POST.get('tel_emergencia', '').strip()
        contacto_emergencia = request.POST.get('contacto_emergencia', '').strip() or None
        ocupacion = request.POST.get('ocupacion', '').strip() or None
        password1 = request.POST.get('password1', '')
        password2 = request.POST.get('password2', '')
        terminos = request.POST.get('terminos') == 'on'
        plan_operativo_id = request.POST.get('plan_operativo_id', '').strip()
        modo_pago = request.POST.get('modo_pago', 'recepcion').strip()  # 'mercadopago' | 'recepcion'

        # Validaciones de servidor (nunca confiar solo en JS)
        if len(nombre) < 2 or len(apellido) < 2:
            errores.append('Ingresá tu nombre y apellido completos.')
        if not (7 <= len(dni) <= 8):
            errores.append('El DNI debe tener 7 u 8 números sin puntos.')
        if Usuario.objects.filter(dni=dni).exists() or Usuario.objects.filter(username=dni).exists():
            errores.append('Ya existe una cuenta registrada con ese DNI.')
        if not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$', email):
            errores.append('Ingresá un correo electrónico válido.')
        elif Usuario.objects.filter(email__iexact=email).exists():
            errores.append('Ya existe una cuenta registrada con ese correo electrónico.')

        fecha_nac = None
        try:
            fecha_nac = date.fromisoformat(nacimiento_str)
            hoy = timezone.localdate()
            edad = hoy.year - fecha_nac.year - ((hoy.month, hoy.day) < (fecha_nac.month, fecha_nac.day))
            if edad < 14 or edad > 100:
                errores.append('La edad mínima para registrarse es de 14 años.')
        except ValueError:
            errores.append('Ingresá una fecha de nacimiento válida.')

        if not calle or not altura or not localidad_nombre:
            errores.append('Completá calle, número y localidad.')
        if len(_solo_digitos_front(celular)) < 10:
            errores.append('Ingresá un celular válido con código de área (mínimo 10 dígitos).')
        if len(_solo_digitos_front(tel_emergencia)) < 8:
            errores.append('Ingresá un teléfono de emergencia válido.')

        pass_ok = (
            len(password1) >= 8
            and re.search(r'[a-z]', password1)
            and re.search(r'[A-Z]', password1)
            and re.search(r'\d', password1)
            and password1 == password2
        )
        if not pass_ok:
            errores.append('La contraseña debe tener al menos 8 caracteres, mayúscula, minúscula, 1 número y coincidir.')
        if not terminos:
            errores.append('Debés aceptar los Términos y Condiciones y la Política de Privacidad.')

        plan_op = PlanOperativo.objects.filter(id=plan_operativo_id, activo=True).first() if plan_operativo_id.isdigit() else None
        if not plan_op:
            errores.append('Seleccioná un plan y modalidad válidos.')

        if not errores:
            hoy = timezone.localdate()
            medio_nombre = 'Mercado Pago' if modo_pago == 'mercadopago' else 'Efectivo'

            with transaction.atomic():
                loc_obj, _ = Localidad.objects.get_or_create(nombre_localidad=localidad_nombre)
                domicilio_obj = Domicilio.objects.create(
                    localidad=loc_obj,
                    calle=calle,
                    numero=altura,
                    piso=piso,
                    departamento=depto,
                )

                nuevo_usuario = Usuario.objects.create_user(
                    username=dni,
                    email=email,
                    password=password1,
                    first_name=nombre,
                    last_name=apellido,
                    dni=dni,
                    celular=celular,
                    fecha_nacimiento=fecha_nac,
                    domicilio=domicilio_obj,
                    is_active=True,
                )
                # Regla crítica: el registro público SOLO asigna rol Socio
                grupo_socio, _ = Group.objects.get_or_create(name='Socio')
                nuevo_usuario.groups.add(grupo_socio)

                socio = Socio.objects.create(
                    usuario=nuevo_usuario,
                    apto_medico_al_dia=False,
                    apto_gracia_hasta=hoy + timedelta(days=15),
                    datos_medicos='15 días de gracia reglamentaria (alta web). Foto biométrica pendiente en recepción.',
                    contacto_emergencia_nombre=contacto_emergencia,
                    contacto_emergencia_telefono=tel_emergencia,
                    ocupacion_o_institucion=ocupacion,
                    acepta_terminos_condiciones=True,
                )

                duracion = int(plan_op.duracion_dias or 30)
                inscripcion = Inscripcion.objects.create(
                    socio=socio,
                    plan=plan_op,
                    fecha_inicio=hoy,
                    fecha_fin=hoy + timedelta(days=duracion),
                    estado='pendiente',
                    activo=True,
                )

                medio_obj, _ = MedioPago.objects.get_or_create(
                    nombre_medio=medio_nombre, defaults={'activo': True}
                )
                precio_srv = Decimal(str(plan_op.precio or 0)).quantize(Decimal('0.01'))
                pago = Pago.objects.create(
                    socio=socio,
                    inscripcion=inscripcion,
                    medio_pago=medio_obj,
                    monto_base=precio_srv,
                    descuento_pct=Decimal('0.00'),
                    monto_descuento=Decimal('0.00'),
                    monto_total=precio_srv,
                    vuelto=Decimal('0.00'),
                    tipo_operacion='alta',
                    estado='Pendiente',
                    turno=_turno_actual_label(),
                    activo=True,
                )
                pago.numero_comprobante = f"OF-{pago.pk:04d}"
                external_ref = f"OF-WEB-{pago.pk}-{int(time.time())}"
                pago.external_reference = external_ref
                pago.save(update_fields=['numero_comprobante', 'external_reference'])

                _registrar_auditoria_pago(
                    pago,
                    tipo_movimiento='ALTA_WEB_MP' if modo_pago == 'mercadopago' else 'ALTA_WEB_RECEPCION',
                    usuario_op=nuevo_usuario,
                    monto_anterior=Decimal('0.00'),
                    estado_anterior='',
                    detalle=f"Alta web de {nombre} {apellido} · {plan_op.nombre_plan} ({medio_nombre})",
                )

            login(request, nuevo_usuario)

            # OPCIÓN A: Redirigir a Mercado Pago Checkout Pro
            if modo_pago == 'mercadopago':
                base_url = getattr(settings, 'PUBLIC_BASE_URL', '') or request.build_absolute_uri('/').rstrip('/')
                resultado_url = f"{base_url}{reverse('registro_pago_resultado')}"
                ok, mp_data, _ = crear_preferencia_web(
                    amount=pago.monto_total,
                    title=f"{plan_op.nombre_plan} - Oeste Fitness Club",
                    description=f"Alta socio DNI {dni} · Comprobante {pago.numero_comprobante}",
                    external_reference=external_ref,
                    notification_path=reverse('recepcionista:api_mp_webhook'),
                    back_urls={
                        'success': f"{resultado_url}?resultado=aprobado&ref={external_ref}",
                        'pending': f"{resultado_url}?resultado=pendiente&ref={external_ref}",
                        'failure': f"{resultado_url}?resultado=rechazado&ref={external_ref}",
                    },
                    payer_email=email,
                    payer_name=f"{nombre} {apellido}",
                )
                if ok and (mp_data.get('init_point') or mp_data.get('sandbox_init_point')):
                    return redirect(mp_data.get('init_point') or mp_data.get('sandbox_init_point'))

                # Si falla conexión con MP, queda como alta pendiente en recepción sin perder el registro
                messages.warning(
                    request,
                    'Tu cuenta fue creada, pero Mercado Pago no respondió. Podés abonar tu plan en recepción.'
                )
                return redirect(f"{reverse('registro_pago_resultado')}?resultado=recepcion&ref={external_ref}")

            # OPCIÓN B: Pagar en recepción (queda Pendiente en pagos.html)
            return redirect(f"{reverse('registro_pago_resultado')}?resultado=recepcion&ref={external_ref}")

    return render(request, 'registro_front.html', {
        'clases': clases,
        'catalogo': catalogo,
        'plan_seleccionado': plan_seleccionado,
        'errores': errores,
        'form_data': form_data,
    })


def registro_pago_resultado(request):
    """Pantalla de confirmación tras registrarse (pago aprobado MP o pendiente en recepción)."""
    clases = Clase.objects.all()
    ref = (request.GET.get('ref') or request.GET.get('external_reference') or '').strip()
    resultado = (request.GET.get('resultado') or request.GET.get('status') or 'recepcion').strip().lower()
    mp_payment_id = (request.GET.get('payment_id') or request.GET.get('collection_id') or '').strip()

    pago = Pago.objects.select_related('inscripcion__plan', 'socio__usuario', 'medio_pago').filter(
        external_reference=ref
    ).first() if ref else None

    # Fallback si el usuario vuelve de MP antes de que llegue el webhook
    if pago and pago.estado == 'Pendiente' and mp_payment_id and resultado in ('aprobado', 'approved'):
        approved, ext_ref, real_mp_id = consultar_estado_webhook('payment', mp_payment_id)
        if approved and ext_ref == pago.external_reference:
            with transaction.atomic():
                pago_locked = Pago.objects.select_for_update().select_related('inscripcion').get(pk=pago.pk)
                if pago_locked.estado != 'Pagado':
                    pago_locked.estado = 'Pagado'
                    pago_locked.mp_payment_id = f"MP-{real_mp_id}"
                    pago_locked.save(update_fields=['estado', 'mp_payment_id'])
                    _activar_inscripcion_y_reservas(pago_locked, usuario_op=pago_locked.socio.usuario)
                    _registrar_auditoria_pago(
                        pago_locked,
                        tipo_movimiento='MP_WEB_CONFIRMADO_RETORNO',
                        usuario_op=pago_locked.socio.usuario,
                        monto_anterior=pago_locked.monto_total,
                        estado_anterior='Pendiente',
                        detalle=f"Acreditado al retornar de Checkout Pro ({pago_locked.mp_payment_id})",
                    )
                pago = pago_locked

    return render(request, 'registro_resultado_front.html', {
        'clases': clases,
        'pago': pago,
        'resultado': resultado,
    })


def _redirigir_segun_rol(request, user):
    """Determina el destino según el Group de Django (el usuario nunca elige su rol)."""
    grupos = set(user.groups.values_list('name', flat=True))

    if user.is_superuser or grupos.intersection({'Dueño', 'Gerente', 'Administrador'}):
        return redirect('dashboard')

    if grupos.intersection({'Recepcionista', 'Recepcionistas'}):
        return redirect('recepcionista:inicio')

    if grupos.intersection({'Profesor', 'Profesores'}):
        # TODO: cambiar por el panel de profesor cuando exista su app/ruta
        return redirect('index_front')

    # Socio / Cliente
    return redirect('socio_inicio')


def login_usuario(request):
    if request.user.is_authenticated:
        return _redirigir_segun_rol(request, request.user)

    clases = Clase.objects.all()
    error_login = ''
    error_tipo = 'error'
    identificador = ''

    # Rate-limiting real en servidor por IP (máx 5 intentos cada 60s)
    client_ip = request.META.get('HTTP_X_FORWARDED_FOR', request.META.get('REMOTE_ADDR', 'local')).split(',')[0].strip()
    cache_key = f"login_fail_{client_ip}"
    intentos_srv = cache.get(cache_key, 0)

    if request.method == 'POST':
        if request.POST.get('website_url'):  # Honeypot anti-bot
            return redirect('login_front')

        if intentos_srv >= 5:
            error_login = 'Demasiados intentos fallidos desde esta conexión. Esperá 1 minuto para reintentar.'
            error_tipo = 'warning'
        else:
            identificador = request.POST.get('identificador', '').strip()
            password = request.POST.get('password', '')
            recordarme = request.POST.get('recordarme') == 'on'

            # Permite Email, DNI o Username (dueño/empleados/socios)
            user_obj = None
            if '@' in identificador:
                user_obj = Usuario.objects.filter(email__iexact=identificador).first()
            else:
                dni_clean = _solo_digitos_front(identificador)
                user_obj = (
                    Usuario.objects.filter(username__iexact=identificador).first()
                    or (Usuario.objects.filter(dni=dni_clean).first() if dni_clean else None)
                )

            if not user_obj:
                cache.set(cache_key, intentos_srv + 1, timeout=60)
                error_login = 'No encontramos ninguna cuenta asociada a ese usuario, Email o DNI.'
            elif not user_obj.is_active:
                error_login = 'Tu cuenta se encuentra inactiva o sin acceso habilitado. Consultá en administración.'
                error_tipo = 'warning'
            else:
                user = authenticate(request, username=user_obj.username, password=password)
                if user is None:
                    cache.set(cache_key, intentos_srv + 1, timeout=60)
                    error_login = 'La contraseña ingresada es incorrecta.'
                else:
                    # Validar turno activo si es Recepcionista antes de iniciar sesión
                    grupos = set(user.groups.values_list('name', flat=True))
                    if grupos.intersection({'Recepcionista', 'Recepcionistas'}) and not user.is_superuser:
                        permitido, msg_turno = recepcionista_en_horario_de_turno(user)
                        if not permitido:
                            error_login = msg_turno
                            error_tipo = 'warning'
                            return render(request, 'login_front.html', {
                                'clases': clases,
                                'error_login': error_login,
                                'error_tipo': error_tipo,
                                'identificador_previo': identificador,
                            })

                    cache.delete(cache_key)
                    login(request, user)
                    if not recordarme:
                        request.session.set_expiry(0)

                    # Aviso no bloqueante si es Socio con cuota vencida o pago pendiente
                    if hasattr(user, 'perfil_socio'):
                        hoy = timezone.localdate()
                        ultima = user.perfil_socio.inscripciones.order_by('-fecha_fin', '-id').first()
                        if ultima and ultima.estado == 'pendiente':
                            messages.warning(request, 'Tu alta está pendiente de pago. Acercate a recepción o aboná online.')
                        elif ultima and ultima.fecha_fin < hoy:
                            messages.warning(request, 'Tu membresía se encuentra vencida. Renovala en recepción para reservar clases.')

                    return _redirigir_segun_rol(request, user)

    return render(request, 'login_front.html', {
        'clases': clases,
        'error_login': error_login,
        'error_tipo': error_tipo,
        'identificador_previo': identificador,
    })


def logout_usuario(request):
    logout(request)
    return redirect('index_front')


def solicitar_reset_clave(request):
    """Endpoint seguro con respuesta anti-enumeración para recuperación de contraseña."""
    if request.method != 'POST':
        return JsonResponse({'ok': False}, status=405)

    email = request.POST.get('email', '').strip().lower()
    if not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$', email):
        return JsonResponse({'ok': False, 'error': 'Ingresá un correo con formato válido.'}, status=400)

    user = Usuario.objects.filter(email__iexact=email, is_active=True).first()
    if user:
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        # Cuando habilites PasswordResetConfirmView, enviá este enlace por send_mail():
        reset_link = request.build_absolute_uri(f"/reset/{uid}/{token}/")
        try:
            send_mail(
                subject='Recuperación de contraseña — Oeste Fitness Club',
                message=f"Hola {user.first_name},\n\nIngresá al siguiente enlace para restablecer tu clave:\n{reset_link}\n\nSi no solicitaste este cambio, ignorá este correo.",
                from_email=None,
                recipient_list=[user.email],
                fail_silently=True,
            )
        except Exception:
            pass

    return JsonResponse({
        'ok': True,
        'mensaje': 'Si el correo está registrado, recibirás un enlace de recuperación en los próximos minutos.'
    })
    
    










def politica_privacidad(request):
    """Renderiza la Política de Privacidad conforme a la Ley N° 25.326 (Argentina)."""
    clases = Clase.objects.all()
    return render(request, 'politica_privacidad.html', {'clases': clases})


def terminos_condiciones(request):
    """Renderiza los Términos y Condiciones de uso de Oeste Fitness Club."""
    clases = Clase.objects.all()
    return render(request, 'terminos_condiciones.html', {'clases': clases})