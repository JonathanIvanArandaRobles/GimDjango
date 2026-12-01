# Oeste Fitness Club — Sistema de Gestión (Django MVT Multiapp)

Plataforma web multiapp desarrollada en Python/Django y MySQL para la gestión de gimnasio.

## Arquitectura Multiapp
- `front`: Landing pública, registro de socios, inicio/cierre de sesión y contacto.
- `socio`: Panel del cliente autenticado (inicio, perfil con `ModelForm`, membresía, historial de accesos).
- `recepcionista`: Panel operativo de mostrador, kiosco POS y cobros (efectivo + Mercado Pago QR).
- `gerente`: Panel administrativo, métricas, CMS y CRUD completo de planes operativos con búsqueda GET y eliminación en dos pasos.

## Instalación y puesta en marcha
1. Crear y activar entorno virtual:
   ```bash
   python -m venv venv
   # Windows (Git Bash):
   source venv/Scripts/activate