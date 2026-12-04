import requests
from django.conf import settings


def enviar_correo_brevo(asunto, contenido_html, destinatario, reply_to=None):
    """Envía correos HTML vía API HTTP v3 de Brevo (compatible con PythonAnywhere Free)."""
    api_key = getattr(settings, 'BREVO_API_KEY', '')
    remitente = getattr(settings, 'DEFAULT_FROM_EMAIL', '')
    if not api_key or not remitente or not destinatario:
        return False

    url = "https://api.brevo.com/v3/smtp/email"
    payload = {
        "sender": {
            "email": remitente,
            "name": "Oeste Fitness Club",
        },
        "to": [{"email": destinatario}],
        "subject": asunto,
        "htmlContent": contenido_html,
    }
    if reply_to:
        payload["replyTo"] = {"email": reply_to}

    headers = {
        "accept": "application/json",
        "api-key": api_key,
        "content-type": "application/json",
    }

    try:
        response = requests.post(url, json=payload, headers=headers, timeout=15)
        if response.status_code in (200, 201):
            return True
        print(f"Error al enviar correo por API Brevo ({response.status_code}): {response.text}")
        return False
    except Exception as exc:
        print(f"Excepción de red al conectar con Brevo: {exc}")
        return False