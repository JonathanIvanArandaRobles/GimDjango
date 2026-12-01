// static/recepcion/js/caja.js

let fondoInicial = 30000;
let cobradoEfectivo = 128500;
let totalEgresos = 5000;
let cantidadValesEgreso = 1;
let esperadoActual = fondoInicial + cobradoEfectivo - totalEgresos; // $153.500 inicial

document.addEventListener('DOMContentLoaded', () => {
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      window.cerrarModalEgreso();
      window.cerrarContadorBilletes();
      window.cerrarModalActaCierre();
    }
  });
});

// 1. Navegación rápida y apertura de modales
window.irAFormularioArqueo = function () {
  const input = document.getElementById('arqueo-input');
  if (input) {
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      input.focus();
      input.select();
    }, 300);
  }
};

window.abrirModalEgreso = function () {
  document.getElementById('modal-egreso')?.classList.remove('hidden');
};

window.cerrarModalEgreso = function () {
  document.getElementById('modal-egreso')?.classList.add('hidden');
};

// 2. Registrar Nuevo Egreso Autorizado en Vivo
window.registrarNuevoEgreso = function (e) {
  e.preventDefault();

  const importeInput = document.getElementById('egreso-importe');
  const conceptoInput = document.getElementById('egreso-concepto');
  const valeInput = document.getElementById('egreso-vale');
  const supervisorSelect = document.getElementById('egreso-supervisor');

  const monto = parseFloat(importeInput?.value) || 0;
  const concepto = conceptoInput?.value.trim() || 'Gasto operativo';
  const vale = valeInput?.value.trim() || 'Vale S/N';
  const supervisor = supervisorSelect?.value || 'Admin';

  if (monto <= 0) return;

  // Actualizar estado financiero
  totalEgresos += monto;
  cantidadValesEgreso += 1;
  esperadoActual = fondoInicial + cobradoEfectivo - totalEgresos;

  // Actualizar KPIs superiores y desglose de arqueo
  document.getElementById('kpi-egresos-total').textContent = `-$${totalEgresos.toLocaleString('es-AR')}`;
  document.getElementById('kpi-egresos-count').textContent = `${cantidadValesEgreso} Vales con firma digital`;
  document.getElementById('kpi-fisico-esperado').textContent = `$${esperadoActual.toLocaleString('es-AR')}`;
  document.getElementById('arqueo-desglose-egresos').textContent = `-$${totalEgresos.toLocaleString('es-AR')}`;
  document.getElementById('arqueo-desglose-esperado').textContent = `$${esperadoActual.toLocaleString('es-AR')}`;

  // Insertar fila en la tabla de Movimientos del Turno
  const tbody = document.getElementById('tbody-movimientos-caja');
  const ahora = new Date();
  const horaStr = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;

  if (tbody) {
    const tr = document.createElement('tr');
    tr.className = 'row-item bg-error-container/20 hover:bg-error-container/40 transition-colors';
    tr.setAttribute('data-type', 'egreso');
    tr.innerHTML = `
      <td class="py-3.5 px-space-md font-label-md text-label-md font-bold text-error">
        <time datetime="${horaStr}">${horaStr}</time>
      </td>
      <td class="py-3.5 px-space-md">
        <div class="flex flex-col">
          <span class="font-semibold text-error">Egreso Autorizado: ${concepto}</span>
          <span class="font-body-sm text-body-sm text-on-surface-variant">Comprobante: ${vale} · Aut: ${supervisor}</span>
        </div>
      </td>
      <td class="py-3.5 px-space-md">
        <span class="inline-flex items-center gap-1 font-label-sm text-label-sm text-error font-semibold bg-error/10 px-2 py-0.5 rounded">
          <span class="material-symbols-outlined text-[14px]" aria-hidden="true">arrow_outward</span> Egreso Efvo.
        </span>
      </td>
      <td class="py-3.5 px-space-md text-right font-headline-sm text-headline-sm font-bold text-error">
        -$${monto.toLocaleString('es-AR')}
      </td>
      <td class="py-3.5 px-space-md font-label-sm text-label-sm text-on-surface-variant">
        María González
      </td>
      <td class="py-3.5 px-space-md text-center">
        <span class="inline-flex items-center gap-1 bg-surface-container text-on-surface-variant px-2 py-0.5 rounded-full font-label-sm text-label-sm font-semibold">
          <span class="material-symbols-outlined text-[14px] text-primary" aria-hidden="true">verified_user</span> Firmado Admin
        </span>
      </td>
    `;
    tbody.prepend(tr);
  }

  // Actualizar contador de movimientos y recalcular diferencia de arqueo
  const totalRows = document.querySelectorAll('#movimientos-table tbody tr.row-item').length;
  const countAllEl = document.getElementById('count-mov-all');
  if (countAllEl) countAllEl.textContent = totalRows;

  document.getElementById('form-egreso-caja')?.reset();
  window.cerrarModalEgreso();
  window.calculateDifference();
  window.mostrarToastCaja('Egreso registrado', `Se descontaron $${monto.toLocaleString('es-AR')} del efectivo esperado en cajón.`);
};

