# recepcionista/views_pagos.py
import base64
import json
import os
import re
import time
from datetime import timedelta
from decimal import Decimal, InvalidOperation

from django.conf import settings
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import Group
from django.core.files.base import ContentFile
from django.db import transaction
from django.db.models import Sum
from django.http import JsonResponse
from django.shortcuts import render
from django.urls import reverse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from gerente.models import (
    AuditoriaPago,
    AuditoriaReserva,
    Domicilio,
    Inscripcion,
    Localidad,
    MedioPago,
    Pago,
    PlanOperativo,
    ReservaClase,
    SesionCaja,
    Socio,
    Usuario,
)
from gerente.views import recepcionista_en_horario_de_turno, solo_en_turno_activo
from recepcionista.services.mercadopago import consultar_estado_webhook, crear_qr_dinamico


PLANES_BASE_PAGOS = [
    ("Solo Clases 2x/sem", Decimal("32000.00"), 30),
    ("Solo Clases 3x/sem", Decimal("35000.00"), 30),
    ("Gim 3 veces", Decimal("36000.00"), 30),
    ("Gim Libre", Decimal("40000.00"), 30),
    ("Gim Libre + Clases 2x/sem", Decimal("45000.00"), 30),
    ("Gim Libre + Clases 3x/sem", Decimal("49000.00"), 30),
]


def _turno_actual_label():
    hora = timezone.localtime(timezone.now()).hour
    if hora < 13:
        return "Mañana"
    if hora < 22:
        return "Tarde"
    return "Noche"


def _iniciales(nombre_completo):
    partes = [p for p in (nombre_completo or "").strip().split() if p]
    if not partes:
        return "SO"
    return "".join(p[0].upper() for p in partes[:2])


def _solo_digitos(valor):
    return re.sub(r"\D", "", str(valor or ""))


def _asegurar_catalogo_base_pagos():
    """Garantiza que existan los medios de pago y al menos un plan operativo activo en MySQL."""
    for nombre in ("Efectivo", "Mercado Pago"):
        MedioPago.objects.get_or_create(nombre_medio=nombre, defaults={"activo": True})

    if not PlanOperativo.objects.filter(activo=True).exists():
        for nombre, precio, dias in PLANES_BASE_PAGOS:
            PlanOperativo.objects.create(
                nombre_plan=nombre,
                precio=precio,
                duracion_dias=dias,
                activo=True,
            )


def _obtener_o_abrir_sesion_caja(usuario_op):
    """Obtiene la sesión de caja abierta del turno actual o la abre automáticamente."""
    hoy = timezone.localdate()
    turno = _turno_actual_label()
    sesion = (
        SesionCaja.objects.filter(fecha=hoy, turno=turno, estado="abierta")
        .order_by("-id_sesion")
        .first()
    )
    if sesion:
        return sesion
    return SesionCaja.objects.create(
        fecha=hoy,
        turno=turno,
        usuario_apertura=usuario_op if getattr(usuario_op, "is_authenticated", False) else None,
        estado="abierta",
    )


def _registrar_auditoria_pago(
    pago,
    tipo_movimiento,
    usuario_op=None,
    monto_anterior=None,
    estado_anterior="",
    detalle="",
):
    """Registra trazabilidad inmutable en AuditoriaPago (equivalente ORM de log_auditoria_pagos)."""
    recaudacion = (
        Pago.objects.filter(activo=True, estado="Pagado").aggregate(total=Sum("monto_total"))["total"]
        or Decimal("0.00")
    )
    AuditoriaPago.objects.create(
        pago=pago,
        socio=pago.socio,
        monto_anterior=monto_anterior,
        monto_nuevo=pago.monto_total,
        estado_anterior=estado_anterior or "",
        estado_nuevo=pago.estado,
        activo_pago=pago.activo,
        recaudacion_acumulada=recaudacion,
        usuario=usuario_op if getattr(usuario_op, "is_authenticated", False) else None,
        tipo_movimiento=tipo_movimiento[:80],
        detalle=(detalle or "")[:255],
    )


def _guardar_foto_base64(usuario, foto_b64):
    if not foto_b64 or not isinstance(foto_b64, str) or not foto_b64.startswith("data:image/"):
        return
    try:
        header, b64_data = foto_b64.split(";base64,", 1)
        ext = header.split("/")[-1].split(";")[0].lower()
        if ext not in ("jpeg", "jpg", "png", "webp"):
            ext = "jpg"
        raw = base64.b64decode(b64_data)
        filename = f"socio_{_solo_digitos(usuario.dni) or usuario.pk}_{int(time.time())}.{ext}"
        usuario.foto_perfil.save(filename, ContentFile(raw), save=True)
    except Exception:
        pass


def _obtener_plan_meta(plan):
    nombre = plan.nombre_plan or "Plan"
    low = nombre.lower()
    es_combo = ("+" in nombre) or ("combo" in low) or ("libre" in low and "clase" in low)

    if es_combo:
        badge = "FULL" if "3" in low else "COMBO"
        icon = "fitness_center"
        icon_color = "text-on-surface-variant" if "3" in low else "text-primary"
        sub = f"Vigencia {plan.duracion_dias} días · Acceso combinado"
    elif "clase" in low or "pilates" in low:
        badge = "3x/SEM" if "3" in low else ("2x/SEM" if "2" in low else "CLASES")
        icon = "groups"
        icon_color = "text-tertiary"
        sub = f"Vigencia {plan.duracion_dias} días · Clases grupales"
    elif "libre" in low:
        badge = "LIBRE"
        icon = "all_inclusive"
        icon_color = "text-primary"
        sub = f"Vigencia {plan.duracion_dias} días · Sin restricción horaria"
    else:
        badge = "3x/SEM" if "3" in low else f"{plan.duracion_dias}D"
        icon = "fitness_center"
        icon_color = "text-secondary"
        sub = f"Vigencia {plan.duracion_dias} días · Sala de musculación"

    return {
        "id": str(plan.id),
        "nombre": nombre,
        "sub": sub,
        "precio": float(plan.precio or 0),
        "duracionDias": int(plan.duracion_dias or 30),
        "badge": badge,
        "icon": icon,
        "iconColor": icon_color,
        "combo": es_combo,
    }


