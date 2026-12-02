from django.urls import path
from . import views

urlpatterns = [
    path('', views.inicio, name='index_front'),
    path('nosotros/', views.about, name='about_front'),
    path('contacto/', views.contacto, name='contacto_front'),
    
    # Esta es la que arma la página de cada clase de forma dinámica
    path('clases/<slug:slug>/', views.clase_detalle, name='clase_detalle'),
    
    path('registro/', views.registro, name='registro_front'),
    path('registro/resultado/', views.registro_pago_resultado, name='registro_pago_resultado'),
    path('login/', views.login_usuario, name='login_front'),
    path('logout/', views.logout_usuario, name='logout_front'),
    path('api/validar-disponibilidad/', views.validar_disponibilidad, name='validar_disponibilidad'),
    path('api/recuperar-clave/', views.solicitar_reset_clave, name='solicitar_reset_clave'),
    
    path('politica-privacidad/', views.politica_privacidad, name='politica_privacidad'),
    path('terminos-condiciones/', views.terminos_condiciones, name='terminos_condiciones'),
]