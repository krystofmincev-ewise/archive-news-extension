import {
  DEFAULT_SETTINGS,
  findPublisher,
  getAllPublishers,
  getHostPermissionOrigins,
  isValidCustomDomain,
  normalizeDomain,
  sanitizeSettings
} from "./config.js";

let settings;

async function saveSettings(patch) {
  settings = sanitizeSettings({ ...settings, ...patch });
  await chrome.storage.local.set(settings);
  renderPublishers();
}

function renderPublishers() {
  const list = document.querySelector("#publisher-list");
  const template = document.querySelector("#publisher-row-template");
  const enabledDomains = new Set(settings.enabledDomains);
  const publishers = getAllPublishers(settings);

  list.replaceChildren();

  for (const publisher of publishers) {
    const row = template.content.firstElementChild.cloneNode(true);
    const toggle = row.querySelector(".publisher-toggle");
    const removeButton = row.querySelector(".remove-button");

    row.querySelector(".publisher-name").textContent = publisher.name;
    row.querySelector(".publisher-domain").textContent = publisher.domain;
    toggle.checked = enabledDomains.has(publisher.domain);
    toggle.addEventListener("change", () => {
      if (toggle.checked) {
        enabledDomains.add(publisher.domain);
      } else {
        enabledDomains.delete(publisher.domain);
      }

      void saveSettings({ enabledDomains: [...enabledDomains] });
    });

    if (publisher.custom) {
      removeButton.hidden = false;
      removeButton.addEventListener("click", async () => {
        await chrome.permissions.remove({
          origins: getHostPermissionOrigins(publisher.domain)
        });
        enabledDomains.delete(publisher.domain);
        await saveSettings({
          customPublishers: settings.customPublishers.filter(
            ({ domain }) => domain !== publisher.domain
          ),
          enabledDomains: [...enabledDomains]
        });
      });
    }

    list.append(row);
  }

  document.querySelector("#publisher-count").textContent =
    `${enabledDomains.size} of ${publishers.length} enabled`;
}

async function initializeOptions() {
  settings = sanitizeSettings(await chrome.storage.local.get());
  const form = document.querySelector("#add-site-form");
  const archiveOrigin = document.querySelector("#archive-origin");
  const domainInput = document.querySelector("#domain-input");
  const message = document.querySelector("#message");

  renderPublishers();
  archiveOrigin.value = settings.archiveOrigin;

  archiveOrigin.addEventListener("change", async () => {
    await saveSettings({ archiveOrigin: archiveOrigin.value });
    message.textContent =
      `${new URL(archiveOrigin.value).hostname} will be used for new redirects.`;
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const domain = normalizeDomain(domainInput.value);

    if (!isValidCustomDomain(domain)) {
      message.textContent = "Enter a valid publisher domain.";
      return;
    }

    const existing = findPublisher(domain, settings);

    if (existing) {
      await saveSettings({
        enabledDomains: [...new Set([...settings.enabledDomains, existing.domain])]
      });
      message.textContent = `${existing.name} is enabled.`;
      domainInput.value = "";
      return;
    }

    const permissionGranted = await chrome.permissions.request({
      origins: getHostPermissionOrigins(domain)
    });

    if (!permissionGranted) {
      message.textContent =
        `${domain} was not added because site access was not granted.`;
      return;
    }

    const customPublisher = {
      domain,
      name: domain,
      custom: true
    };

    await saveSettings({
      customPublishers: [...settings.customPublishers, customPublisher],
      enabledDomains: [...settings.enabledDomains, domain]
    });
    message.textContent = `${domain} was added and enabled.`;
    domainInput.value = "";
  });

  document.querySelector("#enable-all").addEventListener("click", () => {
    void saveSettings({
      enabledDomains: getAllPublishers(settings).map(({ domain }) => domain)
    });
  });

  document.querySelector("#disable-all").addEventListener("click", () => {
    void saveSettings({ enabledDomains: [] });
  });

  document
    .querySelector("#restore-defaults")
    .addEventListener("click", async () => {
      for (const { domain } of settings.customPublishers) {
        await chrome.permissions.remove({
          origins: getHostPermissionOrigins(domain)
        });
      }

      await saveSettings({
        enabledDomains: DEFAULT_SETTINGS.enabledDomains,
        customPublishers: []
      });
      message.textContent = "Built-in defaults restored.";
    });
}

void initializeOptions();
