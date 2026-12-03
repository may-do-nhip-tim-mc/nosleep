(function () {
  const M = window.NORTH_MAP;
  const root = document.getElementById("north-map-root");
  if (!M || !root) return;

  const esc = (v) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const BIOMES = {
    urban:  { base: "#1a1f26", patch1: "#232a34", patch2: "#14181e", water: "#122130", rock: "#2f3742", grid: "rgba(160,178,200,.18)" },
    forest: { base: "#142018", patch1: "#1c2e21", patch2: "#0e1711", water: "#10212e", rock: "#2a312d", grid: "rgba(163,190,170,.16)" },
    lake:   { base: "#101e2b", patch1: "#18281e", patch2: "#0c1620", water: "#0d1a26", rock: "#2c3438", grid: "rgba(148,184,214,.16)" },
    winter: { base: "#232c33", patch1: "#323e47", patch2: "#182026", water: "#13202b", rock: "#414c54", grid: "rgba(210,225,238,.18)" },
    bunker: { base: "#111316", patch1: "#191c21", patch2: "#0b0c0e", water: "#14191e", rock: "#272b33", grid: "rgba(220,160,90,.16)" }
  };
  const B = BIOMES[M.biome] || BIOMES.forest;

  const SIG = {
    online:  { color: "#34d399", icon: "📶", label: M.signalText || "GPS Ổn định" },
    weak:    { color: "#fbbf24", icon: "📶", label: M.signalText || "Sóng yếu" },
    offline: { color: "#f59e0b", icon: "📡", label: M.signalText || "Mất sóng • Bản đồ offline" },
    drift:   { color: "#fb923c", icon: "⚠️", label: M.signalText || "Nhiễu GPS • Lệch tọa độ" },
    lost:    { color: "#f87171", icon: "🚫", label: M.signalText || "Mất tín hiệu GPS" }
  };
  const sig = SIG[M.signal] || SIG.online;

  const style = document.createElement("style");
  style.textContent = `
    #north-map-root{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;max-width:460px;margin:10px auto;color:#e5ece8;line-height:1.45}
    @keyframes nmPulse{0%{box-shadow:0 0 0 0 rgba(56,189,248,.65)}70%{box-shadow:0 0 0 12px rgba(56,189,248,0)}100%{box-shadow:0 0 0 0 rgba(56,189,248,0)}}
    .nm-shell{background:#121619;border:1px solid #283238;border-radius:16px;overflow:hidden;box-shadow:0 12px 30px rgba(0,0,0,.48)}
    .nm-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 13px;background:#181e22;border-bottom:1px solid #283238;font-size:11.5px}
    .nm-brand{font-weight:700;letter-spacing:.35px;color:#d6e4dc;display:flex;align-items:center;gap:6px}
    .nm-sig{font-weight:600;color:${sig.color};font-size:11px;white-space:nowrap}
    .nm-toolbar{display:flex;gap:6px;padding:8px 11px;background:#141a1d;border-bottom:1px solid #242e33;flex-wrap:wrap}
    .nm-tbtn{border:1px solid #2d3940;background:#1b2328;color:#9fb0aa;border-radius:8px;padding:4px 9px;font-size:11px;font-weight:600;cursor:pointer;transition:all .15s}
    .nm-tbtn.active{background:#2d5a43;border-color:#498f6b;color:#f0fdf4}
    .nm-tbtn.road.active{background:#1d4ed8;border-color:#60a5fa;color:#eff6ff}
    .nm-tbtn.arch.active{background:#52412b;border-color:#b48a4e;color:#fef3c7}
    .nm-view{position:relative;height:245px;background:${B.base};overflow:hidden;user-select:none}
    .nm-svg{position:absolute;inset:0;width:100%;height:100%;display:block;transition:filter .25s}
    .nm-view.archive .nm-svg{filter:grayscale(100%) contrast(1.22) sepia(26%) brightness(.92)}
    .nm-scan{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.14) 0,rgba(0,0,0,.14) 1px,transparent 1px,transparent 3px);opacity:.2}
    .nm-view.road .nm-scan{opacity:0}
    .nm-view.archive .nm-scan{opacity:.48}
    .nm-hud-tl{position:absolute;top:8px;left:8px;background:rgba(12,16,18,.82);border:1px solid rgba(255,255,255,.14);border-radius:6px;padding:3px 7px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10.5px;color:#e2e8f0;backdrop-filter:blur(4px);z-index:3}
    .nm-hud-tr{position:absolute;top:8px;right:8px;background:rgba(12,16,18,.82);border:1px solid rgba(255,255,255,.14);border-radius:6px;padding:3px 7px;font-size:10px;font-weight:700;color:#cbd5e1;text-align:center;z-index:3}
    .nm-hud-bl{position:absolute;bottom:8px;left:8px;background:rgba(12,16,18,.82);border:1px solid rgba(255,255,255,.14);border-radius:6px;padding:2px 7px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;color:#cbd5e1;z-index:3}
    .nm-scale{display:inline-block;width:36px;height:4px;border-left:1.5px solid #e2e8f0;border-right:1.5px solid #e2e8f0;border-bottom:1.5px solid #e2e8f0;margin-right:5px;vertical-align:middle}
    .nm-arch-stamp{position:absolute;bottom:8px;right:8px;background:rgba(82,65,43,.9);border:1px solid #d4a359;color:#fef3c7;font-family:ui-monospace,monospace;font-size:10px;font-weight:700;padding:2px 7px;border-radius:5px;z-index:3}
    .nm-slabel{position:absolute;transform:translate(-50%,-50%);font-size:9.5px;font-weight:700;padding:1px 5px;border-radius:4px;pointer-events:none;white-space:nowrap;z-index:2}
    .nm-slabel.hwy{background:#fef3c7;color:#92400e;border:1px solid #d97706}
    .nm-slabel.road{background:rgba(255,255,255,.88);color:#334155;border:1px solid #cbd5e1}
    .nm-slabel.water{background:transparent;color:#3b82f6;font-style:italic;text-shadow:0 1px 2px rgba(255,255,255,.8)}
    .nm-view:not(.road) .nm-slabel.road{background:rgba(15,20,24,.78);color:#cbd5e1;border-color:rgba(255,255,255,.16)}
    .nm-view:not(.road) .nm-slabel.water{color:#7dd3fc;text-shadow:0 1px 3px rgba(0,0,0,.9)}
    .nm-user{position:absolute;width:12px;height:12px;border-radius:50%;background:#2563eb;border:2.5px solid #fff;transform:translate(-50%,-50%);animation:nmPulse 2s infinite;z-index:5}
    .nm-user.drift{animation:none;box-shadow:0 0 0 15px rgba(251,146,60,.22);border-color:#fed7aa;background:#fb923c}
    .nm-pin{position:absolute;transform:translate(-50%,-50%);cursor:pointer;z-index:6;display:flex;flex-direction:column;align-items:center}
    .nm-pin-ico{font-size:15px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.65));transition:transform .15s}
    .nm-pin.sel .nm-pin-ico{transform:scale(1.28)}
    .nm-pin-ring{position:absolute;width:26px;height:26px;border-radius:50%;border:2px solid #f59e0b;top:50%;left:50%;transform:translate(-50%,-50%);display:none}
    .nm-pin.sel .nm-pin-ring{display:block}
    .nm-lost{position:absolute;inset:0;background:rgba(10,12,14,.85);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:16px;z-index:7;color:#fca5a5}
    .nm-body{padding:11px 12px}
    .nm-title{font-size:14px;font-weight:700;color:#f1f5f3;margin:0 0 3px}
    .nm-coords{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:#8fa39b;margin-bottom:8px}
    .nm-box{background:#182024;border:1px solid #263137;border-radius:10px;padding:8px 10px;margin-bottom:8px;font-size:12px;color:#d2ded8}
    .nm-box.warn{border-color:#5c3a28;background:#211915;color:#fed7aa}
    .nm-box.arch{border-color:#695232;background:#211c14;color:#fde68a}
    .nm-box-lbl{font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:#8fa39b;margin-bottom:3px}
    .nm-box.warn .nm-box-lbl{color:#fb923c}
    .nm-box.arch .nm-box-lbl{color:#fbbf24}
    .nm-pins{display:flex;flex-direction:column;gap:6px;margin-top:8px}
    .nm-pcard{background:#171e22;border:1px solid #253036;border-radius:10px;padding:7px 10px;cursor:pointer;transition:border-color .15s}
    .nm-pcard.sel{border-color:#f59e0b;background:#1e2426}
    .nm-phead{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12px;font-weight:700;color:#edf4f0}
    .nm-pdist{font-family:ui-monospace,monospace;font-size:10.5px;color:#8fa39b;font-weight:600}
    .nm-pnote{font-size:11.5px;color:#9eb0a8;margin-top:2px}
  `;
  root.innerHTML = "";
  root.appendChild(style);

  let layer = ["road", "satellite", "topo"].includes(M.mode)
    ? M.mode
    : (M.biome === "urban" ? "road" : "satellite");
  let isArchive = false;
  let selectedPin = -1;

  const pt = (p) => `${(Number(p[0]) || 0) * 4},${(Number(p[1]) || 0) * 2.45}`;
  const polyLine = (arr) => (Array.isArray(arr) && arr.length > 1 ? arr.map(pt).join(" ") : "");

  function buildTerrainSvg() {
    const isRoad = layer === "road" && !isArchive;
    const isTopo = layer === "topo" && !isArchive;
    const isBunker = M.biome === "bunker" || M.mode === "bunker";
    let bgLayer = "";

    if (isBunker && !isArchive) {
      bgLayer = `
        <rect width="400" height="245" fill="${isRoad ? "#141b24" : "#0f1215"}"/>
        <g stroke="${isRoad ? "rgba(96,165,250,.18)" : "rgba(220,160,90,.16)"}" stroke-width="1" fill="none">
          ${Array.from({ length: 13 }, (_, i) => `<line x1="${i * 32}" y1="0" x2="${i * 32}" y2="245"/>`).join("")}
          ${Array.from({ length: 8 }, (_, i) => `<line x1="0" y1="${i * 32}" x2="400" y2="${i * 32}"/>`).join("")}
        </g>
        <g stroke="${isRoad ? "#60a5fa" : "#525d69"}" stroke-width="2" fill="${isRoad ? "#1b2635" : "#171b20"}">
          <rect x="46" y="34" width="110" height="62" rx="2"/>
          <rect x="156" y="54" width="104" height="22"/>
          <rect x="260" y="28" width="94" height="84" rx="2"/>
          <rect x="184" y="76" width="28" height="122"/>
          <rect x="120" y="156" width="160" height="50" rx="2"/>
        </g>`;
    } else if (isRoad) {
      // GOOGLE MAPS STANDARD STREET / HIGHWAY VIEW
      if (M.biome === "urban") {
        bgLayer = `
          <rect width="400" height="245" fill="#eaedf0"/>
          <rect x="22" y="20" width="84" height="56" rx="6" fill="#d3e9d4"/>
          <rect x="285" y="148" width="92" height="72" rx="8" fill="#d3e9d4"/>
          <path d="M-10,215 Q110,198 205,222 T410,206 L410,250 L-10,250 Z" fill="#b7daf5"/>
          <g fill="#dfe4e8">
            <rect x="122" y="24" width="44" height="30" rx="2"/><rect x="178" y="24" width="52" height="30" rx="2"/>
            <rect x="246" y="24" width="58" height="38" rx="2"/><rect x="122" y="72" width="60" height="36" rx="2"/>
            <rect x="198" y="72" width="48" height="36" rx="2"/><rect x="34" y="102" width="68" height="34" rx="2"/>
            <rect x="122" y="128" width="52" height="44" rx="2"/><rect x="194" y="128" width="72" height="38" rx="2"/>
          </g>
          <g stroke="#ffffff" stroke-width="5" fill="none">
            <line x1="0" y1="62" x2="400" y2="62"/><line x1="0" y1="118" x2="400" y2="118"/>
            <line x1="0" y1="182" x2="400" y2="182"/><line x1="112" y1="0" x2="112" y2="245"/>
            <line x1="188" y1="0" x2="188" y2="245"/><line x1="274" y1="0" x2="274" y2="245"/>
          </g>
          <path d="M-10,152 C95,146 190,126 410,92" fill="none" stroke="#d97706" stroke-width="8"/>
          <path d="M-10,152 C95,146 190,126 410,92" fill="none" stroke="#fde68a" stroke-width="5.5"/>`;
      } else {
        const land = M.biome === "winter" ? "#e8eef2" : "#e6ece4";
        const woods = M.biome === "winter" ? "#d5e0e8" : "#cde3cb";
        bgLayer = `
          <rect width="400" height="245" fill="${land}"/>
          <path d="M-10,245 L-10,148 Q75,130 130,170 T275,158 T410,185 L410,245 Z" fill="${woods}"/>
          <path d="M165,-10 Q215,58 290,50 T410,115 L410,-10 Z" fill="${woods}"/>
          <path d="M-10,128 C72,114 114,152 184,126 C255,100 315,172 410,154 L410,174 C312,190 252,120 184,144 C112,168 68,132 -10,144 Z" fill="#b7daf5"/>
          <path d="M-10,226 C75,205 135,195 215,172 C295,148 345,126 410,118" fill="none" stroke="#d97706" stroke-width="6.5"/>
          <path d="M-10,226 C75,205 135,195 215,172 C295,148 345,126 410,118" fill="none" stroke="#fde68a" stroke-width="4.2"/>
          <path d="M92,198 Q128,162 152,146" fill="none" stroke="#ffffff" stroke-width="3"/>`;
      }
    } else if (isTopo) {
      bgLayer = `
        <rect width="400" height="245" fill="#18201b"/>
        <g stroke="rgba(165,190,155,.12)" stroke-width="1">
          ${Array.from({ length: 10 }, (_, i) => `<line x1="${i * 44}" y1="0" x2="${i * 44}" y2="245"/>`).join("")}
          ${Array.from({ length: 6 }, (_, i) => `<line x1="0" y1="${i * 44}" x2="400" y2="${i * 44}"/>`).join("")}
        </g>
        <g fill="none" stroke="#536b52" stroke-width="1.1" opacity=".82">
          <ellipse cx="290" cy="82" rx="110" ry="62"/><ellipse cx="290" cy="82" rx="82" ry="44"/>
          <ellipse cx="290" cy="82" rx="54" ry="27"/><ellipse cx="290" cy="82" rx="26" ry="13"/>
          <ellipse cx="95" cy="185" rx="96" ry="52"/><ellipse cx="95" cy="185" rx="64" ry="34"/>
          <ellipse cx="95" cy="185" rx="34" ry="17"/>
        </g>
        <path d="M-10,130 C75,115 115,155 185,128 C255,100 315,175 410,160" fill="none" stroke="#3b6e8c" stroke-width="4" opacity=".65"/>`;
    } else {
      bgLayer = `
        <rect width="400" height="245" fill="${B.base}"/>
        <path d="M-10,245 L-10,155 Q70,135 125,175 T265,165 T410,190 L410,245 Z" fill="${B.patch1}" opacity=".85"/>
        <path d="M180,-10 Q220,55 285,48 T410,105 L410,-10 Z" fill="${B.patch2}" opacity=".85"/>
        <path d="M-10,55 Q58,32 105,68 T215,44 Q165,-5 80,-10 L-10,-10 Z" fill="${B.patch1}" opacity=".65"/>
        <path d="M-10,128 C70,114 112,150 182,126 C255,100 315,170 410,154 L410,170 C312,186 252,118 184,142 C110,166 68,130 -10,142 Z" fill="${B.water}" opacity=".9"/>
        <ellipse cx="320" cy="62" rx="52" ry="28" fill="${B.rock}" opacity=".35"/>
        <g stroke="${B.grid}" stroke-width="1">
          ${Array.from({ length: 10 }, (_, i) => `<line x1="${i * 44}" y1="0" x2="${i * 44}" y2="245"/>`).join("")}
          ${Array.from({ length: 6 }, (_, i) => `<line x1="0" y1="${i * 44}" x2="400" y2="${i * 44}"/>`).join("")}
        </g>`;
    }

    const solidPts = polyLine(M.trail && M.trail.solid);
    const dashedPts = polyLine(M.trail && M.trail.dashed);
    const walkedPts = polyLine(M.trail && M.trail.walked);
    const trailLayer = `
      ${solidPts ? `<polyline points="${solidPts}" fill="none" stroke="${isRoad ? "#64748b" : "#d4a359"}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>` : ""}
      ${dashedPts ? `<polyline points="${dashedPts}" fill="none" stroke="${isRoad ? "#dc2626" : "#f87171"}" stroke-width="2" stroke-dasharray="5,5" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>` : ""}
      ${walkedPts ? `<polyline points="${walkedPts}" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>` : ""}`;

    let anomLayer = "";
    const A = M.anomaly;
    if (A && A.type && A.type !== "none") {
      const ax = (Number(A.x) || 65) * 4;
      const ay = (Number(A.y) || 35) * 2.45;
      const ar = Number(A.r) || 12;
      const fade = isArchive ? 'opacity=".38" stroke-dasharray="3,3"' : "";
      const strokeMain = isRoad ? "#b91c1c" : "#e2e8f0";
      if (A.type === "circle") {
        anomLayer = `<g ${fade}>
          <circle cx="${ax}" cy="${ay}" r="${ar}" fill="${isRoad ? "rgba(185,28,28,.12)" : "rgba(226,232,228,.22)"}" stroke="${strokeMain}" stroke-width="1.6"/>
          <circle cx="${ax}" cy="${ay}" r="${Math.max(3, ar * .45)}" fill="none" stroke="#f59e0b" stroke-width="1" stroke-dasharray="2,2"/>
        </g>`;
      } else if (A.type === "square") {
        anomLayer = `<g ${fade}>
          <rect x="${ax - ar}" y="${ay - ar * .75}" width="${ar * 2}" height="${ar * 1.5}" fill="${isRoad ? "rgba(100,116,139,.25)" : "rgba(203,213,225,.22)"}" stroke="${strokeMain}" stroke-width="1.6"/>
        </g>`;
      } else if (A.type === "shaft") {
        anomLayer = `<g ${fade}>
          <rect x="${ax - ar}" y="${ay - ar}" width="${ar * 2}" height="${ar * 2}" fill="#070809" stroke="#f87171" stroke-width="1.6"/>
          <line x1="${ax - ar}" y1="${ay - ar}" x2="${ax + ar}" y2="${ay + ar}" stroke="#f87171" stroke-width="1" opacity=".7"/>
          <line x1="${ax + ar}" y1="${ay - ar}" x2="${ax - ar}" y2="${ay + ar}" stroke="#f87171" stroke-width="1" opacity=".7"/>
        </g>`;
      } else if (A.type === "glitch") {
        anomLayer = `<g ${fade}>
          <rect x="${ax - ar * 1.4}" y="${ay - ar}" width="${ar * 2.8}" height="${ar * 2}" fill="rgba(239,68,68,.18)" stroke="#ef4444" stroke-width="1.3" stroke-dasharray="4,3"/>
          <line x1="${ax - ar * 1.4}" y1="${ay - 2}" x2="${ax + ar * 1.4}" y2="${ay - 2}" stroke="#fca5a5" stroke-width="1.4" opacity=".75"/>
          <line x1="${ax - ar * 1.2}" y1="${ay + 4}" x2="${ax + ar * 1.2}" y2="${ay + 4}" stroke="#fca5a5" stroke-width="1" opacity=".55"/>
        </g>`;
      }
    }

    return `<svg class="nm-svg" viewBox="0 0 400 245" preserveAspectRatio="none">${bgLayer}${trailLayer}${anomLayer}</svg>`;
  }

  const shell = document.createElement("div");
  shell.className = "nm-shell";
  root.appendChild(shell);

  function render() {
    const pins = Array.isArray(M.pins) ? M.pins : [];
    const labels = Array.isArray(M.streetLabels) ? M.streetLabels : [];
    const showLost = M.signal === "lost" && !isArchive;
    const hasArchive = Boolean(M.archiveYear && M.archiveNote);
    const isRoad = layer === "road" && !isArchive;

    const labelHtml = !showLost
      ? labels.map((l) => `<div class="nm-slabel ${esc(l.kind || "road")}" style="left:${Number(l.x) || 50}%;top:${Number(l.y) || 50}%">${esc(l.text)}</div>`).join("")
      : "";

    const userDot = !showLost && !isArchive && M.userPos
      ? `<div class="nm-user ${M.signal === "drift" ? "drift" : ""}" style="left:${Number(M.userPos.x) || 50}%;top:${Number(M.userPos.y) || 50}%" title="${esc(M.userPos.label || "Bạn đang ở đây")}"></div>`
      : "";

    const pinMarkers = !showLost
      ? pins.map((p, i) => `
          <div class="nm-pin ${selectedPin === i ? "sel" : ""}" data-pin="${i}" style="left:${Number(p.x) || 50}%;top:${Number(p.y) || 50}%" title="${esc(p.name)}">
            <div class="nm-pin-ring"></div>
            <span class="nm-pin-ico">${esc(p.icon || "📍")}</span>
          </div>`).join("")
      : "";

    const lostOverlay = showLost
      ? `<div class="nm-lost">
           <div style="font-size:18px;margin-bottom:4px">🚫</div>
           <div style="font-weight:700;font-size:12.5px">KHÔNG THỂ ĐỊNH VỊ GPS</div>
           <div style="font-size:11px;color:#cbd5e1;margin-top:4px">${esc(M.signalText || "Dưới lòng đất hoặc vùng nhiễu từ nặng")}</div>
         </div>`
      : "";

    const pinList = pins.map((p, i) => `
      <div class="nm-pcard ${selectedPin === i ? "sel" : ""}" data-pin="${i}">
        <div class="nm-phead">
          <span>${esc(p.icon || "📍")} ${esc(p.name)} ${p.type ? `<span style="color:#8fa39b;font-weight:500">• ${esc(p.type)}</span>` : ""}</span>
          ${p.dist ? `<span class="nm-pdist">${esc(p.dist)}</span>` : ""}
        </div>
        ${p.note ? `<div class="nm-pnote">${esc(p.note)}</div>` : ""}
      </div>`).join("");

    const activeNoteBox = isArchive && hasArchive
      ? `<div class="nm-box arch"><div class="nm-box-lbl">🕒 Ảnh lưu trữ năm ${esc(M.archiveYear)}</div>${esc(M.archiveNote)}</div>`
      : (M.satNote ? `<div class="nm-box warn"><div class="nm-box-lbl">🛰️ Ghi nhận bản đồ</div>${esc(M.satNote)}</div>` : "");

    const roadBtnLabel = M.biome === "bunker" ? "📐 Sơ đồ" : "🛣️ Bản đồ";

    shell.innerHTML = `
      <div class="nm-head">
        <div class="nm-brand">${isRoad ? "🗺️ GOOGLE MAPS" : "🛰️ GOOGLE EARTH / TOPO"}</div>
        <div class="nm-sig">${sig.icon} ${esc(sig.label)}</div>
      </div>
      <div class="nm-toolbar">
        <button class="nm-tbtn road ${isRoad ? "active" : ""}" data-layer="road">${roadBtnLabel}</button>
        <button class="nm-tbtn ${!isArchive && layer === "satellite" ? "active" : ""}" data-layer="satellite">🛰️ Vệ tinh</button>
        <button class="nm-tbtn ${!isArchive && layer === "topo" ? "active" : ""}" data-layer="topo">🗺️ Địa hình</button>
        ${hasArchive ? `<button class="nm-tbtn arch ${isArchive ? "active" : ""}" data-archive="1">🕒 Ảnh ${esc(M.archiveYear)}</button>` : ""}
      </div>
      <div class="nm-view ${isRoad ? "road" : ""} ${isArchive ? "archive" : ""}">
        ${buildTerrainSvg()}
        <div class="nm-scan"></div>
        ${labelHtml}
        <div class="nm-hud-tl">${esc(M.coords || "---")} ${M.elev ? `• ${esc(M.elev)}` : ""}</div>
        <div class="nm-hud-tr">▲<br>N</div>
        <div class="nm-hud-bl"><span class="nm-scale"></span>${esc(M.scale || "500m")}</div>
        ${isArchive ? `<div class="nm-arch-stamp">ARCHIVE • ${esc(M.archiveYear)}</div>` : ""}
        ${userDot}${pinMarkers}${lostOverlay}
      </div>
      <div class="nm-body">
        <div class="nm-title">${esc(M.title || "Bản đồ khu vực")}</div>
        <div class="nm-coords">${esc(M.date || "Dữ liệu bản đồ mới nhất")}</div>
        ${M.trekInfo ? `<div class="nm-box"><div class="nm-box-lbl">🧭 Lộ trình & Địa hình</div>${esc(M.trekInfo)}</div>` : ""}
        ${activeNoteBox}
        ${pinList ? `<div class="nm-pins">${pinList}</div>` : ""}
      </div>`;
  }

  shell.addEventListener("click", (e) => {
    const lb = e.target.closest("[data-layer]");
    if (lb) { isArchive = false; layer = lb.dataset.layer; render(); return; }
    const ab = e.target.closest("[data-archive]");
    if (ab) { isArchive = !isArchive; render(); return; }
    const pb = e.target.closest("[data-pin]");
    if (pb) {
      const idx = Number(pb.dataset.pin);
      selectedPin = selectedPin === idx ? -1 : idx;
      render();
    }
  });

  render();
})();
