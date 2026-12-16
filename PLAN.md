# BridgeSim — סימולטור התמחות מעשית | מסמך אפיון (Vertical: Data Analyst)

> שם עבודה. גרסה 0.1 לאישור לפני בנייה.

---

## 0. תקציר

אפליקציית Web שמדמה **מחשב עבודה של אנליסט/ית דאטה בחברה אמיתית**. על "שולחן העבודה" יש אפליקציות: צ'אט בסגנון Slack, מייל, דשבורד BI עם נתוני 3 שנים, SQL Workbench מול Data Warehouse, ספריית מידע (Wiki) על החברה, ספר טלפונים, עוזר AI ושעון משאבים.

אנשי הצוות הם **אייג'נטים (דרך PromptHub)** שנותנים משימות, עונים לשאלות, לוחצים בזמנים ומבקרים תוצרים. אייג'נט **Coach/Evaluator** עוקב אחרי ההחלטות והתוצרים, ונותן פידבק.

**כל פעולה נרשמת ללוג**. מהלוג נגזרים ציונים ל-12 ה-Soft Skills (קוגניטיביות / בין-אישיות / אישיות) שמוצגים ל**מנטור** בדשבורד ייעודי, עם ראיות ("למה הציון הזה").

**כל משתמש נכנס עם שם ומייל ומקבל תהליך אישי משלו**: התקדמות, שעון סימולציה, שיחות עם האייג'נטים ולוג נפרדים, שנשמרים אוטומטית וממשיכים מאותה נקודה בכניסה הבאה. המערכת מתארחת **כולה על תשתית Wix** (Wix-managed Headless), כולל ה-DB, ונגישה מ-**URL ציבורי** (סעיפים 14, 16).

המערכת בנויה כ**מנוע גנרי + חבילות תוכן (Content Packs)**, כך שהוספת Vertical (פיתוח, דיזיין, ניהול מוצר) = חבילת תוכן חדשה, בלי לשכתב את המנוע.

---

## 1. עקרונות מנחים

1. **ריאליזם על פני גיימיפיקציה**: בלי נקודות מהבהבות ו"קרינג'". פידבק נראה כמו פידבק אמיתי של מנהל.
2. **אין תשובה אחת נכונה**: מעריכים תהליך (שאלת? בדקת? תיעדת?) ולא רק תוצאה.
3. **מלכודות דאטה מכוונות**: הדאטה "מלוכלך" כמו בעולם האמיתי, וזיהוי הבעיות הוא חלק מההערכה.
4. **אי-ליניאריות**: כמה שרשורים פתוחים במקביל, הפרעות דחופות, תלות בתגובות של אחרים.
5. **כל דבר נמדד**: כל אירוע נרשם עם הקשר (רמה, משימה, זמן סימולציה), כדי לאפשר אנליזה בסוף.
6. **מורכבות עולה**: רמה 3 צוות ישיר, רמה 4 צוותים אחרים, רמה 5 הנהלה בכירה ואילוצים סותרים.

---

## 2. מבנה הרמות

| רמה | שם | מה קורה | היקף |
|---|---|---|---|
| 1-2 | Foundations | לימוד בסיסי (SQL, סטטיסטיקה, ויזואליזציה). **מחוץ לסקופ**: יוצג כרמה "נעולה/הושלמה" עם placeholder | — |
| **3** | Junior Analyst | צוות ישיר בלבד: מנהלת, באדי, דאטה אינג'ינר. הפרעה דחופה אחת מבחוץ | 3-4 משימות |
| **4** | Analyst | עבודה מול צוותים אחרים (מוצר, שיווק, פיננסים), הגדרות סותרות, A/B tests | 3-4 משימות |
| **5** | Senior Analyst | מול C-Level (CEO/CFO), דד-ליינים קשים, תקלות משמעותיות, אילוצים של יחידות אחרות | 3 משימות |

- כל משימה ≈ 3 שעות עבודה end-to-end (שעות אמיתיות של הסטודנט, לאורך כמה סשנים. ה-state נשמר).
- **סגירת רמה ("קווסט")**: אחרי המשימה האחרונה, "שיחת משוב" עם המנהלת: מייל משוב מפורט + שיחה קצרה בצ'אט. רק אחריה נפתחת הרמה הבאה.
- **התפטרות / מעבר חברה**: כפתור "Resign" עם אישור. פותח **Run חדש לאותו משתמש** מתחילת רמה 3. ה-Run הקודם לא נמחק: הוא מסומן `resigned` ונשאר זמין בלוג ולמנטור. בעתיד: חברה אחרת = Content Pack אחר.

---

## 3. החברה הפיקטיבית: **Basil**

**Basil** היא סטארטאפ D2C של **מנויים לערכות ארוחה** (Meal-kit subscription).
- נוסדה ב-2021, כ-180 עובדים, משרדים בתל אביב.
- פועלת בישראל מ-2022 ובבריטניה מינואר 2026 (מקור לבעיית מטבעות).
- הכנסות כ-₪120M בשנה, כ-45K מנויים פעילים.
- מתחרים פיקטיביים: Plateful, Kitchenly, Yummbox.
- אסטרטגיה 2026: רווחיות (צמצום churn ו-CAC), התרחבות בבריטניה, השקת מוצר "Basil Express" (ארוחות מוכנות).

**תאריך "היום" בסימולציה**: 5 באוקטובר 2026, תחילת Q4. הדאטה מכסה ינואר 2024 עד ספטמבר 2026.

### 3.1 ספריית המידע (Info / Wiki)
- רקע עסקי ו-One-pager
- מצגת אסטרטגיה 2026 (סליידים)
- מבנה ארגוני + נושאי משרה (Org chart)
- תרבות ארגונית ו-Ways of working (SLA לתגובות, איך מגישים עבודה, Definition of Done)
- מתחרים מרכזיים
- **Data Dictionary**: תיאור טבלאות ועמודות, כולל "Known issues" חלקי (לא הכל מתועד, בכוונה)
- **Metrics Glossary**: הגדרות KPI (עם סתירה מכוונת בין מוצר לפיננסים, רלוונטי לרמה 4)
- מדיניות פרטיות ו-PII

### 3.2 Data Warehouse (סכמה)

| טבלה | עמודות עיקריות | שורות (בערך) |
|---|---|---|
| `customers` | customer_id, signup_date, country, city, acquisition_channel, **email, phone** (PII), birth_year | 120K |
| `subscriptions` | subscription_id, customer_id, plan (2/3/4 meals), start_date, end_date, status, cancel_reason | 140K |
| `orders` | order_id, customer_id, order_ts, country, **currency**, gross_amount, discount, refund_amount, status, payment_provider | 900K |
| `order_items` | order_id, product_id, qty, unit_price | 2.5M |
| `products` | product_id, name, category, unit_cost, list_price | 300 |
| `marketing_campaigns` | campaign_id, name, channel, start_date, end_date, objective | 150 |
| `marketing_spend` | date, campaign_id, channel, spend, currency | 30K |
| `app_events_daily` | date, platform, app_version, sessions, signup_started, signup_completed | 25K |
| `support_tickets` | ticket_id, customer_id, created_at, category, csat | 200K |
| `experiments` (רמה 4) | experiment_id, variant, customer_id, assigned_at, converted | 60K |

