from gerente.models import NotificacionSistema
from socio.models import Queja


def notificaciones_gerencia_global(request):
    user = getattr(request, 'user', None)
    if not user or not user.is_authenticated:
        return {'gerente_notif_pendientes': 0}

    es_gerencia = (
        user.is_superuser
        or user.is_staff
        or user.groups.filter(name__in=['Dueño', 'Gerente', 'Administrador']).exists()
    )
    if not es_gerencia:
        return {'gerente_notif_pendientes': 0}

    pend_sistema = NotificacionSistema.objects.filter(leida=False).exclude(tipo='queja').count()
    pend_quejas = Queja.objects.filter(activo=True, estado__in=['pendiente', 'en_revision']).count()
    return {'gerente_notif_pendientes': pend_sistema + pend_quejas}