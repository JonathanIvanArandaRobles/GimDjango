// recepcionista/static/js/pagos.js
// Panel operativo de Pagos — Oeste Fitness Club (Sede San Justo)

const CFG = window.PAGOS_CONFIG || {};
const TODAY_ISO = CFG.todayIso || new Date().toISOString().slice(0, 10);
const RECEPCIONISTA_ACTUAL = CFG.recepcionista || "María González";
const TURNO_ACTUAL = CFG.turno || "Tarde";
const USE_BACKEND = Boolean(CFG.useBackend);
const GERENCIA_PIN = "1234"; // En modo Django se valida en el servidor (settings.GERENCIA_PIN)

const URLS = Object.assign(
  {
    createQr: "/recepcionista/api/pagos/mp/create-qr/",
    statusBase: "/recepcionista/api/pagos/mp/status/",
    confirmarManual: "/recepcionista/api/pagos/mp/confirmar-manual/",
    cancelarBorrador: "/recepcionista/api/pagos/mp/cancelar-borrador/",
    registrarAlta: "/recepcionista/api/pagos/alta/",
    registrarRenovacion: "/recepcionista/api/pagos/renovacion/",
    anularPago: "/recepcionista/api/pagos/anular/",
    validarPendiente: "/recepcionista/api/pagos/validar-pendiente/"
  },
  CFG.urls || {}
);

const DEFAULT_PHOTO_URL =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuASFJoQTvN_UcxwuuOYIOWvphaffUTqAf8GrMGVeplqA4WDKiYZ_VCdevQPujJw5oIhcIOkGLeT1ml25a8TYR4d9ITapO1LACZpJBBCqw0D8kvV5uHPV1MS2VUkUL3hyOyEF1g701zs0iV9j8naqmixh0MoY5Mmf-KVl8DDkm7MDMOIhzVh8aDAiQ-qx9es7UM-46SQpes5u5YYm29hTQZJB5Ch6qOLZPtZGwkgBOzv";

function readJsonScript(elementId, fallback) {
  const el = document.getElementById(elementId);
  if (!el) return fallback;
  try {
    return JSON.parse(el.textContent);
  } catch (err) {
    console.warn(`No se pudo parsear #${elementId}:`, err);
    return fallback;
  }
}

function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return decodeURIComponent(parts.pop().split(";").shift());
  return "";
}

function apiHeaders() {
  const headers = { "Content-Type": "application/json" };
  const csrf = getCookie("csrftoken");
  if (csrf) headers["X-CSRFToken"] = csrf;
  return headers;
}

// =========================================================================
// DATOS INICIALES (inyectados por Django vía json_script o fallback local)
// =========================================================================
const DEFAULT_PLANS = [
  { id: "clases_2",  nombre: "Solo Clases", sub: "2 veces por semana · Spinning, Cross, Funcional", precio: 32000, duracionDias: 30, badge: "2x/SEM", icon: "groups", iconColor: "text-tertiary" },
  { id: "clases_3",  nombre: "Solo Clases", sub: "3 veces por semana · Spinning, Cross, Funcional", precio: 35000, duracionDias: 30, badge: "3x/SEM", icon: "groups", iconColor: "text-tertiary" },
  { id: "gim_3",     nombre: "Gim 3 veces", sub: "Lunes a Sábado rotativo", precio: 36000, duracionDias: 30, badge: "3x/SEM", icon: "fitness_center", iconColor: "text-secondary" },
  { id: "gim_libre", nombre: "Gim Libre", sub: "Sin restricción horaria", precio: 40000, duracionDias: 30, badge: "LIBRE", icon: "all_inclusive", iconColor: "text-primary" },
  { id: "combo_2",   nombre: "Gim Libre + Clases", sub: "2 veces por semana", precio: 45000, duracionDias: 30, badge: "COMBO", icon: "fitness_center", iconColor: "text-primary", combo: true },
  { id: "combo_3",   nombre: "Gim Libre + Clases", sub: "3 veces por semana · Máxima cobertura", precio: 49000, duracionDias: 30, badge: "FULL", icon: "fitness_center", iconColor: "text-on-surface-variant", combo: true }
];

let PLANS_CATALOG = readJsonScript("pagos-planes-data", DEFAULT_PLANS);
let MEMBERS_DB = readJsonScript("pagos-socios-data", []);
let PAYMENTS_DB = readJsonScript("pagos-historial-data", []);

let selectedPlanModal1 = PLANS_CATALOG[0] || DEFAULT_PLANS[0];
let selectedPlanModal2 = PLANS_CATALOG[0] || DEFAULT_PLANS[0];
let selectedRenewalMember = MEMBERS_DB[0] || null;
let pendingAnularId = null;
let pendingMPCheckout = null;
let activeReceiptPayment = null;
let cameraStream = null;
let toastTimer = null;
let mpPollingInterval = null;
let currentExternalRef = null;

const checkoutState = {
  modal1: { medio: "Mercado Pago", descuentoPct: 0 },
  modal2: { medio: "Mercado Pago", descuentoPct: 0 }
};

// =========================================================================
// UTILIDADES DE FORMATO, FECHAS Y SINCRONIZACIÓN EN MEMORIA
// =========================================================================
function formatARS(num) {
  return "$ " + Number(num || 0).toLocaleString("es-AR");
}

function getInitials(fullName) {
  return (
    (fullName || "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "SO"
  );
}

function getCurrentTimeLabel() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm} hs`;
}

function parseISO(isoStr) {
  const [y, m, d] = isoStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toISO(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysISO(isoStr, days) {
  const d = parseISO(isoStr);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

function diffDaysISO(fromISO, toISOStr) {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((parseISO(toISOStr) - parseISO(fromISO)) / msPerDay);
}

function formatDateAR(isoStr) {
  if (!isoStr || !isoStr.includes("-")) return "—";
  const [y, m, d] = isoStr.split("-");
  return `${d}/${m}/${y}`;
}

function formatWhatsAppPhoneAR(rawPhone) {
  const digits = (rawPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("549")) return digits;
  if (digits.startsWith("54")) return "549" + digits.slice(2);
  if (digits.startsWith("0")) return "549" + digits.slice(1);
  return "549" + digits;
}

function upsertMember(memberObj) {
  if (!memberObj) return;
  const idx = MEMBERS_DB.findIndex((m) => m.dni === memberObj.dni);
  if (idx >= 0) {
    MEMBERS_DB[idx] = memberObj;
  } else {
    MEMBERS_DB.unshift(memberObj);
  }
  if (!selectedRenewalMember || selectedRenewalMember.dni === memberObj.dni) {
    selectedRenewalMember = memberObj;
  }
}

function upsertPayment(paymentObj) {
  if (!paymentObj) return;
  const idx = PAYMENTS_DB.findIndex((p) => p.id === paymentObj.id);
  if (idx >= 0) {
    PAYMENTS_DB[idx] = paymentObj;
  } else {
    PAYMENTS_DB.unshift(paymentObj);
  }
}

// =========================================================================
// COMPROBANTE (VISTA, WHATSAPP, IMPRESIÓN Y COPIADO)
// =========================================================================
function buildReceiptPlainText(p) {
  const lines = [
    "🏋️ *OESTE FITNESS CLUB — Sede San Justo*",
    `Comprobante de Pago #OF-${String(p.id).padStart(4, "0")}`,
    "────────────────────",
    `• Fecha: ${p.fecha} ${p.hora}`,
    `• Socio: ${p.socio} (DNI ${p.dni})`,
    `• Plan: ${p.plan} (${p.planSub})`,
    `• Vigencia: ${p.vigencia || "30 días"}`,
    `• Medio de pago: ${p.medio}${p.operacionMP ? ` (${p.operacionMP})` : ""}`
  ];
  if (p.descuentoPct > 0) lines.push(`• Descuento aplicado: ${p.descuentoPct}% OFF`);
  lines.push(`• *Total abonado: ${formatARS(p.importe)}*`);
  if (p.vuelto > 0) lines.push(`• Vuelto entregado: ${formatARS(p.vuelto)}`);
  lines.push(`• Estado: ${p.estado}`);
  lines.push("────────────────────");
  lines.push("¡Gracias por entrenar en Oeste Fitness!");
  return lines.join("\n");
}

