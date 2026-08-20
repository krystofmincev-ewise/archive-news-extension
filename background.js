import { buildRedirectRules, sanitizeSettings } from "./config.js";

const MANAGED_RULE_ID_MIN = 1000;
const MANAGED_RULE_ID_MAX = 1999;
let synchronizationQueue = Promise.resolve();

async function synchronizeRedirectRules() {
  const stored = await chrome.storage.local.get();
  const settings = sanitizeSettings(stored);
  const currentRules = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = currentRules
    .map(({ id }) => id)
    .filter((id) => id >= MANAGED_RULE_ID_MIN && id <= MANAGED_RULE_ID_MAX);

  const candidateRules = buildRedirectRules(settings);
  const supportResults = await Promise.all(
    candidateRules.map(({ condition }) =>
      chrome.declarativeNetRequest.isRegexSupported({
        regex: condition.regexFilter,
        isCaseSensitive: false,
        requireCapturing: true
      })
    )
  );
  const supportedRules = candidateRules.filter(
    (_rule, index) => supportResults[index].isSupported
  );

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds,
    addRules: supportedRules
  });
}

function queueRuleSynchronization() {
  synchronizationQueue = synchronizationQueue
    .then(synchronizeRedirectRules)
    .catch((error) => {
      console.error("Archive News could not update redirect rules.", error);
    });
}

chrome.runtime.onInstalled.addListener(() => {
  queueRuleSynchronization();
});

chrome.runtime.onStartup.addListener(() => {
  queueRuleSynchronization();
});

chrome.storage.onChanged.addListener((_changes, areaName) => {
  if (areaName === "local") {
    queueRuleSynchronization();
  }
});

queueRuleSynchronization();
