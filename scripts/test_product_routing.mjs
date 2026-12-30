import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("../script.js", import.meta.url), "utf8");
const contact = await readFile(new URL("../contact.html", import.meta.url), "utf8");
const productSelect = contact.match(/<select name="product"[^>]*>([\s\S]*?)<\/select>/)?.[1] || "";
const productOptions = [...productSelect.matchAll(/<option value="([^"]*)"/g)].map((match) => ({ value: match[1] }));
const pathParser = source.slice(source.indexOf("const parseProductPagePath ="), source.indexOf("const currentPageTopic ="));
for (const locale of ["", "es/", "fr/", "pt/", "ru/", "zh-cn/"]) {
  for (const page of ["contact", "index"]) {
    const html = await readFile(new URL(`../${locale}${page}.html`, import.meta.url), "utf8");
    const quoteForm = html.match(/<form\b([^>]*data-quote-form[^>]*)>([\s\S]*?)<\/form>/);
    assert.ok(quoteForm, locale);
    assert.match(quoteForm[1], /\bmethod="post"/);
    assert.match(quoteForm[1], /\baction="\/api\/lead"/);
    assert.doesNotMatch(quoteForm[2], /\bform(?:method|action)=/i);
    assert.match(quoteForm[2], /<button[^>]*type="submit"[^>]*data-server-submit hidden disabled/);
    assert.match(quoteForm[2], /name="model" type="text" maxlength="120"/);
    assert.match(html, /<noscript><p>[^<]+<\/p><\/noscript>/);
  }
}
const definitions = source.slice(source.indexOf("const inquiryPrefillOptions ="), source.indexOf("const inquiryPrefill ="));
const routes = source.slice(source.indexOf("const getProductInterestForPath ="), source.indexOf("const inquiryContext ="));
const applyPrefill = source.slice(source.indexOf("const applyInquiryPrefill ="), source.indexOf("quoteForms.forEach(applyInquiryPrefill)"));

function routing(search = "", initial = {}) {
  const values = new Map(Object.entries(initial));
  const context = vm.createContext({
    URLSearchParams,
    isContactPage: true,
    window: { location: { search } },
    buyerPathStorageKey: "buyer",
    productDirectionStorageKey: "direction",
    productShortlistStorageKey: "shortlist",
    fabricShortlistStorageKey: "fabric",
    sessionStorage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key),
    },
  });
  vm.runInContext(`${pathParser}\n${definitions}\nconst inquiryPrefill = readInquiryPrefill();\n${routes}\n${applyPrefill}\nglobalThis.result = { inquiryPrefill, applyInquiryPrefill, getProductQuoteHref, getProductInterestForPath, readStoredProductDirection, readStoredProductShortlist, parseProductPagePath };`, context);
  return context.result;
}