def _serializar_socio(socio, hoy):
    u = socio.usuario
    nombre = f"{u.first_name} {u.last_name}".strip() or u.username

    ultima_insc = (
        socio.inscripciones.select_related("plan")
        .filter(activo=True)
        .exclude(estado__in=["pendiente", "anulada"])
        .order_by("-fecha_fin", "-id")
        .first()
    )
    plan_id = str(ultima_insc.plan_id) if ultima_insc else ""
    vencimiento = ultima_insc.fecha_fin.isoformat() if ultima_insc else hoy.isoformat()

    # Cálculo real de los 4 estados del apto médico
    if socio.apto_medico_al_dia and (
        socio.apto_medico_vencimiento is None or socio.apto_medico_vencimiento >= hoy
    ):
        apto_estado = "vigente"
        if socio.apto_medico_vencimiento:
            apto_nota = f"Apto médico vigente hasta {socio.apto_medico_vencimiento.strftime('%d/%m/%Y')}."
        else:
            apto_nota = "Apto médico vigente y validado."
    elif socio.apto_medico_vencimiento and socio.apto_medico_vencimiento < hoy:
        apto_estado = "vencido"
        apto_nota = f"Certificado médico vencido el {socio.apto_medico_vencimiento.strftime('%d/%m/%Y')}. Solicitar renovación."
    elif socio.apto_gracia_hasta and socio.apto_gracia_hasta >= hoy:
        restantes = (socio.apto_gracia_hasta - hoy).days
        apto_estado = "gracia"
        apto_nota = f"En período de gracia: restan {restantes} día(s) para entregar certificado médico."
    else:
        dias_desde_alta = (hoy - socio.fecha_registro).days if socio.fecha_registro else 999
        if socio.apto_gracia_hasta is None and dias_desde_alta <= 15:
            restantes = max(0, 15 - dias_desde_alta)
            apto_estado = "gracia"
            apto_nota = f"En período de gracia: restan {restantes} día(s) para entregar certificado médico."
        else:
            apto_estado = "sin_entregar"
            apto_nota = "No presentó certificado médico y vencieron los 15 días de gracia."

    return {
        "id": str(socio.usuario_id),
        "dni": u.dni,
        "nombre": nombre,
        "iniciales": _iniciales(nombre),
        "cel": u.celular or "",
        "telEmergencia": socio.contacto_emergencia_telefono or "",
        "contactoEmergencia": socio.contacto_emergencia_nombre or "",
        "ocupacion": socio.ocupacion_o_institucion or "",
        "planId": plan_id,
        "vencimiento": vencimiento,
        "aptoEstado": apto_estado,
        "aptoNota": apto_nota,
    }


def _es_pago_de_turno_activo(pago, hoy, turno_actual):
    if pago.sesion_caja_id and pago.sesion_caja:
        return pago.sesion_caja.estado == "abierta" and pago.sesion_caja.fecha == hoy
    fecha_local = (
        timezone.localtime(pago.fecha_pago)
        if timezone.is_aware(pago.fecha_pago)
        else pago.fecha_pago
    )
    return (fecha_local.date() == hoy) and (pago.turno == turno_actual)


def _serializar_pago(pago, hoy, turno_actual):
    fecha_local = (
        timezone.localtime(pago.fecha_pago)
        if timezone.is_aware(pago.fecha_pago)
        else pago.fecha_pago
    )

    if pago.socio and pago.socio.usuario:
        u = pago.socio.usuario
        socio_nombre = f"{u.first_name} {u.last_name}".strip() or u.username
        socio_dni = u.dni
        socio_cel = u.celular or ""
    else:
        socio_nombre = "Cliente Mostrador"
        socio_dni = "—"
        socio_cel = ""

    if pago.inscripcion and pago.inscripcion.plan:
        plan_nombre = pago.inscripcion.plan.nombre_plan
        plan_sub = (
            f"Reactivación · Vigencia {pago.inscripcion.plan.duracion_dias} días"
            if pago.tipo_operacion == "reactivacion"
            else f"Vigencia {pago.inscripcion.plan.duracion_dias} días"
        )
        vigencia = (
            f"{pago.inscripcion.fecha_inicio.strftime('%d/%m/%Y')} al "
            f"{pago.inscripcion.fecha_fin.strftime('%d/%m/%Y')}"
        )
    else:
        plan_nombre = "Membresía / Pago"
        plan_sub = pago.get_tipo_operacion_display()
        vigencia = "—"

    if pago.empleado_cobro and pago.empleado_cobro.usuario:
        u_cob = pago.empleado_cobro.usuario
        recep_nombre = f"{u_cob.first_name} {u_cob.last_name}".strip() or u_cob.username
    elif pago.usuario_cobro:
        u_cob = pago.usuario_cobro
        recep_nombre = f"{u_cob.first_name} {u_cob.last_name}".strip() or u_cob.username
    else:
        recep_nombre = "Web / App"

    anulado_por_txt = ""
    if pago.anulado_por:
        anulado_por_txt = (
            f"{pago.anulado_por.first_name} {pago.anulado_por.last_name}".strip()
            or pago.anulado_por.username
        )
        if pago.autorizado_gerencia:
            anulado_por_txt = f"{anulado_por_txt} (Gerencia)"

    return {
        "id": pago.pk,
        "comprobante": pago.numero_comprobante or f"OF-{pago.pk:04d}",
        "fecha": fecha_local.strftime("%d/%m/%Y"),
        "hora": fecha_local.strftime("%H:%M hs"),
        "socio": socio_nombre,
        "iniciales": _iniciales(socio_nombre),
        "dni": socio_dni,
        "cel": socio_cel,
        "plan": plan_nombre,
        "planSub": plan_sub,
        "vigencia": vigencia,
        "importe": float(pago.monto_total or 0),
        "descuentoPct": float(pago.descuento_pct or 0),
        "vuelto": float(pago.vuelto or 0),
        "medio": pago.medio_pago.nombre_medio if pago.medio_pago else "Efectivo",
        "operacionMP": pago.mp_payment_id or "",
        "externalRef": pago.external_reference or "",
        "recepcionista": recep_nombre,
        "turno": pago.turno or turno_actual,
        "esTurnoActivo": _es_pago_de_turno_activo(pago, hoy, turno_actual),
        "esAlta": pago.tipo_operacion == "alta",
        "estado": pago.estado,
        "motivoAnulacion": pago.motivo_anulacion or "",
        "anuladoPor": anulado_por_txt,
    }