function openReciboModal(paymentId, justPaid = false) {
  const p = PAYMENTS_DB.find((item) => item.id === paymentId);
  if (!p) return;
  activeReceiptPayment = p;

  const banner = document.getElementById("recibo-success-banner");
  if (justPaid) {
    document.getElementById("recibo-success-text").innerText = p.esAlta
      ? "¡Socio dado de alta, cobro registrado y molinete habilitado!"
      : "¡Membresía renovada y acceso actualizado en molinete!";
    banner.classList.remove("hidden");
  } else {
    banner.classList.add("hidden");
  }

  document.getElementById("recibo-numero").innerText = `#OF-${String(p.id).padStart(4, "0")}`;
  document.getElementById("recibo-fecha").innerText = `${p.fecha} · ${p.hora}`;
  document.getElementById("recibo-socio").innerText = p.socio;
  document.getElementById("recibo-dni").innerText = p.dni;
  document.getElementById("recibo-plan").innerText = `${p.plan} (${p.planSub})`;
  document.getElementById("recibo-vigencia").innerText = p.vigencia || "30 días desde la fecha";
  document.getElementById("recibo-medio").innerText = p.medio;
  document.getElementById("recibo-total").innerText = formatARS(p.importe);
  document.getElementById("recibo-recepcionista").innerText = `${p.recepcionista} (${p.turno})`;

  const badge = document.getElementById("recibo-estado-badge");
  if (p.estado === "Pendiente") {
    badge.className = "inline-flex items-center px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 font-label-sm font-semibold mt-0.5";
    badge.innerText = "Pendiente";
  } else {
    badge.className = "inline-flex items-center px-2 py-0.5 rounded-full bg-primary-container/20 text-on-primary-container font-label-sm font-semibold mt-0.5";
    badge.innerText = "Pagado";
  }

  const mpRow = document.getElementById("recibo-mp-row");
  if (p.medio === "Mercado Pago" && p.operacionMP) {
    document.getElementById("recibo-mp-code").innerText = p.operacionMP;
    mpRow.classList.remove("hidden");
    mpRow.classList.add("flex");
  } else {
    mpRow.classList.add("hidden");
    mpRow.classList.remove("flex");
  }

  const descRow = document.getElementById("recibo-descuento-row");
  if (p.descuentoPct > 0) {
    document.getElementById("recibo-descuento-val").innerText = `${p.descuentoPct}% OFF`;
    descRow.classList.remove("hidden");
    descRow.classList.add("flex");
  } else {
    descRow.classList.add("hidden");
    descRow.classList.remove("flex");
  }

  const vueltoRow = document.getElementById("recibo-vuelto-row");
  if (p.vuelto && p.vuelto > 0) {
    document.getElementById("recibo-vuelto-val").innerText = formatARS(p.vuelto);
    vueltoRow.classList.remove("hidden");
    vueltoRow.classList.add("flex");
  } else {
    vueltoRow.classList.add("hidden");
    vueltoRow.classList.remove("flex");
  }

  openModal("modal-comprobante");
}

function sendReceiptWhatsApp() {
  if (!activeReceiptPayment) return;
  const phone = formatWhatsAppPhoneAR(activeReceiptPayment.cel);
  const text = encodeURIComponent(buildReceiptPlainText(activeReceiptPayment));
  const url = phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
  window.open(url, "_blank", "noopener,noreferrer");
  showToast("Abriendo WhatsApp", `Comprobante listo para enviar a ${activeReceiptPayment.socio}.`);
}

function printReceipt() {
  if (!activeReceiptPayment) return;
  window.print();
}

async function copyReceiptText() {
  if (!activeReceiptPayment) return;
  const text = buildReceiptPlainText(activeReceiptPayment);
  try {
    await navigator.clipboard.writeText(text);
    showToast("Comprobante copiado", "Pegalo en WhatsApp Web o email si lo necesitás.");
  } catch {
    showToast("No se pudo copiar", "Usá 'Enviar WhatsApp' o 'Imprimir Ticket'.");
  }
}

// =========================================================================
// CÁMARA BIOMÉTRICA Y FALLBACK DE SUBIDA DE IMAGEN
// =========================================================================
function setPhotoStatus(text, isWarning = false) {
  const el = document.getElementById("socio-photo-status");
  if (!el) return;
  el.innerHTML = `<span class="w-2 h-2 rounded-full ${isWarning ? "bg-amber-400" : "bg-primary-container"}" aria-hidden="true"></span><span>${text}</span>`;
}

function stopCameraStream() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((t) => t.stop());
    cameraStream = null;
  }
  const video = document.getElementById("socio-camera-video");
  const img = document.getElementById("socio-preview-img");
  const btn = document.getElementById("btn-tomar-foto");
  if (video) video.classList.add("hidden");
  if (img) img.classList.remove("hidden");
  if (btn) {
    btn.innerHTML = `<span class="material-symbols-outlined text-[18px]" aria-hidden="true">photo_camera</span><span>Tomar Foto</span>`;
  }
}

async function handleCameraAction() {
  const video = document.getElementById("socio-camera-video");
  const img = document.getElementById("socio-preview-img");
  const btn = document.getElementById("btn-tomar-foto");

  if (cameraStream) {
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 400;
    canvas.height = video.videoHeight || 400;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    img.src = canvas.toDataURL("image/jpeg", 0.85);
    stopCameraStream();
    setPhotoStatus("Foto capturada con cámara OK");
    showToast("Foto capturada", "La imagen quedó lista para sincronizar en el molinete.");
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setPhotoStatus("Cámara no disponible · Usá Subir imagen", true);
    showToast("Sin acceso a webcam", "Usá el botón 'Subir imagen' para cargar la foto desde tu PC.");
    return;
  }

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
    video.srcObject = cameraStream;
    img.classList.add("hidden");
    video.classList.remove("hidden");
    btn.innerHTML = `<span class="material-symbols-outlined text-[18px]" aria-hidden="true">shutter_speed</span><span>Capturar Ahora</span>`;
    setPhotoStatus("Cámara activa · Encuadrá el rostro");
  } catch {
    setPhotoStatus("Cámara bloqueada · Usá Subir imagen", true);
    showToast("No se pudo abrir la cámara", "Verificá permisos o cargá una foto con 'Subir imagen'.");
  }
}

function handlePhotoUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showToast("Archivo inválido", "Seleccioná una imagen (JPG, PNG o WEBP).");
    return;
  }
  stopCameraStream();
  const reader = new FileReader();
  reader.onload = (e) => {
    document.getElementById("socio-preview-img").src = e.target.result;
    setPhotoStatus("Imagen cargada desde archivo OK");
    showToast("Foto cargada", `Se cargó ${file.name} para el perfil del socio.`);
  };
  reader.readAsDataURL(file);
}

function resetSocioPhoto() {
  stopCameraStream();
  const img = document.getElementById("socio-preview-img");
  if (img) img.src = DEFAULT_PHOTO_URL;
  const fileInput = document.getElementById("socio-photo-file");
  if (fileInput) fileInput.value = "";
  setPhotoStatus("Validación Biométrica OK");
}

function getCapturedPhotoBase64() {
  const src = document.getElementById("socio-preview-img")?.src || "";
  return src.startsWith("data:image/") ? src : "";
}

// =========================================================================
// BUSCADOR DE SOCIOS, REGLAS DE VIGENCIA Y ALERTA DE APTO MÉDICO
// =========================================================================
function calculateRenewalDates(member) {
  const duracion = Number(selectedPlanModal2?.duracionDias) || 30;
  const diff = diffDaysISO(TODAY_ISO, member.vencimiento);
  if (diff > 0) {
    const inicio = member.vencimiento;
    const fin = addDaysISO(inicio, duracion);
    return {
      tipo: "anticipada",
      dias: diff,
      inicio,
      fin,
      rangoTexto: `${formatDateAR(inicio)} al ${formatDateAR(fin)}`,
      nota: `Renovación anticipada: conserva ${diff} día(s) vigentes y suma ${duracion} más.`,
      notaClass: "text-[11px] text-primary font-semibold mt-1"
    };
  }
  if (diff === 0) {
    const inicio = TODAY_ISO;
    const fin = addDaysISO(inicio, duracion);
    return {
      tipo: "hoy",
      dias: 0,
      inicio,
      fin,
      rangoTexto: `${formatDateAR(inicio)} al ${formatDateAR(fin)}`,
      nota: `Vence hoy: se extienden ${duracion} días continuos de acceso.`,
      notaClass: "text-[11px] text-on-surface-variant mt-1"
    };
  }
  const diasVencida = Math.abs(diff);
  const inicio = TODAY_ISO;
  const fin = addDaysISO(inicio, duracion);
  return {
    tipo: "reactivacion",
    dias: diasVencida,
    inicio,
    fin,
    rangoTexto: `${formatDateAR(inicio)} al ${formatDateAR(fin)}`,
    nota: `Reactivación sin recargo (vencida hace ${diasVencida} días): ${duracion} días desde hoy.`,
    notaClass: "text-[11px] text-secondary font-semibold mt-1"
  };
}

