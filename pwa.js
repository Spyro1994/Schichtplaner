'use strict';
(() => {
  const install = document.getElementById('pwaInstall');
  const status = document.getElementById('pwaStatus');
  const persist = document.getElementById('pwaPersist');
  const persistStatus = document.getElementById('pwaPersistStatus');
  if (!install || !status || !persist || !persistStatus) return;
  let promptEvent = null;
  let registration = null;
  let installFailed = false;
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const canRegister = ('serviceWorker' in navigator) && window.isSecureContext &&
    ['https:', 'http:'].includes(location.protocol);
  const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function showState() {
    install.hidden = !promptEvent || standalone();
    if (!canRegister) {
      status.textContent = 'Die Installations- und Offline-Funktion benötigt das vollständige App-Paket auf einer HTTPS-Website (oder localhost). Die HTML-Datei bleibt direkt nutzbar.';
    } else if (registration?.waiting) {
      status.textContent = 'Update bereit. Speichere offene Eingaben und schließe alle ShiftVario-Fenster. Beim nächsten Öffnen wird die neue Version aktiv.';
    } else if (registration?.active && navigator.serviceWorker.controller) {
      status.textContent = standalone() ? 'App installiert. Offline-Nutzung eingerichtet.' :
        'Offline-Nutzung eingerichtet. ' + (isAppleMobile ? 'In Safari: Teilen → Zum Home-Bildschirm.' : 'Wenn angeboten, installiere die App über die Schaltfläche oder das Browsermenü.');
    } else if (installFailed) {
      status.textContent = 'Offline-Nutzung konnte nicht eingerichtet werden. Bitte prüfe, ob das vollständige Paket online verfügbar ist.';
    } else if (registration) {
      status.textContent = 'Offline-Nutzung wird eingerichtet. Bitte diese Seite online geöffnet lassen.';
    } else {
      status.textContent = 'Offline-Nutzung wird geprüft …';
    }
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
    showState();
  });
  install.addEventListener('click', async () => {
    if (!promptEvent) return;
    const event = promptEvent;
    promptEvent = null;
    install.hidden = true;
    try {
      await event.prompt();
      await event.userChoice;
    } catch { /* Installation can be cancelled by the browser. */ }
    showState();
  });
  window.addEventListener('appinstalled', () => {
    promptEvent = null;
    showState();
  });
  if (canRegister) {
    navigator.serviceWorker.register('./service-worker.js', {scope:'./', updateViaCache:'none'}).then(reg => {
      registration = reg;
      const watch = () => {
        const worker = reg.installing;
        if (worker) {
          installFailed = false;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'redundant' && !reg.active) installFailed = true;
            showState();
          });
        }
        showState();
      };
      reg.addEventListener('updatefound', watch);
      navigator.serviceWorker.addEventListener('controllerchange', showState);
      // A regular page load checks for newer releases without replacing the open page.
      reg.update().catch(() => {});
      watch();
    }).catch(() => {
      status.textContent = 'Offline-Nutzung konnte nicht eingerichtet werden. Bitte prüfe, ob das vollständige Paket online verfügbar ist.';
    });
  }
  if (navigator.storage?.persisted && navigator.storage?.persist) {
    navigator.storage.persisted().then(granted => {
      persist.hidden = granted;
      persistStatus.textContent = granted ? 'Browser-Speicher ist gegen automatische Bereinigung geschützt. Eine externe Sicherung bleibt nötig.' : '';
    }).catch(() => { persist.hidden = false; });
    persist.addEventListener('click', async () => {
      try {
        const granted = await navigator.storage.persist();
        persist.hidden = granted;
        persistStatus.textContent = granted ?
          'Browser-Speicher ist gegen automatische Bereinigung geschützt. Eine externe Sicherung bleibt nötig.' :
          'Der Browser hat keinen zusätzlichen Speicherschutz gewährt. Bitte sichere deine Daten regelmäßig.';
      } catch {
        persistStatus.textContent = 'Zusätzlicher Speicherschutz ist in diesem Browser nicht verfügbar.';
      }
    });
  }
  showState();
})();
