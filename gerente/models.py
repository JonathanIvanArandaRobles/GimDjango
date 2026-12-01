from django.contrib.auth.models import AbstractUser
from django.db import models

# =============================================================================
# 1. CAPA DE IDENTIDAD (AbstractUser)
# =============================================================================
class Localidad(models.Model):
    nombre_localidad = models.CharField(max_length=100)
    codigo_postal = models.CharField(max_length=10, null=True, blank=True)
    class Meta: db_table = 'localidades'

class Domicilio(models.Model):
    localidad = models.ForeignKey(Localidad, on_delete=models.RESTRICT, db_column='id_localidad')
    calle = models.CharField(max_length=100)
    numero = models.CharField(max_length=10)
    piso = models.CharField(max_length=10, null=True, blank=True)
    departamento = models.CharField(max_length=10, null=True, blank=True)
    class Meta: db_table = 'domicilios'

class Usuario(AbstractUser):
    # AbstractUser ya incluye: username, password, first_name, last_name, email, is_active, etc.
    domicilio = models.ForeignKey(Domicilio, on_delete=models.SET_NULL, null=True, blank=True, db_column='id_domicilio')
    dni = models.CharField(max_length=15, unique=True)
    celular = models.CharField(max_length=20)
    fecha_nacimiento = models.DateField(null=True, blank=True)
    foto_perfil = models.ImageField(upload_to='perfiles/', null=True, blank=True)

    class Meta: 
        db_table = 'usuarios'










# =============================================================================
# 2. CAPA DE ROLES (AUDITORÍA HISTÓRICA)
# =============================================================================
class Rol(models.Model):
    nombre_rol = models.CharField(max_length=50, unique=True)
    class Meta: db_table = 'roles'

class HistorialRol(models.Model):
    ESTADO_CHOICES = [('activo', 'Activo'), ('revocado', 'Revocado')]
    
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE, db_column='id_usuario', related_name='historial_roles')
    rol = models.ForeignKey(Rol, on_delete=models.CASCADE, db_column='id_rol')
    fecha_asignacion = models.DateTimeField(auto_now_add=True)
    fecha_revocacion = models.DateTimeField(null=True, blank=True)
    estado = models.CharField(max_length=10, choices=ESTADO_CHOICES, default='activo')
    
    class Meta: db_table = 'historial_roles'










# =============================================================================
# 3. CAPA DE PERFILES (Un usuario puede ser Socio y Empleado a la vez)
# =============================================================================
class GrupoFamiliar(models.Model):
    nombre_grupo = models.CharField(max_length=100)
    fecha_creacion = models.DateField(auto_now_add=True)
    class Meta: db_table = 'grupos_familiares'

class Socio(models.Model):
    usuario = models.OneToOneField(Usuario, on_delete=models.CASCADE, primary_key=True, db_column='id_usuario', related_name='perfil_socio')
    grupo_familiar = models.ForeignKey(GrupoFamiliar, on_delete=models.SET_NULL, null=True, blank=True, db_column='id_grupo_familiar')
    fecha_registro = models.DateField(auto_now_add=True)
    datos_medicos = models.TextField(null=True, blank=True)
    apto_medico_al_dia = models.BooleanField(default=False)
    apto_medico_vencimiento = models.DateField(null=True, blank=True)
    apto_gracia_hasta = models.DateField(null=True, blank=True)
    contacto_emergencia_nombre = models.CharField(max_length=100, null=True, blank=True)
    contacto_emergencia_telefono = models.CharField(max_length=20, null=True, blank=True)
    objetivo_principal = models.CharField(max_length=50, default='Salud/Rehabilitación')
    como_nos_conocio = models.CharField(max_length=50, null=True, blank=True)
    ocupacion_o_institucion = models.CharField(max_length=100, null=True, blank=True)
    acepta_terminos_condiciones = models.BooleanField(default=False)

    class Meta: db_table = 'socios'