function renderRenewalMemberCard() {
  const m = selectedRenewalMember;
  if (!m) {
    document.getElementById("renovar-buscar").value = "";
    document.getElementById("renovar-socio-avatar").innerText = "—";
    document.getElementById("renovar-socio-nombre").innerText = "Sin socios registrados";
    document.getElementById("renovar-socio-estado-badge").innerText = "Usá 'Crear Nuevo Socio'";
    document.getElementById("renovar-socio-dni").innerText = "DNI: —";
    document.getElementById("renovar-socio-cel").innerText = "Cel: —";
    document.getElementById("renovar-socio-emergencia").innerText = "";
    document.getElementById("renovar-socio-vencimiento").innerText = "—";
    document.getElementById("renovar-apto-alert").classList.add("hidden");
    document.getElementById("modal2-vigencia-fechas").innerText = "—";
    document.getElementById("modal2-vigencia-nota").innerText = "Creá primero un socio para poder renovar cuotas.";
    return;
  }

  const calc = calculateRenewalDates(m);
  const isVencida = calc.tipo === "reactivacion";
  const isAnticipada = calc.tipo === "anticipada";

  document.getElementById("renovar-buscar").value = m.nombre;
  document.getElementById("renovar-socio-avatar").innerText = m.iniciales;
  document.getElementById("renovar-socio-nombre").innerText = m.nombre;
  document.getElementById("renovar-socio-dni").innerText = `DNI: ${m.dni}`;
  document.getElementById("renovar-socio-cel").innerText = `Cel: ${m.cel || "—"}`;

  const emgText = m.telEmergencia
    ? `Emergencia: ${m.telEmergencia}${m.contactoEmergencia ? ` (${m.contactoEmergencia})` : ""}`
    : "Emergencia: Sin teléfono cargado";
  document.getElementById("renovar-socio-emergencia").innerText = emgText;

  const badge = document.getElementById("renovar-socio-estado-badge");
  const dot = document.getElementById("renovar-socio-dot");
  const vencEl = document.getElementById("renovar-socio-vencimiento");
  const iconEl = document.getElementById("renovar-socio-icon");

  if (isVencida) {
    badge.className = "px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label-sm text-label-sm font-semibold";
    badge.innerText = `Cuota vencida hace ${calc.dias} días · Reactivación`;
    dot.className = "absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-error ring-2 ring-surface-container-lowest";
    vencEl.className = "font-label-md text-label-md font-bold text-error block font-mono";
    vencEl.innerText = `${formatDateAR(m.vencimiento)} (Vencida)`;
    iconEl.className = "material-symbols-outlined text-[24px] text-error";
    iconEl.innerText = "event_busy";
  } else if (isAnticipada) {
    badge.className = "px-2 py-0.5 rounded-full bg-primary-container/20 text-on-primary-container font-label-sm text-label-sm font-semibold";
    badge.innerText = `Al día · Quedan ${calc.dias} días`;
    dot.className = "absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-primary-container ring-2 ring-surface-container-lowest";
    vencEl.className = "font-label-md text-label-md font-bold text-primary block font-mono";
    vencEl.innerText = `${formatDateAR(m.vencimiento)}`;
    iconEl.className = "material-symbols-outlined text-[24px] text-primary";
    iconEl.innerText = "verified";
  } else {
    badge.className = "px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 font-label-sm text-label-sm font-semibold";
    badge.innerText = "Vence hoy";
    dot.className = "absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-amber-500 ring-2 ring-surface-container-lowest";
    vencEl.className = "font-label-md text-label-md font-bold text-on-surface block font-mono";
    vencEl.innerText = `${formatDateAR(m.vencimiento)} (Hoy)`;
    iconEl.className = "material-symbols-outlined text-[24px] text-amber-600";
    iconEl.innerText = "schedule";
  }

  const aptoAlert = document.getElementById("renovar-apto-alert");
  const aptoIcon = document.getElementById("renovar-apto-icon");
  const aptoTitulo = document.getElementById("renovar-apto-titulo");
  const aptoDesc = document.getElementById("renovar-apto-desc");
  const aptoCheck = document.getElementById("renovar-apto-entregado");
  aptoCheck.checked = false;

  if (m.aptoEstado === "vigente") {
    aptoAlert.classList.add("hidden");
  } else if (m.aptoEstado === "gracia") {
    aptoAlert.className = "p-3 rounded-lg bg-amber-500/15 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2";
    aptoIcon.className = "material-symbols-outlined text-[20px] mt-0.5 flex-shrink-0 text-amber-700";
    aptoTitulo.innerText = "Apto médico pendiente (en plazo de gracia)";
    aptoDesc.innerText = m.aptoNota;
  } else {
    aptoAlert.className = "p-3 rounded-lg bg-error-container/60 text-on-error-container flex flex-col sm:flex-row sm:items-center justify-between gap-2";
    aptoIcon.className = "material-symbols-outlined text-[20px] mt-0.5 flex-shrink-0 text-error";
    aptoTitulo.innerText = m.aptoEstado === "vencido" ? "Atención: Apto médico vencido" : "Atención: Sin apto médico entregado";
    aptoDesc.innerText = m.aptoNota;
  }

  document.getElementById("modal2-vigencia-fechas").innerText = calc.rangoTexto;
  const notaEl = document.getElementById("modal2-vigencia-nota");
  notaEl.className = calc.notaClass;
  notaEl.innerText = calc.nota;
}

function searchMembersForRenewal(query, showAll = false) {
  const list = document.getElementById("renovar-search-results");
  const q = (query || "").trim().toLowerCase();

  const matches =
    showAll || !q
      ? MEMBERS_DB
      : MEMBERS_DB.filter((m) => `${m.nombre} ${m.dni} ${m.cel}`.toLowerCase().includes(q));

  if (matches.length === 0) {
    list.innerHTML = `<li class="p-3 text-body-sm text-on-surface-variant text-center">No se encontraron socios${q ? ` con "${query}"` : ""}.</li>`;
  } else {
    list.innerHTML = matches
      .map((m) => {
        const calc = calculateRenewalDates(m);
        const pill =
          calc.tipo === "reactivacion"
            ? `<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-error-container text-on-error-container">Vencida (${calc.dias}d)</span>`
            : calc.tipo === "anticipada"
            ? `<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary-container/20 text-on-primary-container">Al día (${calc.dias}d)</span>`
            : `<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800">Vence hoy</span>`;

        const aptoDot =
          m.aptoEstado !== "vigente"
            ? `<span class="text-[10px] font-bold text-error ml-1" title="Revisar apto médico">· Apto !</span>`
            : "";

        return `
          <li>
            <button type="button" onclick="selectMemberForRenewal('${m.dni}')" class="w-full px-3 py-2.5 text-left hover:bg-surface-container-low flex items-center justify-between gap-2 cursor-pointer">
              <div>
                <span class="font-label-md font-bold text-on-surface block leading-tight">${m.nombre}${aptoDot}</span>
                <span class="text-[11px] font-mono text-outline">DNI ${m.dni} · ${m.cel || "Sin cel"}</span>
              </div>
              ${pill}
            </button>
          </li>`;
      })
      .join("");
  }
  list.classList.remove("hidden");
}

function selectMemberForRenewal(dni) {
  const found = MEMBERS_DB.find((m) => m.dni === dni);
  if (!found) return;
  selectedRenewalMember = found;

  const currentPlan = PLANS_CATALOG.find((p) => String(p.id) === String(found.planId));
  if (currentPlan) {
    selectedPlanModal2 = currentPlan;
    renderPlansModal2();
  }

  document.getElementById("renovar-search-results").classList.add("hidden");
  renderRenewalMemberCard();
}

function openRenovarForSocio(dni) {
  if (dni) {
    selectMemberForRenewal(dni);
  } else {
    renderRenewalMemberCard();
  }
  openModal("modal-renovar-cuota");
}

// =========================================================================
// MOTOR DE MEDIO DE PAGO, DESCUENTOS Y VUELTO
// =========================================================================
function getCheckoutTotals(modalKey) {
  const plan = modalKey === "modal1" ? selectedPlanModal1 : selectedPlanModal2;
  const pct = Number(checkoutState[modalKey].descuentoPct) || 0;
  const base = Number(plan?.precio || 0);
  const descuentoMonto = Math.round(base * (pct / 100));
  const total = base - descuentoMonto;
  return { plan, base, pct, descuentoMonto, total };
}

