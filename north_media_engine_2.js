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

  const style = document.createElement("style");
  style.textContent = `
    #north-media-root{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;max-width:470px;margin:10px auto;color:#e6eaee;line-height:1.5}
    .nm-wrap{background:#0f1215;border:1px solid #262d35;border-radius:16px;overflow:hidden;box-shadow:0 12px 30px rgba(0,0,0,.5)}
    .nm-top{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 13px;background:#161a1f;border-bottom:1px solid #262d35;font-size:11.5px}
    .nm-logo{font-weight:800;letter-spacing:.3px;display:flex;align-items:center;gap:6px}
    .nm-logo.rd{color:#ff6b3d}
    .nm-logo.yt{color:#f8fafc}
    .nm-yt-badge{background:#dc2626;color:#fff;font-size:10px;padding:1px 6px;border-radius:5px;font-weight:800}
    .nm-acc{font-size:11px;color:#94a3b8;font-weight:600}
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

    /* YOUTUBE ADAPTIVE PLAYER */
    .yt-stage{position:relative;background:linear-gradient(135deg,#131922 0%,#0b0f14 100%);aspect-ratio:16/9;overflow:hidden;border-bottom:1px solid #242b33;display:flex;flex-direction:column;justify-content:space-between;padding:10px 12px}
    .yt-stage.doc{background:linear-gradient(135deg,#1a1714 0%,#0c0b0a 100%)}
    .yt-stage.raw{background:#07090b}
    .yt-stage.anom{background:radial-gradient(circle at 50% 45%,#1a1012 0%,#060708 75%);box-shadow:inset 0 0 0 2px rgba(239,68,68,.55)}
    .yt-grain{position:absolute;inset:0;pointer-events:none;opacity:0}
    .yt-stage.raw .yt-grain{opacity:1;background:repeating-linear-gradient(0deg,rgba(255,255,255,.03) 0,rgba(255,255,255,.03) 1px,transparent 1px,transparent 3px)}
    .yt-stage.anom .yt-grain{opacity:1;background:repeating-linear-gradient(0deg,rgba(248,113,113,.09) 0,rgba(248,113,113,.09) 1px,transparent 1px,transparent 3px)}
    .yt-cam-top{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10.5px;color:#cbd5e1}
    .yt-rec{display:inline-flex;align-items:center;gap:5px;background:rgba(0,0,0,.58);padding:2px 7px;border-radius:4px;border:1px solid rgba(255,255,255,.12)}
    .yt-dot{width:7px;height:7px;border-radius:50%;background:#ef4444;box-shadow:0 0 6px #ef4444}
    .yt-cat-tag{background:rgba(37,99,235,.28);border:1px solid rgba(96,165,250,.4);color:#bfdbfe;font-size:9.5px;font-weight:700;padding:2px 7px;border-radius:4px}
    .yt-anom-tag{background:rgba(185,28,28,.85);color:#fee2e2;font-size:9.5px;font-weight:700;padding:2px 6px;border-radius:4px;letter-spacing:.4px}
    .yt-frame-box{position:relative;z-index:2;background:rgba(10,13,16,.78);border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:9px 11px;backdrop-filter:blur(3px);margin:auto 0}
    .yt-stage.anom .yt-frame-box{border-color:rgba(248,113,113,.5);background:rgba(22,10,12,.85)}
    .yt-flabel{font-family:ui-monospace,monospace;font-size:10.5px;font-weight:700;color:#93c5fd;margin-bottom:3px}
    .yt-stage.anom .yt-flabel{color:#fca5a5}
    .yt-fvis{font-size:12.5px;color:#f1f5f9;margin:0}
    .yt-faud{font-size:11.5px;color:#94a3b8;margin-top:4px;font-style:italic}
    .yt-controls{position:relative;z-index:2;display:flex;flex-direction:column;gap:5px}
    .yt-bar{position:relative;height:5px;background:rgba(255,255,255,.18);border-radius:999px}
    .yt-bar-fill{height:100%;background:#ef4444;border-radius:999px;transition:width .2s}
    .yt-mark{position:absolute;top:50%;width:9px;height:9px;border-radius:50%;background:#93c5fd;border:1.5px solid #0f1215;transform:translate(-50%,-50%);cursor:pointer}
    .yt-mark.anom{background:#f87171;box-shadow:0 0 6px rgba(248,113,113,.9)}
    .yt-time-row{display:flex;justify-content:space-between;font-family:ui-monospace,monospace;font-size:10px;color:#94a3b8}
    .yt-chips{display:flex;gap:5px;flex-wrap:wrap;padding:8px 11px;background:#13171c;border-bottom:1px solid #222931}
    .yt-chip{border:1px solid #2b3440;background:#1a2027;color:#cbd5e1;border-radius:6px;padding:3px 8px;font-family:ui-monospace,monospace;font-size:10.5px;font-weight:600;cursor:pointer}
    .yt-chip.active{background:#2563eb;border-color:#60a5fa;color:#fff}
    .yt-chip.anom{border-color:#7f1d1d;color:#fca5a5}
    .yt-chip.anom.active{background:#b91c1c;border-color:#f87171;color:#fff}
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
    .yt-ts-jump.anom{background:rgba(239,68,68,.18);color:#fca5a5;border-color:rgba(248,113,113,.45)}
    .yt-rel{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;background:#14191e;border:1px solid #232b34;border-radius:10px;padding:8px 10px;margin-bottom:6px;font-size:12px}
    .nm-foot{padding:7px 12px;background:#14181d;border-top:1px solid #242c35;font-size:11px;color:#8b98a5;text-align:center}
  `;
  root.innerHTML = "";
  root.appendChild(style);

  const wrap = document.createElement("div");
  wrap.className = "nm-wrap";
  root.appendChild(wrap);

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

  // ================= VIEW 2: YOUTUBE (ALL GENRES) =================
  if (D.view === "yt" || D.view === "vlog") {
    const V = D.video || {};
    const vStyle = ["normal", "raw", "doc"].includes(V.style)
      ? V.style
      : (D.view === "vlog" ? "raw" : "normal");
    const frames = Array.isArray(V.frames) && V.frames.length
      ? V.frames
      : [{ time: "00:00", label: "Mở đầu", pct: 5, visual: V.desc || "Khung hình đang phát.", audio: "", anomaly: false }];
    const cmts = Array.isArray(V.comments) ? V.comments : [];
    const rels = Array.isArray(D.related) ? D.related : [];

    let curIdx = 0;
    let subbed = false;
    let liked = false;
    let customFrame = null;

    function renderYT() {
      const F = customFrame || frames[curIdx] || frames[0];
      const isAnom = !!F.anomaly;
      const pct = Math.max(0, Math.min(100, Number(F.pct ?? (frames.length > 1 ? Math.round((curIdx / (frames.length - 1)) * 92 + 4) : 10))));
      const likeCount = parseCount(V.likes) + (liked ? 1 : 0);

      const stageCls = `yt-stage ${vStyle} ${isAnom ? "anom" : ""}`;
      const topLeftBadge = vStyle === "raw"
        ? `<span class="yt-rec"><span class="yt-dot"></span> ${esc(V.camTag || "HANDHELD 1080p")} • ${esc(F.time)}</span>`
        : `<span class="yt-rec">▶ ${esc(V.camTag || "HD 1080p")} • ${esc(F.time)}</span>`;
      const topRightBadge = isAnom
        ? `<span class="yt-anom-tag">⚠️ KHUNG HÌNH BẤT THƯỜNG</span>`
        : (V.category ? `<span class="yt-cat-tag">${esc(V.category)}</span>` : `<span>${esc(V.duration || "")}</span>`);

      const markers = frames.map((fr, i) => {
        const p = Math.max(2, Math.min(98, Number(fr.pct ?? Math.round((i / Math.max(1, frames.length - 1)) * 92 + 4))));
        return `<div class="yt-mark ${fr.anomaly ? "anom" : ""}" data-fidx="${i}" style="left:${p}%" title="${esc(fr.time)} • ${esc(fr.label || "")}"></div>`;
      }).join("");

      const chips = frames.map((fr, i) =>
        `<button class="yt-chip ${fr.anomaly ? "anom" : ""} ${!customFrame && curIdx === i ? "active" : ""}" data-fidx="${i}">${fr.anomaly ? "⚠️ " : ""}${esc(fr.time)}${fr.label ? " · " + esc(fr.label) : ""}</button>`
      ).join("");

      const cmtHtml = cmts.map((c, idx) => {
        const tsBtn = c.ts
          ? `<button class="yt-ts-jump ${c.anomaly ? "anom" : ""}" data-jump="${esc(c.ts)}" data-cidx="${idx}">⏱ ${esc(c.ts)}</button>`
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
          <div class="nm-acc">👤 ${esc(D.account || "Main")}</div>
        </div>
        <div class="${stageCls}">
          <div class="yt-grain"></div>
          <div class="yt-cam-top">${topLeftBadge}${topRightBadge}</div>
          <div class="yt-frame-box">
            <div class="yt-flabel">[${esc(F.time)}] ${esc(F.label || "Khung hình đang phát")}</div>
            <p class="yt-fvis">${esc(F.visual)}</p>
            ${F.audio ? `<div class="yt-faud">🔊 ${esc(F.audio)}</div>` : ""}
          </div>
          <div class="yt-controls">
            <div class="yt-bar"><div class="yt-bar-fill" style="width:${pct}%"></div>${markers}</div>
            <div class="yt-time-row"><span>${esc(F.time)}</span><span>Bấm mốc thời gian bên dưới hoặc trong bình luận để tua</span><span>${esc(V.duration || "")}</span></div>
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

    wrap.addEventListener("click", (e) => {
      const fi = e.target.closest("[data-fidx]");
      if (fi) { customFrame = null; curIdx = Number(fi.dataset.fidx); renderYT(); return; }
      const jmp = e.target.closest("[data-jump]");
      if (jmp) {
        const ts = jmp.dataset.jump;
        const found = frames.findIndex((f) => f.time === ts);
        if (found >= 0) {
          customFrame = null;
          curIdx = found;
        } else {
          const c = cmts[Number(jmp.dataset.cidx)] || {};
          customFrame = { time: ts, label: "Mốc khán giả đánh dấu", pct: 75, visual: c.frameNote || c.text, audio: "", anomaly: !!c.anomaly };
        }
        renderYT();
        wrap.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }
      if (e.target.closest("[data-vsub]")) { subbed = !subbed; renderYT(); return; }
      if (e.target.closest("[data-vlike]")) { liked = !liked; renderYT(); return; }
    });

    renderYT();
  }
})();