class Empleado(models.Model):
    usuario = models.OneToOneField(Usuario, on_delete=models.CASCADE, primary_key=True, db_column='id_usuario', related_name='perfil_empleado')
    fecha_contratacion = models.DateField()
    sueldo_base = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    # ELIMINADO: id_rol y rol_principal (La autorización se maneja vía AbstractUser Groups/Permissions)

    class Meta: db_table = 'empleados'

class Especialidad(models.Model):
    nombre_especialidad = models.CharField(max_length=100, unique=True)
    empleados = models.ManyToManyField(Empleado, through='EmpleadoEspecialidad', related_name='especialidades')
    class Meta: db_table = 'especialidades'

class EmpleadoEspecialidad(models.Model):
    empleado = models.ForeignKey(Empleado, on_delete=models.CASCADE, db_column='id_empleado')
    especialidad = models.ForeignKey(Especialidad, on_delete=models.CASCADE, db_column='id_especialidad')
    class Meta:
        db_table = 'empleado_especialidades'
        unique_together = (('empleado', 'especialidad'),)

class TurnoEmpleado(models.Model):
    empleado = models.ForeignKey(Empleado, on_delete=models.CASCADE, db_column='id_empleado', related_name='turnos')
    dia_semana = models.PositiveSmallIntegerField() # 0 = Lunes, 6 = Domingo
    hora_inicio = models.TimeField()
    hora_fin = models.TimeField()
    area = models.CharField(max_length=50, default='Musculación')
    class Meta: db_table = 'turnos_empleados'













# =============================================================================
# 4. TABLAS GERENCIALES Y DE MANTENIMIENTO
# =============================================================================
class NotificacionSistema(models.Model):
    PRIORIDAD_CHOICES = [
        ('Normal', 'Normal'),
        ('Alta', 'Alta'),
        ('Urgente', 'Urgente'),
    ]
    usuario_destino = models.ForeignKey(Usuario, on_delete=models.CASCADE, null=True, blank=True, db_column='id_usuario_destino', related_name='notificaciones')
    usuario_remitente = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True, blank=True, related_name='notificaciones_enviadas')
    titulo = models.CharField(max_length=100)
    producto_relacionado = models.CharField(max_length=120, default='General (Sin producto)')
    mensaje = models.TextField()
    prioridad = models.CharField(max_length=20, choices=PRIORIDAD_CHOICES, default='Normal')
    respuesta_dueno = models.TextField(null=True, blank=True)
    fecha_respuesta = models.DateTimeField(null=True, blank=True)
    leida = models.BooleanField(default=False)
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    tipo = models.CharField(max_length=30, default='kiosco')
    class Meta: db_table = 'notificaciones_sistema'

class CategoriaGasto(models.Model):
    nombre = models.CharField(max_length=50)

    class Meta: 
        db_table = 'categorias_gastos'
        verbose_name = "Categoría de Gasto"
        verbose_name_plural = "Categorías de Gastos"

    def __str__(self):
        return self.nombre

class GastoOperativo(models.Model):
    categoria_gasto = models.ForeignKey(CategoriaGasto, on_delete=models.RESTRICT, db_column='id_categoria_gasto')
    empleado_registra = models.ForeignKey(Empleado, on_delete=models.RESTRICT, db_column='id_empleado_registra')
    descripcion = models.CharField(max_length=255)
    monto = models.DecimalField(max_digits=10, decimal_places=2)
    fecha_gasto = models.DateField()
    comprobante_url = models.CharField(max_length=255, null=True, blank=True)
    class Meta: db_table = 'gastos_operativos'

class Equipamiento(models.Model):
    nombre_equipo = models.CharField(max_length=100)
    area = models.CharField(max_length=50)
    estado = models.CharField(max_length=30, default='optimo')
    fecha_ultima_revision = models.DateField(null=True, blank=True)
    class Meta: db_table = 'equipamiento'
    
    