function setPaymentMethod(modalKey, method) {
  checkoutState[modalKey].medio = method;

  const btnMP = document.getElementById(`btn-${modalKey}-mp`);
  const btnEf = document.getElementById(`btn-${modalKey}-efectivo`);
  const panelEf = document.getElementById(`${modalKey}-efectivo-panel`);
  const hintMP = document.getElementById(`${modalKey}-mp-hint`);
  const submitBtn = document.getElementById(`${modalKey}-submit-btn`);

  const isMP = method === "Mercado Pago";

  btnMP.setAttribute("aria-pressed", String(isMP));
  btnEf.setAttribute("aria-pressed", String(!isMP));

  if (isMP) {
    btnMP.className = "p-3 rounded-xl bg-secondary/15 ring-2 ring-secondary text-left flex items-center gap-3 transition-all cursor-pointer";
    btnEf.className = "p-3 rounded-xl bg-surface-container-lowest hover:bg-surface-container-low text-left flex items-center gap-3 transition-all cursor-pointer";
    panelEf.classList.add("hidden");
    hintMP.classList.remove("hidden");

    submitBtn.className = "h-11 px-space-lg rounded-lg bg-secondary text-on-secondary font-label-lg text-label-lg font-bold flex items-center gap-space-xs hover:brightness-110 active:scale-95 transition-all cursor-pointer shadow-sm";
    submitBtn.innerHTML = `<span class="material-symbols-outlined text-[20px]" aria-hidden="true">qr_code_2</span><span>Continuar a Mercado Pago</span>`;
  } else {
    btnEf.className = "p-3 rounded-xl bg-primary-container/15 ring-2 ring-primary-container text-left flex items-center gap-3 transition-all cursor-pointer";
    btnMP.className = "p-3 rounded-xl bg-surface-container-lowest hover:bg-surface-container-low text-left flex items-center gap-3 transition-all cursor-pointer";
    panelEf.classList.remove("hidden");
    hintMP.classList.add("hidden");

    submitBtn.className = "h-11 px-space-lg rounded-lg bg-primary-container text-on-primary-container font-label-lg text-label-lg font-bold flex items-center gap-space-xs hover:brightness-105 active:scale-95 transition-all cursor-pointer shadow-sm";
    submitBtn.innerHTML =
      modalKey === "modal1"
        ? `<span class="material-symbols-outlined text-[20px]" aria-hidden="true">check_circle</span><span>Guardar Socio y Cobrar Efectivo</span>`
        : `<span class="material-symbols-outlined text-[20px]" aria-hidden="true">done_all</span><span>Confirmar Renovación y Cobrar</span>`;
  }

  updateCheckoutSummary(modalKey);
}

function setDiscount(modalKey, pctValue) {
  checkoutState[modalKey].descuentoPct = Number(pctValue) || 0;
  updateCheckoutSummary(modalKey);
}

function setCashQuick(modalKey, amount) {
  const input = document.getElementById(`${modalKey}-efectivo-input`);
  const { total } = getCheckoutTotals(modalKey);
  input.value = amount === "exacto" ? total : amount;
  updateCheckoutSummary(modalKey);
}

function updateCheckoutSummary(modalKey) {
  const { base, pct, descuentoMonto, total } = getCheckoutTotals(modalKey);
  const totalEl = document.getElementById(`${modalKey}-total-display`);
  const descEl = document.getElementById(`${modalKey}-descuento-resumen`);

  if (totalEl) totalEl.innerText = formatARS(total);
  if (descEl) {
    if (pct > 0) {
      descEl.innerText = `Base ${formatARS(base)} · Desc. ${pct}% (-${formatARS(descuentoMonto)})`;
      descEl.classList.remove("hidden");
    } else {
      descEl.innerText = "";
      descEl.classList.add("hidden");
    }
  }

  if (checkoutState[modalKey].medio === "Efectivo") {
    const input = document.getElementById(`${modalKey}-efectivo-input`);
    const msg = document.getElementById(`${modalKey}-vuelto-msg`);
    const raw = input?.value.trim();

    if (!raw) {
      msg.className = "text-body-sm font-semibold text-on-surface-variant m-0";
      msg.innerText = `Pago exacto: ${formatARS(total)} (vuelto $ 0).`;
    } else {
      const recibido = Number(raw);
      if (recibido < total) {
        msg.className = "text-body-sm font-bold text-error m-0";
        msg.innerText = `Faltan ${formatARS(total - recibido)} para completar el cobro.`;
      } else {
        msg.className = "text-body-sm font-bold text-primary m-0";
        msg.innerText = `Vuelto a entregar al socio: ${formatARS(recibido - total)}`;
      }
    }
  }
}

function resetCheckoutState(modalKey) {
  checkoutState[modalKey].descuentoPct = 0;
  const descSelect = document.getElementById(`${modalKey}-descuento`);
  const cashInput = document.getElementById(`${modalKey}-efectivo-input`);
  if (descSelect) descSelect.value = "0";
  if (cashInput) cashInput.value = "";
  setPaymentMethod(modalKey, "Mercado Pago");
}

// =========================================================================
// MERCADO PAGO QR DINÁMICO + POLLING + MODAL 4
// =========================================================================
function detenerPollingMP() {
  if (mpPollingInterval) {
    clearInterval(mpPollingInterval);
    mpPollingInterval = null;
  }
}

async function iniciarCobroQRReal({ amount, title, description, paymentId, extraPayload, onApproved }) {
  detenerPollingMP();

  const container = document.getElementById("mp-qr-container");
  const statusBadge = document.getElementById("mp-status-badge");

  container.innerHTML = '<span class="text-xs text-on-surface-variant">Generando QR...</span>';
  statusBadge.className = "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-800 font-label-sm text-label-sm font-semibold";
  statusBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse" aria-hidden="true"></span>Conectando con Mercado Pago...`;

  try {
    const resp = await fetch(URLS.createQr, {
      method: "POST",
      headers: apiHeaders(),
      body: JSON.stringify({
        amount,
        title,
        description,
        payment_id: paymentId || Date.now(),
        ...(extraPayload || {})
      })
    });

    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      console.error("Error creando QR:", data);
      container.innerHTML = '<span class="text-xs text-error text-center px-2">Error al generar QR</span>';
      statusBadge.className = "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-error-container text-on-error-container font-label-sm text-label-sm font-semibold";
      statusBadge.innerText = data.error?.message || data.error || "Revisá la consola del servidor";
      return;
    }

    currentExternalRef = data.external_reference;
    document.getElementById("mp-ref-code").innerText = currentExternalRef;

    if (pendingMPCheckout) {
      pendingMPCheckout.externalReference = currentExternalRef;
      if (data.payment_id) pendingMPCheckout.backendPaymentId = data.payment_id;
      if (data.payment) pendingMPCheckout.payment = data.payment;
      if (data.member) pendingMPCheckout.backendMember = data.member;
    }

    container.innerHTML = "";
    new QRCode(container, {
      text: data.qr_data,
      width: 156,
      height: 156,
      colorDark: "#000000",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.M
    });

    statusBadge.className = "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-800 font-label-sm text-label-sm font-semibold";
    statusBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse" aria-hidden="true"></span>QR listo · Esperando escaneo del socio...`;

    const statusBase = URLS.statusBase.endsWith("/") ? URLS.statusBase : `${URLS.statusBase}/`;
    mpPollingInterval = setInterval(async () => {
      try {
        const stResp = await fetch(`${statusBase}${encodeURIComponent(currentExternalRef)}`);
        if (!stResp.ok) return;
        const stData = await stResp.json();

        if (stData.status === "approved") {
          detenerPollingMP();
          if (typeof onApproved === "function") {
            onApproved(stData.mp_payment_id, stData);
          }
        }
      } catch (err) {
        console.warn("Error consultando estado MP:", err);
      }
    }, 1500);
  } catch (error) {
    console.error("Error de red creando QR:", error);
    container.innerHTML = '<span class="text-xs text-error text-center px-2">Sin conexión</span>';
    statusBadge.className = "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-error-container text-on-error-container font-label-sm text-label-sm font-semibold";
    statusBadge.innerText = "No se pudo conectar con el servidor";
  }
}

function applyMemberSideEffects(payload) {
  if (payload.backendMember) {
    upsertMember(payload.backendMember);
    return;
  }
  if (payload.newMember) {
    upsertMember(payload.newMember);
  }
  if (payload.renewalUpdate) {
    const { dni, newVencimiento, newPlanId, aptoEntregadoHoy } = payload.renewalUpdate;
    const member = MEMBERS_DB.find((m) => m.dni === dni);
    if (member) {
      member.vencimiento = newVencimiento;
      member.planId = newPlanId;
      if (aptoEntregadoHoy) {
        member.aptoEstado = "vigente";
        member.aptoNota = "Apto médico entregado y validado hoy en recepción.";
      }
    }
  }
}

function openMercadoPagoCheckout(checkoutPayload) {
  pendingMPCheckout = checkoutPayload;
  const p = checkoutPayload.payment;

  document.getElementById("mp-tipo-operacion").innerText = p.esAlta ? "Alta de Nuevo Socio" : "Renovación de Cuota";
  document.getElementById("mp-socio-nombre").innerText = p.socio;
  document.getElementById("mp-plan-detalle").innerText = `${p.plan} · ${p.planSub}`;
  document.getElementById("mp-total-importe").innerText = formatARS(p.importe);

  const descTag = document.getElementById("mp-descuento-tag");
  if (p.descuentoPct > 0) {
    descTag.innerText = `Incluye ${p.descuentoPct}% OFF`;
    descTag.classList.remove("hidden");
  } else {
    descTag.classList.add("hidden");
  }

  document.getElementById("mp-ref-code").innerText = `OF-${p.id}`;
  document.getElementById("mp-operacion-input").value = "";

  closeModal(checkoutPayload.sourceModal);
  openModal("modal-cobro-mp");

  iniciarCobroQRReal({
    amount: p.importe,
    title: `${p.plan} - Oeste Fitness`,
    description: `${p.esAlta ? "Alta" : "Renovación"} ${p.socio} (DNI ${p.dni})`,
    paymentId: p.id,
    extraPayload: checkoutPayload.backendDraft || {},
    onApproved: (mpPaymentId, stData) => {
      const formattedId = String(mpPaymentId || "").startsWith("MP-")
        ? String(mpPaymentId)
        : `MP-${mpPaymentId}`;
      document.getElementById("mp-operacion-input").value = formattedId;

      if (pendingMPCheckout && stData) {
        if (stData.payment) pendingMPCheckout.payment = stData.payment;
        if (stData.member) pendingMPCheckout.backendMember = stData.member;
      }

      const statusBadge = document.getElementById("mp-status-badge");
      statusBadge.className = "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container/20 text-on-primary-container font-label-sm text-label-sm font-semibold";
      statusBadge.innerHTML = `<span class="material-symbols-outlined text-[15px]" aria-hidden="true">check_circle</span>Pago acreditado automáticamente (${formattedId})`;

      setTimeout(() => {
        finalizarRegistroMP("Pagado", formattedId, true);
      }, 650);
    }
  });
}

