"""
Comando: python manage.py create_demo_users
Crea 10 usuarios de demostración con datos realistas de la ECCI.
"""
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from api.models import UserProfile, CoinTransaction

DEMO_USERS = [
    dict(email='juan.garcia@ecci.edu.co',      carrera='Ingeniería de Sistemas y Telecomunicaciones', facultad='Ingeniería',          semestre=5, edad=21, genero='Masculino',        bio='Apasionado por el desarrollo web y la IA. Busco con quién estudiar y compartir proyectos.'),
    dict(email='maria.lopez@ecci.edu.co',       carrera='Administración de Empresas',                  facultad='Ciencias Económicas', semestre=3, edad=20, genero='Femenino',         bio='Me gusta el emprendimiento y la música. Siempre lista para un buen café de campus.'),
    dict(email='carlos.torres@ecci.edu.co',     carrera='Ingeniería Industrial',                       facultad='Ingeniería',          semestre=7, edad=23, genero='Masculino',        bio='Gamer, cinéfilo y estudiante de sistemas. Fanático del fútbol y los memes.'),
    dict(email='sofia.martinez@ecci.edu.co',    carrera='Contaduría Pública',                          facultad='Ciencias Económicas', semestre=4, edad=21, genero='Femenino',         bio='Organizada, creativa y muy cafeinada. Me encanta la fotografía y los viajes.'),
    dict(email='andres.ramirez@ecci.edu.co',    carrera='Ingeniería Electrónica',                      facultad='Ingeniería',          semestre=6, edad=22, genero='Masculino',        bio='Entusiasta de la robótica y el hardware. Si puedes soldar, somos amigos.'),
    dict(email='valentina.cruz@ecci.edu.co',    carrera='Ingeniería de Sistemas y Telecomunicaciones', facultad='Ingeniería',          semestre=2, edad=19, genero='Femenino',         bio='Primera semana en la ECCI y ya sobreviviendo. Amante de los gatos y Python.'),
    dict(email='daniel.vargas@ecci.edu.co',     carrera='Tecnología en Sistematización de Datos',      facultad='Ingeniería',          semestre=4, edad=20, genero='No binario',       bio='Dev frontend, amo el diseño UI y la música indie. Siempre con audífonos.'),
    dict(email='isabella.perez@ecci.edu.co',    carrera='Ingeniería Industrial',                       facultad='Ingeniería',          semestre=8, edad=24, genero='Femenino',         bio='Casi egresada. Busco hacer networking y conocer gente interesante de la U.'),
    dict(email='santiago.gomez@ecci.edu.co',    carrera='Administración de Empresas',                  facultad='Ciencias Económicas', semestre=5, edad=22, genero='Masculino',        bio='Emprendedor serial. Tengo una tienda online y sueño con mi propia startup.'),
    dict(email='camila.herrera@ecci.edu.co',    carrera='Ingeniería Mecatrónica',                      facultad='Ingeniería',          semestre=3, edad=20, genero='Femenino',         bio='Apasionada por los robots y la automatización. También soy muy buena cocinando.'),
]

class Command(BaseCommand):
    help = 'Crea 10 usuarios de demostración para Sparky'

    def handle(self, *args, **options):
        created = 0
        for data in DEMO_USERS:
            email = data['email']
            if User.objects.filter(email=email).exists():
                self.stdout.write(f'  ⏭  Ya existe: {email}')
                continue

            nombre = ' '.join(w.capitalize() for w in email.split('@')[0].split('.'))
            user   = User.objects.create_user(username=email, email=email, password='ecci1234')
            profile = UserProfile.objects.create(
                user     = user,
                nombre   = nombre,
                carrera  = data['carrera'],
                facultad = data['facultad'],
                semestre = data['semestre'],
                edad     = data['edad'],
                genero   = data['genero'],
                bio      = data['bio'],
                coins    = 20,
            )
            CoinTransaction.objects.create(user=user, amount=20, reason='welcome_bonus')
            created += 1
            self.stdout.write(self.style.SUCCESS(f'  ✅  Creado: {nombre} ({email})'))

        self.stdout.write(self.style.SUCCESS(f'\n🎓 {created} usuarios de demo creados. Contraseña: ecci1234'))
