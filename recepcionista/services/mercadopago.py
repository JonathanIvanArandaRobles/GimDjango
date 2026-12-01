# recepcionista/services/mercadopago.py
import os
import requests
from django.conf import settings


def _get_mp_config():
    token = (getattr(settings, "MP_ACCESS_TOKEN", None) or os.getenv("MP_ACCESS_TOKEN") or "").strip()
    user_id = str(getattr(settings, "MP_USER_ID", None) or os.getenv("MP_USER_ID") or "").strip()
    pos_id = (
        getattr(settings, "MP_EXTERNAL_POS_ID", None)
        or os.getenv("MP_EXTERNAL_POS_ID")
        or "CAJARECEPCION01"
    ).strip()
    public_base = (
        getattr(settings, "PUBLIC_BASE_URL", None)
        or os.getenv("PUBLIC_BASE_URL")
        or ""
    ).strip().rstrip("/")
    return token, user_id, pos_id, public_base


def _headers(token):
    return {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }


def crear_qr_dinamico(amount, title, description, external_reference, notification_path):
    """
    Crea una orden presencial con QR dinámico en la caja configurada en Mercado Pago.
    Devuelve (ok: bool, payload: dict, status_code: int).
    """
    token, user_id, pos_id, public_base = _get_mp_config()
    if not token or not user_id or not public_base:
        return (
            False,
            {"message": "Faltan variables en .env (MP_ACCESS_TOKEN, MP_USER_ID o PUBLIC_BASE_URL)."},
            500,
        )

    notification_url = f"{public_base}{notification_path}"
    url = (
        f"https://api.mercadopago.com/instore/orders/qr/seller/"
        f"collectors/{user_id}/pos/{pos_id}/qrs"
    )
    amount_float = round(float(amount), 2)
    title_clean = (title or "Membresia Oeste Fitness")[:100]
    desc_clean = (description or "Pago de membresia")[:200]

    payload = {
        "external_reference": external_reference,
        "title": title_clean,
        "description": desc_clean,
        "notification_url": notification_url,
        "total_amount": amount_float,
        "items": [
            {
                "sku_number": "MEMBRESIA-OF",
                "category": "services",
                "title": title_clean,
                "description": desc_clean,
                "unit_price": amount_float,
                "quantity": 1,
                "unit_measure": "unit",
                "total_amount": amount_float,
            }
        ],
    }

    try:
        resp = requests.post(url, headers=_headers(token), json=payload, timeout=15)
        body = resp.json()
    except requests.RequestException as exc:
        return False, {"message": f"Error de conexión con Mercado Pago: {exc}"}, 502
    except ValueError:
        return False, {"message": "Respuesta inválida de Mercado Pago."}, 502

    if resp.status_code not in (200, 201):
        return False, body, resp.status_code

    return (
        True,
        {
            "qr_data": body.get("qr_data"),
            "in_store_order_id": body.get("in_store_order_id"),
            "external_reference": external_reference,
        },
        200,
    )


def consultar_estado_webhook(topic, resource_id, resource_url=""):
    """
    Consulta la API oficial de Mercado Pago para verificar el estado real del pago.
    Devuelve (approved: bool, external_reference: str | None, mp_payment_id: str | None).
    """
    token, _, _, _ = _get_mp_config()
    if not token:
        return False, None, None

    headers = _headers(token)

    try:
        if topic == "merchant_order" or "merchant_orders" in (resource_url or ""):
            order_url = (
                resource_url
                if (resource_url or "").startswith("http")
                else f"https://api.mercadopago.com/merchant_orders/{resource_id}"
            )
            r = requests.get(order_url, headers=headers, timeout=15)
            if not r.ok:
                return False, None, None
            order = r.json()
            ext_ref = order.get("external_reference")
            approved_payments = [
                p for p in (order.get("payments") or []) if p.get("status") == "approved"
            ]
            if order.get("order_status") == "paid" or approved_payments:
                mp_id = str(approved_payments[0]["id"]) if approved_payments else str(order.get("id"))
                return True, ext_ref, mp_id
            return False, ext_ref, None

        if topic == "payment" and resource_id:
            r = requests.get(
                f"https://api.mercadopago.com/v1/payments/{resource_id}",
                headers=headers,
                timeout=15,
            )
            if not r.ok:
                return False, None, None
            pay = r.json()
            ext_ref = pay.get("external_reference")
            if pay.get("status") == "approved":
                return True, ext_ref, str(pay.get("id"))
            return False, ext_ref, None
    except requests.RequestException:
        return False, None, None

    return False, None, None












def crear_preferencia_web(amount, title, description, external_reference, notification_path, back_urls, payer_email="", payer_name=""):
    """
    Crea una preferencia de Mercado Pago Checkout Pro para altas online desde la web.
    Devuelve (ok: bool, payload: dict, status_code: int).
    """
    token, _, _, public_base = _get_mp_config()
    if not token or not public_base:
        return (
            False,
            {"message": "Faltan variables en .env (MP_ACCESS_TOKEN o PUBLIC_BASE_URL)."},
            500,
        )

    amount_float = round(float(amount), 2)
    payload = {
        "external_reference": external_reference,
        "notification_url": f"{public_base}{notification_path}",
        "back_urls": back_urls,
        "auto_return": "approved",
        "items": [
            {
                "id": "MEMBRESIA-WEB",
                "title": (title or "Membresía Oeste Fitness Club")[:100],
                "description": (description or "Alta online Oeste Fitness Club")[:200],
                "quantity": 1,
                "currency_id": "ARS",
                "unit_price": amount_float,
            }
        ],
        "payer": {
            "name": (payer_name or "")[:80],
            "email": (payer_email or "")[:100],
        },
    }

    try:
        resp = requests.post(
            "https://api.mercadopago.com/checkout/preferences",
            headers=_headers(token),
            json=payload,
            timeout=15,
        )
        body = resp.json()
    except requests.RequestException as exc:
        return False, {"message": f"Error de conexión con Mercado Pago: {exc}"}, 502
    except ValueError:
        return False, {"message": "Respuesta inválida de Mercado Pago."}, 502

    if resp.status_code not in (200, 201):
        return False, body, resp.status_code

    return (
        True,
        {
            "preference_id": body.get("id"),
            "init_point": body.get("init_point"),
            "sandbox_init_point": body.get("sandbox_init_point"),
            "external_reference": external_reference,
        },
        200,
    )