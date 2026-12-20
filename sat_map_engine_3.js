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

  const numOr = (v, fb) => {
    if (v === null || v === undefined || v === "") return fb;
    const n = Number(v);
    return Number.isFinite(n) ? n : fb;
  };

  function parseCoordsString(str) {
    if (!str) return null;
    const s = String(str).trim();
    const dms = s.match(/(\d+(?:\.\d+)?)\s*[°]\s*(\d+(?:\.\d+)?)?\s*['′]?\s*(\d+(?:\.\d+)?)?\s*["″]?\s*([NSns])[,\s]+(\d+(?:\.\d+)?)\s*[°]\s*(\d+(?:\.\d+)?)?\s*['′]?\s*(\d+(?:\.\d+)?)?\s*["″]?\s*([EWew])/);
    if (dms) {
      let lat = parseFloat(dms[1]) + (parseFloat(dms[2] || 0) / 60) + (parseFloat(dms[3] || 0) / 3600);
      let lng = parseFloat(dms[5]) + (parseFloat(dms[6] || 0) / 60) + (parseFloat(dms[7] || 0) / 3600);
      if (dms[4].toUpperCase() === "S") lat = -lat;
      if (dms[8].toUpperCase() === "W") lng = -lng;
      return [lat, lng];
    }
    const dec = s.match(/(-?\d+(?:\.\d+)?)\s*°?\s*([NSns])?[,\s]+(-?\d+(?:\.\d+)?)\s*°?\s*([EWew])?/);
    if (dec) {
      let lat = parseFloat(dec[1]);
      let lng = parseFloat(dec[3]);
      if (dec[2] && dec[2].toUpperCase() === "S") lat = -Math.abs(lat);
      if (dec[4] && dec[4].toUpperCase() === "W") lng = -Math.abs(lng);
      if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return [lat, lng];
    }
    return null;
  }

  function isGeoPair(a, b) {
    return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180;
  }

  function getInitialCenter() {
    if (Array.isArray(M.center) && M.center.length >= 2) {
      const a = Number(M.center[0]), b = Number(M.center[1]);
      if (isGeoPair(a, b)) return [a, b];
    }
    if (M.center && typeof M.center === "object" && M.center.lat != null && M.center.lng != null) {
      const a = Number(M.center.lat), b = Number(M.center.lng);
      if (isGeoPair(a, b)) return [a, b];
    }
    const parsed = parseCoordsString(M.coords);
    if (parsed) return parsed;
    if (M.userPos && M.userPos.lat != null && M.userPos.lng != null) {
      const a = Number(M.userPos.lat), b = Number(M.userPos.lng);
      if (isGeoPair(a, b)) return [a, b];
    }
    if (Array.isArray(M.pins)) {
      for (const p of M.pins) {
        if (p && p.lat != null && p.lng != null) {
          const a = Number(p.lat), b = Number(p.lng);
          if (isGeoPair(a, b)) return [a, b];
        }
      }
    }
    return [48.8539, -87.2022];
  }

  const CENTER = getInitialCenter();
  const isBunkerMode = M.biome === "bunker" || M.mode === "bunker";
  const DEFAULT_ZOOM = numOr(M.zoom, M.biome === "urban" ? 15 : 13);

  function legacyXYToLatLng(x, y) {
    const spanLat = 0.045 * Math.pow(2, 13 - DEFAULT_ZOOM);
    const spanLng = spanLat / Math.max(0.25, Math.cos((CENTER[0] * Math.PI) / 180)) * 1.45;
    const lat = CENTER[0] + ((50 - numOr(y, 50)) / 100) * spanLat;
    const lng = CENTER[1] + ((numOr(x, 50) - 50) / 100) * spanLng;
    return [lat, lng];
  }

  function resolvePoint(obj) {
    if (!obj) return null;
    if (Array.isArray(obj) && obj.length >= 2) {
      const a = Number(obj[0]), b = Number(obj[1]);
      if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
      const looksGeo = (b < 0 || a < 0 || M.coordSystem === "geo" || (Math.abs(a - CENTER[0]) < 10 && Math.abs(b - CENTER[1]) < 10));
      if (looksGeo && isGeoPair(a, b)) return [a, b];
      return legacyXYToLatLng(a, b);
    }
    if (typeof obj === "object") {
      if (obj.lat != null && obj.lng != null) {
        const a = Number(obj.lat), b = Number(obj.lng);
        if (isGeoPair(a, b)) return [a, b];
      }
      if (obj.x != null || obj.y != null) {
        return legacyXYToLatLng(obj.x, obj.y);
      }
    }
    return null;
  }

  function haversineKm(ll1, ll2) {
    if (!ll1 || !ll2) return null;
    const R = 6371;
    const dLat = ((ll2[0] - ll1[0]) * Math.PI) / 180;
    const dLng = ((ll2[1] - ll1[1]) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos((ll1[0] * Math.PI) / 180) * Math.cos((ll2[0] * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function compassBearing(ll1, ll2) {
    if (!ll1 || !ll2) return "";
    const lat1 = (ll1[0] * Math.PI) / 180;
    const lat2 = (ll2[0] * Math.PI) / 180;
    const dLng = ((ll2[1] - ll1[1]) * Math.PI) / 180;
    const y = Math.sin(dLng) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    const deg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
    const dirs = ["Bắc", "Đông Bắc", "Đông", "Đông Nam", "Nam", "Tây Nam", "Tây", "Tây Bắc"];
    return dirs[Math.round(deg / 45) % 8];
  }

  function fmtDist(km) {
    if (km == null || !Number.isFinite(km)) return "";
    if (km < 0.05) return "Ngay tại đây";
    if (km < 1) return "Cách " + Math.round(km * 1000) + "m";
    return "Cách " + km.toFixed(1) + "km";
  }

  function fmtMeters(m) {
    if (!Number.isFinite(m) || m < 1) return "";
    if (m < 1000) return Math.round(m) + "m";
    return (m / 1000).toFixed(1) + " km";
  }

  function fmtDuration(sec) {
    const mins = Math.max(1, Math.round(sec / 60));
    if (mins < 60) return mins + " phút";
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? `${h}g ${m}p` : `${h} giờ`;
  }

  function pinDisplayName(p) {
    const raw = String((p && p.name) ?? "").trim();
    return raw || "???";
  }

  function translateStep(step, destName) {
    const mv = (step && step.maneuver) || {};
    const type = mv.type || "";
    const mod = mv.modifier || "";
    const road = (step && step.name ? String(step.name).trim() : "") || (step && step.ref ? String(step.ref).trim() : "");
    const dist = fmtMeters(step && step.distance ? step.distance : 0);

    const dirMap = {
      "left": "Rẽ trái",
      "slight left": "Chếch trái",
      "sharp left": "Rẽ ngoặt trái",
      "right": "Rẽ phải",
      "slight right": "Chếch phải",
      "sharp right": "Rẽ ngoặt phải",
      "uturn": "Quay đầu",
      "straight": "Đi thẳng"
    };

    if (type === "arrive") {
      return { text: `Đến ${destName}`, dist: "" };
    }
    if (type === "depart") {
      return { text: road ? `Xuất phát theo ${road}` : "Xuất phát theo tuyến đường chính", dist };
    }
    if (type === "roundabout" || type === "rotary") {
      const ex = mv.exit ? ` (lối ra thứ ${mv.exit})` : "";
      return { text: road ? `Qua vòng xoay${ex} vào ${road}` : `Qua vòng xoay${ex}`, dist };
    }
    if (type === "merge") {
      return { text: road ? `Nhập làn vào ${road}` : "Nhập làn chính", dist };
    }
    if (type === "on ramp" || type === "off ramp") {
      const act = type === "on ramp" ? "Lên lối dẫn vào" : "Rẽ xuống lối ra";
      return { text: road ? `${act} ${road}` : act, dist };
    }
    if (type === "fork") {
      const side = mod.includes("left") ? "nhánh trái" : (mod.includes("right") ? "nhánh phải" : "nhánh chính");
      return { text: road ? `Đi theo ${side} vào ${road}` : `Đi theo ${side}`, dist };
    }
    const verb = dirMap[mod] || "Tiếp tục";
    if (type === "new name" || type === "continue") {
      return { text: road ? `Đi thẳng tiếp theo ${road}` : "Đi thẳng tiếp", dist };
    }
    return { text: road ? `${verb} vào ${road}` : verb, dist };
  }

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
    #north-map-root{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;max-width:480px;margin:10px auto;color:#e5ece8;line-height:1.45}
    @keyframes nmPulse{0%{box-shadow:0 0 0 0 rgba(37,99,235,.75)}70%{box-shadow:0 0 0 14px rgba(37,99,235,0)}100%{box-shadow:0 0 0 0 rgba(37,99,235,0)}}
    .nm-shell{background:#121619;border:1px solid #283238;border-radius:16px;overflow:hidden;box-shadow:0 12px 30px rgba(0,0,0,.5)}
    .nm-head{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:8px 11px;background:#181e22;border-bottom:1px solid #283238;font-size:11px}
    .nm-brand{font-weight:700;letter-spacing:.3px;color:#d6e4dc;display:flex;align-items:center;gap:5px;white-space:nowrap;flex-shrink:0}
    .nm-sig{font-weight:600;color:${sig.color};font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .nm-toolbar{display:flex;gap:5px;padding:7px 10px;background:#141a1d;border-bottom:1px solid #242e33;flex-wrap:wrap;align-items:center}
    .nm-tbtn{border:1px solid #2d3940;background:#1b2328;color:#9fb0aa;border-radius:8px;padding:4px 8px;font-size:10.5px;font-weight:600;cursor:pointer;transition:all .15s;white-space:nowrap}
    .nm-tbtn.active{background:#2d5a43;border-color:#498f6b;color:#f0fdf4}
    .nm-tbtn.road.active{background:#1d4ed8;border-color:#60a5fa;color:#eff6ff}
    .nm-tbtn.arch.active{background:#52412b;border-color:#b48a4e;color:#fef3c7}
    .nm-tbtn.recenter{margin-left:auto;padding:4px 8px;color:#cbd5e1}
    .nm-view{position:relative;height:290px;background:${B.base};overflow:hidden;user-select:none}
    .nm-leaflet{position:absolute;inset:0;width:100%;height:100%;z-index:1;background:#0e1418}
    .nm-view.archive .nm-leaflet .leaflet-tile-pane{filter:grayscale(100%) contrast(1.24) sepia(28%) brightness(.92)}
    .nm-svg{position:absolute;inset:0;width:100%;height:100%;display:block;transition:filter .25s}
    .nm-view.archive .nm-svg{filter:grayscale(100%) contrast(1.22) sepia(26%) brightness(.92)}
    .nm-scan{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.16) 0,rgba(0,0,0,.16) 1px,transparent 1px,transparent 3px);opacity:0;z-index:410}
    .nm-view.archive .nm-scan{opacity:.45}
    .nm-hud-tl{position:absolute;top:8px;left:8px;background:rgba(12,16,18,.84);border:1px solid rgba(255,255,255,.16);border-radius:6px;padding:3px 7px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;color:#e2e8f0;backdrop-filter:blur(4px);z-index:420;pointer-events:none}
    .nm-hud-tr{position:absolute;top:8px;right:8px;background:rgba(12,16,18,.84);border:1px solid rgba(255,255,255,.16);border-radius:6px;padding:3px 7px;font-size:9.5px;font-weight:700;color:#cbd5e1;text-align:center;z-index:420;pointer-events:none;line-height:1.15}
    .nm-hud-bl{position:absolute;bottom:8px;left:8px;background:rgba(12,16,18,.84);border:1px solid rgba(255,255,255,.16);border-radius:6px;padding:2px 7px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;color:#cbd5e1;z-index:420;pointer-events:none}
    .nm-scale{display:inline-block;width:36px;height:4px;border-left:1.5px solid #e2e8f0;border-right:1.5px solid #e2e8f0;border-bottom:1.5px solid #e2e8f0;margin-right:5px;vertical-align:middle}
    .nm-arch-stamp{position:absolute;bottom:8px;right:8px;background:rgba(82,65,43,.92);border:1px solid #d4a359;color:#fef3c7;font-family:ui-monospace,monospace;font-size:10px;font-weight:700;padding:2px 7px;border-radius:5px;z-index:425;pointer-events:none}
    .nm-slabel{position:absolute;transform:translate(-50%,-50%);font-size:9.5px;font-weight:700;padding:1px 5px;border-radius:4px;pointer-events:none;white-space:nowrap;z-index:2}
    .nm-slabel.hwy{background:#fef3c7;color:#92400e;border:1px solid #d97706}
    .nm-slabel.road{background:rgba(255,255,255,.88);color:#334155;border:1px solid #cbd5e1}
    .nm-slabel.water{background:transparent;color:#3b82f6;font-style:italic;text-shadow:0 1px 2px rgba(255,255,255,.8)}
    .nm-view:not(.road) .nm-slabel.road{background:rgba(15,20,24,.78);color:#cbd5e1;border-color:rgba(255,255,255,.16)}
    .nm-view:not(.road) .nm-slabel.water{color:#7dd3fc;text-shadow:0 1px 3px rgba(0,0,0,.9)}
    .nm-user{width:14px;height:14px;border-radius:50%;background:#2563eb;border:2.5px solid #fff;animation:nmPulse 2s infinite;box-sizing:border-box}
    .nm-user.abs{position:absolute;transform:translate(-50%,-50%);z-index:5}
    .nm-user.drift{animation:none;box-shadow:0 0 0 16px rgba(251,146,60,.26);border-color:#fed7aa;background:#fb923c}
    .nm-pin-wrap{position:relative;display:flex;align-items:center;justify-content:center;width:28px;height:28px;cursor:pointer}
    .nm-pin-ico{font-size:17px;filter:drop-shadow(0 2px 4px rgba(0,0,0,.85));transition:transform .15s;line-height:1}
    .nm-pin-wrap.sel .nm-pin-ico{transform:scale(1.25)}
    .nm-pin-ring{position:absolute;width:28px;height:28px;border-radius:50%;border:2px solid #f59e0b;background:rgba(245,158,11,.16);display:none;box-sizing:border-box}
    .nm-pin-wrap.sel .nm-pin-ring{display:block}
    .nm-pin{position:absolute;transform:translate(-50%,-50%);cursor:pointer;z-index:6}
    .nm-svg-tip{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);max-width:88%;background:rgba(15,20,24,.94);border:1px solid #303d45;border-radius:10px;padding:7px 10px;font-size:11.5px;color:#e5ece8;z-index:422;box-shadow:0 8px 20px rgba(0,0,0,.5)}
    .nm-lost{position:absolute;inset:0;background:rgba(10,12,14,.86);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:16px;z-index:430;color:#fca5a5}
    .nm-body{padding:11px 12px}
    .nm-title{font-size:14px;font-weight:700;color:#f1f5f3;margin:0 0 3px}
    .nm-coords{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:#8fa39b;margin-bottom:8px}
    .nm-box{background:#182024;border:1px solid #263137;border-radius:10px;padding:8px 10px;margin-bottom:8px;font-size:12px;color:#d2ded8}
    .nm-box.warn{border-color:#5c3a28;background:#211915;color:#fed7aa}
    .nm-box.arch{border-color:#695232;background:#211c14;color:#fde68a}
    .nm-box-lbl{font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:#8fa39b;margin-bottom:3px}
    .nm-box.warn .nm-box-lbl{color:#fb923c}
    .nm-box.arch .nm-box-lbl{color:#fbbf24}
    .nm-rcard{background:#132030;border:1px solid #2563eb;border-radius:11px;padding:9px 10px;margin-bottom:9px;font-size:12px;color:#e0f2fe}
    .nm-rcard-top{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
    .nm-rcard-path{font-size:12px;font-weight:700;color:#f8fafc;line-height:1.35}
    .nm-rcard-stats{font-size:11.5px;color:#93c5fd;margin-top:4px;font-weight:600;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
    .nm-rcard-close{border:none;background:rgba(255,255,255,.12);color:#e2e8f0;border-radius:7px;padding:2px 7px;font-size:11px;cursor:pointer;flex-shrink:0}
    .nm-steps{margin-top:7px;border-top:1px solid rgba(147,197,253,.22);padding-top:6px}
    .nm-steps summary{cursor:pointer;font-size:11px;font-weight:600;color:#bfdbfe;user-select:none;list-style:none}
    .nm-steps summary::-webkit-details-marker{display:none}
    .nm-steps-list{margin:6px 0 0;padding:0;list-style:none;max-height:165px;overflow-y:auto;display:flex;flex-direction:column;gap:4px}
    .nm-steps-item{display:flex;justify-content:space-between;gap:8px;font-size:11px;color:#dbeafe;background:rgba(15,23,42,.55);padding:4px 7px;border-radius:6px}
    .nm-steps-dist{font-family:ui-monospace,monospace;font-size:10px;color:#93c5fd;white-space:nowrap;flex-shrink:0}
    .nm-pins{display:flex;flex-direction:column;gap:6px;margin-top:8px}
    .nm-pcard{background:#171e22;border:1px solid #253036;border-radius:10px;padding:7px 10px;cursor:pointer;transition:border-color .15s}
    .nm-pcard.sel{border-color:#f59e0b;background:#1e2426}
    .nm-phead{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12px;font-weight:700;color:#edf4f0}
    .nm-pdist{font-family:ui-monospace,monospace;font-size:10.5px;color:#8fa39b;font-weight:600;white-space:nowrap}
    .nm-pnote{font-size:11.5px;color:#9eb0a8;margin-top:2px}
    .nm-pactions{display:flex;justify-content:flex-end;margin-top:6px}
    .nm-proute-btn{border:1px solid #2563eb;background:rgba(37,99,235,.18);color:#bfdbfe;border-radius:7px;padding:3px 9px;font-size:10.5px;font-weight:600;cursor:pointer}
    .nm-proute-btn.active{border-color:#38bdf8;background:#1d4ed8;color:#fff}
    .nm-pop-title{font-weight:700;color:#f8fafc;font-size:12.5px;margin-bottom:2px}
    .nm-pop-meta{font-size:10.5px;color:#94a3b8;margin-bottom:3px}
    .nm-pop-note{font-size:11px;color:#cbd5e1;line-height:1.4;margin-bottom:4px}
    .nm-pop-ll{font-family:ui-monospace,monospace;font-size:9.5px;color:#64748b}
    .nm-pop-btn{margin-top:6px;width:100%;border:1px solid #3b82f6;background:#1d4ed8;color:#eff6ff;border-radius:7px;padding:4px 8px;font-size:11px;font-weight:600;cursor:pointer}
    .nm-pop-btn.clear{border-color:#475569;background:#1e293b;color:#cbd5e1}
    #north-map-root .leaflet-control-zoom{border:1px solid rgba(255,255,255,.16)!important;box-shadow:0 4px 12px rgba(0,0,0,.4)!important;margin-top:38px!important;margin-left:8px!important}
    #north-map-root .leaflet-control-zoom a{background:rgba(12,16,18,.84)!important;color:#e2e8f0!important;border-bottom:1px solid rgba(255,255,255,.12)!important;width:24px!important;height:24px!important;line-height:24px!important;font-size:14px!important}
    #north-map-root .leaflet-control-zoom a:hover{background:#243038!important}
    #north-map-root .leaflet-control-scale-line{background:rgba(12,16,18,.82)!important;color:#e2e8f0!important;border-color:#cbd5e1!important;font-family:ui-monospace,monospace!important;font-size:9.5px!important;padding:1px 5px!important}
    #north-map-root .leaflet-control-attribution{background:rgba(12,16,18,.65)!important;color:#94a3b8!important;font-size:8.5px!important;padding:0 4px!important}
    #north-map-root .leaflet-control-attribution a{color:#94a3b8!important}
    #north-map-root .leaflet-popup-content-wrapper{background:#151c20;color:#e5ece8;border:1px solid #303d45;border-radius:10px;font-size:11.5px;box-shadow:0 8px 24px rgba(0,0,0,.55)}
    #north-map-root .leaflet-popup-content{margin:9px 11px;min-width:140px;max-width:225px}
    #north-map-root .leaflet-popup-tip{background:#151c20}
    #north-map-root .leaflet-popup-close-button{color:#94a3b8!important;top:4px!important;right:5px!important}
    .nm-div-icon{background:transparent!important;border:none!important}
  `;
  root.innerHTML = "";
  root.appendChild(style);

  let layer = ["road", "satellite", "topo"].includes(M.mode)
    ? M.mode
    : (M.biome === "urban" ? "road" : "satellite");
  let isArchive = false;
  let selectedPin = -1;
  let routedPin = -1;
  let lastRouteBounds = null;
  let useRealMap = false;
  let lMap = null;
  let tileGroups = {};
  let activeTileGroup = null;
  let overlayGroup = null;
  let routeGroup = null;
  let pinMarkersLeaflet = [];
  let userLatLng = resolvePoint(M.userPos);
  const pins = Array.isArray(M.pins) ? M.pins : [];
  const pinLatLngs = pins.map((p) => resolvePoint(p));
  const hasArchive = Boolean(M.archiveYear && M.archiveNote);

  const shell = document.createElement("div");
  shell.className = "nm-shell";
  root.appendChild(shell);

  const roadBtnLabel = isBunkerMode ? "📐 Sơ đồ" : "🛣️ Bản đồ";
  shell.innerHTML = `
    <div class="nm-head">
      <div class="nm-brand" data-role="brand">🛰️ GOOGLE EARTH / TOPO</div>
      <div class="nm-sig">${sig.icon} ${esc(sig.label)}</div>
    </div>
    <div class="nm-toolbar" data-role="toolbar">
      <button class="nm-tbtn road" data-layer="road">${roadBtnLabel}</button>
      <button class="nm-tbtn" data-layer="satellite">🛰️ Vệ tinh</button>
      <button class="nm-tbtn" data-layer="topo">🗺️ Địa hình</button>
      ${hasArchive ? `<button class="nm-tbtn arch" data-archive="1">🕒 Ảnh ${esc(M.archiveYear)}</button>` : ""}
      ${!isBunkerMode ? `<button class="nm-tbtn recenter" data-recenter="1" title="Thu trọn lộ trình / trung tâm">🎯</button>` : ""}
    </div>
    <div class="nm-view" data-role="view">
      <div class="nm-leaflet" data-role="leaflet" style="display:none"></div>
      <div data-role="svgwrap" style="position:absolute;inset:0"></div>
      <div class="nm-scan"></div>
      <div class="nm-hud-tl" data-role="coordhud">${esc(M.coords || `${CENTER[0].toFixed(4)}°, ${CENTER[1].toFixed(4)}°`)}${M.elev ? ` • ${esc(M.elev)}` : ""}</div>
      <div class="nm-hud-tr">▲<br>N</div>
      <div class="nm-hud-bl" data-role="svgscale"><span class="nm-scale"></span>${esc(M.scale || "500m")}</div>
      <div class="nm-arch-stamp" data-role="archstamp" style="display:none">ARCHIVE • ${esc(M.archiveYear || "")}</div>
      <div class="nm-lost" data-role="lostoverlay" style="display:none">
        <div style="font-size:18px;margin-bottom:4px">🚫</div>
        <div style="font-weight:700;font-size:12.5px">KHÔNG THỂ ĐỊNH VỊ GPS</div>
        <div style="font-size:11px;color:#cbd5e1;margin-top:4px">${esc(M.signalText || "Dưới lòng đất hoặc vùng nhiễu từ nặng")}</div>
      </div>
    </div>
    <div class="nm-body">
      <div class="nm-title">${esc(M.title || "Bản đồ khu vực")}</div>
      <div class="nm-coords">${esc(M.date || "Dữ liệu bản đồ mới nhất")}</div>
      <div data-role="routecard" style="display:none"></div>
      ${M.trekInfo ? `<div class="nm-box"><div class="nm-box-lbl">🧭 Lộ trình & Địa hình</div>${esc(M.trekInfo)}</div>` : ""}
      <div data-role="notebox"></div>
      <div class="nm-pins" data-role="pinlist"></div>
    </div>
  `;

  const elBrand = shell.querySelector('[data-role="brand"]');
  const elView = shell.querySelector('[data-role="view"]');
  const elLeaflet = shell.querySelector('[data-role="leaflet"]');
  const elSvgWrap = shell.querySelector('[data-role="svgwrap"]');
  const elSvgScale = shell.querySelector('[data-role="svgscale"]');
  const elArchStamp = shell.querySelector('[data-role="archstamp"]');
  const elRouteCard = shell.querySelector('[data-role="routecard"]');
  const elLost = shell.querySelector('[data-role="lostoverlay"]');
  const elNoteBox = shell.querySelector('[data-role="notebox"]');
  const elPinList = shell.querySelector('[data-role="pinlist"]');

  function pinPopupHtml(p, i, pLL) {
    const name = pinDisplayName(p);
    const distText = p.dist || (userLatLng && pLL ? fmtDist(haversineKm(userLatLng, pLL)) : "");
    const meta = [p.type, distText].filter(Boolean).join(" • ");
    const canRoute = Boolean(userLatLng && pLL && !isBunkerMode && M.signal !== "lost");
    const isRouted = routedPin === i;
    return `
      <div class="nm-pop-title">${esc(p.icon || "📍")} ${esc(name)}</div>
      ${meta ? `<div class="nm-pop-meta">${esc(meta)}</div>` : ""}
      ${p.note ? `<div class="nm-pop-note">${esc(p.note)}</div>` : ""}
      ${pLL ? `<div class="nm-pop-ll">${pLL[0].toFixed(5)}°, ${pLL[1].toFixed(5)}°</div>` : ""}
      ${canRoute ? `<button class="nm-pop-btn ${isRouted ? "clear" : ""}" type="button" data-route-pin="${i}">${isRouted ? "✕ Ẩn đường đi" : "🧭 Chỉ đường từ vị trí bạn"}</button>` : ""}
    `;
  }

  function updateToolbarAndMeta() {
    const isRoad = layer === "road" && !isArchive;
    const showLost = M.signal === "lost" && !isArchive;

    elBrand.textContent = isBunkerMode
      ? "📐 SƠ ĐỒ HẦM NGẦM"
      : (isRoad ? "🗺️ GOOGLE MAPS" : "🛰️ GOOGLE EARTH / TOPO");

    elView.classList.toggle("road", isRoad);
    elView.classList.toggle("archive", isArchive);
    elArchStamp.style.display = isArchive ? "block" : "none";
    elLost.style.display = showLost ? "flex" : "none";

    shell.querySelectorAll("[data-layer]").forEach((btn) => {
      btn.classList.toggle("active", !isArchive && btn.dataset.layer === layer);
    });
    const archBtn = shell.querySelector("[data-archive]");
    if (archBtn) archBtn.classList.toggle("active", isArchive);

    elNoteBox.innerHTML = isArchive && hasArchive
      ? `<div class="nm-box arch"><div class="nm-box-lbl">🕒 Ảnh lưu trữ năm ${esc(M.archiveYear)}</div>${esc(M.archiveNote)}</div>`
      : (M.satNote ? `<div class="nm-box warn"><div class="nm-box-lbl">🛰️ Ghi nhận bản đồ</div>${esc(M.satNote)}</div>` : "");

    const canShowRouteBtns = Boolean(userLatLng && !isBunkerMode && M.signal !== "lost");
    elPinList.innerHTML = pins.map((p, i) => {
      const pLL = pinLatLngs[i];
      const distText = p.dist || (userLatLng && pLL ? fmtDist(haversineKm(userLatLng, pLL)) : "");
      const isRouted = routedPin === i;
      return `<div class="nm-pcard ${selectedPin === i ? "sel" : ""}" data-pin="${i}">
        <div class="nm-phead">
          <span>${esc(p.icon || "📍")} ${esc(pinDisplayName(p))} ${p.type ? `<span style="color:#8fa39b;font-weight:500">• ${esc(p.type)}</span>` : ""}</span>
          ${distText ? `<span class="nm-pdist">${esc(distText)}</span>` : ""}
        </div>
        ${p.note ? `<div class="nm-pnote">${esc(p.note)}</div>` : ""}
        ${canShowRouteBtns && pLL ? `<div class="nm-pactions"><button class="nm-proute-btn ${isRouted ? "active" : ""}" type="button" data-route-pin="${i}">${isRouted ? "✓ Đang chỉ đường" : "🧭 Chỉ đường A → Z"}</button></div>` : ""}
      </div>`;
    }).join("");
  }

  function syncLeafletSelection() {
    pinMarkersLeaflet.forEach((m, i) => {
      if (!m) return;
      const el = m.getElement();
      if (el) {
        const w = el.querySelector(".nm-pin-wrap");
        if (w) w.classList.toggle("sel", selectedPin === i);
      }
      m.setZIndexOffset(selectedPin === i ? 650 : 300);
    });
  }

  function renderRouteCard(pinIdx, opts) {
    const p = pins[pinIdx];
    if (!p) {
      elRouteCard.style.display = "none";
      elRouteCard.innerHTML = "";
      return;
    }
    const startLbl = (M.userPos && M.userPos.label) ? M.userPos.label : "Vị trí hiện tại";
    const destLbl = pinDisplayName(p);
    const stepsHtml = Array.isArray(opts.steps) && opts.steps.length
      ? `<details class="nm-steps"><summary>📋 Chi tiết lộ trình A → Z (${opts.steps.length} chặng) ▾</summary><ol class="nm-steps-list">${opts.steps.map((st, idx) => `<li class="nm-steps-item"><span>${idx + 1}. ${esc(st.text)}</span>${st.dist ? `<span class="nm-steps-dist">${esc(st.dist)}</span>` : ""}</li>`).join("")}</ol></details>`
      : "";
    elRouteCard.style.display = "block";
    elRouteCard.innerHTML = `
      <div class="nm-rcard">
        <div class="nm-rcard-top">
          <div class="nm-rcard-path">🔵 ${esc(startLbl)} → ${esc(p.icon || "📍")} ${esc(destLbl)}</div>
          <button class="nm-rcard-close" type="button" data-clear-route="1" title="Ẩn chỉ đường">✕</button>
        </div>
        <div class="nm-rcard-stats">${opts.statsHtml}</div>
        ${stepsHtml}
      </div>
    `;
  }

  function clearRoadRoute() {
    routedPin = -1;
    lastRouteBounds = null;
    if (routeGroup) routeGroup.clearLayers();
    elRouteCard.style.display = "none";
    elRouteCard.innerHTML = "";
    updateToolbarAndMeta();
    pinMarkersLeaflet.forEach((m, i) => {
      if (m && pins[i]) m.setPopupContent(pinPopupHtml(pins[i], i, pinLatLngs[i]));
    });
  }

  function pickAutoRoutePin() {
    if (isBunkerMode || M.signal === "lost" || isArchive || !userLatLng || !pins.length) return -1;
    if (M.autoRoute === undefined || M.autoRoute === null || M.autoRoute === false) return -1;

    if (typeof M.autoRoute === "number" && pinLatLngs[M.autoRoute]) {
      return M.autoRoute;
    }
    if (typeof M.autoRoute === "string" && M.autoRoute.trim()) {
      const needle = M.autoRoute.trim().toLowerCase();
      const idx = pins.findIndex((p, i) => pinLatLngs[i] && pinDisplayName(p).toLowerCase().includes(needle));
      if (idx >= 0) return idx;
    }

    if (M.autoRoute !== true) return -1;

    if (pins.length === 1 && pinLatLngs[0]) {
      const d = haversineKm(userLatLng, pinLatLngs[0]) || 0;
      return (M.autoRoute === true || d > 0.05) ? 0 : -1;
    }

    const titleLow = String(M.title || "").toLowerCase();
    let bestTitleIdx = -1, bestTitleLen = 0;
    pins.forEach((p, i) => {
      if (!pinLatLngs[i]) return;
      const nm = pinDisplayName(p).toLowerCase();
      if (nm !== "???" && nm.length >= 3 && titleLow.includes(nm) && nm.length > bestTitleLen) {
        bestTitleLen = nm.length;
        bestTitleIdx = i;
      }
    });
    if (bestTitleIdx >= 0) return bestTitleIdx;

    const centerDist = haversineKm(userLatLng, CENTER) || 0;
    if (centerDist > 0.25) {
      let nearIdx = -1, nearD = Infinity;
      pins.forEach((_, i) => {
        if (!pinLatLngs[i]) return;
        const dFromUser = haversineKm(userLatLng, pinLatLngs[i]) || 0;
        const dFromCenter = haversineKm(CENTER, pinLatLngs[i]) || Infinity;
        if (dFromUser > 0.15 && dFromCenter < nearD) {
          nearD = dFromCenter;
          nearIdx = i;
        }
      });
      if (nearIdx >= 0) return nearIdx;
    }

    let farIdx = -1, farD = -1;
    pins.forEach((_, i) => {
      if (!pinLatLngs[i]) return;
      const d = haversineKm(userLatLng, pinLatLngs[i]) || 0;
      if (d > farD) {
        farD = d;
        farIdx = i;
      }
    });
    return farD > 0.1 ? farIdx : -1;
  }

  function fetchRealRoadRoute(pinIdx, forceOpen) {
    if (!lMap || !window.L || !routeGroup || !userLatLng || !pinLatLngs[pinIdx]) return;
    const L = window.L;
    const dest = pinLatLngs[pinIdx];

    if (!forceOpen && routedPin === pinIdx) {
      clearRoadRoute();
      return;
    }

    routedPin = pinIdx;
    selectedPin = pinIdx;
    routeGroup.clearLayers();
    updateToolbarAndMeta();
    syncLeafletSelection();
    renderRouteCard(pinIdx, { statsHtml: "<span>⏳ Đang dò tuyến đường thực tế A → Z...</span>", steps: [] });

    const url = `https://router.project-osrm.org/route/v1/driving/${userLatLng[1]},${userLatLng[0]};${dest[1]},${dest[0]}?overview=full&geometries=geojson&steps=true`;

    fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("HTTP " + res.status))))
      .then((data) => {
        if (routedPin !== pinIdx) return;
        const route = data && data.routes && data.routes[0];
        if (!route || !route.geometry || !Array.isArray(route.geometry.coordinates) || route.geometry.coordinates.length < 2) {
          throw new Error("No road route");
        }
        const latLngs = route.geometry.coordinates.map((c) => [c[1], c[0]]);
        const km = route.distance / 1000;
        const endPt = latLngs[latLngs.length - 1];
        const gapToPinKm = haversineKm(endPt, dest) || 0;

        L.polyline(latLngs, { color: "#ffffff", weight: 7.5, opacity: 0.9, lineCap: "round", lineJoin: "round" }).addTo(routeGroup);
        L.polyline(latLngs, { color: "#2563eb", weight: 4.5, opacity: 0.98, lineCap: "round", lineJoin: "round" }).addTo(routeGroup);

        if (gapToPinKm > 0.35) {
          L.polyline([endPt, dest], { color: "#f59e0b", weight: 3, opacity: 0.9, dashArray: "6,6" }).addTo(routeGroup);
        }

        const rawSteps = (route.legs && route.legs[0] && Array.isArray(route.legs[0].steps)) ? route.legs[0].steps : [];
        const destName = pinDisplayName(pins[pinIdx]);
        const steps = [];
        for (const s of rawSteps) {
          if (s.maneuver && s.maneuver.type !== "arrive" && (s.distance || 0) < 8) continue;
          steps.push(translateStep(s, destName));
        }

        const distStr = km < 1 ? `${Math.round(route.distance)}m` : `${km.toFixed(1)} km`;
        const durStr = fmtDuration(route.duration);
        const walkPart = km <= 10 ? `<span>• 🚶 ~${esc(fmtDuration((km / 4.8) * 3600))} đi bộ</span>` : "";
        const tailNote = gapToPinKm > 0.35 ? `<span>• 🥾 Hết đường xe cách ${gapToPinKm.toFixed(1)} km</span>` : "";

        renderRouteCard(pinIdx, {
          statsHtml: `<span>🚗 ${esc(distStr)} • ${esc(durStr)} lái xe</span>${walkPart}${tailNote}`,
          steps
        });

        lastRouteBounds = L.latLngBounds(latLngs.concat([userLatLng, dest]));
        lMap.fitBounds(lastRouteBounds, { padding: [44, 44], maxZoom: 16 });

        if (pinMarkersLeaflet[pinIdx]) {
          pinMarkersLeaflet[pinIdx].setPopupContent(pinPopupHtml(pins[pinIdx], pinIdx, dest));
          pinMarkersLeaflet[pinIdx].closePopup();
        }
      })
      .catch(() => {
        if (routedPin !== pinIdx) return;
        const km = haversineKm(userLatLng, dest) || 0;
        const dir = compassBearing(userLatLng, dest);
        L.polyline([userLatLng, dest], { color: "#38bdf8", weight: 3.5, opacity: 0.9, dashArray: "7,7" }).addTo(routeGroup);
        const distStr = km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)} km`;
        renderRouteCard(pinIdx, {
          statsHtml: `<span>🧭 Tuyến đường thẳng: ${esc(distStr)}${dir ? ` • Hướng ${esc(dir)}` : ""}</span><span>• 🚶 ~${esc(fmtDuration((km / 4.5) * 3600))}</span>`,
          steps: []
        });
        lastRouteBounds = L.latLngBounds([userLatLng, dest]);
        lMap.fitBounds(lastRouteBounds, { padding: [44, 44], maxZoom: 16 });
        if (pinMarkersLeaflet[pinIdx]) {
          pinMarkersLeaflet[pinIdx].setPopupContent(pinPopupHtml(pins[pinIdx], pinIdx, dest));
        }
      });
  }

  function geoToPctXY(ll) {
    if (!ll) return [50, 50];
    const spanLat = 0.045 * Math.pow(2, 13 - DEFAULT_ZOOM);
    const spanLng = spanLat / Math.max(0.25, Math.cos((CENTER[0] * Math.PI) / 180)) * 1.45;
    const x = 50 + ((ll[1] - CENTER[1]) / spanLng) * 100;
    const y = 50 - ((ll[0] - CENTER[0]) / spanLat) * 100;
    return [Math.max(4, Math.min(96, x)), Math.max(6, Math.min(94, y))];
  }

  function resolvePctXY(obj) {
    if (!obj) return [50, 50];
    if (Array.isArray(obj) && obj.length >= 2) {
      const a = Number(obj[0]), b = Number(obj[1]);
      const looksGeo = (b < 0 || a < 0 || M.coordSystem === "geo" || (Math.abs(a - CENTER[0]) < 10 && Math.abs(b - CENTER[1]) < 10));
      if (looksGeo && isGeoPair(a, b)) return geoToPctXY([a, b]);
      return [numOr(a, 50), numOr(b, 50)];
    }
    if (typeof obj === "object") {
      if (obj.x != null || obj.y != null) return [numOr(obj.x, 50), numOr(obj.y, 50)];
      if (obj.lat != null && obj.lng != null) return geoToPctXY([Number(obj.lat), Number(obj.lng)]);
    }
    return [50, 50];
  }

  function renderSvgFallback() {
    elLeaflet.style.display = "none";
    elSvgWrap.style.display = "block";
    elSvgScale.style.display = "block";

    const isRoad = layer === "road" && !isArchive;
    const isTopo = layer === "topo" && !isArchive;
    const showLost = M.signal === "lost" && !isArchive;
    let bgLayer = "";

    if (isBunkerMode && !isArchive) {
      bgLayer = `
        <rect width="460" height="290" fill="${isRoad ? "#141b24" : "#0f1215"}"/>
        <g stroke="${isRoad ? "rgba(96,165,250,.18)" : "rgba(220,160,90,.16)"}" stroke-width="1" fill="none">
          ${Array.from({ length: 15 }, (_, i) => `<line x1="${i * 32}" y1="0" x2="${i * 32}" y2="290"/>`).join("")}
          ${Array.from({ length: 10 }, (_, i) => `<line x1="0" y1="${i * 32}" x2="460" y2="${i * 32}"/>`).join("")}
        </g>
        <g stroke="${isRoad ? "#60a5fa" : "#525d69"}" stroke-width="2" fill="${isRoad ? "#1b2635" : "#171b20"}">
          <rect x="52" y="38" width="128" height="72" rx="2"/>
          <rect x="180" y="62" width="118" height="26"/>
          <rect x="298" y="32" width="110" height="96" rx="2"/>
          <rect x="212" y="88" width="32" height="142"/>
          <rect x="138" y="182" width="184" height="58" rx="2"/>
        </g>`;
    } else if (isRoad) {
      if (M.biome === "urban") {
        bgLayer = `
          <rect width="460" height="290" fill="#eaedf0"/>
          <rect x="24" y="22" width="96" height="64" rx="6" fill="#d3e9d4"/>
          <rect x="328" y="172" width="106" height="84" rx="8" fill="#d3e9d4"/>
          <path d="M-10,252 Q125,232 235,260 T470,242 L470,295 L-10,295 Z" fill="#b7daf5"/>
          <g fill="#dfe4e8">
            <rect x="140" y="28" width="52" height="35" rx="2"/><rect x="205" y="28" width="60" height="35" rx="2"/>
            <rect x="282" y="28" width="68" height="44" rx="2"/><rect x="140" y="84" width="68" height="42" rx="2"/>
            <rect x="228" y="84" width="56" height="42" rx="2"/><rect x="40" y="118" width="78" height="40" rx="2"/>
            <rect x="140" y="148" width="60" height="50" rx="2"/><rect x="224" y="148" width="84" height="44" rx="2"/>
          </g>
          <g stroke="#ffffff" stroke-width="5.5" fill="none">
            <line x1="0" y1="72" x2="460" y2="72"/><line x1="0" y1="136" x2="460" y2="136"/>
            <line x1="0" y1="212" x2="460" y2="212"/><line x1="128" y1="0" x2="128" y2="290"/>
            <line x1="216" y1="0" x2="216" y2="290"/><line x1="315" y1="0" x2="315" y2="290"/>
          </g>
          <path d="M-10,176 C110,168 220,145 470,106" fill="none" stroke="#d97706" stroke-width="8.5"/>
          <path d="M-10,176 C110,168 220,145 470,106" fill="none" stroke="#fde68a" stroke-width="5.8"/>`;
      } else {
        const land = M.biome === "winter" ? "#e8eef2" : "#e6ece4";
        const woods = M.biome === "winter" ? "#d5e0e8" : "#cde3cb";
        bgLayer = `
          <rect width="460" height="290" fill="${land}"/>
          <path d="M-10,290 L-10,172 Q86,152 150,198 T316,184 T470,215 L470,290 Z" fill="${woods}"/>
          <path d="M190,-10 Q248,68 334,58 T470,134 L470,-10 Z" fill="${woods}"/>
          <path d="M-10,148 C82,132 132,176 212,146 C294,116 362,200 470,178 L470,202 C360,220 290,140 212,168 C130,196 78,154 -10,168 Z" fill="#b7daf5"/>
          <path d="M-10,262 C86,238 156,226 248,200 C340,172 398,146 470,136" fill="none" stroke="#d97706" stroke-width="7"/>
          <path d="M-10,262 C86,238 156,226 248,200 C340,172 398,146 470,136" fill="none" stroke="#fde68a" stroke-width="4.5"/>`;
      }
    } else if (isTopo) {
      bgLayer = `
        <rect width="460" height="290" fill="#18201b"/>
        <g stroke="rgba(165,190,155,.12)" stroke-width="1">
          ${Array.from({ length: 12 }, (_, i) => `<line x1="${i * 44}" y1="0" x2="${i * 44}" y2="290"/>`).join("")}
          ${Array.from({ length: 8 }, (_, i) => `<line x1="0" y1="${i * 44}" x2="460" y2="${i * 44}"/>`).join("")}
        </g>
        <g fill="none" stroke="#536b52" stroke-width="1.2" opacity=".82">
          <ellipse cx="334" cy="95" rx="124" ry="72"/><ellipse cx="334" cy="95" rx="92" ry="50"/>
          <ellipse cx="334" cy="95" rx="60" ry="32"/><ellipse cx="334" cy="95" rx="28" ry="15"/>
          <ellipse cx="110" cy="215" rx="110" ry="60"/><ellipse cx="110" cy="215" rx="74" ry="40"/>
        </g>`;
    } else {
      bgLayer = `
        <rect width="460" height="290" fill="${B.base}"/>
        <path d="M-10,290 L-10,180 Q80,156 144,202 T304,192 T470,220 L470,290 Z" fill="${B.patch1}" opacity=".85"/>
        <path d="M208,-10 Q254,64 328,56 T470,122 L470,-10 Z" fill="${B.patch2}" opacity=".85"/>
        <path d="M-10,148 C80,132 130,174 210,146 C294,116 362,198 470,178 L470,198 C360,216 290,138 212,165 C128,194 78,152 -10,165 Z" fill="${B.water}" opacity=".9"/>
        <g stroke="${B.grid}" stroke-width="1">
          ${Array.from({ length: 12 }, (_, i) => `<line x1="${i * 44}" y1="0" x2="${i * 44}" y2="290"/>`).join("")}
          ${Array.from({ length: 8 }, (_, i) => `<line x1="0" y1="${i * 44}" x2="460" y2="${i * 44}"/>`).join("")}
        </g>`;
    }

    let anomLayer = "";
    const A = M.anomaly;
    if (A && A.type && A.type !== "none") {
      const aXY = resolvePctXY(A);
      const ax = aXY[0] * 4.6;
      const ay = aXY[1] * 2.9;
      const ar = numOr(A.r, 14);
      const fade = isArchive ? 'opacity=".38" stroke-dasharray="3,3"' : "";
      const strokeMain = isRoad ? "#b91c1c" : "#e2e8f0";
      if (A.type === "circle") {
        anomLayer = `<g ${fade}>
          <circle cx="${ax}" cy="${ay}" r="${ar}" fill="${isRoad ? "rgba(185,28,28,.12)" : "rgba(226,232,228,.22)"}" stroke="${strokeMain}" stroke-width="1.6"/>
          <circle cx="${ax}" cy="${ay}" r="${Math.max(3, ar * 0.45)}" fill="none" stroke="#f59e0b" stroke-width="1" stroke-dasharray="2,2"/>
        </g>`;
      } else if (A.type === "square") {
        anomLayer = `<g ${fade}><rect x="${ax - ar}" y="${ay - ar * 0.75}" width="${ar * 2}" height="${ar * 1.5}" fill="${isRoad ? "rgba(100,116,139,.25)" : "rgba(203,213,225,.22)"}" stroke="${strokeMain}" stroke-width="1.6"/></g>`;
      } else if (A.type === "shaft") {
        anomLayer = `<g ${fade}><rect x="${ax - ar}" y="${ay - ar}" width="${ar * 2}" height="${ar * 2}" fill="#070809" stroke="#f87171" stroke-width="1.6"/><line x1="${ax - ar}" y1="${ay - ar}" x2="${ax + ar}" y2="${ay + ar}" stroke="#f87171" stroke-width="1" opacity=".7"/><line x1="${ax + ar}" y1="${ay - ar}" x2="${ax - ar}" y2="${ay + ar}" stroke="#f87171" stroke-width="1" opacity=".7"/></g>`;
      } else if (A.type === "glitch") {
        anomLayer = `<g ${fade}><rect x="${ax - ar * 1.4}" y="${ay - ar}" width="${ar * 2.8}" height="${ar * 2}" fill="rgba(239,68,68,.18)" stroke="#ef4444" stroke-width="1.3" stroke-dasharray="4,3"/></g>`;
      }
    }

    const labels = Array.isArray(M.streetLabels) ? M.streetLabels : [];
    const labelHtml = !showLost
      ? labels.map((l) => {
          const lXY = resolvePctXY(l);
          return `<div class="nm-slabel ${esc(l.kind || "road")}" style="left:${lXY[0].toFixed(1)}%;top:${lXY[1].toFixed(1)}%">${esc(l.text)}</div>`;
        }).join("")
      : "";
    const uXY = M.userPos ? resolvePctXY(M.userPos) : null;
    const userDot = !showLost && !isArchive && uXY
      ? `<div class="nm-user abs ${M.signal === "drift" ? "drift" : ""}" style="left:${uXY[0].toFixed(1)}%;top:${uXY[1].toFixed(1)}%" title="${esc(M.userPos.label || "Bạn đang ở đây")}"></div>`
      : "";
    const pinMarkers = !showLost
      ? pins.map((p, i) => {
          const pXY = resolvePctXY(p);
          return `
          <div class="nm-pin" data-pin="${i}" style="left:${pXY[0].toFixed(1)}%;top:${pXY[1].toFixed(1)}%" title="${esc(pinDisplayName(p))}">
            <div class="nm-pin-wrap ${selectedPin === i ? "sel" : ""}"><div class="nm-pin-ring"></div><span class="nm-pin-ico">${esc(p.icon || "📍")}</span></div>
          </div>`;
        }).join("")
      : "";

    const selPinObj = !showLost && selectedPin >= 0 && pins[selectedPin] ? pins[selectedPin] : null;
    const svgTip = selPinObj
      ? `<div class="nm-svg-tip">
          <div class="nm-pop-title">${esc(selPinObj.icon || "📍")} ${esc(pinDisplayName(selPinObj))}</div>
          ${selPinObj.type || selPinObj.dist ? `<div class="nm-pop-meta">${esc([selPinObj.type, selPinObj.dist].filter(Boolean).join(" • "))}</div>` : ""}
          ${selPinObj.note ? `<div class="nm-pop-note">${esc(selPinObj.note)}</div>` : ""}
        </div>`
      : "";

    elSvgWrap.innerHTML = `<svg class="nm-svg" viewBox="0 0 460 290" preserveAspectRatio="xMidYMid slice">${bgLayer}${anomLayer}</svg>${labelHtml}${userDot}${pinMarkers}${svgTip}`;
  }

  function applyLeafletLayer() {
    if (!lMap || !window.L) return;
    if (activeTileGroup) lMap.removeLayer(activeTileGroup);
    const key = isArchive ? "archive" : layer;
    activeTileGroup = tileGroups[key] || tileGroups.satellite;
    activeTileGroup.addTo(lMap);
    drawLeafletOverlays();
  }

  function drawLeafletOverlays() {
    if (!lMap || !window.L || !overlayGroup) return;
    const L = window.L;
    overlayGroup.clearLayers();
    pinMarkersLeaflet = [];
    const isRoad = layer === "road" && !isArchive;

    const A = M.anomaly;
    if (A && A.type && A.type !== "none") {
      const aLL = resolvePoint(A);
      if (aLL) {
        const radiusM = numOr(A.radiusM, numOr(A.r, 12) * 4);
        const dash = isArchive ? "4,4" : null;
        const op = isArchive ? 0.45 : 0.85;
        if (A.type === "circle") {
          L.circle(aLL, { radius: radiusM, color: isRoad ? "#dc2626" : "#f8fafc", weight: 2, dashArray: dash, fillColor: "#f59e0b", fillOpacity: 0.16, opacity: op }).addTo(overlayGroup);
        } else {
          const dLat = radiusM / 111320;
          const dLng = radiusM / (111320 * Math.max(0.2, Math.cos((aLL[0] * Math.PI) / 180)));
          const color = A.type === "square" ? (isRoad ? "#475569" : "#e2e8f0") : "#ef4444";
          L.rectangle([[aLL[0] - dLat, aLL[1] - dLng], [aLL[0] + dLat, aLL[1] + dLng]], {
            color, weight: 2, dashArray: A.type === "glitch" ? "5,4" : dash,
            fillColor: A.type === "shaft" ? "#050708" : color,
            fillOpacity: A.type === "shaft" ? 0.72 : 0.22, opacity: op
          }).addTo(overlayGroup);
        }
      }
    }

    if (userLatLng && !isArchive && M.signal !== "lost") {
      const uIcon = L.divIcon({
        className: "nm-div-icon",
        html: `<div class="nm-user ${M.signal === "drift" ? "drift" : ""}" title="${esc((M.userPos && M.userPos.label) || "Bạn đang ở đây")}"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      });
      L.marker(userLatLng, { icon: uIcon, zIndexOffset: 500 })
        .bindPopup(`<div class="nm-pop-title">${esc((M.userPos && M.userPos.label) || "Vị trí hiện tại")}</div><div class="nm-pop-ll">${userLatLng[0].toFixed(5)}°, ${userLatLng[1].toFixed(5)}°</div>`)
        .addTo(overlayGroup);
    }

    pins.forEach((p, i) => {
      const pLL = pinLatLngs[i];
      if (!pLL) return;
      const pIcon = L.divIcon({
        className: "nm-div-icon",
        html: `<div class="nm-pin-wrap ${selectedPin === i ? "sel" : ""}"><div class="nm-pin-ring"></div><span class="nm-pin-ico">${esc(p.icon || "📍")}</span></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });
      const marker = L.marker(pLL, { icon: pIcon, zIndexOffset: selectedPin === i ? 650 : 300 })
        .bindPopup(pinPopupHtml(p, i, pLL), { offset: [0, -8] })
        .addTo(overlayGroup);

      marker.on("click", () => {
        selectedPin = i;
        updateToolbarAndMeta();
        syncLeafletSelection();
      });
      pinMarkersLeaflet[i] = marker;
    });
  }

  function fitAllOrCenter() {
    if (!lMap || !window.L) return;
    const L = window.L;
    if (lastRouteBounds) {
      lMap.fitBounds(lastRouteBounds, { padding: [44, 44], maxZoom: 16, animate: true });
      return;
    }
    const allPts = [];
    if (userLatLng) allPts.push(userLatLng);
    pinLatLngs.forEach((p) => { if (p) allPts.push(p); });
    if (allPts.length >= 2 && !M.lockZoom) {
      lMap.fitBounds(L.latLngBounds(allPts), { padding: [44, 44], maxZoom: M.biome === "urban" ? 16 : 14, animate: true });
    } else {
      lMap.setView(CENTER || userLatLng, DEFAULT_ZOOM, { animate: true });
    }
  }

  function initLeaflet() {
    const L = window.L;
    if (!L) { renderSvgFallback(); return; }
    useRealMap = true;
    elSvgWrap.style.display = "none";
    elSvgScale.style.display = "none";
    elLeaflet.style.display = "block";

    lMap = L.map(elLeaflet, {
      center: CENTER || userLatLng,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
      attributionControl: true
    });

    L.control.scale({ metric: true, imperial: false, position: "bottomleft" }).addTo(lMap);

    const roadTile = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
      maxNativeZoom: 18,
      maxZoom: 19,
      attribution: "Tiles &copy; Esri"
    });
    let roadFallbackAdded = false;
    roadTile.on("tileerror", () => {
      if (!roadFallbackAdded && tileGroups.road) {
        roadFallbackAdded = true;
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OSM" }).addTo(tileGroups.road);
      }
    });
    tileGroups.road = L.layerGroup([roadTile]);

    const satImg = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      maxNativeZoom: 17,
      maxZoom: 19,
      attribution: "Tiles &copy; Esri"
    });
    const satRoads = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}", {
      maxNativeZoom: 17,
      maxZoom: 19,
      opacity: 0.78
    });
    const satLabels = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", {
      maxNativeZoom: 17,
      maxZoom: 19,
      opacity: 0.92
    });
    tileGroups.satellite = L.layerGroup([satImg, satRoads, satLabels]);

    const archImg = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      maxNativeZoom: 17,
      maxZoom: 19,
      attribution: "Archive Aerial"
    });
    tileGroups.archive = L.layerGroup([archImg]);

    const topoImg = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}", {
      maxNativeZoom: 18,
      maxZoom: 19,
      attribution: "Tiles &copy; Esri Topo"
    });
    tileGroups.topo = L.layerGroup([topoImg]);

    routeGroup = L.layerGroup().addTo(lMap);
    overlayGroup = L.layerGroup().addTo(lMap);
    applyLeafletLayer();

    const allPts = [];
    if (userLatLng) allPts.push(userLatLng);
    pinLatLngs.forEach((p) => { if (p) allPts.push(p); });
    if (allPts.length >= 2 && !M.lockZoom) {
      lMap.fitBounds(L.latLngBounds(allPts), { padding: [44, 44], maxZoom: M.biome === "urban" ? 16 : 14 });
    }

    const autoIdx = pickAutoRoutePin();
    if (autoIdx >= 0) {
      fetchRealRoadRoute(autoIdx, true);
    }

    setTimeout(() => { if (lMap) lMap.invalidateSize(); }, 180);
  }

  function loadLeafletAndStart() {
    updateToolbarAndMeta();
    if (isBunkerMode) {
      renderSvgFallback();
      return;
    }
    if (window.L) {
      initLeaflet();
      return;
    }
    if (!document.getElementById("nm-leaflet-css")) {
      const link = document.createElement("link");
      link.id = "nm-leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }
    let settled = false;
    const fallbackTimer = setTimeout(() => {
      if (!settled) { settled = true; renderSvgFallback(); }
    }, 4500);

    const sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js";
    sc.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(fallbackTimer);
      initLeaflet();
    };
    sc.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(fallbackTimer);
      renderSvgFallback();
    };
    document.head.appendChild(sc);
  }

  shell.addEventListener("click", (e) => {
    const cr = e.target.closest("[data-clear-route]");
    if (cr) {
      e.stopPropagation();
      clearRoadRoute();
      return;
    }
    const rb = e.target.closest("[data-route-pin]");
    if (rb) {
      e.stopPropagation();
      fetchRealRoadRoute(Number(rb.dataset.routePin), false);
      return;
    }
    const lb = e.target.closest("[data-layer]");
    if (lb) {
      isArchive = false;
      layer = lb.dataset.layer;
      updateToolbarAndMeta();
      if (useRealMap) applyLeafletLayer(); else renderSvgFallback();
      return;
    }
    const ab = e.target.closest("[data-archive]");
    if (ab) {
      isArchive = !isArchive;
      updateToolbarAndMeta();
      if (useRealMap) applyLeafletLayer(); else renderSvgFallback();
      return;
    }
    const rc = e.target.closest("[data-recenter]");
    if (rc && useRealMap && lMap) {
      fitAllOrCenter();
      return;
    }
    const pb = e.target.closest("[data-pin]");
    if (pb) {
      const idx = Number(pb.dataset.pin);
      selectedPin = selectedPin === idx ? -1 : idx;
      updateToolbarAndMeta();
      if (useRealMap) {
        syncLeafletSelection();
        if (selectedPin >= 0 && pinLatLngs[idx] && lMap) {
          lMap.panTo(pinLatLngs[idx], { animate: true });
          if (pinMarkersLeaflet[idx]) pinMarkersLeaflet[idx].openPopup();
        } else if (lMap) {
          lMap.closePopup();
        }
      } else {
        renderSvgFallback();
      }
    }
  });

  loadLeafletAndStart();
})();
