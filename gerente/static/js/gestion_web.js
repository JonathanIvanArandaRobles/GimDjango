// ==========================================================================
// 1. CONTROL DE PESTAÑAS (TABS HORIZONTALES)
// ==========================================================================
function switchTab(tabId) {
  // 1. Ocultar todos los paneles
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.add('hidden');
    content.classList.remove('block');
  });

  // 2. Resetear estilos de los botones
  document.querySelectorAll('.tab-button').forEach(btn => {
    btn.classList.remove('border-emerald-600', 'text-emerald-600');
    btn.classList.add('border-transparent', 'text-slate-500');
  });

  // 3. Mostrar el contenido activo
  const targetContent = document.getElementById(tabId);
  if (targetContent) {
    targetContent.classList.remove('hidden');
    targetContent.classList.add('block');
  }

  // 4. Activar el botón correspondiente
  const targetBtn = document.getElementById('btn-' + tabId);
  if (targetBtn) {
    targetBtn.classList.remove('border-transparent', 'text-slate-500');
    targetBtn.classList.add('border-emerald-600', 'text-emerald-600');
  }

  // NUEVO: Guarda la pestaña en la URL y en memoria local
  if (history.pushState) {
    history.replaceState(null, null, '#' + tabId);
  } else {
    location.hash = '#' + tabId;
  }
}





// ==========================================================================
// 2. VENTANAS MODALES (FAQ)
// ==========================================================================
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove('hidden');
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add('hidden');
}

// ==========================================================================
// 3. LÓGICA DE FORMULARIOS Y ARCHIVOS AL CARGAR LA PÁGINA
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {

  // --- A. CARRUSEL: AGREGAR NUEVAS DIAPOSITIVAS (FORMSETS) ---
  const addBtn = document.getElementById('add-formset-btn');
  const container = document.getElementById('formset-container');
  const totalFormsInput = document.querySelector('[name$="-TOTAL_FORMS"]');
  const emptyFormTemplate = document.getElementById('empty-form');

  if (addBtn && container && totalFormsInput && emptyFormTemplate) {
    addBtn.addEventListener('click', () => {
      // Lee cuántas tarjetas hay actualmente
      const formIdx = parseInt(totalFormsInput.value, 10);

      // Clona el molde vacío y le pone el número correlativo de Django
      const newHtml = emptyFormTemplate.innerHTML.replace(/__prefix__/g, formIdx);
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = newHtml.trim();
      const newCard = tempDiv.firstElementChild;

      // Actualiza el número de "Diapositiva #X" visualmente
      const badge = newCard.querySelector('.slide-number');
      if (badge) badge.textContent = `Diapositiva #${formIdx + 1}`;

      // Inyecta la tarjeta en pantalla y le avisa a Django que hay una más
      container.appendChild(newCard);
      totalFormsInput.value = formIdx + 1;
    });
  }

  // --- B. PREVISUALIZACIÓN DE VIDEO MP4 ---
  const videoInput = document.querySelector('input[type="file"][name="video_archivo"]');
  const videoFileNameText = document.getElementById('video-file-name');
  if (videoInput && videoFileNameText) {
    videoInput.addEventListener('change', () => {
      if (videoInput.files.length > 0) {
        videoFileNameText.textContent = `Listo para subir: ${videoInput.files[0].name}`;
        videoFileNameText.classList.add('text-emerald-600', 'font-bold');
      }
    });
  }

  // --- C. PREVISUALIZACIÓN DEL POSTER DE VIDEO ---
  const posterInput = document.querySelector('input[type="file"][name="video_poster"]');
  const posterImg = document.getElementById('poster-preview-img');
  const posterFileNameText = document.getElementById('poster-file-name');
  const posterPlaceholder = document.getElementById('poster-placeholder');

  if (posterInput && posterImg) {
    posterInput.addEventListener('change', () => {
      if (posterInput.files.length > 0) {
        const file = posterInput.files[0];
        if (posterFileNameText) {
          posterFileNameText.textContent = `Nuevo poster: ${file.name}`;
          posterFileNameText.classList.add('text-emerald-600', 'font-bold');
        }
        posterImg.src = URL.createObjectURL(file);
        posterImg.classList.remove('hidden');
        if (posterPlaceholder) posterPlaceholder.classList.add('hidden');
      }
    });
  }


  // --- E. BARRA DE PROGRESO DE VIDEO AL GUARDAR ---
  const landingForm = document.getElementById('landing-form');
  const videoProgressOverlay = document.getElementById('video-progress-overlay');
  const videoProgressBar = document.getElementById('video-progress-bar');
  const videoPercentage = document.getElementById('video-percentage');

  if (landingForm && videoInput && videoProgressOverlay) {
    landingForm.addEventListener('submit', () => {
      // Solo activamos la animación si el usuario seleccionó un video nuevo
      if (videoInput.files.length > 0) {
        // Hacemos visible la capa superpuesta
        videoProgressOverlay.classList.remove('hidden');
        videoProgressOverlay.classList.add('flex');

        // Animación que simula la subida mientras el navegador hace el trabajo real
        let progress = 0;
        const interval = setInterval(() => {
          // Matemáticas para que suba rápido al principio y se frene en el 95%
          // (Llegará al 100% real cuando Django termine y recargue la página)
          progress += (95 - progress) * 0.08;
          const percentInt = Math.round(progress);

          if (videoProgressBar && videoPercentage) {
            videoProgressBar.style.width = `${percentInt}%`;
            videoPercentage.textContent = `${percentInt}%`;
          }

          if (progress >= 95) {
            clearInterval(interval);
          }
        }, 300);
      }
    });
  }






  // --- F. AGREGAR NUEVAS REDES SOCIALES DINÁMICAS ---
    const addRedBtn = document.getElementById('btn-add-red');
    const redesContainer = document.getElementById('redes-container');
    const totalRedesInput = document.querySelector('[name="redes-TOTAL_FORMS"]'); // Generado por Django
    const emptyRedTemplate = document.getElementById('empty-red-form');

    if (addRedBtn && redesContainer && totalRedesInput && emptyRedTemplate) {
        addRedBtn.addEventListener('click', () => {
            const currentIdx = parseInt(totalRedesInput.value, 10);
            
            // Reemplazamos __prefix__ por el índice correcto
            const newHtml = emptyRedTemplate.innerHTML.replace(/__prefix__/g, currentIdx);
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = newHtml.trim();
            
            // Lo insertamos en el contenedor
            redesContainer.appendChild(tempDiv.firstElementChild);
            totalRedesInput.value = currentIdx + 1;
        });
    }
});











