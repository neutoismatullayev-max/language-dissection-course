(function () {
  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatReply(text) {
    let out = escapeHtml(String(text || ""));
    out = out.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/__([^_]+)__/g, "<u>$1</u>");
    out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    return out.replace(/\n/g, "<br>");
  }

  function mountPageMentor(options = {}) {
    const label = options.label || "Mentor";
    const mode = options.mode || "Study";
    const getContext = typeof options.getContext === "function" ? options.getContext : () => "";
    const presets = Array.isArray(options.presets) && options.presets.length
      ? options.presets
      : [
          "Break down key phrasing & natural upgrades",
          "Quiz me on this material",
          "Give me a clearer structure or summary"
        ];

    if (document.getElementById("isf-page-mentor-launcher")) return;

    const style = document.createElement("style");
    style.textContent = `
      #isf-page-mentor-launcher {
        position: fixed;
        right: 20px;
        bottom: 20px;
        z-index: 9990;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 12px 18px;
        border-radius: 999px;
        border: 1px solid #0f172a;
        background: #0f172a;
        color: #ffffff;
        font-family: inherit;
        font-size: 0.92rem;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 12px 28px rgba(15, 23, 42, 0.24);
      }
      #isf-page-mentor-launcher:hover { background: #1e293b; }
      #isf-page-mentor-drawer {
        position: fixed;
        top: 0;
        right: 0;
        width: min(440px, 100vw);
        height: 100dvh;
        z-index: 9995;
        background: #ffffff;
        color: #0f172a;
        border-left: 1px solid #cbd5e1;
        box-shadow: -16px 0 40px rgba(15, 23, 42, 0.18);
        display: none;
        flex-direction: column;
      }
      #isf-page-mentor-drawer.open { display: flex; }
      .isf-pm-head {
        padding: 14px 16px;
        background: #0f172a;
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .isf-pm-title { font-weight: 800; font-size: 1rem; }
      .isf-pm-sub { font-size: 0.78rem; color: #cbd5e1; margin-top: 2px; }
      .isf-pm-close {
        background: rgba(255,255,255,0.12);
        color: #fff;
        border: none;
        border-radius: 8px;
        padding: 6px 10px;
        cursor: pointer;
        font-weight: 700;
      }
      .isf-pm-presets {
        padding: 10px 14px;
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .isf-pm-chip {
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        border-radius: 999px;
        padding: 5px 10px;
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
      }
      .isf-pm-chip:hover { background: #eff6ff; border-color: #2563eb; }
      .isf-pm-log {
        flex: 1;
        overflow-y: auto;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        background: #f8fafc;
      }
      .isf-pm-msg {
        max-width: 90%;
        padding: 10px 12px;
        border-radius: 12px;
        font-size: 0.9rem;
        line-height: 1.5;
      }
      .isf-pm-msg.user {
        align-self: flex-end;
        background: #0f172a;
        color: #ffffff;
      }
      .isf-pm-msg.mentor {
        align-self: flex-start;
        background: #ffffff;
        color: #0f172a;
        border: 1px solid #e2e8f0;
      }
      .isf-pm-form {
        padding: 12px 14px;
        border-top: 1px solid #e2e8f0;
        background: #ffffff;
        display: flex;
        gap: 8px;
      }
      .isf-pm-input {
        flex: 1;
        padding: 10px 12px;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        font-family: inherit;
        font-size: 0.9rem;
      }
      .isf-pm-send {
        padding: 10px 14px;
        border: none;
        border-radius: 10px;
        background: #2563eb;
        color: #ffffff;
        font-weight: 700;
        cursor: pointer;
      }
    `;
    document.head.appendChild(style);

    const btn = document.createElement("button");
    btn.id = "isf-page-mentor-launcher";
    btn.type = "button";
    btn.textContent = label;

    const drawer = document.createElement("aside");
    drawer.id = "isf-page-mentor-drawer";
    drawer.setAttribute("aria-label", label);
    drawer.innerHTML = `
      <div class="isf-pm-head">
        <div>
          <div class="isf-pm-title">${escapeHtml(label)}</div>
          <div class="isf-pm-sub">Focused on ${escapeHtml(mode)} context</div>
        </div>
        <button type="button" class="isf-pm-close" id="isf-pm-close-btn">Close</button>
      </div>
      <div class="isf-pm-presets" id="isf-pm-presets"></div>
      <div class="isf-pm-log" id="isf-pm-log">
        <div class="isf-pm-msg mentor">
          <strong>${escapeHtml(label)}</strong> ready for <strong>${escapeHtml(mode)}</strong>. Ask a question or pick a prompt above using the current item on this page.
        </div>
      </div>
      <div id="isf-pm-photo-bar" style="display:none; padding:6px 12px; border-top:1px solid #e2e8f0; background:#f8fafc; align-items:center; gap:8px; flex-wrap:wrap;">
        <img id="isf-pm-photo-thumb" alt="Photo preview" style="max-height:52px; border-radius:6px; border:1px solid #cbd5e1;" />
        <span id="isf-pm-photo-name" style="font-size:12px; color:#334155; max-width:155px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"></span>
        <button type="button" id="isf-pm-photo-clear" style="margin-left:auto; padding:3px 8px; font-size:11px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; cursor:pointer;">Remove</button>
      </div>
      <form class="isf-pm-form" id="isf-pm-form">
        <input id="isf-pm-photo-input" type="file" accept="image/png,image/jpeg,image/webp,image/gif,.txt,.md,.csv,.json" style="display:none;" />
        <button type="button" id="isf-pm-photo-btn" title="Attach photo or text file (or paste/drop)" style="padding:0 10px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; cursor:pointer; font-size:12px; font-weight:600;">Attach</button>
        <input class="isf-pm-input" id="isf-pm-input" type="text" placeholder="Ask ${escapeHtml(label)}..." autocomplete="off" />
        <button class="isf-pm-send" type="submit">Ask</button>
      </form>
      <div id="isf-pm-access-bar" style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; padding:6px 14px 10px; font-size:11px; background:#ffffff; border-top:1px solid #f1f5f9;">
        <span id="isf-pm-quota-label" style="color:#475569;"></span>
        <div style="display:flex; gap:4px; align-items:center;">
          <input id="isf-pm-code-input" type="password" placeholder="Access code" autocomplete="off" style="padding:3px 6px; font-size:11px; width:108px; border-radius:6px; border:1px solid #cbd5e1; color:#0f172a;" />
          <button type="button" id="isf-pm-code-btn" style="padding:3px 8px; font-size:11px; border-radius:6px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; cursor:pointer; font-weight:600;">Unlock</button>
        </div>
      </div>
      <!-- isf-pm-bank-v1 -->
      <div id="isf-pm-bank-bar" style="padding:6px 14px 10px; background:#f8fafc; border-top:1px solid #e2e8f0; font-size:11px;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
          <button type="button" id="isf-pm-bank-toggle" style="padding:3px 8px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:11px; font-weight:600; cursor:pointer;">Phrase & Mistake Bank (<span id="isf-pm-bank-count">0</span>)</button>
          <button type="button" id="isf-pm-bank-save-last" style="padding:3px 8px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:11px; cursor:pointer;">+ Save Last Reply</button>
        </div>
        <div id="isf-pm-bank-list" style="display:none; margin-top:8px; max-height:140px; overflow-y:auto; display:none; flex-direction:column; gap:6px;"></div>
      </div>
    `;

    document.body.appendChild(btn);
    document.body.appendChild(drawer);

    const logEl = drawer.querySelector("#isf-pm-log");
    const presetsEl = drawer.querySelector("#isf-pm-presets");
    const formEl = drawer.querySelector("#isf-pm-form");
    const inputEl = drawer.querySelector("#isf-pm-input");
    const photoInputEl = drawer.querySelector("#isf-pm-photo-input");
    const photoBtnEl = drawer.querySelector("#isf-pm-photo-btn");
    const photoBarEl = drawer.querySelector("#isf-pm-photo-bar");
    const photoThumbEl = drawer.querySelector("#isf-pm-photo-thumb");
    const photoNameEl = drawer.querySelector("#isf-pm-photo-name");
    const photoClearEl = drawer.querySelector("#isf-pm-photo-clear");
    const quotaLabelEl = drawer.querySelector("#isf-pm-quota-label");
    const codeInputEl = drawer.querySelector("#isf-pm-code-input");
    const codeBtnEl = drawer.querySelector("#isf-pm-code-btn");
    const history = [];
    let pendingPhoto = null;

    if (!window.DeviceAccess && !document.querySelector('script[src="/device-entitlement.js"]')) {
      const s = document.createElement("script");
      s.src = "/device-entitlement.js";
      s.onload = () => refreshQuotaLabel();
      document.head.appendChild(s);
    }

    function resolveDeviceEmail() {
      try {
        if (window.DeviceAuth && typeof window.DeviceAuth.getCurrentUser === "function") {
          const u = window.DeviceAuth.getCurrentUser();
          if (u && u.email) return String(u.email).trim().toLowerCase();
        }
      } catch (_) {}
      try {
        const active = window.localStorage.getItem("ldc_active_email_v1");
        if (active && active.trim()) return active.trim().toLowerCase();
      } catch (_) {}
      try {
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i) || "";
          if (k.startsWith("ldc_device_state_v1:")) {
            const candidate = k.slice("ldc_device_state_v1:".length).trim().toLowerCase();
            if (candidate) return candidate;
          }
        }
      } catch (_) {}
      return "guest-device@local";
    }

    function refreshQuotaLabel(overrideText = "") {
      if (!quotaLabelEl) return;
      if (overrideText) {
        quotaLabelEl.textContent = overrideText;
        return;
      }
      if (!window.DeviceAccess) {
        quotaLabelEl.textContent = "";
        return;
      }
      const email = resolveDeviceEmail();
      const ent = window.DeviceAccess.getEntitlement(email);
      if (ent.fullAccess) {
        quotaLabelEl.textContent = "Full access active";
        return;
      }
      const check = window.DeviceAccess.canSendPhoto(email);
      quotaLabelEl.textContent = check.showNotice
        ? `${check.remaining} photo${check.remaining === 1 ? "" : "s"} left (12h · ${check.resetsInText})`
        : "";
    }

    function clearPhotoAttachment() {
      pendingPhoto = null;
      pendingFileText = "";
      if (photoInputEl) photoInputEl.value = "";
      if (photoThumbEl) { photoThumbEl.src = ""; photoThumbEl.style.display = "block"; }
      if (photoNameEl) photoNameEl.textContent = "";
      if (photoBarEl) photoBarEl.style.display = "none";
    }

    function compressImageFile(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read photo."));
        reader.onload = () => {
          const rawUrl = String(reader.result || "");
          const img = new Image();
          img.onerror = () => resolve({ dataUrl: rawUrl, mimeType: file.type || "image/jpeg" });
          img.onload = () => {
            const maxDim = 1280;
            let w = img.width || 1;
            let h = img.height || 1;
            if (w > maxDim || h > maxDim) {
              const ratio = Math.min(maxDim / w, maxDim / h);
              w = Math.round(w * ratio);
              h = Math.round(h * ratio);
            }
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, w, h);
            const outMime = file.type === "image/png" ? "image/png" : "image/jpeg";
            resolve({ dataUrl: canvas.toDataURL(outMime, 0.85), mimeType: outMime });
          };
          img.src = rawUrl;
        };
        reader.readAsDataURL(file);
      });
    }

    // isf-pm-paste-drop-ready
    let pendingFileText = "";

    async function handleIncomingFile(file) {
      if (!file) return;
      const mime = String(file.type || "").toLowerCase();
      const name = String(file.name || "pasted-file");
      if (mime.startsWith("image/") || /.(png|jpe?g|webp|gif)$/i.test(name)) {
        // isf-pm-ux-polish-v1
      if (file.size > 12 * 1024 * 1024) {
        refreshQuotaLabel("Image must be under 12 MB.");
        return;
      }
      const compressed = await compressImageFile(file);
        pendingFileText = "";
        pendingPhoto = { name, dataUrl: compressed.dataUrl, mimeType: compressed.mimeType };
        photoThumbEl.src = pendingPhoto.dataUrl;
        photoThumbEl.style.display = "block";
        photoNameEl.textContent = name;
        photoBarEl.style.display = "flex";
        return;
      }
      if (mime.startsWith("text/") || /.(txt|md|csv|json)$/i.test(name)) {
        const rawText = await file.text();
        pendingPhoto = null;
        pendingFileText = rawText.slice(0, 6000);
        photoThumbEl.src = "";
        photoThumbEl.style.display = "none";
        photoNameEl.textContent = `File: ${name} (${pendingFileText.length} chars)`;
        photoBarEl.style.display = "flex";
        return;
      }
      refreshQuotaLabel("Use PNG/JPEG/WebP image or TXT/MD/CSV/JSON file.");
    }

    if (photoBtnEl && photoInputEl) {
      photoBtnEl.addEventListener("click", () => photoInputEl.click());
      photoInputEl.addEventListener("change", async () => {
        const file = photoInputEl.files && photoInputEl.files[0];
        if (!file) return;
        try {
          await handleIncomingFile(file);
        } catch (err) {
          refreshQuotaLabel(err.message || "Attachment error");
        }
      });
    }

    drawer.addEventListener("paste", async (e) => {
      const items = e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
      const fileItem = items.find((it) => it.kind === "file");
      if (!fileItem) return;
      const file = fileItem.getAsFile();
      if (!file) return;
      e.preventDefault();
      try {
        await handleIncomingFile(file);
      } catch (err) {
        refreshQuotaLabel(err.message || "Paste error");
      }
    });

    drawer.addEventListener("dragover", (e) => {
      e.preventDefault();
    });

    drawer.addEventListener("drop", async (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!file) return;
      e.preventDefault();
      try {
        await handleIncomingFile(file);
      } catch (err) {
        refreshQuotaLabel(err.message || "Drop error");
      }
    });

    if (photoClearEl) {
      photoClearEl.addEventListener("click", clearPhotoAttachment);
    }

    if (codeBtnEl && codeInputEl) {
      codeBtnEl.addEventListener("click", () => {
        if (!window.DeviceAccess) return;
        try {
          window.DeviceAccess.redeemBypassCode(resolveDeviceEmail(), codeInputEl.value);
          codeInputEl.value = "";
          refreshQuotaLabel("Full access unlocked");
        } catch (err) {
          refreshQuotaLabel(err.message || "Invalid code");
        }
      });
    }

    refreshQuotaLabel();

    const bankToggleEl = drawer.querySelector("#isf-pm-bank-toggle");
    const bankSaveLastEl = drawer.querySelector("#isf-pm-bank-save-last");
    const bankCountEl = drawer.querySelector("#isf-pm-bank-count");
    const bankListEl = drawer.querySelector("#isf-pm-bank-list");
    let lastMentorReplyText = "";

    function bankStorageKey() {
      return "ldc_phrase_bank_v1:" + resolveDeviceEmail();
    }

    function readBankItems() {
      try {
        const raw = window.localStorage.getItem(bankStorageKey());
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch (_) {
        return [];
      }
    }

    function writeBankItems(items) {
      try {
        window.localStorage.setItem(bankStorageKey(), JSON.stringify(items.slice(0, 60)));
      } catch (_) {}
    }

    function renderBankList() {
      const items = readBankItems();
      if (bankCountEl) bankCountEl.textContent = String(items.length);
      if (!bankListEl) return;
      bankListEl.innerHTML = "";
      if (!items.length) {
        const empty = document.createElement("div");
        empty.style.color = "#64748b";
        empty.textContent = "No saved phrases or mistakes yet. Click '+ Save Last Reply' to store key takeaways.";
        bankListEl.appendChild(empty);
        return;
      }
      items.forEach((item, idx) => {
        const row = document.createElement("div");
        row.style.cssText = "padding:6px 8px; border-radius:6px; background:#ffffff; border:1px solid #e2e8f0; display:flex; justify-content:space-between; gap:8px; align-items:flex-start;";
        const txt = document.createElement("div");
        txt.style.cssText = "color:#0f172a; white-space:pre-wrap; word-break:break-word; flex:1;";
        txt.textContent = item.text || "";
        const del = document.createElement("button");
        del.type = "button";
        del.textContent = "×";
        del.title = "Remove item";
        del.style.cssText = "border:none; background:transparent; color:#64748b; cursor:pointer; font-size:13px; line-height:1; padding:0 2px;";
        del.addEventListener("click", () => {
          const next = readBankItems().filter((_, i) => i !== idx);
          writeBankItems(next);
          renderBankList();
        });
        row.appendChild(txt);
        row.appendChild(del);
        bankListEl.appendChild(row);
      });
    }

    if (bankToggleEl && bankListEl) {
      bankToggleEl.addEventListener("click", () => {
        const isOpen = bankListEl.style.display === "flex";
        bankListEl.style.display = isOpen ? "none" : "flex";
        renderBankList();
      });
    }

    if (bankSaveLastEl) {
      bankSaveLastEl.addEventListener("click", () => {
        const sourceText = String(lastMentorReplyText || inputEl.value || "").trim();
        if (!sourceText) return;
        const snippet = sourceText.length > 360 ? sourceText.slice(0, 360) + "…" : sourceText;
        const items = readBankItems();
        items.unshift({ text: snippet, savedAt: new Date().toISOString() });
        writeBankItems(items);
        renderBankList();
        if (bankListEl) bankListEl.style.display = "flex";
      });
    }

    renderBankList();

    function setOpen(open) {
      drawer.classList.toggle("open", Boolean(open));
      if (open) {
        refreshQuotaLabel();
        setTimeout(() => inputEl.focus(), 50);
      }
    }

    btn.addEventListener("click", () => setOpen(!drawer.classList.contains("open")));
    drawer.querySelector("#isf-pm-close-btn").addEventListener("click", () => setOpen(false));

    function appendBubble(role, htmlOrText, isHtml = false, photoSrc = "") {
      const div = document.createElement("div");
      div.className = "isf-pm-msg " + role;
      if (photoSrc) {
        const img = document.createElement("img");
        img.src = photoSrc;
        img.alt = "Attached photo";
        img.style.cssText = "display:block;max-width:210px;max-height:150px;border-radius:6px;margin-bottom:6px;";
        div.appendChild(img);
      }
      const textSpan = document.createElement("div");
      if (isHtml) textSpan.innerHTML = htmlOrText;
      else textSpan.textContent = htmlOrText;
      div.appendChild(textSpan);
      logEl.appendChild(div);
      logEl.scrollTop = logEl.scrollHeight;
      return textSpan;
    }

    async function sendPrompt(text) {
      const clean = String(text || "").trim();
      const photoToSend = pendingPhoto;
      const fileTextToSend = pendingFileText;
      if (!clean && !photoToSend && !fileTextToSend) return;

      const email = resolveDeviceEmail();
      if (photoToSend && window.DeviceAccess) {
        const quota = window.DeviceAccess.canSendPhoto(email);
        if (!quota.allowed) {
          refreshQuotaLabel(quota.reason);
          return;
        }
      }

      inputEl.value = "";
      const savedPhoto = photoToSend ? { ...photoToSend } : null;
      const savedFileText = fileTextToSend;
      const savedFileName = photoNameEl ? photoNameEl.textContent : "";
      clearPhotoAttachment();
      const displayText = clean || (photoToSend ? "[Photo attached for examiner analysis]" : "[File attached for examiner analysis]");
      appendBubble("user", displayText, false, photoToSend ? photoToSend.dataUrl : "");
      const thinkingEl = appendBubble("mentor", photoToSend ? "Analyzing photo..." : "Thinking...", false);

      try {
        const combinedMessage = fileTextToSend
          ? `${clean || "Strictly analyze this attached file using examiner criteria, diagnose my level, give a much stronger natural/advanced upgrade, and give a step-by-step pipeline."}\n\nAttached file content:\n"""\n${fileTextToSend}\n"""`
          : clean;
        const payload = {
          message: combinedMessage,
          history,
          sampleText: String(getContext() || "").slice(0, 3500),
          mode,
          language: "auto"
        };
        if (photoToSend) {
          payload.imageData = photoToSend.dataUrl;
          payload.imageMimeType = photoToSend.mimeType;
        }
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Mentor request failed.");
        if (photoToSend && window.DeviceAccess) {
          window.DeviceAccess.recordPhotoSent(email);
          refreshQuotaLabel();
        }
        const reply = String(data.reply || "").trim();
        if (reply) lastMentorReplyText = reply;
        thinkingEl.innerHTML = formatReply(reply);
        history.push({ role: "user", text: displayText }, { role: "model", text: reply });
      } catch (err) {
        thinkingEl.textContent = err.message || "Could not reach Mentor.";
        if (!inputEl.value && clean) inputEl.value = clean;
        if (savedPhoto) {
          pendingPhoto = savedPhoto;
          if (photoThumbEl) { photoThumbEl.src = savedPhoto.dataUrl; photoThumbEl.style.display = "block"; }
          if (photoNameEl) photoNameEl.textContent = savedPhoto.name || "Pasted image";
          if (photoBarEl) photoBarEl.style.display = "flex";
        } else if (savedFileText) {
          pendingFileText = savedFileText;
          if (photoThumbEl) { photoThumbEl.src = ""; photoThumbEl.style.display = "none"; }
          if (photoNameEl) photoNameEl.textContent = savedFileName || "Attached file";
          if (photoBarEl) photoBarEl.style.display = "flex";
        }
      }
    }

    presets.forEach((p) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "isf-pm-chip";
      chip.textContent = p;
      chip.addEventListener("click", () => {
        setOpen(true);
        sendPrompt(p);
      });
      presetsEl.appendChild(chip);
    });

    inputEl.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        sendPrompt(inputEl.value);
      }
    });

    formEl.addEventListener("submit", (e) => {
      e.preventDefault();
      sendPrompt(inputEl.value);
    });
  }

  window.ISFPageMentor = { mountPageMentor };
})();