# =============================================================================
# 5. MÓDULO DE MEMBRESÍAS, PROMOCIONES Y PAGOS
# =============================================================================
class PlanOperativo(models.Model):
    nombre_plan = models.CharField(max_length=100)
    precio = models.DecimalField(max_digits=10, decimal_places=2)
    duracion_dias = models.IntegerField()
    limite_ingresos_totales = models.IntegerField(null=True, blank=True)
    activo = models.BooleanField(default=True)

    class Meta: 
        db_table = 'planes'

class Promocion(models.Model):
    nombre_promocion = models.CharField(max_length=100)
    descripcion = models.TextField(null=True, blank=True)
    tipo_condicion = models.CharField(max_length=50)
    meses_requeridos = models.IntegerField(null=True, blank=True)
    entidad_convenio = models.CharField(max_length=100, null=True, blank=True)
    minimo_integrantes = models.IntegerField(null=True, blank=True)
    porcentaje_descuento = models.DecimalField(max_digits=5, decimal_places=2)
    activa = models.BooleanField(default=True)

    class Meta: 
        db_table = 'promociones'
        
class MedioPago(models.Model):
    nombre_medio = models.CharField(max_length=50, unique=True)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = 'medios_pago'
        verbose_name = "Medio de Pago"
        verbose_name_plural = "Medios de Pago"

    def __str__(self):
        return self.nombre_medio

class Inscripcion(models.Model):
    ESTADO_CHOICES = [
        ('activa', 'Activa'),
        ('vencida', 'Vencida'),
        ('congelada', 'Congelada'),
        ('pendiente', 'Pendiente de Pago'),
        ('anulada', 'Anulada'),
    ]

    socio = models.ForeignKey('Socio', on_delete=models.RESTRICT, db_column='id_socio', related_name='inscripciones')
    plan = models.ForeignKey(PlanOperativo, on_delete=models.RESTRICT, db_column='id_plan')
    promocion = models.ForeignKey(Promocion, on_delete=models.RESTRICT, null=True, blank=True, db_column='id_promocion')
    inscripcion_anterior = models.ForeignKey(
        'self', on_delete=models.SET_NULL, null=True, blank=True,
        db_column='id_inscripcion_anterior', related_name='renovaciones_posteriores'
    )
    fecha_inicio = models.DateField()
    fecha_fin = models.DateField()
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='activa')
    ingresos_utilizados = models.IntegerField(default=0)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = 'inscripciones'
        indexes = [
            models.Index(fields=['socio', 'estado'], name='idx_insc_socio_est'),
        ]


class SesionCaja(models.Model):
    ESTADO_CHOICES = [
        ('abierta', 'Abierta'),
        ('cerrada', 'Cerrada'),
    ]

    id_sesion = models.AutoField(primary_key=True)
    fecha = models.DateField(db_index=True)
    turno = models.CharField(max_length=20, default='Tarde')
    usuario_apertura = models.ForeignKey(
        'Usuario', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='cajas_abiertas'
    )
    usuario_cierre = models.ForeignKey(
        'Usuario', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='cajas_cerradas'
    )
    fecha_apertura = models.DateTimeField(auto_now_add=True)
    fecha_cierre = models.DateTimeField(null=True, blank=True)
    monto_inicial = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    monto_cierre_declarado = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='abierta', db_index=True)
    observaciones = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'sesiones_caja'
        verbose_name = "Sesión de Caja"
        verbose_name_plural = "Sesiones de Caja"

    def __str__(self):
        return f"Caja {self.fecha} ({self.turno}) - {self.estado}"