const productCases = [
  ["private-label-gym-clothing", "gym_clothing", "Private label gym clothing"],
  ["custom-sublimated-teamwear", "sublimated_teamwear", "Custom sublimated teamwear"],
  ["volleyball-uniforms", "volleyball_uniforms", "Volleyball uniforms"],
  ["volleyball-teamwear", "volleyball_teamwear", "Volleyball teamwear program"],
  ["sports-bras", "sports_bras", "Custom sports bras"],
  ["compression-base-layers", "compression_layers", "Custom compression base layers"],
  ["track-field-uniforms", "track_field_uniforms", "Custom track and field uniforms"],
  ["outdoor-training-outerwear", "outdoor_outerwear", "Custom outdoor training outerwear"],
  ["yoga-wear", "yoga_wear", "Yoga wear"],
  ["training-wear", "training_wear", "Training wear"],
  ["athleisure", "athleisure", "Athleisure"],
  ["basketball-wear", "basketball_wear", "Basketball wear"],
  ["football-kits", "football_kits", "Football kits"],
  ["running-wear", "running_wear", "Running wear"],
  ["tennis-pickleball-apparel", "racket_sports", "Tennis and pickleball apparel"],
  ["golf-apparel", "golf_apparel", "Golf apparel"],
  ["baseball-softball-teamwear", "baseball_softball", "Baseball and softball teamwear"],
  ["swimwear-water-sports", "water_sports", "Swimwear and water sports"],
  ["combat-sports-apparel", "combat_sports", "Combat sports apparel"],
  ["accessories", "accessories", "Accessories"],
  ["esports-jerseys", "esports_jerseys", "Custom esports jerseys"],
];
for (const locale of ["", "fr", "es", "pt", "ru", "zh-cn"]) {
  for (const [slug, token, label] of productCases) {
    const prefix = locale ? `/${locale}` : "";
    const path = `${prefix}/products/${slug}.html`;
    const helpers = routing();
    assert.equal(helpers.getProductInterestForPath(path), label);
    const href = helpers.getProductQuoteHref(path);
    assert.equal(href, `${prefix}/contact.html?product=${token}#quote-form`);
    const query = new URL(href, "https://glorystarwears.com").search;
    const destination = routing(query);
    assert.equal(destination.inquiryPrefill.values.product, label);
    assert.equal(destination.inquiryPrefill.source, "product_quote_link");
    assert.ok(productOptions.some((option) => option.value === label), "Contact must expose a stable product option value");
    const product = { value: "", dataset: {}, options: productOptions };
    destination.applyInquiryPrefill({ elements: { namedItem: (name) => name === "product" ? product : null } });
    assert.equal(product.value, label, "The route must fill the real product value");
    product.value = "Other custom sportswear";
    destination.applyInquiryPrefill({ elements: { namedItem: () => product } });
    assert.equal(product.value, "Other custom sportswear", "A buyer's existing selection must be preserved");

    const stored = routing("", {
      direction: JSON.stringify({ label: "Requested garment direction", sourcePath: path, savedAt: Date.now() }),
      shortlist: JSON.stringify({ items: [{ slug, label, path }], savedAt: Date.now() }),
    });
    assert.equal(stored.readStoredProductDirection()?.sourcePath, path);
    assert.equal(stored.readStoredProductShortlist()[0]?.path, path, "Keep the actual language page for provenance");
    const buyerHref = helpers.getProductQuoteHref(path, "club_school_team");
    const buyerPrefill = routing(new URL(buyerHref, "https://glorystarwears.com").search).inquiryPrefill;
    assert.equal(buyerPrefill.values.product, label);
    assert.equal(buyerPrefill.values.buyer, "Club, school, or team");
  }
}

for (const path of [
  "https://example.com/products/private-label-gym-clothing.html",
  "//example.com/products/private-label-gym-clothing.html",
  "/fr/products/../private-label-gym-clothing.html",
  "/xx/products/private-label-gym-clothing.html",
  "/fr/products/private-label-gym-clothing.html?next=https://example.com",
  "/fr/products/%2e%2e.html",
]) {
  const stored = routing("", {
    direction: JSON.stringify({ label: "Invalid source", sourcePath: path, savedAt: Date.now() }),
    shortlist: JSON.stringify({ items: [{ slug: "private-label-gym-clothing", label: "Invalid source", path }], savedAt: Date.now() }),
  });
  assert.equal(stored.parseProductPagePath(path), null);
  assert.equal(stored.readStoredProductDirection(), null);
  assert.equal(stored.readStoredProductShortlist().length, 0);
  assert.equal(stored.getProductQuoteHref(path), "/contact.html#quote-form");
}

assert.equal(routing("?development=oem").inquiryPrefill.source, "development_quote_link");
assert.equal(routing("?development=unsure").inquiryPrefill.values.development, "Not sure yet — recommend a route");
assert.equal(routing("?product=not_a_product").inquiryPrefill.hasValues, false);
assert.equal(routing().getProductInterestForPath("/es/products/custom-beach-volleyball-uniforms.html"), "Custom beach volleyball uniforms");
assert.equal(routing("?product=volleyball_uniforms").inquiryPrefill.values.product, "Volleyball uniforms");
assert.equal(routing("?product=volleyball_teamwear").inquiryPrefill.values.product, "Volleyball teamwear program");
assert.equal(routing("?buyer=not_a_buyer&product=gym_clothing").inquiryPrefill.source, "product_quote_link");
const expired = routing("", { direction: JSON.stringify({ label: "Old direction", sourcePath: "/fr/products/private-label-gym-clothing.html", savedAt: Date.now() - 3 * 60 * 60 * 1000 }) });
assert.equal(expired.readStoredProductDirection(), null);

// Follow each static product CTA's actual query through the same prefill logic.
for (const [slug, token, label] of productCases) {
  const page = await readFile(new URL(`../products/${slug}.html`, import.meta.url), "utf8");
  const main = page.split("<main>")[1].split("</main>")[0];
  const links = [...main.matchAll(/href="([^\"]*contact\.html[^\"]*)"/g)].map((match) => match[1]);
  assert.ok(links.length >= (["private-label-gym-clothing", "custom-sublimated-teamwear"].includes(slug) ? 2 : 1));
  for (const link of links) {
    const url = new URL(link, `https://glorystarwears.com/products/${slug}.html`);
    assert.equal(url.searchParams.get("product"), token);
    assert.equal(routing(url.search).inquiryPrefill.values.product, label);
  }
}

