export const ARCHIVE_ORIGIN = "https://archive.ph";
export const ARCHIVE_SERVICES = Object.freeze([
  { origin: "https://archive.ph", name: "archive.ph (preferred)" },
  { origin: "https://archive.is", name: "archive.is" },
  { origin: "https://archive.li", name: "archive.li" }
]);

const ANY_ARTICLE_PATH = "/.+/.+";

export const DEFAULT_PUBLISHERS = Object.freeze([
  {
    domain: "ft.com",
    name: "Financial Times",
    articlePath: "/content/.+"
  },
  {
    domain: "wsj.com",
    name: "The Wall Street Journal",
    articlePath: "/articles/.+"
  },
  {
    domain: "nytimes.com",
    name: "The New York Times",
    articlePath:
      "/([0-9]{4}/[0-9]{2}/[0-9]{2}|interactive/[0-9]{4})/.+"
  },
  {
    domain: "economist.com",
    name: "The Economist",
    articlePath: "/.+/[0-9]{4}/[0-9]{2}/[0-9]{2}/.+"
  },
  {
    domain: "independent.co.uk",
    name: "The Independent",
    articlePath: "/.+-b[0-9]+\\.html.*"
  },
  {
    domain: "bloomberg.com",
    name: "Bloomberg",
    articlePath: "/(news/articles|features)/.+"
  },
  {
    domain: "wired.com",
    name: "Wired",
    articlePath: "/story/.+"
  },
  {
    domain: "businessinsider.com",
    name: "Business Insider",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "theinformation.com",
    name: "The Information",
    articlePath: "/articles/.+"
  },
  {
    domain: "fortune.com",
    name: "Fortune",
    articlePath: "/([0-9]{4}/[0-9]{2}/[0-9]{2}|article)/.+"
  },
  {
    domain: "forbes.com",
    name: "Forbes",
    articlePath: "/sites/.+"
  },
  {
    domain: "fastcompany.com",
    name: "Fast Company",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "hbr.org",
    name: "Harvard Business Review",
    articlePath: "/[0-9]{4}/[0-9]{2}/.+"
  },
  {
    domain: "barrons.com",
    name: "Barron's",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "technologyreview.com",
    name: "MIT Technology Review",
    articlePath: "/[0-9]{4}/[0-9]{2}/[0-9]{2}/.+"
  },
  {
    domain: "theatlantic.com",
    name: "The Atlantic",
    articlePath: "/.+/archive/[0-9]{4}/[0-9]{2}/.+"
  },
  {
    domain: "newyorker.com",
    name: "The New Yorker",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "washingtonpost.com",
    name: "The Washington Post",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "latimes.com",
    name: "Los Angeles Times",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "nymag.com",
    name: "New York Magazine",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "time.com",
    name: "Time",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "thetimes.co.uk",
    name: "The Times",
    articlePath: "/article/.+"
  },
  {
    domain: "telegraph.co.uk",
    name: "The Telegraph",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "vanityfair.com",
    name: "Vanity Fair",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "foreignpolicy.com",
    name: "Foreign Policy",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "foreignaffairs.com",
    name: "Foreign Affairs",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "nationalgeographic.com",
    name: "National Geographic",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "rollingstone.com",
    name: "Rolling Stone",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "spectator.co.uk",
    name: "The Spectator",
    articlePath: "/article/.+"
  },
  {
    domain: "newrepublic.com",
    name: "The New Republic",
    articlePath: "/article/.+"
  },
  {
    domain: "newstatesman.com",
    name: "New Statesman",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "asia.nikkei.com",
    name: "Nikkei Asia",
    articlePath: ANY_ARTICLE_PATH
  },
  {
    domain: "scmp.com",
    name: "South China Morning Post",
    articlePath: ANY_ARTICLE_PATH
  }
]);

export const DEFAULT_SETTINGS = Object.freeze({
  automaticRedirects: true,
  archiveOrigin: ARCHIVE_ORIGIN,
  enabledDomains: DEFAULT_PUBLISHERS.map(({ domain }) => domain),
  customPublishers: []
});

const BLOCKED_DOMAINS = new Set([
  "archive.is",
  "archive.li",
  "archive.md",
  "archive.ph",
  "archive.today",
  "archive.vn"
]);

export function normalizeDomain(value) {
  const input = String(value ?? "").trim().toLowerCase();

  if (!input) {
    return "";
  }

  try {
    const candidate = input.includes("://") ? input : `https://${input}`;
    return new URL(candidate).hostname.replace(/^www\./, "").replace(/\.$/, "");
  } catch {
    return "";
  }
}

