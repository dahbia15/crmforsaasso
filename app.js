
    const NOTIFICATION_EMAIL = "associationfoursa1@gmail.com";
    const STORAGE_KEY = "forsa_asso_sessions_v3";
    const PROFS_KEY = "forsa_asso_profs_v2";
    const PROF_SESSION_KEY = "forsa_prof_session_v1";
    const ADMIN_CREDS_KEY = "forsa_admin_creds_v1";
    const ADMIN_SESSION_KEY = "forsa_admin_session_v1";

    const DEFAULT_ADMIN_USER = "admin";
    const DEFAULT_ADMIN_HASH = "69026c0f0496d7280e0e60d6a6d7222f81d011a90a39e5ec59f0bf503b4ae965";
    const DEFAULT_PROF_HASH = "bfa92de5fc8010d3f721f6288eb969fa63244da77d358f53d31ca3c861a5a68d";

    const REGIONS = [
      "دار الطالب والطالبة زاوية بن احميدة (بئر كوات)",
      "دار الطالب والطالبة سيدي لعروسي 1",
      "دار الطالب والطالبة سيدي لعروسي 2",
      "دار الطالبة أقرمود",
      "دار الطالبة تكاط",
      "دار الطالب تكاط",
      "دار الطالب والطالبة سيدي الجازولي",
      "دار الطالبة حد الدرى"
    ];
    const REGION_STYLES = {
      "دار الطالب والطالبة زاوية بن احميدة (بئر كوات)": "border-amber-500/40 text-amber-300 bg-amber-500/10",
      "دار الطالب والطالبة سيدي لعروسي 1": "border-orange-500/40 text-orange-300 bg-orange-500/10",
      "دار الطالب والطالبة سيدي لعروسي 2": "border-rose-500/40 text-rose-300 bg-rose-500/10",
      "دار الطالبة أقرمود": "border-sky-500/40 text-sky-300 bg-sky-500/10",
      "دار الطالبة تكاط": "border-purple-500/40 text-purple-300 bg-purple-500/10",
      "دار الطالب تكاط": "border-indigo-500/40 text-indigo-300 bg-indigo-500/10",
      "دار الطالب والطالبة سيدي الجازولي": "border-teal-500/40 text-teal-300 bg-teal-500/10",
      "دار الطالبة حد الدرى": "border-emerald-500/40 text-emerald-300 bg-emerald-500/10"
    };

    // ===== Supabase Client Initialization =====
    const supaCfg = window.FORSA_SUPABASE_CONFIG || {};
    const hasValidSupabaseConfig = (
      typeof supaCfg.url === "string" &&
      supaCfg.url.startsWith("https://") &&
      !supaCfg.url.includes("VOTRE-PROJET") &&
      typeof supaCfg.anonKey === "string" &&
      supaCfg.anonKey.length > 20 &&
      !supaCfg.anonKey.includes("VOTRE_CLE")
    );
    const supabaseClient = (hasValidSupabaseConfig && window.supabase && typeof window.supabase.createClient === "function")
      ? window.supabase.createClient(supaCfg.url, supaCfg.anonKey)
      : null;

    let usingSupabase = false;
    let realtimeChannel = null;

    function updateDbStatusUI(mode, customText) {
      const badge = document.getElementById("dbStatusBadge");
      const dot = document.getElementById("dbStatusDot");
      const text = document.getElementById("dbStatusText");
      if (!badge || !dot || !text) return;

      if (mode === "supabase") {
        badge.className = "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium normal-case tracking-normal border border-emerald-500/40 bg-emerald-500/10 text-emerald-300";
        dot.className = "w-1.5 h-1.5 rounded-full bg-emerald-500";
        text.textContent = customText || "Supabase connecté";
      } else if (mode === "loading") {
        badge.className = "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium normal-case tracking-normal border border-sky-500/40 bg-sky-500/10 text-sky-300";
        dot.className = "w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse";
        text.textContent = customText || "Connexion...";
      } else if (mode === "error") {
        badge.className = "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium normal-case tracking-normal border border-rose-500/40 bg-rose-500/10 text-rose-300";
        dot.className = "w-1.5 h-1.5 rounded-full bg-rose-500";
        text.textContent = customText || "Erreur DB (local)";
      } else {
        badge.className = "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium normal-case tracking-normal border border-amber-500/40 bg-amber-500/10 text-amber-300";
        dot.className = "w-1.5 h-1.5 rounded-full bg-amber-500";
        text.textContent = customText || "Mode local";
      }
    }

    // Mappers DB <-> App
    function mapProfFromDb(row) {
      return {
        id: row.id,
        username: row.username,
        fullName: row.full_name,
        region: row.region,
        passwordHash: row.password_hash
      };
    }

    function mapProfToDb(p) {
      return {
        id: p.id,
        username: p.username,
        full_name: p.fullName,
        region: p.region,
        password_hash: p.passwordHash
      };
    }

    function mapSessionFromDb(row) {
      return {
        id: row.id,
        profId: row.prof_id,
        nomProf: row.nom_prof,
        nomEtudiant: row.nom_etudiant,
        nombreEtudiants: row.nombre_etudiants,
        region: row.region,
        module: row.module,
        titreModule: row.titre_module,
        description: row.description,
        createdAt: row.created_at
      };
    }

    function mapSessionToDb(s) {
      return {
        id: s.id,
        prof_id: s.profId || null,
        nom_prof: s.nomProf,
        nom_etudiant: s.nomEtudiant,
        nombre_etudiants: Number(s.nombreEtudiants) || 1,
        region: s.region,
        module: s.module,
        titre_module: s.titreModule,
        description: s.description,
        created_at: s.createdAt
      };
    }

    // Pure JS SHA-256 (works reliably in ALL contexts: https, http, file://, sandbox iframes)
    function sha256Pure(ascii) {
      function rightRotate(value, amount) {
        return (value >>> amount) | (value << (32 - amount));
      }
      const mathPow = Math.pow;
      const maxWord = mathPow(2, 32);
      const lengthProperty = 'length';
      let i, j;
      let result = '';
      const words = [];
      let hash = sha256Pure.h = sha256Pure.h || [];
      const k = sha256Pure.k = sha256Pure.k || [];
      let primeCounter = k[lengthProperty];
      const isComposite = {};
      for (let candidate = 2; primeCounter < 64; candidate++) {
        if (!isComposite[candidate]) {
          for (i = 0; i < 313; i += candidate) isComposite[i] = candidate;
          hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
          k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
        }
      }
      const bytes = new TextEncoder().encode(ascii);
      let bin = '';
      for (i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      const bitLen = bin.length * 8;
      bin += String.fromCharCode(128);
      while ((bin.length % 64) - 56) bin += String.fromCharCode(0);
      for (i = 0; i < bin.length; i++) {
        j = bin.charCodeAt(i);
        words[i >> 2] |= j << (((3 - i) % 4) * 8);
      }
      words[words.length] = (bitLen / maxWord) | 0;
      words[words.length] = bitLen | 0;
      let h = hash.slice(0, 8);
      for (j = 0; j < words.length;) {
        const w = words.slice(j, j += 16);
        const oldHash = h.slice(0);
        for (i = 0; i < 64; i++) {
          const w15 = w[i - 15], w2 = w[i - 2];
          const a = h[0], e = h[4];
          const temp1 = h[7]
            + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
            + ((e & h[5]) ^ ((~e) & h[6]))
            + k[i]
            + (w[i] = (i < 16) ? w[i] : (
              w[i - 16]
              + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
              + w[i - 7]
              + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
            ) | 0);
          const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
            + ((a & h[1]) ^ (a & h[2]) ^ (h[1] & h[2]));
          h = [(temp1 + temp2) | 0].concat(h);
          h[4] = (h[4] + temp1) | 0;
        }
        for (i = 0; i < 8; i++) h[i] = (h[i] + oldHash[i]) | 0;
      }
      for (i = 0; i < 8; i++) {
        for (j = 3; j + 1; j--) {
          const b = (h[i] >> (j * 8)) & 255;
          result += ((b < 16) ? '0' : '') + b.toString(16);
        }
      }
      return result;
    }

    async function sha256Hex(text) {
      return sha256Pure(String(text));
    }

    function createDefaultProfs() {
      return [
        { id: "prof-youssef", username: "youssef", fullName: "Youssef Benali", region: "دار الطالب والطالبة زاوية بن احميدة (بئر كوات)", passwordHash: DEFAULT_PROF_HASH },
        { id: "prof-khadija", username: "khadija", fullName: "Khadija El Amrani", region: "دار الطالبة أقرمود", passwordHash: DEFAULT_PROF_HASH },
        { id: "prof-rachid", username: "rachid", fullName: "Rachid Mansouri", region: "دار الطالبة حد الدرى", passwordHash: DEFAULT_PROF_HASH },
        { id: "prof-nadia", username: "nadia", fullName: "Nadia Fassi", region: "دار الطالب والطالبة سيدي لعروسي 1", passwordHash: DEFAULT_PROF_HASH }
      ];
    }

    function loadProfsLocal() {
      try {
        const raw = localStorage.getItem(PROFS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
      return createDefaultProfs();
    }

    function saveProfsLocal(list) {
      try { localStorage.setItem(PROFS_KEY, JSON.stringify(list)); } catch (e) {}
    }

    function daysAgoISO(days) {
      const d = new Date();
      d.setHours(10, 30, 0, 0);
      d.setDate(d.getDate() - days);
      return d.toISOString();
    }

    function createSampleData() {
      return [
        {
          id: "sample-1",
          profId: "prof-youssef",
          nomProf: "Youssef Benali",
          nomEtudiant: "Salma Idrissi",
          nombreEtudiants: 1,
          region: "دار الطالب والطالبة زاوية بن احميدة (بئر كوات)",
          module: "Développement personnel",
          titreModule: "Confiance en soi et prise de parole",
          description: "Atelier pratique avec exercices de présentation orale devant le groupe et retour constructif.",
          createdAt: daysAgoISO(0)
        },
        {
          id: "sample-2",
          profId: "prof-khadija",
          nomProf: "Khadija El Amrani",
          nomEtudiant: "Omar Tazi",
          nombreEtudiants: 1,
          region: "دار الطالبة أقرمود",
          module: "Orientation & Projet",
          titreModule: "Construction du projet personnel",
          description: "Identification des forces, intérêts professionnels et définition des objectifs à court terme.",
          createdAt: daysAgoISO(2)
        },
        {
          id: "sample-3",
          profId: "prof-rachid",
          nomProf: "Rachid Mansouri",
          nomEtudiant: "Amina Berrada",
          nombreEtudiants: 1,
          region: "دار الطالبة حد الدرى",
          module: "Soutien scolaire",
          titreModule: "Méthodologie de révision",
          description: "Apprentissage de la méthode Pomodoro, fiches de synthèse et planification hebdomadaire.",
          createdAt: daysAgoISO(4)
        },
        {
          id: "sample-4",
          profId: "prof-nadia",
          nomProf: "Nadia Fassi",
          nomEtudiant: "Hamza Chraibi",
          nombreEtudiants: 1,
          region: "دار الطالب والطالبة سيدي لعروسي 1",
          module: "Communication & Soft Skills",
          titreModule: "Travail en équipe et écoute active",
          description: "Jeux de rôle en binôme pour développer l'écoute active et la résolution pacifique des conflits.",
          createdAt: daysAgoISO(6)
        },
        {
          id: "sample-5",
          profId: "prof-youssef",
          nomProf: "Youssef Benali",
          nomEtudiant: "Imane Ziani",
          nombreEtudiants: 1,
          region: "دار الطالب والطالبة زاوية بن احميدة (بئر كوات)",
          module: "Informatique & Bureautique",
          titreModule: "Initiation à Word et Excel",
          description: "Création d'un CV structuré et mise en forme d'un tableau de suivi simple.",
          createdAt: daysAgoISO(12)
        },
        {
          id: "sample-6",
          profId: "prof-khadija",
          nomProf: "Khadija El Amrani",
          nomEtudiant: "Mehdi Alaoui",
          nombreEtudiants: 1,
          region: "دار الطالبة أقرمود",
          module: "Développement personnel",
          titreModule: "Gestion du temps et priorités",
          description: "Utilisation de la matrice d'Eisenhower pour organiser les études et les activités associatives.",
          createdAt: daysAgoISO(17)
        }
      ];
    }

    function loadSessionsLocal() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (e) {}
      return createSampleData();
    }

    function saveSessionsLocal(list) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
    }

    function loadAdminCredsLocal() {
      try {
        const raw = localStorage.getItem(ADMIN_CREDS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.username && parsed.passwordHash) return parsed;
        }
      } catch (e) {}
      return { username: DEFAULT_ADMIN_USER, passwordHash: DEFAULT_ADMIN_HASH };
    }

    function saveAdminCredsLocal(creds) {
      try { localStorage.setItem(ADMIN_CREDS_KEY, JSON.stringify(creds)); } catch (e) {}
    }

    let profs = loadProfsLocal();
    let sessions = loadSessionsLocal();
    let adminCreds = loadAdminCredsLocal();
    let currentView = "user";
    let currentPeriod = "month";
    let pendingDeleteId = null;
    let regionChartInstance = null;
    let moduleChartInstance = null;
    let toastTimer = null;
    let adminAuthMemory = false;
    let activeProfIdMemory = null;

    // ===== Supabase Sync Functions =====
    async function syncFromSupabase(silent = false) {
      if (!supabaseClient) {
        usingSupabase = false;
        updateDbStatusUI("local");
        return false;
      }
      if (!silent) updateDbStatusUI("loading", "Synchronisation...");
      try {
        const [profsRes, sessionsRes, settingsRes] = await Promise.all([
          supabaseClient.from("profs").select("*").order("created_at", { ascending: true }),
          supabaseClient.from("sessions").select("*").order("created_at", { ascending: false }),
          supabaseClient.from("app_settings").select("*").eq("key", "admin_creds").maybeSingle()
        ]);

        if (profsRes.error) throw profsRes.error;
        if (sessionsRes.error) throw sessionsRes.error;

        profs = (profsRes.data || []).map(mapProfFromDb);
        sessions = (sessionsRes.data || []).map(mapSessionFromDb);
        saveProfsLocal(profs);
        saveSessionsLocal(sessions);

        if (settingsRes && !settingsRes.error && settingsRes.data) {
          adminCreds = {
            username: settingsRes.data.username,
            passwordHash: settingsRes.data.password_hash
          };
          saveAdminCredsLocal(adminCreds);
        }

        usingSupabase = true;
        updateDbStatusUI("supabase");
        rerenderCurrentView();
        return true;
      } catch (err) {
        console.error("Supabase sync error:", err);
        usingSupabase = false;
        updateDbStatusUI("error", "Erreur DB (local)");
        if (!silent) showToast("Erreur Supabase : vérifiez vos clés ou le script SQL.");
        return false;
      }
    }

    function setupRealtime() {
      if (!supabaseClient || realtimeChannel) return;
      try {
        realtimeChannel = supabaseClient
          .channel("forsa-live-changes")
          .on("postgres_changes", { event: "*", schema: "public", table: "sessions" }, () => {
            syncFromSupabase(true);
          })
          .on("postgres_changes", { event: "*", schema: "public", table: "profs" }, () => {
            syncFromSupabase(true);
          })
          .subscribe();
      } catch (err) {
        console.warn("Realtime subscription skipped:", err);
      }
    }

    function rerenderCurrentView() {
      updateAdminTabIndicator();
      if (currentView === "admin" && isAdminAuthenticated()) {
        document.getElementById("activeAdminName").textContent = adminCreds.username;
        renderAdmin();
        const pm = document.getElementById("profsModal");
        if (pm && !pm.classList.contains("hidden")) renderProfsList();
      } else if (currentView === "user") {
        const prof = getActiveProf();
        if (prof) renderUserSide(prof);
      }
    }

    function isAdminAuthenticated() {
      try { return sessionStorage.getItem(ADMIN_SESSION_KEY) === "1"; } catch (e) { return adminAuthMemory; }
    }

    function setAdminAuthenticated(val) {
      adminAuthMemory = !!val;
      try {
        if (val) sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
        else sessionStorage.removeItem(ADMIN_SESSION_KEY);
      } catch (e) {}
      updateAdminTabIndicator();
    }

    function getActiveProf() {
      let id = activeProfIdMemory;
      try { id = sessionStorage.getItem(PROF_SESSION_KEY) || id; } catch (e) {}
      if (!id) return null;
      return profs.find(p => p.id === id) || null;
    }

    function setActiveProf(prof) {
      activeProfIdMemory = prof ? prof.id : null;
      try {
        if (prof) sessionStorage.setItem(PROF_SESSION_KEY, prof.id);
        else sessionStorage.removeItem(PROF_SESSION_KEY);
      } catch (e) {}
    }

    function updateAdminTabIndicator() {
      const lockIcon = document.getElementById("adminLockIcon");
      const badge = document.getElementById("adminBadge");
      if (isAdminAuthenticated()) {
        lockIcon.classList.add("hidden");
        badge.classList.remove("hidden");
        badge.textContent = sessions.length;
      } else {
        lockIcon.classList.remove("hidden");
        badge.classList.add("hidden");
      }
    }

    // Date & formatting helpers
    function isWithinLastDays(isoStr, days) {
      const t = new Date(isoStr).getTime();
      if (Number.isNaN(t)) return false;
      const diff = Date.now() - t;
      return diff >= -86400000 && diff <= days * 86400000;
    }

    function isThisWeek(isoStr) { return isWithinLastDays(isoStr, 7); }

    function isThisMonth(isoStr) {
      const d = new Date(isoStr);
      if (Number.isNaN(d.getTime())) return false;
      const now = new Date();
      return (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) || isWithinLastDays(isoStr, 30);
    }

    function formatDate(isoStr) {
      const d = new Date(isoStr);
      if (Number.isNaN(d.getTime())) return "";
      return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
    }

    function escapeHtml(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function showToast(message) {
      const toast = document.getElementById("toast");
      document.getElementById("toastText").textContent = message;
      toast.classList.remove("hidden");
      toast.classList.add("flex");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toast.classList.add("hidden");
        toast.classList.remove("flex");
      }, 3200);
    }

    // Email payload builders
    function buildSessionEmail(record) {
      const subject = `[Association Forsa] Nouvelle séance — ${record.region} — ${record.nomProf}`;
      const body = [
        "Bonjour Association Forsa,",
        "",
        "Une nouvelle séance vient d'être enregistrée :",
        `• Date : ${formatDate(record.createdAt)}`,
        `• Professeur : ${record.nomProf}`,
        `• Étudiants (${record.nombreEtudiants || 1}) : ${record.nomEtudiant}`,
        `• Région : ${record.region}`,
        `• Module : ${record.module}`,
        `• Titre du module : ${record.titreModule}`,
        `• Description : ${record.description}`,
        "",
        "— Plateforme Association Forsa"
      ].join("\n");
      return { subject, body };
    }

    function buildAdminSummaryEmail(list, periodLabel) {
      const weekCount = sessions.filter(s => isThisWeek(s.createdAt)).length;
      const monthCount = sessions.filter(s => isThisMonth(s.createdAt)).length;
      const lines = [
        `Rapport Association Forsa (${periodLabel})`,
        `• Séances cette semaine : ${weekCount}`,
        `• Séances ce mois : ${monthCount}`,
        `• Fiches dans cette sélection : ${list.length}`,
        "",
        "Détails par région :"
      ];
      REGIONS.forEach(r => {
        const w = sessions.filter(s => s.region === r && isThisWeek(s.createdAt)).length;
        const m = sessions.filter(s => s.region === r && isThisMonth(s.createdAt)).length;
        lines.push(`- ${r} : ${w} (semaine) / ${m} (mois)`);
      });
      if (list.length > 0) {
        lines.push("", "Dernières fiches :");
        list.slice(0, 15).forEach(s => {
          lines.push(`• [${formatDate(s.createdAt)}] ${s.region} | Prof: ${s.nomProf} | Étudiants (${s.nombreEtudiants || 1}): ${s.nomEtudiant} | ${s.module}: ${s.titreModule}`);
        });
      }
      const subject = `[Association Forsa] Rapport statistiques — ${periodLabel}`;
      return { subject, body: lines.join("\n") };
    }

    function openEmailModal(payload) {
      const subject = payload.subject || "";
      const body = payload.body || "";
      document.getElementById("emailModalSubject").value = subject;
      document.getElementById("emailModalBody").value = body;
      document.getElementById("openGmailLink").href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(NOTIFICATION_EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      document.getElementById("openMailtoLink").href = `mailto:${NOTIFICATION_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      const modal = document.getElementById("emailModal");
      modal.classList.remove("hidden");
      modal.classList.add("flex");
    }

    function closeEmailModal() {
      const modal = document.getElementById("emailModal");
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }

    function filterByPeriod(list, period) {
      if (period === "week") return list.filter(s => isThisWeek(s.createdAt));
      if (period === "month") return list.filter(s => isThisMonth(s.createdAt));
      return list.slice();
    }

    function getFilteredAdminSessions() {
      const query = document.getElementById("searchInput").value.trim().toLowerCase();
      const regionVal = document.getElementById("regionFilter").value;
      return filterByPeriod(sessions, currentPeriod)
        .filter(s => {
          if (regionVal && s.region !== regionVal) return false;
          if (!query) return true;
          return (
            s.nomProf.toLowerCase().includes(query) ||
            s.nomEtudiant.toLowerCase().includes(query) ||
            s.module.toLowerCase().includes(query) ||
            s.titreModule.toLowerCase().includes(query) ||
            s.region.toLowerCase().includes(query) ||
            s.description.toLowerCase().includes(query)
          );
        })
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    // View Switching
    function switchView(view) {
      currentView = view;
      const viewProfLogin = document.getElementById("viewProfLogin");
      const viewUser = document.getElementById("viewUser");
      const viewAdminLogin = document.getElementById("viewAdminLogin");
      const viewAdmin = document.getElementById("viewAdmin");
      const tabUser = document.getElementById("tabUser");
      const tabAdmin = document.getElementById("tabAdmin");

      const activeClasses = ["bg-white", "text-slate-950", "shadow-sm"];
      const inactiveClasses = ["text-slate-300", "hover:text-white", "hover:bg-slate-800/70"];

      updateAdminTabIndicator();
      viewProfLogin.classList.add("hidden");
      viewUser.classList.add("hidden");
      viewAdminLogin.classList.add("hidden");
      viewAdmin.classList.add("hidden");

      if (view === "user") {
        tabUser.classList.add(...activeClasses);
        tabUser.classList.remove(...inactiveClasses);
        tabAdmin.classList.remove(...activeClasses);
        tabAdmin.classList.add(...inactiveClasses);

        const prof = getActiveProf();
        if (prof) {
          viewUser.classList.remove("hidden");
          renderUserSide(prof);
        } else {
          viewProfLogin.classList.remove("hidden");
          document.getElementById("profLoginError").classList.add("hidden");
        }
      } else {
        tabAdmin.classList.add(...activeClasses);
        tabAdmin.classList.remove(...inactiveClasses);
        tabUser.classList.remove(...activeClasses);
        tabUser.classList.add(...inactiveClasses);

        if (isAdminAuthenticated()) {
          viewAdmin.classList.remove("hidden");
          document.getElementById("activeAdminName").textContent = adminCreds.username;
          renderAdmin();
        } else {
          viewAdminLogin.classList.remove("hidden");
          document.getElementById("loginError").classList.add("hidden");
        }
      }
    }

    // Strict Isolation: prof ONLY sees their own sessions & stats
    function renderUserSide(prof) {
      if (!prof) return;
      document.getElementById("activeProfName").textContent = prof.fullName;
      const badge = document.getElementById("activeProfRegionBadge");
      badge.textContent = prof.region;
      badge.className = `text-[11px] px-2.5 py-0.5 rounded-full border ar ${REGION_STYLES[prof.region] || "border-slate-700 text-slate-300"}`;

      document.getElementById("nomProf").value = prof.fullName;
      document.getElementById("region").value = prof.region;

      const mySessions = sessions
        .filter(s => s.profId === prof.id || (s.nomProf.toLowerCase() === prof.fullName.toLowerCase() && s.region === prof.region))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      document.getElementById("userWeekCount").textContent = mySessions.filter(s => isThisWeek(s.createdAt)).length;
      document.getElementById("userMonthCount").textContent = mySessions.filter(s => isThisMonth(s.createdAt)).length;
      document.getElementById("profTotalCount").textContent = `${mySessions.length} fiche(s)`;
      updateAdminTabIndicator();

      const container = document.getElementById("recentList");
      if (mySessions.length === 0) {
        container.innerHTML = `<p class="text-xs text-slate-500 py-4 text-center">Vous n'avez pas encore enregistré de séance.</p>`;
        return;
      }

      container.innerHTML = mySessions.map(s => `
        <div class="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5">
          <div class="flex items-start justify-between gap-2">
            <p class="text-sm font-medium text-white truncate">${escapeHtml(s.nomEtudiant)}</p>
            <span class="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 shrink-0">${escapeHtml(s.nombreEtudiants || 1)} étudiant(s)</span>
          </div>
          <p class="text-[11px] text-slate-500 mt-0.5">${formatDate(s.createdAt)}</p>
          <p class="text-xs text-amber-400/90 mt-1 truncate">${escapeHtml(s.module)} — ${escapeHtml(s.titreModule)}</p>
          <p class="text-xs text-slate-400 mt-1.5 line-clamp-2">${escapeHtml(s.description)}</p>
          <div class="mt-2.5 flex justify-end">
            <button type="button" data-email-id="${escapeHtml(s.id)}" class="prof-email-btn text-[11px] text-sky-400 hover:text-sky-300 font-medium transition">
              Envoyer par email →
            </button>
          </div>
        </div>
      `).join("");
    }

    function renderCharts() {
      if (typeof Chart === "undefined") return;

      const weekList = sessions.filter(s => isThisWeek(s.createdAt));
      const monthList = sessions.filter(s => isThisMonth(s.createdAt));
      const weekCounts = REGIONS.map(r => weekList.filter(s => s.region === r).length);
      const monthCounts = REGIONS.map(r => monthList.filter(s => s.region === r).length);

      const regionCtx = document.getElementById("regionChart");
      if (regionChartInstance) regionChartInstance.destroy();
      regionChartInstance = new Chart(regionCtx, {
        type: "bar",
        data: {
          labels: REGIONS,
          datasets: [
            {
              label: "Cette semaine",
              data: weekCounts,
              backgroundColor: "#F59E0B",
              borderRadius: 6,
              maxBarThickness: 32
            },
            {
              label: "Ce mois",
              data: monthCounts,
              backgroundColor: "#0B5D8F",
              borderRadius: 6,
              maxBarThickness: 32
            }
          ]
        },
        options: {
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: "#FFFFFF",
              borderColor: "#CBD5E1",
              borderWidth: 1,
              titleColor: "#0F172A",
              bodyColor: "#334155"
            }
          },
          scales: {
            x: {
              beginAtZero: true,
              ticks: { precision: 0, color: "#64748B", font: { size: 11 } },
              grid: { color: "#E2E8F0" }
            },
            y: {
              grid: { display: false },
              ticks: { color: "#334155", font: { family: "Cairo, Inter, sans-serif", size: 11, weight: "600" } }
            }
          }
        }
      });

      const periodItems = filterByPeriod(sessions, currentPeriod);
      const moduleMap = {};
      periodItems.forEach(s => {
        const key = s.module || "Autre";
        moduleMap[key] = (moduleMap[key] || 0) + 1;
      });
      const modLabels = Object.keys(moduleMap);
      const modValues = Object.values(moduleMap);
      const palette = ["#0B5D8F", "#F59E0B", "#68A82B", "#E84C1E", "#0EA5E9", "#8B5CF6", "#14B8A6"];

      const periodNames = { week: "Cette semaine", month: "Ce mois", all: "Toutes les périodes" };
      document.getElementById("moduleChartSub").textContent = periodNames[currentPeriod] || "";

      const moduleCtx = document.getElementById("moduleChart");
      if (moduleChartInstance) moduleChartInstance.destroy();
      moduleChartInstance = new Chart(moduleCtx, {
        type: "doughnut",
        data: {
          labels: modLabels.length ? modLabels : ["Aucune donnée"],
          datasets: [{
            data: modValues.length ? modValues : [1],
            backgroundColor: modValues.length ? modLabels.map((_, i) => palette[i % palette.length]) : ["#CBD5E1"],
            borderColor: "#FFFFFF",
            borderWidth: 3
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "62%",
          plugins: {
            legend: { position: "bottom", labels: { color: "#334155", boxWidth: 10, padding: 12, font: { size: 11, weight: "500" } } },
            tooltip: {
              backgroundColor: "#FFFFFF",
              borderColor: "#CBD5E1",
              borderWidth: 1,
              titleColor: "#0F172A",
              bodyColor: "#334155"
            }
          }
        }
      });
    }

    function renderAdmin() {
      if (!isAdminAuthenticated()) return;
      const weekList = sessions.filter(s => isThisWeek(s.createdAt));
      const monthList = sessions.filter(s => isThisMonth(s.createdAt));
      const periodItems = filterByPeriod(sessions, currentPeriod);

      updateAdminTabIndicator();
      document.getElementById("kpiWeek").textContent = weekList.length;
      document.getElementById("kpiMonth").textContent = monthList.length;

      const totalStudentsCount = periodItems.reduce((sum, s) => sum + (Number(s.nombreEtudiants) > 0 ? Number(s.nombreEtudiants) : 1), 0);
      const uniqueProfs = new Set(periodItems.map(s => s.nomProf.trim().toLowerCase()).filter(Boolean));
      document.getElementById("kpiStudents").textContent = totalStudentsCount;
      document.getElementById("kpiProfs").textContent = uniqueProfs.size;

      const subLabel = currentPeriod === "week" ? "Cette semaine" : currentPeriod === "month" ? "Ce mois" : "Total global";
      document.getElementById("kpiStudentsSub").textContent = subLabel;
      document.getElementById("kpiProfsSub").textContent = subLabel;

      document.querySelectorAll(".period-btn").forEach(btn => {
        const active = btn.dataset.period === currentPeriod;
        if (active) {
          btn.classList.add("bg-white", "text-slate-950", "border-white");
          btn.classList.remove("border-slate-700", "text-slate-300", "hover:bg-slate-800");
        } else {
          btn.classList.remove("bg-white", "text-slate-950", "border-white");
          btn.classList.add("border-slate-700", "text-slate-300", "hover:bg-slate-800");
        }
      });

      renderCharts();

      const filtered = getFilteredAdminSessions();
      document.getElementById("filteredCount").textContent = `(${filtered.length})`;

      const grid = document.getElementById("recordsGrid");
      if (filtered.length === 0) {
        grid.innerHTML = `
          <div class="col-span-full bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl p-10 text-center">
            <p class="text-sm text-slate-300 font-medium">Aucune séance trouvée</p>
            <p class="text-xs text-slate-500 mt-1">Modifiez vos filtres ou attendez l'envoi d'une fiche par un professeur.</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = filtered.map(s => `
        <article
          data-prof-id="${escapeHtml(s.profId || '')}"
          data-prof-name="${escapeHtml(s.nomProf)}"
          data-prof-region="${escapeHtml(s.region)}"
          class="prof-card cursor-pointer bg-slate-900/70 border border-slate-800 hover:border-sky-500/50 rounded-2xl p-5 flex flex-col justify-between gap-4 transition"
          title="Cliquer pour voir la liste de présence complète de ce professeur"
        >
          <div>
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="text-[11px] uppercase tracking-wider text-slate-500">Professeur</p>
                <h2 class="font-semibold text-base text-white truncate">${escapeHtml(s.nomProf)}</h2>
              </div>
              <span class="text-xs px-2.5 py-0.5 rounded-full border shrink-0 ar ${REGION_STYLES[s.region] || 'border-slate-700 text-slate-300'}">
                ${escapeHtml(s.region)}
              </span>
            </div>

            <div class="mt-3 pt-3 border-t border-slate-800/80 space-y-1.5">
              <p class="text-xs text-slate-400">
                <span class="text-slate-500">Étudiants (${escapeHtml(s.nombreEtudiants || 1)}) :</span> <span class="text-slate-200 font-medium">${escapeHtml(s.nomEtudiant)}</span>
              </p>
              <p class="text-xs text-amber-400 font-medium">${escapeHtml(s.module)}</p>
              <p class="text-sm text-slate-200 font-medium">${escapeHtml(s.titreModule)}</p>
              <p class="text-xs text-slate-400 leading-relaxed pt-1">${escapeHtml(s.description)}</p>
            </div>
          </div>

          <div class="flex items-center justify-between pt-3 border-t border-slate-800/70 text-xs text-slate-500">
            <div class="flex items-center gap-2 min-w-0">
              <span>${formatDate(s.createdAt)}</span>
              <span class="text-sky-400 font-semibold whitespace-nowrap">Voir présence →</span>
            </div>
            <button
              type="button"
              data-delete-id="${escapeHtml(s.id)}"
              class="delete-btn text-slate-400 hover:text-rose-400 transition font-medium"
            >
              Supprimer
            </button>
          </div>
        </article>
      `).join("");
    }

      // Manage Professors List in Admin Modal (avec Modifier + Supprimer)
    function renderProfsList() {
      const container = document.getElementById("profsListContainer");
      if (profs.length === 0) {
        container.innerHTML = `<p class="text-xs text-slate-500 text-center py-3">Aucun compte professeur.</p>`;
        return;
      }
      container.innerHTML = profs.map(p => {
        const count = sessions.filter(s => s.profId === p.id).length;
        return `
          <div class="flex flex-wrap items-center justify-between gap-2 bg-slate-950/60 border border-slate-800 rounded-xl px-3.5 py-2.5">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <p class="text-sm font-medium text-white truncate">${escapeHtml(p.fullName)}</p>
                <span class="text-[11px] px-2 py-0.5 rounded-full border ar ${REGION_STYLES[p.region] || 'border-slate-700 text-slate-300'}">${escapeHtml(p.region)}</span>
              </div>
              <p class="text-xs text-slate-400 mt-0.5">Identifiant : <span class="text-slate-200 font-mono">${escapeHtml(p.username)}</span> • ${count} fiche(s)</p>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" data-edit-prof="${escapeHtml(p.id)}" class="edit-prof-btn text-xs text-sky-400 hover:text-sky-300 font-medium px-2 py-1 rounded-lg hover:bg-sky-500/10 transition">
                Modifier
              </button>
              <button type="button" data-del-prof="${escapeHtml(p.id)}" class="del-prof-btn text-xs text-rose-400 hover:text-rose-300 font-medium px-2 py-1 rounded-lg hover:bg-rose-500/10 transition">
                Supprimer
              </button>
            </div>
          </div>
        `;
      }).join("");
    }

    // Export CSV
    function exportCsv() {
      if (!isAdminAuthenticated()) return;
      const list = getFilteredAdminSessions();
      if (list.length === 0) {
        showToast("Aucune donnée à exporter");
        return;
      }
      const headers = ["Date", "Nom de prof", "Nom des étudiants", "Nombre d'étudiants", "Région", "Module", "Titre de module", "Description"];
      const csvCell = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const rows = list.map(s => [
        formatDate(s.createdAt),
        s.nomProf,
        s.nomEtudiant,
        s.nombreEtudiants || 1,
        s.region,
        s.module,
        s.titreModule,
        s.description
      ].map(csvCell).join(","));

      const csvContent = "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `forsa_seances_${currentPeriod}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("Export CSV téléchargé");
    }

    // Delete modal
    function openDeleteModal(id) {
      pendingDeleteId = id;
      const item = sessions.find(s => s.id === id);
      document.getElementById("confirmModalDesc").textContent = item
        ? `Supprimer la séance de "${item.nomEtudiant}" (${item.region}) ?`
        : "Cette action retirera la fiche des statistiques.";
      const modal = document.getElementById("confirmModal");
      modal.classList.remove("hidden");
      modal.classList.add("flex");
    }

    function closeDeleteModal() {
      pendingDeleteId = null;
      const modal = document.getElementById("confirmModal");
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }

    // Events: Navigation
    document.getElementById("tabUser").addEventListener("click", () => switchView("user"));
    document.getElementById("tabAdmin").addEventListener("click", () => switchView("admin"));
    document.getElementById("backToUserFromLogin").addEventListener("click", () => switchView("user"));
    document.getElementById("goToAdminLoginFromProf").addEventListener("click", () => switchView("admin"));

    // Refresh buttons
    document.getElementById("refreshProfBtn").addEventListener("click", async () => {
      if (supabaseClient) {
        const ok = await syncFromSupabase(false);
        if (ok) showToast("Données actualisées depuis Supabase");
      } else {
        profs = loadProfsLocal();
        sessions = loadSessionsLocal();
        rerenderCurrentView();
        showToast("Données locales actualisées");
      }
    });
    document.getElementById("refreshAdminBtn").addEventListener("click", async () => {
      if (supabaseClient) {
        const ok = await syncFromSupabase(false);
        if (ok) showToast("Données actualisées depuis Supabase");
      } else {
        profs = loadProfsLocal();
        sessions = loadSessionsLocal();
        rerenderCurrentView();
        showToast("Données locales actualisées");
      }
    });

    // Password toggles
    document.getElementById("toggleProfPwBtn").addEventListener("click", () => {
      const inp = document.getElementById("profLoginPassword");
      inp.type = inp.type === "password" ? "text" : "password";
    });
    document.getElementById("togglePasswordBtn").addEventListener("click", () => {
      const inp = document.getElementById("loginPassword");
      inp.type = inp.type === "password" ? "text" : "password";
    });

    // Switch between Prof Login and Create Account tabs
    function switchProfAuthTab(mode) {
      const loginForm = document.getElementById("profLoginForm");
      const regForm = document.getElementById("profRegisterForm");
      const tabLogin = document.getElementById("authTabLogin");
      const tabReg = document.getElementById("authTabRegister");
      const title = document.getElementById("profAuthTitle");
      const sub = document.getElementById("profAuthSub");

      document.getElementById("profLoginError").classList.add("hidden");
      document.getElementById("profRegisterError").classList.add("hidden");

      if (mode === "register") {
        loginForm.classList.add("hidden");
        regForm.classList.remove("hidden");
        tabReg.classList.add("bg-amber-500", "text-slate-950");
        tabReg.classList.remove("text-slate-400", "hover:text-white");
        tabLogin.classList.remove("bg-sky-500", "text-slate-950");
        tabLogin.classList.add("text-slate-400", "hover:text-white");
        title.textContent = "Créer un compte Professeur";
        sub.textContent = "Créez votre accès personnel lié à votre région.";
      } else {
        regForm.classList.add("hidden");
        loginForm.classList.remove("hidden");
        tabLogin.classList.add("bg-sky-500", "text-slate-950");
        tabLogin.classList.remove("text-slate-400", "hover:text-white");
        tabReg.classList.remove("bg-amber-500", "text-slate-950");
        tabReg.classList.add("text-slate-400", "hover:text-white");
        title.textContent = "Connexion Professeur";
        sub.textContent = "Chaque professeur accède uniquement à sa région et à ses propres séances.";
      }
    }

    document.getElementById("authTabLogin").addEventListener("click", () => switchProfAuthTab("login"));
    document.getElementById("authTabRegister").addEventListener("click", () => switchProfAuthTab("register"));

    // Prof Self-Registration (Create Account)
    document.getElementById("profRegisterForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = document.getElementById("profRegisterError");
      const fullName = document.getElementById("regFullName").value.trim();
      const region = document.getElementById("regRegion").value;
      const username = document.getElementById("regUsername").value.trim().toLowerCase().replace(/\s+/g, "");
      const password = document.getElementById("regPassword").value;
      const confirmPw = document.getElementById("regPasswordConfirm").value;

      if (!fullName || !region || !username || !password) {
        errBox.textContent = "Veuillez remplir tous les champs obligatoires.";
        errBox.classList.remove("hidden");
        return;
      }
      if (password.length < 4) {
        errBox.textContent = "Le mot de passe doit contenir au moins 4 caractères.";
        errBox.classList.remove("hidden");
        return;
      }
      if (password !== confirmPw) {
        errBox.textContent = "Les deux mots de passe ne correspondent pas.";
        errBox.classList.remove("hidden");
        return;
      }

      if (usingSupabase) {
        await syncFromSupabase(true);
      }

      if (profs.some(p => p.username.toLowerCase() === username) || username === adminCreds.username.toLowerCase()) {
        errBox.textContent = "Cet identifiant est déjà utilisé. Choisissez-en un autre.";
        errBox.classList.remove("hidden");
        return;
      }

      const passwordHash = await sha256Hex(password);
      const newProf = {
        id: "prof-" + Date.now() + "-" + Math.random().toString(36).slice(2, 5),
        username,
        fullName,
        region,
        passwordHash
      };

      if (usingSupabase && supabaseClient) {
        const { error } = await supabaseClient.from("profs").insert(mapProfToDb(newProf));
        if (error) {
          errBox.textContent = "Impossible d'enregistrer sur Supabase : " + error.message;
          errBox.classList.remove("hidden");
          return;
        }
      }

      profs.push(newProf);
      saveProfsLocal(profs);
      document.getElementById("profRegisterForm").reset();
      errBox.classList.add("hidden");
      setActiveProf(newProf);
      switchProfAuthTab("login");
      renderStudentRows();
      switchView("user");
      showToast(`Compte créé ! Bienvenue ${fullName} (${region})`);
    });

    // Prof Login
    document.getElementById("profLoginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = document.getElementById("profLoginError");
      const username = document.getElementById("profLoginUsername").value.trim().toLowerCase();
      const password = document.getElementById("profLoginPassword").value;

      if (supabaseClient && !usingSupabase) {
        await syncFromSupabase(true);
      } else if (usingSupabase) {
        await syncFromSupabase(true);
      }

      const pwHash = await sha256Hex(password);
      const matchedUser = profs.find(p => p.username.toLowerCase() === username);
      if (!matchedUser) {
        errBox.textContent = `Le compte "${username}" n'existe pas. Cliquez sur "Créer un compte" pour le créer.`;
        errBox.classList.remove("hidden");
        return;
      }
      if (matchedUser.passwordHash !== pwHash) {
        errBox.textContent = "Mot de passe incorrect pour ce compte.";
        errBox.classList.remove("hidden");
        return;
      }

      errBox.classList.add("hidden");
      document.getElementById("profLoginForm").reset();
      document.getElementById("emailConfirmBox").classList.add("hidden");
      setActiveProf(matchedUser);
      switchView("user");
      showToast(`Bienvenue ${matchedUser.fullName} (${matchedUser.region})`);
    });

    document.getElementById("logoutProfBtn").addEventListener("click", () => {
      setActiveProf(null);
      document.getElementById("emailConfirmBox").classList.add("hidden");
      switchView("user");
      showToast("Déconnexion réussie");
    });

    // Dynamic Students List (i++)
    let studentRows = [""];

    function syncStudentsCount() {
      const filled = studentRows.map(v => v.trim()).filter(Boolean).length;
      document.getElementById("nombreEtudiants").value = filled;
      document.getElementById("studentsLiveBadge").textContent = `${filled} / ${studentRows.length}`;
    }

    function renderStudentRows(focusIndex = null) {
      const container = document.getElementById("studentsRowsContainer");
      container.innerHTML = studentRows.map((val, idx) => `
        <div class="flex items-center gap-2">
          <span class="w-9 h-9 rounded-lg bg-slate-900 border border-slate-700 text-amber-400 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
            ${idx + 1}
          </span>
          <input
            type="text"
            data-student-idx="${idx}"
            value="${escapeHtml(val)}"
            placeholder="Nom de l'étudiant #${idx + 1}"
            class="student-name-input flex-1 min-w-0 bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500/70 transition"
          />
          <button
            type="button"
            data-remove-idx="${idx}"
            title="Retirer"
            aria-label="Retirer l'étudiant ${idx + 1}"
            class="remove-student-btn w-9 h-9 rounded-lg border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 hover:bg-rose-500/10 transition flex items-center justify-center shrink-0 ${studentRows.length <= 1 ? 'opacity-30 cursor-not-allowed' : ''}"
            ${studentRows.length <= 1 ? 'disabled' : ''}
          >
            ×
          </button>
        </div>
      `).join("");

      syncStudentsCount();

      if (focusIndex !== null) {
        const target = container.querySelector(`input[data-student-idx="${focusIndex}"]`);
        if (target) {
          target.focus();
          target.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      }
    }

    function addStudentRow(focus = true) {
      studentRows.push("");
      renderStudentRows(focus ? studentRows.length - 1 : null);
    }

    document.getElementById("addStudentRowBtn").addEventListener("click", () => addStudentRow(true));

    document.getElementById("studentsRowsContainer").addEventListener("input", (e) => {
      if (e.target.classList.contains("student-name-input")) {
        const idx = parseInt(e.target.dataset.studentIdx, 10);
        if (!Number.isNaN(idx)) {
          studentRows[idx] = e.target.value;
          syncStudentsCount();
        }
      }
    });

    document.getElementById("studentsRowsContainer").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.classList.contains("student-name-input")) {
        e.preventDefault();
        const idx = parseInt(e.target.dataset.studentIdx, 10);
        if (idx === studentRows.length - 1) {
          addStudentRow(true);
        } else {
          const next = document.querySelector(`input[data-student-idx="${idx + 1}"]`);
          if (next) next.focus();
        }
      }
    });

    document.getElementById("studentsRowsContainer").addEventListener("click", (e) => {
      const btn = e.target.closest(".remove-student-btn");
      if (!btn || studentRows.length <= 1) return;
      const idx = parseInt(btn.dataset.removeIdx, 10);
      if (!Number.isNaN(idx)) {
        studentRows.splice(idx, 1);
        renderStudentRows(Math.max(0, idx - 1));
      }
    });

    // Session Form Submit + Supabase Save + Email Notification
    document.getElementById("sessionForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const prof = getActiveProf();
      if (!prof) { switchView("user"); return; }

      const studentNames = studentRows.map(v => v.trim()).filter(Boolean);
      const nomEtudiant = studentNames.join(", ");
      const nombreEtudiants = studentNames.length;
      const moduleName = document.getElementById("module").value.trim();
      const titreModule = document.getElementById("titreModule").value.trim();
      const description = document.getElementById("description").value.trim();
      const shouldNotify = document.getElementById("autoEmailCheckbox").checked;
      const errBox = document.getElementById("formError");

      if (nombreEtudiants < 1 || !moduleName || !titreModule || !description) {
        errBox.textContent = "Veuillez remplir tous les champs obligatoires.";
        errBox.classList.remove("hidden");
        return;
      }

      errBox.classList.add("hidden");
      const newRecord = {
        id: "rec-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
        profId: prof.id,
        nomProf: prof.fullName,
        nomEtudiant,
        nombreEtudiants,
        region: prof.region,
        module: moduleName,
        titreModule,
        description,
        createdAt: new Date().toISOString()
      };

      if (usingSupabase && supabaseClient) {
        const { error } = await supabaseClient.from("sessions").insert(mapSessionToDb(newRecord));
        if (error) {
          errBox.textContent = "Erreur lors de l'enregistrement Supabase : " + error.message;
          errBox.classList.remove("hidden");
          return;
        }
      }

      sessions.unshift(newRecord);
      saveSessionsLocal(sessions);

      studentRows = [""];
      renderStudentRows();
      document.getElementById("module").value = "";
      document.getElementById("titreModule").value = "";
      document.getElementById("description").value = "";

      const confirmBox = document.getElementById("emailConfirmBox");
      const manualBtn = document.getElementById("manualMailtoLink");
      manualBtn.dataset.lastId = newRecord.id;
      document.getElementById("emailSendStatus").textContent = usingSupabase
        ? `Sauvegardée sur Supabase. Cliquez sur "Envoyer par Email" pour notifier ${NOTIFICATION_EMAIL}.`
        : `Cliquez sur "Envoyer par Email" pour transmettre à ${NOTIFICATION_EMAIL}.`;
      confirmBox.classList.remove("hidden");

      renderUserSide(prof);
      showToast(usingSupabase ? "Séance enregistrée sur Supabase" : "Séance enregistrée (local)");

      if (shouldNotify) {
        try {
          fetch(`https://formsubmit.co/ajax/${NOTIFICATION_EMAIL}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify({
              _subject: `[Association Forsa] Nouvelle séance — ${newRecord.region} — ${newRecord.nomProf}`,
              Professeur: newRecord.nomProf,
              Etudiants: newRecord.nomEtudiant,
              Nombre_Etudiants: newRecord.nombreEtudiants,
              Region: newRecord.region,
              Module: newRecord.module,
              Titre_Module: newRecord.titreModule,
              Description: newRecord.description,
              Date: formatDate(newRecord.createdAt)
            })
          }).then(res => {
            if (res && res.ok) {
              document.getElementById("emailSendStatus").textContent = `Email transmis vers ${NOTIFICATION_EMAIL}.`;
            }
          }).catch(() => {});
        } catch (err) {}
      }
    });

    document.getElementById("resetFormBtn").addEventListener("click", () => {
      studentRows = [""];
      renderStudentRows();
      document.getElementById("module").value = "";
      document.getElementById("titreModule").value = "";
      document.getElementById("description").value = "";
      document.getElementById("formError").classList.add("hidden");
    });

    // Admin Login
    let failedAttempts = 0;
    let lockoutUntil = 0;
    document.getElementById("adminLoginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = document.getElementById("loginError");
      if (Date.now() < lockoutUntil) {
        const secs = Math.ceil((lockoutUntil - Date.now()) / 1000);
        errBox.textContent = `Trop de tentatives. Réessayez dans ${secs} secondes.`;
        errBox.classList.remove("hidden");
        return;
      }

      if (supabaseClient) {
        await syncFromSupabase(true);
      }

      const username = document.getElementById("loginUsername").value.trim();
      const password = document.getElementById("loginPassword").value;
      const inputHash = await sha256Hex(password);

      if (username.toLowerCase() === adminCreds.username.trim().toLowerCase() && inputHash === adminCreds.passwordHash) {
        failedAttempts = 0;
        errBox.classList.add("hidden");
        document.getElementById("adminLoginForm").reset();
        setAdminAuthenticated(true);
        switchView("admin");
        showToast("Bienvenue dans l'Espace Admin");
      } else {
        failedAttempts += 1;
        if (failedAttempts >= 5) {
          lockoutUntil = Date.now() + 30000;
          failedAttempts = 0;
          errBox.textContent = "5 tentatives échouées. Compte bloqué 30 secondes.";
        } else {
          errBox.textContent = "Identifiant ou mot de passe incorrect.";
        }
        errBox.classList.remove("hidden");
      }
    });

    document.getElementById("logoutAdminBtn").addEventListener("click", () => {
      setAdminAuthenticated(false);
      switchView("admin");
      showToast("Déconnexion Admin réussie");
    });

    // Admin Manage Profs Modal
    document.getElementById("openProfsModalBtn").addEventListener("click", () => {
      if (!isAdminAuthenticated()) return;
      document.getElementById("addProfError").classList.add("hidden");
      renderProfsList();
      const m = document.getElementById("profsModal");
      m.classList.remove("hidden");
      m.classList.add("flex");
    });
    function closeProfsModal() {
      const m = document.getElementById("profsModal");
      m.classList.add("hidden");
      m.classList.remove("flex");
    }
    document.getElementById("closeProfsModalBtn").addEventListener("click", closeProfsModal);
    document.getElementById("profsModal").addEventListener("click", (e) => {
      if (e.target.id === "profsModal") closeProfsModal();
    });

    document.getElementById("addProfForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!isAdminAuthenticated()) return;
      const errBox = document.getElementById("addProfError");
      const fullName = document.getElementById("newProfFullName").value.trim();
      const region = document.getElementById("newProfRegion").value;
      const username = document.getElementById("newProfUsername").value.trim().toLowerCase().replace(/\s+/g, "");
      const password = document.getElementById("newProfPassword").value;

      if (!fullName || !username || password.length < 4) {
        errBox.textContent = "Remplissez tous les champs (mot de passe min. 4 caractères).";
        errBox.classList.remove("hidden");
        return;
      }
      if (profs.some(p => p.username.toLowerCase() === username)) {
        errBox.textContent = "Cet identifiant existe déjà.";
        errBox.classList.remove("hidden");
        return;
      }

      const passwordHash = await sha256Hex(password);
      const newProf = {
        id: "prof-" + Date.now() + "-" + Math.random().toString(36).slice(2, 5),
        username,
        fullName,
        region,
        passwordHash
      };

      if (usingSupabase && supabaseClient) {
        const { error } = await supabaseClient.from("profs").insert(mapProfToDb(newProf));
        if (error) {
          errBox.textContent = "Erreur Supabase : " + error.message;
          errBox.classList.remove("hidden");
          return;
        }
      }

      profs.push(newProf);
      saveProfsLocal(profs);
      e.target.reset();
      errBox.classList.add("hidden");
      renderProfsList();
      showToast(`Compte créé pour ${fullName}`);
    });

    document.getElementById("profsListContainer").addEventListener("click", async (e) => {
      const btn = e.target.closest(".del-prof-btn");
      if (!btn || !isAdminAuthenticated()) return;
      const id = btn.dataset.delProf;
      if (profs.length <= 1) {
        showToast("Impossible de supprimer le dernier professeur");
        return;
      }

      if (usingSupabase && supabaseClient) {
        const { error } = await supabaseClient.from("profs").delete().eq("id", id);
        if (error) {
          showToast("Erreur Supabase : " + error.message);
          return;
        }
      }

      profs = profs.filter(p => p.id !== id);
      saveProfsLocal(profs);
      if (getActiveProf() && getActiveProf().id === id) setActiveProf(null);
      renderProfsList();
      showToast("Compte professeur supprimé");
    });

    // Admin Change Password Modal
    document.getElementById("openPwModalBtn").addEventListener("click", () => {
      if (!isAdminAuthenticated()) return;
      document.getElementById("newAdminUser").value = adminCreds.username;
      document.getElementById("currentAdminPw").value = "";
      document.getElementById("newAdminPw").value = "";
      document.getElementById("pwModalError").classList.add("hidden");
      const m = document.getElementById("passwordModal");
      m.classList.remove("hidden");
      m.classList.add("flex");
    });
    function closePwModal() {
      const m = document.getElementById("passwordModal");
      m.classList.add("hidden");
      m.classList.remove("flex");
    }
    document.getElementById("cancelPwBtn").addEventListener("click", closePwModal);
    document.getElementById("passwordModal").addEventListener("click", (e) => {
      if (e.target.id === "passwordModal") closePwModal();
    });
    document.getElementById("changePwForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!isAdminAuthenticated()) return;
      const errBox = document.getElementById("pwModalError");
      const newUser = document.getElementById("newAdminUser").value.trim();
      const currentPw = document.getElementById("currentAdminPw").value;
      const newPw = document.getElementById("newAdminPw").value;
      const currentHash = await sha256Hex(currentPw);

      if (!newUser) {
        errBox.textContent = "L'identifiant ne peut pas être vide.";
        errBox.classList.remove("hidden");
        return;
      }
      if (currentHash !== adminCreds.passwordHash) {
        errBox.textContent = "Le mot de passe actuel est incorrect.";
        errBox.classList.remove("hidden");
        return;
      }
      if (newPw.length < 6) {
        errBox.textContent = "Le nouveau mot de passe doit contenir au moins 6 caractères.";
        errBox.classList.remove("hidden");
        return;
      }

      const newHash = await sha256Hex(newPw);

      if (usingSupabase && supabaseClient) {
        const { error } = await supabaseClient
          .from("app_settings")
          .upsert({
            key: "admin_creds",
            username: newUser,
            password_hash: newHash,
            updated_at: new Date().toISOString()
          });
        if (error) {
          errBox.textContent = "Erreur Supabase : " + error.message;
          errBox.classList.remove("hidden");
          return;
        }
      }

      adminCreds = { username: newUser, passwordHash: newHash };
      saveAdminCredsLocal(adminCreds);
      document.getElementById("activeAdminName").textContent = newUser;
      closePwModal();
      showToast("Identifiants Admin mis à jour");
    });

    // Admin Filters / Actions
    document.querySelectorAll(".period-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        currentPeriod = btn.dataset.period;
        renderAdmin();
      });
    });
    document.getElementById("searchInput").addEventListener("input", renderAdmin);
    document.getElementById("regionFilter").addEventListener("change", renderAdmin);
    document.getElementById("exportCsvBtn").addEventListener("click", exportCsv);
    document.getElementById("emailSummaryBtn").addEventListener("click", () => {
      if (!isAdminAuthenticated()) return;
      const list = getFilteredAdminSessions();
      const label = currentPeriod === "week" ? "Cette semaine" : currentPeriod === "month" ? "Ce mois" : "Global";
      openEmailModal(buildAdminSummaryEmail(list, label));
    });

    // Modal listeners + copy fallback
    document.getElementById("closeEmailModalBtn").addEventListener("click", closeEmailModal);
    document.getElementById("emailModal").addEventListener("click", (e) => {
      if (e.target.id === "emailModal") closeEmailModal();
    });
    document.getElementById("copyEmailBodyBtn").addEventListener("click", () => {
      const subject = document.getElementById("emailModalSubject").value;
      const body = document.getElementById("emailModalBody").value;
      const fullText = `À : ${NOTIFICATION_EMAIL}\nObjet : ${subject}\n\n${body}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(fullText).then(() => {
          showToast("Rapport copié dans le presse-papiers");
        }).catch(() => fallbackCopy(fullText));
      } else {
        fallbackCopy(fullText);
      }
    });
    function fallbackCopy(text) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        showToast("Rapport copié dans le presse-papiers");
      } catch (err) {
        showToast("Sélectionnez et copiez le texte manuellement");
      }
      document.body.removeChild(ta);
    }
    document.getElementById("manualMailtoLink").addEventListener("click", () => {
      const id = document.getElementById("manualMailtoLink").dataset.lastId;
      const rec = sessions.find(s => s.id === id);
      if (rec) openEmailModal(buildSessionEmail(rec));
    });
    document.getElementById("recentList").addEventListener("click", (e) => {
      const btn = e.target.closest(".prof-email-btn");
      if (!btn) return;
      const rec = sessions.find(s => s.id === btn.dataset.emailId);
      if (rec) openEmailModal(buildSessionEmail(rec));
    });

    document.getElementById("restoreDemoBtn").addEventListener("click", async () => {
      if (!isAdminAuthenticated()) return;
      const samples = createSampleData();
      if (usingSupabase && supabaseClient) {
        const { error } = await supabaseClient.from("sessions").upsert(samples.map(mapSessionToDb));
        if (error) {
          showToast("Erreur Supabase : " + error.message);
          return;
        }
        await syncFromSupabase(true);
      } else {
        sessions = samples;
        saveSessionsLocal(sessions);
        renderAdmin();
      }
      showToast("Exemples réinitialisés");
    });

    // ===== Professor Presence Detail Modal (100% client-side, 0 extra DB calls) =====
    let activePresenceProf = null;
    let activePresenceTab = "history";

    function parseStudentNames(raw) {
      if (!raw || typeof raw !== "string") return [];
      return raw
        .split(/[,;\n]+/)
        .map(x => x.trim())
        .filter(Boolean);
    }

    function formatDateTimeFull(iso) {
      if (!iso) return "—";
      const d = new Date(iso);
      if (isNaN(d.getTime())) return "—";
      return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) +
        " à " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    }

    function getSessionsForProf(profInfo) {
      return sessions
        .filter(s => {
          if (profInfo.profId && s.profId) return s.profId === profInfo.profId;
          return (s.nomProf || "").trim().toLowerCase() === (profInfo.name || "").trim().toLowerCase();
        })
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    function openPresenceModal(profInfo) {
      if (!isAdminAuthenticated()) return;
      activePresenceProf = profInfo;
      activePresenceTab = "history";
      document.getElementById("presenceModalProfName").textContent = profInfo.name || "Professeur";
      const badge = document.getElementById("presenceModalRegionBadge");
      badge.textContent = profInfo.region || "";
      badge.className = "text-xs px-2.5 py-0.5 rounded-full border ar " + (REGION_STYLES[profInfo.region] || "border-slate-700 text-slate-300");
      renderPresenceModalContent();
      const modal = document.getElementById("profPresenceModal");
      modal.classList.remove("hidden");
      modal.classList.add("flex");
    }

    function closePresenceModal() {
      const modal = document.getElementById("profPresenceModal");
      modal.classList.add("hidden");
      modal.classList.remove("flex");
      activePresenceProf = null;
    }

    function renderPresenceModalContent() {
      if (!activePresenceProf) return;
      const list = getSessionsForProf(activePresenceProf);
      const totalPrésences = list.reduce((sum, s) => sum + (Number(s.nombreEtudiants) || parseStudentNames(s.nomEtudiant).length || 0), 0);
      document.getElementById("presenceKpiSessions").textContent = String(list.length);
      document.getElementById("presenceKpiStudents").textContent = String(totalPrésences);
      document.getElementById("presenceKpiLastDate").textContent = list.length ? formatDateTimeFull(list[0].createdAt) : "Aucune séance";

      const tabH = document.getElementById("presenceTabHistory");
      const tabS = document.getElementById("presenceTabStudents");
      if (activePresenceTab === "history") {
        tabH.className = "px-3 py-1.5 rounded-lg text-xs font-semibold transition bg-sky-500 text-slate-950";
        tabS.className = "px-3 py-1.5 rounded-lg text-xs font-semibold transition text-slate-400 hover:text-white";
      } else {
        tabS.className = "px-3 py-1.5 rounded-lg text-xs font-semibold transition bg-sky-500 text-slate-950";
        tabH.className = "px-3 py-1.5 rounded-lg text-xs font-semibold transition text-slate-400 hover:text-white";
      }

      const body = document.getElementById("presenceModalBody");
      if (list.length === 0) {
        body.innerHTML = `<p class="text-xs text-slate-500 text-center py-6">Aucune liste de présence enregistrée pour ce professeur.</p>`;
        return;
      }

      const nowMs = Date.now();
      if (activePresenceTab === "history") {
        body.innerHTML = list.map(s => {
          const students = parseStudentNames(s.nomEtudiant);
          const isNew = (nowMs - new Date(s.createdAt).getTime()) < 24 * 60 * 60 * 1000;
          return `
            <div class="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-xs font-semibold text-white">${escapeHtml(formatDateTimeFull(s.createdAt))}</span>
                  ${isNew ? '<span class="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-semibold">Nouvelle</span>' : ''}
                </div>
                <span class="text-xs px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 font-semibold">
                  ${students.length || Number(s.nombreEtudiants) || 0} étudiant(s)
                </span>
              </div>
              <div class="text-xs">
                <span class="text-amber-400 font-semibold">${escapeHtml(s.module)}</span>
                <span class="text-slate-500 mx-1">•</span>
                <span class="text-slate-200 font-medium">${escapeHtml(s.titreModule)}</span>
              </div>
              ${s.description ? `<p class="text-xs text-slate-400 leading-relaxed">${escapeHtml(s.description)}</p>` : ''}
              <div class="pt-2 border-t border-slate-800/80">
                <p class="text-[11px] uppercase tracking-wider text-slate-500 mb-1.5">Étudiants présents</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  ${students.map((st, idx) => `
                    <div class="flex items-center gap-2 text-xs bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
                      <span class="text-[11px] font-bold text-sky-400 w-5 shrink-0">${idx + 1}.</span>
                      <span class="text-slate-200 truncate">${escapeHtml(st)}</span>
                    </div>
                  `).join("")}
                </div>
              </div>
            </div>
          `;
        }).join("");
      } else {
        // Grouped student summary (unique student -> count & dates)
        const map = new Map();
        list.forEach(s => {
          const dt = formatDate(s.createdAt);
          parseStudentNames(s.nomEtudiant).forEach(st => {
            const key = st.toLowerCase();
            if (!map.has(key)) map.set(key, { name: st, count: 0, dates: [] });
            const entry = map.get(key);
            entry.count += 1;
            if (!entry.dates.includes(dt)) entry.dates.push(dt);
          });
        });
        const entries = Array.from(map.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
        body.innerHTML = `
          <div class="overflow-x-auto border border-slate-800 rounded-xl">
            <table class="w-full text-left text-xs">
              <thead class="bg-slate-950/70 text-slate-400 uppercase tracking-wider text-[11px]">
                <tr>
                  <th class="px-3 py-2.5">#</th>
                  <th class="px-3 py-2.5">Étudiant</th>
                  <th class="px-3 py-2.5">Présences</th>
                  <th class="px-3 py-2.5">Dates</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800">
                ${entries.map((en, i) => `
                  <tr>
                    <td class="px-3 py-2 text-slate-500">${i + 1}</td>
                    <td class="px-3 py-2 font-medium text-white">${escapeHtml(en.name)}</td>
                    <td class="px-3 py-2"><span class="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300 font-semibold">${en.count}</span></td>
                    <td class="px-3 py-2 text-slate-400">${escapeHtml(en.dates.join(", "))}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `;
      }
    }

    document.getElementById("presenceTabHistory").addEventListener("click", () => {
      activePresenceTab = "history";
      renderPresenceModalContent();
    });
    document.getElementById("presenceTabStudents").addEventListener("click", () => {
      activePresenceTab = "students";
      renderPresenceModalContent();
    });
    document.getElementById("closePresenceModalBtn").addEventListener("click", closePresenceModal);
    document.getElementById("profPresenceModal").addEventListener("click", (e) => {
      if (e.target.id === "profPresenceModal") closePresenceModal();
    });

    document.getElementById("presenceExportCsvBtn").addEventListener("click", () => {
      if (!activePresenceProf) return;
      const list = getSessionsForProf(activePresenceProf);
      const rows = [["Professeur", "Institution", "Date et heure", "Module", "Titre", "N°", "Étudiant"]];
      list.forEach(s => {
        const dt = formatDateTimeFull(s.createdAt);
        parseStudentNames(s.nomEtudiant).forEach((st, idx) => {
          rows.push([s.nomProf, s.region, dt, s.module, s.titreModule, idx + 1, st]);
        });
      });
      const csv = "\uFEFF" + rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `presence_${(activePresenceProf.name || "prof").replace(/[^a-z0-9]/gi, "_")}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Liste de présence exportée (CSV) !");
    });

    document.getElementById("presencePrintBtn").addEventListener("click", () => {
      if (!activePresenceProf) return;
      const list = getSessionsForProf(activePresenceProf);
      const w = window.open("", "_blank", "width=850,height=700");
      if (!w) { showToast("Autorisez les pop-ups pour imprimer."); return; }
      w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><title>Présence — ${escapeHtml(activePresenceProf.name)}</title>
        <style>body{font-family:Inter,Arial,sans-serif;padding:24px;color:#0f172a}h1{font-size:20px;margin:0}p{color:#475569;font-size:13px;margin:4px 0 18px}
        .card{border:1px solid #cbd5e1;border-radius:10px;padding:12px 14px;margin-bottom:12px;page-break-inside:avoid}
        .meta{display:flex;justify-content:space-between;font-size:12px;color:#334155;margin-bottom:6px;font-weight:600}
        ol{margin:6px 0 0;padding-left:20px;font-size:13px;columns:2}</style></head><body>
        <h1>Liste de présence — ${escapeHtml(activePresenceProf.name)}</h1>
        <p>${escapeHtml(activePresenceProf.region)} • ${list.length} séance(s) • Association Forsa</p>
        ${list.map(s => `<div class="card"><div class="meta"><span>${escapeHtml(formatDateTimeFull(s.createdAt))}</span><span>${escapeHtml(s.module)} — ${escapeHtml(s.titreModule)}</span></div><ol>${parseStudentNames(s.nomEtudiant).map(st => `<li>${escapeHtml(st)}</li>`).join("")}</ol></div>`).join("")}
        <script>window.onload=()=>window.print();<\/script></body></html>`);
      w.document.close();
    });

    document.getElementById("recordsGrid").addEventListener("click", (e) => {
      const btn = e.target.closest(".delete-btn");
      if (btn && isAdminAuthenticated()) {
        e.stopPropagation();
        openDeleteModal(btn.dataset.deleteId);
        return;
      }
      const card = e.target.closest(".prof-card");
      if (card && isAdminAuthenticated()) {
        openPresenceModal({
          profId: card.dataset.profId || "",
          name: card.dataset.profName || "",
          region: card.dataset.profRegion || ""
        });
      }
    });
    document.getElementById("cancelDeleteBtn").addEventListener("click", closeDeleteModal);
    document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
      if (!isAdminAuthenticated()) return;
      if (pendingDeleteId) {
        if (usingSupabase && supabaseClient) {
          const { error } = await supabaseClient.from("sessions").delete().eq("id", pendingDeleteId);
          if (error) {
            showToast("Erreur Supabase : " + error.message);
            closeDeleteModal();
            return;
          }
        }
        sessions = sessions.filter(s => s.id !== pendingDeleteId);
        saveSessionsLocal(sessions);
        renderAdmin();
        showToast("Séance supprimée");
      }
      closeDeleteModal();
    });
    document.getElementById("confirmModal").addEventListener("click", (e) => {
      if (e.target.id === "confirmModal") closeDeleteModal();
    });

    // Init
    document.getElementById("currentDateLabel").textContent = new Date().toLocaleDateString("fr-FR", {
      weekday: "short",
      day: "numeric",
      month: "long"
    });
    renderStudentRows();
    switchView("user");
    if (supabaseClient) {
      syncFromSupabase(false).then(ok => {
        if (ok) setupRealtime();
      });
    } else {
      updateDbStatusUI("local");
    }
    // ===== Admin: Edit Professor Account =====
function openEditProfModal(profId) {
  if (!isAdminAuthenticated()) return;
  const prof = profs.find(p => p.id === profId);
  if (!prof) return;

  document.getElementById("editProfId").value = prof.id;
  document.getElementById("editProfFullName").value = prof.fullName;
  document.getElementById("editProfRegion").value = prof.region;
  document.getElementById("editProfUsername").value = prof.username;
  document.getElementById("editProfPassword").value = "";
  document.getElementById("editProfError").classList.add("hidden");

  const modal = document.getElementById("editProfModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeEditProfModal() {
  const modal = document.getElementById("editProfModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

document.getElementById("closeEditProfModalBtn")?.addEventListener("click", closeEditProfModal);
document.getElementById("cancelEditProfBtn")?.addEventListener("click", closeEditProfModal);
document.getElementById("editProfModal")?.addEventListener("click", (e) => {
  if (e.target.id === "editProfModal") closeEditProfModal();
});

// Ouvrir le modal depuis le bouton "Modifier" dans la liste des profs
document.getElementById("profsListContainer")?.addEventListener("click", (e) => {
  const btn = e.target.closest(".edit-prof-btn");
  if (!btn || !isAdminAuthenticated()) return;
  openEditProfModal(btn.dataset.editProf);
});

// Sauvegarder les modifications du compte professeur
document.getElementById("editProfForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!isAdminAuthenticated()) return;

  const errBox = document.getElementById("editProfError");
  const id = document.getElementById("editProfId").value;
  const fullName = document.getElementById("editProfFullName").value.trim();
  const region = document.getElementById("editProfRegion").value;
  const username = document.getElementById("editProfUsername").value.trim().toLowerCase().replace(/\s+/g, "");
  const newPassword = document.getElementById("editProfPassword").value;

  const prof = profs.find(p => p.id === id);
  if (!prof) return;

  if (!fullName || !region || !username) {
    errBox.textContent = "Veuillez remplir tous les champs obligatoires.";
    errBox.classList.remove("hidden");
    return;
  }
  if (newPassword && newPassword.length < 4) {
    errBox.textContent = "Le nouveau mot de passe doit contenir au moins 4 caractères.";
    errBox.classList.remove("hidden");
    return;
  }
  if (profs.some(p => p.id !== id && p.username.toLowerCase() === username) || username === adminCreds.username.toLowerCase()) {
    errBox.textContent = "Cet identifiant est déjà utilisé par un autre compte.";
    errBox.classList.remove("hidden");
    return;
  }

  const updatedProf = {
    ...prof,
    fullName,
    region,
    username,
    passwordHash: newPassword ? await sha256Hex(newPassword) : prof.passwordHash
  };

  if (usingSupabase && supabaseClient) {
    const { error } = await supabaseClient
      .from("profs")
      .update({
        full_name: updatedProf.fullName,
        region: updatedProf.region,
        username: updatedProf.username,
        password_hash: updatedProf.passwordHash
      })
      .eq("id", id);

    if (error) {
      errBox.textContent = "Erreur Supabase : " + error.message;
      errBox.classList.remove("hidden");
      return;
    }
  }

  profs = profs.map(p => (p.id === id ? updatedProf : p));
  saveProfsLocal(profs);

  errBox.classList.add("hidden");
  closeEditProfModal();
  renderProfsList();
  renderAdmin();
  showToast(`Compte "${fullName}" mis à jour !`);
});
 // ===== 2. Calendrier Jours Fériés Maroc 2027 (Complets) =====
const MAROC_JOURS_FERIES_2027 = {
  "2027-01-01": { name: "Nouvel An", type: "National" },
  "2027-01-11": { name: "Manifeste de l'Indépendance", type: "National" },
  "2027-01-14": { name: "Nouvel An amazigh (Yennayer)", type: "National" },
  "2027-03-10": { name: "Aïd Al-Fitr – jour 1", type: "Religieux (estimé)" },
  "2027-03-11": { name: "Aïd Al-Fitr – jour 2", type: "Religieux (estimé)" },
  "2027-05-01": { name: "Fête du Travail", type: "National" },
  "2027-05-17": { name: "Aïd Al-Adha – jour 1", type: "Religieux (estimé)" },
  "2027-05-18": { name: "Aïd Al-Adha – jour 2", type: "Religieux (estimé)" },
  "2027-06-06": { name: "Nouvel An Hégirien (1er Moharram 1449)", type: "Religieux (estimé)" },
  "2027-07-30": { name: "Fête du Trône", type: "National" },
  "2027-08-14": { name: "Allégeance d'Oued Eddahab", type: "National" },
  "2027-08-15": { name: "Aïd Al-Mawlid – jour 1", type: "Religieux (estimé)" },
  "2027-08-16": { name: "Aïd Al-Mawlid – jour 2", type: "Religieux (estimé)" },
  "2027-08-20": { name: "Révolution du Roi et du Peuple", type: "National" },
  "2027-08-21": { name: "Fête de la Jeunesse", type: "National" },
  "2027-10-31": { name: "Fête de l'Unité (Aïd Al-Wahda)", type: "National" },
  "2027-11-06": { name: "Marche Verte", type: "National" },
  "2027-11-18": { name: "Fête de l'Indépendance", type: "National" }
};

let calYear = 2027;
let calMonth = 0; // 0 = Janvier

function renderMarocCalendar() {
  const grid = document.getElementById("calDaysGrid");
  const label = document.getElementById("calMonthLabel");
  const infoBox = document.getElementById("calHolidayInfo");
  if (!grid || !label) return;

  const dateObj = new Date(calYear, calMonth, 1);
  label.textContent = dateObj.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  const firstDay = (dateObj.getDay() + 6) % 7; // Lundi = 0
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  let html = "";
  for (let i = 0; i < firstDay; i++) {
    html += `<div class="min-h-[54px] bg-slate-50/50 rounded-lg"></div>`;
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const holiday = MAROC_JOURS_FERIES_2027[iso];

    let cellClass = "bg-slate-50 border border-slate-200 text-slate-800 hover:border-blue-400";
    let labelHtml = "";

    if (holiday) {
      if (holiday.type === "National") {
        cellClass = "bg-blue-600 border border-blue-700 text-white shadow-sm";
      } else {
        cellClass = "bg-amber-500 border border-amber-600 text-white shadow-sm";
      }
      labelHtml = `<span class="text-[8px] leading-tight font-medium line-clamp-2 mt-0.5 text-left">${escapeHtml(holiday.name)}</span>`;
    }

    html += `
      <button type="button"
        data-cal-date="${iso}"
        title="${holiday ? escapeHtml(holiday.name + ' (' + holiday.type + ')') : iso}"
        class="min-h-[54px] p-1.5 rounded-lg flex flex-col items-start justify-start transition ${cellClass}">
        <span class="text-xs font-bold leading-none">${d}</span>
        ${labelHtml}
      </button>
    `;
  }

  grid.innerHTML = html;
  if (infoBox) infoBox.classList.add("hidden");
}

document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-cal-date]");
  if (!btn) return;
  const iso = btn.dataset.calDate;
  const infoBox = document.getElementById("calHolidayInfo");
  if (!infoBox) return;
  const holiday = MAROC_JOURS_FERIES_2027[iso];
  if (holiday) {
    infoBox.textContent = `📅 ${iso} — ${holiday.name} (${holiday.type})`;
    infoBox.classList.remove("hidden");
  } else {
    infoBox.classList.add("hidden");
  }
});

// Init Calendar
renderMarocCalendar();
