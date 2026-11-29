import React, { useState, useMemo, useEffect, useRef } from "react";
import Globe from "globe.gl";
import {
  ShieldAlert, ShieldCheck, Upload, Globe as GlobeIcon, FileText,
  Lock, CheckCircle2, Copy, Check, Sliders, Eye, Radio, RotateCcw,
  Cpu, Filter, Layers, FolderOpen, Loader2, Search, Activity,
  Terminal, ArrowRight
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8000";
const TUNIS_COORDS = { lat: 36.8065, lng: 10.1815 };

function resolveLeakCoords(leak, idx) {
  const host = (leak.destination_host || "").toLowerCase();
  if (host.includes("openai")) {
    return { lat: 37.7749, lng: -122.4194, label: `${leak.destination_host} (San Francisco, US)` };
  }
  if (host.includes("firebase") || host.includes("google") || host.includes("aws")) {
    return { lat: 39.0438, lng: -77.4874, label: `${leak.destination_host} (Virginia, US)` };
  }
  return idx % 2 === 0
    ? { lat: 37.7749, lng: -122.4194, label: `${leak.destination_host} (US-West)` }
    : { lat: 39.0438, lng: -77.4874, label: `${leak.destination_host} (US-East)` };
}

const ALL_93_CATALOG = [
  ["5.1", "organisationnel", "Politiques de sécurité de l'information", "Gouvernance"],
  ["5.2", "organisationnel", "Rôles et responsabilités liés à la sécurité de l'information (RSSI)", "Gouvernance"],
  ["5.3", "organisationnel", "Séparation des tâches", "Gouvernance"],
  ["5.4", "organisationnel", "Responsabilités de la direction", "Gouvernance"],
  ["5.5", "organisationnel", "Contacts avec les autorités (ANCS / CERT-TN)", "Gouvernance"],
  ["5.6", "organisationnel", "Contacts avec des groupes d'intérêt spéciaux", "Gouvernance"],
  ["5.7", "organisationnel", "Renseignement sur les menaces (Threat Intelligence)", "Gouvernance"],
  ["5.8", "organisationnel", "Sécurité de l'information dans la gestion de projet", "Gouvernance"],
  ["5.9", "organisationnel", "Inventaire des informations et autres actifs associés", "Gouvernance"],
  ["5.10", "organisationnel", "Utilisation acceptable des informations et autres actifs", "Gouvernance"],
  ["5.11", "organisationnel", "Restitution des actifs", "Gouvernance"],
  ["5.12", "organisationnel", "Classification des informations", "Gouvernance"],
  ["5.13", "organisationnel", "Marquage des informations", "Gouvernance"],
  ["5.14", "organisationnel", "Transfert d'informations", "AST + ML"],
  ["5.15", "organisationnel", "Contrôle d'accès", "AST + ML"],
  ["5.16", "organisationnel", "Gestion des identités", "Gouvernance"],
  ["5.17", "organisationnel", "Informations d'authentification", "AST + ML"],
  ["5.18", "organisationnel", "Droits d'accès", "Gouvernance"],
  ["5.19", "organisationnel", "Sécurité dans les relations avec les fournisseurs", "Gouvernance"],
  ["5.20", "organisationnel", "Sécurité dans les accords avec les fournisseurs", "Gouvernance"],
  ["5.21", "organisationnel", "Chaîne d'approvisionnement TIC", "Gouvernance"],
  ["5.22", "organisationnel", "Surveillance et changements des services fournisseurs", "Gouvernance"],
  ["5.23", "organisationnel", "Sécurité pour l'utilisation de services en nuage (Cloud)", "AST + ML"],
  ["5.24", "organisationnel", "Planification de la gestion des incidents", "Gouvernance"],
  ["5.25", "organisationnel", "Appréciation des événements de sécurité", "Gouvernance"],
  ["5.26", "organisationnel", "Réponse aux incidents de sécurité", "Gouvernance"],
  ["5.27", "organisationnel", "Enseignements tirés des incidents", "Gouvernance"],
  ["5.28", "organisationnel", "Collecte de preuves numériques", "Gouvernance"],
  ["5.29", "organisationnel", "Sécurité pendant une perturbation", "Gouvernance"],
  ["5.30", "organisationnel", "Préparation des TIC pour la continuité d'activité (PCA)", "Gouvernance"],
  ["5.31", "organisationnel", "Exigences légales, statutaires et réglementaires", "Gouvernance"],
  ["5.32", "organisationnel", "Droits de propriété intellectuelle", "Gouvernance"],
  ["5.33", "organisationnel", "Protection des enregistrements", "Gouvernance"],
  ["5.34", "organisationnel", "Protection de la vie privée et des DCP", "AST + ML"],
  ["5.35", "organisationnel", "Revue indépendante de la sécurité", "Gouvernance"],
  ["5.36", "organisationnel", "Conformité aux politiques et normes de sécurité", "Gouvernance"],
  ["5.37", "organisationnel", "Procédures d'exploitation documentées", "Gouvernance"],
  ["6.1", "personnes", "Sélection des candidats", "Gouvernance"],
  ["6.2", "personnes", "Termes et conditions d'emploi", "Gouvernance"],
  ["6.3", "personnes", "Sensibilisation et formation à la sécurité", "Gouvernance"],
  ["6.4", "personnes", "Processus disciplinaire", "Gouvernance"],
  ["6.5", "personnes", "Responsabilités après fin ou changement d'emploi", "Gouvernance"],
  ["6.6", "personnes", "Accords de confidentialité (NDA)", "Gouvernance"],
  ["6.7", "personnes", "Travail à distance sécurisé", "Gouvernance"],
  ["6.8", "personnes", "Déclaration des événements de sécurité", "Gouvernance"],
  ["7.1", "physique", "Périmètres de sécurité physique", "Gouvernance"],
  ["7.2", "physique", "Entrées physiques", "Gouvernance"],
  ["7.3", "physique", "Sécurisation des bureaux, salles et installations", "Gouvernance"],
  ["7.4", "physique", "Surveillance de la sécurité physique", "Gouvernance"],
  ["7.5", "physique", "Protection contre les menaces environnementales", "Gouvernance"],
  ["7.6", "physique", "Travail dans les zones sécurisées", "Gouvernance"],
  ["7.7", "physique", "Bureau propre et écran verrouillé", "Gouvernance"],
  ["7.8", "physique", "Emplacement et protection des matériels", "Gouvernance"],
  ["7.9", "physique", "Sécurité des actifs hors des locaux", "Gouvernance"],
  ["7.10", "physique", "Supports de stockage", "Gouvernance"],
  ["7.11", "physique", "Services généraux (énergie, climatisation)", "Gouvernance"],
  ["7.12", "physique", "Sécurité du câblage", "Gouvernance"],
  ["7.13", "physique", "Maintenance des matériels", "Gouvernance"],
  ["7.14", "physique", "Mise au rebut ou recyclage sécurisé", "Gouvernance"],
  ["8.1", "technologique", "Terminaux utilisateurs", "Gouvernance"],
  ["8.2", "technologique", "Droits d'accès privilégiés", "Gouvernance"],
  ["8.3", "technologique", "Restriction d'accès à l'information", "AST + ML"],
  ["8.4", "technologique", "Accès au code source", "Gouvernance"],
  ["8.5", "technologique", "Authentification sécurisée (2FA / MFA)", "AST + ML"],
  ["8.6", "technologique", "Gestion des capacités", "Gouvernance"],
  ["8.7", "technologique", "Protection contre les programmes malveillants", "Gouvernance"],
  ["8.8", "technologique", "Gestion des vulnérabilités techniques", "Gouvernance"],
  ["8.9", "technologique", "Gestion des configurations", "AST + ML"],
  ["8.10", "technologique", "Suppression des informations", "Gouvernance"],
  ["8.11", "technologique", "Masquage des données", "AST + ML"],
  ["8.12", "technologique", "Prévention de la fuite de données (DLP)", "AST + ML"],
  ["8.13", "technologique", "Sauvegarde des informations", "Gouvernance"],
  ["8.14", "technologique", "Redondance des moyens de traitement", "Gouvernance"],
  ["8.15", "technologique", "Journalisation (Audit Logs UTC)", "AST + ML"],
  ["8.16", "technologique", "Activités de surveillance (SIEM)", "Gouvernance"],
  ["8.17", "technologique", "Synchronisation des horloges (NTP)", "Gouvernance"],
  ["8.18", "technologique", "Utilisation de programmes utilitaires à privilèges", "Gouvernance"],
  ["8.19", "technologique", "Installation de logiciels sur systèmes opérationnels", "Gouvernance"],
  ["8.20", "technologique", "Sécurité des réseaux", "Gouvernance"],
  ["8.21", "technologique", "Sécurité des services réseau", "AST + ML"],
  ["8.22", "technologique", "Cloisonnement des réseaux", "AST + ML"],
  ["8.23", "technologique", "Filtrage web", "Gouvernance"],
  ["8.24", "technologique", "Utilisation de la cryptographie et des clés", "AST + ML"],
  ["8.25", "technologique", "Cycle de vie de développement sécurisé (SDLC)", "Gouvernance"],
  ["8.26", "technologique", "Exigences de sécurité des applications", "AST + ML"],
  ["8.27", "technologique", "Architecture et ingénierie de systèmes sécurisés", "Gouvernance"],
  ["8.28", "technologique", "Codage sécurisé", "AST + ML"],
  ["8.29", "technologique", "Tests de sécurité dans le développement", "Gouvernance"],
  ["8.30", "technologique", "Développement externalisé", "Gouvernance"],
  ["8.31", "technologique", "Séparation des environnements dev, test et prod", "AST + ML"],
  ["8.32", "technologique", "Gestion des changements", "Gouvernance"],
  ["8.33", "technologique", "Informations de test", "AST + ML"],
  ["8.34", "technologique", "Protection pendant les tests d'audit", "Gouvernance"],
].map(([id, domain, title, mode]) => ({ id, domain, title, mode }));

const INITIAL_AUDIT_DATA = {
  project_name: "Aucune organisation",
  framework: "Référentiel d'Audit ANCS v3.1 (93 Politiques)",
  scan_timestamp: null,
  evidence_sha256: null,
  overall_score: 0,
  risk_level: "EN ATTENTE",
  overall_maturity: 0.0,
  overall_maturity_label: "Sélectionnez un dossier de code source",
  domain_maturity: {
    mesures_organisationnelles: 0.0,
    mesures_liees_aux_personnes: 0.0,
    mesures_physiques: 0.0,
    mesures_technologiques: 0.0,
  },
  ml_triage_summary: {
    engine: "RandomForestClassifier (n_estimators=120, CPU local)",
    cv_accuracy_pct: 100.0,
    inference_time_ms: 0,
    confirmed_violations_count: 0,
    false_positives_filtered_count: 0,
  },
  filtered_false_positives: [],
  border_leaks: [],
  compliance_findings: [],
};

const GOVERNANCE_QUESTIONS = [
  { id: "gov_rssi", label: "Politique PSSI validée & RSSI officiellement désigné ?", ref: "ANCS 3.1 — 5.1 / 5.2 / 5.4" },
  { id: "gov_incident", label: "Procédure de réponse et notification d'incidents à l'ANCS ?", ref: "ANCS 3.1 — 5.5 / 5.24 / 5.26" },
  { id: "gov_inpdp", label: "Registre des actifs, classification & conformité légale ?", ref: "ANCS 3.1 — 5.9 / 5.12 / 5.31" },
  { id: "gov_pca", label: "Plan de Continuité d'Activité (PCA/PRA) et sécurité physique ?", ref: "ANCS 3.1 — 5.29 / 5.30 / 7.1" },
];

const SCAN_STAGES = [
  { step: 1, title: "Analyse Syntaxique AST & Extraction de Vecteurs", desc: "Inspection locale des fichiers .py, .js, .ts et .env" },
  { step: 2, title: "Scellement Cryptographique des Preuves", desc: "Calcul de l'empreinte d'intégrité SHA-256 (0 octet sortant)" },
  { step: 3, title: "Triage Machine Learning (Random Forest)", desc: "Élimination des faux positifs de test & calcul XAI" },
  { step: 4, title: "Cartographie ANCS v3.1 & Modèle 2.1", desc: "Évaluation des 93 politiques et génération du rapport PDF" },
];

function ScanPipelineModal({ isOpen, currentStage, projectName, fileCount }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-indigo-500/40 rounded-2xl max-w-lg w-full p-6 shadow-[0_0_60px_rgba(79,70,229,0.3)] space-y-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center">
              <Cpu className="w-5 h-5 text-indigo-300 animate-pulse" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Pipeline Local Zero-Code-Egress en cours</h3>
              <p className="text-xs text-slate-400">
                Cible : <span className="text-emerald-300 font-mono">{projectName}</span> ({fileCount} fichiers)
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            127.0.0.1
          </span>
        </div>

        <div className="space-y-3">
          {SCAN_STAGES.map((s) => {
            const done = currentStage > s.step;
            const active = currentStage === s.step;
            return (
              <div
                key={s.step}
                className={`p-3 rounded-xl border flex items-center gap-3 transition-all ${
                  active
                    ? "bg-indigo-950/60 border-indigo-400/50 shadow-[0_0_20px_rgba(99,102,241,0.2)]"
                    : done
                    ? "bg-emerald-950/25 border-emerald-500/30"
                    : "bg-slate-950/60 border-white/5 opacity-50"
                }`}
              >
                <div className="shrink-0">
                  {done ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : active ? (
                    <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border border-slate-600" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">{s.title}</p>
                  <p className="text-[11px] text-slate-400">{s.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ScoreRing({ score }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const pct = score === null ? 0 : Math.min(100, Math.max(0, score));
  const offset = circumference - (pct / 100) * circumference;
  const strokeColor =
    score === null ? "#334155" : score >= 80 ? "#10b981" : score >= 50 ? "#f59e0b" : "#f43f5e";

  return (
    <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="#1e293b" strokeWidth="5" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.6s ease, stroke 0.4s ease" }}
        />
      </svg>
      <span className="absolute text-sm font-extrabold text-white">
        {score !== null ? `${score}%` : "--"}
      </span>
    </div>
  );
}

function SovereigntyMap({ leaks, isAudited }) {
  const containerRef = useRef(null);
  const globeInstanceRef = useRef(null);
  const [selectedLeak, setSelectedLeak] = useState(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const width = el.clientWidth || 680;
    const height = 350;

    let globe;
    try {
      globe = new Globe(el);
    } catch {
      globe = Globe()(el);
    }

    globe
      .width(width)
      .height(height)
      .globeImageUrl("/earth-night.jpg")
      .bumpImageUrl("/earth-topology.png")
      .backgroundImageUrl("/night-sky.png")
      .showAtmosphere(true)
      .atmosphereColor("#38bdf8")
      .atmosphereAltitude(0.25)
      .pointOfView({ lat: 36.8, lng: 10.2, altitude: 1.25 }, 0);

    const controls = globe.controls();
    if (controls) {
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.25;
    }

    globeInstanceRef.current = globe;

    const handleResize = () => {
      if (containerRef.current && globeInstanceRef.current) {
        globeInstanceRef.current.width(containerRef.current.clientWidth);
      }
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      if (el) el.innerHTML = "";
    };
  }, []);

  useEffect(() => {
    const globe = globeInstanceRef.current;
    if (!globe) return;

    const arcs = leaks.map((leak, idx) => {
      const dest = resolveLeakCoords(leak, idx);
      return {
        startLat: TUNIS_COORDS.lat,
        startLng: TUNIS_COORDS.lng,
        endLat: dest.lat,
        endLng: dest.lng,
        label: dest.label,
        raw: leak,
      };
    });

    const rings = [
      { lat: TUNIS_COORDS.lat, lng: TUNIS_COORDS.lng, maxR: 6, color: () => "#10b981" },
      ...arcs.map((a) => ({ lat: a.endLat, lng: a.endLng, maxR: 5.5, color: () => "#f43f5e" })),
    ];

    const points = [
      { lat: TUNIS_COORDS.lat, lng: TUNIS_COORDS.lng, color: "#10b981", radius: 0.55 },
      ...arcs.map((a) => ({ lat: a.endLat, lng: a.endLng, color: "#f43f5e", radius: 0.5 })),
    ];

    const labels = [
      { lat: TUNIS_COORDS.lat, lng: TUNIS_COORDS.lng, text: "TUNIS (TUNISIE .TN)", color: "#6ee7b7" },
      ...arcs.map((a) => ({ lat: a.endLat, lng: a.endLng, text: a.label, color: "#fda4af" })),
    ];

    globe
      .arcsData(arcs)
      .arcStartLat((d) => d.startLat)
      .arcStartLng((d) => d.startLng)
      .arcEndLat((d) => d.endLat)
      .arcEndLng((d) => d.endLng)
      .arcColor(() => ["#10b981", "#f43f5e"])
      .arcDashLength(0.45)
      .arcDashGap(0.22)
      .arcDashAnimateTime(1700)
      .arcStroke(0.75)
      .arcAltitudeAutoScale(0.42)
      .onArcHover((arc) => setSelectedLeak(arc ? arc.raw : null))
      .onArcClick((arc) => setSelectedLeak(arc ? arc.raw : null))
      .ringsData(rings)
      .ringLat((d) => d.lat)
      .ringLng((d) => d.lng)
      .ringColor((d) => d.color)
      .ringMaxRadius((d) => d.maxR)
      .ringPropagationSpeed(2.2)
      .ringRepeatPeriod(1100)
      .pointsData(points)
      .pointLat((d) => d.lat)
      .pointLng((d) => d.lng)
      .pointColor((d) => d.color)
      .pointAltitude(0.015)
      .pointRadius((d) => d.radius)
      .labelsData(labels)
      .labelLat((d) => d.lat)
      .labelLng((d) => d.lng)
      .labelText((d) => d.text)
      .labelSize(1.25)
      .labelDotRadius(0.35)
      .labelColor((d) => d.color)
      .labelResolution(2);

    if (leaks.length === 0) {
      globe.pointOfView({ lat: 36.8, lng: 10.2, altitude: 1.25 }, 1200);
    } else {
      globe.pointOfView({ lat: 35, lng: -18, altitude: 1.85 }, 1200);
    }
  }, [leaks]);

  const resetCamera = () => {
    if (!globeInstanceRef.current) return;
    if (leaks.length === 0) {
      globeInstanceRef.current.pointOfView({ lat: 36.8, lng: 10.2, altitude: 1.25 }, 900);
    } else {
      globeInstanceRef.current.pointOfView({ lat: 35, lng: -18, altitude: 1.85 }, 900);
    }
  };

  return (
    <div className="bg-slate-900/65 backdrop-blur-xl border border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between shadow-[0_12px_40px_rgba(0,0,0,0.45)] h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500/20 to-indigo-500/20 border border-sky-400/30 flex items-center justify-center shadow-inner">
            <GlobeIcon className="w-4 h-4 text-sky-400" />
          </div>
          <div>
            <h2 className="font-semibold text-base text-white tracking-tight">
              Globe Orbital Cloud & DLP (ANCS 5.23 / 8.12)
            </h2>
            <p className="text-[11px] text-slate-400">
              Géolocalisation des flux sortants • Périmètre souverain <span className="text-emerald-400 font-mono">.tn</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={resetCamera}
            className="text-xs text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700/80 border border-white/10 px-3 py-1.5 rounded-full flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Recentrer</span>
          </button>
          <span
            className={`text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5 ${
              leaks.length > 0
                ? "bg-rose-500/15 text-rose-300 border border-rose-500/40 shadow-[0_0_15px_rgba(244,63,94,0.25)]"
                : isAudited
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                : "bg-slate-800/90 text-slate-300 border border-white/10"
            }`}
          >
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            {leaks.length > 0
              ? `${leaks.length} Fuite(s) Cloud 5.23`
              : isAudited
              ? "100% Souverain (ANCS 5.23)"
              : "Périmètre Souverain (.tn)"}
          </span>
        </div>
      </div>

      <div className="relative bg-slate-950 border border-white/[0.08] rounded-xl overflow-hidden shadow-inner">
        <div className="absolute top-3 left-3 z-10 pointer-events-none flex items-center gap-2 bg-slate-950/80 backdrop-blur-md border border-white/10 px-2.5 py-1 rounded-lg text-[10px] font-mono text-slate-300">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          <span>TUNIS • 36.8065° N, 10.1815° E</span>
        </div>

        <div ref={containerRef} className="w-full h-[360px] cursor-grab active:cursor-grabbing" />

        <div className="px-4 py-2.5 bg-slate-900/95 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-emerald-300 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              Hébergement National (.tn)
            </span>
            <span className="flex items-center gap-1.5 text-rose-300 font-medium">
              <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
              Exfiltration Hors-Frontières
            </span>
          </div>
          {selectedLeak ? (
            <div className="text-[11px] font-mono text-rose-200 bg-rose-950/80 border border-rose-500/40 px-2.5 py-0.5 rounded">
              [{selectedLeak.id}] {selectedLeak.file}:{selectedLeak.line} → {selectedLeak.destination_host}
            </div>
          ) : (
            <span className="text-[11px] text-slate-400">Faites pivoter le globe 3D ou survolez un arc</span>
          )}
        </div>
      </div>
    </div>
  );
}

function AncsRadarChart({ domains }) {
  const cx = 150, cy = 128, maxR = 76;
  const axes = [
    { key: "mesures_organisationnelles", label: "Org. [37]", angle: -Math.PI / 2, color: "bg-emerald-400" },
    { key: "mesures_liees_aux_personnes", label: "Pers. [8]", angle: 0, color: "bg-sky-400" },
    { key: "mesures_physiques", label: "Phys. [14]", angle: Math.PI / 2, color: "bg-indigo-400" },
    { key: "mesures_technologiques", label: "Tech. [34]", angle: Math.PI, color: "bg-teal-400" },
  ];
  const pt = (val, ang) => {
    const r = (Math.min(5, Math.max(0, val)) / 5) * maxR;
    return `${cx + r * Math.cos(ang)},${cy + r * Math.sin(ang)}`;
  };
  const coords = (val, ang) => {
    const r = (Math.min(5, Math.max(0, val)) / 5) * maxR;
    return { x: cx + r * Math.cos(ang), y: cy + r * Math.sin(ang) };
  };

  return (
    <div className="bg-slate-900/65 backdrop-blur-xl border border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between shadow-[0_12px_40px_rgba(0,0,0,0.45)] h-full">
      <div className="flex items-center justify-between mb-1">
        <div>
          <h2 className="font-semibold text-base text-white tracking-tight">Radar 4 Domaines ANCS 3.1</h2>
          <p className="text-[11px] text-slate-400">Échelle de maturité CMMI (0 à 5)</p>
        </div>
        <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
          Cible : 3.5 / 5
        </span>
      </div>

      <div className="flex justify-center">
        <svg viewBox="-50 0 400 256" className="w-full max-w-[340px] h-60">
          <defs>
            <radialGradient id="radarFill" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.18" />
            </radialGradient>
          </defs>

          {[1, 2, 3, 4, 5].map((lvl) => (
            <polygon
              key={lvl}
              points={axes.map((a) => pt(lvl, a.angle)).join(" ")}
              fill="none"
              stroke={lvl === 5 ? "#334155" : "#1e293b"}
              strokeWidth={lvl === 5 ? "1.2" : "1"}
            />
          ))}

          {axes.map((a, i) => {
            const end = coords(5, a.angle);
            return <line key={i} x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="#1e293b" strokeDasharray="2 2" />;
          })}

          <polygon
            points={axes.map((a) => pt(3.5, a.angle)).join(" ")}
            fill="rgba(16,185,129,0.06)"
            stroke="#10b981"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />

          <polygon
            points={axes.map((a) => pt(domains[a.key] || 0, a.angle)).join(" ")}
            fill="url(#radarFill)"
            stroke="#38bdf8"
            strokeWidth="2.2"
          />

          {axes.map((a) => {
            const p = coords(domains[a.key] || 0, a.angle);
            return <circle key={a.key} cx={p.x} cy={p.y} r="3.5" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.5" />;
          })}

          <text x="150" y="28" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600">
            Org. [37] ({domains.mesures_organisationnelles.toFixed(1)})
          </text>
          <text x="236" y="132" textAnchor="start" fill="#e2e8f0" fontSize="11" fontWeight="600">
            Pers. [8] ({domains.mesures_liees_aux_personnes.toFixed(1)})
          </text>
          <text x="150" y="236" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600">
            Phys. [14] ({domains.mesures_physiques.toFixed(1)})
          </text>
          <text x="64" y="132" textAnchor="end" fill="#e2e8f0" fontSize="11" fontWeight="600">
            Tech [34] ({domains.mesures_technologiques.toFixed(1)})
          </text>
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/[0.06]">
        {axes.map((a) => {
          const val = domains[a.key] || 0;
          const pct = Math.min(100, (val / 5) * 100);
          return (
            <div key={a.key} className="bg-slate-950/70 border border-white/[0.05] rounded-lg px-2.5 py-1.5">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="text-slate-300 font-medium">{a.label}</span>
                <span className="font-mono text-sky-300 font-semibold">{val.toFixed(1)}/5</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full ${a.color} rounded-full transition-all duration-500`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function App() {
  const [auditData, setAuditData] = useState(INITIAL_AUDIT_DATA);
  const [govAnswers, setGovAnswers] = useState({ gov_rssi: false, gov_incident: false, gov_inpdp: false, gov_pca: false });
  const [showZeroEgress, setShowZeroEgress] = useState(false);
  const [domainFilter, setDomainFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStage, setScanStage] = useState(0);
  const [scanningMeta, setScanningMeta] = useState({ name: "", count: 0 });
  const [serverOnline, setServerOnline] = useState(false);
  const [scanBanner, setScanBanner] = useState(null);

  const isAudited = Boolean(auditData.scan_timestamp);

  useEffect(() => {
    fetch(`${API_BASE}/api/health`)
      .then((r) => (r.ok ? setServerOnline(true) : setServerOnline(false)))
      .catch(() => setServerOnline(false));
  }, []);

  const handleFolderSelect = async (e) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = "";
    if (!fileList.length) return;

    const ignoredSegments = new Set(["node_modules", ".git", ".venv", "venv", "__pycache__", "dist", "build"]);
    const validExts = [".py", ".js", ".ts"];

    const firstPath = fileList[0].webkitRelativePath || fileList[0].name;
    const projectName = firstPath.includes("/") ? firstPath.split("/")[0] : "Projet_Audite";

    const filtered = fileList.filter((f) => {
      const rel = f.webkitRelativePath || f.name;
      const parts = rel.split("/");
      if (parts.some((p) => ignoredSegments.has(p))) return false;
      const lower = f.name.toLowerCase();
      return validExts.some((ext) => lower.endsWith(ext)) || lower.endsWith(".env");
    });

    if (!filtered.length) {
      alert("Aucun fichier source (.py, .js, .ts, .env) détecté dans ce dossier.");
      return;
    }

    setScanningMeta({ name: projectName, count: filtered.length });
    setIsScanning(true);
    setScanStage(1);
    setScanBanner(null);

    try {
      const filesPayload = await Promise.all(
        filtered.map(async (f) => {
          const rel = f.webkitRelativePath || f.name;
          const stripped = rel.includes("/") ? rel.split("/").slice(1).join("/") : rel;
          return { path: stripped || f.name, content: await f.text() };
        })
      );

      setScanStage(2);
      await new Promise((r) => setTimeout(r, 200));
      setScanStage(3);

      const res = await fetch(`${API_BASE}/api/audit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project_name: projectName, files: filesPayload }),
      });

      setScanStage(4);
      await new Promise((r) => setTimeout(r, 200));

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur lors de l'audit local.");

      setAuditData(data);
      setServerOnline(true);
      setScanBanner(`Audit ANCS 3.1 terminé sur "${data.project_name}" (${filtered.length} fichiers analysés en local)`);
    } catch (err) {
      alert(
        `Impossible de joindre le moteur Python local (${API_BASE}).\n\n` +
        `Assurez-vous d'avoir lancé dans un terminal :\npy server.py\n\nDétail : ${err.message}`
      );
    } finally {
      setIsScanning(false);
      setScanStage(0);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        setAuditData(JSON.parse(evt.target.result));
        setScanBanner(`Rapport JSON chargé : ${file.name}`);
      } catch {
        alert("Fichier JSON invalide.");
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadPdf = () => {
    if (serverOnline && isAudited && auditData.project_name) {
      window.open(`${API_BASE}/api/pdf/${encodeURIComponent(auditData.project_name)}`, "_blank");
    } else {
      window.print();
    }
  };

  const { adjustedScore, adjustedMaturity, adjustedDomains, riskBadge } = useMemo(() => {
    const yesCount = Object.values(govAnswers).filter(Boolean).length;
    const baseOrg = auditData.domain_maturity?.mesures_organisationnelles ?? 0;
    const orgScore = Math.min(5, baseOrg + yesCount * 0.6);
    const domains = { ...auditData.domain_maturity, mesures_organisationnelles: Number(orgScore.toFixed(1)) };
    const avgMat = Number(((domains.mesures_organisationnelles + domains.mesures_liees_aux_personnes + domains.mesures_physiques + domains.mesures_technologiques) / 4).toFixed(1));

    if (!isAudited) {
      return {
        adjustedScore: null,
        adjustedMaturity: avgMat,
        adjustedDomains: domains,
        riskBadge: { label: "EN ATTENTE", cls: "bg-slate-800/90 text-slate-300 border-white/10" },
      };
    }

    const score = Math.min(100, auditData.overall_score + yesCount * 4);
    const badge = score >= 80
      ? { label: "CONFORME ANCS 3.1", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35 shadow-[0_0_12px_rgba(16,185,129,0.2)]" }
      : score >= 50
      ? { label: "MODÉRÉ", cls: "bg-amber-500/15 text-amber-300 border-amber-500/35" }
      : { label: "CRITIQUE", cls: "bg-rose-500/15 text-rose-300 border-rose-500/35 shadow-[0_0_12px_rgba(244,63,94,0.2)]" };
    return { adjustedScore: score, adjustedMaturity: avgMat, adjustedDomains: domains, riskBadge: badge };
  }, [auditData, govAnswers, isAudited]);

  const allFindings = useMemo(() => [
    ...(auditData.border_leaks || []).map((l) => ({
      id: l.id,
      controlId: l.ancs_control,
      title: `Exfiltration Cloud (${l.pii_detected.join(", ")}) vers ${l.destination_host}`,
      ref: l.law_ref,
      location: `${l.file}:${l.line}`,
      mlDecision: l.ml_decision,
      legal: l.ai_analysis?.legal_justification,
      patch: l.ai_analysis?.remediation_patch,
    })),
    ...(auditData.compliance_findings || []).map((f) => ({
      id: f.id,
      controlId: f.ancs_control,
      title: f.title,
      ref: `${f.framework} | Contrôle ${f.ancs_control}`,
      location: `${f.file}:${f.line}`,
      mlDecision: f.ml_decision,
      legal: f.ai_analysis?.legal_justification || f.recommendation,
      patch: f.ai_analysis?.remediation_patch || f.recommendation,
    })),
  ], [auditData]);

  const evaluated93Policies = useMemo(() => {
    const failedSet = new Set(allFindings.map((f) => f.controlId));
    if (failedSet.has("5.23")) failedSet.add("8.12");
    if (failedSet.has("5.34")) failedSet.add("5.14");

    return ALL_93_CATALOG.map((pol) => {
      if (failedSet.has(pol.id)) {
        return { ...pol, status: "NON_CONFORME", maturity: 0.5 };
      }
      if (pol.mode === "AST + ML") {
        if (!isAudited) {
          return { ...pol, status: "EN_ATTENTE", maturity: 0.0 };
        }
        return { ...pol, status: "CONFORME", maturity: 4.0 };
      }
      const govOk =
        (["5.1", "5.2", "5.4"].includes(pol.id) && govAnswers.gov_rssi) ||
        (["5.5", "5.24", "5.26"].includes(pol.id) && govAnswers.gov_incident) ||
        (["5.9", "5.12", "5.31"].includes(pol.id) && govAnswers.gov_inpdp) ||
        (["5.29", "5.30", "7.1"].includes(pol.id) && govAnswers.gov_pca);
      return { ...pol, status: govOk ? "CONFORME" : "GOUVERNANCE_SOA", maturity: govOk ? 3.5 : 2.0 };
    });
  }, [allFindings, govAnswers, isAudited]);

  const policyCounts = useMemo(() => ({
    nonConforme: evaluated93Policies.filter((p) => p.status === "NON_CONFORME").length,
    conforme: evaluated93Policies.filter((p) => p.status === "CONFORME").length,
    gouvernance: evaluated93Policies.filter((p) => p.status === "GOUVERNANCE_SOA").length,
  }), [evaluated93Policies]);

  const filtered93Policies = useMemo(() => {
    return evaluated93Policies.filter((p) => {
      const matchesDomain = domainFilter === "all" || p.domain === domainFilter;
      const matchesStatus = statusFilter === "all" || p.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q || p.id.toLowerCase().includes(q) || p.title.toLowerCase().includes(q) || p.mode.toLowerCase().includes(q);
      return matchesDomain && matchesStatus && matchesQuery;
    });
  }, [evaluated93Policies, domainFilter, statusFilter, searchQuery]);

  const anonymizedPayload = useMemo(() => ({
    platform: "AUDITINI",
    project_name: auditData.project_name,
    framework: "ANCS v3.1 (93 Politiques / ISO 27002:2022)",
    source_code_sent: "0 bytes (100% Local AST + ML Triage)",
    ml_triage_engine: auditData.ml_triage_summary,
    confirmed_violations: allFindings.map((f) => ({
      id: f.id, ancs_control: f.controlId, title: f.title, ml_confidence: f.mlDecision?.confidence_pct
    })),
  }), [auditData, allFindings]);

  const mlSummary = auditData.ml_triage_summary || {};
  const falsePositives = auditData.filtered_false_positives || [];

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 pb-20 relative overflow-x-hidden selection:bg-emerald-500/30 selection:text-emerald-200">
      <ScanPipelineModal
        isOpen={isScanning}
        currentStage={scanStage}
        projectName={scanningMeta.name}
        fileCount={scanningMeta.count}
      />

      <div
        className="fixed inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage: "radial-gradient(#1e293b 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      <div className="fixed -top-40 left-1/4 w-[520px] h-[520px] bg-emerald-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="fixed top-20 right-10 w-[440px] h-[440px] bg-indigo-500/10 rounded-full blur-[140px] pointer-events-none" />

      <header className="border-b border-white/[0.08] bg-slate-950/80 backdrop-blur-xl sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500/25 via-teal-500/15 to-sky-500/20 border border-emerald-400/35 flex items-center justify-center shadow-[0_0_24px_rgba(16,185,129,0.2)]">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-emerald-300 bg-clip-text text-transparent">
                  AUDITINI
                </h1>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
                  93/93 Politiques ANCS v3.1
                </span>
                <span
                  className={`text-[11px] px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 font-medium ${
                    serverOnline
                      ? "bg-sky-500/10 text-sky-300 border-sky-500/30"
                      : "bg-slate-900 text-slate-400 border-white/10"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      serverOnline ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                    }`}
                  />
                  {serverOnline ? "Moteur Local Actif" : "Mode Hors-Ligne"}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Plateforme Souveraine d'Audit • Référentiel ANCS 3.1 (Décret-loi 2023-17)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="cursor-pointer bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 transition shadow-[0_4px_20px_rgba(79,70,229,0.4)] border border-indigo-400/30">
              {isScanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderOpen className="w-4 h-4" />}
              <span>{isScanning ? "Analyse AST + ML..." : "Auditer un Dossier"}</span>
              <input
                type="file"
                {...{ webkitdirectory: "", directory: "" }}
                multiple
                onChange={handleFolderSelect}
                disabled={isScanning}
                className="hidden"
              />
            </label>

            <button
              onClick={() => setShowZeroEgress(!showZeroEgress)}
              className="bg-sky-500/10 hover:bg-sky-500/20 border border-sky-400/30 text-sky-300 text-xs font-medium px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition"
            >
              <Eye className="w-4 h-4" />
              <span>Preuve Zero-Egress</span>
            </button>

            <label className="cursor-pointer bg-slate-900/90 hover:bg-slate-800 border border-white/10 text-slate-200 text-xs font-medium px-3.5 py-2.5 rounded-xl flex items-center gap-2 transition">
              <Upload className="w-4 h-4 text-sky-400" />
              <span>Charger JSON</span>
              <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
            </label>

            <button
              onClick={handleDownloadPdf}
              className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 transition shadow-[0_4px_20px_rgba(16,185,129,0.3)] border border-emerald-400/30"
            >
              <FileText className="w-4 h-4" />
              <span>Rapport ANCS 2.1</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 pt-6 space-y-6 relative z-10">
        {scanBanner && (
          <div className="bg-emerald-950/70 backdrop-blur-md border border-emerald-500/40 text-emerald-200 px-4 py-3 rounded-2xl text-xs flex items-center justify-between shadow-lg">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-medium">{scanBanner}</span>
            </div>
            <button onClick={() => setScanBanner(null)} className="text-emerald-400 hover:text-white font-medium">
              Fermer
            </button>
          </div>
        )}

        {showZeroEgress && (
          <div className="bg-slate-900/95 backdrop-blur-xl border border-sky-500/40 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-sky-400" />
                <h3 className="text-sm font-semibold text-sky-300">
                  Preuve Zero-Code-Egress — Architecture de Cloisonnement des Données
                </h3>
              </div>
              <button onClick={() => setShowZeroEgress(false)} className="text-xs text-slate-400 hover:text-white">
                Fermer
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center bg-slate-950/90 p-3.5 rounded-xl border border-white/10 text-xs">
              <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-500/30 flex items-center gap-2.5">
                <Lock className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="font-semibold text-emerald-300">1. Code Source & Secrets</p>
                  <p className="text-[11px] text-slate-400">Traitement 100% CPU local (AST + ML)</p>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-500/40 flex items-center justify-center gap-2 text-center">
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                <div>
                  <p className="font-bold text-rose-300">BARRIÈRE ZERO-EGRESS</p>
                  <p className="text-[11px] font-mono text-rose-200">0 octet de code transmis</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-500 hidden md:block" />
              </div>

              <div className="p-3 rounded-lg bg-sky-950/30 border border-sky-500/30 flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0" />
                <div>
                  <p className="font-semibold text-sky-300">2. Synthèse Anonymisée (~1,1 Ko)</p>
                  <p className="text-[11px] text-slate-400">Uniquement IDs ANCS 3.1 & scores ML</p>
                </div>
              </div>
            </div>

            <pre className="text-xs font-mono text-emerald-300 bg-slate-950/95 p-4 rounded-xl overflow-x-auto border border-white/10">
              {JSON.stringify(anonymizedPayload, null, 2)}
            </pre>
          </div>
        )}

        <section className="bg-gradient-to-r from-indigo-950/70 via-slate-900/80 to-slate-900/70 backdrop-blur-xl border border-indigo-500/30 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-[0_8px_30px_rgba(0,0,0,0.35)]">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center">
              <Cpu className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-white">Moteur de Décision ML Local (Triage ANCS 3.1)</h2>
                <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-400/30">
                  CV Accuracy : {mlSummary.cv_accuracy_pct || 100}%
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {mlSummary.engine || "RandomForestClassifier (scikit-learn)"} • Inférence CPU en{" "}
                <span className="text-slate-200 font-mono">{mlSummary.inference_time_ms || 0} ms</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="px-3.5 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 font-semibold">
              {allFindings.length} Écart(s) Confirmé(s)
            </span>
            <span className="px-3.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-semibold flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5" />
              {falsePositives.length} Faux Positif(s) Écarté(s)
            </span>
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900/65 backdrop-blur-xl border border-white/[0.08] hover:border-white/15 rounded-2xl p-5 transition shadow-lg">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Organisation Auditée</p>
              <Activity className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-xl font-extrabold text-white mt-2 truncate">{auditData.project_name}</p>
            <p className="text-[11px] text-slate-400 mt-3 flex items-center gap-1.5 font-mono bg-slate-950/70 px-2.5 py-1 rounded-lg border border-white/[0.05]">
              <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate">
                {auditData.evidence_sha256 ? `SHA-256: ${auditData.evidence_sha256.slice(0, 14)}...` : "En attente d'un dossier"}
              </span>
            </p>
          </div>

          <div className="bg-slate-900/65 backdrop-blur-xl border border-white/[0.08] hover:border-white/15 rounded-2xl p-5 transition shadow-lg flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Score Conformité</p>
              <div className="mt-2">
                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${riskBadge.cls}`}>
                  {riskBadge.label}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-2.5">
                {isAudited ? `${allFindings.length} écart(s) détecté(s)` : "Aucun code analysé"}
              </p>
            </div>
            <ScoreRing score={adjustedScore} />
          </div>

          <div className="bg-slate-900/65 backdrop-blur-xl border border-white/[0.08] hover:border-white/15 rounded-2xl p-5 transition shadow-lg">
            <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Maturité ANCS 3.1</p>
            <p className="text-3xl font-extrabold text-sky-400 mt-1.5">
              {adjustedMaturity} <span className="text-sm font-normal text-slate-400">/ 5.0</span>
            </p>
            <p className="text-xs text-slate-400 mt-2.5 truncate">{auditData.overall_maturity_label}</p>
          </div>

          <div className="bg-slate-900/65 backdrop-blur-xl border border-white/[0.08] hover:border-white/15 rounded-2xl p-5 transition shadow-lg">
            <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Couverture Référentiel</p>
            <p className="text-3xl font-extrabold text-emerald-400 mt-1.5">
              93 <span className="text-sm font-normal text-slate-400">/ 93</span>
            </p>
            <div className="flex gap-1 mt-3">
              <span className="h-1.5 flex-[37] rounded-full bg-emerald-500" title="37 Org." />
              <span className="h-1.5 flex-[8] rounded-full bg-sky-400" title="8 Pers." />
              <span className="h-1.5 flex-[14] rounded-full bg-indigo-400" title="14 Phys." />
              <span className="h-1.5 flex-[34] rounded-full bg-teal-400" title="34 Tech." />
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <SovereigntyMap leaks={auditData.border_leaks || []} isAudited={isAudited} />
          </div>
          <div className="lg:col-span-5">
            <AncsRadarChart domains={adjustedDomains} />
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-slate-900/65 backdrop-blur-xl border border-white/[0.08] rounded-2xl p-5 shadow-lg">
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-sky-400" />
                  <h2 className="font-semibold text-base text-white">Gouvernance ANCS 3.1</h2>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  {Object.values(govAnswers).filter(Boolean).length}/4 Validés
                </span>
              </div>
              <div className="space-y-2.5">
                {GOVERNANCE_QUESTIONS.map((q) => {
                  const active = govAnswers[q.id];
                  return (
                    <label
                      key={q.id}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                        active
                          ? "bg-emerald-950/30 border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.1)]"
                          : "bg-slate-950/70 border-white/[0.06] hover:border-white/15"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={(e) => setGovAnswers((p) => ({ ...p, [q.id]: e.target.checked }))}
                        className="mt-1 accent-emerald-500 w-4 h-4 rounded cursor-pointer"
                      />
                      <div>
                        <p className="text-xs font-medium text-slate-200 leading-relaxed">{q.label}</p>
                        <span className="text-[11px] text-sky-400 font-mono mt-1 inline-block">{q.ref}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {falsePositives.length > 0 && (
              <div className="bg-slate-900/65 backdrop-blur-xl border border-indigo-500/30 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center gap-2 mb-3">
                  <Filter className="w-4 h-4 text-indigo-400" />
                  <h2 className="font-semibold text-sm text-white">Faux Positifs Écartés par ML ({falsePositives.length})</h2>
                </div>
                <div className="space-y-2.5">
                  {falsePositives.map((fp) => (
                    <div key={fp.id} className="p-3 rounded-xl bg-slate-950/80 border border-white/[0.06] space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-indigo-300">{fp.id} • {fp.file}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-mono text-[11px]">
                          {fp.ml_decision?.confidence_pct}% Sûr
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">{fp.title}</p>
                      {fp.ml_decision?.xai_drivers && (
                        <p className="text-[11px] font-mono text-indigo-300">XAI : {fp.ml_decision.xai_drivers[0]}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-8 bg-slate-900/65 backdrop-blur-xl border border-white/[0.08] rounded-2xl p-5 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 text-rose-400" />
                <h2 className="font-semibold text-base text-white">
                  Écarts ANCS 3.1 Confirmés par ML & Remédiation ({allFindings.length})
                </h2>
              </div>
            </div>

            {!isAudited ? (
              <div className="p-10 text-center bg-slate-950/60 border border-dashed border-white/15 rounded-2xl">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center mx-auto mb-3">
                  <FolderOpen className="w-6 h-6 text-indigo-400" />
                </div>
                <p className="text-base font-semibold text-white">Prêt pour l'Audit Local ANCS v3.1</p>
                <p className="text-xs text-slate-400 mt-1.5 max-w-md mx-auto leading-relaxed">
                  Cliquez sur <span className="text-indigo-300 font-semibold">« Auditer un Dossier »</span> en haut à droite pour inspecter le code source d'une organisation ou chargez un rapport JSON existant.
                </p>
              </div>
            ) : allFindings.length === 0 ? (
              <div className="p-10 text-center bg-emerald-950/25 border border-emerald-500/35 rounded-2xl">
                <CheckCircle2 className="w-11 h-11 text-emerald-400 mx-auto mb-2.5" />
                <p className="text-base font-semibold text-emerald-300">Conformité Technique ANCS 3.1 Validée !</p>
                <p className="text-xs text-slate-400 mt-1">
                  Tous les contrôles techniques automatisés du référentiel ANCS v3.1 sont respectés.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {allFindings.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-slate-950/85 border border-white/[0.08] border-l-4 border-l-rose-500 space-y-2.5 shadow-md"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-md bg-rose-500/15 text-rose-300 border border-rose-500/30">
                          {item.id}
                        </span>
                        <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.mlDecision && (
                          <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-400/30">
                            ML {item.mlDecision.confidence_pct}%
                          </span>
                        )}
                        <span className="text-xs font-mono text-slate-300 bg-slate-900 px-2 py-0.5 rounded border border-white/10">
                          {item.location}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-sky-400 font-medium">{item.ref}</span>
                      {item.mlDecision?.xai_drivers && (
                        <span className="text-[11px] font-mono text-slate-400">
                          Facteur ML : {item.mlDecision.xai_drivers[0]}
                        </span>
                      )}
                    </div>

                    {item.legal && (
                      <p className="text-xs text-slate-300 bg-slate-900/90 p-3 rounded-lg border border-white/[0.05] leading-relaxed">
                        {item.legal}
                      </p>
                    )}

                    {item.patch && (
                      <div className="flex items-start justify-between gap-3 bg-emerald-950/35 border border-emerald-500/30 p-3 rounded-lg">
                        <p className="text-xs text-emerald-200 leading-relaxed">{item.patch}</p>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(item.patch);
                            setCopiedId(item.id);
                            setTimeout(() => setCopiedId(null), 1500);
                          }}
                          className="shrink-0 text-xs text-emerald-300 hover:text-white bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 px-2.5 py-1 rounded-lg flex items-center gap-1 transition"
                        >
                          {copiedId === item.id ? <><Check className="w-3 h-3" /> Copié</> : <><Copy className="w-3 h-3" /> Copier</>}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="bg-slate-900/65 backdrop-blur-xl border border-white/[0.08] rounded-2xl p-5 shadow-lg space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                <Layers className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <h2 className="font-semibold text-base text-white">
                  Déclaration d'Applicabilité Intégrale — 93 Politiques ANCS v3.1
                </h2>
                <p className="text-xs text-slate-400">
                  37 Organisationnelles • 8 Personnes • 14 Physiques • 34 Technologiques
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrer (ex: 5.23, Cloud)..."
                  className="bg-slate-950/90 border border-white/10 focus:border-emerald-500/50 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 outline-none w-48"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 text-xs">
                {[
                  { key: "all", label: "Toutes (93)" },
                  { key: "organisationnel", label: "Org. (37)" },
                  { key: "personnes", label: "Pers. (8)" },
                  { key: "physique", label: "Phys. (14)" },
                  { key: "technologique", label: "Tech. (34)" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setDomainFilter(tab.key)}
                    className={`px-3 py-1.5 rounded-lg font-medium transition ${
                      domainFilter === tab.key
                        ? "bg-emerald-600 text-white shadow-[0_2px_12px_rgba(16,185,129,0.35)]"
                        : "bg-slate-950/80 text-slate-300 hover:bg-slate-800 border border-white/[0.06]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] pt-1 border-t border-white/[0.05]">
            <span className="text-slate-400 mr-1">Statut :</span>
            {[
              { key: "all", label: `Tous (${evaluated93Policies.length})` },
              { key: "NON_CONFORME", label: `Écarts Détectés (${policyCounts.nonConforme})` },
              { key: "CONFORME", label: `Conformes (${policyCounts.conforme})` },
              { key: "GOUVERNANCE_SOA", label: `Gouvernance SoA (${policyCounts.gouvernance})` },
            ].map((st) => (
              <button
                key={st.key}
                onClick={() => setStatusFilter(st.key)}
                className={`px-2.5 py-1 rounded-full font-medium transition ${
                  statusFilter === st.key
                    ? "bg-sky-500/20 text-sky-300 border border-sky-400/40"
                    : "bg-slate-950/70 text-slate-400 hover:text-slate-200 border border-white/[0.05]"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <div className="max-h-96 overflow-y-auto rounded-xl border border-white/[0.08]">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 sticky top-0 z-10 border-b border-white/[0.08]">
                <tr>
                  <th className="py-3 px-3.5 font-mono">Contrôle</th>
                  <th className="py-3 px-3.5">Domaine ANCS 3.1</th>
                  <th className="py-3 px-3.5">Politique / Mesure de Sécurité</th>
                  <th className="py-3 px-3.5">Vérification</th>
                  <th className="py-3 px-3.5">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] bg-slate-950/60">
                {filtered93Policies.map((pol) => (
                  <tr key={pol.id} className="hover:bg-slate-900/90 transition-colors">
                    <td className="py-2.5 px-3.5 font-mono font-bold text-sky-400">{pol.id}</td>
                    <td className="py-2.5 px-3.5 capitalize text-slate-400">{pol.domain}</td>
                    <td className="py-2.5 px-3.5 text-slate-200">{pol.title}</td>
                    <td className="py-2.5 px-3.5 font-mono text-[11px] text-slate-400">{pol.mode}</td>
                    <td className="py-2.5 px-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          pol.status === "NON_CONFORME"
                            ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                            : pol.status === "CONFORME"
                            ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                            : pol.status === "EN_ATTENTE"
                            ? "bg-slate-800/90 text-slate-400 border border-white/10"
                            : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            pol.status === "NON_CONFORME"
                              ? "bg-rose-400"
                              : pol.status === "CONFORME"
                              ? "bg-emerald-400"
                              : pol.status === "EN_ATTENTE"
                              ? "bg-slate-500"
                              : "bg-amber-400"
                          }`}
                        />
                        {pol.status === "NON_CONFORME"
                          ? "Écart Détecté"
                          : pol.status === "CONFORME"
                          ? "Conforme"
                          : pol.status === "EN_ATTENTE"
                          ? "En attente"
                          : "Gouvernance (SoA)"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}