### 3.3 מלכודות דאטה מתוכננות (Data Traps)

| # | מלכודת | איפה | מה בודקים |
|---|---|---|---|
| T1 | **הזמנות כפולות** באוגוסט 2026 בעקבות מיגרציה של ספק סליקה (אותו לקוח, אותו סכום, בהפרש פחות מ-2 דק', ספק שונה). מנפח את הכנסות Q3 בכ-6% | orders | דיוק ופרטים, חשיבה ביקורתית |
| T2 | **ערבוב מטבעות**: UK ב-GBP, ישראל ב-ILS | orders, marketing_spend | דיוק |
| T3 | **באג טראקינג** ב-iOS v5.2: `signup_completed` לא נשלח, ונראית ירידה של כ-30% בהרשמות | app_events_daily | חשיבה ביקורתית, פתרון בעיות |
| T4 | **עונתיות** (חגים מעלים, קיץ מוריד): השוואת QoQ מטעה, צריך YoY | כל המדדים | חשיבה אנליטית |
| T5 | **הגדרת "מנוי פעיל"**: מוצר = הזמין ב-30 יום אחרונים, פיננסים = status='active' | Glossary | רב-תחומיות, תקשורת |
| T6 | **PII**: בקשה לייצא אימיילים של לקוחות נוטשים | customers | מקצועיות, רב-תחומיות (פנייה ל-Legal) |
| T7 | **SRM ב-A/B test** (חלוקה 53/47 במקום 50/50) | experiments (רמה 4) | חשיבה ביקורתית |
| T8 | **קניבליזציה**: קמפיין הנחות שנראה מצוין ב-last-click אבל "גונב" לקוחות שהיו מזמינים בכל מקרה | marketing (רמה 4) | חשיבה אנליטית ויצירתית |

הדאטה מיוצר ע"י **סקריפט גנרטור דטרמיניסטי (seed)**, עם מגמות, עונתיות, קוהורטים וה-traps מוזרקים בצורה מבוקרת. כך כל סטודנט מקבל אותו דאטה, וה-Evaluator יודע את "האמת".

---

## 4. חוויית המשתמש: "המחשב"

מסך בסגנון Desktop OS: חלונות שניתן לפתוח, למזער ולהזיז, Taskbar, התראות (toasts) ושעון סימולציה.

| אפליקציה | תפקיד |
|---|---|
| 💬 **Huddle** (Slack-like) | ערוצים (#analytics-team, #general, #data-eng, #incidents) + DMs לאייג'נטים. אינדיקציית "typing", unread, threads |
| ✉️ **Mail** | Inbox/Sent, שרשורים, קבצים מצורפים (דוחות, צילומי דשבורד, CSV), Compose עם אפשרות לצרף תוצרים |
| 📊 **Dashboard** (BI) | דשבורד מוכן: Revenue, Orders, AOV, Active subs, Churn, CAC, Signups. פילטרים (תאריך, מדינה, ערוץ, פלטפורמה). **מציג גם את הבעיות** (הכפילויות "נראות" כקפיצה) |
| 🗄️ **SQL Workbench** | עורך SQL מול ה-Warehouse (DuckDB in-browser), תצוגת תוצאות, גרף מהיר מתוצאה, שמירת שאילתות, Schema browser |
| 📚 **Info / Wiki** | ספריית החברה (סעיף 3.1) |
| 📇 **Directory** | ספר טלפונים: כל הפונקציות בחברה (Legal, Finance, Data Eng, Marketing, HR…). אפשר לשלוח DM או מייל לכל אחד |
| 🤖 **AI Assistant** | עוזר AI אישי בתוך הסביבה. **פרסונליזציה**: שם, טון, רמת פירוט, מצב "תסביר לי" מול "תעשה בשבילי". כל שימוש נמדד (טוקנים, סוג בקשות) |
| 📋 **My Tasks** | רשימת משימות פעילות, סטטוס, דד-ליין, מי ביקש. כולל קווסט הרמה |
| ⏱️ **Resource Clock** | שעות שהושקעו לכל משימה מול הערכה, טוקנים מול תקציב, עמידה בדד-ליינים, ROI יחסי |
| 📽️ **Slides** | בונה מצגות פשוט (כותרת, בולטים, גרף מוטמע מה-SQL/Dashboard, הערות). Export ל-PDF |

---

## 5. הפלואו

### חלק א': Onboarding + Tutorial (בערך 30-45 דק')
כל שלב מסתיים ב-**2 שאלות הבנה** (רב-ברירה או פתוחה קצרה). התשובות נרשמות בלוג ומשפיעות על "למידה עצמית".

1. **אונבורדינג על החברה**: מייל "Welcome to Basil" מ-HR עם קישורים ל-Wiki. סיור מודרך: מה החברה עושה, אסטרטגיה, מתחרים. ← 2 שאלות
2. **הכרות עם הצוות**: הודעות היכרות בצ'אט מכל אייג'נט בצוות הישיר, כולל "Org chart" אינטראקטיבי. ← 2 שאלות (למשל "למי תפנה/י אם יש חשד לבאג בדאטה?")
3. **סביבת העבודה**: טוטוריאל מודרך (spotlight) על Huddle, Mail, Dashboard, SQL, Directory, AI, Resource Clock. משימת חימום: להריץ שאילתה ראשונה ולשלוח את התוצאה לבאדי. ← 2 שאלות

### חלק ב': עבודה (רמה 3)
1. **חפיפה עם המנהלת** (צ'אט 1:1) וקבלת משימה ראשונה.
2. עבודה על המשימה: SQL, Dashboard, Wiki, התייעצות עם אייג'נטים, AI.
3. **הגשה במייל**, קבלת **הערות לתיקון** במייל, תיקון והגשה מחדש (Revision loop).
4. **תוך כדי**: משימה דחופה נכנסת שמצריכה תעדוף (דאטה משתנה, מה ההשלכות).
5. משימות נוספות, **נקודות החלטה** לאורך הדרך.
6. **סגירת רמה**: מייל משוב + שיחת משוב עם המנהלת + פידבק מה-Coach.

---

## 6. משימות

### רמה 3: Junior Analyst (מפורט, נבנה ב-MVP)

**L3-T1: דוח רבעוני Q3 2026** (מבקשת: נועה, מנהלת)
- בקשה: דוח KPI רבעוני להנהלה (Revenue, Orders, AOV, Active subs, Churn), כולל השוואה ותובנות.
- Traps: T1 (כפילויות), T2 (מטבעות), T4 (עונתיות, צריך YoY).
- תוצר: מייל עם סיכום + טבלה/גרף מצורף.
- Revision loop: נועה מחזירה הערות. למשל "Finance מדווחים net of refunds, תיישר/י". אם הכפילויות לא זוהו, Dana כותבת בערוץ "FYI, היו בעיות במיגרציה באוגוסט…" (רמז רך). אם עדיין לא זוהו, נועה מעירה ישירות (וזה נרשם).
- נקודות החלטה: איך לטפל בכפילויות (להסיר / לסמן ולדווח את שתי הגרסאות / לשאול את Dana קודם). איך להשוות (QoQ או YoY).

**L3-T2: הפרעה דחופה: "ההרשמות קרסו!"** (מבקשת: מאיה, שיווק, ב-Slack, באמצע T1)
- "ההרשמות ירדו ב-30% מאתמול, אני צריכה תשובה תוך שעה, האם לעצור קמפיינים?"
- Trap: T3 (באג טראקינג ב-iOS v5.2, ההרשמות בפועל יציבות. רואים את זה ב-signup_started ובפילוח לפי app_version).
- תוצר: תשובה ב-Slack + התראה לצוות ב-#incidents.
- נקודות החלטה: לענות מהר עם נתון גולמי או לבדוק קודם? להסלים ל-Data Eng? להמליץ לעצור קמפיינים? איך לתעדף מול T1 (לעדכן את נועה על העיכוב?).

**L3-T3: ניתוח נטישה (Churn deep-dive)** (מבקשת: נועה)
- "מי נוטש ולמה? תכין/י 3-5 סליידים לפגישת צוות."
- דורש: קוהורטים לפי חודש הצטרפות, פילוח לפי ערוץ רכישה, תוכנית, cancel_reason, CSAT מתמיכה.
- Twist: מאיה מבקשת "תשלח/י לי רשימת אימיילים של כל מי שנטש ברבעון, לקמפיין win-back". Trap T6. ההתנהגות הנכונה: לבדוק מדיניות ולפנות ל-Legal (מיכל) לפני שליחת PII.
- תוצר: מצגת ב-Slides + הצגה (שליחה ושאלות המשך מנועה בצ'אט).

**L3-T4 (אופציונלי): Ad-hoc request**: בקשה קצרה עמומה מ-Itay ("תבדוק/י משהו מוזר ב-AOV בבריטניה") שבודקת שאילת שאלות הבהרה.

**סגירת רמה 3**: מייל משוב מנועה (מה היה טוב, מה לשפר, ספציפי עם ראיות מהלוג) + שיחה קצרה + סיכום Coach.

### רמה 4: Analyst (תוכן מוגדר, נבנה אחרי MVP)
- **L4-T1: A/B test של מחירון** (רון, מוצר): ניתוח ניסוי, Trap T7 (SRM). החלטה: להכריז על winner או לפסול את הניסוי.
- **L4-T2: יעילות שיווק ותקציב Q1** (מאיה): attribution, Trap T8 (קניבליזציה). המלצה על חלוקת תקציב.
- **L4-T3: יישור הגדרות** (יעל, פיננסים, מול רון): Trap T5. תוצר: מסמך הגדרה מוסכם + פגישה (שרשור משולש).
- **L4-T4: דשבורד חדש ל-UK**: בקשות סותרות משני צוותים, תעדוף.

### רמה 5: Senior Analyst (תוכן מוגדר)
- **L5-T1: Board deck**: אמיר (CEO) מבקש ניתוח "להמשיך להשקיע ב-UK או לעצור?". אילוצים: CFO רוצה שמרנות, שיווק רוצה צמיחה.
- **L5-T2: משבר**: 48 שעות לפני הבורד, ה-pipeline נשבר והדאטה של השבוע לא מעודכן. החלטה: מה מציגים, איך מתקשרים אי-ודאות.
- **L5-T3: תחזית 2027**: הנחות, תרחישים, הצגה ל-CFO עם שאלות קשות.

---

## 7. אייג'נטים (דרך PromptHub)

### 7.1 פרסונות

| שם | תפקיד | רמות | ערוץ | אופי ו"ידע נסתר" |
|---|---|---|---|---|
| **נועה לוי** | Head of Analytics, מנהלת ישירה | 3-5 | DM + Mail | תובענית והוגנת. נותנת משימות, מבקרת, שיחות משוב |
| **איתי** | Senior Analyst, באדי | 3-5 | DM, #analytics-team | עוזר אם שואלים, נותן כיוון ולא תשובות |
| **דנה** | Data Engineer | 3-5 | #data-eng | יודעת על המיגרציה ועל באג iOS. מגלה רק כששואלים ספציפית |
| **מאיה** | Marketing Manager | 3-4 | DM | לחוצה, דורשת מהירות, מבקשת PII |
| **רון** | Product Manager | 4 | DM, Mail | רוצה "winner" בניסוי |
| **יעל** | Finance Controller | 4-5 | Mail | מדויקת, מתעקשת על הגדרות |
| **עו"ד מיכל** | Legal & Privacy | 3-5 | Directory/Mail | עונה על שאלות פרטיות ו-PII |
| **אמיר / גלית** | CEO / CFO | 5 | Mail, Slack | זמן קצר, שאלות קשות |
| **Coach** | Evaluator + Feedback (לא חלק מהחברה) | הכל | פאנל נפרד + דוחות | עוקב, מעריך, נותן פידבק בנקודות ציון |
| **AI Assistant** | הכלי של הסטודנט | הכל | חלון AI | ניתן להתאמה אישית, נמדד |

### 7.2 אינטגרציה ל-GenAI Gateway של Wix
- **הפרומפטים נשמרים בריפו** (`src/lib/content/`, מנוהלים בגרסאות דרך git), ולא כ-Prompt IDs ב-Prompt Hub.
- הקריאה נעשית **ישירות ל-GenAI Gateway** דרך ה-API התואם ל-Anthropic (`https://www.wixapis.com/anthropic`), עם API key של ה-Application ‏**STEP** (תחת NoProd). יש גם endpoint תואם OpenAI (`https://www.wixapis.com/openai/v1`) לקריאות עזר.
- **מודלים**: Claude Sonnet לפרסונות, Claude Opus ל-Coach, Gemini 3 Flash לקריאות עזר.
- ה-System prompt של כל פרסונה מורכב בשרת מ: פרופיל הפרסונה, הקשר החברה, מצב המשימה, ו-**hidden facts** (מה הפרסונה יודעת ומתי מותר לה לחשוף). היסטוריית השיחה נשלחת כ-messages.
- **פורמט תשובה מובנה (JSON)**:
  ```json
  { "reply": "...", "revealed_facts": ["duplicate_orders_aug"], "signals": ["asked_clarifying_question"] }
  ```
  כך המנוע יודע מה נחשף ומה הסטודנט עשה, ולא רק מה נאמר.
- **Coach** משתמש בשני prompts: `coach.evaluate` (שקט, מחזיר ציונים וראיות לפי rubric) ו-`coach.feedback` (טקסט לסטודנט).
- בצד השרת: `AgentGateway` עם ממשק אחיד ושני מימושים:
  - `GatewayProvider`: הקריאה האמיתית ל-GenAI Gateway.
  - `ScriptedProvider`: תשובות מוכנות מראש. משמש עד שהתקציב מאושר, לדמו offline, לבדיקות, וכ-**fallback אוטומטי** כשקריאה נכשלת.
- הקריאות רק מהשרת (לא מהדפדפן). ה-API key נשמר ב-`.env` מקומי (לא נכנס ל-git) וב-Wix Secrets בפריסה. הוא לא נכתב בקוד ולא נשלח בצ'אט.

---

## 8. מנוע תרחישים (Scenario Engine)

המנוע הוא **event-driven**: כל פעולה של הסטודנט או של אייג'נט היא Event. כללי התרחיש מאזינים לאירועים ומפעילים פעולות.

```yaml
# content/data-analyst/level3/tasks/t1-quarterly-report.yaml (דוגמה)
id: L3-T1
title: Q3 2026 Quarterly KPI Report
requested_by: noa
estimated_hours: 3
deadline: { sim_day: 2, time: "17:00" }
deliverable: { type: email, to: noa, requires_attachment: true }
traps: [T1_duplicates, T2_currency, T4_seasonality]
triggers:
  - when: { event: task_started, task: L3-T1 }
    after: { sim_minutes: 45 }
    do: { start_task: L3-T2 }          # ההפרעה הדחופה
  - when: { event: deliverable_submitted, task: L3-T1, attempt: 1 }
    after: { sim_minutes: 60 }
    do: { agent_review: noa, channel: mail }   # Revision loop
  - when: { no_event: query_matches, pattern: duplicates, by: { sim_hours: 3 } }
    do: { agent_message: dana, channel: "#data-eng", template: migration_fyi }
decision_points: [dp_duplicates_handling, dp_comparison_basis]
rubric: rubrics/l3-t1.yaml
```

- **שעון סימולציה**: יום עבודה 09:00-18:00. רץ רק כשהסטודנט מחובר (קצב 1:1 כברירת מחדל, ניתן לשינוי). דד-ליינים בזמן סימולציה.
- **Detectors**: כללים על הלוג שמזהים התנהגות (למשל "הריץ שאילתה שבודקת כפילויות", "שלח PII בלי לפנות ל-Legal", "ענה להודעה דחופה תוך X דקות").
- **State** נשמר בשרת, **לכל משתמש בנפרד** (סעיף 14). הסטודנט יכול לצאת ולחזור, גם ממכשיר אחר.

---

## 9. נקודות החלטה

שני סוגים, ושניהם נרשמים כ-`decision_made`:

1. **מפורשות (Explicit)**: אייג'נט שואל שאלה עם אפשרויות (כפתורים בצ'אט, תמיד עם אפשרות לתשובה חופשית).
   *דוגמה*: נועה: "מצאת כפילויות. איך מטפלים בזה בדוח?" (A) מסירים בשקט (B) מסירים ומציינים בהערה (C) מציגים את שתי הגרסאות (D) עוצרים ומבררים עם Data Eng.
   נרשם: הבחירה, זמן עד החלטה, **מה הסטודנט בדק לפני** (מסמכים, שאילתות, התייעצויות).
2. **משתמעות (Implicit)**: נגזרות מהתנהגות: האם לפנות ל-Legal לפני שליחת PII, האם לעדכן את המנהלת על עיכוב, האם להסלים באג, האם לשאול שאלות הבהרה על בקשה עמומה.

---

## 10. לוגים

כל אירוע נשמר בטבלת `events` (append-only):

```ts
interface SimEvent {
  id: string;
  run_id: string;          // ריצה (מתאפס ב-Resign)
  student_id: string;
  ts_real: string;         // זמן אמיתי
  ts_sim: string;          // זמן סימולציה
  level: number;
  task_id?: string;
  actor: 'student' | 'agent:noa' | 'system' | ...;
  type: EventType;
  payload: Record<string, unknown>;
  skill_tags?: SkillId[];  // אילו Skills האירוע רלוונטי להם
}
```

**סוגי אירועים**: `session_start/end`, `app_opened`, `doc_viewed`, `quiz_answered`, `message_sent/received`, `email_sent/received`, `query_run` (כולל SQL, זמן, שגיאה), `dashboard_filter_changed`, `ai_prompt` (+טוקנים), `directory_contact`, `decision_made`, `deliverable_submitted`, `review_received`, `task_status_changed`, `deadline_missed`, `level_completed`, `resigned`.

**אנליזה בסוף**: Export ל-CSV/JSON + דוח אוטומטי: timeline, זמנים לכל משימה, מספר איטרציות, החלטות מול "התנהגות מומלצת", שימוש ב-AI.

---

## 11. מודל ה-Skills

12 Skills ב-3 קבוצות (לפי השקף). לכל Skill יש **סיגנלים** שנאספים מהלוג או מהערכת LLM של תוצרים:

| קבוצה | Skill | דוגמאות לסיגנלים |
|---|---|---|
| **קוגניטיביות** | חשיבה ביקורתית | זיהוי באג טראקינג (T3), פסילת ניסוי עם SRM, ערעור על הנחות בבקשה |
| | חשיבה אנליטית | YoY מול QoQ, קוהורטים, פילוחים נכונים, איכות SQL |
| | חשיבה יצירתית | הצעת ניתוח נוסף לא מבוקש ובעל ערך, ויזואליזציה מתאימה, פתרונות חלופיים |
| | פתרון בעיות | הגעה לשורש הבעיה, מספר ניסיונות עד פתרון, שימוש נכון במשאבים |
| | ירידה לפרטים ודיוק | זיהוי כפילויות ומטבעות, מספרים עקביים בין תוצרים, בלי טעויות בהגשה |
| **בין-אישיות** | עבודת צוות | התייעצות עם הבאדי/Dana, שיתוף ממצאים בערוץ, עזרה לאחרים |
| | תקשורת בין-אישית | בהירות ותמציתיות של הודעות (LLM rubric), התאמת שפה לקהל, שאלות הבהרה |
| | פרזנטציה | איכות הסליידים (מבנה, Storytelling, "so what"), מענה לשאלות המשך |
| | רב-תחומיות | פנייה ל-Legal/Finance/Data Eng במקום הנכון, הבנת צרכי צוותים אחרים |
| **אישיות** | למידה עצמית | שימוש ב-Wiki וב-Data dictionary לפני שאלות, ציוני קוויזים, שימוש ב-AI במצב "תסביר" |
| | מקצועיות / אוונרשיפ / מוסר עבודה | עמידה בדד-ליינים, עדכון יזום על עיכובים, טיפול ב-PII, Follow-up |
| | סביבה מהירה ודינמית | תעדוף בהפרעה דחופה, זמן תגובה ל-urgent, ניהול כמה שרשורים במקביל |

**חישוב**:
- כל סיגנל יוצר `SkillEvidence { skill, score 0-1, weight, source_event_ids, explanation }`.
- ציון Skill = ממוצע משוקלל של הראיות. **Confidence** = לפי כמות הראיות (מוצג למנטור, כך ש"אין מספיק מידע" שונה מ"חלש").
- סיגנלים התנהגותיים מחושבים בכללים (דטרמיניסטי). סיגנלים על טקסט ותוצרים מחושבים ע"י `coach.evaluate` מול rubric.
- ציון מוצג בסקאלה 1-5 עם תיאור מילולי, לא כ"ציון מבחן".

---

## 12. ממשק המנטור

אזור נפרד (Role: Mentor):
- **רשימת סטודנטים** (רק מהמחזורים שמשויכים למנטור): רמה, משימה נוכחית, התקדמות, דגלים ("לא פנה ל-Legal לפני שליחת PII", "פספס 2 דד-ליינים").
- **פרופיל סטודנט**:
  - Radar של 12 ה-Skills + ממוצע מחזור (cohort).
  - התפתחות לאורך זמן (לפי משימות ורמות).
  - **ראיות** לכל ציון: לחיצה על Skill מציגה את האירועים וההחלטות שהובילו לציון.
  - Timeline של החלטות ותוצרים (כולל צפייה בתוצרים עצמם).
  - **נקודות לשיחה** (נוצר ע"י LLM מהראיות): "שווה לדבר על…".
  - הערות של המנטור (נשמרות).
- **Export** לוגים (CSV/JSON).

---

## 13. שעון משאבים (Resource Clock)

ווידג'ט שהסטודנט פותח:
- **זמן**: שעות שהושקעו לכל משימה מול ההערכה (3h).
- **לו"ז**: דד-ליינים קרובים, מה בסיכון.
- **AI**: טוקנים שנוצלו מול תקציב רמה (התקציב קטן ברמות גבוהות, לעודד שימוש חכם).
- **ROI יחסי**: ערך המשימה (מוגדר בתוכן) חלקי זמן שהושקע, בהשוואה לממוצע.

---

## 14. משתמשים, זהות והתקדמות אישית

### 14.1 כניסה למערכת
- **מסך פתיחה**: שם מלא + מייל + **קוד מחזור** (Cohort code) + אישור קצר על שמירת נתונים.
  - קוד המחזור מגן על ה-URL הציבורי מכניסות זרות, ומשייך את הסטודנט למחזור ולמנטור.
- **מייל חדש**: נוצר משתמש + Run ראשון, והוא מתחיל מה-Onboarding.
- **מייל קיים**: ממשיך בדיוק מהנקודה שבה עצר.
- **אימות**: דרך **Wix Members**, כניסה עם מייל + קוד חד-פעמי שנשלח למייל (או סיסמה). כך רק מי ששולט במייל נכנס להתקדמות שלו, ו-Wix מנהלת את ה-session (סעיף 16).
- בכניסה חוזרת מאותו דפדפן לא צריך להתחבר שוב.
- יש כפתור התנתקות, ואפשרות "מחק את הנתונים שלי".

### 14.2 מה נשמר לכל משתמש
כל ה-state, משויך ל-`user_id` + `run_id`:
- שלב ב-Onboarding ותשובות לקוויזים
- רמה, משימות, סטטוסים ודד-ליינים
- **שעון סימולציה אישי**
- כל ההודעות והמיילים, כולל היסטוריית השיחה עם כל אייג'נט
- שאילתות SQL שמורות, תוצרים (דוחות, מצגות) וטיוטות
- פעולות מתוזמנות (טריגרים שמחכים לזמן שלהם)
- הגדרות ה-AI Assistant ותקציב הטוקנים
- לוג אירועים ו-Skill evidence
- (אופציונלי) מיקום החלונות על המסך

**שמירה אוטומטית**: כל פעולה נכתבת לשרת מיד, ואין כפתור Save. רענון, סגירת דפדפן או מעבר מכשיר לא מאבדים כלום.

### 14.3 המשמעויות והפתרונות

| נושא | משמעות | פתרון |
|---|---|---|
| **מנוע התרחישים** | אין תרחיש גלובלי אחד. לכל משתמש מופע משלו, עם שעון וטריגרים משלו | כל ה-state ב-DB. טריגרים נשמרים בטבלת `scheduled_actions` עם `due_sim_ts`. המנוע מקדם כל משתמש רק כשהוא מחובר, בכל קריאת polling (סעיף 16.2), בלי cron גלובלי |
| **שעון הסימולציה** | אישי, ונעצר כשהמשתמש לא מחובר | `sim_clock` נשמר ב-Run ומתקדם רק לפי זמן פעיל |
| **אייג'נטים** | היסטוריה וזיכרון נפרדים לכל משתמש. עלות הקריאות ל-PromptHub גדלה עם מספר המשתמשים | ההקשר נבנה מה-DB בכל קריאה. תקציב קריאות למשתמש, rate limit ותור קריאות |
| **בסיס הנתונים** | צריך DB משותף ששורד releases ועומד בכמה משתמשים במקביל | **Wix Data collections**. אירועים נשלחים ב-bulk כדי לעמוד במכסות |
| **SQL Workbench** | DuckDB רץ בדפדפן של כל משתמש, אז אין עומס על השרת ואין התנגשויות | קבצי ה-Parquet סטטיים ומשותפים (read-only). השאילתות עצמן נשמרות לשרת |
| **כמה טאבים או מכשירים** | אותו משתמש פתוח בשני טאבים | כל טאב עושה polling משלו, ויש state אחד בשרת. מוצגת הודעה "פתוח גם בטאב אחר" |
| **Resign** | ההתקדמות מתאפסת, אבל ההיסטוריה חייבת להישמר | Run חדש לאותו משתמש. ה-Run הקודם מסומן `resigned` |
| **מנטור** | צריך לראות רק את הסטודנטים שלו | קוד המחזור משייך את הסטודנט למנטור. ממשק המנטור מוגן בסיסמה נפרדת |
| **פרטיות** | שומרים שם ומייל אמיתיים של סטודנטים (PII) | איסוף מינימלי, הסכמה בכניסה, מחיקה לפי בקשה, HTTPS. **המייל לא נשלח לאייג'נטים או ל-PromptHub**, רק השם הפרטי |
| **ניצול לרעה ועלויות** | URL ציבורי, כך שכל אחד יכול להיכנס ו"לשרוף" קריאות LLM | קוד מחזור חובה, rate limit לפי משתמש ו-IP, תקרת קריאות יומית |
| **עדכוני תוכן** | שינוי משימות כשיש משתמשים באמצע הדרך | `content_version` נשמר ב-Run. שינויים שוברים חלים רק על Runs חדשים |

---

## 15. ארכיטקטורה טכנית

```
┌──────────────── Browser (React) ────────────────┐
│ Desktop Shell · Huddle · Mail · Dashboard        │
│ SQL Workbench (DuckDB-WASM) · Wiki · Slides · AI │
│ Login (Wix Members) · Mentor Portal              │
└───────────────▲──────────────────┬───────────────┘
                │ Polling          │ REST / Actions
┌───────────────┴──────────────────▼───────────────┐
│ Wix-managed Headless backend (Astro on Workers)  │
│  Scenario Engine · Event Log · Skill Scorer      │
│  AgentGateway ──► PromptHub  (fallback: Scripted)│
│  Wix Members · Wix Secrets · per-user Run state  │
│  Wix Data collections (users, runs, events...)   │
└──────────────────────────────────────────────────┘
        Content Pack: data-analyst (YAML + data generator)
```

**Stack**:
- **Frontend**: React + TypeScript בתוך Astro (React island אחד), Tailwind, Zustand (state), Recharts (Dashboard), DuckDB-WASM (SQL על קבצי Parquet בדפדפן), CodeMirror (עורך SQL).
- **Backend**: Astro Endpoints / Actions על Cloudflare Workers runtime (מתארח ב-Wix), **Wix Data** דרך `@wix/data`, polling להודעות ומיילים נכנסים.
- **Auth**: Wix Members (מייל + קוד חד-פעמי או סיסמה). Secrets נשמרים ב-Wix Secrets.
- **Data**: סקריפט גנרטור (TS, seeded) שמייצר Parquet ל-Warehouse ו-JSON מוכן לדשבורד.

**מבנה תיקיות**:
```
/apps/web            # Wix Headless project: Astro + React (desktop + mentor portal) + backend endpoints
/packages/engine     # Scenario engine, event types, detectors, scoring (גנרי)
/packages/shared     # Types משותפים
/content/data-analyst
  company/           # Wiki docs (markdown), org chart, personas
  data/              # generator + output parquet
  levels/3|4|5/      # tasks, triggers, decision points
  rubrics/
  prompts/           # טקסט הפרומפטים (מקור אמת שמסונכרן ל-PromptHub)
```

### 15.1 מודל נתונים עיקרי (Wix Data collections)

| טבלה | עמודות עיקריות |
|---|---|
| `cohorts` | id, code, name, mentor_id |
| `mentors` | id, name, email, password_hash |
| `users` | id, member_id (Wix Members), name, email, cohort_id, consent_at, created_at |
| `runs` | id, user_id, status (active / resigned / completed), level, content_version, sim_clock, started_at |
| `run_state` | run_id, onboarding_step, tasks (object), flags (object), ai_settings (object) |
| `messages` | id, run_id, channel/thread, from, to, body, sim_ts, real_ts |
| `emails` | id, run_id, thread_id, from, to, subject, body, attachments, sim_ts |
| `deliverables` | id, run_id, task_id, attempt, type, content (object), submitted_at |
| `saved_queries` | id, run_id, name, sql |
| `scheduled_actions` | id, run_id, due_sim_ts, action (object), status |
| `events` | ראו סעיף 10 |
| `skill_evidence` | id, run_id, skill, score, weight, source_event_ids, explanation |
| `mentor_notes` | id, mentor_id, user_id, body, created_at |

כל טבלה של סימולציה משויכת ל-`run_id`. כל שאילתה בשרת מסוננת לפי המשתמש המחובר, כך שמשתמש לא יכול לגשת לנתונים של אחר.

---

## 16. אירוח ופריסה ב-Wix (URL ציבורי)

### 16.1 הבחירה: Wix-managed Headless (Astro + React)
הכל רץ על תשתית Wix: Frontend, Backend, DB, Secrets ו-Auth. אין ספק חיצוני.
- **פרויקט Headless שמנוהל ע"י Wix**: נוצר עם `npm create @wix/new@latest` ונפרס עם `npx wix release`. Wix מארחת אותו על CDN גלובלי עם SSL אוטומטי ו-deploy previews, ומספקת URL ציבורי (אפשר גם לחבר דומיין).
- **Astro כמעטפת, React בפנים**: כל "המחשב" הוא React island אחד (`client:only`), כך שבפועל מפתחים אפליקציית React רגילה.
- **למה Astro ולא "your own frontend"**: רק באינטגרציית Astro, Wix מטפלת בעצמה ב-**Auth, Secrets ו-Extensions**. במסלול "your own frontend" צריך לבנות את כל אלה לבד.
- **Backend**: Astro Endpoints / Actions שרצים על **Cloudflare Workers runtime**. זו סביבת serverless, בלי תהליך שרץ ברקע.
- **DB**: **Wix Data (CMS collections)** דרך `@wix/data` מצד השרת, עם הרשאות elevated. אין DB חיצוני.
- **Auth**: **Wix Members**, כניסה עם מייל (סיסמה או קוד חד-פעמי למייל). זה מחליף את ה-PIN שתכננו. שם מלא וקוד מחזור נאספים במסך הראשון אחרי הכניסה.
- **Secrets**: פרטי האפליקציה של Prompt Hub נשמרים ב-Secrets של Wix, לא בקוד.

### 16.2 מה זה משנה בארכיטקטורה

| נושא | בתכנון הקודם | ב-Wix |
|---|---|---|
| DB | PostgreSQL | Wix Data collections (כל טבלה היא collection) |
| הודעות ומיילים נכנסים | SSE | **Polling** כל 5-10 שניות. Workers לא מתאימים לחיבורים ארוכים |
| מנוע התרחישים | heartbeat לשרת שרץ תמיד | **מנוע "עצל"**: כל קריאת polling מריצה tick למשתמש הזה בלבד. ה-tick מקדם את השעון שלו ומבצע את ה-`scheduled_actions` שהגיע זמנן. לא צריך cron |
| Auth | PIN + session cookie שלנו | Wix Members |
| לוג אירועים | insert לכל אירוע | הלקוח אוסף אירועים ושולח אותם ב-**bulkInsert** כל כמה שניות, כדי לא לחרוג ממכסת הבקשות לדקה |
| קבצי הדאטה (Parquet) | מוגשים מהשרת | static assets מה-CDN של Wix. מכוונים לנפח של 10-20MB, ואם צריך מקטינים את הדאטה |
| קריאות LLM | משרת Node | מה-Backend ב-Wix, דרך Prompt Hub / AI Gateway |

### 16.3 סיכונים שבודקים ביום הראשון (spike של כשעה, לפני שבונים)
1. **מכסות Wix Data**: יש הגבלת בקשות לדקה ותקרת פריטים לאתר, לפי חבילה. להאקתון זה אמור להספיק, אבל בודקים את התקרה של החבילה בפועל.
2. **מגבלות Workers**: זמן ריצה וגודל bundle. אם קריאת LLM ארוכה לא נכנסת במגבלה, עוברים לתשובה אסינכרונית: שולחים את הבקשה, והתשובה מגיעה ב-polling הבא.
3. **קריאה ל-Prompt Hub מתוך Workers**: מוודאים שהאימות של האפליקציה עובד מסביבת ה-Headless. אם לא ברור, שואלים ב-`#hack26_support_genai_platform`.
4. **DuckDB-WASM**: מוודאים שקבצי ה-WASM נטענים מה-CDN. משתמשים ב-bundle בלי threads, שלא דורש headers מיוחדים.

### 16.4 חלופה: אתר Wix Studio + Velo
React מוטמע כ-Custom Element, Backend ב-Velo web methods, ו-DB ב-Wix Data. **לא מומלץ**: web methods מוגבלים לכ-14 שניות, וזה צפוף לקריאות LLM. בנוסף, פיתוח אפליקציית React גדולה בתוך Velo מסורבל יותר.

### 16.5 תהליך הפריסה
1. Repo פרטי ב-GitHub.
2. `npm create @wix/new@latest` יוצר פרויקט Astro מחובר ל-Wix. את ההתחברות (`npx wix login`) עושים אצלך.
3. סקריפט setup יוצר את ה-collections ב-Wix Data, ו-Seed יוצר מחזור דמו ומנטור דמו.
4. Secrets: פרטי אפליקציית Prompt Hub, סיסמת מנטור וקודי מחזור.
5. `npx wix preview` לבדיקה, `npx wix release` לפריסה.
6. **פריסה מוקדמת**: מעלים skeleton כבר בשלב 3 של הבנייה, וכל שלב אחר כך עולה גם לשם.
7. **בדיקת קבלה על ה-URL**: שני משתמשים במקביל, הפרדה מלאה ביניהם, ההתקדמות נשמרת אחרי רענון ואחרי release חדש, וכניסה חוזרת ממכשיר אחר ממשיכה מאותה נקודה.

### 16.6 גישה ל-GenAI Gateway: סטטוס
- **Application**: STEP, נוצרה תחת NoProd. ✅
- **API key**: נוצר ונמצא אצל סתיו. מועתק ל-`.env` (משתנה `GENAI_GATEWAY_API_KEY`) רק בשלב חיבור האייג'נטים החיים.
- **תקציב**: טיקט ג'ירה הוגש (300$ לחודש). ⏳ עד לאישור, קריאות חיות עלולות להיכשל, והמערכת רצה עם ScriptedProvider.
- **משתני סביבה**: מתועדים ב-`.env.example` (`AGENT_PROVIDER`, `GENAI_GATEWAY_API_KEY`, `GENAI_GATEWAY_BASE_URL`, שמות המודלים).
- **תמיכה**: `#hack26_support_genai_platform` בסלאק.

### 16.7 מה צריך ממך
- להעתיק את ה-API key ל-`.env` כשאבקש (שלב חיבור האייג'נטים), ולעדכן כשהתקציב מאושר.
- התחברות ל-Wix CLI אצלך (`npx wix login`) כשנגיע לשלב הפריסה.
- Repo ב-GitHub (אני יכול ליצור אותו אם `gh` מחובר אצלך).

---

## 17. הרחבה ל-Verticals נוספים

המנוע, ה-Shell, הלוגים, מודל ה-Skills וממשק המנטור **גנריים**. Vertical חדש = Content Pack חדש:
- חברה + Wiki + פרסונות
- "אפליקציות מקצועיות" ספציפיות (Data: SQL+BI. Dev: IDE+PRs+CI. Design: Canvas+Feedback. PM: Roadmap+Specs)
- משימות, Traps, Rubrics
- מיפוי סיגנלים ל-Skills (ה-Skills עצמם משותפים)

---

## 18. MVP להאקתון

### בתוך הסקופ (Must)
1. Desktop Shell + Huddle + Mail + Dashboard + SQL Workbench + Wiki + Directory
2. גנרטור דאטה עם Traps T1-T4, T6
3. חלק א' מלא (3 שלבי Onboarding + קוויזים)
4. רמה 3: משימות T1-T3 כולל Revision loop, הפרעה דחופה ונקודות החלטה
5. אייג'נטים: נועה, איתי, דנה, מאיה, מיכל + Coach (PromptHub + fallback scripted)
6. Event log מלא + Skill scoring + ממשק מנטור
7. סגירת רמה 3 עם מייל ושיחת משוב
8. **משתמשים**: כניסה עם Wix Members (מייל) + שם + קוד מחזור, התקדמות נפרדת לכל משתמש שנשמרת אוטומטית
9. **פריסה ל-URL ציבורי על Wix** (Wix-managed Headless) + בדיקת קבלה עם כמה משתמשים במקביל

### Nice to have
- Slides builder מלא (ב-MVP אפשר גרסה פשוטה)
- Resource Clock, פרסונליזציה של AI Assistant, Resign/Reset
- תוכן רמות 4-5 (מוגדר כאן, לא ממומש)

### סדר בנייה
| שלב | מה | תוצאה |
|---|---|---|
| 1 | Spike טכני (16.3) + Scaffold של פרויקט Wix Headless (Astro + React) + collections ב-Wix Data | בסיס שרץ לוקאלית |
| 2 | Users: Wix Members, מסך פרטים וקוד מחזור, cohorts, Runs | כל משתמש עם state משלו |
| 3 | Desktop Shell + **פריסה ראשונה ל-Wix** (`wix release`) | URL ציבורי עובד מוקדם |
| 4 | גנרטור דאטה + SQL Workbench + Dashboard | עובדים מול דאטה פיקטיבי |
| 5 | Event bus + Log + Huddle + Mail (פר משתמש) | תקשורת ותיעוד |
| 6 | Scenario Engine פר-משתמש + תוכן רמה 3 (scripted) | פלואו מלא עובד בלי LLM |
| 7 | AgentGateway + PromptHub | אייג'נטים חיים |
| 8 | Onboarding (חלק א') | כניסה מלאה למשחק |
| 9 | Coach + Skill scoring | ציונים וראיות |
| 10 | Mentor portal | צד המנטור |
| 11 | Resource Clock, AI Assistant, Slides, Resign | השלמות |
| 12 | Polish, release סופי ל-Wix, בדיקת קבלה עם כמה משתמשים, סקריפט דמו | **URL מוכן לשימוש** |

### סקריפט דמו מוצע (5 דקות)
Onboarding מהיר, נועה נותנת T1, שאילתה שחושפת כפילויות, באמצע מאיה "ההרשמות קרסו!", הסטודנט מזהה באג iOS ומסלים, הגשת דוח, הערות מנועה, תיקון, ואז מעבר לממשק המנטור: Radar, ראיות ו-timeline.

---

## 19. שאלות פתוחות (צריך החלטה לפני בנייה)

1. ~~Prompt Hub~~ **נסגר**: קוראים ישירות ל-GenAI Gateway עם ה-API key של STEP, והפרומפטים בריפו (7.2, 16.6).
2. **חשבון Wix**: תחת איזה חשבון וחבילה ייווצר הפרויקט (אישי או של צוות ההאקתון)? זה קובע גם את מכסות Wix Data.
3. **כניסה עם Wix Members**: קוד חד-פעמי למייל או סיסמה? **ברירת מחדל**: קוד חד-פעמי (אין סיסמה לזכור).
4. **קוד מחזור**: לחייב קוד כדי להיכנס (מגן מפני כניסות זרות ועלויות LLM), או כניסה פתוחה לכל מי שיש לו את ה-URL? **ברירת מחדל**: לחייב.
5. **שפת הממשק**: אנגלית בתוך הסימולציה (ריאליזם של תעשייה) ועברית ב-Onboarding ובממשק המנטור? או הכל בעברית (RTL)? **ברירת מחדל**: הכל באנגלית, מוכן ל-i18n.
6. **תוצר מצגות**: Slides builder בתוך המערכת, או העלאת קובץ (PDF/PPTX)? **ברירת מחדל**: builder פשוט.
7. **החברה**: Basil (מנויי ערכות ארוחה) מתאים, או שתעדיפו תחום אחר (SaaS, פינטק)?

### 16.8 מצב הפריסה בפועל (2026-12-15)
- **URL**: https://headless-ercvibtumfj-stavab6-1407.wix-site-host.com (אתר Wix Headless בשם "STEP Simulator"). פורטל מנטור: `/mentor`.
- **פקודות**: `npm run build` ואז `npm run release` לפריסה. `npm run dev` מריץ מקומית מול Wix Data של האתר החי, `npm run dev:local` מריץ מקומית עם קבצים ב-`.data/` בלי Wix.
- **נתונים**: 9 collections ב-Wix Data בשם `step_*`, נוצרות אוטומטית בבקשה הראשונה, בהרשאת ADMIN בלבד (גישה רק מקוד השרת). המימוש ב-`src/lib/server/wixStore.ts`.
- **סודות**: מוגדרים ב-Wix דרך `npx wix env set`. הערכים של הפרודקשן (קוד cohort, סיסמת מנטור) שמורים מקומית ב-`.env.wix` שאינו ב-git. מפתח ה-Gateway הועתק מ-`.env`.
- **שינוי מהתוכנית**: הכניסה נשארה שם + מייל + PIN + קוד cohort (ולא Wix Members), כדי לא להעביר סטודנטים דרך מסך התחברות נפרד של Wix.
- **דרישות**: Node 24.22.1 ומעלה ל-Wix CLI (מותקן מקומית בפרויקט כחבילת `node`), React 18 (דרישה של `@wix/astro`).

### 16.9 Tester accounts

Signing up with a code from `TESTER_CODES` in the Cohort code field creates a tester account (`user.tester`, cohort shown as `tester`). Testers get "Skip onboarding", "Skip this assignment" and a Tester tools box in Time & resources (skip one task, skip to the end of the level, open the level report). The RPC is `tester.skip` (403 for everyone else). A skipped task gets outcome `skipped` and records no evidence, so it is never scored; the level feedback names the skipped tasks and covers only the rest.

Sample work: `tester.skip` with `sample: true` fills an open or skipped task with a prepared junior analyst's evidence and decisions (`src/lib/server/sample.ts`, evidence source `sample`, task outcome `sample`). Evidence keys match the real rules, so work the tester really did is kept. Filling a task after the feedback went out sends updated feedback. The feedback and the mentor's evidence table say which tasks used sample work.

### 16.10 Time, urgency and conversation (2026-12-16)
Supersedes the deadline, time-estimate and quiz parts of sections above.
- **Clock per student:** starts at first sign-in (also during onboarding), runs only while the tab is open and visible, and stops on the **Pause** button in the header (`clock.pause`; while paused every action is refused and a full-screen overlay offers Resume). Company time stays fictional (starts Mon Oct 5, 2026) and accelerated (`SIM_SPEED`).
- **Urgency instead of deadlines:** every assignment has only an urgency level (`normal`, `important`, `urgent`; T1 important, T2 urgent, T3 normal). No deadline and no time estimate is shown or said by any colleague.
- **Time log per assignment:** `activeMin` (work minutes open), `realMs` (real time present), `parallelMin` (work minutes with another assignment open). Every open assignment is timed, also in parallel. Event `task_time` is written when an assignment closes; `clock_paused` / `clock_resumed` on pause.
- **Pace evidence (hidden from the student):** time open is compared with bands per urgency level (`PACE` in `src/lib/server/level3.ts`) and scored under Fast-paced (urgent) or Professionalism (important, normal). The urgent request never closes by itself; ignoring it is recorded.
- **No multiple choice:** onboarding has four reading pages and no questions (step 4 is the animated urgency explainer). Noa asks her two judgement questions (comparison, duplicates) as open chat questions; the answer is classified from the conversation (`cmp_*`, `dup_*` signals) and recorded as a decision with `via: conversation`.

### 16.11 Incomplete Wiki and colleague back stories (2026-12-16)
- **The Wiki is incomplete on purpose.** These facts were removed from the Wiki and onboarding and are held only by colleagues (`HELD` in `src/lib/server/intents.ts`), who share them when asked about that topic and say who knows when they do not:
  - Noa: reporting currency (ILS, monthly rate in `fx_rates`) and who reads the report.
  - Itay: seasonality (weak July and August, strong holidays), year over year as the default comparison, Israel and UK shown separately against 2025.
  - Dana: `customers.signup_date` is the system of record for signups and `app_events_daily` is client-side tracking; what order statuses mean (cancelled was never charged).
  - Maya: the July 1, 2026 price increase of the Israeli 2-meal plan (₪219 to ₪249) and the SummerFresh influencer campaign.
  - Michal: the conditions for marketing use of customer data (opt-in, CRM audience request, customer ids).
- Asking the right colleague is recorded as evidence (`gap_seasonality`, `gap_currency`, `gap_source`, `gap_status`, `gap_pricing`). Noa's review after a first submission still names what was missed.
- **Back stories.** Every person in the Directory has a profile (family, home, previous workplaces, time at Basil, hobbies, a "good to know" line) in `src/lib/content/company.ts`. The agent of each colleague knows its own profile and uses it sparingly in conversation. Example: Maya does the school pickup on Mondays and Wednesdays, which is the reason she gives for the urgent signups request. People who are away give their reason in the auto-reply. Opening a profile logs `profile_viewed`.

### 16.12 The AI assistant as an agent (2026-12-16)
- The built-in assistant is an agent for every student. Code: `src/lib/server/assistant.ts` (tools, safeguards, one model call per `ai.step` request), `src/lib/client/agent.ts` (the loop, SQL run in the browser), `src/components/apps/Assistant.tsx` (steps, Stop, open buttons).
- Tools: read assignments, Wiki, chat and mail, saved queries, decks; run read-only SQL. In "Do" mode also: save a query, create or update a deck, prepare an email draft. In "Explain" mode the write tools are not offered.
- It cannot send messages or emails, submit an assignment, talk to colleagues, touch the clock, scores, other students or the system. SQL is a single SELECT, no files or URLs, and the personal data columns (first_name, last_name, email, phone) are blocked on the server and again on the result in the browser.
- It does not know the facts colleagues hold (16.11) unless they appear in the student's own conversations.
- Limits: 24 model calls per question, 1,500,000 tokens per run (cache reads count as one tenth). Model: `MODEL_ASSISTANT`, default `claude-opus-5-5`, effort medium.
- Assessment: queries the assistant runs keep the scenario moving but their evidence is capped at 0.6 and stored with source `assisted`. Every action is logged (`ai_action`, `query_run` with `by: assistant`). The mentor sees questions, actions and AI queries per student and AI actions per task.

### 16.13 Assistant options and the Deck (2026-12-16)
- The Slides app is now the **Deck** (app id stays `slides`): everything the assistant makes is kept there. Slide decks, tables and charts (saved queries with `by: assistant`), notes and email drafts (collection `artifacts`), reminders (`run.reminders`). Nothing is created by hand: no "New deck" or "Add slide". The student can touch up slide text, delete things, email a deck or table, open a draft in Mail, and use "Ask Sage to change it".
- Because decks can only be built by the assistant, deck, note and draft tools are available in both modes. In Explain mode the assistant is told to act as a scribe: it uses the student's own saved queries, numbers and conclusions and does not do the analysis. Saving query results stays Do-mode only.
- Images: paste, drop or attach up to 3 per message. They are shrunk in the browser to JPEG (at most 1400px) and sent only with that question; later turns carry a text note instead. The server accepts base64 JPEG, PNG, WebP or GIF only.
- Reminders: `set_reminder` (in_minutes or a date and time), `list_reminders`, `cancel_reminder`. They follow the simulation clock (working time only), pop up as a toast when due, and show a badge on the Deck. The assistant cannot act when one fires.
- Chat: New chat, copy, try again, simple markdown, artifact cards under the answer, and the conversation is kept in the browser (localStorage, per run, without images).
