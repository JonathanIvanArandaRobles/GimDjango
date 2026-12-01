from django.urls import path
from . import views

# app_name = 'gerente'

urlpatterns = [
    path('dashboard/', views.dashboard_gerencia, name='dashboard'),
    path('finanzas/', views.finanzas_gerencia, name='finanzas'),
    path('clientes/', views.clientes_gerencia, name='clientes'),
    path('clases/', views.clases_gerencia, name='clases'),
    path('kiosco/', views.kiosco_gerencia, name='kiosco'),
    path('personal/', views.personal_gerencia, name='personal'),
    path('planes/', views.planes_gerencia, name='planes'),
    path('reportes/', views.reportes_gerencia, name='reportes'),
    path('notificaciones/', views.notificaciones_gerencia, name='notificaciones'),
    path('configuracion/', views.configuracion_gerencia, name='configuracion'),
    path('cms/', views.gestion_web_gerencia, name='cms'),
    path('api/kiosco/operacion/', views.api_kiosco_operacion, name='api_kiosco_operacion'),
    
    # CRUD y búsqueda dinámica de Planes Operativos
    path('planes/gestion/', views.buscar_planes_crud, name='gerente_buscar_planes'),
    path('planes/gestion/crear/', views.crear_plan_crud, name='gerente_crear_plan'),
    path('planes/gestion/<int:id>/editar/', views.actualizar_plan_crud, name='gerente_actualizar_plan'),
    path('planes/gestion/<int:id>/eliminar/', views.eliminar_plan_crud, name='gerente_eliminar_plan'),
]

