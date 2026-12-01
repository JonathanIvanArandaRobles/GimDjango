# GimDjango — Oeste Fitness Club
### Sistema de Gestión de Gimnasio (Django MVT Multiapp)

Plataforma web multiapp desarrollada en **Python** con **Django** y **MySQL** para la gestión integral de un gimnasio. El sistema integra una landing pública comercial, registro de socios, perfiles diferenciados por rol, panel administrativo, gestión de membresías, cobros presenciales y digitales, búsquedas dinámicas y formularios validados.

Este proyecto utiliza **Django** bajo el patrón arquitectónico **MVT (Modelo-Vista-Template)**, combinando **HTML5**, **CSS3**, **Tailwind CSS** y **JavaScript** para ofrecer una interfaz responsiva e interactiva conectada a la base de datos.

**Repositorio del proyecto en GitHub:**  
https://github.com/JonathanIvanArandaRobles/GimDjango.git

---

## Arquitectura Multiapp 

El sistema está dividido en cuatro aplicaciones independientes conectadas mediante `include()` en `config/urls.py`:

* **`front`:** Landing pública, catálogo de clases y planes, registro de socios con validación en tiempo real, inicio/cierre de sesión con redirección por rol y formulario de contacto.
* **`socio`:** Panel del cliente autenticado (resumen de actividad, edición de perfil mediante `ModelForm` e `instance=`, estado de membresía e historial de accesos).
* **`recepcionista`:** Panel operativo de mostrador, control de turnos, kiosco POS y gestión de cobros (efectivo y Mercado Pago QR con webhook).
* **`gerente`:** Panel administrativo ejecutivo, métricas, gestión web (CMS) y CRUD completo de planes operativos con búsqueda por `GET` (`__icontains` y `.exists()`) y eliminación segura en dos pasos.

---

## Pre-requisitos 📋

Para ejecutar este proyecto en entorno local necesitás tener instalado:

* **Visual Studio Code**
* **Python 3.10 o superior** (desarrollado y probado en Python 3.13.3)
* **Django 6.1.1**
* **Base de datos MySQL** (MySQL Server / XAMPP)

---

## Comenzando 🚀

Estas instrucciones te permitirán obtener una copia del proyecto en funcionamiento en tu equipo local para desarrollo y pruebas.

### Opción 1: Clonar con Git
```bash
git clone https://github.com/JonathanIvanArandaRobles/GimDjango.git
cd GimDjango
```

### Opción 2: Descarga en formato ZIP
Ir a **Code > Download ZIP** en GitHub, descomprimir el archivo en una carpeta local y abrirla con **Visual Studio Code**.

---

## Instalación y puesta en marcha 🔧

1. **Visual Studio Code:** Descargarlo desde https://code.visualstudio.com/download según tu sistema operativo (Windows, macOS o Linux) y completar el asistente de instalación.
2. **Python:** Descargarlo desde https://www.python.org/. Durante la instalación en Windows, marcar la casilla **Add Python to PATH**.
3. **Crear y activar el entorno virtual:**
   ```bash
   python -m venv venv

   # En Windows (Git Bash):
   source venv/Scripts/activate

   # En Windows (PowerShell / CMD):
   .\venv\Scripts\activate
   ```
4. **Instalar dependencias:**
   ```bash
   pip install -r requirements.txt
   ```
5. **Configurar MySQL y variables de entorno:**
   * Iniciar el servicio de MySQL y crear la base de datos:
     ```sql
     CREATE DATABASE oeste_fitness CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
     ```
   * Copiar `.env.example` como `.env` en la raíz del proyecto y completar tus credenciales locales (`DB_PASSWORD`, `SECRET_KEY`, etc.).
6. **Aplicar migraciones, crear superusuario y levantar el servidor:**
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   python manage.py createsuperuser
   python manage.py runserver
   ```
   Luego ingresá desde el navegador a `http://127.0.0.1:8000/`.

---

## Resumen de comandos útiles en consola 💻

```bash
# Crear entorno virtual
python -m venv venv

# Activar entorno virtual (Git Bash / Windows)
source venv/Scripts/activate

# Instalar dependencias
pip install -r requirements.txt

# Generar y aplicar migraciones en MySQL
python manage.py makemigrations
python manage.py migrate

# Crear usuario administrador
python manage.py createsuperuser

# Ejecutar pruebas automatizadas
python manage.py test gerente

# Iniciar servidor de desarrollo
python manage.py runserver
```

---

## Estructura Técnica (Patrón MVT) 🧩

1. **Modelos (`models.py`):** Entidades relacionales en MySQL (`Usuario`, `Socio`, `Empleado`, `PlanOperativo`, `Inscripcion`, `Pago`, `Asistencia`, `Clase`, etc.) vinculadas mediante `OneToOneField`, `ForeignKey` y validaciones de integridad.
2. **Formularios (`forms.py`):** Formularios basados en modelos (`ModelForm`) estilizados con `widgets` (`PlanOperativoForm`, `UsuarioPerfilForm`, `PerfilSocioForm`, `ClaseLandingForm`) para validar entradas y actualizar instancias existentes (`instance=`).
3. **Vistas (`views.py`):** Controladores con protección `@login_required` y verificación de permisos por grupo, filtros dinámicos por `GET` (`__icontains` + `.exists()`), edición por `<int:id>` y borrado seguro en dos pasos (`GET` confirmación → `POST` con `{% csrf_token %}`).
4. **Plantillas (`templates/`):** Herencia modular (`{% extends %}`), mensajes contextuales (`messages`) y namespacing por aplicación (`gerente/templates/gerente/`).
5. **Enrutamiento (`urls.py`):** Rutas locales por aplicación integradas en `config/urls.py` mediante `include()`.
6. **Pruebas Automatizadas (`tests.py`):** Suite de tests unitarios y de integración para validar autenticación, aislamiento entre roles, actualización de perfil y operaciones CRUD.

---

## Construido con 🛠️

* **VS Code**
* **Python 3.13**
* **Django 6.1.1**
* **MySQL**
* **HTML5 · CSS3 · Tailwind CSS · JavaScript**

---

## Autor ✒️

* **JONATHAN IVAN ARANDA ROBLES**