def _buscar_socio_por_dni(dni_raw):
    dni_clean = (dni_raw or "").strip()
    if not dni_clean:
        return None
    socio = Socio.objects.select_related("usuario").filter(usuario__dni=dni_clean).first()
    if socio:
        return socio
    digitos = _solo_digitos(dni_clean)
    if digitos:
        for s in Socio.objects.select_related("usuario").all():
            if _solo_digitos(s.usuario.dni) == digitos:
                return s
    return None


def _calcular_importes_servidor(plan, descuento_pct_raw):
    try:
        pct = Decimal(str(descuento_pct_raw or 0))
    except (InvalidOperation, ValueError):
        pct = Decimal("0")
    pct = max(Decimal("0"), min(Decimal("100"), pct))
    base = Decimal(str(plan.precio or 0)).quantize(Decimal("0.01"))
    descuento = (base * pct / Decimal("100")).quantize(Decimal("0.01"))
    total = max(Decimal("0.00"), (base - descuento).quantize(Decimal("0.01")))
    return base, descuento, total, pct


def _activar_inscripcion_y_reservas(pago, usuario_op=None):
    """Activa la inscripción vinculada y promueve reservas PROVISIONAL cubiertas a CONFIRMADA con auditoría."""
    insc = pago.inscripcion
    if not insc:
        return
    if insc.estado != "activa" or not insc.activo:
        insc.estado = "activa"
        insc.activo = True
        insc.save(update_fields=["estado", "activo"])

    if pago.socio_id:
        provisionales = list(
            ReservaClase.objects.select_for_update()
            .select_related("horario")
            .filter(
                socio_id=pago.socio_id,
                estado="PROVISIONAL",
                activo=True,
                fecha_reserva__lte=insc.fecha_fin,
            )
        )
        for res in provisionales:
            res.estado = "CONFIRMADA"
            res.fecha_limite_pago = None
            res.save(update_fields=["estado", "fecha_limite_pago"])
            AuditoriaReserva.objects.create(
                accion="CONFIRMACION_POR_PAGO",
                reserva=res,
                socio_id=pago.socio_id,
                horario=res.horario,
                fecha_clase=res.fecha_reserva,
                motivo=f"Confirmada automáticamente por Pago #{pago.pk}",
                usuario=usuario_op if getattr(usuario_op, "is_authenticated", False) else None,
            )


