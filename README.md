# Pelephone+ Landing — Tech Premium

דף נחיתה מהיר וממיר לקמפיין Google Ads בתחום הסלולר.
נבנה ב־HTML / CSS / Vanilla JS בלבד, מותאם RTL, Mobile-First ומוכן ל־Vercel.

> האתר מופעל על ידי **א.נ סיילאול שיווק ומכירה בע״מ**, משווק מורשה,
> ואינו האתר הרשמי של פלאפון.

---

## מבנה הפרויקט

```
.
├── index.html          # דף הנחיתה הראשי
├── thank-you.html      # דף תודה (noindex)
├── style.css           # עיצוב מלא, RTL, Mobile-First
├── script.js           # ולידציה, UTM, exit-intent, cookie, accordion
├── vercel.json         # headers, cache, security
├── robots.txt
├── sitemap.xml
└── README.md
```

---

## הרצה לוקאלית

אפשרות 1 — Python:

```bash
python -m http.server 5500
```

אפשרות 2 — Node:

```bash
npx serve .
```

פתחו את `http://localhost:5500`.

---

## פריסה ל־Vercel

1. דחיפת הקוד ל־Git (GitHub / GitLab / Bitbucket).
2. Import ב־Vercel — סוג הפרויקט: **Other / Static**.
3. אין Build Command. Output Directory: `.` (ברירת מחדל).
4. `vercel.json` יחיל headers ו־cache אוטומטית.

---

## נקודות חשובות לקונפיגורציה

- **Webhook**: כיום `https://example.com/webhook` (placeholder).
  עדכנו ב־`script.js` בקבוע `CONFIG.WEBHOOK_URL`.
- **טלפון**: כל הקישורים מצביעים ל־`tel:+972000000000` — לעדכן בכל הקובץ.
- **Domain**: ב־`index.html` עדכנו `og:url`, `canonical` ו־JSON-LD לדומיין הסופי.
- **OG image**: כעת `https://example.com/og-image.png` — להעלות תמונה אמיתית.

---

## פיצ׳רים

- ולידציה ישראלית לטלפון נייד (`05XXXXXXXX`).
- לכידה אוטומטית של `utm_*`, `gclid`, `fbclid`, `referrer`, `landing_page`, `campaign_id`, `click_id`.
- שמירה ב־`sessionStorage` והעברה ל־`thank-you.html` דרך query params.
- Exit-intent (Desktop) + fallback למובייל (`visibilitychange` + scroll-up).
- Cookie Consent מינימליסטי עם שמירה ב־`localStorage`.
- Sticky Mobile CTA Bar.
- FAQ Accordion נטיב (`<details>`), נגיש בקלידוס.
- Reveal-on-scroll עדין עם `IntersectionObserver`.
- כיבוד `prefers-reduced-motion`.

---

## נגישות

- `skip-link` בראש העמוד.
- מבנה סמנטי (`header`, `main`, `section`, `footer`, `nav`).
- כותרת `H1` יחידה.
- `aria-label`, `aria-live`, `aria-modal`.
- focus rings ברורים, ניווט מקלדת מלא.

---

## ביצועים

- אין ספריות חיצוניות.
- Google Fonts עם `preconnect` ו־`display=swap`.
- אנימציות מבוססות CSS Transforms בלבד.
- `defer` על ה־JS.
- Cache ארוך לנכסים סטטיים דרך `vercel.json`.
