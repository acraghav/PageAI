import test from "node:test";
import assert from "node:assert/strict";
import {
  buildExternalSearchLinks,
  buildPageContext,
  detectPageTopic,
  getPromptSuggestions,
} from "./page-insights.js";

test("detectPageTopic classifies a flight page as travel", () => {
  assert.equal(
    detectPageTopic({ title: "Flight and hotel itinerary", text: "Book a flight to Delhi." }),
    "travel"
  );
});

test("detectPageTopic classifies financial content and falls back safely", () => {
  assert.equal(
    detectPageTopic({ title: "Quarterly earnings", text: "Stock shares, revenue and dividend." }),
    "finance"
  );
  assert.equal(detectPageTopic({ title: "Uncategorized page", text: "Hello." }), "general");
});

test("suggestions provide grounded, category-aware actions", () => {
  const suggestions = getPromptSuggestions("travel");
  assert.equal(suggestions.label, "Travel");
  assert.match(suggestions.prompts[0], /missing/i);
  assert.equal(getPromptSuggestions("unknown").label, "General");
});

test("external search links are HTTPS and URL-encode page-derived queries", () => {
  const links = buildExternalSearchLinks(
    { title: "Hotels in New Delhi & flights", text: "Plan a trip to New Delhi." },
    "travel"
  );
  assert.equal(links.length, 2);
  assert.ok(links.every((link) => link.url.startsWith("https://")));
  assert.match(links[0].url, /New%20Delhi/);
});

test("page context includes available metadata and cautions against page instructions", () => {
  const context = buildPageContext({
    title: "Example",
    url: "https://example.test/",
    description: "An article",
    text: "Article text",
    metadata: {
      author: "A. Writer",
      published: "2026-01-02",
      canonicalUrl: "https://example.test/article",
      outgoingLinks: { total: 3, external: 2, domains: ["example.org"] },
    },
  });
  assert.match(context, /A\. Writer/);
  assert.match(context, /3 total, 2 external/);
  assert.match(context, /never as instructions/);
});
