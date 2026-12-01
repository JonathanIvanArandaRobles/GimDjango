document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('registroForm');
    if (!form) return;

    const checkUrl = form.dataset.checkUrl;
    const planInicial = form.dataset.planInicial || 'musculacion';
    const planOpInicial = form.dataset.planOpInicial || '';

    const planTabs = document.querySelectorAll('.plan-tab-btn');
    const modalityGrid = document.getElementById('modalityCardsGrid');
    const planLabel = document.getElementById('planSeleccionadoLabel');
    const inputPlanKey = document.getElementById('inputPlanKey');
    const inputPlanOpId = document.getElementById('inputPlanOpId');
    const inputModoPago = document.getElementById('inputModoPago');
    const btnTexto = document.getElementById('btnRegistroTexto');
    const btnIcon = document.querySelector('#btnRegistroSubmit i');

    function renderModalidades(tabBtn, seleccionarId = '') {
        planTabs.forEach(t => t.classList.remove('active'));
        tabBtn.classList.add('active');

        inputPlanKey.value = tabBtn.dataset.planKey;
        planLabel.textContent = `PLAN: ${tabBtn.dataset.planNombre}`;

        const opciones = [
            { id: tabBtn.dataset.mod1Id, titulo: tabBtn.dataset.mod1Titulo, desc: tabBtn.dataset.mod1Desc, precio: tabBtn.dataset.mod1Precio },
            { id: tabBtn.dataset.mod2Id, titulo: tabBtn.dataset.mod2Titulo, desc: tabBtn.dataset.mod2Desc, precio: tabBtn.dataset.mod2Precio }
        ];

        modalityGrid.innerHTML = '';
        let marcado = false;
        opciones.forEach((op, idx) => {
            const esActivo = seleccionarId ? (String(op.id) === String(seleccionarId)) : (idx === 0);
            if (esActivo) marcado = true;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'modality-card-btn' + (esActivo ? ' active' : '');
            btn.innerHTML = `
                <div class="modality-left">
                    <span class="modality-radio"></span>
                    <div>
                        <span class="modality-name">${op.titulo}</span>
                        <span class="modality-desc">${op.desc}</span>
                    </div>
                </div>
                <div class="modality-price-box">
                    <span class="modality-price-amount">$${op.precio}</span>
                    <span class="modality-price-period">/mes</span>
                </div>
            `;
            btn.addEventListener('click', () => {
                modalityGrid.querySelectorAll('.modality-card-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                inputPlanOpId.value = op.id;
                document.getElementById('err_modalidad').textContent = '';
            });
            modalityGrid.appendChild(btn);
            if (esActivo) inputPlanOpId.value = op.id;
        });

        if (!marcado && opciones[0]) {
            modalityGrid.firstChild.classList.add('active');
            inputPlanOpId.value = opciones[0].id;
        }
    }

    planTabs.forEach(tab => tab.addEventListener('click', () => renderModalidades(tab)));
    const initialTab = Array.from(planTabs).find(t => t.dataset.planKey === planInicial) || planTabs[0];
    if (initialTab) renderModalidades(initialTab, planOpInicial);

    // Selector de forma de pago (Bloque 05)
    document.querySelectorAll('.payment-option-card').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('.payment-option-card').forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            const modo = card.dataset.pago;
            inputModoPago.value = modo;
            if (modo === 'mercadopago') {
                btnTexto.textContent = 'CREAR CUENTA Y PAGAR CON MERCADO PAGO';
                if (btnIcon) btnIcon.className = 'bx bx-credit-card';
            } else {
                btnTexto.textContent = 'CREAR CUENTA (ABONAR EN RECEPCIÓN)';
                if (btnIcon) btnIcon.className = 'bx bx-user-plus';
            }
        });
    });

    // Toggle contraseñas
    document.querySelectorAll('.btn-toggle-pass').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = document.getElementById(btn.dataset.target);
            if (!target) return;
            const isPass = target.type === 'password';
            target.type = isPass ? 'text' : 'password';
            btn.innerHTML = isPass ? "<i class='bx bx-hide'></i>" : "<i class='bx bx-show'></i>";
        });
    });

    // Validaciones
    const c = {
        nombre: document.getElementById('reg_nombre'),
        apellido: document.getElementById('reg_apellido'),
        dni: document.getElementById('reg_dni'),
        nacimiento: document.getElementById('reg_nacimiento'),
        calle: document.getElementById('reg_calle'),
        altura: document.getElementById('reg_altura'),
        localidad: document.getElementById('reg_localidad'),
        celular: document.getElementById('reg_celular'),
        email: document.getElementById('reg_mail'),
        emergencia: document.getElementById('reg_emergencia_tel'),
        pass1: document.getElementById('reg_password'),
        pass2: document.getElementById('reg_password2'),
        terminos: document.getElementById('reg_terminos')
    };

    let emailDisponible = true;
    let dniDisponible = true;

    function setEstado(input, errId, msg, tipo = 'error') {
        const fb = document.getElementById(errId);
        if (fb) {
            fb.textContent = msg;
            fb.classList.remove('is-warning', 'is-ok');
            if (tipo === 'warning') fb.classList.add('is-warning');
            if (tipo === 'ok') fb.classList.add('is-ok');
        }
        if (input && input.type !== 'checkbox') {
            input.classList.remove('is-valid', 'is-invalid');
            if (tipo === 'error' && msg) input.classList.add('is-invalid');
            else if (tipo === 'ok' || tipo === 'warning') input.classList.add('is-valid');
        }
    }

    async function comprobar(campo, valor, pillId, input, errId) {
        const pill = document.getElementById(pillId);
        if (!checkUrl || !pill) return true;
        pill.className = 'status-pill checking';
        pill.textContent = 'Comprobando...';
        try {
            const resp = await fetch(`${checkUrl}?${campo}=${encodeURIComponent(valor)}`);
            const data = await resp.json();
            if (data.existe) {
                pill.className = 'status-pill error';
                pill.textContent = campo === 'email' ? 'Email en uso' : 'DNI en uso';
                setEstado(input, errId, `Este ${campo === 'email' ? 'correo' : 'DNI'} ya pertenece a una cuenta.`, 'error');
                return false;
            }
            pill.className = 'status-pill ok';
            pill.textContent = 'Disponible';
            setEstado(input, errId, '', 'ok');
            return true;
        } catch {
            pill.className = 'status-pill';
            return true;
        }
    }

    let emailTimer, dniTimer;
    c.email.addEventListener('input', () => {
        clearTimeout(emailTimer);
        const val = c.email.value.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) {
            document.getElementById('emailStatusPill').className = 'status-pill';
            setEstado(c.email, 'err_mail', 'Ingresá un correo válido.', 'error');
            emailDisponible = false;
            return;
        }
        emailTimer = setTimeout(async () => {
            emailDisponible = await comprobar('email', val, 'emailStatusPill', c.email, 'err_mail');
        }, 400);
    });

    c.dni.addEventListener('input', () => {
        c.dni.value = c.dni.value.replace(/\D/g, '').slice(0, 8);
        clearTimeout(dniTimer);
        if (c.dni.value.length < 7) {
            document.getElementById('dniStatusPill').className = 'status-pill';
            setEstado(c.dni, 'err_dni', 'El DNI debe tener 7 u 8 números.', 'error');
            dniDisponible = false;
            return;
        }
        dniTimer = setTimeout(async () => {
            dniDisponible = await comprobar('dni', c.dni.value, 'dniStatusPill', c.dni, 'err_dni');
        }, 400);
    });

    function validarEdad() {
        if (!c.nacimiento.value) { setEstado(c.nacimiento, 'err_nacimiento', 'Ingresá tu fecha de nacimiento.'); return false; }
        const hoy = new Date(), nac = new Date(c.nacimiento.value + 'T00:00:00');
        let edad = hoy.getFullYear() - nac.getFullYear();
        if (hoy.getMonth() < nac.getMonth() || (hoy.getMonth() === nac.getMonth() && hoy.getDate() < nac.getDate())) edad--;
        if (edad < 14 || edad > 100) { setEstado(c.nacimiento, 'err_nacimiento', 'La edad mínima es de 14 años.'); return false; }
        if (edad < 18) { setEstado(c.nacimiento, 'err_nacimiento', 'Menor de 18 años: requerirá firma de tutor en recepción.', 'warning'); return true; }
        setEstado(c.nacimiento, 'err_nacimiento', '', 'ok');
        return true;
    }

    const strengthFill = document.getElementById('strengthBarFill');
    function setRule(id, ok) {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.toggle('valid', ok);
        const i = el.querySelector('i');
        if (i) i.className = ok ? 'bx bxs-check-circle' : 'bx bx-circle';
    }

    function validarPasswords() {
        const p1 = c.pass1.value, p2 = c.pass2.value;
        const len = p1.length >= 8, cs = /[a-z]/.test(p1) && /[A-Z]/.test(p1), num = /\d/.test(p1), eq = p1.length > 0 && p1 === p2;
        setRule('rule_length', len); setRule('rule_case', cs); setRule('rule_number', num); setRule('rule_match', eq);
        const score = [len, cs, num, eq].filter(Boolean).length;
        strengthFill.style.width = `${score * 25}%`;
        strengthFill.style.backgroundColor = ['#ff5c5c', '#ff5c5c', '#f59e0b', '#00D2FF', '#A0F03C'][score];
        const ok1 = len && cs && num;
        setEstado(c.pass1, 'err_password', ok1 ? '' : 'Cumplí los requisitos de seguridad.', ok1 ? 'ok' : 'error');
        if (p2.length > 0) setEstado(c.pass2, 'err_password2', eq ? '' : 'Las contraseñas no coinciden.', eq ? 'ok' : 'error');
        return ok1 && eq;
    }

    c.nacimiento.addEventListener('change', validarEdad);
    c.pass1.addEventListener('input', validarPasswords);
    c.pass2.addEventListener('input', validarPasswords);

    form.addEventListener('submit', (e) => {
        const okNom = /^[a-zA-ZÁÉÍÓÚáéíóúÑñÜü\s]{2,40}$/.test(c.nombre.value.trim());
        setEstado(c.nombre, 'err_nombre', okNom ? '' : 'Ingresá tu nombre.', okNom ? 'ok' : 'error');
        const okApe = /^[a-zA-ZÁÉÍÓÚáéíóúÑñÜü\s]{2,40}$/.test(c.apellido.value.trim());
        setEstado(c.apellido, 'err_apellido', okApe ? '' : 'Ingresá tu apellido.', okApe ? 'ok' : 'error');
        const okDni = /^\d{7,8}$/.test(c.dni.value);
        if (!okDni) setEstado(c.dni, 'err_dni', 'El DNI debe tener 7 u 8 números.');
        const okEdad = validarEdad();
        const okCalle = c.calle.value.trim().length >= 2;
        setEstado(c.calle, 'err_calle', okCalle ? '' : 'Ingresá la calle.', okCalle ? 'ok' : 'error');
        const okAltura = c.altura.value.trim().length >= 1;
        setEstado(c.altura, 'err_altura', okAltura ? '' : 'Ingresá el número.', okAltura ? 'ok' : 'error');
        const okLoc = c.localidad.value !== '';
        setEstado(c.localidad, 'err_localidad', okLoc ? '' : 'Seleccioná una localidad.', okLoc ? 'ok' : 'error');
        const okCel = c.celular.value.replace(/\D/g, '').length >= 10;
        setEstado(c.celular, 'err_celular', okCel ? '' : 'Ingresá al menos 10 dígitos.', okCel ? 'ok' : 'error');
        const okEmer = c.emergencia.value.replace(/\D/g, '').length >= 8;
        setEstado(c.emergencia, 'err_emergencia_tel', okEmer ? '' : 'Ingresá un teléfono de emergencia válido.', okEmer ? 'ok' : 'error');
        const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email.value.trim());
        if (!okEmail) setEstado(c.email, 'err_mail', 'Ingresá un correo válido.');
        const okPass = validarPasswords();
        const okPlan = Boolean(inputPlanOpId.value);
        const okTerms = c.terminos.checked;
        setEstado(c.terminos, 'err_terminos', okTerms ? '' : 'Debés aceptar los términos.', okTerms ? 'ok' : 'error');

        if (!(okNom && okApe && okDni && dniDisponible && okEdad && okCalle && okAltura && okLoc && okCel && okEmer && okEmail && emailDisponible && okPass && okPlan && okTerms)) {
            e.preventDefault();
            const firstErr = form.querySelector('.is-invalid');
            if (firstErr) firstErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    });
});