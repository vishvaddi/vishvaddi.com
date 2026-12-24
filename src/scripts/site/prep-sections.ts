function openTarget(): void {
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  let opened = false;
  for (let el: HTMLElement | null = target; el; el = el.parentElement) {
    if (el instanceof HTMLDetailsElement && !el.open) {
      el.open = true;
      opened = true;
    }
  }
  if (opened) target.scrollIntoView();
}

let printOpened: HTMLDetailsElement[] = [];
let printShown: HTMLElement[] = [];

window.addEventListener("beforeprint", () => {
  printOpened = Array.from(document.querySelectorAll<HTMLDetailsElement>("main details:not([open]):not(.no-print)"));
  printShown = Array.from(document.querySelectorAll<HTMLElement>("main [data-print-section][hidden]"));
  printOpened.forEach((d) => (d.open = true));
  printShown.forEach((s) => (s.hidden = false));
});
window.addEventListener("afterprint", () => {
  printOpened.forEach((d) => (d.open = false));
  printShown.forEach((s) => (s.hidden = true));
  printOpened = [];
  printShown = [];
});

function showConnection(): void {
  const offline = !navigator.onLine;
  document.querySelectorAll<HTMLElement>("[data-offline-note]").forEach((el) => (el.hidden = !offline));
  document.querySelectorAll<HTMLElement>("[data-online-only]").forEach((el) => (el.hidden = offline));
}

window.addEventListener("hashchange", openTarget);
window.addEventListener("online", showConnection);
window.addEventListener("offline", showConnection);
openTarget();
showConnection();
