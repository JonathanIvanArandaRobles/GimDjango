// static/recepcion/js/clientes.js

document.addEventListener('DOMContentLoaded', () => {
  // 1. Control de Tabs de Filtros Operativos
  const filterTabs = document.querySelectorAll('.filter-tab');
  const clientRows = document.querySelectorAll('.client-row');

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      filterTabs.forEach((t) => {
        t.classList.remove('bg-surface-container-lowest', 'text-on-surface', 'shadow-sm', 'active');
        t.classList.add('text-on-surface-variant');
      });
      tab.classList.add('bg-surface-container-lowest', 'text-on-surface', 'shadow-sm', 'active');
      tab.classList.remove('text-on-surface-variant');

      // Filtrado rápido en cliente según el texto del tab
      const filterText = tab.querySelector('span:not(.w-2)')?.textContent.trim().toLowerCase() || 'todos';
      filtrarClientesPorEstado(filterText);
    });
  });

  function filtrarClientesPorEstado(estadoFiltro) {
    clientRows.forEach((row) => {
      if (estadoFiltro === 'todos') {
        row.style.display = '';
        return;
      }
      const textoFila = row.innerText.toLowerCase();
      if (estadoFiltro === 'activos' && textoFila.includes('activo') && !textoFila.includes('sin plan activo')) {
        row.style.display = '';
      } else if (estadoFiltro === 'vencidos' && textoFila.includes('vencido')) {
        row.style.display = '';
      } else if (estadoFiltro === 'sin plan' && textoFila.includes('sin plan')) {
        row.style.display = '';
      } else {
        row.style.display = 'none';
      }
    });
  }

  // 2. Modal de Asignar / Renovar Plan
  const modalRenovacion = document.getElementById('modal-renovacion');
  const btnOpenRenovar = document.getElementById('btn-open-renovar');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const btnCancelRenovar = document.getElementById('btn-cancel-renovar');
  const btnConfirmRenovar = document.getElementById('btn-confirm-renovar');

  const openModal = () => {
    if (modalRenovacion) modalRenovacion.classList.remove('hidden');
  };
  const closeModal = () => {
    if (modalRenovacion) modalRenovacion.classList.add('hidden');
  };

  if (btnOpenRenovar) btnOpenRenovar.addEventListener('click', openModal);
  if (btnCloseModal) btnCloseModal.addEventListener('click', closeModal);
  if (btnCancelRenovar) btnCancelRenovar.addEventListener('click', closeModal);
  if (btnConfirmRenovar) {
    btnConfirmRenovar.addEventListener('click', () => {
      closeModal();
    });
  }

  // Cerrar modal haciendo click fuera de la tarjeta
  if (modalRenovacion) {
    modalRenovacion.addEventListener('click', (e) => {
      if (e.target === modalRenovacion) closeModal();
    });
  }

  // 3. Interacción y selección en filas de la tabla de clientes
  clientRows.forEach((row) => {
    row.addEventListener('click', () => {
      clientRows.forEach((r) => {
        r.classList.remove('bg-surface-container/60', 'ring-1', 'ring-inset', 'ring-primary/30');
      });
      row.classList.add('bg-surface-container/60', 'ring-1', 'ring-inset', 'ring-primary/30');
    });
  });

  // 4. Buscador en tiempo real y limpieza con botón o tecla ESC
  const inputBuscador = document.getElementById('input-buscador');
  const btnClearSearch = document.getElementById('btn-clear-search');

  function filtrarPorTexto() {
    if (!inputBuscador) return;
    const query = inputBuscador.value.toLowerCase().trim();
    clientRows.forEach((row) => {
      const text = row.innerText.toLowerCase();
      row.style.display = text.includes(query) ? '' : 'none';
    });
  }

  if (inputBuscador) {
    inputBuscador.addEventListener('input', filtrarPorTexto);
    inputBuscador.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        inputBuscador.value = '';
        filtrarPorTexto();
      }
    });
  }

  if (btnClearSearch && inputBuscador) {
    btnClearSearch.addEventListener('click', () => {
      inputBuscador.value = '';
      filtrarPorTexto();
      inputBuscador.focus();
    });
  }
});