// 3. Lógica de Cálculo y Cuadre Interactivo de Arqueo
window.setRecuento = function (val) {
  const input = document.getElementById('arqueo-input');
  if (input) {
    input.value = val;
    window.calculateDifference();
  }
};

window.setRecuentoEsperado = function () {
  window.setRecuento(esperadoActual);
};

window.setRecuentoFaltante = function () {
  window.setRecuento(esperadoActual - 2000);
};

window.calculateDifference = function () {
  const input = document.getElementById('arqueo-input');
  if (!input) return;

  const valor = parseFloat(input.value) || 0;
  const diff = valor - esperadoActual;

  const diffBadge = document.getElementById('diff-badge');
  const diffMsg = document.getElementById('diff-msg');
  const motivoBox = document.getElementById('motivo-box');
  const boxCuadre = document.getElementById('box-cuadre');

  if (!diffBadge || !diffMsg || !motivoBox || !boxCuadre) return;

  if (diff === 0) {
    boxCuadre.className = 'p-space-md rounded-xl bg-primary/10 mb-space-md transition-all';
    diffBadge.className = 'font-headline-sm text-headline-sm font-black text-primary';
    diffBadge.textContent = 'Diferencia: $0';
    diffMsg.className = 'font-body-sm text-body-sm text-primary font-medium mt-1 flex items-center gap-1 m-0';
    diffMsg.innerHTML =
      '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">task_alt</span> Cuadre perfecto. Los valores coinciden exactamente.';
    motivoBox.classList.add('hidden');
  } else if (diff < 0) {
    boxCuadre.className = 'p-space-md rounded-xl bg-error-container/40 mb-space-md transition-all';
    diffBadge.className = 'font-headline-sm text-headline-sm font-black text-error';
    diffBadge.textContent = 'Faltante: -$' + Math.abs(diff).toLocaleString('es-AR');
    diffMsg.className = 'font-body-sm text-body-sm text-error font-medium mt-1 flex items-center gap-1 m-0';
    diffMsg.innerHTML =
      '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">warning</span> Faltante de dinero detectado en la conciliación física.';
    motivoBox.classList.remove('hidden');
  } else {
    boxCuadre.className = 'p-space-md rounded-xl bg-secondary-fixed mb-space-md transition-all';
    diffBadge.className = 'font-headline-sm text-headline-sm font-black text-secondary';
    diffBadge.textContent = 'Sobrante: +$' + diff.toLocaleString('es-AR');
    diffMsg.className = 'font-body-sm text-body-sm text-secondary font-medium mt-1 flex items-center gap-1 m-0';
    diffMsg.innerHTML =
      '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">info</span> Se detectó dinero sobrante por encima del sistema.';
    motivoBox.classList.remove('hidden');
  }
};

// 4. Calculadora de Billetes por Denominación
window.abrirContadorBilletes = function () {
  window.recalcularTotalBilletes();
  document.getElementById('modal-contador-billetes')?.classList.remove('hidden');
};

window.cerrarContadorBilletes = function () {
  document.getElementById('modal-contador-billetes')?.classList.add('hidden');
};

window.recalcularTotalBilletes = function () {
  let suma = 0;
  document.querySelectorAll('.bill-input').forEach((inp) => {
    const denom = parseInt(inp.getAttribute('data-denom'), 10) || 0;
    const cant = Math.max(0, parseInt(inp.value, 10) || 0);
    const sub = denom * cant;
    suma += sub;
    const subEl = document.getElementById(`sub-${denom}`);
    if (subEl) subEl.textContent = `$ ${sub.toLocaleString('es-AR')}`;
  });
  const totalOut = document.getElementById('total-billetes-calculado');
  if (totalOut) totalOut.textContent = `$ ${suma.toLocaleString('es-AR')}`;
  return suma;
};

window.aplicarTotalBilletesAlArqueo = function () {
  const suma = window.recalcularTotalBilletes();
  window.setRecuento(suma);
  window.cerrarContadorBilletes();
  window.mostrarToastCaja('Recuento aplicado', `Se trasladaron $${suma.toLocaleString('es-AR')} al arqueo de cierre.`);
};

