from django.urls import path
from . import views
from . import views_pagos

app_name = 'recepcionista'

urlpatterns = [
    path('', views.inicio_recepcion, name='inicio'),
    path('clientes/', views.clientes_recepcion, name='clientes'),

    # Módulo de Pagos y Mercado Pago (QR dinámico + Webhook)
    path('pagos/', views_pagos.pagos_recepcion, name='pagos'),
    path('api/pagos/alta/', views_pagos.api_pagos_alta, name='api_pagos_alta'),
    path('api/pagos/renovacion/', views_pagos.api_pagos_renovacion, name='api_pagos_renovacion'),
    path('api/pagos/anular/', views_pagos.api_pagos_anular, name='api_pagos_anular'),
    path('api/pagos/validar-pendiente/', views_pagos.api_pagos_validar_pendiente, name='api_pagos_validar_pendiente'),
    path('api/pagos/mp/create-qr/', views_pagos.api_mp_create_qr, name='api_mp_create_qr'),
    path('api/pagos/mp/status/<str:external_ref>/', views_pagos.api_mp_status, name='api_mp_status'),
    path('api/pagos/mp/webhook/', views_pagos.api_mp_webhook, name='api_mp_webhook'),
    path('api/pagos/mp/confirmar-manual/', views_pagos.api_mp_confirmar_manual, name='api_mp_confirmar_manual'),
    path('api/pagos/mp/cancelar-borrador/', views_pagos.api_mp_cancelar_borrador, name='api_mp_cancelar_borrador'),

    path('clases-reservas/', views.clases_reservas_recepcion, name='clases_reservas'),
    path('api/reservas-sync/', views.api_reservas_sync, name='api_reservas_sync'),
    path('kiosco/', views.kiosco_recepcion, name='kiosco'),
    path('api/kiosco-sync/', views.api_kiosco_sync, name='api_kiosco_sync'),
    path('caja/', views.caja_recepcion, name='caja'),
    path('perfil/', views.perfil_recepcion, name='perfil'),
    path('consultas/', views.consultas_recepcion, name='consultas'),
]