def _crear_registro_alta(data, usuario_op, medio_nombre, estado_pago, vuelto=Decimal("0.00")):
    nombre = (data.get("nombre") or "").strip()
    apellido = (data.get("apellido") or "").strip()
    dni = (data.get("dni") or "").strip()
    cel = (data.get("cel") or "").strip()
    email = (data.get("email") or "").strip()
    nacimiento = (data.get("nacimiento") or "").strip() or None
    calle = (data.get("calle") or "").strip()
    altura = (data.get("altura") or "").strip()
    piso = (data.get("piso") or "").strip() or None
    depto = (data.get("depto") or "").strip() or None
    localidad_nombre = (data.get("localidad") or "San Justo").strip()
    tel_emergencia = (data.get("tel_emergencia") or "").strip()
    contacto_emergencia = (data.get("contacto_emergencia") or "").strip()
    ocupacion = (data.get("ocupacion") or "").strip() or None
    otorga_gracia = bool(data.get("otorga_gracia", True))
    plan_id = data.get("plan_id")

    if not nombre or not apellido or not dni:
        raise ValueError("Nombre, apellido y DNI son obligatorios.")

    if _buscar_socio_por_dni(dni) or Usuario.objects.filter(dni=dni).exists():
        raise ValueError(f"Ya existe un usuario registrado con el DNI {dni}.")

    plan = PlanOperativo.objects.filter(id=plan_id, activo=True).first()
    if not plan:
        raise ValueError("El plan seleccionado no existe o está inactivo.")

    base, descuento_monto, total, pct = _calcular_importes_servidor(plan, data.get("descuento_pct"))
    medio_obj, _ = MedioPago.objects.get_or_create(
        nombre_medio=medio_nombre, defaults={"activo": True}
    )

    domicilio_obj = None
    if calle and altura:
        loc_obj, _ = Localidad.objects.get_or_create(nombre_localidad=localidad_nombre)
        domicilio_obj = Domicilio.objects.create(
            localidad=loc_obj,
            calle=calle,
            numero=altura,
            piso=piso,
            departamento=depto,
        )

    username_base = _solo_digitos(dni) or dni
    username = username_base
    if Usuario.objects.filter(username=username).exists():
        username = f"{username_base}_{int(time.time()) % 10000}"

    nuevo_usuario = Usuario.objects.create_user(
        username=username,
        password=username_base,
        first_name=nombre,
        last_name=apellido,
        email=email,
        dni=dni,
        celular=cel,
        fecha_nacimiento=nacimiento,
        domicilio=domicilio_obj,
        is_active=True,
    )
    grupo_socio, _ = Group.objects.get_or_create(name="Socio")
    nuevo_usuario.groups.add(grupo_socio)

    _guardar_foto_base64(nuevo_usuario, data.get("foto_base64"))

    hoy = timezone.localdate()
    socio = Socio.objects.create(
        usuario=nuevo_usuario,
        apto_medico_al_dia=False,
        apto_gracia_hasta=(hoy + timedelta(days=15)) if otorga_gracia else None,
        datos_medicos="15 días de gracia reglamentaria." if otorga_gracia else "Pendiente certificado médico.",
        contacto_emergencia_nombre=contacto_emergencia or None,
        contacto_emergencia_telefono=tel_emergencia or None,
        ocupacion_o_institucion=ocupacion,
        acepta_terminos_condiciones=True,
    )

    duracion = int(plan.duracion_dias or 30)
    fecha_inicio = hoy
    fecha_fin = hoy + timedelta(days=duracion)

    inscripcion = Inscripcion.objects.create(
        socio=socio,
        plan=plan,
        fecha_inicio=fecha_inicio,
        fecha_fin=fecha_fin,
        estado="activa" if estado_pago == "Pagado" else "pendiente",
        activo=True,
    )

    sesion_caja = _obtener_o_abrir_sesion_caja(usuario_op)
    empleado_cobro = getattr(usuario_op, "perfil_empleado", None)
    pago = Pago.objects.create(
        socio=socio,
        inscripcion=inscripcion,
        empleado_cobro=empleado_cobro,
        usuario_cobro=usuario_op,
        sesion_caja=sesion_caja,
        medio_pago=medio_obj,
        monto_base=base,
        descuento_pct=pct,
        monto_descuento=descuento_monto,
        monto_total=total,
        vuelto=vuelto,
        tipo_operacion="alta",
        estado=estado_pago,
        turno=sesion_caja.turno,
        activo=True,
    )
    pago.numero_comprobante = f"OF-{pago.pk:04d}"
    pago.save(update_fields=["numero_comprobante"])

    _registrar_auditoria_pago(
        pago,
        tipo_movimiento="ALTA_EFECTIVO" if estado_pago == "Pagado" else "BORRADOR_ALTA_MP",
        usuario_op=usuario_op,
        monto_anterior=Decimal("0.00"),
        estado_anterior="",
        detalle=f"Alta de {nombre} {apellido} · Plan {plan.nombre_plan} ({medio_nombre})",
    )
    return pago, socio


def _crear_registro_renovacion(data, usuario_op, medio_nombre, estado_pago, vuelto=Decimal("0.00")):
    dni = (data.get("dni") or "").strip()
    plan_id = data.get("plan_id")
    apto_entregado_hoy = bool(data.get("apto_entregado_hoy", False))

    socio = _buscar_socio_por_dni(dni)
    if not socio:
        raise ValueError(f"No se encontró un socio registrado con el DNI {dni}.")

    plan = PlanOperativo.objects.filter(id=plan_id, activo=True).first()
    if not plan:
        raise ValueError("El plan seleccionado no existe o está inactivo.")

    base, descuento_monto, total, pct = _calcular_importes_servidor(plan, data.get("descuento_pct"))
    medio_obj, _ = MedioPago.objects.get_or_create(
        nombre_medio=medio_nombre, defaults={"activo": True}
    )

    hoy = timezone.localdate()
    duracion = int(plan.duracion_dias or 30)
    ultima_insc = (
        socio.inscripciones.select_related("plan")
        .filter(activo=True)
        .exclude(estado__in=["pendiente", "anulada"])
        .order_by("-fecha_fin", "-id")
        .first()
    )

    if ultima_insc and ultima_insc.fecha_fin > hoy:
        fecha_inicio = ultima_insc.fecha_fin
        tipo_op = "renovacion"
    elif ultima_insc and ultima_insc.fecha_fin < hoy:
        fecha_inicio = hoy
        tipo_op = "reactivacion"
    else:
        fecha_inicio = hoy
        tipo_op = "renovacion"

    fecha_fin = fecha_inicio + timedelta(days=duracion)

    inscripcion = Inscripcion.objects.create(
        socio=socio,
        plan=plan,
        inscripcion_anterior=ultima_insc,
        fecha_inicio=fecha_inicio,
        fecha_fin=fecha_fin,
        estado="activa" if estado_pago == "Pagado" else "pendiente",
        activo=True,
    )

    if apto_entregado_hoy:
        socio.apto_medico_al_dia = True
        socio.apto_medico_vencimiento = hoy + timedelta(days=365)
        socio.apto_gracia_hasta = None
        socio.save(update_fields=["apto_medico_al_dia", "apto_medico_vencimiento", "apto_gracia_hasta"])

    sesion_caja = _obtener_o_abrir_sesion_caja(usuario_op)
    empleado_cobro = getattr(usuario_op, "perfil_empleado", None)
    pago = Pago.objects.create(
        socio=socio,
        inscripcion=inscripcion,
        empleado_cobro=empleado_cobro,
        usuario_cobro=usuario_op,
        sesion_caja=sesion_caja,
        medio_pago=medio_obj,
        monto_base=base,
        descuento_pct=pct,
        monto_descuento=descuento_monto,
        monto_total=total,
        vuelto=vuelto,
        tipo_operacion=tipo_op,
        estado=estado_pago,
        turno=sesion_caja.turno,
        vigencia_anterior=ultima_insc.fecha_fin if ultima_insc else None,
        plan_anterior=ultima_insc.plan if ultima_insc else None,
        activo=True,
    )
    pago.numero_comprobante = f"OF-{pago.pk:04d}"
    pago.save(update_fields=["numero_comprobante"])

    if estado_pago == "Pagado":
        _activar_inscripcion_y_reservas(pago, usuario_op=usuario_op)

    _registrar_auditoria_pago(
        pago,
        tipo_movimiento="RENOVACION_EFECTIVO" if estado_pago == "Pagado" else "BORRADOR_RENOVACION_MP",
        usuario_op=usuario_op,
        monto_anterior=Decimal("0.00"),
        estado_anterior="",
        detalle=f"{tipo_op.capitalize()} DNI {socio.usuario.dni} · Plan {plan.nombre_plan} ({medio_nombre})",
    )
    return pago, socio


