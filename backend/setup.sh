#!/bin/bash
# setup.sh — Instala dependencias Django y aplica migraciones
set -e

cd "$(dirname "$0")"

echo "==> Creando entorno virtual..."
python3 -m venv venv

echo "==> Activando entorno virtual..."
source venv/bin/activate

echo "==> Instalando dependencias..."
pip install --upgrade pip
pip install -r requirements.txt

echo "==> Aplicando migraciones..."
python manage.py makemigrations api
python manage.py migrate

echo "==> Creando superusuario (opcional — presiona CTRL+C para saltar)"
python manage.py createsuperuser --username=admin --email=admin@ecci.edu.co || true

echo ""
echo "✅ Backend listo. Para iniciarlo:"
echo "   source venv/bin/activate"
echo "   python manage.py runserver"