class Pago(models.Model):
    ESTADO_CHOICES = [
        ('Pagado', 'Pagado'),
        ('Pendiente', 'Pendiente'),
        ('Anulado', 'Anulado'),
    ]
    TIPO_CHOICES = [
        ('alta', 'Alta de Socio'),
        ('renovacion', 'Renovación'),
        ('reactivacion', 'Reactivación'),
        ('upgrade', 'Upgrade de Plan'),
        ('kiosco', 'Kiosco'),
        ('otro', 'Otro'),
    ]

    socio = models.ForeignKey('Socio', on_delete=models.RESTRICT, null=True, blank=True, db_column='id_socio')
    inscripcion = models.ForeignKey('Inscripcion', on_delete=models.RESTRICT, null=True, blank=True, db_column='id_inscripcion')
    empleado_cobro = models.ForeignKey('Empleado', on_delete=models.SET_NULL, null=True, blank=True, db_column='id_empleado_cobro')
    usuario_cobro = models.ForeignKey(
        'Usuario', on_delete=models.SET_NULL, null=True, blank=True,
        db_column='id_usuario_cobro', related_name='pagos_cobrados'
    )
    sesion_caja = models.ForeignKey(
        SesionCaja, on_delete=models.SET_NULL, null=True, blank=True,
        db_column='id_sesion_caja', related_name='pagos'
    )
    medio_pago = models.ForeignKey(MedioPago, on_delete=models.RESTRICT, db_column='id_medio_pago')
    fecha_pago = models.DateTimeField(auto_now_add=True)
    numero_comprobante = models.CharField(max_length=30, blank=True, default='')

    monto_base = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    descuento_pct = models.DecimalField(max_digits=5, decimal_places=2, default=0.00)
    monto_descuento = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    monto_total = models.DecimalField(max_digits=10, decimal_places=2)
    vuelto = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)

    tipo_operacion = models.CharField(max_length=20, choices=TIPO_CHOICES, default='renovacion')
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='Pagado', db_index=True)
    turno = models.CharField(max_length=20, default='Tarde')

    # Trazabilidad Mercado Pago (QR dinámico + Webhook idempotente)
    external_reference = models.CharField(max_length=80, unique=True, null=True, blank=True, db_index=True)
    mp_payment_id = models.CharField(max_length=60, null=True, blank=True, db_index=True)
    mp_in_store_order_id = models.CharField(max_length=80, null=True, blank=True)
    devolucion_mp_confirmada = models.BooleanField(default=False)

    # Auditoría de renovación y anulación
    vigencia_anterior = models.DateField(null=True, blank=True)
    plan_anterior = models.ForeignKey(
        PlanOperativo, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='pagos_reemplazados'
    )
    motivo_anulacion = models.CharField(max_length=160, blank=True, default='')
    observaciones_anulacion = models.TextField(blank=True, default='')
    anulado_por = models.ForeignKey(
        'Usuario', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='pagos_anulados'
    )
    fecha_anulacion = models.DateTimeField(null=True, blank=True)
    autorizado_gerencia = models.BooleanField(default=False)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = 'pagos'
        verbose_name = "Pago"
        verbose_name_plural = "Pagos"
        indexes = [
            models.Index(fields=['fecha_pago'], name='idx_pago_fecha_op'),
        ]

    def __str__(self):
        return f"Pago #{self.pk} - ${self.monto_total}"


class AuditoriaPago(models.Model):
    id_auditoria = models.AutoField(primary_key=True)
    fecha_hora = models.DateTimeField(auto_now_add=True)
    pago = models.ForeignKey(Pago, on_delete=models.SET_NULL, null=True, blank=True, related_name='auditorias')
    socio = models.ForeignKey('Socio', on_delete=models.SET_NULL, null=True, blank=True, db_column='id_socio')
    monto_anterior = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    monto_nuevo = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    estado_anterior = models.CharField(max_length=20, blank=True, default='')
    estado_nuevo = models.CharField(max_length=20, blank=True, default='')
    activo_pago = models.BooleanField(default=True)
    recaudacion_acumulada = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    usuario = models.ForeignKey('Usuario', on_delete=models.SET_NULL, null=True, blank=True)
    tipo_movimiento = models.CharField(max_length=80)
    detalle = models.CharField(max_length=255, blank=True, default='')

    class Meta:
        db_table = 'auditoria_pagos'
        verbose_name = "Auditoría de Pago"
        verbose_name_plural = "Auditorías de Pagos"