def _verificar_turno_api(request):
    permitido, mensaje = recepcionista_en_horario_de_turno(request.user)
    if not permitido:
        return JsonResponse({"ok": False, "error": mensaje}, status=403)
    return None


# =========================================================================
# VISTA PRINCIPAL DEL PANEL DE PAGOS
# =========================================================================
@login_required
@solo_en_turno_activo
def pagos_recepcion(request):
    _asegurar_catalogo_base_pagos()
    hoy = timezone.localdate()
    turno_actual = _turno_actual_label()

    planes_qs = PlanOperativo.objects.filter(activo=True).order_by("precio", "id")
    planes_json = [_obtener_plan_meta(p) for p in planes_qs]

    socios_qs = (
        Socio.objects.select_related("usuario")
        .prefetch_related("inscripciones__plan")
        .filter(usuario__is_active=True)
        .order_by("usuario__last_name", "usuario__first_name")
    )
    socios_json = [_serializar_socio(s, hoy) for s in socios_qs]

    pagos_qs = (
        Pago.objects.select_related(
            "socio__usuario",
            "inscripcion__plan",
            "medio_pago",
            "empleado_cobro__usuario",
            "usuario_cobro",
            "anulado_por",
            "sesion_caja",
        )
        .filter(tipo_operacion__in=["alta", "renovacion", "reactivacion", "upgrade"])
        .order_by("-fecha_pago", "-id")[:150]
    )
    pagos_json = [_serializar_pago(p, hoy, turno_actual) for p in pagos_qs]

    mp_status_sample = reverse("recepcionista:api_mp_status", kwargs={"external_ref": "__REF__"})
    mp_status_base = mp_status_sample.split("__REF__")[0]

    context = {
        "active_tab": "pagos",
        "turno_actual": turno_actual,
        "use_backend": True,
        "planes_json": planes_json,
        "socios_json": socios_json,
        "pagos_json": pagos_json,
        "mp_create_qr_url": reverse("recepcionista:api_mp_create_qr"),
        "mp_status_base_url": mp_status_base,
        "mp_confirmar_manual_url": reverse("recepcionista:api_mp_confirmar_manual"),
        "mp_cancelar_borrador_url": reverse("recepcionista:api_mp_cancelar_borrador"),
        "registrar_alta_url": reverse("recepcionista:api_pagos_alta"),
        "registrar_renovacion_url": reverse("recepcionista:api_pagos_renovacion"),
        "anular_pago_url": reverse("recepcionista:api_pagos_anular"),
        "validar_pendiente_url": reverse("recepcionista:api_pagos_validar_pendiente"),
    }
    return render(request, "pagos.html", context)


# =========================================================================
# ENDPOINTS DE COBRO EN EFECTIVO (ALTA Y RENOVACIÓN)
# =========================================================================
@login_required
@require_POST
def api_pagos_alta(request):
    err = _verificar_turno_api(request)
    if err:
        return err

    try:
        data = json.loads(request.body.decode("utf-8"))
        vuelto = Decimal(str(data.get("vuelto") or 0)).quantize(Decimal("0.01"))
    except (ValueError, InvalidOperation):
        return JsonResponse({"ok": False, "error": "Datos JSON inválidos."}, status=400)

    hoy = timezone.localdate()
    turno_actual = _turno_actual_label()

    try:
        with transaction.atomic():
            pago, socio = _crear_registro_alta(
                data, request.user, medio_nombre="Efectivo", estado_pago="Pagado", vuelto=vuelto
            )
    except ValueError as exc:
        return JsonResponse({"ok": False, "error": str(exc)}, status=400)

    return JsonResponse({
        "ok": True,
        "payment_id": pago.pk,
        "payment": _serializar_pago(pago, hoy, turno_actual),
        "member": _serializar_socio(socio, hoy),
    })


