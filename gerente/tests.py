from decimal import Decimal
from django.contrib.auth.models import Group
from django.urls import reverse
from django.test import TestCase

from gerente.models import PlanOperativo, Socio, Usuario


class FlujoEntregaTests(TestCase):
    def setUp(self):
        self.grupo_socio, _ = Group.objects.get_or_create(name='Socio')
        self.grupo_gerente, _ = Group.objects.get_or_create(name='Gerente')

        self.user_socio = Usuario.objects.create_user(
            username='30111222',
            dni='30111222',
            email='socio@test.com',
            password='Password123',
            first_name='Juan',
            last_name='Perez',
            celular='1122334455',
        )
        self.user_socio.groups.add(self.grupo_socio)
        self.perfil_socio = Socio.objects.create(
            usuario=self.user_socio,
            contacto_emergencia_nombre='Laura',
            contacto_emergencia_telefono='1144556677',
        )

        self.user_gerente = Usuario.objects.create_superuser(
            username='admin_test',
            dni='20111222',
            email='admin@test.com',
            password='Password123',
            first_name='Admin',
            last_name='Oeste',
        )
        self.user_gerente.groups.add(self.grupo_gerente)

        self.plan_libre = PlanOperativo.objects.create(
            nombre_plan='Gim Libre',
            precio=Decimal('40000.00'),
            duracion_dias=30,
            activo=True,
        )
        self.plan_clases = PlanOperativo.objects.create(
            nombre_plan='Solo Clases 2x',
            precio=Decimal('32000.00'),
            duracion_dias=30,
            activo=True,
        )

    def test_rutas_privadas_redirigen_a_login(self):
        resp_socio = self.client.get(reverse('socio_inicio'))
        resp_gerente = self.client.get(reverse('gerente_buscar_planes'))
        self.assertEqual(resp_socio.status_code, 302)
        self.assertIn(reverse('login_front'), resp_socio.url)
        self.assertEqual(resp_gerente.status_code, 302)
        self.assertIn(reverse('login_front'), resp_gerente.url)

    def test_login_redirige_segun_rol_y_bloquea_acceso_cruzado(self):
        resp = self.client.post(reverse('login_front'), {
            'identificador': '30111222',
            'password': 'Password123',
        })
        self.assertRedirects(resp, reverse('socio_inicio'))

        # Un socio no puede entrar al panel de gerencia
        resp_bloqueado = self.client.get(reverse('gerente_buscar_planes'))
        self.assertRedirects(resp_bloqueado, reverse('socio_inicio'))

    def test_perfil_socio_actualiza_sin_borrar_otros_datos(self):
        self.client.force_login(self.user_socio)
        resp = self.client.post(reverse('socio_perfil'), {
            'accion': 'actualizar_perfil',
            'celular': '1199887766',
            'email': 'socio@test.com',
            'contacto_emergencia_nombre': 'Laura',
            'contacto_emergencia_telefono': '1144556677',
            'ocupacion_o_institucion': 'Estudiante',
        })
        self.assertRedirects(resp, reverse('socio_perfil'))
        self.user_socio.refresh_from_db()
        self.perfil_socio.refresh_from_db()
        self.assertEqual(self.user_socio.celular, '1199887766')
        self.assertEqual(self.user_socio.first_name, 'Juan')
        self.assertEqual(self.perfil_socio.ocupacion_o_institucion, 'Estudiante')

    def test_busqueda_get_con_icontains(self):
        self.client.force_login(self.user_gerente)
        resp = self.client.get(reverse('gerente_buscar_planes'), {'q': 'libre'})
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, 'Gim Libre')
        self.assertNotContains(resp, 'Solo Clases 2x')

    def test_crear_y_actualizar_plan_por_id(self):
        self.client.force_login(self.user_gerente)
        resp_crear = self.client.post(reverse('gerente_crear_plan'), {
            'nombre_plan': 'Plan Verano',
            'precio': '28000.00',
            'duracion_dias': 30,
            'activo': True,
        })
        self.assertRedirects(resp_crear, reverse('gerente_buscar_planes'))
        plan = PlanOperativo.objects.get(nombre_plan='Plan Verano')

        resp_editar = self.client.post(reverse('gerente_actualizar_plan', args=[plan.id]), {
            'nombre_plan': 'Plan Verano',
            'precio': '31000.00',
            'duracion_dias': 30,
            'activo': True,
        })
        self.assertRedirects(resp_editar, reverse('gerente_buscar_planes'))
        plan.refresh_from_db()
        self.assertEqual(plan.precio, Decimal('31000.00'))

    def test_eliminacion_segura_en_dos_pasos(self):
        self.client.force_login(self.user_gerente)
        url = reverse('gerente_eliminar_plan', args=[self.plan_clases.id])

        # Paso 1 (GET): solo muestra confirmación, NO borra
        resp_get = self.client.get(url)
        self.assertEqual(resp_get.status_code, 200)
        self.assertTrue(PlanOperativo.objects.filter(pk=self.plan_clases.id).exists())

        # Paso 2 (POST): confirma y elimina
        resp_post = self.client.post(url)
        self.assertRedirects(resp_post, reverse('gerente_buscar_planes'))
        self.assertFalse(PlanOperativo.objects.filter(pk=self.plan_clases.id).exists())