class Asistencia(models.Model):
    ESTADO_CHOICES = [
        ('registrada', 'Registrada'),
        ('cancelada', 'Cancelada'),
    ]

    id_asistencia = models.AutoField(primary_key=True)
    usuario = models.ForeignKey('Usuario', on_delete=models.RESTRICT, db_column='id_usuario', related_name='asistencias')
    inscripcion = models.ForeignKey(Inscripcion, on_delete=models.SET_NULL, null=True, blank=True, db_column='id_inscripcion')
    fecha_hora_ingreso = models.DateTimeField(auto_now_add=True)
    acceso_concedido = models.BooleanField(default=True)
    motivo_rechazo = models.CharField(max_length=255, null=True, blank=True)
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='registrada')
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = 'asistencias'
        indexes = [
            models.Index(fields=['usuario', 'fecha_hora_ingreso'], name='idx_asist_usr_fecha'),
        ]
        











# =============================================================================
# TABLAS PARA EL KIOSCO
# =============================================================================

class Proveedor(models.Model):
    id_proveedor = models.AutoField(primary_key=True)
    razon_social = models.CharField(max_length=100)
    cuit = models.CharField("CUIT", max_length=20, null=True, blank=True) # NUEVO
    persona_contacto = models.CharField(max_length=100, null=True, blank=True)
    telefono = models.CharField(max_length=20, null=True, blank=True)
    email = models.CharField(max_length=100, null=True, blank=True)
    frecuencia_entrega = models.CharField("Frecuencia de entrega", max_length=50, default="Semanal") # NUEVO
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = 'proveedores'
        verbose_name = "Proveedor"
        verbose_name_plural = "Proveedores"

    def __str__(self):
        return self.razon_social
    
    


class Producto(models.Model):
    CATEGORIA_CHOICES = [
        ('suplementos', 'Suplementos & Proteínas'),
        ('bebidas', 'Bebidas & Hidratación'),
        ('snacks', 'Snacks & Barras'),
        ('accesorios', 'Accesorios Deportivos'),
        ('lacteos', 'Lácteos & Yogures'), # Faltaba esta categoría que usamos en el JS
    ]

    id_producto = models.AutoField(primary_key=True)
    proveedor = models.ForeignKey(
        Proveedor, 
        on_delete=models.SET_NULL, # Mantenemos SET_NULL para que no se borre el producto si se borra el proveedor
        null=True, 
        blank=True, 
        related_name='productos', # Agregamos related_name
        db_column='id_proveedor'
    )
    nombre_producto = models.CharField("Nombre del producto", max_length=100)
    codigo_barras = models.CharField("Código de Barras (EAN)", max_length=50, unique=True, null=True, blank=True)
    descripcion = models.TextField("Descripción", null=True, blank=True)
    categoria = models.CharField("Categoría", max_length=30, choices=CATEGORIA_CHOICES, default='suplementos')
    precio_costo = models.DecimalField("Precio de Costo", max_digits=10, decimal_places=2, default=0.00)
    precio_venta = models.DecimalField("Precio de Venta", max_digits=10, decimal_places=2)
    stock = models.IntegerField("Stock disponible", default=0)
    stock_minimo = models.IntegerField("Stock mínimo (Alerta)", default=10)
    activo = models.BooleanField("Producto Activo", default=True)
    imagen = models.ImageField("Imagen del producto", upload_to='kiosco/productos/', null=True, blank=True)

    class Meta:
        db_table = 'productos'
        verbose_name = "Producto del Kiosco"
        verbose_name_plural = "Productos del Kiosco"
        constraints = [
            models.CheckConstraint(condition=models.Q(stock__gte=0), name='stock_no_negativo'),
            models.CheckConstraint(condition=models.Q(stock_minimo__gte=0), name='stock_minimo_no_negativo'),
            models.CheckConstraint(condition=models.Q(precio_venta__gte=0), name='precio_venta_positivo'),
            models.CheckConstraint(condition=models.Q(precio_costo__gte=0), name='precio_costo_positivo'),
        ]

    def __str__(self):
        return self.nombre_producto


