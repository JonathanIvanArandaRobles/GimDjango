from gerente.models import NotificacionSistema
from .models import Queja


def notificaciones_socio_global(request):
    if not getattr(request, 'user', None) or not request.user.is_authenticated:
        return {'socio_notif_pendientes': 0}

    pend_sistema = NotificacionSistema.objects.filter(
        usuario_destino=request.user,
        leida=False,
    ).exclude(tipo__in=['kiosco', 'queja']).count()

    pend_quejas = Queja.objects.filter(
        autor=request.user,
        activo=True,
        leida_por_autor=False,
    ).count()

    return {'socio_notif_pendientes': pend_sistema + pend_quejas}