@login_required
@require_POST
def api_pagos_renovacion(request):
    err = _verificar_turno_api(request)
    if err:
        return err

    try:
        data = json.loads(request.body.decode("utf-8"))
        vuelto = Decimal(str(data.get("vuelto") or 0)).quantize(Decimal("0.01"))
    except (ValueError, InvalidOperation):
        return JsonResponse({"ok": False, "error": "Datos JSON inválidos."}, status=400)

    hoy = timezone.localdate()
    turno_actual = _turno_actual_label()

    try:
        with transaction.atomic():
            pago, socio = _crear_registro_renovacion(
                data, request.user, medio_nombre="Efectivo", estado_pago="Pagado", vuelto=vuelto
            )
    except ValueError as exc:
        return JsonResponse({"ok": False, "error": str(exc)}, status=400)

    return JsonResponse({
        "ok": True,
        "payment_id": pago.pk,
        "payment": _serializar_pago(pago, hoy, turno_actual),
        "member": _serializar_socio(socio, hoy),
    })


# =========================================================================
# ENDPOINTS DE MERCADO PAGO (QR DINÁMICO, POLLING, WEBHOOK E IDEMPOTENCIA)
# =========================================================================
@login_required
@require_POST
def api_mp_create_qr(request):
    err = _verificar_turno_api(request)
    if err:
        return err

    try:
        data = json.loads(request.body.decode("utf-8"))
    except ValueError:
        return JsonResponse({"ok": False, "error": {"message": "JSON inválido."}}, status=400)

    tipo = (data.get("tipo") or "renovacion").strip().lower()
    hoy = timezone.localdate()
    turno_actual = _turno_actual_label()

    try:
        with transaction.atomic():
            if tipo == "alta":
                pago, socio = _crear_registro_alta(
                    data, request.user, medio_nombre="Mercado Pago", estado_pago="Pendiente"
                )
            else:
                pago, socio = _crear_registro_renovacion(
                    data, request.user, medio_nombre="Mercado Pago", estado_pago="Pendiente"
                )

            external_ref = f"OF-{pago.pk}-{int(time.time())}"
            pago.external_reference = external_ref
            pago.save(update_fields=["external_reference"])
    except ValueError as exc:
        return JsonResponse({"ok": False, "error": {"message": str(exc)}}, status=400)

    webhook_path = reverse("recepcionista:api_mp_webhook")
    title = data.get("title") or (
        f"{pago.inscripcion.plan.nombre_plan} - Oeste Fitness"
        if pago.inscripcion and pago.inscripcion.plan
        else "Membresía Oeste Fitness"
    )
    description = data.get("description") or f"Pago #{pago.pk} - {socio.usuario.dni}"

    ok, mp_res, status_code = crear_qr_dinamico(
        amount=pago.monto_total,
        title=title,
        description=description,
        external_reference=external_ref,
        notification_path=webhook_path,
    )

    if not ok:
        _eliminar_borrador_pendiente(pago.pk)
        return JsonResponse({"ok": False, "error": mp_res}, status=status_code)

    pago.mp_in_store_order_id = mp_res.get("in_store_order_id") or ""
    pago.save(update_fields=["mp_in_store_order_id"])

    return JsonResponse({
        "ok": True,
        "payment_id": pago.pk,
        "external_reference": external_ref,
        "qr_data": mp_res.get("qr_data"),
        "in_store_order_id": pago.mp_in_store_order_id,
        "payment": _serializar_pago(pago, hoy, turno_actual),
        "member": _serializar_socio(socio, hoy),
    })


@login_required
@require_GET
def api_mp_status(request, external_ref):
    pago = (
        Pago.objects.select_related(
            "socio__usuario",
            "inscripcion__plan",
            "medio_pago",
            "empleado_cobro__usuario",
            "usuario_cobro",
            "sesion_caja",
        )
        .filter(external_reference=external_ref)
        .first()
    )
    if not pago:
        return JsonResponse({"ok": False, "status": "not_found"}, status=404)

    hoy = timezone.localdate()
    turno_actual = _turno_actual_label()
    status_str = "approved" if pago.estado == "Pagado" else pago.estado.lower()

    payload = {
        "ok": True,
        "status": status_str,
        "payment_id": pago.pk,
        "mp_payment_id": pago.mp_payment_id,
    }
    if status_str == "approved":
        payload["payment"] = _serializar_pago(pago, hoy, turno_actual)
        if pago.socio:
            payload["member"] = _serializar_socio(pago.socio, hoy)
    return JsonResponse(payload)


@csrf_exempt
@require_POST
def api_mp_webhook(request):
    """
    Receptor oficial de notificaciones IPN / Webhooks de Mercado Pago.
    Sin login ni CSRF (llamado por servidores externos de MP) y 100% idempotente.
    """
    try:
        body = json.loads(request.body.decode("utf-8")) if request.body else {}
    except ValueError:
        body = {}

    topic = request.GET.get("topic") or body.get("topic") or body.get("type")
    resource_id = request.GET.get("id") or (body.get("data") or {}).get("id")
    resource_url = body.get("resource") or ""

    approved, ext_ref, mp_payment_id = consultar_estado_webhook(topic, resource_id, resource_url)
    if not approved or not ext_ref:
        return JsonResponse({"received": True, "processed": False}, status=200)

    with transaction.atomic():
        pago = (
            Pago.objects.select_for_update()
            .select_related("inscripcion", "socio", "usuario_cobro")
            .filter(external_reference=ext_ref)
            .first()
        )
        if not pago:
            return JsonResponse({"received": True, "processed": False}, status=200)

        # Control de idempotencia: ignoramos reintentos de MP si ya fue acreditado
        if pago.estado == "Pagado":
            return JsonResponse({"received": True, "already_paid": True}, status=200)

        estado_previo = pago.estado
        formatted_mp = (
            f"MP-{mp_payment_id}"
            if mp_payment_id and not str(mp_payment_id).startswith("MP-")
            else (mp_payment_id or "")
        )
        pago.estado = "Pagado"
        pago.mp_payment_id = formatted_mp
        pago.save(update_fields=["estado", "mp_payment_id"])
        _activar_inscripcion_y_reservas(pago, usuario_op=pago.usuario_cobro)
        _registrar_auditoria_pago(
            pago,
            tipo_movimiento="WEBHOOK_MP_ACREDITADO",
            usuario_op=pago.usuario_cobro,
            monto_anterior=pago.monto_total,
            estado_anterior=estado_previo,
            detalle=f"Acreditado automáticamente por Webhook MP ({formatted_mp})",
        )

    return JsonResponse({"received": True, "processed": True}, status=200)


