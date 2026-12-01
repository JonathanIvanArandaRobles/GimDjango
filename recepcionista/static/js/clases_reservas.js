// static/js/clases_reservas.js
// Sistema unificado de Clases y Reservas · Recepción Oeste Fitness (Django + MySQL)

document.addEventListener('DOMContentLoaded', () => {
  // =========================================================================
  // A. CONFIGURACIÓN DE SESIÓN, CSRF Y UTILIDADES DE FECHAS
  // =========================================================================
  const appRoot = document.getElementById('clasesReservasApp');
  const API_URL = appRoot?.dataset.apiUrl || '/recepcionista/api/reservas-sync/';
  let HOY_ISO = appRoot?.dataset.hoy || new Date().toISOString().slice(0, 10);

  function getCookie(name) {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : '';
  }

  const DateUtils = {
    parseISO(iso) { return new Date(iso + 'T00:00:00'); },
    toISO(d) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    },
    addDays(iso, days) {
      const d = this.parseISO(iso);
      d.setDate(d.getDate() + days);
      return this.toISO(d);
    },
    formatShort(iso) {
      const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
      const d = this.parseISO(iso);
      return `${dias[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    },
    formatFullDate(iso) {
      const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
      const d = this.parseISO(iso);
      return `${dias[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    },
    formatDMY(iso) {
      if (!iso) return '-';
      const [y, m, d] = iso.split('-');
      return `${d}/${m}/${y}`;
    },
    getWeekKey(iso) {
      const d = this.parseISO(iso);
      const day = d.getDay() || 7;
      d.setDate(d.getDate() + 4 - day);
      const yearStart = new Date(d.getFullYear(), 0, 1);
      const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
      return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
    },
    getDatesInRange(startISO, endISO, allowedWeekdays = null) {
      const list = [];
      const cur = this.parseISO(startISO);
      const end = this.parseISO(endISO);
      while (cur <= end) {
        if (!allowedWeekdays || allowedWeekdays.includes(cur.getDay())) list.push(this.toISO(cur));
        cur.setDate(cur.getDate() + 1);
      }
      return list;
    },
    nextMondayISO(fromISO) {
      const d = this.parseISO(fromISO);
      const day = d.getDay();
      d.setDate(d.getDate() + (day === 0 ? 1 : 8 - day));
      return this.toISO(d);
    },
    timesOverlap(iniA, finA, iniB, finB) {
      if (!iniA || !iniB) return false;
      if (!finA || !finB) return iniA === iniB;
      return iniA < finB && iniB < finA;
    }
  };

  // =========================================================================
  // B. REPOSITORIO CONECTADO A DJANGO/MYSQL
  // =========================================================================
  class GymRepository {
    constructor() {
      this.cache = { classes: [], clients: [], reservas: [] };
    }

    _applyState(payload) {
      if (payload.hoy) HOY_ISO = payload.hoy;
      if (Array.isArray(payload.classes)) this.cache.classes = payload.classes;
      if (Array.isArray(payload.clients)) this.cache.clients = payload.clients;
      if (Array.isArray(payload.reservas)) this.cache.reservas = payload.reservas;
    }

    async syncFromServer() {
      const res = await fetch(API_URL, { headers: { Accept: 'application/json' } });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Error al cargar datos desde MySQL.');
      this._applyState(data);
      return data;
    }

    async _post(body) {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-CSRFToken': getCookie('csrftoken')
        },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'No se pudo completar la operación.');
      this._applyState(data);
      return data;
    }

    getClases() { return this.cache.classes; }
    getClaseById(id) { return this.cache.classes.find((c) => c.id === String(id)) || null; }
    getClientes() { return this.cache.clients; }
    getClienteById(id) { return this.cache.clients.find((c) => c.id === String(id)) || null; }
    getReservaById(id) { return this.cache.reservas.find((r) => r.id === String(id)) || null; }
    getProvisionalesActivas() { return this.cache.reservas.filter((r) => r.estado === 'PROVISIONAL'); }

    getReservasActivasSocio(socioId) {
      return this.cache.reservas.filter(
        (r) => r.socioId === String(socioId) && (r.estado === 'CONFIRMADA' || r.estado === 'PROVISIONAL' || r.estado === 'EN_ESPERA')
      );
    }

    getReservasPorClase(claseId) {
      return this.cache.reservas
        .filter((r) => r.claseId === String(claseId) && (r.estado === 'CONFIRMADA' || r.estado === 'PROVISIONAL'))
        .sort((a, b) => `${a.fecha}_${a.turno}`.localeCompare(`${b.fecha}_${b.turno}`));
    }

    getListaEsperaPorClase(claseId) {
      return this.cache.reservas
        .filter((r) => r.claseId === String(claseId) && r.estado === 'EN_ESPERA')
        .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
    }

    findHorarioForDateAndShift(clase, fechaISO, turno) {
      if (!clase || !fechaISO || !turno) return null;
      const diaJS = DateUtils.parseISO(fechaISO).getDay();
      return (clase.horarios || []).find((h) => h.diaJS === diaJS && h.horaInicio === turno) || null;
    }

    getPosicionEnEspera(claseId, turno, fechaISO) {
      return this.getListaEsperaPorClase(claseId).filter((r) => r.turno === turno && r.fecha === fechaISO).length + 1;
    }

    getShiftSpotInfo(clase, turno, fechaISO) {
      if (!clase || !fechaISO || !turno) return { exists: false, taken: 0, total: 0, free: 0, isFull: false, horario: null };
      const horario = this.findHorarioForDateAndShift(clase, fechaISO, turno);
      if (!horario) return { exists: false, taken: 0, total: 0, free: 0, isFull: false, horario: null };
      const taken = this.cache.reservas.filter(
        (r) => r.horarioId === horario.id && r.fecha === fechaISO && (r.estado === 'CONFIRMADA' || r.estado === 'PROVISIONAL')
      ).length;
      return {
        exists: true,
        taken,
        total: horario.cupoMaximo,
        free: Math.max(0, horario.cupoMaximo - taken),
        isFull: taken >= horario.cupoMaximo,
        horario
      };
    }

    guardarNuevasReservas(claseId, socioId, sesiones, diasLabel) {
      return this._post({ operacion: 'crear_reservas', claseId, socioId, sesiones, diasLabel });
    }
    cancelarReservaPorId(reservaId, motivo, nota) {
      return this._post({ operacion: 'cancelar_reserva', reservaId, motivo, nota });
    }
    cancelarLoteReserva(batchId, motivo, nota) {
      return this._post({ operacion: 'cancelar_lote', batchId, motivo, nota });
    }
    reprogramarReserva(reservaId, nuevaFecha, nuevoHorarioId) {
      return this._post({ operacion: 'reprogramar', reservaId, nuevaFecha, nuevoHorarioId });
    }
    promoverManualmenteDesdeEspera(reservaId) {
      return this._post({ operacion: 'promover_espera', reservaId });
    }
    procesarVencimientoProvisionales(forzarTodas = false) {
      return this._post({ operacion: 'vencer_provisionales', forzarTodas });
    }
  }

  const repo = new GymRepository();

  // =========================================================================
  // C. GRILLA PRINCIPAL DE CLASES, TOAST Y WHATSAPP
  // =========================================================================
  let activeCategory = 'all';
  let searchQuery = '';

  const classesGrid = document.getElementById('classesGrid');
  const noResultsState = document.getElementById('noResultsState');
  const classSearchInput = document.getElementById('classSearchInput');
  const filterPills = document.querySelectorAll('.filter-pill');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');

  function getClassAvailability(cls) {
    const esperaCount = repo.getListaEsperaPorClase(cls.id).length;
    if (esperaCount > 0) {
      return { status: 'waitlist', label: `Disponible · ${esperaCount} en espera`, badgeClass: 'bg-indigo-100 text-indigo-900 border border-indigo-300' };
    }
    return { status: 'available', label: 'Disponible', badgeClass: 'bg-emerald-100 text-[#006B4D] border border-emerald-300' };
  }

  function updateProvisionalBadge() {
    const badge = document.getElementById('badgeProvisionalCount');
    if (!badge) return;
    const count = repo.getProvisionalesActivas().length;
    badge.textContent = count;
    badge.classList.toggle('hidden', count === 0);
  }

  function renderClasses() {
    updateProvisionalBadge();
    const filtered = repo.getClases().filter((cls) => {
      const matchesCat = activeCategory === 'all' || cls.category.toLowerCase() === activeCategory.toLowerCase();
      const q = searchQuery.toLowerCase().trim();
      const matchesText = !q || cls.name.toLowerCase().includes(q) || cls.category.toLowerCase().includes(q) || cls.schedule.toLowerCase().includes(q);
      return matchesCat && matchesText;
    });

    if (filtered.length === 0) {
      classesGrid.innerHTML = '';
      noResultsState.classList.remove('hidden');
      return;
    }

    noResultsState.classList.add('hidden');
    classesGrid.innerHTML = filtered.map((cls) => {
      const avail = getClassAvailability(cls);
      return `
        <article data-id="${cls.id}" class="class-card bg-white rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div class="relative w-full h-44 sm:h-48 overflow-hidden bg-slate-100">
            <img src="${cls.image}" alt="${cls.name}" class="w-full h-full object-cover" loading="lazy" />
            <div class="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold backdrop-blur-sm shadow-sm ${cls.pillBg}">
              <span>${cls.pillEmoji}</span><span>${cls.category}</span>
            </div>
            <div class="absolute top-3 right-3 inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold backdrop-blur-sm shadow-sm ${avail.badgeClass}">
              ${avail.label}
            </div>
          </div>
          <div class="p-5 flex-1 flex flex-col justify-between">
            <div>
              <h3 class="text-lg font-extrabold text-[#17263B] tracking-tight leading-snug m-0">${cls.name}</h3>
              <div class="mt-3 flex items-center gap-2 text-xs sm:text-sm text-[#17263B] font-bold">
                <span class="material-symbols-outlined text-[18px] text-black">schedule</span><span>${cls.schedule}</span>
              </div>
              <div class="mt-2 flex items-center gap-2 text-xs sm:text-sm text-[#17263B] font-extrabold">
                <span class="material-symbols-outlined text-[18px] text-black">groups</span><span>Capacidad: ${cls.spotsSummary}</span>
              </div>
            </div>
            <div class="mt-5 pt-3.5 border-t border-slate-100 flex items-center gap-2.5">
              <button type="button" data-action="details" data-id="${cls.id}" class="flex-1 inline-flex items-center justify-center py-2.5 px-3 bg-white border-2 border-slate-200 text-[#17263B] font-extrabold text-xs sm:text-sm rounded-xl cursor-pointer">
                Ver detalles
              </button>
              <button type="button" data-action="enroll" data-id="${cls.id}" class="flex-1 inline-flex items-center justify-center py-2.5 px-3 bg-[#008F65] hover:bg-[#006B4D] text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-sm cursor-pointer">
                Inscribir socio
              </button>
            </div>
          </div>
        </article>`;
    }).join('');
  }

  function buildWhatsAppPromotionUrl(promo) {
    if (!promo || !promo.telefono) return null;
    const estadoTexto = promo.estado === 'PROVISIONAL' ? 'RESERVADA (pendiente de renovación de cuota)' : 'CONFIRMADA';
    const texto = `Hola ${promo.socioNombre}! Te escribimos desde Oeste Fitness (San Justo). Se liberó un cupo en ${promo.claseNombre} para el ${DateUtils.formatShort(promo.fecha)} a las ${promo.turno} hs y tu lugar pasó de lista de espera a ${estadoTexto}. ¡Te esperamos!`;
    return `https://wa.me/${promo.telefono}?text=${encodeURIComponent(texto)}`;
  }

  let toastTimer = null;
  function showToast(title, message, isSuccess = true, promotedList = []) {
    if (toastTimer) clearTimeout(toastTimer);
    document.getElementById('toastTitle').textContent = title;
    document.getElementById('toastMessage').textContent = message;

    const iconWrap = document.getElementById('toastIconContainer');
    iconWrap.className = isSuccess
      ? 'w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5'
      : 'w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5';
    iconWrap.innerHTML = `<span class="material-symbols-outlined text-[20px]">${isSuccess ? 'check_circle' : 'warning'}</span>`;

    const actionWrap = document.getElementById('toastActionWrap');
    const promos = Array.isArray(promotedList) ? promotedList.filter(Boolean) : promotedList ? [promotedList] : [];

    if (actionWrap && promos.length > 0) {
      actionWrap.innerHTML = promos.map((p) => {
        const waUrl = buildWhatsAppPromotionUrl(p);
        return `
          <div class="flex items-center justify-between gap-2 bg-slate-800/90 px-3 py-2 rounded-xl text-xs">
            <div class="min-w-0">
              <span class="font-extrabold text-emerald-300 block truncate">${p.socioNombre} · ${p.telefonoDisplay}</span>
              <span class="text-[11px] text-slate-300 block truncate">${p.claseNombre} · ${DateUtils.formatShort(p.fecha)} (${p.turno} hs)</span>
            </div>
            ${waUrl
              ? `<a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 font-extrabold text-[11px] shrink-0 transition-colors">
                  <span class="material-symbols-outlined text-[15px]">chat</span><span>Avisar por WhatsApp</span>
                </a>`
              : `<span class="text-[10px] text-slate-400 shrink-0">Sin teléfono</span>`
            }
          </div>`;
      }).join('');
      actionWrap.classList.remove('hidden');
    } else if (actionWrap) {
      actionWrap.innerHTML = '';
      actionWrap.classList.add('hidden');
    }

    const toast = document.getElementById('toastNotification');
    toast.classList.remove('translate-y-24', 'opacity-0', 'pointer-events-none');
    toastTimer = setTimeout(() => {
      toast.classList.add('translate-y-24', 'opacity-0', 'pointer-events-none');
    }, promos.length > 0 ? 12000 : 3800);
  }

  document.getElementById('toastCloseBtn')?.addEventListener('click', () => {
    if (toastTimer) clearTimeout(toastTimer);
    document.getElementById('toastNotification')?.classList.add('translate-y-24', 'opacity-0', 'pointer-events-none');
  });

  // =========================================================================
  // D. WIZARD UNIFICADO DE 3 PASOS
  // =========================================================================
  const wizardModal = document.getElementById('reservationWizardModal');
  const step1El = document.getElementById('wizardStep1');
  const step2El = document.getElementById('wizardStep2');
  const step3El = document.getElementById('wizardStep3');
  const backBtn = document.getElementById('wizardBackBtn');
  const nextBtn = document.getElementById('wizardNextBtn');
  const nextBtnLabel = document.getElementById('wizardNextBtnLabel');
  const nextBtnIcon = document.getElementById('wizardNextBtnIcon');
  const floatingCal = document.getElementById('floatingCalendarPopover');

  let wizardState = {
    step: 1, entryMode: 'A', hasProgress: false, clase: null, socio: null,
    modality: 'dia', turno: '', singleDate: HOY_ISO,
    weekStart: HOY_ISO, weekEnd: DateUtils.addDays(HOY_ISO, 6), weekDays: [], monthlyDates: [],
    calOpenFor: null, calYear: DateUtils.parseISO(HOY_ISO).getFullYear(), calMonth: DateUtils.parseISO(HOY_ISO).getMonth()
  };

  function getInitialDefaultDateForClass(cls) {
    const candidates = DateUtils.getDatesInRange(HOY_ISO, DateUtils.addDays(HOY_ISO, 30), cls?.allowedDays || [1, 2, 3, 4, 5]);
    return candidates[0] || HOY_ISO;
  }

  function getShiftsForDates(cls, dates) {
    if (!cls) return [];
    if (dates.length === 1) {
      const diaJS = DateUtils.parseISO(dates[0]).getDay();
      return (cls.horarios || []).filter((h) => h.diaJS === diaJS).map((h) => h.horaInicio);
    }
    return cls.shifts || [];
  }

  function startWizardFromGeneralButton() {
    const hoyDate = DateUtils.parseISO(HOY_ISO);
    wizardState = {
      step: 1, entryMode: 'A', hasProgress: false, clase: null, socio: null,
      modality: 'dia', turno: '', singleDate: HOY_ISO,
      weekStart: HOY_ISO, weekEnd: DateUtils.addDays(HOY_ISO, 6), weekDays: [], monthlyDates: [],
      calOpenFor: null, calYear: hoyDate.getFullYear(), calMonth: hoyDate.getMonth()
    };
    document.getElementById('step1ClassSearchInput').value = '';
    document.getElementById('step2ClientSearchInput').value = '';
    wizardModal.classList.remove('hidden');
    renderWizardStep();
  }

  function startWizardFromClassCard(cls) {
    const hoyDate = DateUtils.parseISO(HOY_ISO);
    const firstDate = getInitialDefaultDateForClass(cls);
    const defaultDays = (cls.allowedDays || []).slice(0, 2);
    const shiftsDay = getShiftsForDates(cls, [firstDate]);

    wizardState = {
      step: 2, entryMode: 'B', hasProgress: false, clase: cls, socio: null,
      modality: 'dia', turno: shiftsDay[0] || (cls.shifts && cls.shifts[0]) || '',
      singleDate: firstDate, weekStart: HOY_ISO, weekEnd: DateUtils.addDays(HOY_ISO, 6),
      weekDays: defaultDays, monthlyDates: DateUtils.getDatesInRange(HOY_ISO, DateUtils.addDays(HOY_ISO, 30), defaultDays),
      calOpenFor: null, calYear: hoyDate.getFullYear(), calMonth: hoyDate.getMonth()
    };
    document.getElementById('step1ClassSearchInput').value = '';
    document.getElementById('step2ClientSearchInput').value = '';
    wizardModal.classList.remove('hidden');
    renderWizardStep();
  }

  function startWizardForReschedule(reservaId) {
    const res = repo.getReservaById(reservaId);
    if (!res) return;
    const cls = repo.getClaseById(res.claseId);
    const socio = repo.getClienteById(res.socioId);
    if (!cls || !socio) {
      showToast('No disponible', 'No se encontró la clase o el socio en la base de datos.', false);
      return;
    }

    const resDate = DateUtils.parseISO(res.fecha);
    wizardState = {
      step: 3, entryMode: 'RESCHEDULE', reschedulingReservaId: res.id,
      reschedulingOriginal: { fecha: res.fecha, turno: res.turno, horarioId: res.horarioId },
      hasProgress: false, clase: cls, socio: socio, modality: 'dia', turno: res.turno,
      singleDate: res.fecha, weekStart: HOY_ISO, weekEnd: DateUtils.addDays(HOY_ISO, 6),
      weekDays: [resDate.getDay()], monthlyDates: [res.fecha],
      calOpenFor: null, calYear: resDate.getFullYear(), calMonth: resDate.getMonth()
    };
    detailsModal.classList.add('hidden');
    wizardModal.classList.remove('hidden');
    renderWizardStep();
  }

  function attemptCloseWizard() {
    const shouldConfirm = wizardState.hasProgress || Boolean(wizardState.socio) || (wizardState.entryMode === 'A' && Boolean(wizardState.clase));
    if (shouldConfirm && !window.confirm('¿Cancelar el proceso de reserva? Se perderán los datos seleccionados.')) return;
    floatingCal.classList.add('hidden');
    wizardModal.classList.add('hidden');
  }

  function renderWizardStep() {
    floatingCal.classList.add('hidden');
    wizardState.calOpenFor = null;

    step1El.classList.toggle('hidden', wizardState.step !== 1);
    step2El.classList.toggle('hidden', wizardState.step !== 2);
    step3El.classList.toggle('hidden', wizardState.step !== 3);

    const activeCls = 'px-2.5 py-1 rounded-lg bg-[#008F65] text-white flex items-center gap-1';
    const doneCls = 'px-2.5 py-1 rounded-lg bg-emerald-100 text-[#006B4D] flex items-center gap-1';
    const pendingCls = 'px-2.5 py-1 rounded-lg bg-[#F4F6FC] text-slate-500 flex items-center gap-1';

    document.getElementById('stepIndicator1').className = wizardState.step === 1 ? activeCls : doneCls;
    document.getElementById('stepIndicator2').className = wizardState.step === 2 ? activeCls : wizardState.step > 2 ? doneCls : pendingCls;
    document.getElementById('stepIndicator3').className = wizardState.step === 3 ? activeCls : pendingCls;

    const isRescheduling = wizardState.entryMode === 'RESCHEDULE';
    backBtn.classList.toggle('hidden', wizardState.step === 1 || isRescheduling);

    if (wizardState.step === 1) {
      document.getElementById('wizardModalTitle').textContent = 'Seleccionar clase';
      document.getElementById('wizardModalSubtitle').textContent = 'Paso 1 de 3 · Elegí la actividad del gimnasio';
      nextBtnLabel.textContent = 'Siguiente';
      nextBtnIcon.textContent = 'arrow_forward';
      nextBtnIcon.classList.remove('hidden');
      renderStep1Classes();
    } else if (wizardState.step === 2) {
      document.getElementById('wizardModalTitle').textContent = 'Seleccionar socio';
      document.getElementById('wizardModalSubtitle').textContent = 'Paso 2 de 3 · Verificá cuota, plan contratado y reservas actuales';
      nextBtnLabel.textContent = 'Siguiente';
      nextBtnIcon.textContent = 'arrow_forward';
      nextBtnIcon.classList.remove('hidden');
      renderStep2Socio();
    } else if (wizardState.step === 3) {
      document.getElementById('wizardModalTitle').textContent = isRescheduling ? 'Reprogramar turno' : 'Configurar reserva';
      document.getElementById('wizardModalSubtitle').textContent = isRescheduling
        ? 'Elegí la nueva fecha u horario; el lugar anterior se liberará automáticamente'
        : 'Paso 3 de 3 · Definí modalidad, fechas y horario';
      nextBtnLabel.textContent = isRescheduling ? 'Confirmar reprogramación' : 'Inscribir socio';
      nextBtnIcon.textContent = '';
      nextBtnIcon.classList.add('hidden');
      renderStep3Config();
    }
  }

  // =========================================================================
  // E. PASO 1: SELECCIONAR CLASE
  // =========================================================================
  const step1SearchInput = document.getElementById('step1ClassSearchInput');
  const step1Grid = document.getElementById('step1ClassesGrid');

  function renderStep1Classes() {
    const q = (step1SearchInput.value || '').toLowerCase().trim();
    const all = repo.getClases().filter((c) => c.name.toLowerCase().includes(q) || c.category.toLowerCase().includes(q));

    step1Grid.innerHTML = all.map((c) => {
      const avail = getClassAvailability(c);
      const isSelected = wizardState.clase && wizardState.clase.id === c.id;
      const cardBorder = isSelected
        ? 'border-2 border-[#008F65] bg-emerald-50/50 ring-2 ring-[#008F65]/30'
        : 'border border-slate-200 bg-white hover:border-slate-300';

      return `
        <div data-step1-class="${c.id}" class="rounded-2xl p-3.5 transition-all flex flex-col justify-between gap-3 cursor-pointer ${cardBorder}">
          <div class="flex items-start gap-3">
            <img src="${c.image}" alt="${c.name}" class="w-14 h-14 rounded-xl object-cover shrink-0" />
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-1">
                <span class="text-[11px] font-extrabold px-2 py-0.5 rounded-full ${c.pillBg}">${c.pillEmoji} ${c.category}</span>
                ${isSelected ? `<span class="w-6 h-6 rounded-full bg-[#008F65] text-white flex items-center justify-center"><span class="material-symbols-outlined text-[16px]">check</span></span>` : ''}
              </div>
              <h4 class="text-sm sm:text-base font-extrabold text-[#17263B] truncate mt-1 m-0">${c.name}</h4>
              <p class="text-xs font-bold text-slate-500 truncate m-0">${c.schedule}</p>
            </div>
          </div>
          <div class="pt-2 border-t border-slate-200/70 flex items-center justify-between text-xs font-extrabold">
            <span class="text-[#17263B]">${c.spotsSummary}</span>
            <span class="px-2 py-0.5 rounded-md ${avail.badgeClass}">${avail.label}</span>
          </div>
        </div>`;
    }).join('');

    nextBtn.disabled = !wizardState.clase;
  }

  step1SearchInput?.addEventListener('input', renderStep1Classes);
  step1Grid?.addEventListener('click', (e) => {
    const card = e.target.closest('[data-step1-class]');
    if (!card) return;
    const cls = repo.getClaseById(card.getAttribute('data-step1-class'));
    if (!cls) return;

    const firstDate = getInitialDefaultDateForClass(cls);
    const defaultDays = (cls.allowedDays || []).slice(0, 2);
    const shiftsDay = getShiftsForDates(cls, [firstDate]);

    wizardState.clase = cls;
    wizardState.hasProgress = true;
    wizardState.singleDate = firstDate;
    wizardState.turno = shiftsDay[0] || (cls.shifts && cls.shifts[0]) || '';
    wizardState.weekDays = defaultDays;
    wizardState.monthlyDates = DateUtils.getDatesInRange(HOY_ISO, DateUtils.addDays(HOY_ISO, 30), defaultDays);
    renderStep1Classes();
  });

  // =========================================================================
  // F. PASO 2: SELECCIONAR SOCIO Y VALIDAR CUOTA + PLANACCESO
  // =========================================================================
  const step2SearchInput = document.getElementById('step2ClientSearchInput');
  const step2Dropdown = document.getElementById('step2ClientDropdown');

  function agruparReservasSocio(socioId) {
    const map = {};
    repo.getReservasActivasSocio(socioId).forEach((r) => {
      const key = r.batchId || `${r.claseId}_${r.turno}_${r.fecha}`;
      if (!map[key]) {
        map[key] = {
          batchId: r.batchId || r.id, claseId: r.claseId, claseNombre: r.claseNombre,
          turno: r.turno, diasLabel: r.diasLabel || DateUtils.formatShort(r.fecha), count: 1, estado: r.estado
        };
      } else {
        map[key].count += 1;
      }
    });
    return Object.values(map);
  }

  function getAccesoSocioParaClase(socio, clase) {
    if (!socio || !clase || !socio.plan || !socio.plan.accesos) return null;
    return socio.plan.accesos[clase.tipoClaseId] || null;
  }

  function evaluateStep2Socio(socio, clase) {
    if (!socio || !clase) return { canAdvance: false, level: 'none', msg: '' };
    if (!socio.cuotaPaga) return { canAdvance: false, level: 'error', msg: 'Membresía con cuota pendiente de pago.' };

    const acceso = getAccesoSocioParaClase(socio, clase);
    if (!acceso) {
      return {
        canAdvance: false,
        level: 'error',
        msg: !socio.plan.incluyeClases ? 'Su plan solo habilita Musculación' : `Su plan no incluye clases de ${clase.category}.`
      };
    }

    const enEstaClase = repo.getReservasActivasSocio(socio.id).filter((r) => r.claseId === clase.id);
    if (enEstaClase.length > 0) {
      const turnosOcupados = [...new Set(enEstaClase.map((r) => `${r.diasLabel || DateUtils.formatShort(r.fecha)} (${r.turno} hs)`))].join(', ');
      return {
        canAdvance: true,
        level: 'warning',
        msg: `Atención: ya registra inscripción en ${clase.name} (${turnosOcupados}). No podrá duplicar el mismo día y horario.`
      };
    }

    return {
      canAdvance: true,
      level: 'ok',
      msg: `Socio habilitado. Las reservas hasta el ${DateUtils.formatDMY(socio.cuotaPagadaHasta)} quedarán Confirmadas.`
    };
  }

  function renderStep2Socio() {
    const cls = wizardState.clase;
    if (cls) {
      document.getElementById('step2ClassEmoji').textContent = cls.pillEmoji;
      document.getElementById('step2ClassName').textContent = cls.name;
      document.getElementById('step2ClassSchedule').textContent = cls.schedule;
      document.getElementById('step2ClassSpots').textContent = `Capacidad: ${cls.spotsSummary}`;
    }

    const emptyState = document.getElementById('step2EmptySocioState');
    const socioCard = document.getElementById('step2SocioCard');
    const socio = wizardState.socio;

    if (!socio) {
      emptyState.classList.remove('hidden');
      socioCard.classList.add('hidden');
      nextBtn.disabled = true;
      return;
    }

    emptyState.classList.add('hidden');
    socioCard.classList.remove('hidden');
    document.getElementById('step2SocioName').textContent = socio.name;
    document.getElementById('step2SocioMeta').textContent = `DNI ${socio.dni} · ${socio.code}`;

    const cuotaBadge = document.getElementById('step2SocioCuotaBadge');
    cuotaBadge.className = socio.cuotaPaga
      ? 'px-3 py-1 rounded-lg text-xs font-extrabold bg-emerald-100 text-[#006B4D]'
      : 'px-3 py-1 rounded-lg text-xs font-extrabold bg-rose-100 text-rose-800';
    cuotaBadge.textContent = socio.cuotaPaga ? '✓ Cuota al día' : '✗ Cuota pendiente';

    document.getElementById('step2SocioPlanName').textContent = socio.plan.nombre;
    const acceso = getAccesoSocioParaClase(socio, cls);
    document.getElementById('step2SocioPlanScope').textContent = acceso
      ? (acceso.maxClasesSemana === null ? `${cls.category}: Ilimitado (Pase Libre)` : `${cls.category}: hasta ${acceso.maxClasesSemana} días/sem`)
      : socio.plan.alcance;
    document.getElementById('step2SocioPaidUntil').textContent = DateUtils.formatDMY(socio.cuotaPagadaHasta);

    const grupos = agruparReservasSocio(socio.id);
    const resContainer = document.getElementById('step2SocioCurrentReservations');
    resContainer.innerHTML = grupos.length === 0
      ? `<span class="text-xs font-bold text-slate-500 col-span-2">No registra reservas activas actualmente.</span>`
      : grupos.map((g) => {
          const isWait = g.estado === 'EN_ESPERA';
          return `
            <div class="px-3 py-1.5 rounded-lg ${isWait ? 'bg-indigo-100 text-indigo-950' : 'bg-purple-100 text-purple-900'} flex items-center justify-between gap-2">
              <span class="truncate">${isWait ? '⏳ [Espera]' : '📅'} ${g.claseNombre}: ${g.diasLabel} (${g.turno} hs)</span>
              <div class="flex items-center gap-1.5 shrink-0">
                <span class="text-[10px] px-1.5 py-0.5 rounded bg-white/80">${g.count} ses.</span>
                <button type="button" data-step2-cancel-batch="${g.batchId}" data-step2-clase-id="${g.claseId}" title="Dar de baja reserva" class="text-rose-700 hover:text-rose-900 font-black cursor-pointer">×</button>
              </div>
            </div>`;
        }).join('');

    const check = evaluateStep2Socio(socio, cls);
    const alertEl = document.getElementById('step2ValidationAlert');
    alertEl.classList.remove('hidden');
    if (check.level === 'error') {
      alertEl.className = 'px-3.5 py-2.5 rounded-xl bg-rose-100 border border-rose-200 text-rose-900 text-xs sm:text-sm font-extrabold flex items-center gap-2';
      alertEl.innerHTML = `<span class="material-symbols-outlined text-[18px]">error</span><span>${check.msg}</span>`;
    } else if (check.level === 'warning') {
      alertEl.className = 'px-3.5 py-2.5 rounded-xl bg-amber-100 border border-amber-300 text-amber-950 text-xs sm:text-sm font-extrabold flex items-center gap-2';
      alertEl.innerHTML = `<span class="material-symbols-outlined text-[18px]">info</span><span>${check.msg}</span>`;
    } else {
      alertEl.className = 'px-3.5 py-2.5 rounded-xl bg-emerald-100 border border-emerald-300 text-[#006B4D] text-xs sm:text-sm font-extrabold flex items-center gap-2';
      alertEl.innerHTML = `<span class="material-symbols-outlined text-[18px]">verified</span><span>${check.msg}</span>`;
    }

    nextBtn.disabled = !check.canAdvance;
  }

  function renderStep2ClientDropdown(query = '') {
    const q = query.toLowerCase().trim();
    const matches = repo.getClientes().filter((u) => u.name.toLowerCase().includes(q) || (u.dni || '').includes(q));
    step2Dropdown.innerHTML = matches.length > 0
      ? matches.map((u) => `
          <li data-step2-client="${u.id}" class="px-4 py-3 hover:bg-blue-50 cursor-pointer flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-sm sm:text-base font-extrabold text-[#17263B] truncate m-0">${u.name}</p>
              <p class="text-xs font-bold text-slate-600 truncate m-0">DNI ${u.dni} · ${u.code} · ${u.plan.nombre}</p>
            </div>
            <span class="text-xs font-extrabold ${u.cuotaPaga ? 'text-[#006B4D] bg-emerald-100' : 'text-rose-800 bg-rose-100'} px-2.5 py-1 rounded-lg shrink-0">${u.cuotaPaga ? 'Al día' : 'Cuota pendiente'}</span>
          </li>`).join('')
      : `<li class="px-4 py-3 text-xs font-bold text-slate-500">No se encontraron socios</li>`;
    step2Dropdown.classList.remove('hidden');
  }

  step2SearchInput?.addEventListener('focus', () => renderStep2ClientDropdown(step2SearchInput.value));
  step2SearchInput?.addEventListener('input', (e) => renderStep2ClientDropdown(e.target.value));

  step2Dropdown?.addEventListener('click', (e) => {
    const li = e.target.closest('[data-step2-client]');
    if (!li) return;
    const found = repo.getClienteById(li.getAttribute('data-step2-client'));
    if (found) {
      wizardState.socio = found;
      wizardState.hasProgress = true;
      step2SearchInput.value = '';
      step2Dropdown.classList.add('hidden');
      const acceso = getAccesoSocioParaClase(found, wizardState.clase);
      if (acceso && acceso.maxClasesSemana && wizardState.weekDays.length > acceso.maxClasesSemana) {
        wizardState.weekDays = wizardState.weekDays.slice(0, acceso.maxClasesSemana);
      }
      renderStep2Socio();
    }
  });

  document.getElementById('step2ClearSocioBtn')?.addEventListener('click', () => {
    wizardState.socio = null;
    renderStep2Socio();
    step2SearchInput?.focus();
  });

  document.getElementById('step2SocioCurrentReservations')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-step2-cancel-batch]');
    if (!btn) return;
    const batchId = btn.getAttribute('data-step2-cancel-batch');
    const cls = repo.getClaseById(btn.getAttribute('data-step2-clase-id'));
    openCancelReasonModal({
      type: 'batch',
      batchId,
      summary: `${wizardState.socio?.name || 'Socio'} · Lote en ${cls?.name || 'Actividad'}`
    });
  });

  // =========================================================================
  // G. PASO 3: CONFIGURAR RESERVA (POR DÍA, SEMANAL, MENSUAL + CALENDARIO)
  // =========================================================================
  function getTargetDatesForCurrentModality() {
    const cls = wizardState.clase;
    if (!cls) return [];
    if (wizardState.modality === 'dia') return wizardState.singleDate ? [wizardState.singleDate] : [];
    if (wizardState.modality === 'semanal') {
      const validDays = wizardState.weekDays.filter((d) => (cls.allowedDays || []).includes(d));
      return DateUtils.getDatesInRange(wizardState.weekStart, wizardState.weekEnd, validDays);
    }
    if (wizardState.modality === 'mensual') {
      return [...wizardState.monthlyDates].filter((iso) => (cls.allowedDays || []).includes(DateUtils.parseISO(iso).getDay())).sort();
    }
    return [];
  }

  function evaluateStep3Reservations() {
    const cls = wizardState.clase;
    const socio = wizardState.socio;
    const turno = wizardState.turno;
    const dates = getTargetDatesForCurrentModality();

    if (!cls || !socio) return { ok: false, errorMsg: 'Faltan datos de clase o socio.', items: [] };
    if (dates.length === 0) return { ok: false, errorMsg: 'Seleccioná al menos una fecha válida en la que se dicte la actividad.', items: [] };

    const acceso = getAccesoSocioParaClase(socio, cls);
    if (!acceso) return { ok: false, errorMsg: `Su plan no incluye clases de ${cls.category}.`, items: [] };
    const maxSemTipo = acceso.maxClasesSemana;

    const isRescheduling = wizardState.entryMode === 'RESCHEDULE' && Boolean(wizardState.reschedulingReservaId);
    const existingSocioRes = repo.getReservasActivasSocio(socio.id).filter((r) => !isRescheduling || r.id !== wizardState.reschedulingReservaId);

    const weekCountsTipo = {};
    existingSocioRes.forEach((r) => {
      if (r.tipoClaseId === cls.tipoClaseId) {
        const wk = DateUtils.getWeekKey(r.fecha);
        weekCountsTipo[wk] = (weekCountsTipo[wk] || 0) + 1;
      }
    });

    const items = [];
    let firstConflict = null;

    for (const f of dates) {
      const spotInfo = repo.getShiftSpotInfo(cls, turno, f);
      if (!spotInfo.exists || !spotInfo.horario) {
        firstConflict = firstConflict || `El ${DateUtils.formatShort(f)} no existe el turno de las ${turno} hs para ${cls.name}.`;
        continue;
      }

      if (isRescheduling && wizardState.reschedulingOriginal && f === wizardState.reschedulingOriginal.fecha && spotInfo.horario.id === wizardState.reschedulingOriginal.horarioId) {
        firstConflict = firstConflict || 'Seleccioná una fecha u horario distinto al turno actual para reprogramar.';
      }

      const sameSlot = existingSocioRes.find(
        (r) => r.fecha === f && DateUtils.timesOverlap(r.turno, r.horaFin, spotInfo.horario.horaInicio, spotInfo.horario.horaFin)
      );
      if (sameSlot) {
        if (sameSlot.claseId === cls.id) {
          firstConflict = firstConflict || (sameSlot.estado === 'EN_ESPERA'
            ? `Ya figura en lista de espera en ${cls.name} el ${DateUtils.formatShort(f)} a las ${turno} hs.`
            : `Reserva duplicada: ya está inscripto en ${cls.name} el ${DateUtils.formatShort(f)} a las ${turno} hs.`);
        } else {
          firstConflict = firstConflict || `Conflicto de horario: ya tiene ${sameSlot.claseNombre} el ${DateUtils.formatShort(f)} (${sameSlot.turno} hs).`;
        }
      }

      if (maxSemTipo !== null && maxSemTipo !== undefined) {
        const wk = DateUtils.getWeekKey(f);
        const batchInSameWeek = dates.filter((d) => DateUtils.getWeekKey(d) === wk).length;
        if ((weekCountsTipo[wk] || 0) + batchInSameWeek > maxSemTipo) {
          firstConflict = firstConflict || `Según su plan, solo puede reservar hasta ${maxSemTipo} cupos por semana en ${cls.category}.`;
        }
      }

      let estadoFinal = socio.cuotaPagadaHasta && f <= socio.cuotaPagadaHasta ? 'CONFIRMADA' : 'PROVISIONAL';
      let posicionCola = null;
      if (spotInfo.isFull) {
        estadoFinal = 'EN_ESPERA';
        posicionCola = repo.getPosicionEnEspera(cls.id, turno, f);
      }

      items.push({ fecha: f, turno, horarioId: spotInfo.horario.id, estado: estadoFinal, posicionCola });
    }

    return { ok: !firstConflict && items.length > 0, errorMsg: firstConflict, items };
  }

  function renderStep3Config() {
    const cls = wizardState.clase;
    const socio = wizardState.socio;
    if (!cls || !socio) return;

    document.getElementById('step3ClassEmoji').textContent = cls.pillEmoji;
    document.getElementById('step3ClassName').textContent = cls.name;
    document.getElementById('step3ClassMeta').textContent = `${cls.schedule} · ${cls.trainer}`;

    document.getElementById('step3SocioName').textContent = socio.name;
    document.getElementById('step3SocioMeta').textContent = `${socio.plan.nombre} · Cuota hasta ${DateUtils.formatDMY(socio.cuotaPagadaHasta)}`;

    const isRescheduling = wizardState.entryMode === 'RESCHEDULE' && Boolean(wizardState.reschedulingOriginal);
    const reschBanner = document.getElementById('step3RescheduleBanner');
    if (reschBanner) {
      reschBanner.classList.toggle('hidden', !isRescheduling);
      if (isRescheduling) {
        document.getElementById('step3RescheduleText').textContent =
          `Reprogramando: ${cls.name} · ${DateUtils.formatShort(wizardState.reschedulingOriginal.fecha)} (${wizardState.reschedulingOriginal.turno} hs)`;
      }
    }

    document.querySelectorAll('#step3ModalityTabs .mod-tab').forEach((btn) => {
      const m = btn.getAttribute('data-modality');
      const disabledInResch = isRescheduling && m !== 'dia';
      btn.disabled = disabledInResch;
      btn.className = m === wizardState.modality
        ? 'mod-tab h-full px-2 rounded-lg text-xs sm:text-sm font-extrabold bg-[#008F65] text-white shadow-sm cursor-pointer'
        : disabledInResch
        ? 'mod-tab h-full px-2 rounded-lg text-xs sm:text-sm font-extrabold text-slate-300 cursor-not-allowed'
        : 'mod-tab h-full px-2 rounded-lg text-xs sm:text-sm font-extrabold text-[#17263B] cursor-pointer';
    });

    document.getElementById('dateControlDia')?.classList.toggle('hidden', wizardState.modality !== 'dia');
    document.getElementById('dateControlSemanal')?.classList.toggle('hidden', wizardState.modality !== 'semanal');
    document.getElementById('dateControlMensual')?.classList.toggle('hidden', wizardState.modality !== 'mensual');
    document.getElementById('extraControlSemanal')?.classList.toggle('hidden', wizardState.modality !== 'semanal');
    document.getElementById('extraControlMensual')?.classList.toggle('hidden', wizardState.modality !== 'mensual');

    document.getElementById('labelSelectedDateDia').textContent = DateUtils.formatFullDate(wizardState.singleDate);
    document.getElementById('labelSemanalDesde').textContent = DateUtils.formatDMY(wizardState.weekStart);
    document.getElementById('labelSemanalHasta').textContent = DateUtils.formatDMY(wizardState.weekEnd);

    const diasNombres = [
      { d: 1, label: 'Lun' }, { d: 2, label: 'Mar' }, { d: 3, label: 'Mié' },
      { d: 4, label: 'Jue' }, { d: 5, label: 'Vie' }, { d: 6, label: 'Sáb' }
    ];

    document.getElementById('semanalDaysPills').innerHTML = diasNombres.map(({ d, label }) => {
      const taught = (cls.allowedDays || []).includes(d);
      if (!taught) return `<button type="button" disabled class="py-1.5 rounded-lg text-xs font-extrabold bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed">${label}</button>`;
      const selected = wizardState.weekDays.includes(d);
      return `<button type="button" data-sem-day="${d}" class="py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${selected ? 'bg-[#008F65] text-white border border-[#008F65]' : 'bg-white text-[#17263B] border border-slate-300'}">${label}</button>`;
    }).join('');

    const finMes = DateUtils.addDays(HOY_ISO, 30);
    const validMonthly = getTargetDatesForCurrentModality();
    document.getElementById('labelMensualDesde').textContent = validMonthly.length > 0 ? DateUtils.formatDMY(validMonthly[0]) : DateUtils.formatDMY(HOY_ISO);
    document.getElementById('labelMensualHasta').textContent = validMonthly.length > 0 ? DateUtils.formatDMY(validMonthly[validMonthly.length - 1]) : DateUtils.formatDMY(finMes);

    document.getElementById('mensualQuickWeekdays').innerHTML = diasNombres.map(({ d, label }) => {
      const taught = (cls.allowedDays || []).includes(d);
      if (!taught) return `<button type="button" disabled class="py-1.5 rounded-lg text-xs font-extrabold bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed">${label}</button>`;
      const datesOfDay = DateUtils.getDatesInRange(HOY_ISO, finMes, [d]);
      const isAllSelected = datesOfDay.length > 0 && datesOfDay.every((iso) => wizardState.monthlyDates.includes(iso));
      return `<button type="button" data-month-weekday="${d}" class="py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${isAllSelected ? 'bg-[#008F65] text-white border border-[#008F65]' : 'bg-white text-[#17263B] border border-slate-300'}">${label}</button>`;
    }).join('');

    renderStep3ShiftSelect();

    const evalRes = evaluateStep3Reservations();
    const conflictEl = document.getElementById('step3ConflictAlert');
    if (evalRes.errorMsg) {
      conflictEl.classList.remove('hidden');
      conflictEl.innerHTML = `<span class="material-symbols-outlined text-[18px] shrink-0">error</span><span>${evalRes.errorMsg}</span>`;
    } else {
      conflictEl.classList.add('hidden');
    }

    document.getElementById('step3PreviewTotalBadge').textContent = `${evalRes.items.length} ${evalRes.items.length === 1 ? 'reserva' : 'reservas'}`;
    const confC = evalRes.items.filter((i) => i.estado === 'CONFIRMADA').length;
    const provC = evalRes.items.filter((i) => i.estado === 'PROVISIONAL').length;
    const waitC = evalRes.items.filter((i) => i.estado === 'EN_ESPERA').length;

    document.getElementById('step3PreviewStatusBreakdown').innerHTML = `
      ${confC > 0 ? `<span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#006B4D]">✓ ${confC} Confirmada(s)</span>` : ''}
      ${provC > 0 ? `<span class="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">⏳ ${provC} Pendiente(s) de pago</span>` : ''}
      ${waitC > 0 ? `<span class="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-300">📋 ${waitC} En lista de espera</span>` : ''}`;

    document.getElementById('step3ProvisionalNotice')?.classList.toggle('hidden', provC === 0);
    document.getElementById('step3WaitlistNotice')?.classList.toggle('hidden', waitC === 0);

    const canRemove = wizardState.modality === 'mensual';
    document.getElementById('step3PreviewList').innerHTML = evalRes.items.length > 0
      ? evalRes.items.map((item) => {
          const isWait = item.estado === 'EN_ESPERA';
          const isConf = item.estado === 'CONFIRMADA';
          const boxCls = isWait ? 'bg-indigo-50 border-indigo-300 text-indigo-950' : isConf ? 'bg-white border-emerald-300 text-[#17263B]' : 'bg-amber-50 border-amber-300 text-amber-950';
          const tagCls = isWait ? 'bg-indigo-200/80 text-indigo-950' : isConf ? 'bg-emerald-100 text-[#006B4D]' : 'bg-amber-200/80 text-amber-950';
          const tagTxt = isWait ? `Espera #${item.posicionCola || 1}` : isConf ? 'Confirmada' : 'Provisional';
          return `
            <div class="px-2.5 py-1 rounded-lg border text-xs font-extrabold flex items-center gap-1.5 ${boxCls}">
              <span>${DateUtils.formatShort(item.fecha)} · ${item.turno} hs</span>
              <span class="text-[10px] px-1.5 rounded ${tagCls}">${tagTxt}</span>
              ${canRemove ? `<button type="button" data-remove-month-date="${item.fecha}" title="Quitar fecha" class="text-slate-400 hover:text-rose-600 font-black ml-0.5 cursor-pointer">×</button>` : ''}
            </div>`;
        }).join('')
      : `<span class="text-xs font-bold text-slate-500">Seleccioná fechas para previsualizar las reservas.</span>`;

    nextBtn.disabled = !evalRes.ok;
  }

  function renderStep3ShiftSelect() {
    const cls = wizardState.clase;
    const socio = wizardState.socio;
    const selectEl = document.getElementById('step3ShiftSelect');
    if (!cls || !socio || !selectEl) return;

    const targetDates = getTargetDatesForCurrentModality();
    const isRescheduling = wizardState.entryMode === 'RESCHEDULE' && Boolean(wizardState.reschedulingReservaId);
    const existingSocioRes = repo.getReservasActivasSocio(socio.id).filter((r) => !isRescheduling || r.id !== wizardState.reschedulingReservaId);

    const shifts = getShiftsForDates(cls, wizardState.modality === 'dia' ? [wizardState.singleDate] : targetDates);
    if (!shifts.includes(wizardState.turno) && shifts.length > 0) wizardState.turno = shifts[0];

    if (shifts.length === 0) {
      selectEl.innerHTML = `<option value="">Sin horarios disponibles</option>`;
      return;
    }

    selectEl.innerHTML = shifts.map((shift) => {
      const sel = wizardState.turno === shift ? 'selected' : '';
      if (isRescheduling && wizardState.reschedulingOriginal && wizardState.singleDate === wizardState.reschedulingOriginal.fecha && shift === wizardState.reschedulingOriginal.turno) {
        return `<option value="${shift}" ${sel}>${shift} hs · Turno actual</option>`;
      }

      const conflictRes = existingSocioRes.find((r) => {
        if (!targetDates.includes(r.fecha)) return false;
        const h = repo.findHorarioForDateAndShift(cls, r.fecha, shift);
        return h && DateUtils.timesOverlap(r.turno, r.horaFin, h.horaInicio, h.horaFin);
      });
      if (conflictRes) return `<option value="${shift}" ${sel}>${shift} hs · Conflicto (${conflictRes.claseNombre})</option>`;

      if (wizardState.modality === 'dia' && wizardState.singleDate) {
        const spot = repo.getShiftSpotInfo(cls, shift, wizardState.singleDate);
        if (!spot.exists) return `<option value="${shift}" disabled>${shift} hs · No disponible</option>`;
        return spot.isFull
          ? `<option value="${shift}" ${sel}>${shift} hs · Completo (${spot.taken}/${spot.total} · Lista de espera)</option>`
          : `<option value="${shift}" ${sel}>${shift} hs · ${spot.free} libres (${spot.taken}/${spot.total})</option>`;
      }

      if (targetDates.length === 0) return `<option value="${shift}" ${sel}>${shift} hs · ${cls.spotsSummary}</option>`;
      const spotsPerDate = targetDates.map((f) => repo.getShiftSpotInfo(cls, shift, f));
      const missingCount = spotsPerDate.filter((s) => !s.exists).length;
      if (missingCount > 0) return `<option value="${shift}" ${sel}>${shift} hs · No se dicta en ${missingCount} fecha(s)</option>`;
      const fullCount = spotsPerDate.filter((s) => s.isFull).length;
      if (fullCount === targetDates.length) return `<option value="${shift}" ${sel}>${shift} hs · Completo (Lista de espera)</option>`;
      if (fullCount > 0) return `<option value="${shift}" ${sel}>${shift} hs · Disponible (${fullCount} fecha/s en espera)</option>`;
      return `<option value="${shift}" ${sel}>${shift} hs · Disponible (mín. ${Math.min(...spotsPerDate.map((s) => s.free))} libres)</option>`;
    }).join('');
  }

  document.querySelectorAll('#step3ModalityTabs .mod-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      wizardState.modality = btn.getAttribute('data-modality');
      wizardState.hasProgress = true;
      floatingCal.classList.add('hidden');
      renderStep3Config();
    });
  });

  document.getElementById('step3ShiftSelect')?.addEventListener('change', (e) => {
    wizardState.turno = e.target.value;
    wizardState.hasProgress = true;
    renderStep3Config();
  });

  document.getElementById('semanalDaysPills')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sem-day]');
    if (!btn) return;
    const d = parseInt(btn.getAttribute('data-sem-day'), 10);
    wizardState.weekDays = wizardState.weekDays.includes(d) ? wizardState.weekDays.filter((x) => x !== d) : [...wizardState.weekDays, d];
    wizardState.hasProgress = true;
    renderStep3Config();
  });

  document.getElementById('btnPresetProx7')?.addEventListener('click', () => {
    wizardState.weekStart = HOY_ISO;
    wizardState.weekEnd = DateUtils.addDays(HOY_ISO, 6);
    renderStep3Config();
  });

  document.getElementById('btnPresetProxSem')?.addEventListener('click', () => {
    const proxLun = DateUtils.nextMondayISO(HOY_ISO);
    wizardState.weekStart = proxLun;
    wizardState.weekEnd = DateUtils.addDays(proxLun, 6);
    renderStep3Config();
  });

  document.getElementById('mensualQuickWeekdays')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-month-weekday]');
    if (!btn) return;
    const wd = parseInt(btn.getAttribute('data-month-weekday'), 10);
    const datesOfDay = DateUtils.getDatesInRange(HOY_ISO, DateUtils.addDays(HOY_ISO, 30), [wd]);
    const isAllSelected = datesOfDay.every((iso) => wizardState.monthlyDates.includes(iso));
    wizardState.monthlyDates = isAllSelected
      ? wizardState.monthlyDates.filter((iso) => !datesOfDay.includes(iso))
      : [...new Set([...wizardState.monthlyDates, ...datesOfDay])].sort();
    wizardState.hasProgress = true;
    renderStep3Config();
  });

  document.getElementById('step3PreviewList')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove-month-date]');
    if (!btn) return;
    wizardState.monthlyDates = wizardState.monthlyDates.filter((d) => d !== btn.getAttribute('data-remove-month-date'));
    renderStep3Config();
  });

  // =========================================================================
  // H. CALENDARIO EMERGENTE DESPLEGABLE (POPOVER)
  // =========================================================================
  function toggleCalendarPopover(mode) {
    if (wizardState.calOpenFor === mode && !floatingCal.classList.contains('hidden')) {
      floatingCal.classList.add('hidden');
      wizardState.calOpenFor = null;
      return;
    }
    wizardState.calOpenFor = mode;
    floatingCal.classList.remove('hidden');
    renderFloatingCalendar();
  }

  function renderFloatingCalendar() {
    const cls = wizardState.clase;
    const socio = wizardState.socio;
    if (!cls || !socio) return;

    const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    document.getElementById('calMonthYearLabel').textContent = `${meses[wizardState.calMonth]} ${wizardState.calYear}`;

    const firstDay = new Date(wizardState.calYear, wizardState.calMonth, 1).getDay();
    const daysInMonth = new Date(wizardState.calYear, wizardState.calMonth + 1, 0).getDate();
    const existingSocioRes = repo.getReservasActivasSocio(socio.id);

    let html = '<div></div>'.repeat(firstDay);
    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(wizardState.calYear, wizardState.calMonth, day);
      const iso = DateUtils.toISO(dateObj);
      const isAllowed = iso >= HOY_ISO && (cls.allowedDays || []).includes(dateObj.getDay());
      const spotOnDate = isAllowed ? repo.getShiftSpotInfo(cls, wizardState.turno, iso) : { exists: false, isFull: false };
      const hasConflict = spotOnDate.horario && existingSocioRes.some(
        (r) => r.fecha === iso && DateUtils.timesOverlap(r.turno, r.horaFin, spotOnDate.horario.horaInicio, spotOnDate.horario.horaFin)
      );

      let isSelected = false;
      if (wizardState.calOpenFor === 'dia') isSelected = wizardState.singleDate === iso;
      else if (wizardState.calOpenFor === 'semanal-desde' || wizardState.calOpenFor === 'semanal-hasta') isSelected = iso >= wizardState.weekStart && iso <= wizardState.weekEnd;
      else if (wizardState.calOpenFor === 'mensual') isSelected = wizardState.monthlyDates.includes(iso);

      const isProv = socio.cuotaPagadaHasta && iso > socio.cuotaPagadaHasta;

      if (!isAllowed) {
        html += `<button type="button" disabled class="h-8 rounded-lg text-xs font-bold text-slate-300 bg-slate-50 cursor-not-allowed">${day}</button>`;
      } else {
        const btnStyle = isSelected
          ? 'bg-[#008F65] text-white font-extrabold shadow-sm'
          : hasConflict
          ? 'bg-rose-50 text-rose-700 border border-rose-200 font-extrabold'
          : spotOnDate.isFull
          ? 'bg-indigo-100 hover:bg-indigo-200 text-indigo-900 border border-indigo-300 font-extrabold'
          : isProv
          ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-extrabold'
          : 'bg-emerald-50/70 hover:bg-emerald-100 text-[#17263B] font-extrabold';
        html += `<button type="button" data-cal-date="${iso}" title="${spotOnDate.isFull ? 'Turno completo (Lista de espera)' : ''}" class="h-8 rounded-lg text-xs transition-colors cursor-pointer relative ${btnStyle}">${day}</button>`;
      }
    }
    document.getElementById('calDaysGrid').innerHTML = html;
  }

  document.getElementById('btnToggleCalendarDia')?.addEventListener('click', () => toggleCalendarPopover('dia'));
  document.getElementById('btnSemanalDesde')?.addEventListener('click', () => toggleCalendarPopover('semanal-desde'));
  document.getElementById('btnSemanalHasta')?.addEventListener('click', () => toggleCalendarPopover('semanal-hasta'));
  document.getElementById('btnMensualDesde')?.addEventListener('click', () => toggleCalendarPopover('mensual'));
  document.getElementById('btnMensualHasta')?.addEventListener('click', () => toggleCalendarPopover('mensual'));
  document.getElementById('calClosePopoverBtn')?.addEventListener('click', () => {
    floatingCal.classList.add('hidden');
    wizardState.calOpenFor = null;
  });

  document.getElementById('calPrevMonthBtn')?.addEventListener('click', () => {
    if (--wizardState.calMonth < 0) { wizardState.calMonth = 11; wizardState.calYear -= 1; }
    renderFloatingCalendar();
  });
  document.getElementById('calNextMonthBtn')?.addEventListener('click', () => {
    if (++wizardState.calMonth > 11) { wizardState.calMonth = 0; wizardState.calYear += 1; }
    renderFloatingCalendar();
  });

  document.getElementById('calDaysGrid')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cal-date]');
    if (!btn) return;
    const iso = btn.getAttribute('data-cal-date');
    wizardState.hasProgress = true;

    if (wizardState.calOpenFor === 'dia') {
      wizardState.singleDate = iso;
      floatingCal.classList.add('hidden');
      wizardState.calOpenFor = null;
    } else if (wizardState.calOpenFor === 'semanal-desde') {
      wizardState.weekStart = iso;
      wizardState.weekEnd = DateUtils.addDays(iso, 6);
      floatingCal.classList.add('hidden');
      wizardState.calOpenFor = null;
    } else if (wizardState.calOpenFor === 'semanal-hasta') {
      const calcStart = DateUtils.addDays(iso, -6);
      wizardState.weekStart = calcStart < HOY_ISO ? HOY_ISO : calcStart;
      wizardState.weekEnd = iso;
      floatingCal.classList.add('hidden');
      wizardState.calOpenFor = null;
    } else if (wizardState.calOpenFor === 'mensual') {
      wizardState.monthlyDates = wizardState.monthlyDates.includes(iso)
        ? wizardState.monthlyDates.filter((d) => d !== iso)
        : [...wizardState.monthlyDates, iso].sort();
      renderFloatingCalendar();
    }
    renderStep3Config();
  });

  // =========================================================================
  // I. NAVEGACIÓN DEL WIZARD Y CONFIRMACIÓN EN MYSQL
  // =========================================================================
  backBtn?.addEventListener('click', () => {
    if (wizardState.step > 1) {
      wizardState.step -= 1;
      renderWizardStep();
    }
  });

  nextBtn?.addEventListener('click', async () => {
    if (wizardState.step === 1) {
      if (!wizardState.clase) return;
      wizardState.step = 2;
      renderWizardStep();
      return;
    }
    if (wizardState.step === 2) {
      if (!evaluateStep2Socio(wizardState.socio, wizardState.clase).canAdvance) return;
      wizardState.step = 3;
      renderWizardStep();
      return;
    }
    if (wizardState.step === 3) {
      const finalCheck = evaluateStep3Reservations();
      if (!finalCheck.ok) {
        renderStep3Config();
        showToast('No se pudo confirmar', finalCheck.errorMsg || 'Revisá los conflictos indicados.', false);
        return;
      }

      nextBtn.disabled = true;
      try {
        if (wizardState.entryMode === 'RESCHEDULE' && wizardState.reschedulingReservaId) {
          const item = finalCheck.items[0];
          const res = await repo.reprogramarReserva(wizardState.reschedulingReservaId, item.fecha, item.horarioId);
          renderClasses();
          floatingCal.classList.add('hidden');
          wizardModal.classList.add('hidden');

          if (res.promoted) {
            showToast(
              'Turno reprogramado + Promoción FIFO',
              `${wizardState.socio.name} pasó a ${DateUtils.formatShort(item.fecha)} (${item.turno} hs). ${res.promoted.socioNombre} subió de lista de espera.`,
              true,
              [res.promoted]
            );
          } else {
            const waitTxt = res.nuevoEstado === 'EN_ESPERA' ? ' (en lista de espera)' : '';
            showToast('Turno reprogramado', `${wizardState.socio.name} pasó al ${DateUtils.formatShort(item.fecha)} a las ${item.turno} hs${waitTxt}.`, true);
          }
          return;
        }

        const diasResumen = wizardState.modality === 'dia'
          ? DateUtils.formatShort(wizardState.singleDate)
          : `${finalCheck.items.length} fechas (${wizardState.modality})`;
        const sesiones = finalCheck.items.map((item) => ({ fecha: item.fecha, horarioId: item.horarioId }));
        const resp = await repo.guardarNuevasReservas(wizardState.clase.id, wizardState.socio.id, sesiones, diasResumen);

        renderClasses();
        floatingCal.classList.add('hidden');
        wizardModal.classList.add('hidden');

        const creadas = resp.creadas || [];
        const waitCount = creadas.filter((e) => e === 'EN_ESPERA').length;
        const provCount = creadas.filter((e) => e === 'PROVISIONAL').length;

        if (waitCount > 0) {
          showToast('Anotado en lista de espera', `${wizardState.socio.name} ingresó en lista de espera para ${wizardState.clase.name} (${wizardState.turno} hs · ${waitCount} fecha/s).`, true);
        } else {
          const extraMsg = provCount > 0 ? ` (${provCount} provisionales pendientes de pago)` : '';
          showToast('¡Inscripción registrada!', `${wizardState.socio.name} inscripto en ${wizardState.clase.name} · ${creadas.length} reserva(s) a las ${wizardState.turno} hs${extraMsg}.`, true);
        }
      } catch (err) {
        showToast('No se pudo guardar en MySQL', err.message, false);
        try {
          await repo.syncFromServer();
          wizardState.clase = repo.getClaseById(wizardState.clase?.id);
          wizardState.socio = repo.getClienteById(wizardState.socio?.id);
        } catch (_) {}
        renderStep3Config();
      }
    }
  });

  document.getElementById('wizardCloseXBtn')?.addEventListener('click', attemptCloseWizard);
  document.getElementById('wizardBackdrop')?.addEventListener('click', attemptCloseWizard);
  document.getElementById('openQuickReserveBtn')?.addEventListener('click', startWizardFromGeneralButton);

  // =========================================================================
  // J. MODAL DE VER DETALLES CON FILTRO POR FECHA Y HORARIO
  // =========================================================================
  const detailsModal = document.getElementById('detailsModal');
  const detailFilterDate = document.getElementById('detailFilterDate');
  const detailFilterShift = document.getElementById('detailFilterShift');
  const btnDetailClearFilters = document.getElementById('btnDetailClearFilters');

  let activeDetailClaseId = null;
  let activeDetailTab = 'inscriptos';
  let activeDetailDate = 'all';
  let activeDetailShift = 'all';

  function populateDetailFilters(cls) {
    if (!cls) return;
    const todasActivas = repo.getReservasPorClase(cls.id);
    const todasEspera = repo.getListaEsperaPorClase(cls.id);
    const proximas = DateUtils.getDatesInRange(HOY_ISO, DateUtils.addDays(HOY_ISO, 14), cls.allowedDays || []);
    const fechasOrdenadas = [...new Set([...proximas, ...todasActivas.map((r) => r.fecha), ...todasEspera.map((r) => r.fecha)])].sort();

    detailFilterDate.innerHTML = `<option value="all">Todas las fechas</option>` + fechasOrdenadas.map((iso) => {
      const insC = todasActivas.filter((r) => r.fecha === iso).length;
      const espC = todasEspera.filter((r) => r.fecha === iso).length;
      const tag = insC > 0 || espC > 0 ? ` (${insC} ins.${espC > 0 ? ` · ${espC} esp.` : ''})` : '';
      return `<option value="${iso}">${DateUtils.formatShort(iso)}/${iso.slice(0, 4)}${tag}</option>`;
    }).join('');

    detailFilterShift.innerHTML = `<option value="all">Todos los horarios</option>` + (cls.shifts || []).map((s) => `<option value="${s}">${s} hs</option>`).join('');
    detailFilterDate.value = activeDetailDate;
    detailFilterShift.value = activeDetailShift;
  }

  function openDetailsModal(cls) {
    activeDetailClaseId = cls.id;
    activeDetailTab = 'inscriptos';
    activeDetailDate = 'all';
    activeDetailShift = 'all';

    document.getElementById('detailTitle').textContent = cls.name;
    document.getElementById('detailCategory').textContent = cls.category;
    document.getElementById('detailDescription').textContent = cls.description;
    document.getElementById('detailTrainer').textContent = cls.trainer;
    document.getElementById('detailTime').textContent = cls.schedule;
    document.getElementById('detailImage').src = cls.image;

    populateDetailFilters(cls);
    renderEnrolledListInModal(cls.id);

    const actionBtn = document.getElementById('detailActionEnrollBtn');
    if (actionBtn) {
      actionBtn.onclick = () => {
        detailsModal.classList.add('hidden');
        startWizardFromClassCard(cls);
      };
    }
    detailsModal.classList.remove('hidden');
  }

  function renderEnrolledListInModal(claseId) {
    const cls = repo.getClaseById(claseId);
    if (!cls) return;

    const listEl = document.getElementById('detailEnrolledList');
    const spotBadge = document.getElementById('detailSessionSpotBadge');
    const detailSpotsEl = document.getElementById('detailSpots');

    const matchesFilter = (r) =>
      (activeDetailDate === 'all' || r.fecha === activeDetailDate) &&
      (activeDetailShift === 'all' || r.turno === activeDetailShift);

    const inscriptos = repo.getReservasPorClase(claseId).filter(matchesFilter);
    const espera = repo.getListaEsperaPorClase(claseId).filter(matchesFilter);

    document.getElementById('countDetailInscriptos').textContent = inscriptos.length;
    document.getElementById('countDetailEspera').textContent = espera.length;
    btnDetailClearFilters?.classList.toggle('hidden', activeDetailDate === 'all' && activeDetailShift === 'all');

    if (activeDetailDate !== 'all' && activeDetailShift !== 'all') {
      const spot = repo.getShiftSpotInfo(cls, activeDetailShift, activeDetailDate);
      if (!spot.exists) {
        detailSpotsEl.textContent = 'Sin turno asignado en esa fecha/horario';
        spotBadge.className = 'text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-500 shrink-0';
        spotBadge.textContent = 'Sin turno';
      } else {
        detailSpotsEl.textContent = `${spot.taken} / ${spot.total} cupos (${DateUtils.formatShort(activeDetailDate)} · ${activeDetailShift} hs)`;
        spotBadge.className = spot.isFull
          ? 'text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-rose-100 border border-rose-300 text-rose-800 shrink-0'
          : 'text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-emerald-100 border border-emerald-300 text-[#006B4D] shrink-0';
        spotBadge.textContent = spot.isFull ? `${spot.taken}/${spot.total} · Turno completo` : `${spot.taken}/${spot.total} · ${spot.free} libres`;
      }
    } else {
      detailSpotsEl.textContent = `Capacidad: ${cls.spotsSummary}`;
      spotBadge.className = 'text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[#17263B] shrink-0';
      spotBadge.textContent = `Capacidad: ${cls.spotsSummary}`;
    }

    const tabIns = document.getElementById('tabDetailInscriptos');
    const tabEsp = document.getElementById('tabDetailEspera');
    if (tabIns && tabEsp) {
      tabIns.className = activeDetailTab === 'inscriptos'
        ? 'px-3 py-1 rounded-lg text-xs font-extrabold bg-[#008F65] text-white cursor-pointer'
        : 'px-3 py-1 rounded-lg text-xs font-extrabold bg-[#F4F6FC] text-[#17263B] border border-slate-200 cursor-pointer';
      tabEsp.className = activeDetailTab === 'espera'
        ? 'px-3 py-1 rounded-lg text-xs font-extrabold bg-indigo-600 text-white cursor-pointer'
        : 'px-3 py-1 rounded-lg text-xs font-extrabold bg-[#F4F6FC] text-[#17263B] border border-slate-200 cursor-pointer';
    }

    if (activeDetailTab === 'inscriptos') {
      listEl.innerHTML = inscriptos.length === 0
        ? `<p class="text-xs font-bold text-slate-500 py-2 m-0">No hay socios inscriptos para el filtro seleccionado.</p>`
        : inscriptos.map((r, idx) => `
            <div class="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-[#F4F6FC] border border-slate-200 gap-2">
              <div class="min-w-0">
                <span class="font-extrabold text-[#17263B]">${idx + 1}. ${r.socioNombre}</span>
                <span class="font-bold text-slate-600 ml-1">· ${DateUtils.formatShort(r.fecha)} (${r.turno} hs)</span>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span class="text-[10px] font-extrabold px-2 py-0.5 rounded ${r.estado === 'PROVISIONAL' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-[#006B4D]'}">${r.estado}</span>
                <button type="button" data-reschedule-res="${r.id}" class="text-sky-700 hover:underline font-extrabold text-[11px] cursor-pointer">Reprogramar</button>
                <button type="button" data-cancel-res="${r.id}" class="text-rose-600 hover:underline font-extrabold text-[11px] cursor-pointer">Dar de baja</button>
              </div>
            </div>`).join('');
    } else {
      listEl.innerHTML = espera.length === 0
        ? `<p class="text-xs font-bold text-slate-500 py-2 m-0">No hay socios en lista de espera para el filtro seleccionado.</p>`
        : espera.map((r, idx) => `
            <div class="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-indigo-50/70 border border-indigo-200 gap-2">
              <div class="min-w-0 flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-indigo-600 text-white font-extrabold text-[10px] flex items-center justify-center shrink-0">#${idx + 1}</span>
                <div class="min-w-0">
                  <span class="font-extrabold text-[#17263B] block truncate">${r.socioNombre}</span>
                  <span class="font-bold text-slate-600 text-[11px]">${DateUtils.formatShort(r.fecha)} · Turno ${r.turno} hs</span>
                </div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button type="button" data-promote-res="${r.id}" class="px-2 py-0.5 rounded bg-emerald-100 text-[#006B4D] hover:bg-emerald-200 font-extrabold text-[11px] cursor-pointer">Promover</button>
                <button type="button" data-cancel-res="${r.id}" class="text-rose-600 hover:underline font-extrabold text-[11px] cursor-pointer">Quitar</button>
              </div>
            </div>`).join('');
    }
  }

  detailFilterDate?.addEventListener('change', (e) => {
    activeDetailDate = e.target.value;
    if (activeDetailClaseId) renderEnrolledListInModal(activeDetailClaseId);
  });
  detailFilterShift?.addEventListener('change', (e) => {
    activeDetailShift = e.target.value;
    if (activeDetailClaseId) renderEnrolledListInModal(activeDetailClaseId);
  });
  btnDetailClearFilters?.addEventListener('click', () => {
    activeDetailDate = 'all';
    activeDetailShift = 'all';
    detailFilterDate.value = 'all';
    detailFilterShift.value = 'all';
    if (activeDetailClaseId) renderEnrolledListInModal(activeDetailClaseId);
  });
  document.getElementById('detailRosterTabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-detail-tab]');
    if (!btn || !activeDetailClaseId) return;
    activeDetailTab = btn.getAttribute('data-detail-tab');
    renderEnrolledListInModal(activeDetailClaseId);
  });

  document.getElementById('detailEnrolledList')?.addEventListener('click', async (e) => {
    const rescheduleBtn = e.target.closest('[data-reschedule-res]');
    if (rescheduleBtn) { startWizardForReschedule(rescheduleBtn.getAttribute('data-reschedule-res')); return; }

    const cancelBtn = e.target.closest('[data-cancel-res]');
    if (cancelBtn && activeDetailClaseId) {
      const resId = cancelBtn.getAttribute('data-cancel-res');
      const r = repo.getReservaById(resId);
      if (!r) return;
      openCancelReasonModal({
        type: 'single', resId, claseId: activeDetailClaseId,
        summary: `${r.socioNombre} · ${r.claseNombre} (${DateUtils.formatShort(r.fecha)} · ${r.turno} hs)`
      });
      return;
    }

    const promoteBtn = e.target.closest('[data-promote-res]');
    if (promoteBtn && activeDetailClaseId) {
      try {
        const res = await repo.promoverManualmenteDesdeEspera(promoteBtn.getAttribute('data-promote-res'));
        populateDetailFilters(repo.getClaseById(activeDetailClaseId));
        renderEnrolledListInModal(activeDetailClaseId);
        renderClasses();
        showToast('Socio promovido manualmente', `${res.promoted.socioNombre} ya tiene cupo asignado.`, true, [res.promoted]);
      } catch (err) {
        showToast('No se puede promover aún', err.message, false);
      }
    }
  });

  document.getElementById('closeDetailModalBtn')?.addEventListener('click', () => detailsModal.classList.add('hidden'));
  document.getElementById('detailsModalBackdrop')?.addEventListener('click', () => detailsModal.classList.add('hidden'));

  // =========================================================================
  // K. MODAL DE AUDITORÍA DE BAJA Y VENCIMIENTO DE PROVISIONALES
  // =========================================================================
  const cancelReasonModal = document.getElementById('cancelReasonModal');
  const cancelNoteInput = document.getElementById('cancelNoteInput');
  const confirmCancelBtn = document.getElementById('confirmCancelReasonBtn');
  let pendingCancelPayload = null;
  let selectedCancelReason = 'Pedido del socio';

  function syncCancelReasonPills() {
    document.querySelectorAll('#cancelReasonOptions .cancel-reason-pill').forEach((btn) => {
      const active = btn.getAttribute('data-reason') === selectedCancelReason;
      btn.className = active
        ? 'cancel-reason-pill py-2 px-3 rounded-xl text-xs font-extrabold bg-[#17263B] text-white border border-[#17263B] cursor-pointer text-left'
        : 'cancel-reason-pill py-2 px-3 rounded-xl text-xs font-extrabold bg-[#F4F6FC] text-[#17263B] border border-slate-200 cursor-pointer text-left';
    });
  }

  function openCancelReasonModal(payload) {
    pendingCancelPayload = payload;
    selectedCancelReason = 'Pedido del socio';
    if (cancelNoteInput) cancelNoteInput.value = '';
    document.getElementById('cancelTargetSummary').textContent = payload.summary;
    syncCancelReasonPills();
    cancelReasonModal.classList.remove('hidden');
  }

  function closeCancelReasonModal() {
    pendingCancelPayload = null;
    cancelReasonModal.classList.add('hidden');
  }

  document.querySelectorAll('#cancelReasonOptions .cancel-reason-pill').forEach((btn) => {
    btn.addEventListener('click', () => { selectedCancelReason = btn.getAttribute('data-reason'); syncCancelReasonPills(); });
  });
  document.getElementById('closeCancelModalBtn')?.addEventListener('click', closeCancelReasonModal);
  document.getElementById('cancelModalBackBtn')?.addEventListener('click', closeCancelReasonModal);
  document.getElementById('cancelModalBackdrop')?.addEventListener('click', closeCancelReasonModal);

  confirmCancelBtn?.addEventListener('click', async () => {
    if (!pendingCancelPayload) return;
    const nota = (cancelNoteInput?.value || '').trim();
    const { type, resId, batchId } = pendingCancelPayload;

    confirmCancelBtn.disabled = true;
    try {
      if (type === 'single') {
        const res = await repo.cancelarReservaPorId(resId, selectedCancelReason, nota);
        if (activeDetailClaseId) {
          populateDetailFilters(repo.getClaseById(activeDetailClaseId));
          renderEnrolledListInModal(activeDetailClaseId);
        }
        renderClasses();
        closeCancelReasonModal();
        if (res.promoted) {
          showToast('Baja registrada + Promoción FIFO', `Motivo: "${selectedCancelReason}". ${res.promoted.socioNombre} subió automáticamente al cupo liberado.`, true, [res.promoted]);
        } else {
          showToast('Baja registrada en auditoría', `Motivo: "${selectedCancelReason}". El cupo quedó liberado.`, true);
        }
      } else if (type === 'batch') {
        const res = await repo.cancelarLoteReserva(batchId, selectedCancelReason, nota);
        wizardState.socio = repo.getClienteById(wizardState.socio?.id);
        renderClasses();
        renderStep2Socio();
        closeCancelReasonModal();
        if (res.promotedList && res.promotedList.length > 0) {
          showToast('Baja de lote + Promoción FIFO', `Motivo: "${selectedCancelReason}". Se promovieron ${res.promotedList.length} socio(s) de la lista de espera.`, true, res.promotedList);
        } else {
          showToast('Baja registrada en auditoría', `Motivo: "${selectedCancelReason}".`, true);
        }
      }
    } catch (err) {
      showToast('Error al registrar la baja', err.message, false);
    } finally {
      confirmCancelBtn.disabled = false;
    }
  });

  document.getElementById('btnRunProvisionalExpiry')?.addEventListener('click', async () => {
    try {
      let result = await repo.procesarVencimientoProvisionales(false);
      if (result.vencidas === 0 && result.pendientesFuturas > 0) {
        const force = window.confirm(
          `No hay reservas provisionales vencidas al ${DateUtils.formatDMY(HOY_ISO)}, pero existen ${result.pendientesFuturas} reserva(s) provisionales futuras.\n\n¿Querés simular el avance del mes y vencerlas ahora para probar la liberación automática?`
        );
        if (!force) return;
        result = await repo.procesarVencimientoProvisionales(true);
      }

      renderClasses();
      if (activeDetailClaseId && !detailsModal.classList.contains('hidden')) {
        populateDetailFilters(repo.getClaseById(activeDetailClaseId));
        renderEnrolledListInModal(activeDetailClaseId);
      }

      if (result.vencidas === 0) {
        showToast('Sin vencimientos pendientes', 'No hay reservas provisionales activas para cancelar.', true);
        return;
      }

      const promoTxt = result.promotedList && result.promotedList.length > 0
        ? ` y se promovió a ${result.promotedList.map((p) => p.socioNombre).join(', ')} desde lista de espera.`
        : '. Los cupos quedaron liberados.';
      showToast(
        `Proceso diario: ${result.vencidas} provisional(es) vencida(s)`,
        `Se cancelaron por falta de pago${promoTxt}`,
        true,
        result.promotedList || []
      );
    } catch (err) {
      showToast('Error en proceso de vencimientos', err.message, false);
    }
  });

  // =========================================================================
  // L. EVENTOS DE GRILLA, FILTROS Y CARGA INICIAL DESDE MYSQL
  // =========================================================================
  classesGrid.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('button[data-action]');
    const card = e.target.closest('article[data-id]');
    if (!card || !actionBtn) return;
    const cls = repo.getClaseById(card.getAttribute('data-id'));
    if (!cls) return;
    if (actionBtn.getAttribute('data-action') === 'enroll') startWizardFromClassCard(cls);
    if (actionBtn.getAttribute('data-action') === 'details') openDetailsModal(cls);
  });

  classSearchInput?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderClasses();
  });

  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activeCategory = pill.getAttribute('data-category');
      filterPills.forEach((p) => {
        p.classList.remove('bg-[#008F65]', 'text-white', 'shadow-sm', 'active');
        p.classList.add('bg-[#F4F6FC]', 'text-[#17263B]', 'border', 'border-slate-200/90');
      });
      pill.classList.remove('bg-[#F4F6FC]', 'text-[#17263B]', 'border', 'border-slate-200/90');
      pill.classList.add('bg-[#008F65]', 'text-white', 'shadow-sm', 'active');
      renderClasses();
    });
  });

  resetFiltersBtn?.addEventListener('click', () => {
    searchQuery = '';
    if (classSearchInput) classSearchInput.value = '';
    filterPills[0]?.click();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!cancelReasonModal.classList.contains('hidden')) {
        closeCancelReasonModal();
        return;
      }
      if (!floatingCal.classList.contains('hidden')) {
        floatingCal.classList.add('hidden');
        wizardState.calOpenFor = null;
        return;
      }
      if (!wizardModal.classList.contains('hidden')) {
        attemptCloseWizard();
        return;
      }
      detailsModal?.classList.add('hidden');
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#step2ClientSearchInput') && !e.target.closest('#step2ClientDropdown')) {
      step2Dropdown?.classList.add('hidden');
    }
  });

  repo.syncFromServer()
    .then(() => renderClasses())
    .catch((err) => showToast('Error de conexión con MySQL', err.message, false));
});