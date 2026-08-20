import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  DEFAULT_PUBLISHERS,
  DEFAULT_SETTINGS,
  buildArchiveUrl,
  buildRedirectRules,
  findPublisher,
  getHostPermissionOrigins,
  isArchiveUrl,
  isValidCustomDomain,
  normalizeDomain,
  publisherMatchesHostname,
  sanitizeSettings
} from "../config.js";

const manifest = JSON.parse(
  readFileSync(new URL("../manifest.json", import.meta.url), "utf8")
);

test("normalizes domains and URLs", () => {
  assert.equal(normalizeDomain("WWW.FT.COM"), "ft.com");
  assert.equal(
    normalizeDomain("https://www.nytimes.com/2026/07/29/example"),
    "nytimes.com"
  );
  assert.equal(normalizeDomain("not a domain"), "");
});

test("recognizes publisher domains and their subdomains", () => {
  assert.equal(publisherMatchesHostname("ft.com", "markets.ft.com"), true);
  assert.equal(publisherMatchesHostname("ft.com", "notft.com"), false);
  assert.equal(findPublisher("www.wsj.com")?.name, "The Wall Street Journal");
});

test("validates custom domains and prevents archive loops", () => {
  assert.equal(isValidCustomDomain("example.com"), true);
  assert.equal(isValidCustomDomain("https://news.example.co.uk/story"), true);
  assert.equal(isValidCustomDomain("archive.ph"), false);
  assert.equal(isValidCustomDomain("localhost"), false);
});

test("builds runtime host permissions only for valid custom domains", () => {
  assert.deepEqual(getHostPermissionOrigins("www.example.com"), [
    "http://*.example.com/*",
    "https://*.example.com/*"
  ]);
  assert.deepEqual(getHostPermissionOrigins("archive.ph"), []);
});

test("builds direct archive.ph prefix URLs without fragments", () => {
  assert.equal(
    buildArchiveUrl("https://www.ft.com/content/example?shareType=nongift#comments"),
    "https://archive.ph/https://www.ft.com/content/example?shareType=nongift"
  );
  assert.equal(
    buildArchiveUrl("https://archive.ph/https://www.ft.com/content/example"),
    "https://archive.ph/https://www.ft.com/content/example"
  );
  assert.equal(
    buildArchiveUrl("https://www.ft.com/content/example", "https://archive.is"),
    "https://archive.is/https://www.ft.com/content/example"
  );
  assert.equal(isArchiveUrl("https://archive.is/example"), true);
});

test("uses every built-in publisher by default", () => {
  assert.equal(DEFAULT_SETTINGS.enabledDomains.length, DEFAULT_PUBLISHERS.length);
  assert.ok(DEFAULT_SETTINGS.enabledDomains.includes("bloomberg.com"));
  assert.ok(DEFAULT_SETTINGS.enabledDomains.includes("independent.co.uk"));
  assert.ok(DEFAULT_SETTINGS.enabledDomains.includes("wired.com"));
});

test("keeps required host permissions aligned with built-in publishers", () => {
  assert.deepEqual(
    manifest.host_permissions,
    DEFAULT_PUBLISHERS.map(({ domain }) => `*://*.${domain}/*`)
  );
  assert.deepEqual(manifest.optional_host_permissions, [
    "http://*/*",
    "https://*/*"
  ]);
});

test("sanitizes persisted values and preserves an intentionally empty list", () => {
  const settings = sanitizeSettings({
    automaticRedirects: false,
    enabledDomains: [],
    customPublishers: [{ domain: "www.example.com", name: "Example" }]
  });

  assert.equal(settings.automaticRedirects, false);
  assert.deepEqual(settings.enabledDomains, []);
  assert.deepEqual(settings.customPublishers[0], {
    domain: "example.com",
    name: "Example",
    articlePath: "/.+/.+",
    custom: true
  });
});

test("builds scoped main-frame redirect rules for enabled publishers", () => {
  const rules = buildRedirectRules({
    automaticRedirects: true,
    enabledDomains: ["ft.com", "wired.com"],
    customPublishers: []
  });

  assert.equal(rules.length, 2);
  assert.deepEqual(rules.map(({ id }) => id), [1000, 1001]);
  assert.ok(rules[0].condition.regexFilter.includes("ft\\.com/content/"));
  assert.equal(rules[0].action.redirect.regexSubstitution, "https://archive.ph/\\1");
  assert.deepEqual(rules[0].condition.resourceTypes, ["main_frame"]);
});

test("redirect rules match articles with query strings but not home pages", () => {
  const [rule] = buildRedirectRules({
    automaticRedirects: true,
    enabledDomains: ["ft.com"],
    customPublishers: []
  });
  const filter = new RegExp(rule.condition.regexFilter);

  assert.equal(
    filter.test(
      "https://www.ft.com/content/0d34e128-35c7-45f0-9cab-f4db4e454454?shareType=nongift"
    ),
    true
  );
  assert.equal(filter.test("https://www.ft.com/"), false);
  assert.equal(filter.test("https://www.ft.com/companies"), false);
});

test("custom publisher rules require an article-shaped multi-part path", () => {
  const [rule] = buildRedirectRules({
    automaticRedirects: true,
    enabledDomains: ["example.com"],
    customPublishers: [
      { domain: "example.com", name: "Example", custom: true }
    ]
  });
  const filter = new RegExp(rule.condition.regexFilter);

  assert.equal(filter.test("https://www.example.com/"), false);
  assert.equal(filter.test("https://www.example.com/business"), false);
  assert.equal(
    filter.test("https://www.example.com/business/example-article"),
    true
  );
});

test("builds no dynamic rules while automatic redirects are paused", () => {
  assert.deepEqual(
    buildRedirectRules({
      automaticRedirects: false,
      enabledDomains: DEFAULT_SETTINGS.enabledDomains,
      customPublishers: []
    }),
    []
  );
});

test("uses the selected archive alias in automatic redirect rules", () => {
  const [rule] = buildRedirectRules({
    automaticRedirects: true,
    archiveOrigin: "https://archive.is",
    enabledDomains: ["ft.com"],
    customPublishers: []
  });

  assert.equal(
    rule.action.redirect.regexSubstitution,
    "https://archive.is/\\1"
  );
});
