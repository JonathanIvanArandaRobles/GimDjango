from django.urls import path
from . import views

# Sin app_name para coincidir con {% url 'socio_inicio' %}, {% url 'socio_perfil' %}, etc.

urlpatterns = [
    path('', views.inicio_socio, name='socio_inicio'),
    path('perfil/', views.perfil_socio, name='socio_perfil'),
    path('membresia/', views.membresia_socio, name='socio_membresia'),
    path('pagos/', views.pagos_socio, name='socio_pagos'),
    path('clases/', views.clases_reservas_socio, name='socio_clases'),
    path('rutina/', views.rutina_socio, name='socio_rutina'),
    path('progreso/', views.progreso_socio, name='socio_progreso'),
    path('notificaciones/', views.notificaciones_socio, name='socio_notificaciones'),
    path('ayuda/', views.ayuda_socio, name='socio_ayuda'),
]