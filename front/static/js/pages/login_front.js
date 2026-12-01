document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');
    if (!form) return;

    const inputId = document.getElementById('login_identificador');
    const inputPass = document.getElementById('login_password');
    const hpField = document.getElementById('hp_website');
    const idIcon = document.getElementById('identificadorIcon');
    const idBadge = document.getElementById('identificadorTipo');
    const capsWarning = document.getElementById('capsWarning');
    const checkRemember = document.getElementById('login_recordarme');
    const sharedHint = document.getElementById('sharedDeviceHint');
    const btnSubmit = document.getElementById('btnLoginSubmit');

    const alertBox = document.getElementById('loginAlert');
    const alertIcon = document.getElementById('loginAlertIcon');
    const alertText = document.getElementById('loginAlertText');

    const mathBox = document.getElementById('mathChallengeBox');
    const mathLabel = document.getElementById('mathQuestionLabel');
    const mathInput = document.getElementById('mathAnswer');
    const errMath = document.getElementById('err_math');

    const STORAGE_ATTEMPTS = 'oeste_login_attempts';
    const STORAGE_LOCK_UNTIL = 'oeste_login_lock_until';
    const MAX_ATTEMPTS = 4;
    const LOCK_SECONDS = 30;
    let expectedMath = null;

    function mostrarAlerta(mensaje, tipo = 'error') {
        alertBox.className = `auth-alert visible ${tipo === 'warning' ? 'auth-alert-warning' : 'auth-alert-error'}`;
        alertIcon.className = tipo === 'warning' ? 'bx bx-error' : 'bx bx-error-circle';
        alertText.textContent = mensaje;
    }

    // Auto-detección: DNI / Email / Usuario (empleados y dueño)
    inputId.addEventListener('input', () => {
        const val = inputId.value.trim();
        document.getElementById('err_login_id').textContent = '';
        inputId.classList.remove('is-invalid');
        if (!val) {
            idIcon.className = 'bx bx-user input-leading-icon';
            idBadge.className = 'status-pill';
            return;
        }
        if (/^\d+$/.test(val)) {
            idIcon.className = 'bx bx-id-card input-leading-icon';
            idBadge.className = 'status-pill info';
            idBadge.textContent = 'DNI';
        } else if (val.includes('@')) {
            idIcon.className = 'bx bx-envelope input-leading-icon';
            idBadge.className = 'status-pill info';
            idBadge.textContent = 'Email';
        } else {
            idIcon.className = 'bx bx-user-circle input-leading-icon';
            idBadge.className = 'status-pill info';
            idBadge.textContent = 'Usuario';
        }
    });

    // Toggle contraseña y Bloq Mayús
    document.querySelectorAll('.btn-toggle-pass').forEach(btn => {
        btn.addEventListener('click', () => {
            const t = document.getElementById(btn.dataset.target);
            if (!t) return;
            const isPass = t.type === 'password';
            t.type = isPass ? 'text' : 'password';
            btn.innerHTML = isPass ? "<i class='bx bx-hide'></i>" : "<i class='bx bx-show'></i>";
        });
    });

    const checkCaps = (e) => {
        if (e.getModifierState) capsWarning.classList.toggle('visible', e.getModifierState('CapsLock'));
    };
    inputPass.addEventListener('keyup', checkCaps);
    inputPass.addEventListener('keydown', checkCaps);

    if (checkRemember && sharedHint) {
        checkRemember.addEventListener('change', () => {
            sharedHint.hidden = !checkRemember.checked;
        });
    }

    // Desafío anti-bot y bloqueo temporal
    function generarDesafio() {
        const a = Math.floor(Math.random() * 8) + 2;
        const b = Math.floor(Math.random() * 8) + 1;
        expectedMath = a + b;
        mathLabel.textContent = `Verificación de seguridad: ¿Cuánto es ${a} + ${b}?`;
        mathInput.value = '';
        mathBox.hidden = false;
    }

    function aplicarBloqueo() {
        const lockUntil = parseInt(sessionStorage.getItem(STORAGE_LOCK_UNTIL) || '0', 10);
        const restante = Math.ceil((lockUntil - Date.now()) / 1000);
        if (restante <= 0) return false;

        inputId.disabled = true;
        inputPass.disabled = true;
        btnSubmit.disabled = true;
        mostrarAlerta(`Demasiados intentos fallidos. Esperá ${restante}s para volver a intentar.`, 'warning');

        const timer = setInterval(() => {
            const segs = Math.ceil((lockUntil - Date.now()) / 1000);
            if (segs <= 0) {
                clearInterval(timer);
                sessionStorage.removeItem(STORAGE_LOCK_UNTIL);
                sessionStorage.setItem(STORAGE_ATTEMPTS, '0');
                inputId.disabled = false;
                inputPass.disabled = false;
                btnSubmit.disabled = false;
                btnSubmit.innerHTML = "<i class='bx bx-log-in-circle'></i> INGRESAR";
                alertBox.classList.remove('visible');
            } else {
                btnSubmit.textContent = `BLOQUEADO (${segs}s)`;
                alertText.textContent = `Demasiados intentos fallidos. Esperá ${segs}s para volver a intentar.`;
            }
        }, 1000);
        return true;
    }

    if (alertBox.dataset.serverError && alertBox.dataset.serverType !== 'warning') {
        const intentos = parseInt(sessionStorage.getItem(STORAGE_ATTEMPTS) || '0', 10) + 1;
        sessionStorage.setItem(STORAGE_ATTEMPTS, String(intentos));
        if (intentos >= MAX_ATTEMPTS) {
            sessionStorage.setItem(STORAGE_LOCK_UNTIL, String(Date.now() + LOCK_SECONDS * 1000));
        }
    }

    if (!aplicarBloqueo()) {
        if (parseInt(sessionStorage.getItem(STORAGE_ATTEMPTS) || '0', 10) >= 2) generarDesafio();
    }

    const patronSospechoso = /(<script|javascript:|onerror=|onload=|'\s*or\s*'|"\s*or\s*"|--\s|;\s*drop\s)/i;

    form.addEventListener('submit', (e) => {
        if (aplicarBloqueo() || (hpField && hpField.value.trim() !== '')) {
            e.preventDefault();
            return;
        }
        const idVal = inputId.value.trim();
        const passVal = inputPass.value;

        if (patronSospechoso.test(idVal) || patronSospechoso.test(passVal)) {
            e.preventDefault();
            mostrarAlerta('Se detectaron caracteres no permitidos en el formulario.', 'error');
            return;
        }

        let valido = true;
        if (idVal.length < 3) {
            document.getElementById('err_login_id').textContent = 'Ingresá tu usuario, Email o DNI.';
            inputId.classList.add('is-invalid');
            valido = false;
        }
        if (passVal.length < 4) {
            document.getElementById('err_login_pass').textContent = 'Ingresá tu contraseña.';
            inputPass.classList.add('is-invalid');
            valido = false;
        } else {
            document.getElementById('err_login_pass').textContent = '';
            inputPass.classList.remove('is-invalid');
        }
        if (!mathBox.hidden && parseInt(mathInput.value, 10) !== expectedMath) {
            errMath.textContent = 'Resultado incorrecto. Intentá nuevamente.';
            generarDesafio();
            valido = false;
        }
        if (!valido) e.preventDefault();
    });

    // Modal de Recuperación de Contraseña
    const forgotModal = document.getElementById('forgotModal');
    const btnOpenForgot = document.getElementById('btnOpenForgot');
    const btnCloseForgot = document.getElementById('closeForgotModal');
    const forgotForm = document.getElementById('forgotForm');

    if (btnOpenForgot && forgotModal) {
        btnOpenForgot.addEventListener('click', () => {
            if (inputId.value.includes('@')) document.getElementById('forgot_email').value = inputId.value.trim();
            document.getElementById('fb_forgot').textContent = '';
            forgotModal.classList.add('active');
            forgotModal.setAttribute('aria-hidden', 'false');
        });
        const cerrar = () => {
            forgotModal.classList.remove('active');
            forgotModal.setAttribute('aria-hidden', 'true');
        };
        if (btnCloseForgot) btnCloseForgot.addEventListener('click', cerrar);
        forgotModal.addEventListener('click', (e) => { if (e.target === forgotModal) cerrar(); });

        if (forgotForm) {
            forgotForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const fb = document.getElementById('fb_forgot');
                const btn = document.getElementById('btnForgotSubmit');
                btn.disabled = true;
                try {
                    const resp = await fetch(forgotForm.dataset.resetUrl, {
                        method: 'POST',
                        body: new FormData(forgotForm),
                    });
                    const data = await resp.json();
                    fb.textContent = data.mensaje || data.error;
                    fb.className = data.ok ? 'field-feedback is-ok' : 'field-feedback';
                } catch {
                    fb.textContent = 'No se pudo procesar la solicitud. Intentá de nuevo.';
                    fb.className = 'field-feedback';
                } finally {
                    btn.disabled = false;
                }
            });
        }
    }
});