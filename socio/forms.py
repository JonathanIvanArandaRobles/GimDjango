from django import forms
from gerente.models import Socio, Usuario

from django.db.models import Q
from gerente.models import ClaseOperativa, Empleado, Socio, Usuario
from .models import Queja, ResenaGimnasio, ValoracionProfesor

INPUT_EDITABLE_CLS = (
    'w-full px-space-md py-space-sm pl-10 rounded-xl bg-surface-container-low '
    'font-body-md text-on-surface focus:outline-none focus:ring-2 '
    'focus:ring-primary-container transition-all'
)


class UsuarioPerfilForm(forms.ModelForm):
    class Meta:
        model = Usuario
        fields = ['celular', 'email', 'foto_perfil']
        labels = {
            'celular': 'Teléfono Celular',
            'email': 'Correo Electrónico',
            'foto_perfil': 'Foto de Perfil',
        }
        widgets = {
            'celular': forms.TextInput(attrs={
                'id': 'celular',
                'type': 'tel',
                'placeholder': '+54 9 11 0000-0000',
                'class': INPUT_EDITABLE_CLS,
            }),
            'email': forms.EmailInput(attrs={
                'id': 'email',
                'placeholder': 'tu.correo@email.com',
                'class': INPUT_EDITABLE_CLS,
            }),
            'foto_perfil': forms.FileInput(attrs={
                'id': 'profile_image_input',
                'class': 'hidden',
                'accept': 'image/png, image/jpeg, image/webp',
            }),
        }

    def clean_email(self):
        email = (self.cleaned_data.get('email') or '').strip().lower()
        if email and Usuario.objects.filter(email__iexact=email).exclude(pk=self.instance.pk).exists():
            raise forms.ValidationError('Ese correo electrónico ya pertenece a otra cuenta.')
        return email


class PerfilSocioForm(forms.ModelForm):
    class Meta:
        model = Socio
        fields = [
            'contacto_emergencia_nombre',
            'contacto_emergencia_telefono',
            'ocupacion_o_institucion',
        ]
        labels = {
            'contacto_emergencia_nombre': 'Contacto de Emergencia (Nombre / Vínculo)',
            'contacto_emergencia_telefono': 'Teléfono de Emergencia',
            'ocupacion_o_institucion': 'Ocupación o Institución',
        }
        widgets = {
            'contacto_emergencia_nombre': forms.TextInput(attrs={
                'id': 'emergencia_nombre',
                'placeholder': 'Ej: Laura Gómez (Madre)',
                'class': INPUT_EDITABLE_CLS,
            }),
            'contacto_emergencia_telefono': forms.TextInput(attrs={
                'id': 'emergencia_tel',
                'type': 'tel',
                'placeholder': 'Ej: 11 4921-0021',
                'class': INPUT_EDITABLE_CLS,
            }),
            'ocupacion_o_institucion': forms.TextInput(attrs={
                'id': 'ocupacion',
                'placeholder': 'Ej: Estudiante UNLaM / Empleado',
                'class': INPUT_EDITABLE_CLS,
            }),
        }
        
        








INPUT_MODAL_CLS = (
    'w-full px-space-md py-space-sm rounded-xl bg-surface-container-low '
    'border border-outline-variant/40 font-body-md text-on-surface '
    'focus:outline-none focus:ring-2 focus:ring-primary-container transition-all'
)


class ProfesorChoiceField(forms.ModelChoiceField):
    """Muestra el nombre y apellido del profesor en lugar de 'Empleado object (ID)'."""
    def label_from_instance(self, obj):
        nombre = f"{obj.usuario.first_name} {obj.usuario.last_name}".strip()
        return f"Prof. {nombre}" if nombre else f"Prof. {obj.usuario.username}"


class QuejaForm(forms.ModelForm):
    class Meta:
        model = Queja
        fields = ['asunto', 'descripcion']
        labels = {
            'asunto': 'Asunto del reclamo o sugerencia',
            'descripcion': 'Detalle de lo ocurrido',
        }
        widgets = {
            'asunto': forms.TextInput(attrs={
                'placeholder': 'Ej: Aire acondicionado en sala de spinning / Casillero dañado',
                'class': INPUT_MODAL_CLS,
            }),
            'descripcion': forms.Textarea(attrs={
                'rows': 4,
                'placeholder': 'Contanos qué pasó, en qué sector o horario, para que podamos resolverlo...',
                'class': INPUT_MODAL_CLS,
            }),
        }


class ResenaGimnasioForm(forms.ModelForm):
    puntuacion = forms.ChoiceField(
        choices=[(i, f'{i} ★') for i in range(5, 0, -1)],
        widget=forms.RadioSelect,
        label='Calificación general del gimnasio',
    )

    class Meta:
        model = ResenaGimnasio
        fields = ['puntuacion', 'comentario']
        labels = {
            'comentario': 'Tu experiencia en Oeste Fitness Club (opcional)',
        }
        widgets = {
            'comentario': forms.Textarea(attrs={
                'rows': 3,
                'placeholder': 'Contanos qué te gusta del club o qué mejorarías...',
                'class': INPUT_MODAL_CLS,
            }),
        }

    def clean_puntuacion(self):
        return int(self.cleaned_data['puntuacion'])


class ValoracionProfesorForm(forms.ModelForm):
    profesor = ProfesorChoiceField(
        queryset=Empleado.objects.none(),
        empty_label='Seleccioná un profesor',
        widget=forms.Select(attrs={'class': INPUT_MODAL_CLS}),
        label='Profesor a evaluar',
    )
    clase = forms.ModelChoiceField(
        queryset=ClaseOperativa.objects.filter(activo=True).order_by('nombre_clase'),
        required=False,
        empty_label='General / Sala de musculación (opcional)',
        widget=forms.Select(attrs={'class': INPUT_MODAL_CLS}),
        label='Clase relacionada',
    )
    puntuacion = forms.ChoiceField(
        choices=[(i, f'{i} ★') for i in range(5, 0, -1)],
        widget=forms.RadioSelect,
        label='Puntuación del profesor',
    )

    class Meta:
        model = ValoracionProfesor
        fields = ['profesor', 'clase', 'puntuacion', 'comentario']
        labels = {
            'comentario': 'Comentario sobre la clase o acompañamiento (opcional)',
        }
        widgets = {
            'comentario': forms.Textarea(attrs={
                'rows': 3,
                'placeholder': 'Ej: Explica muy claro la técnica y está atento a las correcciones...',
                'class': INPUT_MODAL_CLS,
            }),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        profes_qs = (
            Empleado.objects.select_related('usuario')
            .filter(usuario__is_active=True)
            .filter(
                Q(usuario__groups__name__in=['Profesor', 'Profesores'])
                | Q(clases_asignadas__isnull=False)
                | Q(horarios_operativos__isnull=False)
            )
            .distinct()
            .order_by('usuario__first_name', 'usuario__last_name')
        )
        # Fallback si aún no hay grupos asignados: muestra empleados activos
        if not profes_qs.exists():
            profes_qs = Empleado.objects.select_related('usuario').filter(usuario__is_active=True)
        self.fields['profesor'].queryset = profes_qs

    def clean_puntuacion(self):
        return int(self.cleaned_data['puntuacion'])