const form = document.getElementById('landing-form');

document.body.addEventListener('change', function (e) {
  if (e.target && e.target.type === 'file') {
    if (e.target.files && e.target.files.length > 0) {
      const fileName = e.target.files[0].name;

      // A) CASO ESPECIAL: ES EL VIDEO MP4 -> INICIAR SUBIDA AUTOMÁTICA
      if (e.target.name === 'video_archivo') {
        const overlay = document.getElementById('video-progress-overlay');
        const progressBar = document.getElementById('video-progress-bar');
        const progressText = document.getElementById('video-percentage');
        const statusText = document.getElementById('video-status-text');
        const filenameSpan = document.querySelector('.video-filename');

        if (overlay && form) {
          // Aparece la barra blanca superpuesta
          overlay.classList.remove('hidden');
          overlay.classList.add('flex');

          const formData = new FormData(form);
          const xhr = new XMLHttpRequest();
          xhr.open('POST', window.location.href, true);
          xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');

          xhr.upload.addEventListener('progress', function (evt) {
            if (evt.lengthComputable) {
              const percent = Math.round((evt.loaded / evt.total) * 100);
              progressBar.style.width = percent + '%';
              progressText.textContent = percent + '%';
              if (percent === 100) {
                statusText.innerHTML = '<span class="material-symbols-outlined text-sm animate-spin">save</span> Procesando en base de datos...';
              }
            }
          });

          xhr.addEventListener('load', function () {
            if (xhr.status >= 200 && xhr.status < 400) {
              statusText.innerHTML = '<span class="material-symbols-outlined text-sm text-emerald-600">check_circle</span> ¡Video subido con éxito!';
              if (filenameSpan) filenameSpan.innerHTML = `<span class="text-emerald-600 font-bold">✔ Actual:</span> ${fileName}`;

              // Ocultar barra después de 2.5 segundos
              setTimeout(() => {
                overlay.classList.add('hidden');
                overlay.classList.remove('flex');
                progressBar.style.width = '0%';
                progressText.textContent = '0%';
              }, 2500);
            } else {
              statusText.innerHTML = '<span class="material-symbols-outlined text-sm text-rose-600">error</span> Error al subir el video.';
              progressBar.classList.replace('bg-emerald-500', 'bg-rose-500');
              setTimeout(() => {
                overlay.classList.add('hidden');
                overlay.classList.remove('flex');
                progressBar.classList.replace('bg-rose-500', 'bg-emerald-500');
              }, 3500);
            }
          });
          xhr.send(formData); // Ejecuta la subida en segundo plano
        }
        return; // Terminamos aquí si es video
      }

      // B) FEEDBACK VISUAL PARA IMÁGENES (Solo cambio de texto)
      const parentCard = e.target.closest('.bg-slate-50\\/70') || e.target.closest('.border-b.border-slate-100');
      if (parentCard) {
        const textSpan = parentCard.querySelector('.text-[11px].text-slate-400') || parentCard.querySelector('p.text-[11px]');
        if (textSpan) textSpan.innerHTML = `<span class="text-emerald-600 font-bold">✔ Listo:</span> ${fileName}`;
      }

      const slideCard = e.target.closest('.slide-card');
      if (slideCard) {
        const nameText = slideCard.querySelector('p.text-[9px]') || slideCard.querySelector('.text-[9px]');
        if (nameText) nameText.innerHTML = `<span class="text-emerald-600 font-bold">✔ Lista:</span> ${fileName}`;
        const slideOverlay = slideCard.querySelector('.absolute.inset-0');
        if (slideOverlay) { slideOverlay.classList.remove('bg-slate-900/60'); slideOverlay.classList.add('bg-emerald-900/80'); }
      }
    }
  }
});








