// Tests de Mosquées en Tunisie (faux navigateur jsdom) — node tools/test_site.mjs [dossier]
// (accepte un dossier pour tester une copie sabotée ; jsdom : npm install --no-save --no-package-lock jsdom)
// Règle commune : des MINIMUMS (le robot peut ajouter des lieux), jamais des nombres exacts ; des éléments précis (id, texte exact).
import { readFileSync, existsSync, readdirSync, statSync } from "fs";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { dirname, join, resolve } from "path";

const require = createRequire(import.meta.url);
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require("jsdom")); }
catch (e) { ({ JSDOM, VirtualConsole } = createRequire(resolve(dirname(fileURLToPath(import.meta.url)), "../../../documents Tunisie/site/package.json"))("jsdom")); }

const root = process.argv[2] ? resolve(process.argv[2]) : join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = f => readFileSync(join(root, f), "utf8");
let erreurs = 0, total = 0;
const check = (d, ok) => { total++; if (ok) console.log("OK   " + d); else { erreurs++; console.log("FAIL " + d); } };
const BASE = "https://mosquees.clicvia.com/";
const GRANDES = ["zitouna", "kairouan", "sousse", "mahdia", "sfax", "trois-portes", "youssef-dey", "hammouda-pacha", "sidi-mahrez", "sidi-sahbi", "testour", "malik-ibn-anas", "fadhloun", "kasbah", "monastir", "sahib-ettabaa"];

const PAGES = [];
(function parcourir(d) {
  for (const n of readdirSync(join(root, d))) {
    const p = d ? d + "/" + n : n;
    if (["node_modules", ".git", "tools"].includes(n)) continue;
    if (statSync(join(root, p)).isDirectory()) parcourir(p); else if (n === "index.html") PAGES.push(p);
  }
})("");

// Une adresse par langue (12/10/2026) : ar/…, en/…, tr/…, id/…, ur/…, de/…, es/… ; le français garde les adresses d'origine.
const AUTRES = ["ar", "en", "tr", "id", "ur", "de", "es", "it", "pt", "nl", "zh", "ja", "ko", "hi", "ru", "vi", "th", "tl", "sv", "ro"];
const langueDe = p => AUTRES.find(l => p.startsWith(l + "/")) || "fr";
const PAGES_FR = PAGES.filter(p => langueDe(p) === "fr");
const PAGES_LANGUE = PAGES.filter(p => langueDe(p) !== "fr");
const sansIndex = p => /<meta name="robots" content="noindex/.test(lire(p));

async function page(chemin = "index.html", { stockage = { langue: "fr", "recitation-mosquees": "non" }, lang, recherche = "", adresseFr = false } = {}) {
  const parAdresse = lang && AUTRES.includes(lang) && !chemin.startsWith("video/") && !adresseFr;
  if (parAdresse) { chemin = lang + "/" + chemin; lang = ""; }
  const dossier = dirname(chemin);
  // 19/11/2026 (CV.3c) : le chargeur de la carte (assets/charge-carte.js, au 1er geste dans la vraie page) est remplacé ici par ses fichiers
  const html = lire(chemin).replace(/<script src="((?:\.\.\/)*)assets\/charge-carte\.js[^"]*" data-scripts="([^"]+)"><\/script>/,
      (_, r, liste) => liste.split("|").map(f => `<script src="${r}assets/${f}"></script>`).join("\n"))
    .replace(/<script[^>]*gc\.zgo\.at[^>]*><\/script>/, "")
    .replace(/<script( defer)? src="((?:\.\.\/)*(?:assets|donnees)\/[^"?]+)(\?[^"]*)?"><\/script>/g, (_, d, f) => `<script>${lire(join(dossier, f).replace(/\\/g, "/"))}</script>`);
  const vc = new VirtualConsole(), js = [];
  vc.on("jsdomError", e => { if (!/Not implemented/.test(e.message)) js.push(e.message); });
  const q = [lang ? "lang=" + lang : "", recherche].filter(Boolean).join("&");
  const url = BASE + (chemin === "index.html" ? "" : chemin.replace(/index\.html$/, "")) + (q ? "?" + q : "");
  const dom = new JSDOM(html, { url, runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) { for (const [k, v] of Object.entries(stockage)) w.localStorage.setItem(k, v);
      w.__allers = []; w.allerVers = u => w.__allers.push(u);
      w.__envois = []; w.IntersectionObserver = class { observe() {} disconnect() {} }; w.open = () => null; } });
  await new Promise(r => setTimeout(r, 80));
  // 16/12/2026 : PC chargé = 80 ms trop court (écran d'entrée de la récitation pas encore posé) : on attend la fin du chargement
  // puis un tour de minuteur de la page (après les setTimeout(0) lancés à DOMContentLoaded)
  if (dom.window.document.readyState !== "complete") await new Promise(r => dom.window.addEventListener("load", r, { once: true }));
  await new Promise(r => dom.window.setTimeout(r, 0));
  return { w: dom.window, d: dom.window.document, js };
}

// ---- 1. toutes les pages : sécurité, installation, référencement
const grandesPages = GRANDES.map(s => `mosquee/${s}/index.html`);
// 24/11/2026 : une page de redirection (ancienne adresse d'une fiche devenue grande mosquée) n'est pas une fiche
const redirection = p => /<meta http-equiv="refresh" content="0; url=\.\.\/[a-z-]+\/">/.test(lire(p));
const fiches = PAGES.filter(p => p.startsWith("mosquee/") && !grandesPages.includes(p) && !redirection(p));
check(`pages : accueil, À propos, liste, les ${GRANDES.length} grandes mosquées, au moins 80 autres pages de mosquées (${fiches.length})`,
  ["index.html", "a-propos/index.html", "grandes-mosquees/index.html", ...grandesPages].every(p => PAGES.includes(p)) && fiches.length >= 80);