class DetallePagoProducto(models.Model):
    id_detalle_pago = models.AutoField(primary_key=True)
    pago = models.ForeignKey(Pago, on_delete=models.CASCADE, db_column='id_pago', related_name='detalles_productos')
    producto = models.ForeignKey('Producto', on_delete=models.RESTRICT, db_column='id_producto')
    cantidad = models.IntegerField(default=1)
    precio_unitario = models.DecimalField(max_digits=10, decimal_places=2)
    costo_unitario = models.DecimalField("Costo al momento de venta", max_digits=10, decimal_places=2, default=0.00)

    class Meta:
        db_table = 'detalle_pago_productos'
        verbose_name = "Detalle de Venta de Kiosco"
        verbose_name_plural = "Detalles de Ventas de Kiosco"

    def __str__(self):
        return f"{self.cantidad}x {self.producto.nombre_producto} (Pago #{self.pago_id})"


# =============================================================================
# TABLAS DE AUDITORÍA Y PEDIDOS DEL KIOSCO
# =============================================================================

class HistorialMovimientoStock(models.Model):
    TIPO_CHOICES = [
        ('stock_inicial', 'Stock Inicial'),
        ('compra_recibida', 'Compra Recibida'),
        ('venta', 'Venta'),
        ('devolucion', 'Devolución (+)'),
        ('sobrante', 'Sobrante (+)'),
        ('merma', 'Merma (−)'),
        ('faltante', 'Faltante (−)'),
        ('anulacion_venta', 'Anulación de Venta (+)'),
    ]

    id_movimiento = models.AutoField(primary_key=True)
    fecha_hora = models.DateTimeField(auto_now_add=True)
    ticket = models.CharField("N° Ticket", max_length=20, null=True, blank=True)
    producto = models.ForeignKey(Producto, on_delete=models.RESTRICT, related_name='movimientos')
    tipo_movimiento = models.CharField(max_length=20, choices=TIPO_CHOICES)
    cantidad = models.IntegerField("Cantidad ajustada") # + o -
    stock_resultante = models.IntegerField("Stock después del mov.")
    medio_pago = models.CharField("Medio de Pago", max_length=30, null=True, blank=True)
    monto_total = models.DecimalField("Monto Cobrado", max_digits=10, decimal_places=2, null=True, blank=True)
    anulada = models.BooleanField("Venta Anulada", default=False)
    motivo = models.CharField("Motivo / Observación", max_length=160)
    usuario = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        db_table = 'historial_movimientos_stock'

class PedidoProveedor(models.Model):
    ESTADO_CHOICES = [
        ('borrador', 'Borrador'),
        ('enviado', 'Enviado'),
        ('parcial', 'Recepción Parcial'),
        ('recibido', 'Recepción Completa'),
        ('cerrado', 'Cerrado con faltantes'),
        ('cancelado', 'Cancelado'),
    ]

    id_pedido = models.AutoField(primary_key=True)
    numero_pedido = models.CharField("N° Pedido", max_length=20, unique=True)
    proveedor = models.ForeignKey(Proveedor, on_delete=models.RESTRICT, related_name='pedidos')
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='borrador')
    notas = models.CharField(max_length=200, null=True, blank=True)
    usuario_creador = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True)

    class Meta:
        db_table = 'pedidos_proveedor'

