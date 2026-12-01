from django import forms
from django.forms import inlineformset_factory
from front.models import RedSocial, ConfiguracionContacto
from front.models import Clase, ImagenCarruselClase

from .models import PlanOperativo

class ClaseLandingForm(forms.ModelForm):
    class Meta:
        model = Clase
        # Incluimos todos los campos del modelo Clase
        fields = '__all__'
        
        # Aquí conectamos tus clases de Tailwind CSS para que Django las imprima solas
        widgets = {
            # 1. HERO (Bloqueamos nombre y slug porque se crean en la parte operativa)
            'nombre': forms.TextInput(attrs={
                'class': 'w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-600 focus:outline-none cursor-not-allowed opacity-80', 
                'readonly': 'readonly'
            }),
            'slug': forms.TextInput(attrs={
                'class': 'w-full bg-transparent px-3 py-2 text-xs font-mono font-bold text-slate-500 focus:outline-none cursor-not-allowed', 
                'readonly': 'readonly'
            }),
            'descripcion_hero': forms.Textarea(attrs={
                'class': 'w-full h-full flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none', 
            }),
            'imagen_hero': forms.FileInput(attrs={
                'class': 'hidden', 
                'accept': 'image/*'
            }),

            # MÉTRICAS HERO
            'stat_1_titulo': forms.TextInput(attrs={'class': 'w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500'}),
            'stat_1_sub': forms.TextInput(attrs={'class': 'w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500'}),
            'stat_2_titulo': forms.TextInput(attrs={'class': 'w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500'}),
            'stat_2_sub': forms.TextInput(attrs={'class': 'w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500'}),
            'stat_3_titulo': forms.TextInput(attrs={'class': 'w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500'}),
            'stat_3_sub': forms.TextInput(attrs={'class': 'w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500'}),

            # 2. SECCIÓN: ¿DE QUÉ SE TRATA?
            'sec2_tag': forms.TextInput(attrs={'class': 'w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500'}),
            'sec2_titulo': forms.TextInput(attrs={'class': 'w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500'}),
            
            'sec2_parrafo_1': forms.Textarea(attrs={'class': 'w-full h-full flex-1 bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-none'}),
            'sec2_parrafo_2': forms.Textarea(attrs={'class': 'w-full h-full flex-1 bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-none'}),
            
            # CHECKS SECCIÓN 2
            'sec2_check_1': forms.TextInput(attrs={'class': 'w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500'}),
            'sec2_check_2': forms.TextInput(attrs={'class': 'w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500'}),
            'sec2_check_3': forms.TextInput(attrs={'class': 'w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500'}),
            'sec2_check_4': forms.TextInput(attrs={'class': 'w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500'}),
            'sec2_check_5': forms.TextInput(attrs={'class': 'w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500'}),

            # 3. SECCIÓN: VIDEO Y DETALLES COMERCIALES
            'sec3_tag': forms.TextInput(attrs={'class': 'w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500'}),
            'sec3_titulo': forms.TextInput(attrs={'class': 'w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500'}),
            'sec3_bajada': forms.TextInput(attrs={'class': 'w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500'}),
            'video_archivo': forms.FileInput(attrs={'class': 'hidden', 'accept': 'video/mp4'}),
            'video_poster': forms.FileInput(attrs={'class': 'hidden', 'accept': 'image/*'}),
            
            # CHECKS SECCIÓN 3 (Ancho completo w-full)
            'sec3_check_1': forms.TextInput(attrs={'class': 'w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500'}),
            'sec3_check_2': forms.TextInput(attrs={'class': 'w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500'}),
            'sec3_check_3': forms.TextInput(attrs={'class': 'w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500'}),
        }

