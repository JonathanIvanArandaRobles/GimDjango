// static/recepcion/js/perfil.js

document.addEventListener('DOMContentLoaded', () => {
  const btnToggle = document.getElementById('btn-toggle-edit');
  const inputCelular = document.getElementById('input-celular');

  if (btnToggle && inputCelular) {
    btnToggle.addEventListener('click', () => {
      inputCelular.focus();
      inputCelular.select();
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      window.cerrarModalLogout();
      window.cerrarModalDetalleActividad();
    }
  });
});

// 1. Guardar cambios de Celular y Email Institucional
window.guardarDatosPersonales = function (e) {
  e.preventDefault();
  const btnSave = document.getElementById('btn-save-personal');
  const feedback = document.getElementById('save-feedback');

  if (btnSave) {
    btnSave.classList.add('scale-95');
    setTimeout(() => btnSave.classList.remove('scale-95'), 150);
  }

  if (feedback) {
    feedback.classList.remove('opacity-0');
    feedback.classList.add('opacity-100');
    setTimeout(() => {
      feedback.classList.remove('opacity-100');
      feedback.classList.add('opacity-0');
    }, 3000);
  }

  window.mostrarToastPerfil('Datos de contacto guardados', 'Se actualizaron tu celular y correo institucional.');
};

// 2. Mostrar / Ocultar Contraseñas y Validación Alfanumérica
window.toggleVisibilidadPass = function (inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;

  const icon = btn.querySelector('.material-symbols-outlined');
  if (input.type === 'password') {
    input.type = 'text';
    if (icon) icon.textContent = 'visibility_off';
  } else {
    input.type = 'password';
    if (icon) icon.textContent = 'visibility';
  }
};

window.validarFortalezaPassword = function () {
  const nueva = document.getElementById('pass-nueva')?.value || '';
  const confirmar = document.getElementById('pass-confirmar')?.value || '';
  const msgEl = document.getElementById('pass-feedback-msg');
  if (!msgEl) return false;

  if (!nueva && !confirmar) {
    msgEl.classList.add('hidden');
    return false;
  }

  msgEl.classList.remove('hidden');
  const tieneAlfanumerico = /[a-zA-Z]/.test(nueva) && /[0-9]/.test(nueva);

  if (nueva.length < 8 || !tieneAlfanumerico) {
    msgEl.textContent = 'La clave debe tener al menos 8 caracteres combinando letras y números.';
    msgEl.className = 'font-label-sm text-[11px] text-error m-0';
    return false;
  }

  if (confirmar && nueva !== confirmar) {
    msgEl.textContent = 'Las contraseñas ingresadas no coinciden.';
    msgEl.className = 'font-label-sm text-[11px] text-error m-0';
    return false;
  }

  msgEl.textContent = '✓ Contraseña segura y coincidente.';
  msgEl.className = 'font-label-sm text-[11px] text-primary font-bold m-0';
  return true;
};

window.actualizarPassword = function (e) {
  e.preventDefault();
  if (!window.validarFortalezaPassword()) {
    window.mostrarToastPerfil('Verificá la contraseña', 'Asegurate de cumplir los requisitos de seguridad.');
    return;
  }

  document.getElementById('pass-nueva').value = '';
  document.getElementById('pass-confirmar').value = '';
  document.getElementById('pass-feedback-msg')?.classList.add('hidden');

  window.mostrarToastPerfil('Contraseña actualizada', 'Tu credencial de acceso a recepción fue renovada con éxito.');
};

// 3. Filtro Interactivo de la Bitácora Individual del Turno
window.toggleBarraFiltroActividad = function () {
  const bar = document.getElementById('activity-filter-bar');
  const btn = document.getElementById('btn-toggle-activity-filter');
  if (!bar) return;

  const isHidden = bar.classList.contains('hidden');
  if (isHidden) {
    bar.classList.remove('hidden');
    bar.classList.add('flex');
    btn?.setAttribute('aria-expanded', 'true');
  } else {
    bar.classList.add('hidden');
    bar.classList.remove('flex');
    btn?.setAttribute('aria-expanded', 'false');
  }
};

window.filtrarBitacoraPerfil = function (category, btn) {
  if (btn) {
    document.querySelectorAll('.act-filter-pill').forEach((p) => {
      p.className = 'act-filter-pill px-3 py-1.5 rounded-lg font-label-sm text-on-surface-variant hover:text-on-surface cursor-pointer';
    });
    btn.className = 'act-filter-pill px-3 py-1.5 rounded-lg font-label-sm bg-surface-container-lowest text-on-surface shadow-sm cursor-pointer';
  }

  let visibles = 0;
  document.querySelectorAll('#activity-timeline-list .activity-row').forEach((row) => {
    const match = category === 'all' || row.getAttribute('data-category') === category;
    row.style.display = match ? '' : 'none';
    if (match) visibles += 1;
  });

  const counter = document.getElementById('activity-total-counter');
  if (counter) {
    counter.textContent = `Total: ${visibles} ${visibles === 1 ? 'registro' : 'registros'}`;
  }
};

// 4. Modal de Detalle de Actividad y Modal de Cierre de Sesión
window.verDetalleActividad = function (hora, accion, ref, detalle, valor) {
  document.getElementById('act-modal-hora').textContent = `${hora} hs`;
  document.getElementById('act-modal-accion').textContent = accion;
  document.getElementById('act-modal-ref').textContent = ref;
  document.getElementById('act-modal-detalle').textContent = detalle;
  document.getElementById('act-modal-valor').textContent = valor;

  document.getElementById('modal-detalle-actividad')?.classList.remove('hidden');
};

window.cerrarModalDetalleActividad = function () {
  document.getElementById('modal-detalle-actividad')?.classList.add('hidden');
};

window.abrirModalLogout = function () {
  document.getElementById('modal-logout')?.classList.remove('hidden');
};

window.cerrarModalLogout = function () {
  document.getElementById('modal-logout')?.classList.add('hidden');
};

window.confirmarLogout = function () {
  window.cerrarModalLogout();
  window.mostrarToastPerfil('Cerrando sesión...', 'Terminal #01 bloqueada de forma segura.');
  // En Django podés redirigir a tu vista de logout:
  // setTimeout(() => { window.location.href = "/logout/"; }, 900);
};

window.mostrarToastPerfil = function (title, msg) {
  const toast = document.getElementById('toast-perfil');
  if (!toast) return;
  document.getElementById('toast-perfil-title').textContent = title;
  document.getElementById('toast-perfil-msg').textContent = msg;
  toast.classList.remove('translate-y-24', 'opacity-0', 'pointer-events-none');
  setTimeout(() => {
    toast.classList.add('translate-y-24', 'opacity-0', 'pointer-events-none');
  }, 3600);
};