// A guide's real link must land in the same language and select a supported
// category. Compose generated markup with the production prefill parser.
for (const locale of ["", "fr/", "es/", "pt/", "ru/", "zh-cn/"]) {
  for (const [file, expectedTokens] of [
    ["resources/custom-sportswear-cost-lead-time.html", ["private_label", "teamwear"]],
    ["low-moq-sportswear-manufacturer.html", ["low_moq"]],
    ["quote-checklist.html", ["private_label", "teamwear", "gym_clothing", "packaging"]],
  ]) {
    const page = await readFile(new URL(`../${locale}${file}`, import.meta.url), "utf8");
    const main = page.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
    const seen = new Set();
    for (const match of main.matchAll(/href="([^"]*contact\.html\?[^"]*)"/g)) {
      const url = new URL(match[1].replaceAll("&amp;", "&"), `https://glorystarwears.com/${locale}${file}`);
      assert.equal(url.pathname, `/${locale}contact.html`);
      assert.equal(url.hash, "#quote-form");
      const prefill = routing(url.search).inquiryPrefill;
      assert.ok(productOptions.some((option) => option.value === prefill.values.product));
      assert.equal(prefill.source, "product_quote_link");
      seen.add(url.searchParams.get("product"));
    }
    assert.deepEqual([...seen].sort(), [...expectedTokens].sort(), `${locale}${file}`);
  }
}

for (const locale of ["", "fr/", "es/", "pt/", "ru/", "zh-cn/"]) {
  const file = "resources/custom-sportswear-tech-pack.html";
  const page = await readFile(new URL(`../${locale}${file}`, import.meta.url), "utf8");
  const main = page.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
  const combinations = new Set();
  for (const match of main.matchAll(/href="([^"]*contact\.html\?[^"]*)"/g)) {
    const url = new URL(match[1].replaceAll("&amp;", "&"), `https://glorystarwears.com/${locale}${file}`);
    const product = url.searchParams.get("product");
    const development = url.searchParams.get("development");
    const prefill = routing(url.search).inquiryPrefill;
    assert.equal(url.pathname, `/${locale}contact.html`);
    assert.equal(url.hash, "#quote-form");
    assert.ok(productOptions.some((option) => option.value === prefill.values.product));
    assert.equal(prefill.values.development, development === "oem"
      ? "OEM from our tech pack" : "ODM from references and requirements");
    assert.equal(prefill.values.buyer, undefined);
    combinations.add(`${product}:${development}`);
  }
  assert.deepEqual([...combinations].sort(), ["private_label:odm", "private_label:oem", "teamwear:odm", "teamwear:oem"]);
}

// Compose the native guide form's real options with the contact prefill parser.
for (const locale of ["", "fr/", "es/", "pt/", "ru/", "zh-cn/"]) {
  for (const file of ["resources/oem-vs-odm-sportswear.html", "one-stop-service.html"]) {
  const page = await readFile(new URL(`../${locale}${file}`, import.meta.url), "utf8");
  const form = page.match(/<form\b([^>]*data-inquiry-route-form[^>]*)>([\s\S]*?)<\/form>/);
  assert.ok(form, `${locale}${file}`);
  assert.match(form[1], /method="get"/);
  const action = form[1].match(/action="([^"]+)"/)[1];
  const destination = new URL(action, `https://glorystarwears.com/${locale}${file}`);
  assert.equal(destination.pathname, `/${locale}contact.html`);
  assert.equal(destination.hash, "#quote-form");
  const options = (name) => [...form[2].match(new RegExp(`<select name="${name}"[^>]*>([\\s\\S]*?)<\\/select>`))[1].matchAll(/value="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(options("product"), file === "one-stop-service.html"
    ? ["private_label", "gym_clothing", "teamwear", "packaging"] : ["private_label", "teamwear"]);
  assert.deepEqual(options("development"), file === "one-stop-service.html"
    ? ["unsure", "light_custom", "odm", "oem", "reorder"] : ["unsure", "oem", "odm", "light_custom"]);
  const contactPage = await readFile(new URL(`../${locale}contact.html`, import.meta.url), "utf8");
  for (const product of options("product")) {
    for (const development of options("development")) {
      const prefill = routing(`?${new URLSearchParams({ product, development })}`).inquiryPrefill;
      assert.ok(productOptions.some((option) => option.value === prefill.values.product));
      assert.ok(contactPage.includes(`value="${prefill.values.development}"`));
    }
  }
  }
}