const pb = [], versions = new Set();
for (const p of PAGES) {
  const h = lire(p);
  if (!/http-equiv="Content-Security-Policy"/.test(h) || !/noai, noimageai/.test(h) || !/translate="no"/.test(h) || !/strict-origin-when-cross-origin/.test(h)) pb.push(p + " sécurité");
  if (/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/.test(h) || /\son[a-z]+=/i.test(h)) pb.push(p + " script en ligne");
  if (!/apple-mobile-web-app-capable/.test(h) || !/manifest\.webmanifest/.test(h)) pb.push(p + " iPhone");
  if (!/assets\/recitation\.js/.test(h) && !p.startsWith("video/")) pb.push(p + " récitation");
  [...h.matchAll(/\?v=(\w+)/g)].forEach(m => versions.add(m[1]));
}
check(`toutes les pages : CSP, noai, pas de traduction auto, iPhone, aucun script en ligne, récitation ${pb.slice(0, 6).join(" | ")}`, !pb.length);
check(`une seule version ?v= (${[...versions].join(", ")})`, versions.size === 1);
// ---- 18/10/2026 (règle VS.9, tous les sites qui affichent des images d'autres sites) : chaque image d'un autre site est autorisée
//      par la CSP (img-src) de SA page : balises <img>/<source>, fonds de carte et images citées par les scripts chargés (données
//      comprises). Sinon l'image est cassée chez tous les visiteurs (vu sur Mosquées : 144 photos de thumb.wikimedia.org bloquées).
{
  const pagesHtml = [];
  (function parcourir(d) {
    for (const n of readdirSync(join(root, d))) {
      const p = d ? d + "/" + n : n;
      if (n.startsWith(".") || ["node_modules", "tools"].includes(n) || /preuves/i.test(n)) continue;
      if (statSync(join(root, p)).isDirectory()) parcourir(p); else if (n.endsWith(".html")) pagesHtml.push(p);
    }
  })("");
  const imgSrc = h => ((/http-equiv="Content-Security-Policy" content="[^"]*?img-src([^;"]*)/.exec(h) || [])[1] || "").trim().split(/\s+/).filter(Boolean);
  const permis = (srcs, url) => {
    let u; try { u = new URL(url.replace(/\{s\}/g, "a").replace(/\{[a-z]+\}/g, "0")); } catch (e) { return false; }
    return srcs.some(s => s === "*" || s === "https:" || s === u.origin || (s.startsWith("https://*.") && u.protocol === "https:" && u.host.endsWith(s.slice(9))));
  };
  const IMG = /https:\/\/[a-z0-9.-]+\.[a-z]{2,}\/[^\s"'`<>()\\]*?\.(?:png|jpe?g|webp|gif|svg|avif)\b/gi;
  const cache = new Map(), lireJs = f => { if (!cache.has(f)) cache.set(f, existsSync(join(root, f)) ? (lire(f).match(IMG) || []).filter(u => !/\/wiki\//.test(u)) : []); return cache.get(f); };
  const bloquees = new Set(); let vues = 0;
  for (const p of pagesHtml) {
    const h = lire(p), csp = imgSrc(h), dossier = dirname(p);
    const urls = [...h.matchAll(/<(?:img|source)\b[^>]*?\s(?:src|srcset)="([^"]+)"/g)]
      .flatMap(m => m[1].split(",").map(x => x.trim().split(/\s+/)[0])).filter(u => /^https:\/\//.test(u));
    for (const m of h.matchAll(/<script\b[^>]*\ssrc="(?!https?:|\/\/)([^"?#]+)/g))
      urls.push(...lireJs(m[1].startsWith("/") ? m[1].slice(1) : join(dossier, m[1]).replace(/\\/g, "/")));
    for (const u of urls) { vues++; if (!permis(csp, u)) bloquees.add(p + " -> " + u.slice(0, 90)); }
  }
  check(`chaque image d'un autre site (balise, carte, script, données) est autorisée par la CSP img-src de sa page (${vues} vues, ${pagesHtml.length} pages) ${[...bloquees].slice(0, 3).join(" | ")}`,
    pagesHtml.length > 0 && !bloquees.size);
}
// 18/10/2026 (VS.7) : photos Wikimedia en vignette sur thumb.wikimedia.org : 960 px, ou la plus grande taille standard qui ne
// dépasse pas l'original (les autres tailles sont refusées, les fichiers originaux limités par Wikimedia : erreur 429)
{
  const TAILLES = [20, 40, 60, 120, 250, 330, 500, 960], attendue = w => Math.max(0, ...TAILLES.filter(t => t <= Math.min(w, 960)));
  const ph = JSON.parse(lire("donnees/mosquees.json")).lieux.map(l => (l.fiche || {}).photo).filter(Boolean), mal = [];
  for (const p of ph) {
    const m = /^https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/([^/]+)\/(\d+)px-\1$/.exec(p.url);
    if (!m || +m[2] !== attendue(p.w)) mal.push(p.url.slice(0, 90) + " (" + p.w + " px)");
  }
  const urls = new Set(ph.map(p => p.url));
  const pages = PAGES.filter(p => p.startsWith("mosquee/")).flatMap(p => [...lire(p).matchAll(/<img[^>]*\ssrc="(https:\/\/[a-z]+\.wikimedia\.org\/[^"]+)"/g)].map(m => m[1].replace(/&amp;/g, "&")));
  const autres = pages.filter(u => !urls.has(u));
  check(`photos Wikimedia : vignette de 960 px (ou plus petite si l'original est plus petit), jamais le fichier original (${ph.length} photos, ${pages.length} dans les pages) ${[...mal, ...autres].slice(0, 3).join(" | ")}`,
    ph.length >= 50 && ph.every(p => p.w > 0) && !mal.length && pages.length > 0 && !autres.length);
}
check("CSP : carte (cdnjs, tuiles OpenStreetMap), photos Wikimedia, lecteur youtube-nocookie, envoi au formulaire Google", (() => { const h = lire("index.html");
  return /script-src[^;]*cdnjs\.cloudflare\.com/.test(h) && /img-src[^;]*tile\.openstreetmap\.org/.test(h) && /img-src[^;]*upload\.wikimedia\.org/.test(h)
    && /frame-src https:\/\/www\.youtube-nocookie\.com/.test(h) && /connect-src[^;]*docs\.google\.com/.test(h) && !/frame-src[^;]*\*/.test(h); })());
check("installation : manifeste (id unique), icônes, service worker, aperçu < 250 Ko", (() => { const m = JSON.parse(lire("manifest.webmanifest"));
  return m.id === "/" && ["assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/icon-maskable-512.png", "assets/apple-touch-icon.png", "sw.js", "favicon.ico", "assets/og-image-v1.jpg"]
    .every(f => existsSync(join(root, f))) && statSync(join(root, "assets/og-image-v1.jpg")).size < 250 * 1024; })());
{
  const LANGS_PLAN = ["ar", "en", "tr", "id", "ur", "de", "es", "it", "pt", "nl", "zh", "ja", "ko", "hi", "ru", "vi", "th", "tl", "sv", "ro"];
  const sm = lire("sitemap.xml"), dans = p => sm.includes(`<loc>${BASE}${p.replace(/index\.html$/, "")}</loc>`),
    // VIS.3 (27/11/2026) : plan RÉDUIT aux pages principales (21 langues) ; une page hors du plan reste ouverte à Google (pas de noindex)
    PRINC = ["", "a-propos/", "grandes-mosquees/", "grandes-mosquees-du-monde/", "role-de-la-mosquee/", "histoires-des-mosquees/", "construire-une-mosquee/"],
    estPrinc = p => { const c = p.replace(/index\.html$/, ""), s = c.split("/")[0]; return PRINC.includes(LANGS_PLAN.includes(s) ? c.slice(s.length + 1) : c); },
    manque = PAGES.filter(p => !p.startsWith("video/") && (estPrinc(p) ? !sansIndex(p) && !dans(p) : dans(p) || (sansIndex(p) && estPrinc(p))));
  check(`robots.txt (IA refusées, Google accepté, sitemap) ; plan du site RÉDUIT (VIS.3) : toutes les pages principales des 21 langues, aucune fiche ${manque.slice(0, 3).join(" ")} ; LICENSE`, /GPTBot/.test(lire("robots.txt")) && /ClaudeBot/.test(lire("robots.txt"))
    && /User-agent: Googlebot[\s\S]*?Allow: \//.test(lire("robots.txt")) && /mosquees\.clicvia\.com\/sitemap\.xml/.test(lire("robots.txt")) && !manque.length && /Tous droits réservés/.test(lire("LICENSE")));
}
check("aucun secret ni clé dans les fichiers publiés", !/AIza|ghp_|github_pat_|sk-[A-Za-z0-9]{20}/.test(PAGES.map(lire).join("") + readdirSync(join(root, "assets")).filter(f => f.endsWith(".js")).map(f => lire("assets/" + f)).join("")));

// ---- 2. accueil : carte, recherche, filtres, autour de moi
{
  const { w, d, js } = await page();
  const L = w.MOSQUEES_LIEUX;
  check("cartes isolées (règle § 28) : .leaflet-container isolation:isolate, listes de langues au-dessus (z-index ≥ 1000)",
    /\.leaflet-container\{isolation:isolate/.test(lire("assets/style.css")) && +((lire("assets/style.css").match(/\.langues-liste\{[^}]*z-index:(\d+)/) || [])[1] || 0) >= 1000);
  { const C = w.MOSQUEES_CHERCHER, n = q => (C(q) || []).length;
    const paires = [["Djerba", "Jerba"], ["Houmet Souk", "Houmt Souk"], ["Kairouan", "Qairouan"], ["Hammamet", "Hamamet"], ["Mosquée Ezzitouna", "Zitouna"], ["Hammamet", "Hammmamet"]];
    const diff = paires.filter(([x, y]) => n(x) !== n(y));
    check("recherche « au son » (§ 11.11) : deux écritures d'un même lieu donnent le même résultat " + JSON.stringify(diff), !diff.length && n("Jerba") > 0); }
  check(`données : au moins 1 500 lieux de prière (${L.length}), positions en Tunisie, au moins 100 avec une page`, L.length >= 1500
    && L.every(l => l.a > 30 && l.a < 37.6 && l.o > 7.4 && l.o < 11.7) && L.filter(l => l.p).length >= 100);
  check("accueil sans erreur JS ; compteur du bandeau = nombre de lieux ; filtres Mosquée et « Avec page d'histoire », aucun à 0",
    js.length === 0 && d.getElementById("mq-total").textContent.replace(/\D/g, "") === String(L.length)
    && !!d.querySelector('#mq-filtres [data-type="m"]') && !!d.querySelector("#mq-filtres [data-pages]") && ![...d.querySelectorAll("#mq-filtres b")].some(b => b.textContent === "0"));
  const z = w.MOSQUEES_CHERCHER("zitouna") || [];
  check(`recherche « zitouna » : trouve la mosquée Zitouna avec sa page (${z.length} résultats)`, z.some(l => l.p === "mosquee/zitouna/"));
  check("recherche en arabe, ta marbouta écrite « ه » (« الزيتونه ») : trouve la Zitouna", (w.MOSQUEES_CHERCHER("الزيتونه") || []).some(l => l.p === "mosquee/zitouna/"));
  check(`recherche par ville « Kairouan » : au moins 20 lieux (${(w.MOSQUEES_CHERCHER("Kairouan") || []).length})`, (w.MOSQUEES_CHERCHER("Kairouan") || []).length >= 20);
  d.getElementById("mq-q").value = "Testour"; w.MOSQUEES_RECHERCHER();
  check("recherche « Testour » dans la page : liste de résultats, la Grande Mosquée de Testour en premier (elle a une page)",
    /lieux trouvés/.test(d.getElementById("mq-info").textContent) && /Testour/.test((d.querySelector("#mq-resultats li") || {}).textContent || ""));
  d.getElementById("mq-q").value = "zzqqxx"; w.MOSQUEES_RECHERCHER();
  check("recherche sans résultat : message « Aucun lieu trouvé » avec l'idée de signaler", /Aucun lieu trouvé/.test(d.getElementById("mq-resultats").textContent));
  d.getElementById("mq-q").value = ""; w.MOSQUEES_RECHERCHER();
  w.MOSQUEES_ICI({ a: 36.8065, o: 10.1815 });
  check("Autour de moi (Tunis) : les 8 lieux les plus proches, avec leur distance", d.querySelectorAll("#mq-resultats li").length === 8 && /\d (m|km)/.test(d.getElementById("mq-resultats").textContent));
  const zit = L.find(l => l.p === "mosquee/zitouna/"), b = w.MOSQUEES_BULLE(zit);
  check("bulle d'une grande mosquée : nom, lien vers sa page, itinéraire Google Maps, « C'est vrai » / « N'existe plus »",
    /Zitouna|Zaytuna/.test(b) && b.includes('href="mosquee/zitouna/"') && b.includes("google.com/maps/dir/") && /data-ok=/.test(b) && /data-ko=/.test(b));
  const sansNom = L.find(l => !l.n && l.v);
  check("lieu sans nom : « Mosquée — <ville> » (jamais une bulle vide)", !!sansNom && /^Mosquée — \S/.test(w.MOSQUEES_NOM(sansNom)));
  check("bulle : le texte venu des visiteurs est échappé (pas de HTML injecté)", !/<img/.test(w.MOSQUEES_BULLE({ i: "sig-x", a: 36, o: 10, t: "m", n: { fr: '<img src=x onerror=alert(1)>' }, vis: true, statut: "signale" })));
  d.querySelector("#mq-filtres [data-pages]").click();
  check("filtre « Avec page d'histoire » : un clic l'active", d.querySelector("#mq-filtres [data-pages]").getAttribute("aria-pressed") === "true");
  const cartes = [...d.querySelectorAll(".mq-grandes a.mq-grande")];
  check(`accueil : les ${GRANDES.length} grandes mosquées en cartes avec photo (fichier présent) et lien vers leur page`, cartes.length === GRANDES.length
    && cartes.every(a => { const i = a.querySelector("img"); return i && existsSync(join(root, i.getAttribute("src"))) && existsSync(join(root, a.getAttribute("href"), "index.html")); }));
  check("accueil : versets 72:18 (en haut, demande du 23/10/2026) et 9:18 en arabe + traduction citée (QuranEnc) ; lien vers le Coran de The Message ; photo du bandeau créditée (auteur + licence)",
    [...d.querySelectorAll(".mq-verset-ar")].some(x => /يَعۡمُرُ مَسَٰجِدَ ٱللَّهِ/.test(x.textContent)) && /وَأَنَّ ٱلۡمَسَٰجِدَ لِلَّهِ/.test(d.querySelector("#verset-jinn .mq-verset-ar").textContent)
    && d.querySelectorAll('.mq-verset-source a[href="https://quranenc.com/"]').length === 2 && /^https:\/\/message\.clicvia\.com\/\?lang=fr#quran$/.test(d.querySelector("[data-lien-coran]").href)
    && /Z thomas/.test(d.querySelector(".hero figcaption").textContent) && /CC BY-SA 4\.0/.test(d.querySelector(".hero figcaption").textContent));
  const vues = [...d.querySelectorAll(".hero [data-diapo] .diapo-vue")], leg = [...d.querySelectorAll(".hero [data-diapo] .diapo-legende")];
  check(`accueil : la photo du bandeau fait défiler les ${GRANDES.length} grandes mosquées (Kairouan d'abord, fichier présent, lien vers sa page, une légende créditée par photo, une seule visible)`,
    vues.length === GRANDES.length && leg.length === vues.length && /kairouan/.test(vues[0].getAttribute("href"))
    && vues.every(a => { const im = a.querySelector("img"); return existsSync(join(root, im.getAttribute("data-src") || im.getAttribute("src"))) && existsSync(join(root, a.getAttribute("href"), "index.html")); })
    && leg.every(f => (/CC BY|CC0|domaine public|Public domain/i.test(f.textContent) && f.querySelector('a[href^="https://commons.wikimedia.org/"]'))
      || (/© MWNF/.test(f.textContent) && f.querySelector('a[href^="https://islamicart.museumwnf.org/"]')))   // 24/11/2026 : photos MWNF (accord)
    && leg.filter(f => !f.hidden).length === 1 && vues.filter(a => a.classList.contains("actif")).length === 1);
  // 19/11/2026 (CV.3c) : la carte (données + script) arrive au 1er geste : plus aucun <script src="…donnees/lieux.js"> dans les accueils
  check("accueil léger : données de la carte chargées au 1er geste (charge-carte.js, 5 fichiers dans l'ordre), vignettes légères dans la grille",
    ["index.html", ...AUTRES.map(l => l + "/index.html")].every(f => { const h = lire(f); return !/<script src="[^"]*donnees\/lieux\.js/.test(h)
      && /<script src="(\.\.\/)?assets\/charge-carte\.js\?v=[^"]+" data-scripts="\.\.\/donnees\/lieux\.js\|\.\.\/donnees\/signales\.js\|\.\.\/donnees\/monde_carte\.js\|infos\.js\|mosquees\.js"><\/script>/.test(h); })
    && /async = false/.test(lire("assets/charge-carte.js")) && /assets\/photos\/vignettes\/[a-z-]+-1\.webp/.test(lire("index.html")));
  // 19/11/2026 (CV.3b) : seule la 1re photo du bandeau a un src au départ ; les autres (data-src) arrivent juste avant leur tour
  { const html = lire("index.html"), diapo = (html.match(/<figure class="illus diapo"[\s\S]*?<\/figure>/) || [""])[0];
    check("accueil léger : une seule photo du diaporama téléchargée à l'ouverture (les autres en data-src, chargées avant leur tour par page.js)",
      (diapo.match(/<img src="(?!data:)/g) || []).length === 1 && (diapo.match(/<img src="data:image\/gif;base64,[^"]+" data-src=/g) || []).length === GRANDES.length - 1 && /function charger\(k\)/.test(lire("assets/page.js"))); }
  check("lien vers The Message (découvrir l'Islam) : carte de l'accueil + pied de page", !!d.querySelector('main a[href="https://message.clicvia.com/"]')
    && !!d.querySelector('footer a[href^="https://message.clicvia.com/"]'));
  check("lien vers Points d'eau Tunisie (Le Coran et l'eau) : carte de l'accueil + pied de page", !!d.querySelector('main a[href="https://eau.clicvia.com/coran-et-eau/"]')
    && !!d.querySelector('footer a[href="https://eau.clicvia.com/"]'));
}
// ---- 3. signaler une mosquée ou une salle de prière (même Google Forms, format LIEU-PRIERE)
{
  const { w, d } = await page();
  const pop = d.getElementById("mq-sig-pop");
  check("signaler : une barre (pas de grand formulaire dans la page), fenêtre fermée au départ, formulaire DANS la fenêtre",
    !!d.querySelector("#signaler .sig-bar#mq-sig-ouvrir") && pop.hidden && !!pop.querySelector("#mq-form") && !d.querySelector("main #mq-form"));
  d.getElementById("mq-sig-ouvrir").click();
  check("barre → fenêtre ouverte : carte pour le repère, « Me localiser (GPS) », « Confirmer cette position », derniers signalés",
    !pop.hidden && !!pop.querySelector("#mq-sig-carte") && /Me localiser/.test(d.getElementById("mq-ma-pos").textContent)
    && /Confirmer cette position/.test(d.getElementById("mq-pos-ok").textContent) && /soyez le premier|Derniers lieux signalés/.test(d.getElementById("mq-derniers").textContent));   // vide ou vrais signalements (11/10/2026 : 1er signalement réel)
  d.getElementById("mq-pos-ok").click();
  check("« Confirmer » sans repère : « Placez d'abord le repère », aucune position prise", /Placez d'abord le repère/.test(d.getElementById("mq-pos-txt").textContent) && d.getElementById("mq-pos").value === "");
  d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape" }));
  check("Échap ferme la fenêtre ; le lien « Signaler un lieu » du menu la rouvre", pop.hidden && (() => {
    const m = [...d.querySelectorAll(".menu a")].find(x => /#signaler$/.test(x.getAttribute("href"))); m && m.click(); return !!m && !pop.hidden; })());
  const envoyer = async () => { d.getElementById("mq-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); await new Promise(r => setTimeout(r, 20)); };
  d.getElementById("mq-type").value = "salle"; d.getElementById("mq-pos").value = ""; await envoyer();
  check("sans position confirmée : rien n'est envoyé", w.__envois.length === 0 && /Placez le repère/.test(d.getElementById("mq-statut").textContent));
  d.getElementById("mq-pos").value = "48.85000,2.35000"; await envoyer();
  check("position hors de Tunisie (Paris) : refusée, rien n'est envoyé", w.__envois.length === 0 && /pas en Tunisie/.test(d.getElementById("mq-statut").textContent));
  d.getElementById("mq-type").value = "salle"; d.getElementById("mq-nom").value = "Salle | gare de Sousse"; d.getElementById("mq-pos").value = "35.82540,10.63690"; await envoyer();
  const e = w.__envois[0] || {};
  check("signaler : format LIEU-PRIERE (propre à ce site), « type|nom » (le « | » du nom remplacé), « position|jeton lp: », remerciement",
    e["entry.1939823394"] === "LIEU-PRIERE" && /^salle\|Salle\s+gare de Sousse$/.test(e["entry.897098257"] || "") && /^35\.82540,10\.63690\|lp:[a-z0-9]+$/.test(e["entry.506707149"] || "")
    && /Merci/.test(d.getElementById("mq-statut").textContent));
  d.getElementById("mq-type").value = ""; d.getElementById("mq-pos").value = "36.80000,10.18000"; await envoyer();
  check("sans type : rien n'est envoyé, « Choisissez : mosquée ou salle de prière »", w.__envois.length === 1 && /Choisissez/.test(d.getElementById("mq-statut").textContent));
  const box = d.createElement("div"); box.innerHTML = `<div class="mq-voix"><button type="button" data-ko="osm-n1">✗</button></div>`; d.body.appendChild(box);
  box.querySelector("button").click(); await new Promise(r => setTimeout(r, 20));
  check("« n'existe plus » : format LIEU-PRIERE-KO, id du lieu", w.__envois[1] && w.__envois[1]["entry.1939823394"] === "LIEU-PRIERE-KO" && w.__envois[1]["entry.897098257"] === "osm-n1");
}
// ---- 4. récitation de cheikh Ali El Barrak (écran d'entrée, lecteur visible, souvenir du choix)
{
  const { w, d, js } = await page("index.html", { stockage: { langue: "fr" } });
  const ent = d.getElementById("entree");
  check("1re visite : écran d'entrée avec « Entrer avec la récitation de cheikh Ali El Barrak » et « Entrer sans le son », aucune erreur",
    !!ent && /Entrer avec la récitation de cheikh Ali El Barrak/.test(d.getElementById("entree-son").textContent) && /Entrer sans le son/.test(d.getElementById("entree-silence").textContent) && js.length === 0);
  d.getElementById("entree-son").click();
  const f = d.querySelector("#recitation-lecteur iframe");
  check("« Entrer avec la récitation » : écran fermé, choix « oui » gardé (clé propre au site), lecteur youtube-nocookie VISIBLE, Juz' 'Amma, lecture auto",
    !d.getElementById("entree") && w.localStorage.getItem("recitation-mosquees") === "oui" && !!f && !d.getElementById("recitation-lecteur").hidden
    && /^https:\/\/www\.youtube-nocookie\.com\/embed\/ymODAAIfowI\?autoplay=1/.test(f.getAttribute("src")) && /autoplay/.test(f.getAttribute("allow")));
  const rb = d.querySelector("header .rec-bouton");
  check("bouton rond de l'en-tête : « Arrêter la récitation » (aria-pressed true)", !!rb && rb.getAttribute("aria-pressed") === "true" && /Arrêter la récitation/.test(rb.getAttribute("aria-label")));
  rb.click();
  check("le bouton coupe la récitation : lecteur fermé, plus d'iframe, choix « non » gardé", !d.querySelector("#recitation-lecteur iframe") && w.localStorage.getItem("recitation-mosquees") === "non");
  d.querySelector('[data-video="ygnfUhIY09w"]').click();
  check("choisir Al-Fâtiha relance la récitation avec cette vidéo (choix « oui »)", /\/embed\/ygnfUhIY09w\?/.test(d.querySelector("#recitation-lecteur iframe").getAttribute("src")) && w.localStorage.getItem("recitation-mosquees") === "oui");
  check("crédit : « Récitation : cheikh Ali El Barrak (1899-1981), chaîne officielle » + lien vers la chaîne officielle", /Récitation : cheikh Ali El Barrak \(1899-1981\), chaîne officielle/.test(d.querySelector(".mq-credit-recitation").textContent)
    && !!d.querySelector('.mq-credit-recitation a[href="https://www.youtube.com/channel/UC4DO2q7J9Y71xeIKj0XqKDQ"]'));
  const { d: d2 } = await page("index.html", { stockage: { langue: "fr", "recitation-mosquees": "non" } });
  check("choix « sans le son » gardé : pas d'écran d'entrée, pas de lecteur", !d2.getElementById("entree") && !d2.querySelector("#recitation-lecteur iframe"));
  const { d: d3 } = await page("a-propos/index.html", { stockage: { langue: "fr", "recitation-mosquees": "oui" } });
  check("choix « avec la récitation » gardé : sur une autre page, le lecteur se relance seul (sans écran)", !d3.getElementById("entree") && !!d3.querySelector("#recitation-lecteur iframe"));
  const { d: d4 } = await page("index.html", { stockage: { langue: "fr" }, recherche: "son=0" });
  check("?son=0 : pas d'écran d'entrée (captures, liens partagés)", !d4.getElementById("entree"));
  const { d: d5, w: w5 } = await page("index.html", { stockage: { langue: "fr", "recitation-mosquees": "peut-etre" } });
  check("valeur inconnue dans la mémoire : traitée comme « pas de choix » (écran d'entrée)", !!d5.getElementById("entree") && w5.localStorage.getItem("recitation-mosquees") === "peut-etre");
}
// ---- 5. pages des grandes mosquées
{
  const manque = [];
  for (const s of GRANDES) {
    const { d, js } = await page(`mosquee/${s}/index.html`);
    const imgs = [...d.querySelectorAll("figure.mq-photo img")];
    if (js.length) manque.push(s + " erreur JS");
    if (!imgs.length || !imgs.every(i => existsSync(join(root, "mosquee", s, i.getAttribute("src"))))) manque.push(s + " photo");
    if (![...d.querySelectorAll("figure.mq-photo figcaption a")].every(a => /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(a.href) || (/^https:\/\/islamicart\.museumwnf\.org\/database_item\.php/.test(a.href) && /© MWNF — Discover Islamic Art/.test(a.parentNode.textContent)))) manque.push(s + " crédit");
    if (!d.querySelector("#histoire p") || !d.querySelector("#architecture p") || d.querySelectorAll(".mq-dates li").length < 3) manque.push(s + " textes");
    if (!d.querySelector('#sources a[href^="https://www.wikidata.org/wiki/Q"]') || d.querySelectorAll("#documents li a").length < 2) manque.push(s + " sources");
    const m = d.getElementById("mq-mini");
    if (!m || !(+m.dataset.lat > 30 && +m.dataset.lat < 37.6 && +m.dataset.lon > 7.4 && +m.dataset.lon < 11.7)) manque.push(s + " carte");
    if (!/"@type": "Mosque"/.test(lire(`mosquee/${s}/index.html`))) manque.push(s + " JSON-LD");
    if (![...d.querySelectorAll("a")].some(x => x.getAttribute("href") === "https://www.google.com/maps/dir/?api=1&destination=" + m.dataset.lat + "," + m.dataset.lon)) manque.push(s + " itinéraire");
  }
  check(`les ${GRANDES.length} grandes mosquées : photo locale créditée (Commons), histoire, architecture, ≥ 3 dates, carte en Tunisie, documents, sources Wikidata, itinéraire ${manque.join(" | ")}`, !manque.length);
  const { d } = await page("mosquee/zitouna/index.html");
  check("Zitouna : reconstruite en 863 (selon Discover Islamic Art), rôle d'université (Ibn Arafa), minaret de 1894", /863/.test(d.getElementById("histoire").textContent) && /Ibn Arafa/.test(d.getElementById("role").textContent) && /1894/.test(d.getElementById("dates").textContent));
  const { d: k } = await page("mosquee/kairouan/index.html");
  check("Kairouan : fondée en 670 par Okba ibn Nafi, minbar le plus ancien, lien UNESCO 499", /670/.test(k.getElementById("histoire").textContent) && /Okba ibn Nafi/.test(k.getElementById("histoire").textContent)
    && /plus ancien minbar/.test(k.getElementById("architecture").textContent) && !!k.querySelector('#documents a[href="https://whc.unesco.org/fr/list/499"]'));
}
// ---- 24/11/2026 : Sahib et-Tabaa devenue grande mosquée : l'ancienne adresse redirige (21 langues), jamais proposée à Google
{
  const anc = "mosquee/mosquee-saheb-ettabaa-q3324882/index.html";
  const ok = ["", ...AUTRES.map(l => l + "/")].every(l => existsSync(join(root, l + anc)) && redirection(l + anc) && /url=\.\.\/sahib-ettabaa\//.test(lire(l + anc))
    && /noindex/.test(lire(l + anc)) && existsSync(join(root, l + "mosquee/sahib-ettabaa/index.html")));
  check("ancienne adresse de Sahib et-Tabaa : redirige vers sa page de grande mosquée dans les 21 langues, noindex, hors plan du site", ok && !/saheb-ettabaa-q3324882/.test(lire("sitemap.xml")));
  const s = lire("mosquee/sahib-ettabaa/index.html"), z = lire("ar/mosquee/sahib-ettabaa/index.html");
  check("« En détail » (Discover Islamic Art, MWNF) : section sur les grandes mosquées, photos MWNF créditées, lien vers la fiche dans la langue (ar -> ;ar)",
    /id="details"/.test(s) && /id="details"/.test(lire("mosquee/kairouan/index.html")) && /© MWNF — Discover Islamic Art/.test(s)
    && /Mon01;7;ar"/.test(z) && /Mon01;7;en"/.test(lire("zh/mosquee/sahib-ettabaa/index.html")) && /Mon01;7;fr"/.test(s));
}
// ---- 24/11/2026 : prière du vendredi et lectures du Coran (assets/infos.js, données des visiteurs + source publique)
{
  const { w, d, js } = await page();
  const I = w.MQ_INFOS, sm = "osm-w95130047";                 // mosquée Sidi Mahrez
  const lieu = (w.MOSQUEES_LIEUX || []).find(l => l.i === sm);
  const b = lieu ? w.MOSQUEES_BULLE(lieu) : "";
  check("Coran : bulle de Sidi Mahrez = khatma du Coran le dernier samedi du mois, source citée (Facebook), « Prière du vendredi : heure inconnue — indiquez-la »",
    !!I && /khatma du Coran : le dernier samedi du mois/.test(b) && /facebook\.com\/profile\.php\?id=100082340236282/.test(b) && /heure inconnue — indiquez-la/.test(b) && !js.length);
  const chips = () => [...d.querySelectorAll("#mq-filtres [data-mode]")].map(x => x.dataset.mode + ":" + x.querySelector("b").textContent);
  check("filtres : « Coran 1 » présent, « Vendredi » absent tant qu'aucune heure n'est connue (jamais un filtre à 0)", chips().join(",") === "coran:1");
  w.MOSQUEES_SIGNALES.infos[lieu.i] = Object.assign(w.MOSQUEES_SIGNALES.infos[lieu.i] || {}, { joumoua: ["13h00", "signale", 1, ""] });
  d.dispatchEvent(new w.Event("langue"));
  d.querySelector('#mq-filtres [data-mode="vendredi"]') && d.querySelector('#mq-filtres [data-mode="vendredi"]').click();
  check("filtre « Vendredi » : apparaît dès qu'une heure est connue, s'active au clic, légende des couleurs affichée ; couleur 13:00 ≠ avant l'Asr ≠ autre",
    chips().includes("vendredi:1") && d.querySelector('#mq-filtres [data-mode="vendredi"]').getAttribute("aria-pressed") === "true"
    && !d.getElementById("mq-legende-vendredi").hidden && I.vendredi(sm) === "13h00" && new Set(Object.values(I.COULEURS)).size === 3);
  const box = d.createElement("div"); box.innerHTML = I.html(sm); d.body.appendChild(box);
  box.querySelector("[data-info-ouvrir]").click();
  const f = box.querySelector("form[data-info-form]");
  const ch = n => f.querySelector(`[name="${n}"]`);
  ch("joumoua").value = "autre"; ch("joumoua").dispatchEvent(new w.Event("change", { bubbles: true }));
  const heureVisible = !ch("heure").hidden; ch("heure").value = "12:30";
  ch("coran-jour").value = "asr"; ch("coran-mois").value = "ven"; ch("rang").value = "premier"; const demain = new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10); ch("coran-date").value = demain;
  w.__envois.length = 0; f.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await new Promise(r => setTimeout(r, 20));
  const env = w.__envois.map(e => e["entry.1939823394"] + " " + e["entry.897098257"] + " " + e["entry.506707149"]);
  check("formulaire « Indiquer ou corriger » : envoie LIEU-PRIERE-INFO (12:30, Coran après l'Asr, premier vendredi du mois) avec le jeton anonyme, rien d'autre",
    heureVisible && env.length === 4 && env.some(x => x.includes("|coran-date|" + demain + " ")) && env.every(x => /^LIEU-PRIERE-INFO osm-w95130047\|/.test(x) && /\|lp:[a-z0-9]{6,40}$/.test(x))
    && env.some(x => x.includes("|joumoua|12:30 ")) && env.some(x => x.includes("|coran-jour|asr ")) && env.some(x => x.includes("|coran-mois|ven-premier ")));
  w.__envois.length = 0; box.innerHTML = I.html(sm); box.querySelector("[data-iko]").click();
  await new Promise(r => setTimeout(r, 20));
  check("vote « N'est plus vrai » : envoie LIEU-PRIERE-INFO-KO sur la valeur affichée", w.__envois.length === 1 && w.__envois[0]["entry.1939823394"] === "LIEU-PRIERE-INFO-KO");
  const fi = await page("mosquee/sidi-mahrez/index.html");
  const ar = await page("ar/mosquee/sidi-mahrez/index.html");
  check("fiche de Sidi Mahrez : partie « Prière du vendredi et lecture du Coran » remplie (khatma, source), aussi en arabe ; fiche d'une autre mosquée : partie présente",
    /khatma du Coran : le dernier samedi du mois/.test(fi.d.getElementById("mq-infos").textContent) && /ختم القرآن/.test(ar.d.getElementById("mq-infos").textContent)
    && !fi.js.length && /id="vendredi-coran"/.test(lire(fiches[0])) && /data-lieu="osm-/.test(lire(fiches[0])));
}
// ---- 6. autres pages de mosquées (fiche Wikidata) : jamais vides, résumé Wikipédia cité, langue de repli annoncée
{
  const vides = [];
  for (const p of fiches) {
    const h = lire(p);
    if (!/class="mq-photo/.test(h) && !/class="mq-resume"/.test(h) && !/Fondée en/.test(h)) vides.push(p);
    if (/class="mq-resume"/.test(h) && !/creativecommons\.org\/licenses\/by-sa\/4\.0/.test(h)) vides.push(p + " licence");
  }
  check(`autres pages (${fiches.length}) : chacune a une photo, un résumé Wikipédia ou une année ; résumé cité « CC BY-SA 4.0 » ${vides.slice(0, 4).join(" | ")}`, !vides.length);
  const cible = fiches.find(p => { const h = lire(p); return /data-rl="fr"/.test(h) && !/data-rl="tr"/.test(h) && !/data-rl="en"/.test(h); });
  const { d, js } = await page(cible, { lang: "tr" });
  const choisi = d.querySelector(".mq-resume.choisi");
  check(`page sans résumé turc (${cible}) en turc : le résumé français est montré, avec la phrase qui le dit`, js.length === 0 && !!choisi && choisi.dataset.rl === "fr"
    && /Fransızca/.test(d.getElementById("mq-resume-note").textContent) && !d.getElementById("mq-resume-note").hidden);
  const cible2 = fiches.find(p => /data-nl="ar"/.test(lire(p)) && /data-nl="fr"/.test(lire(p)));
  const { d: e } = await page(cible2, { lang: "de" });
  const vus = [...e.querySelectorAll("h1 .nl")].filter(x => !x.hidden).map(x => x.dataset.nl);
  check("nom : sans nom allemand, le nom français est montré avec le nom arabe en second", (vus.includes("de") && vus.length <= 2) || (vus[0] === "fr" || vus.includes("fr")) && vus.includes("ar"));
}
// ---- 7. toutes les pages : Partager, Votre avis, menu, bouton de récitation
{
  const manque = [];
  const echantillon = AUTRES.flatMap(l => ["index.html", "a-propos/index.html", "grandes-mosquees/index.html", "mosquee/kairouan/index.html", fiches[0]].map(p => l + "/" + p));
  for (const p of [...PAGES_FR.filter(x => !x.startsWith("video/")), ...echantillon]) {
    const { d } = await page(p);
    if (d.querySelectorAll("header .partager").length !== 1) manque.push(p + " partager");
    if (!d.querySelector('footer a[href$="#avis"]')) manque.push(p + " avis");
    if (d.querySelectorAll(".menu a").length !== 9 || d.querySelectorAll('.menu a.menu-annuaire[target="_blank"][rel="noopener"] img').length !== 2) manque.push(p + " menu");
    if (d.querySelectorAll("header .rec-bouton").length !== 1) manque.push(p + " récitation");
  }
  check(`toutes les pages : Partager et bouton de récitation dans l'en-tête, « Votre avis », menu ${manque.slice(0, 5).join(" | ")}`, !manque.length);
}
// ---- 8. huit langues
{
  const manque = [];
  for (const p of PAGES_FR) {
    const h = lire(p), n = l => (h.match(new RegExp(`data-l="${l}"`, "g")) || []).length;
    if (n("fr") !== n("ar") || n("fr") !== n("en")) manque.push(`${p} (fr ${n("fr")}, ar ${n("ar")}, en ${n("en")})`);
  }
  for (const [a, b] of [["data-fr=", "data-en="], ["data-ph-fr=", "data-ph-en="], ["data-alt-ar=", "data-alt-en="]])
    for (const p of PAGES_FR) { const h = lire(p); if (h.split(a).length !== h.split(b).length) manque.push(p + " " + b); }
  check(`chaque texte français a sa traduction arabe ET anglaise, sur toutes les pages ${manque.slice(0, 4).join(" | ")}`, !manque.length);
  const NOUVELLES = ["tr", "id", "ur", "de", "es", "it", "pt", "nl", "zh", "ja", "ko", "hi", "ru", "vi", "th", "tl", "sv", "ro"];
  const cle0 = s => String(s).replace(/\s+/g, " ").trim();
  const TR = (() => { const w = {}; new Function("window", lire("assets/langues.js"))(w);
    // on lit les SOURCES des traductions (assets/langues.js, assets/trad/, tools/langues_plus/), pas les fichiers fabriqués
    // assets/l/<langue>.js : sinon une traduction retirée d'une source ne serait pas vue (sabotage « traduction turque manque »)
    // textes des grandes mosquées dans les 7 langues ajoutées le 13/10/2026 : tools/langues_plus/ (écrits dans les pages de langue)
    const P = JSON.parse(lire("tools/langues_plus/_francais.json")), frP = [...P.ui, ...P.contenu];
    for (const l of ["it", "pt", "nl", "zh", "ja", "ko", "hi", "ru", "vi", "th", "tl", "sv", "ro"]) (w.TRADUCTIONS[l] = w.TRADUCTIONS[l] || {}, lire(`tools/langues_plus/${l}.txt`)).split(String.fromCharCode(10)).filter(x => x.trim()).forEach(x => {
      const i = x.indexOf(String.fromCharCode(9)); w.TRADUCTIONS[l][frP[+x.slice(0, i)].replace(/\s+/g, " ").trim()] = x.slice(i + 1); });
    for (const f of readdirSync(join(root, "assets/trad"))) new Function("window", lire("assets/trad/" + f))(w);
    // textes ajoutés le 23/10/2026 : tools/textes/base/<nom>.json (fr, ar, en) + tools/textes/<langue>.json (« nom/clé »)
    const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    for (const f of readdirSync(join(root, "tools/textes/base")).filter(x => x.endsWith(".json"))) {
      const base = JSON.parse(lire("tools/textes/base/" + f)), nomF = f.slice(0, -5);
      for (const l of NOUVELLES) { const T = existsSync(join(root, `tools/textes/${l}.json`)) ? JSON.parse(lire(`tools/textes/${l}.json`)) : {};
        for (const [k, v] of Object.entries(base)) if (T[nomF + "/" + k]) (w.TRADUCTIONS[l] = w.TRADUCTIONS[l] || {})[cle0(esc(v.fr))] = T[nomF + "/" + k]; }
    }
    return w.TRADUCTIONS || {}; })();
  const cle = s => String(s).replace(/\s+/g, " ").trim();
  const textes = new Map(), structure = [];
  const ajouter = (fr, ou) => { fr = cle(fr || ""); if (fr && !textes.has(fr)) textes.set(fr, ou); };
  for (const p of PAGES_FR) {
    const d = new JSDOM(lire(p)).window.document;
    d.querySelectorAll('[data-l="fr"]').forEach(f => f.tagName === "UL" ? [...f.children].forEach(li => ajouter(li.innerHTML, p)) : ajouter(f.innerHTML, p));
    d.querySelectorAll('[data-l="en"]').forEach(e => { const f = e.previousElementSibling && e.previousElementSibling.previousElementSibling;
      if (!f || f.dataset.l !== "fr" || e.previousElementSibling.dataset.l !== "ar") structure.push(p + " : " + cle(e.textContent).slice(0, 30)); });
    d.querySelectorAll("[data-fr]").forEach(o => ajouter(o.dataset.fr, p));
    d.querySelectorAll("[data-ph-fr]").forEach(o => ajouter(o.dataset.phFr, p));
    d.querySelectorAll("img[data-alt-ar]").forEach(o => ajouter(o.dataset.altFr || o.alt, p));
    d.querySelectorAll("[data-vfr]").forEach(o => ajouter(o.dataset.vfr, p));
  }
  const lit = s => JSON.parse('"' + s + '"');
  for (const f of readdirSync(join(root, "assets")).filter(f => f.endsWith(".js") && f !== "langues.js")) {
    const js = lire("assets/" + f);
    for (const m of js.matchAll(/"((?:[^"\\]|\\.)*)"\s*,\s*"(?:[^"\\]|\\.)*[؀-ۿ](?:[^"\\]|\\.)*"/g)) {
      const fr = lit(m[1]); if (fr.length > 2 && /[A-Za-zÀ-ÿ]/.test(fr) && !/[؀-ۿ]/.test(fr)) ajouter(fr, f);
    }
    for (const m of js.matchAll(/\bfr:\s*"((?:[^"\\]|\\.)*)"[^}]*?\ben:\s*"/g)) ajouter(lit(m[1]), f);
  }
  // 28/11/2026 (« en chiffres ») : un texte avec des nombres ({n}, {m}…) de tools/textes/ est traduit par son MODÈLE ; les noms des
  // 24 gouvernorats (tools/gouvernorats.py) restent leur nom officiel en lettres latines quand la langue n'a pas de traduction déjà écrite
  const MODELES = [];
  for (const f of readdirSync(join(root, "tools/textes/base")).filter(x => x.endsWith(".json"))) {
    const base = JSON.parse(lire("tools/textes/base/" + f)), nomF = f.slice(0, -5);
    for (const [k, v] of Object.entries(base)) if (/\{\w+\}/.test(v.fr)) MODELES.push({ re: new RegExp("^" + cle0(v.fr).replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\\?\{\w+\\?\}/g, "[\\d\\s-]+") + "$"),
      ok: l => { const T = existsSync(join(root, `tools/textes/${l}.json`)) ? JSON.parse(lire(`tools/textes/${l}.json`)) : {}; return !!String(T[nomF + "/" + k] || "").trim(); } });
  }
  const GOUV_NOMS = new Set([...lire("tools/gouvernorats.py").matchAll(/\("TN-\d\d", "([^"]+)", "[^"]+"\)/g)].map(m => m[1]));
  const traduit = (fr, l) => String((TR[l] || {})[fr] || "").trim() || GOUV_NOMS.has(fr) || MODELES.some(m => m.re.test(fr) && m.ok(l));
  const absents = [];
  for (const [fr, ou] of textes) for (const l of NOUVELLES) if (!traduit(fr, l)) absents.push(`${l} « ${fr.slice(0, 50)} » (${ou})`);
  check(`(a) 8 langues : les ${textes.size} textes français (pages + scripts) ont une traduction en ${NOUVELLES.join(", ")}`
    + (absents.length ? ` — MANQUE ${absents.length} : ${absents.slice(0, 6).join(" | ")}` : ""), textes.size >= 250 && !absents.length);
  check("(a) chaque texte « en » suit ses textes « fr » et « ar » " + structure.slice(0, 3).join(" | "), !structure.length);
  const balises = []; for (const l of NOUVELLES) for (const [fr, t] of Object.entries(TR[l] || {})) if ((fr.match(/</g) || []).length !== (t.match(/</g) || []).length || (/\{n\}/.test(fr) && !/\{n\}/.test(t)) || (/\{l\}/.test(fr) && !/\{l\}/.test(t))) balises.push(l + " « " + fr.slice(0, 30) + " »");
  check("(a) traductions : mêmes balises HTML et mêmes « {n} » / « {l} » que le français " + balises.slice(0, 4).join(" | "), !balises.length);
  check("un dictionnaire d'interface par langue (assets/l/<langue>.js), chargé par les pages de cette langue seulement ; aucun pour l'arabe et l'anglais",
    NOUVELLES.every(l => existsSync(join(root, `assets/l/${l}.js`)) && lire(`${l}/index.html`).includes(`assets/l/${l}.js`) && !lire(`${l}/index.html`).includes("assets/langues.js"))
    && !/assets\/(l\/|langues\.js)/.test(lire("ar/index.html")) && !/assets\/trad\//.test(lire("tr/mosquee/kairouan/index.html")));
  {   // boutons The Message et Points d'eau dans le menu, après « Signaler un lieu », dans la langue du visiteur (13/10/2026)
    const liens = async (p, o) => [...(await page(p, o)).d.querySelectorAll(".menu a")].map(a => a.getAttribute("href"));
    const fr = await liens("index.html"), es = await liens("index.html", { lang: "es" }), tr = await liens("mosquee/kairouan/index.html", { lang: "tr" });
    check("menu : The Message et Points d'eau juste après « Signaler un lieu », avant « À propos » ; ouverts dans la langue du visiteur (anglais si le site ne l'a pas)",
      /#signaler$/.test(fr[5]) && fr[6] === "https://message.clicvia.com/?lang=fr" && fr[7] === "https://eau.clicvia.com/" && /a-propos\/$/.test(fr[8])
      && /role-de-la-mosquee\/$/.test(fr[2]) && /histoires-des-mosquees\/$/.test(fr[3]) && /construire-une-mosquee\/$/.test(fr[4])
      && es[6] === "https://message.clicvia.com/?lang=es" && es[7] === "https://eau.clicvia.com/es/" && /^https:\/\/message\.clicvia\.com\/\?lang=/.test(tr[6]) && /^https:\/\/eau\.clicvia\.com\/tr\/$/.test(tr[7]));
  }
  check("CSS : les éléments « en » sont montrés pour tr, id, ur, de, es", NOUVELLES.every(l => lire("assets/style.css").includes(`html[lang="${l}"] [data-l="en"]`)));
  // ---- une adresse par langue : chaque page de langue est écrite dans sa langue, avec sa propre adresse officielle
  const pbL = [], droite = ["ar", "ur"];
  for (const p of PAGES_LANGUE) {
    const h = lire(p), l = langueDe(p), fr = p.slice(l.length + 1), url = BASE + p.replace(/index\.html$/, "");
    if (!PAGES_FR.includes(fr)) { pbL.push(p + " sans page française"); continue; }
    if (!new RegExp(`<html lang="${l}" dir="${droite.includes(l) ? "rtl" : "ltr"}"`).test(h)) pbL.push(p + " lang/dir");
    if (!h.includes(`<link rel="canonical" href="${url}">`) || !h.includes(`<meta property="og:url" content="${url}">`)) pbL.push(p + " adresse officielle");
    const garde = ["ar", "en"].includes(l) ? l : "en";
    if (["fr", "ar", "en"].some(x => x !== garde && h.includes(`data-l="${x}"`))) pbL.push(p + " reste d'une autre langue");
    if ([...h.matchAll(/(?:data-src|src|href)="((?:\.\.\/)*)(?:assets|donnees)\//g)].some(m => m[1] !== "../".repeat(p.split("/").length - 1))) pbL.push(p + " chemin des fichiers communs");
    if (!sansIndex(p) && !h.includes(`hreflang="${l}" href="${url}"`)) pbL.push(p + " hreflang vers elle-même");
    if (sansIndex(p) && /hreflang=/.test(h)) pbL.push(p + " noindex avec hreflang");
    if (h.match(/<title>([^<]*)<\/title>/)[1] === lire(fr).match(/<title>([^<]*)<\/title>/)[1] && l !== "en") pbL.push(p + " titre resté en français");
  }
  check(`une adresse par langue : ${PAGES_LANGUE.length} pages (${AUTRES.length} langues × ${PAGES_FR.filter(p => !p.startsWith("video/")).length}), chacune dans sa langue (lang, sens, titre, adresse officielle, fichiers communs) ${pbL.slice(0, 4).join(" | ")}`,
    PAGES_LANGUE.length === AUTRES.length * PAGES_FR.filter(p => !p.startsWith("video/")).length && !pbL.length);
  const pbH = [];
  for (const p of PAGES_FR.filter(x => !x.startsWith("video/") && !redirection(x))) {
    const h = lire(p), dossier = p.replace(/index\.html$/, "");
    const liens = Object.fromEntries([...h.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map(m => [m[1], m[2]]));
    // 25/11/2026 (plan Google, B.1) : une fiche maigre en français (noindex) n'a pas de lien hreflang « fr » ; maigre partout : aucun lien
    const frIndex = !sansIndex(p), attendues = [...(frIndex ? ["fr"] : []), ...AUTRES.filter(l => !sansIndex(l + "/" + p))];
    if (!attendues.length) { if (Object.keys(liens).length) pbH.push(p + " maigre partout mais avec des liens hreflang"); continue; }
    if ((frIndex ? liens.fr !== BASE + dossier : "fr" in liens) || !liens["x-default"] || /[?]lang=/.test(Object.values(liens).join(" "))) pbH.push(p + " français / x-default");
    if (attendues.some(l => l !== "fr" && liens[l] !== BASE + l + "/" + dossier) || Object.keys(liens).length !== attendues.length + 1) pbH.push(p + " langues");
    for (const l of attendues.filter(x => x !== "fr")) if ([...lire(l + "/" + p).matchAll(/<link rel="alternate"[^>]*>/g)].join("") !== [...h.matchAll(/<link rel="alternate"[^>]*>/g)].join("")) pbH.push(l + "/" + p + " liens différents de la page française");
  }
  check(`hreflang : chaque page française et ses versions de langue portent les MÊMES liens (ar/, en/, tr/…), plus aucun « ?lang= » ${pbH.slice(0, 4).join(" | ")}`, !pbH.length);
  check("accueil, À propos, liste et grandes mosquées : proposés à Google dans les 8 langues ; x-default = anglais",
    ["index.html", "a-propos/index.html", "grandes-mosquees/index.html", ...grandesPages].every(p => AUTRES.every(l => !sansIndex(l + "/" + p)) && lire(p).includes(`hreflang="x-default" href="${BASE}en/${p.replace(/index\.html$/, "")}"`)));
  {
    const sans = PAGES_LANGUE.filter(sansIndex), fr0 = fiches.find(p => sansIndex("de/" + p));
    check(`autres mosquées : une version sans nom ni résumé dans la langue n'est pas proposée à Google (${sans.length} versions « noindex », hors plan du site)`,
      sans.length > 100 && sans.every(p => fiches.includes(p.slice(p.indexOf("/") + 1)) || p.slice(p.indexOf("/") + 1).startsWith("mosquee-monde/") || redirection(p)) && !!fr0 && !lire(fr0).includes('hreflang="de"'));
  }
  {
    // 25/11/2026 (plan Google d'Ahmed, B.1) : une version de langue d'une fiche avec moins de 150 mots PROPRES dans sa langue n'est plus
    // proposée à Google (français et arabe gardés si la fiche a une photo) ; jamais les pages principales ; aucune page noindex dans le plan
    const plan = lire("sitemap.xml"), locs = [...plan.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].slice(BASE.length));
    const maigre = "zh/mosquee/mosquee-chorfa-q135193509/index.html", gardee = "mosquee/mosquee-chorfa-q135193509/index.html";
    const enPlan = p => locs.includes(p.replace(/index\.html$/, ""));
    const noindexEnPlan = locs.filter(c => existsSync(join(root, c + "index.html")) && sansIndex(c + "index.html"));
    check(`pages maigres : version chinoise d'une fiche d'une phrase « noindex » et hors du plan, version française (avec photo) ouverte à Google mais hors du plan réduit (VIS.3) ; aucune page noindex dans le plan (${noindexEnPlan.length}) ; ${locs.length} adresses`,
      sansIndex(maigre) && !enPlan(maigre) && !sansIndex(gardee) && !enPlan(gardee) && !noindexEnPlan.length && locs.length >= 140 && locs.length <= 160
      && ["", "a-propos/", "grandes-mosquees/", "ar/", "en/"].every(c => locs.includes(c) && !sansIndex(c + "index.html")));
  }
}
{
  const { w, d, js } = await page("index.html", { lang: "tr", stockage: { "recitation-mosquees": "non" } });
  check("adresse tr/ : turc, de gauche à droite, titre traduit, menu et filtres en turc ; une simple visite n'enregistre aucun choix de langue",
    d.documentElement.lang === "tr" && d.documentElement.dir === "ltr" && d.querySelector('h1 [data-l="en"]').textContent === "Tunus camileri: harita ve tarih"
    && [...d.querySelectorAll(".menu a")].some(a => a.textContent === "Harita") && /Cami/.test(d.getElementById("mq-filtres").textContent)
    && w.localStorage.getItem("langue") === null && w.localStorage.getItem("langue-mosquees") === null && w.__allers.length === 0 && js.length === 0
    && /^Tunus Camileri/.test(d.title) && d.querySelector(".menu a").getAttribute("href") === "./" && d.querySelector(".logo-mark").getAttribute("src") === "../assets/logo.svg");
  const { d: u } = await page("mosquee/kairouan/index.html", { lang: "ur" });
  check("page Kairouan en ourdou : de droite à gauche, histoire traduite (trad/g-kairouan.js)", u.documentElement.dir === "rtl" && /عقبہ بن نافع/.test(u.querySelector('#histoire p [data-l="en"]').textContent));
  const { d: a } = await page("mosquee/sousse/index.html", { lang: "ar" });
  check("page Sousse en arabe : nombres isolés (U+2066) et texte arabe", a.documentElement.dir === "rtl" && /⁦851-862⁩/.test(a.querySelector('#histoire p [data-l="ar"]').textContent));
}
{
  const { w, d, js } = await page("index.html");
  const bouton = () => d.querySelector(".langues-bouton"), liste = () => d.getElementById("langues-liste");
  check("sélecteur compact « FR ▾ » : liste des 15 langues écrites dans leur langue",
    /FR/.test(bouton().textContent) && liste().hidden && [...liste().querySelectorAll("[data-lang]")].map(b => b.textContent).join("|") === "Français|العربية|English|Türkçe|Bahasa Indonesia|اردو|Deutsch|Español|Italiano|Português|Nederlands|中文|日本語|한국어|हिन्दी|Русский|Tiếng Việt|ไทย|Filipino|Svenska|Română");
  bouton().click(); [...liste().querySelectorAll("[data-lang]")].find(b => b.textContent === "Deutsch").click();
  check("choisir Deutsch : ouvre l'adresse de/, « langue-mosquees » = de, « langue » partagée inchangée (fr) ; la page française ne change pas sur place",
    w.__allers.join() === "/de/" && d.documentElement.lang === "fr" && w.localStorage.getItem("langue-mosquees") === "de" && w.localStorage.getItem("langue") === "fr" && js.length === 0);
  const { w: wd, d: dd } = await page("index.html", { lang: "de", stockage: { "langue-mosquees": "de", "recitation-mosquees": "non" } });
  dd.querySelector(".langues-bouton").click(); dd.querySelector('#langues-liste [data-lang="fr"]').click();
  check("page allemande (de/) : texte allemand écrit dans la page, bouton « DE » ; revenir au français ouvre l'adresse française",
    dd.documentElement.lang === "de" && dd.querySelector('h1 [data-l="en"]').textContent === "Die Moscheen Tunesiens: Karte und Geschichte" && /DE/.test(dd.querySelector(".langues-bouton").textContent)
    && /Die Moscheen Tunesiens: Karte und Geschichte/.test(lire("de/index.html")) && wd.__allers.join() === "/" && wd.localStorage.getItem("langue-mosquees") === "fr");
  const { w: ws, d: s } = await page("index.html", { stockage: { "recitation-mosquees": "non" } });
  const prop = s.querySelector(".autre-langue a");
  check("sans choix enregistré, téléphone en anglais : la page reste en français (Google lit la bonne langue) et PROPOSE « English → » (adresse en/)",
    s.documentElement.lang === "fr" && ws.__allers.length === 0 && !!prop && prop.getAttribute("href") === "/en/" && /English/.test(prop.textContent));
  prop.click();
  check("toucher « English → » : choix gardé, adresse en/ ouverte", ws.__allers.join() === "/en/" && ws.localStorage.getItem("langue-mosquees") === "en");
  const { w: w2, d: s2 } = await page("index.html", { lang: "xx", stockage: { langue: "ar", "recitation-mosquees": "non" } });
  check("?lang=xx inconnu ignoré : la page française reste française", s2.documentElement.lang === "fr" && w2.__allers.length === 0);
  const { w: w3 } = await page("mosquee/kairouan/index.html", { lang: "ar", adresseFr: true, recherche: "lieu=x" });
  const { w: w4 } = await page("grandes-mosquees/index.html", { stockage: { "langue-mosquees": "tr", "recitation-mosquees": "non" } });
  const { w: w5, d: d5 } = await page("index.html", { lang: "ur", stockage: { "langue-mosquees": "ur", "recitation-mosquees": "non" } });
  check("ancien lien « ?lang=ar » → adresse ar/ de la même page (le reste de l'adresse est gardé) ; choix déjà fait (turc) → adresse tr/ ; bonne adresse : rien ne bouge, pas de proposition",
    w3.__allers.join() === "/ar/mosquee/kairouan/?lieu=x" && w4.__allers.join() === "/tr/grandes-mosquees/" && w5.__allers.length === 0 && !d5.querySelector(".autre-langue"));
  {
    const { d: c } = await page("index.html", { lang: "es" });
    const lv = c.getElementById("lien-video");
    check("adresse es/ : liens du menu et du pied dans la langue, lien vers la vidéo (?lang=es), liens des grandes mosquées dans es/",
      c.querySelector('.menu a[href="grandes-mosquees/"]') && c.querySelector('footer a[href="a-propos/"]') && !!lv && lv.querySelector("a").getAttribute("href") === "/video/?lang=es"
      && /href="mosquee\/kairouan\/"/.test(lire("es/index.html")) && /src="\.\.\/assets\/charge-carte\.js[^"]*" data-scripts="\.\.\/donnees\/lieux\.js/.test(lire("es/index.html")));   // 19/11/2026 : carte au 1er geste
  }
}
// ---- page vidéo : sans son ; Al-Fâtiha (chaîne officielle) démarre et s'arrête avec la vidéo, sans écran d'entrée (09/10/2026)
{
  const { w, d } = await page("video/index.html", { stockage: { langue: "fr" } });
  const v = d.querySelector("video.video-lecteur");
  const avant = !d.getElementById("entree") && /voix de cheikh Ali El Barrak/.test((d.querySelector(".video-recitation") || {}).textContent || "");
  v.dispatchEvent(new w.Event("play"));
  const f = d.querySelector("#recitation-lecteur iframe");
  const joue = !!f && /youtube-nocookie\.com\/embed\/ygnfUhIY09w\?/.test(f.src);
  v.dispatchEvent(new w.Event("pause"));
  check("page vidéo : pas d'écran d'entrée, ligne « voix de cheikh Ali El Barrak », lecture → Al-Fâtiha officielle, pause → arrêt",
    avant && joue && !d.querySelector("#recitation-lecteur iframe"));
}
// ---- 9. mosquées du monde entier (demande d'Ahmed du 09/10/2026) : OpenStreetMap lu en direct hors de Tunisie, une couleur par pays,
//         « Chercher une ville du monde » (Nominatim). Faux serveurs : le 1er répond « vide + erreur cachée ».
{
  const { w, d, js } = await page();
  const M = w.MOSQUEES_MONDE, L = w.MOSQUEES_LIEUX, MO = w.MOSQUEES_MONDE_LIEUX;
  const total0 = d.getElementById("mq-total").textContent, filtres0 = d.getElementById("mq-filtres").textContent;
  const tunisien = L.find(l => /^osm-n\d+$/.test(l.i));
  const ZONE = [
    { type: "area", id: 3600192756, tags: { admin_level: "2", "ISO3166-1": "DZ", name: "الجزائر", "name:fr": "Algérie", "name:en": "Algeria" } },
    { type: "node", id: 101, lat: 36.7853, lon: 3.0606, tags: { amenity: "place_of_worship", religion: "muslim", name: "جامع كتشاوة", "name:fr": "Mosquée Ketchaoua" } },
    { type: "way", id: 202, center: { lat: 36.73, lon: 3.13 }, tags: { amenity: "place_of_worship", religion: "muslim", place_of_worship: "musalla" } },
    { type: "node", id: 303, lat: 36.70, lon: 3.10, tags: { amenity: "place_of_worship", religion: "christian", name: "Église" } },
    { type: "node", id: 404, lat: 36.71, lon: 3.20, tags: { amenity: "place_of_worship", religion: "muslim", name: "Mosquée près de la frontière", "addr:country": "MA" } },
    { type: "node", id: +tunisien.i.slice(5), lat: tunisien.a, lon: tunisien.o, tags: { amenity: "place_of_worship", religion: "muslim", name: "déjà connue" } }];
  const appels = [], corps = [];
  w.fetch = async (url, o) => { appels.push(String(url)); corps.push(o && o.body ? String(o.body.get("data")) : "");
    return appels.length === 1 ? { ok: true, json: async () => ({ elements: [], remark: "runtime error: Query timed out in \"query\"" }) }
      : { ok: true, json: async () => ({ elements: ZONE }) }; };
  const els = await M.lireZone(36.6, 2.9, 36.9, 3.3);
  check("monde : 1er serveur (mail.ru) « vide + erreur cachée » → réponse du 2e (overpass-api.de) ; requête = lieux de prière musulmans de la zone",
    /maps\.mail\.ru/.test(appels[0]) && /overpass-api\.de/.test(appels[1]) && els.length === ZONE.length
    && /nwr\["amenity"="place_of_worship"\]\["religion"="muslim"\]\(36\.6000,2\.9000,36\.9000,3\.3000\)/.test(corps[0]) && /out center tags 2000/.test(corps[0]));
  // pays du centre : demande séparée (is_in) ; serveur sans « zones » (erreur cachée) → serveur suivant ; tout Overpass en panne → Nominatim
  const ap = [];
  w.fetch = async (url, o) => { ap.push(String(url) + " " + (o && o.body ? String(o.body.get("data")) : ""));
    return /mail\.ru/.test(url) ? { ok: true, json: async () => ({ elements: [], remark: "runtime error: open64: 2 No such file or directory area_blocks.bin" }) }
      : { ok: true, json: async () => ({ elements: [ZONE[0]] }) }; };
  const pDZ = await w.MOSQUEES_MONDE.lirePays(36.75, 3.1), nAp = ap.length, pDZ2 = await w.MOSQUEES_MONDE.lirePays(36.76, 3.11);
  const ap2 = [];
  w.fetch = async (url) => { ap2.push(String(url)); if (!/nominatim/.test(url)) throw new Error("panne");
    return { ok: true, json: async () => ({ address: { country_code: "tr" } }) }; };
  const pTR = await w.MOSQUEES_MONDE.lirePays(41.01, 28.98);
  check(`monde : pays du centre par is_in (${pDZ}), gardé en mémoire (pas de 2e demande : ${nAp} → ${ap.length}) ; Overpass en panne → Nominatim reverse (${pTR})`,
    pDZ === "DZ" && pDZ2 === "DZ" && ap.length === nAp && /is_in\(36\.7500,3\.1000\)/.test(ap[0]) && pTR === "TR"
    && ap2.filter(u => /nominatim\.openstreetmap\.org\/reverse\?format=json&lat=41\.0100&lon=28\.9800&zoom=3/.test(u)).length === 1 && ap2.length === M.OVERPASS.length + 1);   // chaque serveur Overpass essayé une fois, puis Nominatim
  const n1 = M.ajouterZone(els, ""), n2 = M.ajouterZone(els, "DZ");
  const k = MO.find(l => l.i === "osm-n101"), s = MO.find(l => l.i === "osm-w202"), f = MO.find(l => l.i === "osm-n404");
  check(`monde : 3 lieux ajoutés (${n1}), puis 0 (pas de doublon : ${n2}) ; église écartée ; mosquée tunisienne déjà connue jamais ajoutée en double`,
    n1 === 3 && n2 === 0 && !MO.some(l => l.i === "osm-n303") && !MO.some(l => l.i === tunisien.i) && L.filter(l => l.i === tunisien.i).length === 1);
  check("monde : nom dans la langue de la page (name:fr), salle de prière (musalla), pays du centre (DZ), addr:country respecté (MA)",
    !!k && w.MOSQUEES_NOM(k) === "Mosquée Ketchaoua" && k.t === "m" && k.pays === "DZ" && !!s && s.t === "s" && s.pays === "DZ" && !!f && f.pays === "MA");
  const teinte = c => +((/^hsl\((\d+)/.exec(c) || [])[1]);
  const interdite = h => (h >= 140 && h <= 225) || (h >= 18 && h <= 50);                 // vert / bleu / orange / or de la Tunisie
  const codes = ["DZ", "TR", "MA", "LY", "EG", "FR", "DE", "ID", "PK", "SA", "GB", "US", "NG", "SN", "BD", "MY", "IR", "IQ", "SY", "ES"];
  check(`monde : couleur du pays stable (${k && k.c}), Algérie ≠ Turquie (${M.couleurPays("TR")}) ≠ Maroc, jamais les couleurs de la Tunisie`,
    !!k && k.c === M.couleurPays("DZ") && k.c === M.couleurPays("DZ") && s.c === k.c && f.c === M.couleurPays("MA")
    && new Set([M.couleurPays("DZ"), M.couleurPays("TR"), M.couleurPays("MA"), M.couleurPays("LY")]).size === 4
    && codes.every(c => !interdite(teinte(M.couleurPays(c)))));
  check("monde : le compteur du haut et les filtres restent ceux de la Tunisie", d.getElementById("mq-total").textContent === total0 && d.getElementById("mq-filtres").textContent === filtres0);
  M.legende();
  const leg = d.getElementById("mq-pays");
  check("monde : légende « Couleur = pays » sous la carte : Tunisie, Algérie (2), Maroc (nom traduit), avec leurs couleurs",
    !leg.hidden && /Couleur = pays/.test(leg.textContent) && /Tunisie/.test(leg.querySelector('[data-pays="TN"]').textContent)
    && /Algérie\s*2/.test(leg.querySelector('[data-pays="DZ"]').textContent) && /Maroc/.test(leg.querySelector('[data-pays="MA"]').textContent)
    && leg.querySelector('[data-pays="DZ"] i').style.background !== leg.querySelector('[data-pays="MA"] i').style.background);
  const b = w.MOSQUEES_BULLE(k);
  check("monde : bulle simple (nom, type, pays, itinéraire, OpenStreetMap), sans page ni vote", /Mosquée Ketchaoua/.test(b) && /Algérie/.test(b)
    && b.includes("google.com/maps/dir/?api=1&destination=36.7853,3.0606") && b.includes("openstreetmap.org/node/101") && /lu en direct/.test(b) && !/data-ok=|mq-bulle-page/.test(b));
  check("monde : la recherche par nom trouve aussi les mosquées étrangères déjà chargées (« ketchaoua »)", (w.MOSQUEES_CHERCHER("ketchaoua") || []).some(l => l.i === "osm-n101"));
  check("monde : sans nom → « Salle de prière — Algérie »", w.MOSQUEES_NOM(s) === "Salle de prière — Algérie");
  // tous les serveurs : les 2 premiers en panne → le 3e
  const appels2 = [];
  w.fetch = async (url) => { appels2.push(String(url)); if (appels2.length <= 2) throw new Error("panne"); return { ok: true, json: async () => ({ elements: [ZONE[1]] }) }; };
  const els2 = await M.lireZone(41, 28.9, 41.1, 29.1);
  check("monde : les 2 premiers serveurs en panne → le 3e (kumi.systems) répond", els2.length === 1 && /overpass\.kumi\.systems/.test(appels2[2]));
  // « Chercher une ville du monde » : Nominatim seulement à la validation (Entrée ou bouton), jamais à chaque frappe
  const nomi = [];
  w.fetch = async (url) => { nomi.push(String(url)); return { ok: true, json: async () => [{ lat: "39.92", lon: "32.85", display_name: "Ankara, Türkiye" }] }; };
  const q = d.getElementById("mq-q");
  q.value = "Ankara"; q.dispatchEvent(new w.Event("input", { bubbles: true }));
  await new Promise(r => setTimeout(r, 350));
  const avant = nomi.length, bouton = d.querySelector("#mq-resultats [data-ville-monde]");
  q.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  await new Promise(r => setTimeout(r, 30));
  check("ville du monde : rien envoyé pendant la frappe ; bouton « Chercher une ville du monde » ; Entrée → 1 requête Nominatim (format json, limit 1) ; carte centrée annoncée",
    avant === 0 && !!bouton && /Chercher une ville du monde/.test(bouton.textContent) && nomi.length === 1
    && /^https:\/\/nominatim\.openstreetmap\.org\/search\?format=json&q=Ankara&limit=1/.test(nomi[0]) && /Carte centrée sur : Ankara, Türkiye \(recherche Nominatim/.test(d.getElementById("mq-info").textContent));
  q.value = "Ankara"; q.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  await new Promise(r => setTimeout(r, 30));
  check("ville du monde : la même ville n'est pas redemandée à Nominatim (mémoire)", nomi.length === 1);
  M.zoneTxt("Ailleurs dans le monde : zoomez sur une région, ou cherchez une ville, pour voir ses mosquées.");
  check("monde : message de zone sous la carte (#mq-zone) ; aucune erreur JS", /zoomez sur une région/.test(d.getElementById("mq-zone").textContent) && js.length === 0);
  const csp = p => (/connect-src([^;]*)/.exec(lire(p)) || [])[1] || "";
  check("CSP (accueil, À propos, une page de mosquée) : connect-src autorise les 5 serveurs OpenStreetMap et Nominatim",
    ["index.html", "a-propos/index.html", "mosquee/zitouna/index.html"].every(p => M.OVERPASS.every(u => csp(p).includes(new URL(u).origin)) && csp(p).includes("https://nominatim.openstreetmap.org")));
  const { d: apr } = await page("a-propos/index.html");
  check("À propos : « Ailleurs dans le monde » (OpenStreetMap en direct) et Nominatim dans les sources", /Ailleurs dans le monde/.test(apr.querySelector('.sources[data-l="fr"]').textContent) && /Nominatim/.test(apr.querySelector('.sources[data-l="fr"]').textContent));
}
// ---- 9. ajouts du 23/10/2026 (demandes d'Ahmed) : recherche des grandes mosquées du monde, tri, pages Rôle / Histoires /
//         Construire / Grandes mosquées du monde, descriptions écrites par nous (Djerba…) — jamais liés aux données du jour
{
  const NOUV = ["role-de-la-mosquee/", "histoires-des-mosquees/", "construire-une-mosquee/", "grandes-mosquees-du-monde/"];
  check("nouvelles pages : Rôle, Histoires, Construire, Grandes mosquées du monde, en 21 langues (adresse par langue)",
    NOUV.every(c => existsSync(join(root, c, "index.html")) && AUTRES.every(l => existsSync(join(root, l, c, "index.html")))));
  // recherche : liste tunisienne filtrée, requête Wikidata propre, résultats triables
  const { w, d, js } = await page("grandes-mosquees/index.html");
  const R = w.MOSQUEES_RECHERCHE;
  const n = R.filtrer("kairouan"), visibles = [...d.querySelectorAll(".mq-grande")].filter(a => !a.hidden);
  check("grandes mosquées : la recherche filtre la liste (Kairouan) et masque le reste", n >= 1 && visibles.length >= 1 && visibles.length < d.querySelectorAll(".mq-grande").length
    && visibles.every(a => /kairouan/i.test(a.textContent)));
  R.filtrer("");
  check("recherche du monde : mot nettoyé (rien qui casse la requête) ; requête = mosquées Wikidata (P31 Q32815) dans la langue de la page",
    R.nettoyer('Is"tan}bul') === "Is tan bul" && /haswbstatement:P31=Q32815/.test(R.requete("Istanbul", "fr")) && /fr\.wikipedia\.org/.test(R.requete("Istanbul", "fr")));
  const reponse = { results: { bindings: [
    { item: { value: "http://www.wikidata.org/entity/Q1" }, label: { value: "Mosquée B" }, liens: { value: "50" }, date: { value: "1609-01-01T00:00:00Z" }, coord: { value: "Point(28.97 41.0)" } },
    { item: { value: "http://www.wikidata.org/entity/Q1255269" }, label: { value: "Mosquée A" }, liens: { value: "40" }, date: { value: "0670-01-01T00:00:00Z" } }] } };
  w.__wikidata = async () => reponse;
  R.chercher("Zqxtest", true); await new Promise(r => setTimeout(r, 30));     // mot absent de notre liste du monde : seulement la réponse simulée
  const res = () => [...d.querySelectorAll("#mq-monde-liste-res .mq-monde-res b.mo-nom")].map(b => b.textContent);
  const sel = d.querySelector("#mq-monde-res select[data-tri]");
  const avant = res(); sel.value = "ancien"; sel.dispatchEvent(new w.Event("change")); const apres = res();
  check("recherche du monde : résultats (carte, « Voir sur la carte » ?ll=, « Notre page » pour une mosquée de Tunisie) triables par date",
    avant.join() === "Mosquée B,Mosquée A" && apres.join() === "Mosquée A,Mosquée B" && !!d.querySelector('#mq-monde-res a[href*="?ll=41.00000,28.97000"]')
    && !!d.querySelector('#mq-monde-res a[href="../mosquee/kairouan/"]') && js.length === 0);
  const pal = R.locales("Palestine").map(r => r.item), mec = R.locales("Mecque").map(r => r.item);
  check("recherche du monde sans Wikidata : « Palestine » trouve al-Aqsa (pays), « Mecque » la Mosquée sacrée ; chacune a sa page sur notre site",
    pal.includes("http://www.wikidata.org/entity/Q12192963") && mec.includes("http://www.wikidata.org/entity/Q428858")
    && R.locales("Palestine").every(r => r.page && existsSync(join(root, r.page, "index.html"))));
  // pages des grandes mosquées du monde, avec leurs histoires repliées (Médine, La Mecque, al-Aqsa) ; étoiles sur la carte
  const pageDe = q => (w.MOSQUEES_MONDE_GRANDES.find(g => g.i === "wd-" + q) || {}).p;
  const saintes = ["Q486080", "Q428858", "Q12192963"].map(pageDe);
  check("La Mecque, Médine, al-Aqsa : chacune a sa page (photo, présentation, au moins 8 histoires repliées à ouvrir d'un clic)",
    saintes.every(p => p && existsSync(join(root, p, "index.html")) && (lire(p + "index.html").match(/<details class="hi-histoire"/g) || []).length >= 8
      && /id="presentation"/.test(lire(p + "index.html"))));
  {
    const { w: wh } = await page("index.html");
    const MG = wh.MOSQUEES_MONDE_LIEUX, EG = wh.MOSQUEES_ESTGRANDE;
    check("carte : grandes mosquées du monde toujours présentes (sans serveur extérieur) et marquées d'une étoile ; les 15 grandes de Tunisie aussi ; 3 mosquées saintes",
      MG.filter(l => l.g).length >= 50 && MG.filter(l => l.g).every(EG) && wh.MOSQUEES_LIEUX.filter(l => EG(l)).length === GRANDES.length
      && wh.MOSQUEES_SAINTES.length === 3 && MG.some(l => l.i === "wd-Q428858") && !!wh.MOSQUEES_CHERCHER("Masjid al-Nabawi").length);
  }
  // tri des grandes mosquées de Tunisie (accueil)
  const { w: wa, d: da } = await page("index.html", { stockage: { langue: "fr", "recitation-mosquees": "non" } });
  const s = da.querySelector('select[data-tri="mq-grandes-acc"]');
  const ordre = () => [...da.querySelectorAll("#mq-grandes-acc .mq-grande")].map(a => +a.dataset.an);
  s.value = "ancien"; s.dispatchEvent(new wa.Event("change")); const anc = ordre();
  s.value = "recent"; s.dispatchEvent(new wa.Event("change")); const rec = ordre();
  check("accueil : « Trier » les grandes mosquées (la plus ancienne / la plus récente / A→Z), choix gardé",
    anc.every((x, i) => i === 0 || anc[i - 1] <= x) && rec.every((x, i) => i === 0 || rec[i - 1] >= x) && wa.localStorage.getItem("tri-mosquees") === "recent"
    && [...s.options].map(o => o.value).join() === "page,ancien,recent,az");
  // page du monde : au moins 50 mosquées, triables, nom dans la langue de la page
  const { w: wm, d: dm } = await page("grandes-mosquees-du-monde/index.html");
  const cartesM = dm.querySelectorAll("#mo-liste .mo-carte"), sm = dm.querySelector('select[data-tri="mo-liste"]');
  sm.value = "ancien"; sm.dispatchEvent(new wm.Event("change"));
  const ansM = [...dm.querySelectorAll("#mo-liste .mo-carte")].map(x => x.dataset.an).filter(Boolean).map(Number);
  check(`grandes mosquées du monde : au moins 50 mosquées (${cartesM.length}), triées par date (inconnues à la fin), description chargée à la demande`,
    cartesM.length >= 50 && ansM.length >= 30 && ansM.every((x, i) => i === 0 || ansM[i - 1] <= x) && dm.querySelectorAll("details.mo-desc").length === cartesM.length
    && existsSync(join(root, "donnees/monde/fr.json")) && existsSync(join(root, "donnees/monde/ja.json")));
  // histoires sur les pages des grandes mosquées ; versets du Coran : arabe + traduction QuranEnc (jamais la nôtre)
  check("histoires : Kairouan a sa partie « Histoires et récits » avec la nature de chaque récit et sa source ; la page des histoires a Tamim ad-Dari (récit faible)",
    /id="histoires"/.test(lire("mosquee/kairouan/index.html")) && /hi-nature/.test(lire("mosquee/kairouan/index.html"))
    && /Tamim ad-Dari/.test(lire("histoires-des-mosquees/index.html")) && /hi-nature hi-faible/.test(lire("histoires-des-mosquees/index.html")));
  const c = lire("construire-une-mosquee/index.html");
  check("Construire une mosquée : versets en arabe + traduction QuranEnc (Rachid Maach) ; hadiths avec référence ; organismes avec avertissement ; démarche tunisienne",
    /يَعْمُرُ/.test(c) && /Rachid Maach/.test(c) && /bukhari:450/.test(c) && (c.match(/class="cs-org"/g) || []).length >= 5 && /sicad\.gov\.tn/.test(c) && /Nous ne sommes liés à aucun/.test(c));
  // descriptions écrites par nous : chaque fiche Wikidata a un texte (Wikipédia ou le nôtre) ; Djerba a l'encadré de l'île
  const sansTexte = fiches.filter(p => { const h = lire(p); return !/class="mq-resume/.test(h) && !/id="notre-presentation"/.test(h); });
  const djerba = fiches.filter(p => /id="djerba"/.test(lire(p)));
  check(`descriptions : chaque page de mosquée a un texte (Wikipédia ou le nôtre) ${sansTexte.slice(0, 3).join(" | ")} ; pages de Djerba avec l'encadré de l'île (${djerba.length})`,
    !sansTexte.length && djerba.length >= 10);
}
// ---- 28/11/2026 (plan VIS.3 point 5 d'Ahmed) : « Les mosquées sur la carte en chiffres » : texte ÉCRIT dans les 21 accueils (Google et
//      les IA ne lisent pas la carte), sous la carte, avec les MÊMES nombres que la carte (donnees/lieux.js), le gouvernorat recalculé
//      ici d'après la position (contours de tools/gouvernorats_tn.json), la date des données et les grandes mosquées du monde
{
  const w0 = {}; new Function("window", lire("donnees/lieux.js"))(w0); new Function("window", lire("donnees/monde_carte.js"))(w0);
  const D = w0.MOSQUEES, n = D.lieux.length, ns = D.lieux.filter(l => l.t === "s").length;
  const nMonde = w0.MOSQUEES_MONDE_GRANDES.filter(g => !/^mosquee\//.test(g.p)).length;      // même filtre que assets/mosquees.js
  const C = JSON.parse(lire("tools/gouvernorats_tn.json")).gouvernorats;
  const dans = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const attendu = {};
  for (const l of D.lieux) { const g = C.filter(z => z.polygones.some(p => dans(l.o, l.a, p[0]) && !p.slice(1).some(h => dans(l.o, l.a, h)))).map(z => z.iso).sort()[0] || "";
    attendu[g] = (attendu[g] || 0) + 1; }
  const num = t => +String(t).replace(/[^0-9]/g, "");
  const ko = [];
  for (const f of ["index.html", ...AUTRES.map(l => l + "/index.html")]) {
    const h = lire(f), d = new JSDOM(h).window.document, sec = d.getElementById("chiffres");
    if (!sec) { ko.push(f + " absente"); continue; }
    const lignes = [...sec.querySelectorAll("tbody tr")], somme = lignes.reduce((a, tr) => a + num(tr.querySelector("td").textContent), 0);
    const total = sec.querySelector(".mq-chiffres-total"), txt = sec.textContent;
    const parG = Object.fromEntries(lignes.map(tr => [tr.dataset.gouv, num(tr.querySelector("td").textContent)]));
    if (h.indexOf('id="chiffres"') < h.indexOf('id="mq-carte"')) ko.push(f + " pas sous la carte");
    if (+sec.dataset.total !== n || num(total.textContent.match(/\d[\d\s\u202f]*\d|\d/)[0]) !== n) ko.push(f + ` total ${sec.dataset.total} ≠ ${n}`);
    if (somme !== n) ko.push(f + ` somme du tableau ${somme} ≠ ${n}`);
    if (Object.keys(attendu).some(g => parG[g] !== attendu[g]) || lignes.length !== Object.keys(attendu).length) ko.push(f + " gouvernorats ≠ position des lieux");
    if (lignes.filter(tr => tr.dataset.gouv).length !== 24 && !attendu[""]) ko.push(f + " pas 24 gouvernorats");
    if (sec.dataset.maj !== D.maj || !txt.includes(D.maj)) ko.push(f + " date des données");
    if (!new RegExp("(^|\\D)" + nMonde + "(\\D|$)").test(sec.querySelector(":scope > p.aide").textContent)) ko.push(f + " grandes mosquées du monde");
    if (/NaN|undefined|\{[a-z]+\}/.test(txt)) ko.push(f + " NaN / undefined / {…}");
    if (!sec.querySelector("details.mq-chiffres-gouv > summary .mq-badge") || sec.querySelector("details").open) ko.push(f + " tableau replié avec pastille");
    const lg = f.split("/")[1] ? f.split("/")[0] : "fr";
    if (lg === "ar" && !/صفاقس/.test(txt)) ko.push(f + " noms arabes");
    if (lg !== "ar" && !/Ben Arous|بن عروس/.test(txt) ) ko.push(f + " noms des gouvernorats");
    if (/<script src="[^"]*donnees\/lieux\.js/.test(h)) ko.push(f + " accueil plus léger");
  }
  check(`accueil (21 langues) : « Les mosquées sur la carte en chiffres » écrit dans la page sous la carte : total = donnees/lieux.js (${n}, dont ${ns} salles), `
    + `somme du tableau = total, gouvernorats = position des lieux, date ${D.maj}, ${nMonde} grandes mosquées du monde, tableau replié ${ko.slice(0, 4).join(" | ")}`, !ko.length);
}
// ---- 10. RÈGLE d'Ahmed : « la page Comment fonctionne le site doit être mise à jour chaque fois qu'on modifie le site »
//          (25/10/2026, règle commune § 44) : chaque fonction visible du site (repère dans le code ou les pages) doit être
//          expliquée dans a-propos/ ; nouvelle fonction = une ligne ici + son explication dans tools/textes/base/apropos.json
{
  const ap = lire("a-propos/index.html"), acc = lire("index.html"), pg = lire("assets/page.js"), mq = lire("assets/mosquees.js");
  const ex = c => existsSync(join(root, c));
  const FONCTIONS = [
    ["à quoi sert le site", true, /À quoi sert le site \?/],
    ["carte des lieux de prière", /id="mq-carte"/.test(acc), /Carte : tous les lieux de prière de Tunisie/],
    ["page d'une mosquée", ex("mosquee/kairouan/index.html"), /Page d'une mosquée :/],
    ["les mosquées sur la carte en chiffres (par gouvernorat)", /id="chiffres"/.test(acc), /En chiffres : sous la carte, le nombre de lieux de prière[^<]*par gouvernorat/],
    ["recherche d'une mosquée ou d'une ville", /id="mq-q"/.test(acc), /Recherche : tapez le nom d'une mosquée ou d'une ville/],
    ["filtres", /mq-filtres/.test(acc + mq), /Filtres : mosquées, salles de prière/],
    ["Autour de moi", /id="mq-autour"/.test(acc), /« Autour de moi »/],
    ["le monde entier sur la carte", /data-monde-vue/.test(acc), /Le monde entier : cherchez une ville/],
    ["signaler un lieu", /id="mq-sig-ouvrir"/.test(acc), /Signaler un lieu : ajoutez une mosquée/],
    ["prière du vendredi et lecture du Coran (visiteurs, filtres Vendredi / Coran)", ex("assets/infos.js"), /Prière du vendredi et lecture du Coran :[^<]*« Vendredi »/],
    ["« C'est vrai » / « N'existe plus »", /data-ok=/.test(mq) && /data-ko=/.test(mq), /« N'existe plus »/],
    ["grandes mosquées de Tunisie", ex("grandes-mosquees/index.html"), /Grandes mosquées : histoire, architecture/],
    ["khatma à une date précise", /coran-date/.test(lire("assets/infos.js")), /Khatma à une date précise :/],
    ["« En détail » et photos du musée (Discover Islamic Art, MWNF)", ex("assets/photos/mwnf/kairouan-plan-1.jpg"), /« En détail » et photos du musée[^<]*Museum With No Frontiers/],
    ["grandes mosquées du monde (recherche, Trier)", ex("grandes-mosquees-du-monde/index.html") && /data-tri/.test(lire("assets/pages.js")), /Grandes mosquées du monde : une recherche[\s\S]*« Trier »/],
    ["pages Rôle / Histoires / Construire", ["role-de-la-mosquee", "histoires-des-mosquees", "construire-une-mosquee"].some(c => ex(c + "/index.html")), /Rôle de la mosquée, Histoires des mosquées, Construire une mosquée/],
    ["versets du Coran + lien The Message", /id="verset-jinn"/.test(acc), /Versets du Coran :[^<]*QuranEnc[^<]*The Message/],
    ["récitation", ex("assets/recitation.js"), /Récitation de cheikh Ali El Barrak : le son ne démarre/],
    ["21 langues", /langues-bouton/.test(pg), /21 langues : le bouton de langue/],
    ["bouton Partager", /class="partager"/.test(pg), /Partager : le bouton de l'en-tête/],
    ["installation sur le téléphone / hors connexion", ex("manifest.webmanifest") && ex("sw.js"), /écran d'accueil[^<]*sans connexion/],
    ["vidéo de présentation", ex("video/index.html"), /Vidéo de présentation :/],
    ["Votre avis", /id="avis-form"/.test(acc), /Votre avis : une remarque ou une erreur/],
    ["d'où viennent les lieux", true, /D'où viennent les lieux \?/],
    ["vos données (vie privée)", true, /Vos données/],
    ["mises à jour automatiques", true, /Mises à jour automatiques/],
    ["site indépendant", true, /Un site indépendant/]];
  const manque = FONCTIONS.filter(([, sur, re]) => sur && !re.test(ap)).map(([n]) => n);
  check(`page « Comment fonctionne le site ? » à jour : chaque fonction du site y est expliquée (${FONCTIONS.length} fonctions)` + (manque.length ? " — manque : " + manque.join(", ") : ""),
    manque.length === 0);
  const titre = l => ((lire(`${l}a-propos/index.html`).match(/<h1>([\s\S]*?)<\/h1>/) || [])[1] || "").replace(/<[^>]+>/g, "").trim();
  const sansTrad = AUTRES.filter(l => !existsSync(join(root, l, "a-propos/index.html")) || !titre(l + "/") || titre(l + "/") === titre(""));
  check(`page « Comment fonctionne le site ? » : titre (h1 + <title>) en français, en arabe « كيف يعمل الموقع؟ », et traduit dans les ${AUTRES.length} autres langues ${sansTrad.join(" ")}`,
    /<title>Comment fonctionne le site \? \|/.test(ap) && /<h1><span data-l="fr">Comment fonctionne le site \?<\/span><span data-l="ar">كيف يعمل الموقع؟<\/span>/.test(ap) && !sansTrad.length);
  check("lien « Comment fonctionne le site ? » sur l'accueil (sous le titre) et dans le pied de page de toutes les pages",
    /<p class="lien-comment"><a href="a-propos\/"><span data-l="fr">Comment fonctionne le site \?<\/span>/.test(acc)
    && /<a href="\$\{rp\}a-propos\/">\$\{T\("Comment fonctionne le site \?", "كيف يعمل الموقع؟"/.test(pg) && /https:\/\/mosquees\.clicvia\.com\/a-propos\//.test(lire("sitemap.xml")));
}
// ---- 17/11/2026 (liste des « 20 points » d'Ahmed, règles communes § 55 et § 58) : page 404 commune + liens Confidentialité / Conditions
{
  const h404 = existsSync(join(root, "404.html")) ? lire("404.html") : "", j404 = existsSync(join(root, "404.js")) ? lire("404.js") : "";
  check("page 404 commune à la racine publiée (404.html qui charge /404.js « Recherche de la page »)",
    /<title>Page introuvable — [^<]+<\/title>/.test(h404) && h404.includes('<script src="/404.js"></script>') && j404.includes("Recherche de la page"));
  // chaque sorte de page, dans des langues de chaque sorte (français, arabe, anglais, langue de langues.js, langue de langues_plus)
  const ATTENDU = { fr: ["", "Confidentialité", "Conditions d'utilisation"], ar: ["ar/", "الخصوصية", "شروط الاستعمال"],
    en: ["en/", "Privacy", "Terms of use"], de: ["en/", "Datenschutz", "Nutzungsbedingungen"], zh: ["en/", "隐私", "使用条款"] };
  const ko = [];
  for (const chemin of ["index.html", "grandes-mosquees/index.html", "role-de-la-mosquee/index.html", "histoires-des-mosquees/index.html", "construire-une-mosquee/index.html", "grandes-mosquees-du-monde/index.html", "mosquee/fadhloun/index.html", "mosquee-monde/abu-hanifa-mosque-q334716/index.html", "a-propos/index.html"])
    for (const [l, [pre, conf, cond]] of Object.entries(ATTENDU)) {
      const { d } = await page(chemin, { stockage: {}, lang: l === "fr" ? "" : l });
      const liens = [...d.querySelectorAll("#pied a")];
      const a1 = liens.find(a => a.href === `https://clicvia.com/${pre}confidentialite/`), a2 = liens.find(a => a.href === `https://clicvia.com/${pre}conditions/`);
      if (!a1 || a1.textContent.trim() !== conf || !a2 || a2.textContent.trim() !== cond) ko.push(`${l}/${chemin}`);
    }
  { const { d } = await page("video/index.html", { stockage: {} });
    if (!d.querySelector('#pied a[href$="clicvia.com/confidentialite/"], #pied a[href$="/en/confidentialite/"], #pied a[href$="/ar/confidentialite/"]')
      || !d.querySelector('#pied a[href$="clicvia.com/conditions/"], #pied a[href$="/en/conditions/"], #pied a[href$="/ar/conditions/"]')) ko.push("video/"); }
  check(`liens « Confidentialité » / « Conditions d'utilisation » (clicvia.com, dans la langue de la page) dans le pied de chaque sorte de page ${ko.slice(0, 4).join(" ")}`, !ko.length);
}
// UNE PAGE = UNE SEULE LANGUE, Y COMPRIS LES TEXTES CACHÉS (règle commune § 73, 29/11/2026 ; défauts vus en ligne : aria-label « Carte des
// mosquées de Tunisie » et alt / aria-label des fiches (nom FRANÇAIS de la mosquée) sur ar/ et dans les 19 autres langues) : sur TOUTES les
// pages construites, <title> (page et SVG), alt, aria-label, title, placeholder et meta (description, og, twitter) : page non arabe = aucune
// lettre arabe (hors élément marqué lang="…", bouton de langue, et nom arabe cité par un titre / une description et écrit dans le texte
// visible : résumés Wikipédia) ; l'ourdou s'écrit en lettres arabes : non lu ; page arabe = aucune phrase française ; et une page d'une autre
// langue ne garde ni un texte d'interface français qui a sa traduction ni le nom français de la mosquée quand la page a un nom dans sa langue.
{
  const ARABE = /[؀-ۿ]/;
  const PETITS = /^(le|la|les|des|du|de|une|un|pour|avec|sur|dans|ou|et|au|aux|vos|votre|voir|par|est|en)$/i;
  const phraseFr = v => { const t = v.replace(/&[a-z#0-9]+;/gi, " "); if (ARABE.test(t)) return false;
    const m = t.match(/[A-Za-zÀ-ÿ’']{2,}/g) || []; return m.length >= 3 && m.some(w => PETITS.test(w)) && /[a-zàâçéèêëîïôûù]{3}/.test(t); };
  const dec = v => v.replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  const sansCode = h => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "");
  const caches = h => { const out = [], sans = sansCode(h);
    for (const m of sans.matchAll(/<title\b([^>]*)>([^<]*)<\/title>/g)) if (!/\blang="/.test(m[1])) out.push(["title", m[2]]);
    for (const m of sans.matchAll(/<[a-zA-Z][^<>]*>/g)) { const b = m[0];
      if (/\slang="/.test(b) && !/^<html\b/i.test(b)) continue;
      if (/class="[^"]*\b(?:langue-btn|lang-btn|btn-langue|langues?)\b|\shreflang=|data-autre-langue|href="[^"]*(?:(?:^|\/)ar\/|[?&]lang=)/.test(b)) continue;
      for (const a of b.matchAll(/\s(alt|aria-label|title|placeholder)="([^"]*)"/g)) out.push([a[1], dec(a[2])]);
      if (/^<meta\b/.test(b) && /(?:name|property)="(?:description|og:title|og:description|og:image:alt|twitter:title|twitter:description)"/.test(b)) {
        const c = b.match(/\scontent="([^"]*)"/); if (c) out.push(["meta", dec(c[1])]); } }
    return out; };
  const nomFr = h => { const m = (h.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || "";
    const s = m.match(/<span[^>]*data-n?l="fr"[^>]*>([^<]*)<\/span>/); return s ? dec(s[1]).replace(/\s+/g, " ").trim() : ""; };
  const nomDe = (h, l) => { const m = (h.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || "";
    if (/data-nl="/.test(m)) { const s = m.match(new RegExp(`<span[^>]*data-nl="${l}"[^>]*>([^<]*)</span>`)); return s ? dec(s[1]).trim() : ""; }
    return dec(m.replace(/<[^>]+>/g, "")).replace(/[⁦-⁩‎‏]/g, "").replace(/\s+/g, " ").trim(); };
  const FR = new Set(JSON.parse(lire("tools/langues_plus/_francais.json")).ui);
  const dico = {};
  const tradDe = l => dico[l] ??= (() => { try { const t = lire(`assets/l/${l}.js`); return JSON.parse(t.slice(t.indexOf("= ") + 2).replace(/;\s*$/, "")); } catch (e) { return {}; } })();
  const ko = [], nonTraduits = [];
  for (const p of PAGES) {
    const h = lire(p), lang = (h.match(/<html[^>]*\slang="([^"]+)"/) || [])[1] || "";
    if (lang === "ur") continue;
    let visible = null;
    const l = langueDe(p), pfr = l === "fr" ? "" : p.slice(l.length + 1);
    const nf = l !== "fr" && PAGES.includes(pfr) ? nomFr(lire(pfr)) : "", nl = nf ? nomDe(h, l) : "";
    for (const [k, v0] of caches(h)) {
      const v = v0.replace(/“[^”]*”|«[^»]*»|"[^"]*"/g, " ");
      if (lang === "ar" ? phraseFr(v) : ARABE.test(v)) {
        if (lang !== "ar" && (k === "title" || k === "meta")) {
          visible ??= sansCode((h.match(/<body\b[\s\S]*$/) || [""])[0]).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
          if ((v.match(/[؀-ۿ][؀-ۿ\s]*[؀-ۿ]/g) || []).every(x => visible.includes(x.trim()))) continue;
        }
        ko.push(`${p} ${k} « ${v0.slice(0, 50)} »`);
      }
      const t = v0.trim();
      if (l !== "fr" && k !== "title" && k !== "meta" && !/@/.test(t)) {
        if (FR.has(t) && (["ar", "en"].includes(l) || (tradDe(l)[t] || t) !== t)) nonTraduits.push(`${p} ${k} « ${t.slice(0, 40)} »`);
        else if (nf && t === nf && nl && nl !== nf) nonTraduits.push(`${p} ${k} nom français « ${t.slice(0, 40)} » (nom de la page : ${nl.slice(0, 30)})`);
      }
    }
  }
  check(`§ 73 : textes cachés (title, alt, aria-label, placeholder, meta) dans la langue de chaque page (${PAGES.length} pages) ${ko.slice(0, 3).join(" | ")}`, !ko.length);
  check(`§ 73 : aucun texte caché (interface, nom de la mosquée) resté en français sur une page d'une autre langue ${nonTraduits.slice(0, 3).join(" | ")}`, !nonTraduits.length);
}
// DESIGN.1 (§ 77, 05/12/2026, même règle que voiture.clicvia.com) : liens du pied à 44 px, rangée qui défile estompée au bout
{
  const st = lire("assets/style.css"), pj = lire("assets/page.js");
  check("DESIGN.1 : liens du pied de page à 44 px à toucher", /footer nav a\{min-height:44px/.test(st));
  check("DESIGN.1 : rangée qui défile estompée au bout (aussi de droite à gauche)", /\.deborde-fin\{[^}]*mask-image/.test(st) && /\[dir="rtl"\] \.deborde-fin/.test(st));
  check("DESIGN.1 : le menu du haut reçoit « deborde-fin » tant qu'il reste à voir (page.js)", /var SEL = "\.menu \.wrap"/.test(pj) && /classList\.toggle\("deborde-fin"/.test(pj));
  check("DESIGN.1 : photo du diaporama non affichée cachée (visibility), jamais deux liens posés l un sur l autre", /\.diapo-vue\{visibility:hidden/.test(st) && /\.diapo-vue\.actif\{visibility:visible/.test(st));
}

// LANGUES.LIENS (10/12/2026, cause vue sur Documents : Bing montrait la page d'une autre langue ; il ne prend hreflang du <head> que comme
// indice faible et le seul menu de langue était fabriqué par assets/page.js) : dans le HTML SERVI (sans script), chaque page proposée à
// Google a un vrai lien <a href hreflang rel="alternate"> vers CHACUNE des autres versions de son <head> (menu .langues-pied, avant le
// pied de page), <meta http-equiv="content-language"> = <html lang>, un titre <= 60 caractères (70 en arabe / ourdou) sans « … », une
// description de 40 à 155 caractères ; le plan du site donne pour chaque adresse les mêmes liens de langue (xhtml:link) que son <head>.
{
  const att = b => Object.fromEntries([...b.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m => [m[1].toLowerCase(), m[2]]));
  const dec = s => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const alternes = h => { const tete = h.split("</head>")[0], a = {};
    for (const m of tete.matchAll(/<link\b[^>]*>/g)) { const x = att(m[0]); if (x.rel === "alternate" && x.hreflang) a[x.hreflang] = x.href; }
    return a; };
  const ko = [], koPlan = [];
  let vues = 0;
  for (const p of PAGES) {
    if (/^(?:[a-z]{2}\/)?(?:video|404)\//.test(p)) continue;
    const h = lire(p);
    if (/<meta name="robots" content="[^"]*noindex/.test(h)) continue;
    vues++;
    const url = BASE + p.replace(/index\.html$/, ""), lang = (h.match(/<html[^>]*\slang="([^"]+)"/) || [])[1] || "";
    const tete = h.split("</head>")[0], corps = h.replace(/<(script|template|noscript)\b[\s\S]*?<\/\1>/g, "");
    const cl = (tete.match(/<meta http-equiv="content-language" content="([^"]*)">/) || [])[1];
    if (cl !== lang) ko.push(`${p} content-language « ${cl} » (lang ${lang})`);
    const liens = [...corps.matchAll(/<a\b[^>]*>/g)].map(m => att(m[0])).filter(a => a.href);
    for (const [L, u] of Object.entries(alternes(h))) {
      if (L === "x-default" || u === url) continue;
      if (!liens.some(a => a.hreflang === L && a.rel === "alternate" && new URL(a.href, url).href === u)) ko.push(`${p} sans lien <a hreflang="${L}"> vers ${u}`);
    }
    const titre = dec((tete.match(/<title>([^<]*)<\/title>/) || [])[1] || "").trim(), maxi = ["ar", "ur"].includes(lang) ? 70 : 60;
    if (!titre || titre.length > maxi || /…|\.\.\./.test(titre)) ko.push(`${p} titre ${titre.length} « ${titre} »`);
    const desc = dec((tete.match(/<meta name="description" content="([^"]*)">/) || [])[1] || "").trim();
    if (desc.length < 40 || desc.length > 155) ko.push(`${p} description ${desc.length}`);
  }
  const plan = lire("sitemap.xml"), blocs = [...plan.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => m[1]);
  for (const b of blocs) {
    const loc = b.match(/<loc>([^<]*)<\/loc>/)[1];
    if (/\/video\//.test(loc)) continue;
    const f = loc.slice(BASE.length) + "index.html";
    if (!existsSync(join(root, f))) { koPlan.push(loc + " sans page"); continue; }
    const voulu = Object.entries(alternes(lire(f))).map(([L, u]) => `${L} ${u}`).sort().join("|");
    const dans = [...b.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\/>/g)].map(m => `${m[1]} ${m[2]}`).sort().join("|");
    if (!voulu || dans !== voulu) koPlan.push(loc);
  }
  check(`LANGUES.LIENS : ${vues} pages proposées à Google, chacune avec un lien <a hreflang> lisible sans script vers chaque autre version, content-language, titre <= 60 (70 ar/ur) sans « … », description 40-155 ${ko.slice(0, 4).join(" | ")}${ko.length > 4 ? " … (" + ko.length + ")" : ""}`,
    vues > 0 && !ko.length);
  check(`LANGUES.LIENS : plan du site avec xmlns:xhtml et, pour chaque adresse, les mêmes liens de langue (xhtml:link) que son <head> ${koPlan.slice(0, 4).join(" | ")}`,
    /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/.test(plan) && blocs.length > 20 && !koPlan.length);
  check("LANGUES.LIENS : menu des langues à 44 px à toucher (assets/style.css)", /\.langues-pied a\{[^}]*min-height:44px/.test(lire("assets/style.css")));
}
// § 73 (16/12/2026, robot liens-sites de projets-ahmed) : un lien vers un AUTRE de nos sites = même langue que la page
// (Documents : arabe à la racine, français sous /fr/ ; les autres : arabe sous /ar/ ; annuaires : accueil, gouvernorats, métiers seulement)
{
  const ICI73 = "mosquees.clicvia.com";
  const AR_SOUS_AR = new Set(["clicvia.com", "immobilier.clicvia.com", "prix-eau.clicvia.com", "hygiene.clicvia.com", "concours.clicvia.com",
    "appels-offres.clicvia.com", "tendances.clicvia.com", "code.clicvia.com", "outils.clicvia.com", "voiture.clicvia.com", "comptes.clicvia.com", "eau.clicvia.com"]);
  const ANNU = new Set(["pros.clicvia.com", "auto-ecoles.clicvia.com", "avocats.clicvia.com", "comptables.clicvia.com", "mariage.clicvia.com", "entreprises.clicvia.com"]);
  const malLangue = (href, l, ici) => {
    let u; try { u = new URL(href); } catch (e) { return false; }
    if (u.host === ici || u.search) return false;
    const p = u.pathname, a = p.startsWith("/ar/"), f = p.startsWith("/fr/");
    if (u.host === "documents.clicvia.com") return l === "ar" ? f : !f;
    if (AR_SOUS_AR.has(u.host) || (ANNU.has(u.host) && /^\/(?:ar\/)?(?:(?:gouvernorat|metier|chiffres)\/.*)?$/.test(p))) return l === "ar" ? !a : a;
    return false;
  };
  const mal73 = [];
  (function voir(d) {
    for (const n of readdirSync(join(root, d))) {
      if (["node_modules", ".git", "tools", "donnees", "data"].includes(n)) continue;
      const p = d ? d + "/" + n : n;
      if (statSync(join(root, p)).isDirectory()) voir(p);
      else if (n.endsWith(".html")) {
        const h = readFileSync(join(root, p), "utf8"), l = ((h.match(/<html\b[^>]*\blang="([a-z]{2})/) || [])[1] || "fr");
        if (l !== "fr" && l !== "ar") continue;
        for (const m of h.matchAll(/<a\b[^>]*?\shref="(https:\/\/[^"]+)"/g)) if (malLangue(m[1], l, ICI73)) mal73.push(`${p} -> ${m[1]}`);
      }
    }
  })("");
  check(`§ 73 : liens vers nos autres sites dans la langue de la page (${mal73.length} : ${mal73.slice(0, 3).join(" ; ")})`, !mal73.length);
}

// clicvia-ds (§ 91, lot 4 du 17/12/2026) : design system commun chargé AVANT style.css (même ?v=), <html class="ds">, police hébergée dans le
// site (aucun Google Fonts : pages, CSP, gabarits), préchargement de la police de l'écriture de chaque page, --p = couleur du site, pied signé Clicvia
{ const pagesDs = []; const tour = d => { for (const n of readdirSync(join(root, d))) { const c = d ? d + "/" + n : n;
      if (["node_modules", "tools", "assets", "donnees", ".git", "video"].includes(n)) continue;
      if (statSync(join(root, c)).isDirectory()) tour(c); else if (n === "index.html") pagesDs.push(c); } };
  tour("");
  const sansDs = pagesDs.filter(p => { const h = lire(p); const v = (h.match(/assets\/style\.css\?v=(\w+)/) || [])[1];
    return !/<html [^>]*class="ds"/.test(h) || !new RegExp(`<link rel="stylesheet" href="[^"]*assets/clicvia-ds/clicvia-ds\\.css\\?v=${v}">\\n<link rel="stylesheet" href="[^"]*assets/style\\.css\\?v=${v}">`).test(h)
      || /fonts\.(googleapis|gstatic)\.com/.test(h) || !/font-src 'self'[;"]/.test(h); });
  check(`clicvia-ds (§ 91) : ${pagesDs.length} pages avec <html class="ds">, module avant style.css (même ?v=), aucun Google Fonts, CSP font-src 'self' (${sansDs.length} : ${sansDs.slice(0, 3).join(" ; ")})`,
    pagesDs.length > 20 && !sansDs.length);
  const pre = p => (lire(p).match(/<link rel="preload" href="[^"]*fonts\/([\w-]+)\.woff2" as="font"/) || [])[1] || "aucune";
  check("clicvia-ds (§ 91) : chaque page précharge la police de son écriture (fr Figtree, ar/ur Noto Kufi Arabic, ja aucune)",
    pre("index.html") === "figtree-latin" && pre("ar/index.html") === "noto-kufi-arabic" && pre("ur/index.html") === "noto-kufi-arabic" && pre("ja/index.html") === "aucune");
  check("clicvia-ds (§ 91) : fichiers du module copiés tels quels (clicvia-ds.css + 3 polices) ; aucun Google Fonts dans les gabarits ni le générateur",
    ["clicvia-ds.css", "fonts/figtree-latin.woff2", "fonts/figtree-latin-ext.woff2", "fonts/noto-kufi-arabic.woff2"].every(f => existsSync(join(root, "assets/clicvia-ds", f)))
    && !readdirSync(join(root, "tools/gabarits")).some(f => /fonts\.googleapis/.test(lire("tools/gabarits/" + f))) && !/fonts\.googleapis/.test(lire("tools/construire.py")));
  const stDs = lire("assets/style.css").replace(/\/\*[\s\S]*?\*\//g, "");
  check("clicvia-ds (§ 91) : style.css prend les polices et arrondis du module (aucun Figtree / Noto Kufi écrit, aucun arrondi ≥ 8 px inventé) et définit --p, --p-fonce, --sur-p",
    !/Figtree|"Noto Kufi Arabic"/.test(stDs) && !/border-radius:(?:[89]|\d\d+)px/.test(stDs) && /--p:var\(--\w+\);--p-fonce:var\(--[\w-]+\);--sur-p:var\(--[\w-]+\)/.test(stDs));
  check("clicvia-ds (§ 91) : pied signé Clicvia (.ds-signature) dans le pied de page commun (assets/page.js)", /class="ds-signature" href="https:\/\/clicvia\.com\//.test(lire("assets/page.js")));
}

console.log(`\n${erreurs ? erreurs + " PROBLÈME(S)" : "TOUT PASSE"} (${total} vérifications)`);
process.exit(erreurs ? 1 : 0);
