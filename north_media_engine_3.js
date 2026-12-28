(function () {
  const D = window.NORTH_MEDIA;
  const root = document.getElementById("north-media-root");
  if (!D || !root) return;

  const esc = (v) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const parseCount = (v) => {
    if (typeof v === "number" && Number.isFinite(v)) return Math.round(v);
    const s = String(v ?? "").trim().toLowerCase();
    const m = s.match(/^([0-9]+(?:[.,][0-9]+)?)\s*([knm])?$/i);
    if (m) {
      let num = parseFloat(m[1].replace(/,/g, ""));
      const unit = (m[2] || "").toLowerCase();
      if (unit === "k" || unit === "n") num *= 1000;
      if (unit === "m") num *= 1000000;
      return Math.round(num);
    }
    const cleaned = Number(s.replace(/[^0-9.-]/g, ""));
    return Number.isFinite(cleaned) ? Math.round(cleaned) : 0;
  };

  const fmtCount = (n) => {
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 10000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k";
    return n.toLocaleString("vi-VN");
  };

  // ================= SFX LIBRARY (19 Exact GitHub Files) =================
  const SFX_BASES = [
    "https://cdn.jsdelivr.net/gh/may-do-nhip-tim-mc/nosleep@main/sfx/",
    "https://cdn.jsdelivr.net/gh/may-do-nhip-tim-mc/nosleep@main/"
  ];
  const SFX_MAP = {
    wind_window:       "Windwindowhowling.mp3",
    wind_howl:         "Windhowl.mp3",
    wind_tunnel:       "Windy Tunnel.mp3",
    thunder:           "thundersound.mp3",
    steps_leaves:      "footsteps on leaves.mp3",
    steps_leaves_near: "footsteps on leaves far to near.mp3",
    steps_wood:        "Footstepwoodstairs.mp3",
    steps_iron:        "footstepironstairs.mp3",
    steps_hallway:     "smallfootstepsinhallway.mp3",
    steps_barefoot:    "barefootsteps.mp3",
    door_creak:        "doorcreaking.mp3",
    door_knock:        "slowdoorknock.mp3",
    clock_wind:        "rachet3times.mp3",
    tv_static:         "tv_noise.mp3",
    waves_shore:       "beachwaves.mp3",
    waves_seagulls:    "BeachWavesSeagulls.mp3",
    night_crickets:    "cricketnight.mp3",
    forest_birds:      "SweetBirdSound.mp3",
    owl_hoot:          ["OwlHootingNoise.mp3", "OwlHootingNoise2.mp3"],
    owl_hoot_2:        "OwlHootingNoise2.mp3"
  };
  const SFX_ALIASES = {
    steps_forest:   "steps_leaves",
    steps_approach: "steps_leaves_near",
    steps_stairs:   "steps_wood",
    wind_draft:     "wind_tunnel",
    knock_soft:     "door_knock",
    crickets:       "night_crickets",
    birds:          "forest_birds",
    owl:            "owl_hoot",
    owl2:           "owl_hoot_2",
    hallway:        "steps_hallway",
    barefoot:       "steps_barefoot",
    creak:          "door_creak",
    waves:          "waves_shore",
    lake_waves:     "waves_shore",
    seagulls:       "waves_seagulls",
    storm:          "thunder",
    thunderstorm:   "thunder",
    rachet:         "clock_wind",
    ratchet:        "clock_wind",
    rachet3times:   "clock_wind",
    clockwork:      "clock_wind",
    wind_up:        "clock_wind",
    day_cot:        "clock_wind",
    tv_noise:       "tv_static",
    radio_static:   "tv_static",
    signal_lost:    "tv_static"
  };
  // Per-file safety overrides (e.g. tv_noise.mp3 has an opening beep: never loop, cap volume at 0.68)
  const FILE_OVERRIDES = {
    "tv_noise.mp3": { noLoop: true, maxVol: 0.68 }
  };

  function resolveSfxFilename(key) {
    if (!key) return "";
    const raw = String(key).trim();
    if (!raw) return "";
    const low = raw.toLowerCase();
    const entry = SFX_MAP[low] || (SFX_ALIASES[low] ? SFX_MAP[SFX_ALIASES[low]] : null);
    if (Array.isArray(entry)) {
      return entry[Math.floor(Math.random() * entry.length)] || "";
    }
    if (entry) return entry;
    // Strict whitelist guard: reject unmapped invented keys unless explicitly passing a direct .mp3 filename
    return raw.toLowerCase().endsWith(".mp3") ? raw : "";
  }

  // Normalize single sfx, shorthand (sfx + bgSfx), or explicit layers[] into up to 3 clean tracks
  // Calibrated audible volume levels: bg far=0.52, mid=0.62, near=0.72 | fg near=0.95, mid=0.78, far=0.58
  function normalizeLayers(spec) {
    if (!spec) return [];
    const out = [];
    if (Array.isArray(spec.layers) && spec.layers.length) {
      spec.layers.slice(0, 3).forEach((item, idx) => {
        if (!item) return;
        if (typeof item === "string") {
          const f = resolveSfxFilename(item);
          if (f) out.push({ key: item, file: f, role: idx === 0 ? "fg" : "bg", dist: idx === 0 ? "near" : "far", vol: idx === 0 ? 0.95 : 0.52, delay: 0, loop: false });
          return;
        }
        const k = item.key || item.sfx || "";
        const f = resolveSfxFilename(k);
        if (!f) return;
        const role = item.role === "bg" || item.role === "ambient" ? "bg" : "fg";
        const dist = ["near", "mid", "far"].includes(item.dist) ? item.dist : (role === "bg" ? "far" : "near");
        const defaultVol = role === "bg"
          ? (dist === "far" ? 0.52 : dist === "mid" ? 0.62 : 0.72)
          : (dist === "far" ? 0.58 : dist === "mid" ? 0.78 : 0.95);
        out.push({
          key: k,
          file: f,
          role,
          dist,
          vol: Math.max(0.1, Math.min(1, Number(item.vol ?? defaultVol))),
          delay: Math.max(0, Math.min(8, Number(item.delay ?? 0))),
          loop: item.loop != null ? Boolean(item.loop) : (role === "bg")
        });
      });
      return out;
    }

    const bgKey = spec.bgSfx || spec.ambient || "";
    const fgKey = spec.sfx || "";
    const bgFile = resolveSfxFilename(bgKey);
    const fgFile = resolveSfxFilename(fgKey);

    if (bgFile) {
      const bgDist = ["near", "mid", "far"].includes(spec.bgDist) ? spec.bgDist : "far";
      const defBgVol = bgDist === "far" ? 0.52 : bgDist === "mid" ? 0.62 : 0.72;
      out.push({
        key: bgKey,
        file: bgFile,
        role: "bg",
        dist: bgDist,
        vol: Math.max(0.1, Math.min(1, Number(spec.bgVol ?? defBgVol))),
        delay: 0,
        loop: spec.bgLoop != null ? Boolean(spec.bgLoop) : true
      });
    }
    if (fgFile) {
      const fgDist = ["near", "mid", "far"].includes(spec.sfxDist || spec.dist) ? (spec.sfxDist || spec.dist) : "near";
      const defFgVol = fgDist === "far" ? 0.58 : fgDist === "mid" ? 0.78 : 0.95;
      const defaultDelay = bgFile ? 0.85 : 0;
      out.push({
        key: fgKey,
        file: fgFile,
        role: "fg",
        dist: fgDist,
        vol: Math.max(0.1, Math.min(1, Number(spec.vol ?? defFgVol))),
        delay: Math.max(0, Math.min(8, Number(spec.sfxDelay ?? spec.delay ?? defaultDelay))),
        loop: Boolean(spec.loop)
      });
    }
    return out.map((l) => {
      const ov = FILE_OVERRIDES[l.file];
      if (!ov) return l;
      return {
        ...l,
        loop: ov.noLoop ? false : l.loop,
        vol: ov.maxVol != null ? Math.min(l.vol, ov.maxVol) : l.vol
      };
    });
  }

  function makeSignature(layers) {
    return layers.map((l) => `${l.key}:${l.role}:${l.dist}`).join("|");
  }

  // ================= MULTI-LAYER AUDIO ENGINE (Safe Web Audio + HTML5 Fallback) =================
  let audioCtx = null;
  let activeSession = null;
  let playingSig = "";
  let sfxState = "idle"; // "idle" | "playing" | "blocked" | "error"
  let onSfxStateChange = null;
  let sessionSeq = 0;

  function ensureRunningAudioCtx() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      // Only route through Web Audio if context is actively running (prevents silent playback)
      return audioCtx.state === "running" ? audioCtx : null;
    } catch (_) {
      return null;
    }
  }

  function stopSfx() {
    if (activeSession) {
      const sess = activeSession;
      activeSession = null;
      sess.timers.forEach((t) => clearTimeout(t));
      if (sess.fadeTimer) clearInterval(sess.fadeTimer);
      sess.tracks.forEach((tr) => {
        if (tr.audio) {
          try {
            tr.audio.pause();
            tr.audio.currentTime = 0;
          } catch (_) {}
        }
        if (tr.source) { try { tr.source.disconnect(); } catch (_) {} }
        if (tr.filter) { try { tr.filter.disconnect(); } catch (_) {} }
        if (tr.gain)   { try { tr.gain.disconnect();   } catch (_) {} }
      });
    }
    playingSig = "";
    sfxState = "idle";
    if (onSfxStateChange) onSfxStateChange();
  }

  function fadeOutAndStop(sess, durationMs) {
    if (!activeSession || activeSession.id !== sess.id) return;
    const steps = 16;
    const stepMs = Math.max(30, Math.round(durationMs / steps));
    let step = 0;
    if (sess.fadeTimer) clearInterval(sess.fadeTimer);
    sess.fadeTimer = setInterval(() => {
      if (!activeSession || activeSession.id !== sess.id) {
        clearInterval(sess.fadeTimer);
        return;
      }
      step += 1;
      const ratio = Math.max(0, 1 - step / steps);
      sess.tracks.forEach((tr) => {
        if (tr.gain && audioCtx) {
          try {
            tr.gain.gain.setValueAtTime(tr.targetVol * ratio, audioCtx.currentTime);
          } catch (_) {}
        } else if (tr.audio) {
          try {
            tr.audio.volume = Math.max(0, Math.min(1, tr.targetVol * ratio));
          } catch (_) {}
        }
      });
      if (step >= steps) {
        clearInterval(sess.fadeTimer);
        if (activeSession && activeSession.id === sess.id) stopSfx();
      }
    }, stepMs);
  }

  function playLayers(layers, opts) {
    if (!Array.isArray(layers) || !layers.length) {
      sfxState = "error";
      playingSig = "";
      if (onSfxStateChange) onSfxStateChange();
      return;
    }
    stopSfx();

    const sig = makeSignature(layers);
    const keepLooping = Boolean(opts && opts.loopAll);
    const sess = {
      id: ++sessionSeq,
      sig,
      tracks: [],
      timers: [],
      fadeTimer: null,
      keepLooping,
      startedCount: 0,
      failedCount: 0,
      fgTotal: layers.filter((l) => l.role === "fg" && !l.loop).length,
      fgEnded: 0,
      hasBgLoop: layers.some((l) => l.role === "bg" && l.loop)
    };
    activeSession = sess;
    playingSig = sig;

    const checkFinish = (tr) => {
      if (!activeSession || activeSession.id !== sess.id) return;
      if (tr.role === "fg" && !tr.loop) {
        sess.fgEnded += 1;
        if (sess.fgEnded >= sess.fgTotal) {
          if (sess.hasBgLoop && !sess.keepLooping) {
            const tailTimer = setTimeout(() => fadeOutAndStop(sess, 1300), 1600);
            sess.timers.push(tailTimer);
          } else if (!sess.hasBgLoop && !sess.keepLooping) {
            stopSfx();
          }
        }
      } else if (sess.fgTotal === 0 && !tr.loop) {
        const anyRunning = sess.tracks.some((x) => x.audio && !x.audio.ended && !x.audio.paused);
        if (!anyRunning) stopSfx();
      }
    };

    layers.forEach((layer) => {
      const tr = {
        layer,
        role: layer.role,
        loop: layer.loop,
        targetVol: layer.vol,
        audio: null,
        source: null,
        filter: null,
        gain: null
      };
      sess.tracks.push(tr);

      const startTrack = () => {
        if (!activeSession || activeSession.id !== sess.id) return;
        let baseIdx = 0;
        let allowCors = true;

        const disconnectNodes = () => {
          if (tr.source) { try { tr.source.disconnect(); } catch (_) {} tr.source = null; }
          if (tr.filter) { try { tr.filter.disconnect(); } catch (_) {} tr.filter = null; }
          if (tr.gain)   { try { tr.gain.disconnect();   } catch (_) {} tr.gain = null; }
        };

        const tryLoad = () => {
          if (!activeSession || activeSession.id !== sess.id) return;
          if (baseIdx >= SFX_BASES.length) {
            sess.failedCount += 1;
            if (sess.failedCount >= layers.length) {
              sfxState = "error";
              playingSig = "";
              activeSession = null;
              if (onSfxStateChange) onSfxStateChange();
            }
            return;
          }

          const url = SFX_BASES[baseIdx] + encodeURIComponent(layer.file);
          const ctx = allowCors ? ensureRunningAudioCtx() : null;
          const needFilter = Boolean(ctx && (layer.dist === "far" || layer.dist === "mid" || layer.role === "bg"));

          const audio = new Audio();
          if (needFilter) audio.crossOrigin = "anonymous";
          audio.preload = "auto";
          audio.loop = layer.loop;
          audio.src = url;
          tr.audio = audio;

          let wiredWebAudio = false;
          if (needFilter && ctx) {
            try {
              const source = ctx.createMediaElementSource(audio);
              const gain = ctx.createGain();
              const now = ctx.currentTime;
              if (layer.role === "bg") {
                gain.gain.setValueAtTime(0.05, now);
                gain.gain.linearRampToValueAtTime(layer.vol, now + 0.4);
              } else {
                gain.gain.setValueAtTime(layer.vol, now);
              }

              if (layer.dist === "far" || layer.dist === "mid") {
                const filter = ctx.createBiquadFilter();
                filter.type = "lowpass";
                filter.frequency.setValueAtTime(layer.dist === "far" ? 2200 : 3600, now);
                filter.Q.setValueAtTime(0.65, now);
                source.connect(filter);
                filter.connect(gain);
                tr.filter = filter;
              } else {
                source.connect(gain);
              }
              gain.connect(ctx.destination);
              tr.source = source;
              tr.gain = gain;
              audio.volume = 1;
              wiredWebAudio = true;
            } catch (_) {
              disconnectNodes();
              wiredWebAudio = false;
            }
          }
          if (!wiredWebAudio) {
            audio.volume = Math.max(0.08, Math.min(1, layer.vol));
          }

          audio.addEventListener("ended", () => {
            if (!activeSession || activeSession.id !== sess.id || tr.audio !== audio) return;
            checkFinish(tr);
          });

          audio.addEventListener("error", () => {
            if (!activeSession || activeSession.id !== sess.id || tr.audio !== audio) return;
            disconnectNodes();
            if (needFilter && allowCors) {
              // Retry same URL cleanly without CORS/WebAudio first
              allowCors = false;
              tryLoad();
            } else {
              allowCors = true;
              baseIdx += 1;
              tryLoad();
            }
          });

          const p = audio.play();
          if (p && typeof p.then === "function") {
            p.then(() => {
              if (!activeSession || activeSession.id !== sess.id || tr.audio !== audio) return;
              sess.startedCount += 1;
              sfxState = "playing";
              if (onSfxStateChange) onSfxStateChange();
            }).catch((err) => {
              if (!activeSession || activeSession.id !== sess.id || tr.audio !== audio) return;
              if (err && (err.name === "NotAllowedError" || err.name === "AbortError")) {
                stopSfx();
                sfxState = "blocked";
                if (onSfxStateChange) onSfxStateChange();
              } else {
                disconnectNodes();
                if (needFilter && allowCors) {
                  allowCors = false;
                  tryLoad();
                } else {
                  allowCors = true;
                  baseIdx += 1;
                  tryLoad();
                }
              }
            });
          } else {
            sess.startedCount += 1;
            sfxState = "playing";
            if (onSfxStateChange) onSfxStateChange();
          }
        };

        tryLoad();
      };

      if (layer.delay > 0) {
        const tm = setTimeout(startTrack, Math.round(layer.delay * 1000));
        sess.timers.push(tm);
      } else {
        startTrack();
      }
    });
  }

  const style = document.createElement("style");
  style.textContent = `
    #north-media-root{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;max-width:470px;margin:10px auto;color:#e6eaee;line-height:1.5}
    .nm-wrap{background:#0f1215;border:1px solid #262d35;border-radius:16px;overflow:hidden;box-shadow:0 12px 30px rgba(0,0,0,.5)}
    .nm-top{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 13px;background:#161a1f;border-bottom:1px solid #262d35;font-size:11.5px}
    .nm-logo{font-weight:800;letter-spacing:.3px;display:flex;align-items:center;gap:6px}
    .nm-logo.rd{color:#ff6b3d}
    .nm-logo.yt{color:#f8fafc}
    .nm-yt-badge{background:#dc2626;color:#fff;font-size:10px;padding:1px 6px;border-radius:5px;font-weight:800}
    .nm-top-right{display:flex;align-items:center;gap:8px}
    .nm-acc{font-size:11px;color:#94a3b8;font-weight:600}
    .nm-mute{border:1px solid #2d3640;background:#1b2128;color:#cbd5e1;border-radius:999px;padding:2px 8px;font-size:10.5px;font-weight:600;cursor:pointer}
    .nm-mute.off{opacity:.65;color:#94a3b8}
    .nm-pad{padding:10px 11px}

    /* REDDIT */
    .rd-bar{display:flex;gap:6px;overflow-x:auto;padding-bottom:8px;margin-bottom:4px;scrollbar-width:none}
    .rd-bar::-webkit-scrollbar{display:none}
    .rd-pill{flex:0 0 auto;border:1px solid #2b333d;background:#181d23;color:#9aa7b4;border-radius:999px;padding:4px 10px;font-size:11px;font-weight:600;cursor:pointer}
    .rd-pill.active{background:#ff5722;border-color:#ff5722;color:#fff}
    .rd-card{background:#161b20;border:1px solid #262e38;border-radius:12px;padding:11px 12px;margin-bottom:9px}
    .rd-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11px;color:#8b98a5;margin-bottom:4px}
    .rd-sub{font-weight:700;color:#60a5fa}
    .rd-sub.nosleep{color:#f87171}
    .rd-sub.mystery{color:#38bdf8}
    .rd-sub.glitch{color:#c084fc}
    .rd-sub.life{color:#34d399}
    .rd-sub.fun{color:#fbbf24}
    .rd-flair{background:#232b34;color:#d6dee6;border:1px solid #323c48;padding:1px 6px;border-radius:6px;font-size:10px;font-weight:600}
    .rd-title{font-size:14px;font-weight:700;color:#f3f6f8;margin:2px 0 7px;line-height:1.38}
    .rd-body{font-size:12.5px;color:#ced7e0;white-space:pre-line;margin:0;line-height:1.58}
    .rd-body.clamped{display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden}
    .rd-more{margin-top:6px;border:none;background:none;color:#60a5fa;font-size:11.5px;font-weight:700;padding:0;cursor:pointer}
    .rd-acts{display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin-top:9px;padding-top:8px;border-top:1px solid #242c35}
    .rd-btn{border:1px solid #2d3640;background:#1c2229;color:#d6dee6;border-radius:999px;padding:4px 10px;font-size:11px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:4px}
    .rd-btn.up{background:#ea580c;border-color:#ea580c;color:#fff}
    .rd-cmts{display:none;margin-top:9px;padding-top:8px;border-top:1px dashed #2b343f}
    .rd-cmts.open{display:block}
    .rd-cmt{padding:6px 0 6px 9px;border-left:2px solid #2e3844;margin-bottom:6px;font-size:12px;color:#cfd8e0}
    .rd-cmt.removed{opacity:.6;font-style:italic;border-left-color:#ef4444;color:#fca5a5}
    .rd-rep{margin-top:5px;margin-left:8px;padding-left:8px;border-left:2px solid #ff6b3d;font-size:11.5px;color:#b8c4cf}
    .rd-empty{text-align:center;color:#8b98a5;font-size:12px;padding:20px 10px}

    /* YOUTUBE ADAPTIVE PLAYER + SUBTLE GLITCH */
    @keyframes ytGlitchJitter{
      0%,86%,100%{transform:translate(0,0) skewX(0deg);opacity:1}
      88%{transform:translate(-2px,0) skewX(-1.2deg);opacity:.92}
      90%{transform:translate(2px,.5px) skewX(.8deg);opacity:.98}
      92%{transform:translate(-1px,0) skewX(0deg);opacity:.86}
      94%{transform:translate(0,0);opacity:1}
    }
    @keyframes ytGlitchBar{
      0%,82%,100%{opacity:0;transform:translateY(-20%)}
      84%{opacity:.48;transform:translateY(28%)}
      86%{opacity:.15;transform:translateY(64%)}
      88%{opacity:.55;transform:translateY(42%) scaleY(1.8)}
      91%{opacity:0;transform:translateY(85%)}
    }
    @keyframes ytFlicker{
      0%,91%,100%{opacity:1}
      93%{opacity:.55}
      95%{opacity:.95}
      97%{opacity:.65}
    }
    @keyframes sfxWave{
      0%,100%{transform:scaleY(.35)}
      50%{transform:scaleY(1)}
    }
    .yt-stage{position:relative;background:linear-gradient(135deg,#131922 0%,#0b0f14 100%);min-height:215px;overflow:hidden;border-bottom:1px solid #242b33;display:flex;flex-direction:column;justify-content:space-between;gap:10px;padding:11px 12px}
    .yt-stage.doc{background:linear-gradient(135deg,#1a1714 0%,#0c0b0a 100%)}
    .yt-stage.raw{background:#07090b}
    .yt-stage.glitch{background:radial-gradient(circle at 50% 45%,#11161c 0%,#050608 78%);box-shadow:inset 0 0 28px rgba(0,0,0,.85)}
    .yt-grain{position:absolute;inset:0;pointer-events:none;opacity:0;z-index:1}
    .yt-stage.raw .yt-grain{opacity:1;background:repeating-linear-gradient(0deg,rgba(255,255,255,.03) 0,rgba(255,255,255,.03) 1px,transparent 1px,transparent 3px)}
    .yt-stage.glitch .yt-grain{opacity:1;background:repeating-linear-gradient(0deg,rgba(203,213,225,.06) 0,rgba(203,213,225,.06) 1px,transparent 1px,transparent 3px);animation:ytFlicker 3.6s steps(2,end) infinite}
    .yt-glitch-bar{display:none;position:absolute;left:0;right:0;top:0;height:14px;pointer-events:none;z-index:3;background:linear-gradient(90deg,rgba(56,189,248,.18),rgba(255,255,255,.22) 45%,rgba(244,63,94,.22) 75%,transparent);mix-blend-mode:screen}
    .yt-stage.glitch .yt-glitch-bar{display:block;animation:ytGlitchBar 4.2s steps(2,end) infinite}
    .yt-cam-top{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10.5px;color:#cbd5e1}
    .yt-rec{display:inline-flex;align-items:center;gap:5px;background:rgba(0,0,0,.58);padding:2px 7px;border-radius:4px;border:1px solid rgba(255,255,255,.12)}
    .yt-stage.glitch .yt-rec{text-shadow:-1px 0 rgba(244,63,94,.55),1px 0 rgba(56,189,248,.55);animation:ytFlicker 3.2s steps(2,end) infinite}
    .yt-dot{width:7px;height:7px;border-radius:50%;background:#ef4444;box-shadow:0 0 6px #ef4444}
    .yt-cat-tag{background:rgba(37,99,235,.26);border:1px solid rgba(96,165,250,.38);color:#bfdbfe;font-size:9.5px;font-weight:700;padding:2px 7px;border-radius:4px}
    .yt-frame-box{position:relative;z-index:2;background:rgba(10,13,16,.8);border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:10px 11px;backdrop-filter:blur(3px);margin:2px 0}
    .yt-stage.glitch .yt-frame-box{border-color:rgba(148,163,184,.28);background:rgba(8,10,13,.88);box-shadow:-1.5px 0 0 rgba(244,63,94,.24),1.5px 0 0 rgba(56,189,248,.24);animation:ytGlitchJitter 4.5s infinite}
    .yt-flabel{font-family:ui-monospace,monospace;font-size:10.5px;font-weight:700;color:#93c5fd;margin-bottom:4px}
    .yt-stage.glitch .yt-flabel{color:#e2e8f0;text-shadow:-1px 0 rgba(244,63,94,.55),1px 0 rgba(56,189,248,.55)}
    .yt-fvis{font-size:12.5px;color:#f1f5f9;margin:0;line-height:1.52;white-space:pre-line}
    .yt-stage.glitch .yt-fvis{text-shadow:-.5px 0 rgba(244,63,94,.22),.5px 0 rgba(56,189,248,.22)}
    .yt-faud{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;font-size:11.5px;color:#94a3b8;margin-top:7px;padding-top:6px;border-top:1px dashed rgba(255,255,255,.09);font-style:italic;line-height:1.45}
    .yt-sfx-btn{flex-shrink:0;font-style:normal;border:1px solid rgba(148,163,184,.32);background:rgba(15,23,42,.8);color:#e2e8f0;border-radius:999px;padding:2px 9px;font-size:10.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:4px}
    .yt-sfx-btn.on{border-color:#60a5fa;background:rgba(37,99,235,.32);color:#eff6ff}
    .yt-controls{position:relative;z-index:2;display:flex;flex-direction:column;gap:5px;padding-top:2px}
    .yt-bar{position:relative;height:5px;background:rgba(255,255,255,.18);border-radius:999px}
    .yt-bar-fill{height:100%;background:#ef4444;border-radius:999px;transition:width .2s}
    .yt-mark{position:absolute;top:50%;width:9px;height:9px;border-radius:50%;background:#93c5fd;border:1.5px solid #0f1215;transform:translate(-50%,-50%);cursor:pointer}
    .yt-time-row{display:flex;justify-content:space-between;gap:8px;font-family:ui-monospace,monospace;font-size:10px;color:#94a3b8}
    .yt-chips{display:flex;gap:5px;flex-wrap:wrap;padding:8px 11px;background:#13171c;border-bottom:1px solid #222931}
    .yt-chip{border:1px solid #2b3440;background:#1a2027;color:#cbd5e1;border-radius:6px;padding:4px 8px;font-family:ui-monospace,monospace;font-size:10.5px;font-weight:600;cursor:pointer;text-align:left}
    .yt-chip.active{background:#2563eb;border-color:#60a5fa;color:#fff}
    .yt-vtitle{font-size:14.5px;font-weight:700;color:#f8fafc;margin:0 0 4px}
    .yt-vmeta{font-size:11.5px;color:#94a3b8;margin-bottom:8px}
    .yt-chrow{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;background:#161b21;border:1px solid #252d36;border-radius:10px;margin-bottom:8px}
    .yt-chname{font-size:12.5px;font-weight:700;color:#f1f5f9}
    .yt-chsub{font-size:10.5px;color:#8b98a5}
    .yt-subbtn{border:none;background:#f1f5f9;color:#0f1215;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:700;cursor:pointer}
    .yt-subbtn.on{background:#28313b;color:#cbd5e1}
    .yt-desc{background:#151a20;border:1px solid #242c35;border-radius:10px;padding:8px 10px;font-size:12px;color:#cbd5e1;margin-bottom:10px}
    .yt-sec-lbl{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:#8b98a5;margin:8px 0 6px}
    .yt-cmt{background:#151a20;border:1px solid #232b34;border-radius:10px;padding:8px 10px;margin-bottom:7px;font-size:12px;color:#d6dee6}
    .yt-ts-jump{display:inline-block;background:rgba(56,189,248,.16);color:#38bdf8;border:1px solid rgba(56,189,248,.4);border-radius:5px;padding:0 6px;font-family:ui-monospace,monospace;font-size:11px;font-weight:700;cursor:pointer;margin-right:5px}
    .yt-rel{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;background:#14191e;border:1px solid #232b34;border-radius:10px;padding:8px 10px;margin-bottom:6px;font-size:12px}
    .nm-foot{padding:7px 12px;background:#14181d;border-top:1px solid #242c35;font-size:11px;color:#8b98a5;text-align:center}

    /* STANDALONE ATMOSPHERIC SFX CARD (view: "sfx") */
    .sfx-card{position:relative;display:flex;align-items:center;gap:11px;padding:11px 13px;background:linear-gradient(135deg,#11151a 0%,#090b0e 100%);cursor:pointer;overflow:hidden}
    .sfx-card.glitch{box-shadow:inset 0 0 22px rgba(0,0,0,.85)}
    .sfx-card.glitch .sfx-lbl{text-shadow:-1px 0 rgba(244,63,94,.5),1px 0 rgba(56,189,248,.5);animation:ytFlicker 3.6s steps(2,end) infinite}
    .sfx-card.glitch .sfx-cap{animation:ytGlitchJitter 5s infinite}
    .sfx-play{flex-shrink:0;width:36px;height:36px;border-radius:50%;border:1px solid rgba(148,163,184,.35);background:rgba(24,30,38,.92);color:#e2e8f0;font-size:13px;display:flex;align-items:center;justify-content:center;cursor:pointer}
    .sfx-play.on{border-color:#60a5fa;background:rgba(37,99,235,.28);color:#eff6ff}
    .sfx-info{min-width:0;flex:1}
    .sfx-lbl{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10.5px;font-weight:700;color:#94a3b8;letter-spacing:.3px;margin-bottom:2px}
    .sfx-cap{font-size:12.5px;color:#e5ebf0;line-height:1.42}
    .sfx-sub{font-size:10.5px;color:#64748b;margin-top:3px;font-family:ui-monospace,monospace}
    .sfx-bars{display:inline-flex;align-items:center;gap:2px;height:12px;vertical-align:middle;margin-right:4px}
    .sfx-bars i{display:block;width:2px;height:100%;background:#60a5fa;border-radius:2px;animation:sfxWave .9s ease-in-out infinite}
    .sfx-bars i:nth-child(2){animation-delay:.18s}
    .sfx-bars i:nth-child(3){animation-delay:.36s}
  `;
  root.innerHTML = "";
  root.appendChild(style);

  const wrap = document.createElement("div");
  wrap.className = "nm-wrap";
  root.appendChild(wrap);

  // ================= VIEW 0: ATMOSPHERIC SFX CARD (SINGLE OR MULTI-LAYER) =================
  if (D.view === "sfx") {
    const layers = normalizeLayers(D);
    const isGlitch = Boolean(D.glitch);
    const loopAll = Boolean(D.loop);

    function renderSfxCard() {
      const isPlaying = sfxState === "playing";
      const statusText = !layers.length
        ? `Không có tệp âm thanh khớp danh sách`
        : isPlaying
          ? `<span class="sfx-bars"><i></i><i></i><i></i></span> Đang phát • Chạm để dừng`
          : sfxState === "error"
            ? `Không tải được tệp âm thanh từ CDN`
            : `Chạm để nghe âm thanh hiện trường`;

      wrap.innerHTML = `
        <div class="sfx-card ${isGlitch ? "glitch" : ""}" data-sfx-toggle="1">
          <button class="sfx-play ${isPlaying ? "on" : ""}" type="button" aria-label="Phát âm thanh">${isPlaying ? "■" : "▶"}</button>
          <div class="sfx-info">
            <div class="sfx-lbl">🎧 ${esc(D.label || "Âm thanh hiện trường")}</div>
            ${D.caption ? `<div class="sfx-cap">${esc(D.caption)}</div>` : ""}
            <div class="sfx-sub">${statusText}</div>
          </div>
        </div>`;
    }

    onSfxStateChange = renderSfxCard;

    wrap.addEventListener("click", (e) => {
      if (!e.target.closest("[data-sfx-toggle]") || !layers.length) return;
      if (sfxState === "playing") stopSfx();
      else playLayers(layers, { loopAll });
    });

    renderSfxCard();
    if (layers.length && D.autoplay !== false) {
      playLayers(layers, { loopAll });
    }
    return;
  }

  // ================= VIEW 1: REDDIT =================
  if (D.view === "reddit") {
    const posts = Array.isArray(D.posts) ? D.posts : [];
    const defaultSubs = ["r/ontario", "r/AskReddit", "r/CasualConversation", "r/tifu", "r/nosleep", "r/UnresolvedMysteries", "r/Glitch_in_the_Matrix"];
    const baseSubs = Array.isArray(D.subs) && D.subs.length ? D.subs : defaultSubs;
    const subs = Array.from(new Set([...posts.map((p) => p.sub).filter(Boolean), ...baseSubs]));
    let activeSub = "ALL";
    const voted = {};
    const openCmts = {};
    const expanded = {};

    const subClass = (s) => {
      const low = String(s || "").toLowerCase();
      if (low.includes("nosleep") || low.includes("creepy")) return "nosleep";
      if (low.includes("unresolved") || low.includes("mystery") || low.includes("history")) return "mystery";
      if (low.includes("glitch") || low.includes("paranormal")) return "glitch";
      if (low.includes("tifu") || low.includes("aita") || low.includes("funny") || low.includes("askreddit")) return "fun";
      return "life";
    };

    function renderReddit() {
      const pills = `<div class="rd-bar">
        <button class="rd-pill ${activeSub === "ALL" ? "active" : ""}" data-sub="ALL">Tất cả (${posts.length})</button>
        ${subs.map((s) => `<button class="rd-pill ${activeSub === s ? "active" : ""}" data-sub="${esc(s)}">${esc(s)}</button>`).join("")}
      </div>`;

      const filtered = posts
        .map((p, idx) => ({ p, idx }))
        .filter(({ p }) => activeSub === "ALL" || p.sub === activeSub);

      const list = filtered.length
        ? filtered.map(({ p, idx }) => {
            const cmts = Array.isArray(p.comments) ? p.comments : [];
            const total = cmts.reduce((a, c) => a + 1 + (c.replies ? c.replies.length : 0), 0);
            const v = parseCount(p.votes) + (voted[idx] ? 1 : 0);
            const isOpen = !!openCmts[idx];
            const bodyText = String(p.body ?? "");
            const isLong = bodyText.length > 520 || bodyText.split("\n").length > 6;
            const isExp = !!expanded[idx];

            const cmtHtml = cmts.map((c) => {
              const isRem = c.removed || String(c.text || "").includes("[removed]") || String(c.user || "").includes("[deleted]");
              const repHtml = (c.replies || []).map((r) =>
                `<div class="rd-rep"><b>${esc(r.user)}</b> ${r.time ? `<span style="color:#7f8d9c">• ${esc(r.time)}</span>` : ""}<br>${esc(r.text)}</div>`
              ).join("");
              return `<div class="rd-cmt ${isRem ? "removed" : ""}">
                <div><b>${esc(c.user)}</b> ${c.time ? `<span style="color:#7f8d9c">• ${esc(c.time)}</span>` : ""} ${c.votes != null ? `<span style="color:#7f8d9c">• ▲ ${esc(fmtCount(parseCount(c.votes)))}</span>` : ""}</div>
                <div>${esc(c.text)}</div>
                ${repHtml}
              </div>`;
            }).join("");

            return `<div class="rd-card">
              <div class="rd-meta">
                <span class="rd-sub ${subClass(p.sub)}">${esc(p.sub)}</span>
                <span>• ${esc(p.user)}</span>
                ${p.time ? `<span>• ${esc(p.time)}</span>` : ""}
                ${p.flair ? `<span class="rd-flair">${esc(p.flair)}</span>` : ""}
              </div>
              <div class="rd-title">[#${idx + 1}] ${esc(p.title)}</div>
              <p class="rd-body ${isLong && !isExp ? "clamped" : ""}">${esc(bodyText)}</p>
              ${isLong ? `<button class="rd-more" data-exp="${idx}">${isExp ? "Thu gọn ▲" : "Đọc trọn bài ▼"}</button>` : ""}
              <div class="rd-acts">
                <button class="rd-btn ${voted[idx] ? "up" : ""}" data-vote="${idx}">▲ ${esc(fmtCount(v))}</button>
                <button class="rd-btn" data-cmt="${idx}">💬 ${isOpen ? "Ẩn" : "Xem"} ${total} bình luận</button>
              </div>
              <div class="rd-cmts ${isOpen ? "open" : ""}">${cmtHtml || `<div style="color:#7f8d9c;font-size:11.5px">Chưa có bình luận.</div>`}</div>
            </div>`;
          }).join("")
        : `<div class="rd-empty">Chưa tải bài mới trong <b>${esc(activeSub)}</b>.<br>Gõ <code>/reddit ${esc(activeSub)}</code> để xem riêng cộng đồng này.</div>`;

      wrap.innerHTML = `
        <div class="nm-top">
          <div class="nm-logo rd">🌐 REDDIT • CA</div>
          <div class="nm-acc">👤 ${esc(D.account || "Main")}</div>
        </div>
        <div class="nm-pad">${pills}${list}</div>
        <div class="nm-foot">Gõ <code>/reddit r/[TênSub]</code> tìm sub bất kỳ • <code>/cmt [1-3] [...]</code> • <code>/post r/[sub] [...]</code></div>`;
    }

    wrap.addEventListener("click", (e) => {
      const sb = e.target.closest("[data-sub]");
      if (sb) { activeSub = sb.dataset.sub; renderReddit(); return; }
      const vt = e.target.closest("[data-vote]");
      if (vt) { const i = vt.dataset.vote; voted[i] = !voted[i]; renderReddit(); return; }
      const cm = e.target.closest("[data-cmt]");
      if (cm) { const i = cm.dataset.cmt; openCmts[i] = !openCmts[i]; renderReddit(); return; }
      const ex = e.target.closest("[data-exp]");
      if (ex) { const i = ex.dataset.exp; expanded[i] = !expanded[i]; renderReddit(); return; }
    });

    renderReddit();
    return;
  }

  // ================= VIEW 2: YOUTUBE (ALL GENRES + SINGLE/LAYERED SFX) =================
  if (D.view === "yt" || D.view === "vlog") {
    const V = D.video || {};
    const vStyle = ["normal", "raw", "doc"].includes(V.style)
      ? V.style
      : (D.view === "vlog" ? "raw" : "normal");
    const frames = Array.isArray(V.frames) && V.frames.length
      ? V.frames
      : [{ time: "00:00", label: "Mở đầu", pct: 5, visual: V.desc || "Khung hình đang phát.", audio: "", glitch: false }];
    const cmts = Array.isArray(V.comments) ? V.comments : [];
    const rels = Array.isArray(D.related) ? D.related : [];
    const hasAnySfx = frames.some((f) => normalizeLayers(f).length > 0) || cmts.some((c) => normalizeLayers(c).length > 0);

    let curIdx = 0;
    let subbed = false;
    let liked = false;
    let soundOn = true;
    let customFrame = null;

    function currentFrame() {
      return customFrame || frames[curIdx] || frames[0];
    }

    function renderYT() {
      const F = currentFrame();
      const pct = Math.max(0, Math.min(100, Number(F.pct ?? (frames.length > 1 ? Math.round((curIdx / (frames.length - 1)) * 92 + 4) : 10))));
      const likeCount = parseCount(V.likes) + (liked ? 1 : 0);

      const hasGlitch = !!(F.anomaly || F.glitch);
      const stageCls = `yt-stage ${vStyle}${hasGlitch ? " glitch" : ""}`;
      const topLeftBadge = vStyle === "raw"
        ? `<span class="yt-rec"><span class="yt-dot"></span> ${esc(V.camTag || "HANDHELD 1080p")} • ${esc(F.time)}</span>`
        : `<span class="yt-rec">▶ ${esc(V.camTag || "HD 1080p")} • ${esc(F.time)}</span>`;
      const topRightBadge = V.category
        ? `<span class="yt-cat-tag">${esc(V.category)}</span>`
        : `<span>${esc(V.duration || "")}</span>`;

      const frameLayers = normalizeLayers(F);
      const frameSig = makeSignature(frameLayers);
      const isFramePlaying = Boolean(frameLayers.length && sfxState === "playing" && playingSig === frameSig);
      const sfxBtnHtml = frameLayers.length
        ? `<button class="yt-sfx-btn ${isFramePlaying ? "on" : ""}" data-play-frame="1">${isFramePlaying ? "■ Dừng" : "▶ Nghe"}</button>`
        : "";

      const markers = frames.map((fr, i) => {
        const p = Math.max(2, Math.min(98, Number(fr.pct ?? Math.round((i / Math.max(1, frames.length - 1)) * 92 + 4))));
        return `<div class="yt-mark" data-fidx="${i}" style="left:${p}%" title="${esc(fr.time)} • ${esc(fr.label || "")}"></div>`;
      }).join("");

      const chips = frames.map((fr, i) =>
        `<button class="yt-chip ${!customFrame && curIdx === i ? "active" : ""}" data-fidx="${i}">${esc(fr.time)}${fr.label ? " · " + esc(fr.label) : ""}</button>`
      ).join("");

      const cmtHtml = cmts.map((c, idx) => {
        const tsBtn = c.ts
          ? `<button class="yt-ts-jump" data-jump="${esc(c.ts)}" data-cidx="${idx}">⏱ ${esc(c.ts)}</button>`
          : "";
        return `<div class="yt-cmt">
          <div style="font-size:11px;color:#94a3b8;margin-bottom:3px"><b style="color:#f1f5f9">${esc(c.user)}</b> ${c.time ? `• ${esc(c.time)}` : ""} ${c.likes ? `• 👍 ${esc(fmtCount(parseCount(c.likes)))}` : ""}</div>
          <div>${tsBtn}${esc(c.text)}</div>
        </div>`;
      }).join("");

      const relHtml = rels.map((r, i) =>
        `<div class="yt-rel">
          <div>
            <div style="font-weight:700;color:#e2e8f0">[#${i + 2}] ${esc(r.title)}</div>
            <div style="font-size:11px;color:#8b98a5;margin-top:2px">${esc(r.channel)} ${r.views ? "• " + esc(r.views) : ""} ${r.date ? "• " + esc(r.date) : ""}</div>
            ${r.topCmt ? `<div style="font-size:11px;color:#9eb0a8;margin-top:4px">↳ ${esc(r.topCmt)}</div>` : ""}
          </div>
          ${r.dur ? `<span style="font-family:ui-monospace,monospace;font-size:10.5px;background:#0b0e11;padding:2px 5px;border-radius:4px;color:#cbd5e1">${esc(r.dur)}</span>` : ""}
        </div>`
      ).join("");

      wrap.innerHTML = `
        <div class="nm-top">
          <div class="nm-logo yt"><span class="nm-yt-badge">▶</span> YOUTUBE • CA</div>
          <div class="nm-top-right">
            ${hasAnySfx ? `<button class="nm-mute ${soundOn ? "" : "off"}" data-mute="1">${soundOn ? "🔊 Loa bật" : "🔇 Tắt loa"}</button>` : ""}
            <div class="nm-acc">👤 ${esc(D.account || "Main")}</div>
          </div>
        </div>
        <div class="${stageCls}">
          <div class="yt-grain"></div>
          <div class="yt-glitch-bar"></div>
          <div class="yt-cam-top">${topLeftBadge}${topRightBadge}</div>
          <div class="yt-frame-box">
            <div class="yt-flabel">[${esc(F.time)}] ${esc(F.label || "Khung hình đang phát")}</div>
            <p class="yt-fvis">${esc(F.visual)}</p>
            ${(F.audio || frameLayers.length) ? `<div class="yt-faud"><span>🔊 ${esc(F.audio || "Âm thanh hiện trường")}</span>${sfxBtnHtml}</div>` : ""}
          </div>
          <div class="yt-controls">
            <div class="yt-bar"><div class="yt-bar-fill" style="width:${pct}%"></div>${markers}</div>
            <div class="yt-time-row"><span>${esc(F.time)}</span><span>Bấm mốc để tua</span><span>${esc(V.duration || "")}</span></div>
          </div>
        </div>
        <div class="yt-chips">${chips}</div>
        <div class="nm-pad">
          <div class="yt-vtitle">${esc(V.title || "Video không tiêu đề")}</div>
          <div class="yt-vmeta">${esc(V.views || "")} ${V.uploaded ? "• " + esc(V.uploaded) : ""} • <button class="rd-btn ${liked ? "up" : ""}" style="padding:2px 8px;margin-left:4px" data-vlike="1">👍 ${esc(fmtCount(likeCount))}</button></div>
          <div class="yt-chrow">
            <div><div class="yt-chname">📺 ${esc(V.channel || "Kênh YouTube")}</div><div class="yt-chsub">${esc(V.subs || "")}</div></div>
            <button class="yt-subbtn ${subbed ? "on" : ""}" data-vsub="1">${subbed ? "Đã đăng ký ✓" : "Đăng ký"}</button>
          </div>
          ${V.desc ? `<div class="yt-desc"><b>Mô tả:</b> ${esc(V.desc)}</div>` : ""}
          <div class="yt-sec-lbl">💬 Bình luận nổi bật (${cmts.length})</div>
          ${cmtHtml}
          ${relHtml ? `<div class="yt-sec-lbl">📺 Đề xuất tiếp theo</div>${relHtml}` : ""}
        </div>
        <div class="nm-foot">Gõ <code>/yt [từ khóa]</code> để tìm video khác • <code>/cmt [nội dung]</code> để bình luận</div>`;
    }

    onSfxStateChange = renderYT;

    function triggerFrameSfx(fr) {
      stopSfx();
      const fl = normalizeLayers(fr);
      if (soundOn && fl.length) {
        playLayers(fl, { loopAll: false });
      }
    }

    wrap.addEventListener("click", (e) => {
      const mBtn = e.target.closest("[data-mute]");
      if (mBtn) {
        soundOn = !soundOn;
        if (!soundOn) stopSfx();
        renderYT();
        return;
      }
      const pBtn = e.target.closest("[data-play-frame]");
      if (pBtn) {
        const fl = normalizeLayers(currentFrame());
        const sig = makeSignature(fl);
        if (sfxState === "playing" && playingSig === sig) stopSfx();
        else if (fl.length) { soundOn = true; playLayers(fl, { loopAll: false }); }
        renderYT();
        return;
      }
      const fi = e.target.closest("[data-fidx]");
      if (fi) {
        customFrame = null;
        curIdx = Number(fi.dataset.fidx);
        renderYT();
        triggerFrameSfx(currentFrame());
        return;
      }
      const jmp = e.target.closest("[data-jump]");
      if (jmp) {
        const ts = jmp.dataset.jump;
        const found = frames.findIndex((f) => f.time === ts);
        if (found >= 0) {
          customFrame = null;
          curIdx = found;
        } else {
          const c = cmts[Number(jmp.dataset.cidx)] || {};
          customFrame = {
            time: ts,
            label: "Mốc khán giả đánh dấu",
            pct: 75,
            visual: c.frameNote || c.text,
            audio: "",
            glitch: !!(c.glitch || c.anomaly),
            sfx: c.sfx || "",
            bgSfx: c.bgSfx || "",
            layers: c.layers || null
          };
        }
        renderYT();
        triggerFrameSfx(currentFrame());
        wrap.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }
      if (e.target.closest("[data-vsub]")) { subbed = !subbed; renderYT(); return; }
      if (e.target.closest("[data-vlike]")) { liked = !liked; renderYT(); return; }
    });

    renderYT();
  }
})();