// Commercial pages use a fixed product and let the buyer ask for guidance.
// Verify real translated HTML against the contact option contract.
for (const locale of ["", "fr/", "es/", "pt/", "ru/", "zh-cn/"]) {
  const contactPage = await readFile(new URL(`../${locale}contact.html`, import.meta.url), "utf8");
  const developmentOptions = contactPage.match(/<select name="developmentRoute"[^>]*>([\s\S]*?)<\/select>/)[1];
  for (const [file, expectedProduct] of [
    ["private-label-activewear-manufacturer.html", "private_label"],
    ["products/private-label-gym-clothing.html", "gym_clothing"],
    ["custom-teamwear-uniforms.html", "teamwear"],
    ["products/volleyball-uniforms.html", "volleyball_uniforms"],
    ["products/volleyball-teamwear.html", "volleyball_teamwear"],
    ["products/sports-bras.html", "sports_bras"],
    ["products/compression-base-layers.html", "compression_layers"],
    ["products/track-field-uniforms.html", "track_field_uniforms"],
    ["products/outdoor-training-outerwear.html", "outdoor_outerwear"],
    ["resources/sportswear-manufacturer-due-diligence-checklist.html", "supplier_capability"],
    ["resources/teamwear-roster-packing-guide.html", "teamwear"],
    ["resources/private-label-activewear-moq.html", "low_moq"],
    ["resources/activewear-fabric-selection-guide.html", "fabric"],
  ]) {
    const page = await readFile(new URL(`../${locale}${file}`, import.meta.url), "utf8");
    const form = page.match(/<form\b([^>]*data-inquiry-route-form[^>]*)>([\s\S]*?)<\/form>/);
    assert.ok(form, `${locale}${file}`);
    assert.match(form[1], /method="get"/);
    const action = form[1].match(/action="([^"]+)"/)[1];
    const destination = new URL(action, `https://glorystarwears.com/${locale}${file}`);
    assert.equal(destination.pathname, `/${locale}contact.html`);
    assert.equal(destination.hash, "#quote-form");
    const fixedProduct = form[2].match(/<input\b[^>]*\bname="product"[^>]*>/)?.[0];
    assert.ok(fixedProduct, `${locale}${file}: fixed product input`);
    assert.match(fixedProduct, /\btype="hidden"/);
    assert.match(fixedProduct, new RegExp(`\\bvalue="${expectedProduct}"`));
    const options = [...form[2].matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(options, ["unsure", "light_custom", "odm", "oem", "reorder"]);
    for (const development of options) {
      const selected = routing(`?${new URLSearchParams({ product: expectedProduct, development })}`).inquiryPrefill;
      assert.ok(productOptions.some((option) => option.value === selected.values.product));
      assert.ok(developmentOptions.includes(`value="${selected.values.development}"`));
    }
  }
}