@login_required
@require_POST
def api_mp_confirmar_manual(request):
    """Confirma manualmente un cobro MP desde Modal 4 o lo deja en estado Pendiente."""
    err = _verificar_turno_api(request)
    if err:
        return err

    try:
        data = json.loads(request.body.decode("utf-8"))
    except ValueError:
        return JsonResponse({"ok": False, "error": "JSON inválido."}, status=400)

    payment_id = data.get("payment_id")
    external_ref = (data.get("external_reference") or "").strip()
    codigo_mp = (data.get("operacion_mp") or "").strip()
    estado_objetivo = data.get("estado", "Pagado")

    hoy = timezone.localdate()
    turno_actual = _turno_actual_label()

    with transaction.atomic():
        qs = Pago.objects.select_for_update().select_related(
            "inscripcion__plan", "socio__usuario", "medio_pago", "sesion_caja"
        )
        pago = (
            qs.filter(pk=payment_id).first()
            if payment_id
            else qs.filter(external_reference=external_ref).first()
        )
        if not pago:
            return JsonResponse({"ok": False, "error": "Operación de pago no encontrada."}, status=404)

        estado_previo = pago.estado
        if estado_objetivo == "Pendiente":
            pago.estado = "Pendiente"
            if codigo_mp:
                pago.mp_payment_id = codigo_mp
            pago.save(update_fields=["estado", "mp_payment_id"])
            _registrar_auditoria_pago(
                pago,
                tipo_movimiento="MP_DEJADO_PENDIENTE",
                usuario_op=request.user,
                monto_anterior=pago.monto_total,
                estado_anterior=estado_previo,
                detalle=f"Cobro dejado pendiente en mostrador ({pago.mp_payment_id or 'En verificación'})",
            )
        else:
            if not codigo_mp:
                return JsonResponse(
                    {"ok": False, "error": "Ingresá el N° de operación de Mercado Pago."},
                    status=400,
                )
            formatted = codigo_mp.upper() if codigo_mp.upper().startswith("MP-") else f"MP-{codigo_mp}"
            pago.estado = "Pagado"
            pago.mp_payment_id = formatted
            pago.save(update_fields=["estado", "mp_payment_id"])
            _activar_inscripcion_y_reservas(pago, usuario_op=request.user)
            _registrar_auditoria_pago(
                pago,
                tipo_movimiento="MP_CONFIRMADO_MANUAL",
                usuario_op=request.user,
                monto_anterior=pago.monto_total,
                estado_anterior=estado_previo,
                detalle=f"Acreditación manual confirmada ({formatted})",
            )

    return JsonResponse({
        "ok": True,
        "payment": _serializar_pago(pago, hoy, turno_actual),
        "member": _serializar_socio(pago.socio, hoy) if pago.socio else None,
    })


def _eliminar_borrador_pendiente(payment_id):
    """Elimina un borrador MP no pagado (cuando se vuelve atrás o falla el QR)."""
    with transaction.atomic():
        pago = (
            Pago.objects.select_for_update()
            .select_related("inscripcion", "socio__usuario")
            .filter(pk=payment_id, estado="Pendiente")
            .first()
        )
        if not pago:
            return False

        insc = pago.inscripcion
        socio = pago.socio
        es_alta = pago.tipo_operacion == "alta"

        # Eliminamos auditorías del borrador descartado antes de borrar el pago (por RESTRICT/SET_NULL)
        AuditoriaPago.objects.filter(pago=pago).delete()
        pago.delete()
        if insc and insc.estado == "pendiente":
            insc.delete()

        if es_alta and socio:
            tiene_otros_pagos = Pago.objects.filter(socio=socio).exists()
            tiene_otras_insc = Inscripcion.objects.filter(socio=socio).exists()
            if not tiene_otros_pagos and not tiene_otras_insc:
                usuario_socio = socio.usuario
                domicilio = usuario_socio.domicilio
                socio.delete()
                usuario_socio.delete()
                if domicilio:
                    domicilio.delete()
        return True


@login_required
@require_POST
def api_mp_cancelar_borrador(request):
    err = _verificar_turno_api(request)
    if err:
        return err

    try:
        data = json.loads(request.body.decode("utf-8"))
    except ValueError:
        return JsonResponse({"ok": False, "error": "JSON inválido."}, status=400)

    payment_id = data.get("payment_id")
    if payment_id:
        _eliminar_borrador_pendiente(payment_id)
    return JsonResponse({"ok": True})