class LineaPedido(models.Model):
    id_linea = models.AutoField(primary_key=True)
    pedido = models.ForeignKey(PedidoProveedor, on_delete=models.CASCADE, related_name='lineas')
    producto = models.ForeignKey(Producto, on_delete=models.RESTRICT)
    cantidad_pedida = models.IntegerField(default=1)
    cantidad_recibida = models.IntegerField(default=0)
    costo_unitario_estimado = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)

    class Meta:
        db_table = 'lineas_pedido'
        constraints = [
            models.CheckConstraint(condition=models.Q(cantidad_pedida__gt=0), name='linea_pedido_cant_positiva')
        ]

class RecepcionMercaderia(models.Model):
    id_recepcion = models.AutoField(primary_key=True)
    fecha_recepcion = models.DateTimeField(auto_now_add=True)
    proveedor = models.ForeignKey(Proveedor, on_delete=models.RESTRICT)
    remito = models.CharField(max_length=40, null=True, blank=True)
    usuario_receptor = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True)
    
    # Opcional: Vincula a qué pedidos afectó. (ManyToManyField si una recepción cubre varios pedidos)
    pedidos_afectados = models.ManyToManyField(PedidoProveedor, blank=True, related_name='recepciones')

    class Meta:
        db_table = 'recepciones_mercaderia'
        













# =============================================================================
# MÓDULO 7: OPERATIVA DEPORTIVA, HORARIOS, RESERVAS Y AUDITORÍA
# =============================================================================

class TipoClase(models.Model):
    id_tipo_clase = models.AutoField(primary_key=True)
    nombre_tipo = models.CharField("Tipo de actividad", max_length=50, unique=True)
    descripcion = models.TextField(null=True, blank=True)
    requiere_reserva = models.BooleanField(
        "Requiere reserva de cupo",
        default=True,
        help_text="Desmarcar para actividades de acceso libre como Musculación"
    )
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = 'tipos_clase'
        verbose_name = "Tipo de Clase"
        verbose_name_plural = "Tipos de Clase"

    def __str__(self):
        return self.nombre_tipo


class PlanAcceso(models.Model):
    id_plan_acceso = models.AutoField(primary_key=True)
    plan = models.ForeignKey(
        PlanOperativo,
        on_delete=models.CASCADE,
        db_column='id_plan',
        related_name='accesos'
    )
    tipo_clase = models.ForeignKey(
        TipoClase,
        on_delete=models.RESTRICT,
        db_column='id_tipo_clase',
        related_name='planes_habilitados'
    )
    max_clases_semana = models.PositiveSmallIntegerField(
        "Máximo de clases por semana",
        null=True,
        blank=True,
        help_text="Dejar vacío para acceso ilimitado (ej: Musculación o Pase Libre)"
    )

    class Meta:
        db_table = 'plan_accesos'
        unique_together = (('plan', 'tipo_clase'),)
        verbose_name = "Acceso por Plan"
        verbose_name_plural = "Accesos por Plan"

    def __str__(self):
        tope = f"{self.max_clases_semana}/sem" if self.max_clases_semana else "Libre"
        return f"{self.plan.nombre_plan} -> {self.tipo_clase.nombre_tipo} ({tope})"


class ClaseOperativa(models.Model):
    id_clase = models.AutoField(primary_key=True)
    tipo_clase = models.ForeignKey(
        TipoClase,
        on_delete=models.RESTRICT,
        db_column='id_tipo_clase',
        related_name='clases'
    )
    profesor = models.ForeignKey(
        Empleado,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column='id_profesor',
        related_name='clases_asignadas'
    )
    nombre_clase = models.CharField("Nombre de la clase", max_length=100)
    descripcion_clase = models.TextField(null=True, blank=True)
    imagen = models.ImageField(upload_to='clases/operativas/', null=True, blank=True)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = 'clases'
        verbose_name = "Clase Operativa"
        verbose_name_plural = "Clases Operativas"

    def __str__(self):
        return self.nombre_clase


