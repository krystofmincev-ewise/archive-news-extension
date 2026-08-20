const testUrl =
  "https://www.ft.com/content/e8e3a60a-059c-45b5-bbe3-49add14fd343?archive-news-diagnostic=1";

const [hasFtAccess, rules, matchOutcome] = await Promise.all([
  chrome.permissions.contains({ origins: ["https://*.ft.com/*"] }),
  chrome.declarativeNetRequest.getDynamicRules(),
  chrome.declarativeNetRequest.testMatchOutcome({
    url: testUrl,
    type: "main_frame"
  })
]);

document.querySelector("#result").textContent = JSON.stringify(
  {
    hasFtAccess,
    dynamicRuleCount: rules.length,
    ftRuleInstalled: rules.some(({ id }) => id === 1000),
    ftRuleMatched: matchOutcome.matchedRules.some(({ ruleId }) => ruleId === 1000)
  },
  null,
  2
);