# =========================================================================
# VALIDAR PENDIENTE Y ANULACIÓN AUDITADA
# =========================================================================
@login_required
@require_POST
def api_pagos_validar_pendiente(request):
    err = _verificar_turno_api(request)
    if err:
        return err

    try:
        data = json.loads(request.body.decode("utf-8"))
    except ValueError:
        return JsonResponse({"ok": False, "error": "JSON inválido."}, status=400)

    payment_id = data.get("payment_id")
    hoy = timezone.localdate()
    turno_actual = _turno_actual_label()

    with transaction.atomic():
        pago = (
            Pago.objects.select_for_update()
            .select_related("inscripcion__plan", "socio__usuario", "medio_pago", "sesion_caja")
            .filter(pk=payment_id, estado="Pendiente")
            .first()
        )
        if not pago:
            return JsonResponse({"ok": False, "error": "Pago pendiente no encontrado."}, status=404)

        estado_previo = pago.estado
        es_mp = bool(pago.medio_pago and pago.medio_pago.nombre_medio == "Mercado Pago")
        pago.estado = "Pagado"

        if not pago.sesion_caja_id:
            sesion = _obtener_o_abrir_sesion_caja(request.user)
            pago.sesion_caja = sesion
            pago.turno = sesion.turno
        if not pago.usuario_cobro_id:
            pago.usuario_cobro = request.user
            pago.empleado_cobro = getattr(request.user, "perfil_empleado", None)

        if es_mp and (not pago.mp_payment_id or pago.mp_payment_id == "En verificación"):
            pago.mp_payment_id = f"MP-MAN-{pago.pk:06d}"

        pago.save(
            update_fields=[
                "estado",
                "mp_payment_id",
                "sesion_caja",
                "turno",
                "usuario_cobro",
                "empleado_cobro",
            ]
        )
        _activar_inscripcion_y_reservas(pago, usuario_op=request.user)
        _registrar_auditoria_pago(
            pago,
            tipo_movimiento="VALIDACION_PENDIENTE",
            usuario_op=request.user,
            monto_anterior=pago.monto_total,
            estado_anterior=estado_previo,
            detalle=f"Pago pendiente validado desde historial ({pago.mp_payment_id})",
        )

    return JsonResponse({
        "ok": True,
        "operacion_mp": pago.mp_payment_id,
        "payment": _serializar_pago(pago, hoy, turno_actual),
        "member": _serializar_socio(pago.socio, hoy) if pago.socio else None,
    })


@login_required
@require_POST
def api_pagos_anular(request):
    err = _verificar_turno_api(request)
    if err:
        return err

    try:
        data = json.loads(request.body.decode("utf-8"))
    except ValueError:
        return JsonResponse({"ok": False, "error": "JSON inválido."}, status=400)

    payment_id = data.get("payment_id")
    motivo = (data.get("motivo") or "").strip()
    observaciones = (data.get("observaciones") or "").strip()
    pin = (data.get("gerencia_pin") or "").strip()

    if not motivo:
        return JsonResponse({"ok": False, "error": "El motivo de anulación es obligatorio."}, status=400)

    hoy = timezone.localdate()
    turno_actual = _turno_actual_label()
    pin_esperado = str(getattr(settings, "GERENCIA_PIN", None) or os.getenv("GERENCIA_PIN") or "1234")

    with transaction.atomic():
        pago = (
            Pago.objects.select_for_update()
            .select_related(
                "inscripcion__plan",
                "inscripcion__inscripcion_anterior",
                "socio__usuario",
                "medio_pago",
                "sesion_caja",
            )
            .filter(pk=payment_id)
            .exclude(estado="Anulado")
            .first()
        )
        if not pago:
            return JsonResponse({"ok": False, "error": "Registro de pago no encontrado o ya anulado."}, status=404)

        es_turno_activo = _es_pago_de_turno_activo(pago, hoy, turno_actual)

        if not es_turno_activo and pin != pin_esperado:
            return JsonResponse(
                {"ok": False, "error": "PIN de Gerencia incorrecto para anular un turno cerrado."},
                status=403,
            )

        estado_previo = pago.estado
        es_mp = bool(pago.medio_pago and pago.medio_pago.nombre_medio == "Mercado Pago")

        pago.estado = "Anulado"
        pago.activo = False
        pago.motivo_anulacion = motivo[:160]
        pago.observaciones_anulacion = observaciones
        pago.anulado_por = request.user
        pago.fecha_anulacion = timezone.now()
        pago.autorizado_gerencia = not es_turno_activo
        pago.devolucion_mp_confirmada = es_mp
        pago.save(
            update_fields=[
                "estado",
                "activo",
                "motivo_anulacion",
                "observaciones_anulacion",
                "anulado_por",
                "fecha_anulacion",
                "autorizado_gerencia",
                "devolucion_mp_confirmada",
            ]
        )

        # Baja lógica de la inscripción anulada y restauración de la anterior si aún estaba vigente
        if pago.inscripcion:
            insc = pago.inscripcion
            insc.estado = "anulada"
            insc.activo = False
            insc.save(update_fields=["estado", "activo"])

            prev = insc.inscripcion_anterior
            if prev and prev.fecha_fin >= hoy and prev.estado != "anulada":
                prev.estado = "activa"
                prev.activo = True
                prev.save(update_fields=["estado", "activo"])

        _registrar_auditoria_pago(
            pago,
            tipo_movimiento="ANULACION_PAGO",
            usuario_op=request.user,
            monto_anterior=pago.monto_total,
            estado_anterior=estado_previo,
            detalle=f"Motivo: {motivo}" + (" · Autorizado por Gerencia" if not es_turno_activo else ""),
        )

    return JsonResponse({
        "ok": True,
        "payment": _serializar_pago(pago, hoy, turno_actual),
        "member": _serializar_socio(pago.socio, hoy) if pago.socio else None,
    })