// Checklist and inspection guides start relevant inquiry categories before a tech pack exists.
for (const locale of ["", "fr/", "es/", "pt/", "ru/", "zh-cn/"]) {
  for (const [file, expectedTokens] of [
    ["quote-checklist.html", ["private_label", "gym_clothing", "teamwear", "packaging"]],
    ["resources/sportswear-aql-inspection-checklist.html", ["private_label", "gym_clothing", "teamwear"]],
    ["resources/sportswear-sample-approval-checklist.html", ["private_label", "gym_clothing", "teamwear"]],
  ]) {
  const page = await readFile(new URL(`../${locale}${file}`, import.meta.url), "utf8");
  const form = page.match(/<form\b([^>]*data-inquiry-route-form[^>]*)>([\s\S]*?)<\/form>/);
  assert.ok(form, `${locale}${file}`);
  assert.match(form[1], /method="get"/);
  const target = new URL(form[1].match(/action="([^"]+)"/)[1], `https://glorystarwears.com/${locale}${file}`);
  assert.equal(target.pathname, `/${locale}contact.html`);
  assert.equal(target.hash, "#quote-form");
  assert.match(form[2], /name="development" value="unsure"/);
  const tokens = [...form[2].matchAll(/<option value="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(tokens, expectedTokens);
  const destination = await readFile(new URL(`../${locale}contact.html`, import.meta.url), "utf8");
  for (const product of tokens) {
    const result = routing(`?product=${product}&development=unsure`).inquiryPrefill;
    assert.ok(destination.includes(`value="${result.values.product}"`));
    assert.ok(destination.includes(`value="${result.values.development}"`));
  }
  }
}

// Quick inquiry actions retain a page's fixed product even with storage blocked.
const contextualHrefSource = source.slice(source.indexOf("const getContextualContactHref ="), source.indexOf("const currentPageTopic ="));
for (const locale of ["", "fr", "es", "pt", "ru", "zh-cn"]) {
  const prefix = locale ? `/${locale}` : "";
  for (const product of ["gym_clothing", "low_moq", "fabric", "private_label", "", "bad&product=teamwear"]) {
    const context = vm.createContext({
      URL,
      isContactPage: false,
      localizedSitePath: (path) => prefix + path,
      window: { location: { href: `https://glorystarwears.com${prefix}/resources/guide.html` } },
      document: { querySelector: () => product ? { value: product } : null },
    });
    const actual = vm.runInContext(`${contextualHrefSource}\ncontactUrl`, context);
    const expectedProduct = ["gym_clothing", "low_moq", "fabric", "private_label"].includes(product) ? `?product=${product}` : "";
    assert.equal(actual, `https://glorystarwears.com${prefix}/contact.html${expectedProduct}#quote-form`);
  }
}
assert.equal(vm.runInNewContext(`${contextualHrefSource}\ncontactUrl`, { isContactPage: true }), "#quote-form");

// Quality-page actions retain the service topic without requiring a product form.
for (const locale of ["", "fr", "es", "pt", "ru", "zh-cn"]) {
  const prefix = locale ? `/${locale}` : "";
  const href = vm.runInNewContext(`${contextualHrefSource}\ncontactUrl`, {
    URL,
    isContactPage: false,
    localizedSitePath: (path) => prefix + path,
    window: { location: { href: `https://glorystarwears.com${prefix}/quality.html?utm_source=qa` } },
    document: { querySelector: () => null },
  });
  assert.equal(href, `https://glorystarwears.com${prefix}/contact.html?product=quality#quote-form`);
  const prefill = routing(new URL(href).search);
  assert.equal(prefill.inquiryPrefill.values.product, "Quality and inspection planning");
  const page = await readFile(new URL(`../${locale ? locale + "/" : ""}quality.html`, import.meta.url), "utf8");
  const main = page.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
  const links = [...main.matchAll(/href="([^"]*contact\.html[^"]*)"/g)].map((match) => match[1]);
  assert.equal(links.length, 2);
  for (const link of links) assert.equal(new URL(link, href).searchParams.get("product"), "quality");
}

// Existing header/mobile actions gain context, while explicit buyer routes and other channels survive.
const synchronizeSource = source.slice(source.indexOf("const synchronizeQuoteLinks ="), source.indexOf("const currentPageTopic ="));
for (const locale of ["", "fr", "es", "pt", "ru", "zh-cn"]) {
  const prefix = locale ? `/${locale}` : "";
  for (const [slug, token] of productCases) {
    const base = `https://glorystarwears.com${prefix}`;
    const generic = { href: `${base}/contact.html#quote-form` };
    const explicit = { href: `${base}/contact.html?product=teamwear&buyer=club_school_team#quote-form` };
    const whatsapp = { href: "https://wa.me/8618020755949" };
    const foreign = { href: "https://example.com/contact.html#quote-form" };
    const helpers = routing();
    vm.runInNewContext(`${synchronizeSource}\nsynchronizeQuoteLinks();`, {
      URL,
      isContactPage: false,
      window: { location: new URL(`${base}/products/${slug}.html`) },
      getContextualContactHref: () => `${base}/contact.html#quote-form`,
      parseProductPagePath: helpers.parseProductPagePath,
      getProductQuoteHref: helpers.getProductQuoteHref,
      document: { querySelectorAll: () => [generic, explicit, whatsapp, foreign] },
    });
    assert.equal(generic.href, `${base}/contact.html?product=${token}#quote-form`);
    assert.equal(explicit.href, `${base}/contact.html?product=teamwear&buyer=club_school_team#quote-form`);
    assert.equal(whatsapp.href, "https://wa.me/8618020755949");
    assert.equal(foreign.href, "https://example.com/contact.html#quote-form");
  }
}

// Validate every static product quote destination against each localized contact form.
const productFiles = (await readdir(new URL("../products/", import.meta.url))).filter((file) => file.endsWith(".html"));
for (const locale of ["", "fr/", "es/", "pt/", "ru/", "zh-cn/"]) {
  const helpers = routing();
  for (const file of productFiles) {
    const expected = new URL(helpers.getProductQuoteHref(`/${locale}products/${file}`), "https://glorystarwears.com");
    if (!expected.searchParams.has("product")) continue;
    const page = await readFile(new URL(`../${locale}products/${file}`, import.meta.url), "utf8");
    const main = page.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
    let links = 0;
    for (const match of main.matchAll(/<a\b[^>]*href="([^"]*contact\.html[^"]*)"/g)) {
      const target = new URL(match[1].replaceAll("&amp;", "&"), `https://glorystarwears.com/${locale}products/${file}`);
      assert.equal(target.pathname, `/${locale}contact.html`, `${locale}${file}`);
      assert.equal(target.hash, "#quote-form");
      assert.ok(target.searchParams.has("product"), `${locale}${file}: missing static category`);
      const result = routing(target.search).inquiryPrefill;
      assert.ok(productOptions.some((option) => option.value === result.values.product), `${locale}${file}: unsupported category`);
      links++;
    }
    assert.ok(links > 0, `${locale}${file}: no static product quote link`);
  }
}

// Runtime downloads must resolve to the shared file from every language path.
const downloadSource = source.slice(source.indexOf("  const planningResource ="), source.indexOf("  const section = document.createElement(\"section\");", source.indexOf("  const planningResource =")));
for (const [productSlug, filename] of [
  ["football-kits", "teamwear-roster-packing-template.csv"],
  ["yoga-wear", "private-label-activewear-collection-planner.csv"],
  ["golf-apparel", "sportswear-collection-development-brief.csv"],
]) {
  const resource = vm.runInNewContext(`${downloadSource}\nplanningResource`, { productSlug, localeText: (_key, fallback) => fallback });
  for (const locale of ["", "fr/", "es/", "pt/", "ru/", "zh-cn/"]) {
    const target = new URL(resource.href, `https://glorystarwears.com/${locale}products/${productSlug}.html`);
    assert.equal(target.pathname, `/assets/downloads/${filename}`);
  }
  assert.ok((await readFile(new URL(`../assets/downloads/${filename}`, import.meta.url))).length > 0);
}

const setupStart = source.indexOf("const setupInquiryRouteForms =");
const setupEnd = source.indexOf("setupInquiryRouteForms();", setupStart) + "setupInquiryRouteForms();".length;
const setupSource = source.slice(setupStart, setupEnd);
function routeSubmit({ product = "private_label", development = "odm", blocked = false } = {}) {
  let submit;
  const values = new Map([["direction", "Previous product direction"], ["attribution", "original campaign"]]);
  const events = [];
  const context = vm.createContext({
    window: { location: { pathname: "/fr/resources/oem-vs-odm-sportswear.html" } },
    document: { title: "OEM / ODM guide", querySelectorAll: () => [{
      elements: { namedItem: (name) => ({ value: name === "product" ? product : development }) },
      addEventListener: (name, handler) => { assert.equal(name, "submit"); submit = handler; },
    }] },
    sessionStorage: {
      removeItem: (key) => { if (blocked) throw Error("Storage unavailable"); values.delete(key); },
      setItem: (key, value) => { if (blocked) throw Error("Storage unavailable"); values.set(key, value); },
    },
    inquirySourceKey: "source", productDirectionStorageKey: "direction", URLSearchParams,
    trackEvent: (name, payload) => events.push({ name, payload }),
  });
  vm.runInContext(`${definitions}\n${setupSource}`, context);
  submit();
  return { values, events };
}
const selected = routeSubmit();
assert.equal(JSON.parse(selected.values.get("source")).path, "/fr/resources/oem-vs-odm-sportswear.html");
assert.equal(selected.values.has("direction"), false);
assert.equal(selected.values.get("attribution"), "original campaign");
assert.equal(selected.events[0].name, "inquiry_route_selected");
assert.equal(selected.events[0].payload.product_interest, "Private label activewear program");
assert.equal(routeSubmit({ blocked: true }).events.length, 1, "Native navigation must survive blocked storage");
assert.equal(routeSubmit({ product: "invalid" }).events.length, 0, "Ignore unrecognized telemetry values");
assert.equal(routeSubmit({ product: "constructor" }).events.length, 0);

console.log("Product and guide routing, including tech-pack readiness, passed for all six language paths.");
