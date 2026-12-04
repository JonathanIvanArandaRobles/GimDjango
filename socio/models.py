from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from gerente.models import ClaseOperativa, Empleado, Socio


class Queja(models.Model):
    ESTADO_CHOICES = [
        ('pendiente', 'Pendiente'),
        ('en_revision', 'En revisión'),
        ('resuelta', 'Resuelta'),
    ]

    id_queja = models.AutoField(primary_key=True)
    autor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.RESTRICT,
        db_column='id_autor',
        related_name='quejas',
        verbose_name='Autor',
    )
    asunto = models.CharField('Asunto', max_length=150)
    descripcion = models.TextField('Descripción')
    fecha_queja = models.DateTimeField('Fecha de registro', auto_now_add=True)
    estado = models.CharField('Estado', max_length=20, choices=ESTADO_CHOICES, default='pendiente')
    respuesta = models.TextField('Respuesta del club', null=True, blank=True)
    fecha_respuesta = models.DateTimeField('Fecha de respuesta', null=True, blank=True)
    leida_por_autor = models.BooleanField('Respuesta leída por el socio', default=True)
    activo = models.BooleanField('Activo', default=True)

    class Meta:
        db_table = 'quejas'
        ordering = ['-fecha_queja']
        verbose_name = 'Queja / Reclamo'
        verbose_name_plural = 'Quejas y Reclamos'

    def __str__(self):
        return f"#{self.id_queja} · {self.asunto} ({self.get_estado_display()})"


class ResenaGimnasio(models.Model):
    id_resena = models.AutoField(primary_key=True)
    socio = models.ForeignKey(
        Socio,
        on_delete=models.RESTRICT,
        db_column='id_socio',
        related_name='resenas_gimnasio',
        verbose_name='Socio',
    )
    puntuacion = models.PositiveSmallIntegerField(
        'Puntuación (1 a 5)',
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    comentario = models.TextField('Comentario', null=True, blank=True)
    fecha_resena = models.DateTimeField('Fecha de reseña', auto_now_add=True)
    destacado_web = models.BooleanField('Destacar en la web', default=False)
    activo = models.BooleanField('Activo', default=True)

    class Meta:
        db_table = 'resenas_gimnasio'
        ordering = ['-fecha_resena']
        verbose_name = 'Reseña del Gimnasio'
        verbose_name_plural = 'Reseñas del Gimnasio'
        constraints = [
            models.CheckConstraint(
                condition=models.Q(puntuacion__gte=1, puntuacion__lte=5),
                name='resena_gym_puntuacion_1_5',
            ),
        ]

    def __str__(self):
        return f"{self.socio.usuario.get_full_name() or self.socio.usuario.username} — {self.puntuacion}/5"


class ValoracionProfesor(models.Model):
    id_valoracion = models.AutoField(primary_key=True)
    socio = models.ForeignKey(
        Socio,
        on_delete=models.RESTRICT,
        db_column='id_socio',
        related_name='valoraciones_profesores',
        verbose_name='Socio',
    )
    profesor = models.ForeignKey(
        Empleado,
        on_delete=models.RESTRICT,
        db_column='id_profesor',
        related_name='valoraciones_recibidas',
        verbose_name='Profesor',
    )
    clase = models.ForeignKey(
        ClaseOperativa,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column='id_clase',
        related_name='valoraciones',
        verbose_name='Clase (opcional)',
    )
    puntuacion = models.PositiveSmallIntegerField(
        'Puntuación (1 a 5)',
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    comentario = models.TextField('Comentario', null=True, blank=True)
    fecha_valoracion = models.DateTimeField('Fecha de valoración', auto_now_add=True)
    activo = models.BooleanField('Activo', default=True)

    class Meta:
        db_table = 'valoraciones_profesores'
        ordering = ['-fecha_valoracion']
        verbose_name = 'Valoración de Profesor'
        verbose_name_plural = 'Valoraciones de Profesores'
        constraints = [
            models.CheckConstraint(
                condition=models.Q(puntuacion__gte=1, puntuacion__lte=5),
                name='valoracion_profe_puntuacion_1_5',
            ),
        ]

    def __str__(self):
        profe = self.profesor.usuario.get_full_name() or self.profesor.usuario.username
        return f"Prof. {profe} — {self.puntuacion}/5"


class PreferenciaNotificacionSocio(models.Model):
    usuario = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        primary_key=True,
        db_column='id_usuario',
        related_name='preferencias_notificacion',
    )
    alertas_whatsapp = models.BooleanField(default=True)
    notificaciones_push = models.BooleanField(default=True)
    aviso_lista_espera = models.BooleanField(default=True)
    recordatorio_clases = models.BooleanField(default=True)
    avisos_mantenimiento = models.BooleanField(default=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'preferencias_notificaciones_socio'
        verbose_name = 'Preferencia de Notificación'
        verbose_name_plural = 'Preferencias de Notificaciones'

    def __str__(self):
        return f"Preferencias de {self.usuario.username}"