async function volverDesdeMP() {
  detenerPollingMP();
  if (!pendingMPCheckout) {
    closeModal("modal-cobro-mp");
    return;
  }

  if (USE_BACKEND && URLS.cancelarBorrador && pendingMPCheckout.backendPaymentId) {
    try {
      await fetch(URLS.cancelarBorrador, {
        method: "POST",
        headers: apiHeaders(),
        body: JSON.stringify({ payment_id: pendingMPCheckout.backendPaymentId })
      });
    } catch (err) {
      console.warn("No se pudo cancelar borrador MP:", err);
    }
  }

  const sourceModal = pendingMPCheckout.sourceModal;
  pendingMPCheckout = null;
  closeModal("modal-cobro-mp");
  openModal(sourceModal);
}

async function finalizarRegistroMP(estadoFinal, codigoMP, alreadyPersisted = false) {
  if (!pendingMPCheckout) return;
  detenerPollingMP();

  if (USE_BACKEND && !alreadyPersisted && URLS.confirmarManual && pendingMPCheckout.backendPaymentId) {
    try {
      const res = await fetch(URLS.confirmarManual, {
        method: "POST",
        headers: apiHeaders(),
        body: JSON.stringify({
          payment_id: pendingMPCheckout.backendPaymentId,
          external_reference: pendingMPCheckout.externalReference || "",
          operacion_mp: codigoMP,
          estado: estadoFinal
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast("Error al confirmar MP", data.error || "No se pudo actualizar el pago en el servidor.");
        return;
      }
      if (data.payment) pendingMPCheckout.payment = data.payment;
      if (data.member) pendingMPCheckout.backendMember = data.member;
    } catch (err) {
      showToast("Error de red", "No se pudo comunicar con Django para confirmar el pago.");
      return;
    }
  }

  const { payment, modalKey, resetFormId } = pendingMPCheckout;

  payment.estado = estadoFinal;
  payment.operacionMP = codigoMP;
  upsertPayment(payment);

  if (estadoFinal === "Pagado" || pendingMPCheckout.backendMember) {
    applyMemberSideEffects(pendingMPCheckout);
  } else if (pendingMPCheckout.newMember) {
    upsertMember(pendingMPCheckout.newMember);
  }

  if (resetFormId) {
    document.getElementById(resetFormId)?.reset();
    resetSocioPhoto();
  }
  resetCheckoutState(modalKey);
  pendingMPCheckout = null;

  closeModal("modal-cobro-mp");
  renderPayments();

  if (estadoFinal === "Pagado") {
    showToast(
      payment.esAlta ? "¡Socio Creado y Cobrado!" : "Cuota Renovada (MP)",
      `${payment.socio} · ${formatARS(payment.importe)} acreditado (${payment.operacionMP}).`
    );
    openReciboModal(payment.id, true);
  } else {
    showToast(
      "Pago guardado como Pendiente",
      `Podés validar el cobro MP de ${payment.socio} desde el historial apenas impacte.`
    );
  }
}

function confirmarPagoMP() {
  const input = document.getElementById("mp-operacion-input");
  const rawCode = input.value.trim();
  if (!rawCode) {
    input.focus();
    showToast("Falta N° de operación", "Cargá el comprobante de Mercado Pago o esperá el QR.");
    return;
  }
  const formatted = rawCode.toUpperCase().startsWith("MP-") ? rawCode.toUpperCase() : `MP-${rawCode}`;
  finalizarRegistroMP("Pagado", formatted, false);
}

function simularWebhookMP() {
  if (!pendingMPCheckout) return;
  detenerPollingMP();
  const autoCode = `MP-${Math.floor(10000000 + Math.random() * 89999999)}`;
  document.getElementById("mp-operacion-input").value = autoCode;

  const statusBadge = document.getElementById("mp-status-badge");
  statusBadge.className = "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container/20 text-on-primary-container font-label-sm text-label-sm font-semibold";
  statusBadge.innerHTML = `<span class="material-symbols-outlined text-[15px]" aria-hidden="true">check_circle</span>Pago acreditado automáticamente (${autoCode})`;

  setTimeout(() => {
    finalizarRegistroMP("Pagado", autoCode, false);
  }, 650);
}

function dejarPendienteMP() {
  const rawCode = document.getElementById("mp-operacion-input").value.trim();
  finalizarRegistroMP("Pendiente", rawCode || "En verificación", false);
}

async function validarPagoPendiente(paymentId) {
  const payment = PAYMENTS_DB.find((p) => p.id === paymentId);
  if (!payment || payment.estado !== "Pendiente") return;

  if (USE_BACKEND && URLS.validarPendiente) {
    const res = await fetch(URLS.validarPendiente, {
      method: "POST",
      headers: apiHeaders(),
      body: JSON.stringify({ payment_id: paymentId })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      showToast("Error al validar", data.error || "No se pudo validar el pago en el servidor.");
      return;
    }
    if (data.payment) upsertPayment(data.payment);
    if (data.member) upsertMember(data.member);
    renderPayments();
    const updated = PAYMENTS_DB.find((p) => p.id === paymentId) || payment;
    showToast("Pago Mercado Pago Acreditado", `Se confirmó el cobro de ${updated.socio} (${updated.operacionMP}).`);
    openReciboModal(updated.id, true);
    return;
  }

  payment.estado = "Pagado";
  if (!payment.operacionMP || payment.operacionMP === "En verificación") {
    payment.operacionMP = `MP-${Math.floor(10000000 + Math.random() * 89999999)}`;
  }
  renderPayments();
  showToast("Pago Mercado Pago Acreditado", `Se confirmó el cobro de ${payment.socio} (${payment.operacionMP}).`);
  openReciboModal(payment.id, true);
}

// =========================================================================
// RENDERIZADO DE KPIS Y TABLA DINÁMICA
// =========================================================================
function updateKPIs() {
  const turnoPagos = PAYMENTS_DB.filter((p) => p.esTurnoActivo);
  const pagados = turnoPagos.filter((p) => p.estado === "Pagado");
  const pendientes = turnoPagos.filter((p) => p.estado === "Pendiente");

  const totalTurno = pagados.reduce((acc, p) => acc + p.importe, 0);
  const efectivo = pagados.filter((p) => p.medio === "Efectivo");
  const mp = pagados.filter((p) => p.medio === "Mercado Pago");
  const altas = pagados.filter((p) => p.esAlta).length;

  document.getElementById("kpi-total-turno").innerText = formatARS(totalTurno);
  document.getElementById("kpi-total-count").innerHTML =
    `<span class="material-symbols-outlined text-[14px]" aria-hidden="true">trending_up</span> ${pagados.length} cobros confirmados`;

  document.getElementById("kpi-efectivo").innerText = formatARS(efectivo.reduce((a, p) => a + p.importe, 0));
  document.getElementById("kpi-efectivo-count").innerText = `${efectivo.length} ${efectivo.length === 1 ? "cobro" : "cobros"} · Listo p/ arqueo`;

  document.getElementById("kpi-mp").innerText = formatARS(mp.reduce((a, p) => a + p.importe, 0));
  document.getElementById("kpi-mp-count").innerText = `${mp.length} ${mp.length === 1 ? "transacción acreditada" : "transacciones acreditadas"}`;

  document.getElementById("kpi-altas").innerText = `${altas} ${altas === 1 ? "socio" : "socios"}`;
  document.getElementById("kpi-pendientes-sub").innerText =
    pendientes.length > 0 ? `${pendientes.length} pago(s) MP pendiente(s)` : "Sin pagos pendientes";
}

function renderPayments() {
  const q = (document.getElementById("table-search")?.value || "").trim().toLowerCase();
  const medio = document.getElementById("filter-medio")?.value || "todos";
  const estado = document.getElementById("filter-estado")?.value || "todos";
  const rango = document.getElementById("filter-rango")?.value || "turno";

  const filtered = PAYMENTS_DB.filter((p) => {
    if (rango === "turno" && !p.esTurnoActivo) return false;
    if (medio !== "todos" && p.medio !== medio) return false;
    if (estado !== "todos" && p.estado !== estado) return false;
    if (q) {
      const haystack = `${p.socio} ${p.dni} ${p.cel} ${p.operacionMP} ${p.plan}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const badge = document.getElementById("filter-badge");
  const hasFilter = Boolean(q || medio !== "todos" || estado !== "todos");
  if (hasFilter) {
    const parts = [];
    if (q) parts.push(`"${q}"`);
    if (medio !== "todos") parts.push(medio);
    if (estado !== "todos") parts.push(estado);
    document.getElementById("filter-badge-text").innerText = `Filtro: ${parts.join(" · ")}`;
    badge.classList.remove("hidden");
    badge.classList.add("flex");
  } else {
    badge.classList.add("hidden");
    badge.classList.remove("flex");
  }

  const tbody = document.getElementById("payments-tbody");
  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="py-10 px-space-md text-center text-on-surface-variant">
          No se encontraron operaciones con los filtros seleccionados.
        </td>
      </tr>`;
  } else {
    tbody.innerHTML = filtered
      .map((p) => {
        const isAnulado = p.estado === "Anulado";
        const isPendiente = p.estado === "Pendiente";

        const badgeEstado = isAnulado
          ? `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-error-container text-on-error-container font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-error" aria-hidden="true"></span>Anulado</span>`
          : isPendiente
          ? `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-800 font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" aria-hidden="true"></span>Pendiente</span>`
          : `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-container/20 text-on-primary-container font-label-sm text-label-sm font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-primary-container" aria-hidden="true"></span>Pagado</span>`;

        const badgeMedio =
          p.medio === "Mercado Pago"
            ? `<div class="inline-flex flex-col">
                 <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-secondary-fixed/30 text-on-secondary-fixed font-label-md text-label-md font-semibold">
                   <span class="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">qr_code_2</span>Mercado Pago
                 </span>
                 ${p.operacionMP ? `<span class="text-[11px] font-mono text-outline mt-0.5 pl-1">${p.operacionMP}</span>` : ""}
               </div>`
            : `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-container text-on-surface font-label-md text-label-md font-semibold">
                 <span class="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">payments</span>Efectivo
               </span>`;

        const canAnularDirecto = p.estado === "Pagado" && p.esTurnoActivo;
        const btnAnular = isAnulado
          ? `<button type="button" disabled class="h-8 px-2.5 rounded-lg bg-surface-container text-outline font-label-sm text-label-sm font-medium cursor-not-allowed" title="Anulado por ${p.anuladoPor || p.recepcionista}">Auditado</button>`
          : isPendiente
          ? `<button type="button" onclick="validarPagoPendiente(${p.id})" class="h-8 px-2.5 rounded-lg bg-primary-container text-on-primary-container font-label-sm text-label-sm font-bold flex items-center gap-1 hover:brightness-105 transition-colors cursor-pointer" title="Confirmar acreditación de Mercado Pago"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">verified</span><span>Validar MP</span></button>`
          : canAnularDirecto
          ? `<button type="button" onclick="openAnularModal(${p.id})" class="h-8 px-2.5 rounded-lg bg-error-container/40 text-on-error-container font-label-sm text-label-sm font-semibold flex items-center gap-1 hover:bg-error-container transition-colors cursor-pointer" title="Anular este cobro"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">cancel</span><span>Anular</span></button>`
          : `<button type="button" onclick="openAnularModal(${p.id})" class="h-8 px-2.5 rounded-lg bg-amber-500/15 text-amber-900 hover:bg-amber-500/25 font-label-sm text-label-sm font-semibold flex items-center gap-1 transition-colors cursor-pointer" title="Turno cerrado: requiere PIN de gerencia"><span class="material-symbols-outlined text-[15px]" aria-hidden="true">lock</span><span>Gerencia</span></button>`;

        const anuladoSub = p.anuladoPor
          ? `Motivo: ${p.motivoAnulacion} (${p.anuladoPor})`
          : `Motivo: ${p.motivoAnulacion}`;

        return `
          <tr class="hover:bg-surface-container-low/70 transition-colors ${isAnulado ? "opacity-75" : ""}">
            <td class="py-3.5 px-space-md whitespace-nowrap">
              <span class="font-semibold text-on-surface">${p.fecha}</span>
              <span class="block text-body-sm text-on-surface-variant font-mono">${p.hora}</span>
            </td>
            <td class="py-3.5 px-space-md whitespace-nowrap">
              <div class="flex items-center gap-space-sm">
                <div class="w-8 h-8 rounded-full ${isAnulado ? "bg-error-container/50 text-on-error-container" : "bg-primary-fixed-dim/30 text-on-primary-fixed"} flex items-center justify-center font-bold text-xs">${p.iniciales}</div>
                <div>
                  <span class="font-headline-sm text-body-lg font-bold text-on-surface ${isAnulado ? "line-through" : ""} block leading-tight">${p.socio}</span>
                  <span class="text-body-sm text-outline font-mono">DNI ${p.dni}</span>
                </div>
              </div>
            </td>
            <td class="py-3.5 px-space-md">
              <span class="font-semibold text-on-surface">${p.plan}</span>
              <span class="block text-[11px] ${isAnulado ? "text-error font-medium" : "text-on-surface-variant"}">${isAnulado ? anuladoSub : p.planSub}</span>
            </td>
            <td class="py-3.5 px-space-md whitespace-nowrap">
              <span class="font-headline-sm text-body-lg font-bold ${isAnulado ? "text-outline line-through" : "text-on-surface"}">${formatARS(p.importe)}</span>
              ${p.descuentoPct > 0 && !isAnulado ? `<span class="block text-[11px] font-semibold text-primary">-${p.descuentoPct}% OFF</span>` : ""}
            </td>
            <td class="py-3.5 px-space-md whitespace-nowrap">${badgeMedio}</td>
            <td class="py-3.5 px-space-md whitespace-nowrap">
              <span class="font-medium text-on-surface">${p.recepcionista}</span>
              <span class="block text-[11px] text-outline">${p.turno}</span>
            </td>
            <td class="py-3.5 px-space-md whitespace-nowrap">${badgeEstado}</td>
            <td class="py-3.5 px-space-md whitespace-nowrap text-right">
              <div class="flex items-center justify-end gap-1.5">
                ${!isAnulado ? `<button type="button" onclick="openReciboModal(${p.id})" class="h-8 px-2 rounded-lg bg-surface-container text-on-surface font-label-sm text-label-sm font-semibold flex items-center gap-1 hover:bg-surface-container-high transition-colors cursor-pointer" title="Ver, imprimir o enviar comprobante" aria-label="Comprobante de ${p.socio}"><span class="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">receipt_long</span></button>` : ""}
                ${!isAnulado && !isPendiente ? `<button type="button" onclick="openRenovarForSocio('${p.dni}')" class="h-8 px-2.5 rounded-lg bg-surface-container text-on-surface font-label-sm text-label-sm font-semibold flex items-center gap-1 hover:bg-surface-container-high transition-colors cursor-pointer"><span class="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">sync</span><span>Renovar</span></button>` : ""}
                ${btnAnular}
              </div>
            </td>
          </tr>`;
      })
      .join("");
  }

  document.getElementById("table-count-info").innerText =
    `Mostrando ${filtered.length} de ${PAYMENTS_DB.length} operaciones registradas en Sede San Justo`;
  updateKPIs();
}

function resetFilters() {
  document.getElementById("table-search").value = "";
  document.getElementById("filter-medio").value = "todos";
  document.getElementById("filter-estado").value = "todos";
  renderPayments();
  showToast("Filtros restablecidos", "Mostrando operaciones según el período elegido.");
}

// =========================================================================
// RENDERIZADO DE TARJETAS DE PLANES EN MODALES
// =========================================================================
function renderPlansModal1() {
  const container = document.getElementById("modal1-plans");
  container.innerHTML = PLANS_CATALOG.map((plan) => {
    const isSelected = String(plan.id) === String(selectedPlanModal1?.id);
    const iconsHtml = plan.combo
      ? `<div class="flex items-center gap-1 ${plan.iconColor}">
           <span class="material-symbols-outlined text-[18px]" aria-hidden="true">fitness_center</span>
           <span class="material-symbols-outlined text-[18px]" aria-hidden="true">groups</span>
         </div>`
      : `<div class="flex items-center justify-between">
           <span class="material-symbols-outlined ${plan.iconColor} text-[20px]" aria-hidden="true">${plan.icon}</span>
           <span class="font-label-sm text-label-sm font-bold ${plan.badge === "LIBRE" ? "text-primary" : "text-outline"}">${plan.badge}</span>
         </div>`;

    return `
      <button type="button" onclick="selectPlanModal1('${plan.id}')" class="plan-card text-left p-3 rounded-xl transition-all cursor-pointer flex flex-col justify-between h-28 relative ${isSelected ? "bg-primary-container/10 ring-1 ring-primary-container shadow-sm" : "bg-surface-container-low hover:bg-surface-container"}">
        ${isSelected ? `<span class="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center" aria-hidden="true"><span class="material-symbols-outlined text-[14px]">check</span></span>` : ""}
        <div>
          ${iconsHtml}
          <span class="font-headline-sm text-headline-sm font-bold text-on-surface block mt-1 leading-tight">${plan.nombre}</span>
          <span class="text-[11px] text-on-surface-variant line-clamp-1">${plan.sub}</span>
        </div>
        <div class="plan-price font-headline-sm text-headline-sm font-bold ${isSelected ? "text-primary" : "text-on-surface"}">${formatARS(plan.precio)}</div>
      </button>`;
  }).join("");
  updateCheckoutSummary("modal1");
}

function renderPlansModal2() {
  const container = document.getElementById("modal2-plans");
  container.innerHTML = PLANS_CATALOG.map((plan) => {
    const isSelected = String(plan.id) === String(selectedPlanModal2?.id);
    const isCurrentMemberPlan = selectedRenewalMember && String(plan.id) === String(selectedRenewalMember.planId);
    return `
      <button type="button" onclick="selectPlanModal2('${plan.id}')" class="plan-card-renovar text-left p-3 rounded-xl transition-all cursor-pointer flex flex-col justify-between h-24 relative ${isSelected ? "bg-secondary/15 ring-1 ring-secondary shadow-sm" : "bg-surface-container-low hover:bg-surface-container"}">
        ${isSelected ? `<span class="absolute top-2 right-2 w-4 h-4 rounded-full bg-secondary text-on-secondary flex items-center justify-center text-[10px]" aria-hidden="true">✓</span>` : ""}
        <div>
          <span class="font-label-md text-label-md font-bold text-on-surface block leading-tight">${plan.nombre}</span>
          <span class="text-[11px] ${isCurrentMemberPlan ? "text-secondary font-semibold" : "text-on-surface-variant"} line-clamp-1">${isCurrentMemberPlan ? "Plan actual del socio" : plan.sub}</span>
        </div>
        <div class="plan-price font-headline-sm text-headline-sm font-bold ${isSelected ? "text-secondary" : "text-on-surface"}">${formatARS(plan.precio)}</div>
      </button>`;
  }).join("");
  updateCheckoutSummary("modal2");
}

function selectPlanModal1(planId) {
  const found = PLANS_CATALOG.find((p) => String(p.id) === String(planId));
  if (!found) return;
  selectedPlanModal1 = found;
  renderPlansModal1();
}

function selectPlanModal2(planId) {
  const found = PLANS_CATALOG.find((p) => String(p.id) === String(planId));
  if (!found) return;
  selectedPlanModal2 = found;
  renderPlansModal2();
  renderRenewalMemberCard();
}

// =========================================================================
// CONTROL DE MODALES, ANULACIÓN SEGURA Y REGISTRO DE COBROS
// =========================================================================
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }
  if (modalId === "modal-nuevo-socio") {
    const dias = Number(selectedPlanModal1?.duracionDias) || 30;
    const finISO = addDaysISO(TODAY_ISO, dias);
    const vigSub = document.getElementById("modal1-vigencia-sub");
    if (vigSub) vigSub.innerText = `Sin matrícula · Vigencia: Hoy al ${formatDateAR(finISO)}`;
    updateCheckoutSummary("modal1");
  }
  if (modalId === "modal-renovar-cuota") {
    renderRenewalMemberCard();
    renderPlansModal2();
    updateCheckoutSummary("modal2");
  }
}

function closeModal(modalId) {
  if (modalId === "modal-nuevo-socio") stopCameraStream();
  if (modalId === "modal-cobro-mp") detenerPollingMP();
  if (modalId === "modal-renovar-cuota") {
    document.getElementById("renovar-search-results")?.classList.add("hidden");
  }
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add("hidden");
    document.body.style.overflow = "auto";
  }
}

function openAnularModal(paymentId) {
  const payment = PAYMENTS_DB.find((p) => p.id === paymentId);
  if (!payment || payment.estado === "Anulado") return;
  pendingAnularId = payment.id;

  document.getElementById("anular-socio-name").innerText = payment.socio;
  document.getElementById("anular-importe").innerText = formatARS(payment.importe);
  document.getElementById("anular-meta").innerText = `Cobrado el ${payment.fecha} ${payment.hora} · ${payment.medio} (Turno ${payment.turno})`;
  document.getElementById("anular-obs").value = "";

  const gerenciaBox = document.getElementById("anular-gerencia-box");
  const pinInput = document.getElementById("anular-gerencia-pin");
  pinInput.value = "";
  if (!payment.esTurnoActivo) {
    gerenciaBox.classList.remove("hidden");
    document.getElementById("anular-subtitle").innerText = "Operación de turno cerrado · Requiere firma de Gerencia";
    document.getElementById("anular-impacto-texto").innerText =
      "Se registrará un ajuste contable de auditoría sin alterar el cierre físico de efectivo del turno actual.";
  } else {
    gerenciaBox.classList.add("hidden");
    document.getElementById("anular-subtitle").innerText = "Acción auditada bajo firma de turno recepción";
    document.getElementById("anular-impacto-texto").innerText =
      "Al anular, se revertirá el vencimiento en molinete y se descontará del balance de caja del turno activo.";
  }

  const mpBox = document.getElementById("anular-mp-box");
  const mpCheck = document.getElementById("anular-mp-confirm");
  mpCheck.checked = false;
  if (payment.medio === "Mercado Pago") {
    document.getElementById("anular-mp-code").innerText = payment.operacionMP || "Sin código";
    mpBox.classList.remove("hidden");
  } else {
    mpBox.classList.add("hidden");
  }

  openModal("modal-anular-pago");
}

async function confirmAnular() {
  const payment = PAYMENTS_DB.find((p) => p.id === pendingAnularId);
  if (!payment) return;

  const pin = document.getElementById("anular-gerencia-pin").value.trim();
  if (!payment.esTurnoActivo && !USE_BACKEND && pin !== GERENCIA_PIN) {
    showToast("PIN de Gerencia incorrecto", "Ingresá el PIN válido para autorizar la anulación.");
    document.getElementById("anular-gerencia-pin").focus();
    return;
  }

  if (payment.medio === "Mercado Pago") {
    const checked = document.getElementById("anular-mp-confirm").checked;
    if (!checked) {
      showToast("Falta confirmación MP", "Marcá la casilla confirmando la gestión de devolución en Mercado Pago.");
      document.getElementById("anular-mp-confirm").focus();
      return;
    }
  }

  const motivo = document.getElementById("anular-motivo").value;
  const observaciones = document.getElementById("anular-obs").value.trim();

  if (USE_BACKEND && URLS.anularPago) {
    const res = await fetch(URLS.anularPago, {
      method: "POST",
      headers: apiHeaders(),
      body: JSON.stringify({
        payment_id: payment.id,
        motivo,
        observaciones,
        gerencia_pin: pin
      })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      showToast("Error al anular", data.error || "No se pudo anular el registro en el servidor.");
      return;
    }
    if (data.payment) upsertPayment(data.payment);
    if (data.member) upsertMember(data.member);
  } else {
    payment.estado = "Anulado";
    payment.motivoAnulacion = motivo;
    payment.anuladoPor = payment.esTurnoActivo ? RECEPCIONISTA_ACTUAL : "Gerencia (PIN OK)";
  }

  pendingAnularId = null;
  closeModal("modal-anular-pago");
  renderPayments();
  showToast(
    "Cobro Anulado y Auditado",
    payment.medio === "Mercado Pago"
      ? "Registro anulado. Recordá verificar el reembolso en la app de Mercado Pago."
      : "El registro se marcó como auditado y se ajustó el balance de caja."
  );
}

function validateCashBeforeSubmit(modalKey, total) {
  const raw = document.getElementById(`${modalKey}-efectivo-input`)?.value.trim();
  if (!raw) return { ok: true, vuelto: 0 };
  const recibido = Number(raw);
  if (recibido < total) {
    showToast("Efectivo insuficiente", `Faltan ${formatARS(total - recibido)} para completar el pago.`);
    document.getElementById(`${modalKey}-efectivo-input`)?.focus();
    return { ok: false, vuelto: 0 };
  }
  return { ok: true, vuelto: recibido - total };
}

async function saveNewMember() {
  const nombre = document.getElementById("nuevo-nombre").value.trim() || "Nuevo";
  const apellido = document.getElementById("nuevo-apellido").value.trim() || "Socio";
  const fullName = `${nombre} ${apellido}`;
  const dni = document.getElementById("nuevo-dni").value.trim() || "00.000.000";
  const nacimiento = document.getElementById("nuevo-nacimiento").value;
  const calle = document.getElementById("nuevo-calle").value.trim();
  const altura = document.getElementById("nuevo-altura").value.trim();
  const piso = document.getElementById("nuevo-piso").value.trim();
  const depto = document.getElementById("nuevo-depto").value.trim();
  const localidad = document.getElementById("nuevo-localidad").value;
  const cel = document.getElementById("nuevo-cel").value.trim() || "11 0000 0000";
  const email = document.getElementById("nuevo-email").value.trim();
  const telEmergencia = document.getElementById("nuevo-emergencia-tel").value.trim();
  const contactoEmergencia = document.getElementById("nuevo-emergencia-contacto").value.trim();
  const otorgaGracia = document.getElementById("nuevo-apto-gracia").checked;
  const fotoBase64 = getCapturedPhotoBase64();

  const medio = checkoutState.modal1.medio;
  const { plan, pct, total } = getCheckoutTotals("modal1");
  const nextId = Math.max(...PAYMENTS_DB.map((p) => p.id), 100) + 1;
  const dias = Number(plan?.duracionDias) || 30;
  const finISO = addDaysISO(TODAY_ISO, dias);

  const backendDraft = {
    tipo: "alta",
    nombre,
    apellido,
    dni,
    nacimiento,
    calle,
    altura,
    piso,
    depto,
    localidad,
    cel,
    email,
    tel_emergencia: telEmergencia,
    contacto_emergencia: contactoEmergencia,
    otorga_gracia: otorgaGracia,
    foto_base64: fotoBase64,
    plan_id: plan.id,
    descuento_pct: pct,
    importe: total,
    medio
  };

  const newMemberObj = {
    dni,
    nombre: fullName,
    iniciales: getInitials(fullName),
    cel,
    telEmergencia,
    contactoEmergencia,
    planId: plan.id,
    vencimiento: finISO,
    aptoEstado: otorgaGracia ? "gracia" : "sin_entregar",
    aptoNota: otorgaGracia
      ? "Alta reciente: 15 días de gracia para presentar certificado médico."
      : "Pendiente de entrega de certificado médico."
  };

  let draftPayment = {
    id: nextId,
    fecha: formatDateAR(TODAY_ISO),
    hora: getCurrentTimeLabel(),
    socio: fullName,
    iniciales: getInitials(fullName),
    dni,
    cel,
    plan: plan.nombre,
    planSub: plan.sub,
    vigencia: `${formatDateAR(TODAY_ISO)} al ${formatDateAR(finISO)}`,
    importe: total,
    descuentoPct: pct,
    vuelto: 0,
    medio,
    operacionMP: "",
    recepcionista: RECEPCIONISTA_ACTUAL,
    turno: TURNO_ACTUAL,
    esTurnoActivo: true,
    esAlta: true,
    estado: "Pagado",
    motivoAnulacion: "",
    anuladoPor: ""
  };

  if (medio === "Mercado Pago") {
    openMercadoPagoCheckout({
      sourceModal: "modal-nuevo-socio",
      modalKey: "modal1",
      resetFormId: "form-nuevo-socio",
      payment: draftPayment,
      newMember: newMemberObj,
      backendDraft
    });
    return;
  }

  const cashCheck = validateCashBeforeSubmit("modal1", total);
  if (!cashCheck.ok) return;
  draftPayment.vuelto = cashCheck.vuelto;

  let memberToStore = newMemberObj;
  if (USE_BACKEND && URLS.registrarAlta) {
    const res = await fetch(URLS.registrarAlta, {
      method: "POST",
      headers: apiHeaders(),
      body: JSON.stringify({ ...backendDraft, vuelto: cashCheck.vuelto })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      showToast("Error al registrar alta", data.error || "Revisá los datos ingresados.");
      return;
    }
    if (data.payment) draftPayment = data.payment;
    if (data.member) memberToStore = data.member;
  }

  upsertPayment(draftPayment);
  upsertMember(memberToStore);
  document.getElementById("form-nuevo-socio").reset();
  resetSocioPhoto();
  resetCheckoutState("modal1");
  closeModal("modal-nuevo-socio");
  renderPayments();

  const msgVuelto = cashCheck.vuelto > 0 ? ` · Vuelto: ${formatARS(cashCheck.vuelto)}` : "";
  showToast("¡Socio Creado!", `Alta de ${fullName} cobrada en efectivo (${formatARS(total)})${msgVuelto}.`);
  openReciboModal(draftPayment.id, true);
}

async function confirmRenewal() {
  const m = selectedRenewalMember;
  if (!m) {
    showToast("Sin socio seleccionado", "Primero creá o seleccioná un socio para renovar.");
    return;
  }

  const calc = calculateRenewalDates(m);
  const aptoEntregadoHoy = document.getElementById("renovar-apto-entregado")?.checked || false;
  const medio = checkoutState.modal2.medio;
  const { plan, pct, total } = getCheckoutTotals("modal2");
  const nextId = Math.max(...PAYMENTS_DB.map((p) => p.id), 100) + 1;

  const backendDraft = {
    tipo: "renovacion",
    dni: m.dni,
    plan_id: plan.id,
    descuento_pct: pct,
    importe: total,
    medio,
    nueva_fecha_inicio: calc.inicio,
    nueva_fecha_fin: calc.fin,
    apto_entregado_hoy: aptoEntregadoHoy
  };

  const renewalUpdate = {
    dni: m.dni,
    newVencimiento: calc.fin,
    newPlanId: plan.id,
    aptoEntregadoHoy
  };

  let draftPayment = {
    id: nextId,
    fecha: formatDateAR(TODAY_ISO),
    hora: getCurrentTimeLabel(),
    socio: m.nombre,
    iniciales: m.iniciales,
    dni: m.dni,
    cel: m.cel,
    plan: plan.nombre,
    planSub: calc.tipo === "reactivacion" ? `Reactivación · ${plan.sub}` : plan.sub,
    vigencia: calc.rangoTexto,
    importe: total,
    descuentoPct: pct,
    vuelto: 0,
    medio,
    operacionMP: "",
    recepcionista: RECEPCIONISTA_ACTUAL,
    turno: TURNO_ACTUAL,
    esTurnoActivo: true,
    esAlta: false,
    estado: "Pagado",
    motivoAnulacion: "",
    anuladoPor: ""
  };

  if (medio === "Mercado Pago") {
    openMercadoPagoCheckout({
      sourceModal: "modal-renovar-cuota",
      modalKey: "modal2",
      resetFormId: null,
      payment: draftPayment,
      renewalUpdate,
      backendDraft
    });
    return;
  }

  const cashCheck = validateCashBeforeSubmit("modal2", total);
  if (!cashCheck.ok) return;
  draftPayment.vuelto = cashCheck.vuelto;

  if (USE_BACKEND && URLS.registrarRenovacion) {
    const res = await fetch(URLS.registrarRenovacion, {
      method: "POST",
      headers: apiHeaders(),
      body: JSON.stringify({ ...backendDraft, vuelto: cashCheck.vuelto })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      showToast("Error al renovar", data.error || "No se pudo guardar la renovación.");
      return;
    }
    if (data.payment) draftPayment = data.payment;
    if (data.member) upsertMember(data.member);
  } else {
    applyMemberSideEffects({ renewalUpdate });
  }

  upsertPayment(draftPayment);
  resetCheckoutState("modal2");
  closeModal("modal-renovar-cuota");
  renderPayments();

  const msgVuelto = cashCheck.vuelto > 0 ? ` · Vuelto: ${formatARS(cashCheck.vuelto)}` : "";
  showToast(
    calc.tipo === "reactivacion" ? "Membresía Reactivada" : "Cuota Renovada",
    `${m.nombre} · Vigente hasta ${formatDateAR(calc.fin)}${msgVuelto}.`
  );
  openReciboModal(draftPayment.id, true);
}

function showToast(title, msg) {
  const toast = document.getElementById("toast-notification");
  document.getElementById("toast-title").innerText = title;
  document.getElementById("toast-message").innerText = msg;

  toast.classList.remove("translate-y-20", "opacity-0");
  toast.classList.add("translate-y-0", "opacity-100");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add("translate-y-20", "opacity-0");
    toast.classList.remove("translate-y-0", "opacity-100");
  }, 3400);
}

// =========================================================================
// EVENTOS GLOBALES E INICIALIZACIÓN
// =========================================================================
document.addEventListener("click", (e) => {
  const wrapper = document.getElementById("renovar-search-wrapper");
  const list = document.getElementById("renovar-search-results");
  if (wrapper && list && !wrapper.contains(e.target)) {
    list.classList.add("hidden");
  }
});

document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    document.getElementById("table-search")?.focus();
  } else if (e.key === "Escape") {
    [
      "modal-nuevo-socio",
      "modal-renovar-cuota",
      "modal-anular-pago",
      "modal-cobro-mp",
      "modal-comprobante"
    ].forEach(closeModal);
  }
});

document.addEventListener("DOMContentLoaded", () => {
  resetSocioPhoto();
  renderPlansModal1();
  renderRenewalMemberCard();
  renderPlansModal2();
  setPaymentMethod("modal1", "Mercado Pago");
  setPaymentMethod("modal2", "Mercado Pago");
  renderPayments();
});
