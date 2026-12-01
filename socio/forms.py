from django import forms
from gerente.models import Socio, Usuario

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