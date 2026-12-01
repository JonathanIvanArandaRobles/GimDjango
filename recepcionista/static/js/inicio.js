// static/recepcion/js/inicio.js

document.addEventListener('DOMContentLoaded', () => {
  const quickSearchInput = document.getElementById('memberQuickSearch');

  // Atajo de teclado de mostrador Ctrl+K / Cmd+K para búsqueda rápida
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (quickSearchInput) {
        quickSearchInput.focus();
        quickSearchInput.select();
      }
    }
  });

  // Búsqueda rápida al presionar Enter
  if (quickSearchInput) {
    quickSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && quickSearchInput.value.trim() !== '') {
        // En Django podés redirigir a la vista de clientes con el query param:
        // window.location.href = `/recepcion/clientes/?q=${encodeURIComponent(quickSearchInput.value.trim())}`;
        console.log('Buscando socio:', quickSearchInput.value.trim());
      }
    });
  }
});

// Funciones operativas de mostrador (accesibles desde el DOM)
window.abrirAltaSocio = function () {
  alert('Abrir alta de nuevo socio');
};

window.abrirCobroCuota = function () {
  alert('Abrir cobro de cuota');
};

window.generarQRCobro = function () {
  alert('Generando QR dinámico de cobro');
};

window.abrirReservaClase = function () {
  alert('Seleccionar clase para reservar socio');
};

window.abrirVentaKiosco = function () {
  alert('Abrir punto de venta rápida kiosco');
};

window.autorizarAperturaManualMolinete = function (operador = 'María González') {
  alert(`Apertura manual autorizada por ${operador}`);
};

window.descargarArqueoTurno = function () {
  alert('Descargando arqueo operativo de turno');
};