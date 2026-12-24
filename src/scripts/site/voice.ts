import { download } from "./calc";
import { autosave, copyText, showUndo } from "./ux";

// Live speech-to-text annotation + optional audio capture. The transcript and
// audio stay on-device; note that the speech RECOGNITION (Web Speech API) is
// performed by the browser's speech service (e.g. Google in Chrome) — disclosed
// to the user on the page.
export function initVoice() {
  const ta = document.getElementById("transcript") as HTMLTextAreaElement | null;
  if (!ta) return;
  const interim = document.getElementById("interim");
  const status = document.getElementById("rec-status");
  const recBtn = document.getElementById("rec") as HTMLButtonElement | null;
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SR) document.getElementById("no-speech")?.removeAttribute("hidden");

  let rec: any = null;
  let listening = false;
  let restarts = 0;
  let mediaRec: MediaRecorder | null = null;
  let chunks: Blob[] = [];
  let stream: MediaStream | null = null;
  const keepAudio = document.getElementById("keep-audio") as HTMLInputElement | null;

  // Kept in this browser only: createStore never syncs a key that has no sync toggle.
  const auto = autosave<string>("voice", () => ta.value, 400);
  ta.value = auto.saved ?? "";
  auto.baseline();
  ta.addEventListener("input", auto.schedule);

  const append = (text: string) => {
    if (!text) return;
    const sep = ta.value && !/[\s]$/.test(ta.value) ? " " : "";
    ta.value += sep + text;
    ta.scrollTop = ta.scrollHeight;
    auto.schedule();
  };

  function startSpeech() {
    if (!SR) return;
    rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = navigator.language || "en-AU";
    rec.onresult = (e: any) => {
      let intr = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) append(r[0].transcript.trim());
        else intr += r[0].transcript;
      }
      if (interim) interim.textContent = intr;
    };
    rec.onerror = (e: any) => {
      const messages: Record<string, string> = {
        "not-allowed": "Microphone blocked — allow mic access (padlock icon in the address bar), then press Record again.",
        "service-not-allowed": "Speech service blocked by the browser.",
        "no-speech": "No speech detected — keep talking.",
        "audio-capture": "No microphone found.",
        "network": "Speech service unreachable — live transcription needs an internet connection.",
        "aborted": mediaRec
          ? "Transcription was cut off by the audio recording — on this device the mic can't do both. Untick 'keep an audio recording' and press Record again."
          : "Transcription stopped — press Record to restart.",
      };
      if (status) status.textContent = messages[e.error] || ("Speech error: " + e.error);
      // Fatal errors shouldn't silently restart in a loop.
      if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture" || e.error === "aborted") {
        listening = false;
        if (recBtn) recBtn.textContent = "Record";
      }
    };
    rec.onstart = () => { restarts = 0; if (status) status.textContent = "Listening…"; };
    rec.onend = () => {
      // Continuous recognition times out on silence (~60s) — restart while the
      // user still wants to listen, but back off if it dies instantly in a loop
      // (mic contention) instead of spinning forever.
      if (!listening) return;
      if (++restarts > 30) {
        listening = false;
        if (recBtn) recBtn.textContent = "Record";
        if (status) status.textContent = "Transcription keeps stopping — check mic access, or untick audio recording and try again.";
        return;
      }
      try { rec.start(); } catch { /* restart race — ignore */ }
    };
    try {
      rec.start();
    } catch (err: any) {
      if (status) status.textContent = "Couldn't start transcription: " + (err?.message || err);
    }
  }

  async function start() {
    listening = true;
    restarts = 0;
    mediaRec = null;
    if (recBtn) recBtn.innerHTML = '<span class="rec-dot"></span>Stop';
    if (status) status.textContent = "Listening…";
    // Audio capture is opt-in: on many phones getUserMedia steals the mic from
    // SpeechRecognition and live transcription silently dies. Transcription is
    // the headline feature, so it wins by default.
    if (keepAudio?.checked) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunks = [];
        mediaRec = new MediaRecorder(stream);
        mediaRec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        mediaRec.onstop = () => {
          const blob = new Blob(chunks, { type: mediaRec?.mimeType || "audio/webm" });
          const dl = document.getElementById("dl-audio") as HTMLButtonElement | null;
          if (dl) {
            dl.hidden = false;
            dl.onclick = () => download(`voice-${new Date().toISOString().slice(0, 10)}.webm`, URL.createObjectURL(blob));
          }
          stream?.getTracks().forEach((t) => t.stop());
        };
        mediaRec.start();
      } catch { /* audio optional — transcription still works */ }
    }
    startSpeech();
  }

  function stop() {
    listening = false;
    if (recBtn) recBtn.textContent = "Record";
    if (status) status.textContent = "";
    if (interim) interim.textContent = "";
    try { rec && rec.stop(); } catch { /* */ }
    try { if (mediaRec && mediaRec.state !== "inactive") mediaRec.stop(); } catch { /* */ }
  }

  recBtn?.addEventListener("click", () => (listening ? stop() : start()));
  document.getElementById("stamp")?.addEventListener("click", () => {
    append((ta.value && !ta.value.endsWith("\n") ? "\n" : "") + `[${new Date().toLocaleTimeString("en-AU")}] `);
    ta.focus();
  });
  document.getElementById("clear")?.addEventListener("click", () => {
    if (!ta.value) return;
    const before = ta.value;
    ta.value = "";
    auto.saveNow();
    showUndo("Transcript cleared.", () => { ta.value = before; auto.saveNow(); }, { watch: ta });
  });
  document.getElementById("txt")?.addEventListener("click", () =>
    download(`voice-notes-${new Date().toISOString().slice(0, 10)}.txt`, URL.createObjectURL(new Blob([ta.value], { type: "text/plain" }))));
  document.getElementById("email")?.addEventListener("click", () => {
    location.href = `mailto:?subject=${encodeURIComponent("Voice notes")}&body=${encodeURIComponent(ta.value)}`;
  });
  document.getElementById("copy")?.addEventListener("click", () => void copyText(ta.value));

  const captureInput = document.getElementById("capture-files") as HTMLInputElement | null;
  const captureGallery = document.getElementById("capture-gallery");
  const captureExport = document.getElementById("capture-export") as HTMLButtonElement | null;
  type CapturePhoto = { file: File; url: string; note: string };
  const photos: CapturePhoto[] = [];

  const renderCaptures = () => {
    if (!captureGallery) return;
    captureGallery.textContent = "";
    photos.forEach((photo, index) => {
      const card = document.createElement("article");
      card.className = "capture-card";
      const image = document.createElement("img");
      image.src = photo.url;
      image.alt = `Capture ${index + 1}: ${photo.file.name}`;
      const note = document.createElement("input");
      note.type = "text";
      note.placeholder = "What this photo shows";
      note.setAttribute("aria-label", `Photo ${index + 1} description`);
      note.value = photo.note;
      note.addEventListener("input", () => { photo.note = note.value; });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.addEventListener("click", () => {
        URL.revokeObjectURL(photo.url);
        photos.splice(index, 1);
        renderCaptures();
      });
      card.append(image, note, remove);
      captureGallery.appendChild(card);
    });
    if (captureExport) captureExport.disabled = photos.length === 0;
  };

  captureInput?.addEventListener("change", () => {
    Array.from(captureInput.files || []).forEach((file) => {
      if (file.type.startsWith("image/")) photos.push({ file, url: URL.createObjectURL(file), note: "" });
    });
    captureInput.value = "";
    renderCaptures();
  });

  captureExport?.addEventListener("click", () => {
    const checked = Array.from(document.querySelectorAll<HTMLInputElement>("#capture-checklist input:checked")).map((box) => box.value);
    const manifest = {
      version: 1,
      capturedAt: new Date().toISOString(),
      area: (document.getElementById("capture-zone") as HTMLInputElement | null)?.value.trim() || "",
      reference: (document.getElementById("capture-reference") as HTMLInputElement | null)?.value.trim() || "",
      coverage: checked,
      measurementNotice: "Reference only — dimensions are not verified.",
      photos: photos.map((photo, index) => ({ order: index + 1, filename: photo.file.name, type: photo.file.type, bytes: photo.file.size, note: photo.note })),
    };
    download(`site-capture-${new Date().toISOString().slice(0, 10)}.json`, URL.createObjectURL(new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" })));
  });
}
