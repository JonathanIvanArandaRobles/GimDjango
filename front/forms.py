from django import forms
from .models import ConsultaContacto

OPCIONES_ASUNTO = [
    ('', 'Seleccioná una opción'),
    ('Funcional', 'Funcional'),
    ('Musculación', 'Musculación'),
    ('Planes / Membresías', 'Planes / Membresías'),
    ('Pase Diario', 'Pase Diario'),
    ('Personal Trainer', 'Personal Trainer'),
    ('Otro', 'Otro'),
]


class ContactoForm(forms.ModelForm):
    asunto = forms.ChoiceField(
        required=True,
        choices=OPCIONES_ASUNTO,
        widget=forms.Select(attrs={
            'id': 'fs_consulta',
            'class': 'form-control',
        }),
    )

    class Meta:
        model = ConsultaContacto
        fields = ['nombre', 'apellido', 'celular', 'email', 'asunto', 'mensaje']
        widgets = {
            'nombre': forms.TextInput(attrs={
                'id': 'fs_nombre',
                'class': 'form-control',
                'placeholder': 'Tu nombre',
            }),
            'apellido': forms.TextInput(attrs={
                'id': 'fs_apellido',
                'class': 'form-control',
                'placeholder': 'Tu apellido',
            }),
            'celular': forms.TextInput(attrs={
                'id': 'fs_telefono',
                'type': 'tel',
                'class': 'form-control',
                'placeholder': 'Ej: 11 1234-5678',
                'inputmode': 'numeric',
            }),
            'email': forms.EmailInput(attrs={
                'id': 'fs_email',
                'class': 'form-control',
                'placeholder': 'tu@email.com',
            }),
            'mensaje': forms.Textarea(attrs={
                'id': 'fs_mensaje',
                'class': 'form-control',
                'rows': 4,
                'placeholder': '¿En qué podemos ayudarte?',
            }),
        }