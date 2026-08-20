import {
  buildArchiveUrl,
  findPublisher,
  isArchiveUrl,
  isWebUrl,
  sanitizeSettings
} from "./config.js";

async function initializePopup() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const settings = sanitizeSettings(await chrome.storage.local.get());
  const automaticToggle = document.querySelector("#automatic-redirects");
  const siteToggleRow = document.querySelector("#site-toggle-row");
  const siteToggle = document.querySelector("#site-toggle");
  const siteToggleLabel = document.querySelector("#site-toggle-label");
  const source = document.querySelector("#source");
  const status = document.querySelector("#status");
  const openButton = document.querySelector("#open-archive");
  const manageButton = document.querySelector("#manage-sites");

  automaticToggle.checked = settings.automaticRedirects;

  automaticToggle.addEventListener("change", async () => {
    await chrome.storage.local.set({
      automaticRedirects: automaticToggle.checked
    });
    status.textContent = automaticToggle.checked
      ? "Automatic article redirects are on."
      : "Automatic article redirects are paused.";
  });

  manageButton.addEventListener("click", () => {
    void chrome.runtime.openOptionsPage();
  });

  if (!tab?.url || !isWebUrl(tab.url)) {
    source.textContent = "No web page selected";
    status.textContent = "Open an article, then use Archive News.";
    openButton.disabled = true;
    return;
  }

  if (isArchiveUrl(tab.url)) {
    source.textContent = "archive.ph";
    status.textContent = "This page is already in the archive.";
    openButton.disabled = true;
    openButton.textContent = "Already viewing archive.ph";
    return;
  }

  const parsed = new URL(tab.url);
  const publisher = findPublisher(parsed.hostname, settings);

  source.textContent = publisher?.name ?? parsed.hostname.replace(/^www\./, "");
  status.textContent = publisher
    ? "Ready to open this page through archive.ph."
    : "You can archive this page manually or add its site.";

  openButton.textContent =
    `Open this page in ${new URL(settings.archiveOrigin).hostname}`;
  openButton.addEventListener("click", async () => {
    await chrome.tabs.update(tab.id, {
      url: buildArchiveUrl(tab.url, settings.archiveOrigin)
    });
    window.close();
  });

  if (publisher) {
    const enabledDomains = new Set(settings.enabledDomains);
    siteToggleRow.hidden = false;
    siteToggle.checked = enabledDomains.has(publisher.domain);
    siteToggleLabel.textContent = `Auto-redirect ${publisher.name}`;

    siteToggle.addEventListener("change", async () => {
      if (siteToggle.checked) {
        enabledDomains.add(publisher.domain);
      } else {
        enabledDomains.delete(publisher.domain);
      }

      await chrome.storage.local.set({
        enabledDomains: [...enabledDomains]
      });
    });
  }
}

void initializePopup();