class HorarioOperativo(models.Model):
    DIAS_CHOICES = [
        (0, 'Lunes'),
        (1, 'Martes'),
        (2, 'Miércoles'),
        (3, 'Jueves'),
        (4, 'Viernes'),
        (5, 'Sábado'),
        (6, 'Domingo'),
    ]

    id_horario = models.AutoField(primary_key=True)
    clase = models.ForeignKey(
        ClaseOperativa,
        on_delete=models.RESTRICT,
        db_column='id_clase',
        related_name='horarios'
    )
    profesor = models.ForeignKey(
        Empleado,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column='id_profesor',
        related_name='horarios_operativos',
        help_text="Opcional: si difiere del profesor titular de la clase"
    )
    dia_semana = models.PositiveSmallIntegerField(choices=DIAS_CHOICES)  # 0=Lunes .. 6=Domingo
    hora_inicio = models.TimeField()
    hora_fin = models.TimeField()
    cupo_maximo = models.PositiveSmallIntegerField(default=20)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = 'horarios'
        ordering = ['dia_semana', 'hora_inicio']
        constraints = [
            models.CheckConstraint(condition=models.Q(cupo_maximo__gt=0), name='horario_cupo_positivo'),
        ]

    def __str__(self):
        return f"{self.clase.nombre_clase} - {self.get_dia_semana_display()} {self.hora_inicio.strftime('%H:%M')}"


class ReservaClase(models.Model):
    ESTADO_CHOICES = [
        ('CONFIRMADA', 'Confirmada'),
        ('PROVISIONAL', 'Provisional (Pendiente de pago)'),
        ('EN_ESPERA', 'En lista de espera'),
        ('CANCELADA', 'Cancelada'),
    ]

    id_reserva = models.AutoField(primary_key=True)
    batch_id = models.CharField(max_length=32, db_index=True)
    socio = models.ForeignKey(
        Socio,
        on_delete=models.RESTRICT,
        db_column='id_socio',
        related_name='reservas_clases'
    )
    horario = models.ForeignKey(
        HorarioOperativo,
        on_delete=models.RESTRICT,
        db_column='id_horario',
        related_name='reservas'
    )
    fecha_reserva = models.DateField(db_index=True)
    dias_label = models.CharField(max_length=60, blank=True, default='')
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='CONFIRMADA', db_index=True)
    fecha_limite_pago = models.DateField(null=True, blank=True)
    reprogramada_desde = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True)
    activo = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    promoted_at = models.DateTimeField(null=True, blank=True)
    cancel_reason = models.CharField(max_length=80, blank=True, default='')
    cancel_note = models.CharField(max_length=200, blank=True, default='')
    canceled_at = models.DateTimeField(null=True, blank=True)
    canceled_by = models.ForeignKey(
        Usuario,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reservas_canceladas'
    )

    class Meta:
        db_table = 'reservas_clases'
        indexes = [
            models.Index(fields=['horario', 'fecha_reserva', 'estado']),
            models.Index(fields=['socio', 'fecha_reserva', 'estado']),
        ]


class AuditoriaReserva(models.Model):
    id_auditoria = models.AutoField(primary_key=True)
    fecha_hora = models.DateTimeField(auto_now_add=True)
    accion = models.CharField(max_length=40)
    reserva = models.ForeignKey(ReservaClase, on_delete=models.SET_NULL, null=True, blank=True, related_name='auditorias')
    socio = models.ForeignKey(Socio, on_delete=models.RESTRICT, db_column='id_socio')
    horario = models.ForeignKey(HorarioOperativo, on_delete=models.RESTRICT, db_column='id_horario')
    fecha_clase = models.DateField()
    motivo = models.CharField(max_length=120, blank=True, default='')
    nota = models.CharField(max_length=255, blank=True, default='')
    usuario = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        db_table = 'auditoria_reservas'