// ==========================================================================
// 4. DELEGACIÓN DE EVENTOS: PREVISUALIZACIÓN DE IMÁGENES DEL CARRUSEL
// ==========================================================================
// Escuchamos los cambios en todo el documento para atrapar las tarjetas nuevas
document.addEventListener('change', function (e) {
  // Si el elemento que disparó el cambio es un input de imagen del carrusel...
  if (e.target && e.target.matches('input[type="file"][name*="imagen"]')) {
    const file = e.target.files[0];
    if (file) {
      // Busca la tarjeta específica donde se hizo el cambio
      const card = e.target.closest('.slide-card');
      if (card) {
        const imgContainer = card.querySelector('.relative.h-44');
        if (!imgContainer) return;

        // Si no hay etiqueta de imagen (tarjeta nueva), la creamos
        let imgPreview = imgContainer.querySelector('img');
        if (!imgPreview) {
          imgPreview = document.createElement('img');
          imgPreview.className = "w-full h-full object-cover";
          imgContainer.insertBefore(imgPreview, imgContainer.firstChild);
        }

        // Muestra la imagen local seleccionada
        imgPreview.src = URL.createObjectURL(file);
        imgPreview.classList.remove('hidden');

        // Oculta los textos grises de "Subir foto" o "Sin imagen"
        const placeholders = imgContainer.querySelectorAll('.text-slate-400');
        placeholders.forEach(el => el.classList.add('hidden'));

        // Cambia el borde punteado por uno sólido para mostrar que ya hay contenido
        imgContainer.classList.remove('border-dashed', 'border-2', 'border-slate-300');
        imgContainer.classList.add('border', 'border-slate-200');

        // Actualiza el texto chiquito de abajo
        const nameText = card.querySelector('p.text-[9px], p.text-[11px]');
        if (nameText) {
          nameText.textContent = `Nuevo: ${file.name}`;
          nameText.classList.remove('text-slate-400');
          nameText.classList.add('text-emerald-600', 'font-bold');
        }
      }
    }
  }



});