export function isValidCustomDomain(value) {
  const domain = normalizeDomain(value);
  return (
    Boolean(domain) &&
    !BLOCKED_DOMAINS.has(domain) &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)
  );
}

export function getHostPermissionOrigins(value) {
  const domain = normalizeDomain(value);

  if (!isValidCustomDomain(domain)) {
    return [];
  }

  return [`http://*.${domain}/*`, `https://*.${domain}/*`];
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function publisherMatchesHostname(publisherDomain, hostname) {
  const domain = normalizeDomain(publisherDomain);
  const normalizedHostname = normalizeDomain(hostname);
  return (
    normalizedHostname === domain || normalizedHostname.endsWith(`.${domain}`)
  );
}

export function getAllPublishers(settings) {
  const customPublishers = Array.isArray(settings?.customPublishers)
    ? settings.customPublishers
    : [];
  const seen = new Set();

  return [...DEFAULT_PUBLISHERS, ...customPublishers]
    .map((publisher) => ({
      domain: normalizeDomain(publisher.domain),
      name: String(publisher.name || normalizeDomain(publisher.domain)),
      articlePath: publisher.articlePath || ANY_ARTICLE_PATH,
      custom: Boolean(publisher.custom)
    }))
    .filter(({ domain }) => {
      if (!domain || seen.has(domain)) {
        return false;
      }

      seen.add(domain);
      return true;
    });
}

export function findPublisher(hostname, settings = DEFAULT_SETTINGS) {
  return (
    getAllPublishers(settings).find(({ domain }) =>
      publisherMatchesHostname(domain, hostname)
    ) ?? null
  );
}

export function sanitizeSettings(stored = {}) {
  const customPublishers = Array.isArray(stored.customPublishers)
    ? stored.customPublishers
        .map((publisher) => {
          const domain = normalizeDomain(publisher?.domain);
          return {
            domain,
            name: String(publisher?.name || domain),
            articlePath: ANY_ARTICLE_PATH,
            custom: true
          };
        })
        .filter(({ domain }) => isValidCustomDomain(domain))
    : [];

  const knownDomains = new Set(
    [...DEFAULT_PUBLISHERS, ...customPublishers].map(({ domain }) => domain)
  );
  const storedEnabledDomains = Array.isArray(stored.enabledDomains)
    ? stored.enabledDomains.map(normalizeDomain).filter((domain) => knownDomains.has(domain))
    : DEFAULT_SETTINGS.enabledDomains;

  return {
    automaticRedirects:
      typeof stored.automaticRedirects === "boolean"
        ? stored.automaticRedirects
        : DEFAULT_SETTINGS.automaticRedirects,
    archiveOrigin: ARCHIVE_SERVICES.some(
      ({ origin }) => origin === stored.archiveOrigin
    )
      ? stored.archiveOrigin
      : DEFAULT_SETTINGS.archiveOrigin,
    enabledDomains: [...new Set(storedEnabledDomains)],
    customPublishers
  };
}

export function isWebUrl(value) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

export function isArchiveUrl(value) {
  if (!isWebUrl(value)) {
    return false;
  }

  return BLOCKED_DOMAINS.has(normalizeDomain(new URL(value).hostname));
}

export function buildArchiveUrl(value, archiveOrigin = ARCHIVE_ORIGIN) {
  if (!isWebUrl(value) || isArchiveUrl(value)) {
    return value;
  }

  const original = new URL(value);
  original.hash = "";
  const selectedOrigin = ARCHIVE_SERVICES.some(
    ({ origin }) => origin === archiveOrigin
  )
    ? archiveOrigin
    : ARCHIVE_ORIGIN;
  return `${selectedOrigin}/${original.href}`;
}

export function buildRedirectRule(
  publisher,
  index,
  archiveOrigin = ARCHIVE_ORIGIN
) {
  const domainPattern = escapeRegex(publisher.domain);
  const articlePath = publisher.articlePath || ANY_ARTICLE_PATH;

  return {
    id: 1000 + index,
    priority: 1,
    action: {
      type: "redirect",
      redirect: {
        regexSubstitution: `${archiveOrigin}/\\1`
      }
    },
    condition: {
      regexFilter: `^(https?://(www\\.)?${domainPattern}${articlePath})$`,
      resourceTypes: ["main_frame"]
    }
  };
}

export function buildRedirectRules(settings) {
  const cleanSettings = sanitizeSettings(settings);

  if (!cleanSettings.automaticRedirects) {
    return [];
  }

  const enabledDomains = new Set(cleanSettings.enabledDomains);
  return getAllPublishers(cleanSettings)
    .filter(({ domain }) => enabledDomains.has(domain))
    .map((publisher, index) =>
      buildRedirectRule(publisher, index, cleanSettings.archiveOrigin)
    );
}