# 1. Creamos el formulario para las imágenes hijas
class ImagenCarruselForm(forms.ModelForm):
    class Meta:
        model = ImagenCarruselClase
        fields = ['imagen', 'titulo', 'descripcion', 'orden']
        widgets = {
            'imagen': forms.FileInput(attrs={'class': 'hidden', 'accept': 'image/*'}),
            'titulo': forms.TextInput(attrs={
                'class': 'w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500', 
                'placeholder': 'Ej: BALASANA'
            }),
            'descripcion': forms.TextInput(attrs={
                'class': 'w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500', 
                'placeholder': 'Ej: Postura del Niño'
            }),
            'orden': forms.NumberInput(attrs={
                'class': 'w-16 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-center text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500', 
                'min': '1'
            }),
        }

# 2. Creamos el FormSet (conecta al Padre con los Hijos)
# extra=0 indica que no muestre formularios vacíos extra por defecto
# can_delete=True permite que Django borre las imágenes si tildamos la opción
CarruselFormSet = inlineformset_factory(
    Clase, 
    ImagenCarruselClase, 
    form=ImagenCarruselForm,
    extra=0, 
    can_delete=True
)



# Opciones disponibles para el dueño (Valor técnico vs Nombre visible)
OPCIONES_REDES = [
    ('bxl-instagram', 'Instagram'),
    ('bxl-facebook', 'Facebook'),
    ('bxl-tiktok', 'TikTok'),
    ('bxl-youtube', 'YouTube'),
    ('bxl-twitter', 'Twitter / X'),
]

MAPA_NOMBRES = dict(OPCIONES_REDES)

class RedSocialForm(forms.ModelForm):
    # Convertimos el campo del ícono en un desplegable amigable
    icono = forms.ChoiceField(
        choices=OPCIONES_REDES,
        widget=forms.Select(attrs={
            'class': 'w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none cursor-pointer shadow-xs'
        })
    )
    # Ocultamos el campo 'nombre' para que no sea un casillero visible
    nombre = forms.CharField(required=False, widget=forms.HiddenInput())

    class Meta:
        model = RedSocial
        fields = ['icono', 'url', 'nombre']
        widgets = {
            'url': forms.URLInput(attrs={
                'class': 'w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none shadow-xs',
                'placeholder': 'https://...'
            }),
        }

    def clean(self):
        cleaned_data = super().clean()
        icono_elegido = cleaned_data.get('icono')
        # Asigna el nombre formal ("Instagram", "Twitch", etc.) automáticamente
        if icono_elegido:
            cleaned_data['nombre'] = MAPA_NOMBRES.get(icono_elegido, 'Red Social')
        return cleaned_data

    def save(self, commit=True):
        instance = super().save(commit=False)
        instance.nombre = MAPA_NOMBRES.get(instance.icono, 'Red Social')
        if commit:
            instance.save()
        return instance

RedSocialFormSet = inlineformset_factory(
    ConfiguracionContacto, RedSocial,
    form=RedSocialForm,
    extra=0,
    can_delete=True
)








class PlanOperativoForm(forms.ModelForm):
    class Meta:
        model = PlanOperativo
        fields = ['nombre_plan', 'precio', 'duracion_dias', 'activo']
        labels = {
            'nombre_plan': 'Nombre del plan',
            'precio': 'Precio mensual (ARS)',
            'duracion_dias': 'Duración (días)',
            'activo': 'Plan activo para la venta',
        }
        widgets = {
            'nombre_plan': forms.TextInput(attrs={
                'class': 'w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500',
                'placeholder': 'Ej: Gim Libre + Funcional',
            }),
            'precio': forms.NumberInput(attrs={
                'class': 'w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500',
                'placeholder': 'Ej: 42000.00',
                'step': '0.01',
                'min': '0',
            }),
            'duracion_dias': forms.NumberInput(attrs={
                'class': 'w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500',
                'placeholder': 'Ej: 30',
                'min': '1',
            }),
            'activo': forms.CheckboxInput(attrs={
                'class': 'w-4 h-4 rounded accent-emerald-600 cursor-pointer',
            }),
        }