// 5. Filtros y Buscador de la Bitácora
window.filterTable = function (type, btn) {
  const buttons = document.querySelectorAll('.filter-btn');
  buttons.forEach((b) => {
    b.className =
      'filter-btn px-3 py-1.5 rounded-lg font-label-md text-label-md font-medium text-outline hover:text-on-surface cursor-pointer transition-all';
    b.setAttribute('aria-pressed', 'false');
  });
  if (btn) {
    btn.className =
      'filter-btn px-3 py-1.5 rounded-lg font-label-md text-label-md font-semibold bg-surface-container-lowest text-on-surface shadow-sm cursor-pointer transition-all';
    btn.setAttribute('aria-pressed', 'true');
  }

  const rows = document.querySelectorAll('#movimientos-table tbody tr.row-item');
  rows.forEach((row) => {
    if (type === 'all' || row.getAttribute('data-type') === type) {
      row.style.display = '';
    } else {
      row.style.display = 'none';
    }
  });
};

window.searchLog = function () {
  const inputEl = document.getElementById('log-search');
  if (!inputEl) return;

  const query = inputEl.value.toLowerCase().trim();
  const rows = document.querySelectorAll('#movimientos-table tbody tr.row-item');
  rows.forEach((row) => {
    const text = row.innerText.toLowerCase();
    row.style.display = text.includes(query) ? '' : 'none';
  });
};

// 6. Confirmación de Cierre de Turno y Acta Digital
window.confirmarCierre = function () {
  const input = document.getElementById('arqueo-input');
  const valor = parseFloat(input?.value) || 0;
  const diff = valor - esperadoActual;

  if (diff !== 0) {
    const motivoInput = document.getElementById('motivo-diferencia');
    const motivo = motivoInput?.value.trim() || '';
    if (!motivo) {
      window.mostrarToastCaja(
        'Falta justificar diferencia',
        'Completá el campo "Motivo obligatorio de la discrepancia" antes de cerrar la caja.'
      );
      if (motivoInput) motivoInput.focus();
      return;
    }
  }

  // Poblar Acta Digital de Cierre
  document.getElementById('acta-esperado').textContent = `$${esperadoActual.toLocaleString('es-AR')}`;
  document.getElementById('acta-contado').textContent = `$${valor.toLocaleString('es-AR')}`;

  const actaDiff = document.getElementById('acta-diferencia');
  if (actaDiff) {
    if (diff === 0) {
      actaDiff.textContent = 'Cuadre Exacto ($0)';
      actaDiff.className = 'font-bold text-primary m-0';
    } else if (diff < 0) {
      actaDiff.textContent = `Faltante (-$${Math.abs(diff).toLocaleString('es-AR')})`;
      actaDiff.className = 'font-bold text-error m-0';
    } else {
      actaDiff.textContent = `Sobrante (+$${diff.toLocaleString('es-AR')})`;
      actaDiff.className = 'font-bold text-secondary m-0';
    }
  }

  // Actualizar visualmente el banner superior a CAJA CERRADA
  const badgeEstado = document.getElementById('badge-estado-caja');
  const subBadge = document.getElementById('subbadge-estado-caja');
  const btnCierre = document.getElementById('btn-confirmar-cierre-final');

  if (badgeEstado) {
    badgeEstado.className =
      'inline-flex items-center gap-1.5 bg-inverse-surface text-inverse-on-surface px-3 py-1 rounded-full font-label-md text-label-md font-bold tracking-wide shadow-sm';
    badgeEstado.innerHTML = '<span class="material-symbols-outlined text-[16px]">lock</span> CAJA CERRADA';
  }
  if (subBadge) {
    subBadge.textContent = 'Arqueo Conciliado';
  }
  if (btnCierre) {
    btnCierre.textContent = 'Turno Cerrado y Conciliado';
    btnCierre.disabled = true;
    btnCierre.classList.add('opacity-60', 'pointer-events-none');
  }

  document.getElementById('modal-acta-cierre')?.classList.remove('hidden');
};

window.cerrarModalActaCierre = function () {
  document.getElementById('modal-acta-cierre')?.classList.add('hidden');
};

window.mostrarToastCaja = function (title, msg) {
  const toast = document.getElementById('toast-caja');
  if (!toast) return;
  document.getElementById('toast-caja-title').textContent = title;
  document.getElementById('toast-caja-msg').textContent = msg;
  toast.classList.remove('translate-y-24', 'opacity-0', 'pointer-events-none');
  setTimeout(() => {
    toast.classList.add('translate-y-24', 'opacity-0', 'pointer-events-none');
  }, 3800);
};