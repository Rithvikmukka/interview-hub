/* GigCare. Beginner-first rewrite. Facts verified against src/GigCare on 2026-12-11. */
window.PROJECTS = window.PROJECTS || {};
window.PROJECTS.gigcare = {
  id: "gigcare",
  order: 2,
  priority: true,
  title: "GigCare: Automatic Income Insurance for Delivery Workers",
  short: "GigCare",
  tagline: "A delivery rider pays a small weekly fee. If heavy rain, extreme heat, bad air or a curfew stops them working, they get paid automatically, with no claim form, while the system checks for cheating in seconds.",
  repo: "https://github.com/Harvey-08/GigCare",
  local: "src/GigCare",
  stack: ["React (worker app + admin app)", "Node.js / Express (main server)", "Python Flask (two ML services)", "Gradient boosting (pricing)", "XGBoost + Isolation Forest + SHAP (fraud)", "NetworkX (fraud rings)", "Supabase / PostgreSQL", "Razorpay (UPI payouts, test mode)", "Docker Compose"],
  team: "Team of five for the Guidewire DEVTrails 2026 hackathon (the repo belongs to Harvey-08). You made 13 of the 52 commits, between 15 and 17 April 2026.",
  foundations: ["client-request", "database", "services", "ml", "security"],

  intro: {
    story: [
      "Food and grocery delivery riders in India (Zomato, Swiggy, Zepto) are paid per delivery. On a day of very heavy rain, dangerous heat, toxic air or a curfew, there are fewer orders or they simply can't ride. That money is just lost. Normal insurance covers health or the bike, not lost working hours.",
      "GigCare is insurance for exactly that lost income. A rider buys cover for one week at a time, usually ₹80 to ₹250. The price depends on how risky the weather looks for their area that week.",
      "The key idea is that nobody has to file a claim. The system watches weather and pollution data every 30 minutes. When a set limit is crossed, for example 50 mm of rain, it automatically creates a claim for every insured rider in that area and works out how much they lost. Before paying, it checks whether the claim looks like cheating, for example someone faking their location. If it's clean, money is sent straight to the rider's UPI account.",
      "So the project has three big pieces: pricing (how much should a week of cover cost?), triggers (when has something bad happened, and to whom?), and fraud checks (is this claim genuine?)."
    ],
    analogy: {
      title: "The analogy: a flight-delay refund that pays itself",
      text: "Some travel insurance says: 'If your flight is more than 3 hours late, you get ₹2,000.' You don't prove you lost anything. The airline's public delay data is the proof, and the money arrives automatically. GigCare does the same for riders: 'If your area gets more than 50 mm of rain, you get roughly the money you'd have earned in those hours.' The rain measurement is the proof. The risk is people pretending to be in the rainy area, so the fraud checks are the bouncer at the door."
    },
    why: "This is called parametric insurance, and it's a real, growing industry (crop insurance, earthquake bonds, flight delays). The project mixes everyday web engineering with machine learning and the hardest practical problem in automatic payouts: stopping fraud without blocking honest people."
  },

  basics: [
    { t: "parametric insurance", d: "Insurance that pays a pre-agreed amount when a measured number crosses a limit, instead of paying for losses you prove.", ex: "Rain ≥ 50 mm in your zone → automatic payout." },
    { t: "trigger", d: "The event that starts a payout: a weather or pollution reading crossing a limit, or an admin declaring a curfew or app outage.", ex: "HEAVY_RAIN, EXTREME_HEAT, POOR_AQI, CURFEW, APP_OUTAGE." },
    { t: "premium", d: "The price the rider pays for one week of cover.", ex: "₹140 for this week." },
    { t: "tier", d: "The cover level. Higher tiers cost more and pay more.", ex: "SEED: 0.65× price, max payout ₹600. STANDARD: 1×, ₹1,200. PREMIUM: 1.35×, ₹1,800." },
    { t: "policy", d: "One rider's cover for one week. It becomes ACTIVE once paid.", ex: "Rider R12, STANDARD, Mon–Sun." },
    { t: "claim", d: "A request to be paid for one trigger event. In GigCare the system creates claims automatically.", ex: "Claim for rain event #88, ₹374." },
    { t: "zone", d: "A small square area of a city (about 1 km × 1 km), used to decide who was affected.", ex: "BLR_05_07 is one square in Bengaluru." },
    { t: "AQI", d: "Air Quality Index, a number for how polluted the air is. 300+ is 'very poor', 400+ is 'severe'.", ex: "Delhi at AQI 420 → POOR_AQI with severity 1.5." },
    { t: "severity", d: "A multiplier for how bad the event is, used in the payout formula.", ex: "Heavy rain is 1.3, AQI 400+ is 1.5." },
    { t: "basis risk", d: "When the measurement and real life disagree: the gauge says it poured but your street was dry, or the reverse.", ex: "Rain measured at the city centre, but the rider's area was dry." },
    { t: "adverse selection", d: "People buying insurance only when they already know something bad is coming.", ex: "Buying cover the night before a forecast storm." },
    { t: "fraud", d: "A fake or dishonest claim, like pretending to be in the rain zone with a fake-GPS app.", ex: "GPS says moving at 25 km/h, but the phone hasn't moved at all." },
    { t: "trust score", d: "A number from 0 to 1 for how genuine a claim looks. It's 1 minus the model's fraud probability.", ex: "Trust 0.95 → APPROVED. 0.70 → PARTIAL. 0.40 → FLAGGED." },
    { t: "APPROVED / PARTIAL / FLAGGED / DENIED", d: "The four outcomes. Only APPROVED is paid automatically. PARTIAL and FLAGGED wait for a human. DENIED is rejected.", ex: "Fake-GPS signature → DENIED." },
    { t: "fraud ring", d: "A group of accounts secretly controlled by the same people, spotted because they share phones, internet connections or Wi-Fi.", ex: "9 'riders' all using the same 2 phones → ring → DENIED." },
    { t: "XGBoost", d: "A popular machine-learning method that builds hundreds of small decision flowcharts, each one fixing the previous ones' mistakes. Here it outputs a probability of fraud.", ex: "p(fraud) = 0.05." },
    { t: "Isolation Forest", d: "A model that learns what normal claims look like and spots ones that are unusual.", ex: "A claim with an odd mix of values is marked 'anomalous'." },
    { t: "SHAP", d: "A method that explains a model's decision by showing how much each input pushed it up or down.", ex: "'Shared device count added +32% to the fraud score.'" },
    { t: "OTP", d: "One-time password. A 6-digit code emailed to you so you can log in without a password.", ex: "Your code is 482913, valid 10 minutes." },
    { t: "webhook", d: "When another company's server calls yours to say something happened.", ex: "Razorpay calls GigCare: 'payment for policy #77 succeeded'." },
    { t: "UPI", d: "India's instant bank transfer system. A UPI ID looks like name@bank.", ex: "Payout of ₹374 sent to rider@okbank." }
  ],

  problem: [
    "Delivery riders are paid per order. A day of heavy rain or toxic air means fewer orders, or none, and the loss falls entirely on them. Most live week to week.",
    "Normal ('indemnity') insurance pays what you can prove you lost, checked by an adjuster. That takes weeks and paperwork. And how do you prove the orders you didn't get?",
    "Parametric insurance fixes this. Agree a formula in advance, measure the event from public data, and pay automatically. The new problems are pricing the risk fairly, deciding exactly who was affected, and making sure automatic payouts can't be gamed."
  ],

  architecture: {
    caption: "Six separate programs ('services'), each in its own Docker container. Lines show who talks to whom. Click a box.",
    nodes: [
      { id: "worker", label: "Rider app", x: 12, y: 10, kind: "external",
        detail: "A React web app that works like a phone app. The rider signs up with an email code, gets a price quote for their location, picks a tier, pays, and sees their policy, claims and payouts. You worked on the purchase page (PolicyPurchase.jsx), Home and Register.",
        files: ["apps/worker/src/pages/*.jsx"] },
      { id: "admin", label: "Admin dashboard", x: 88, y: 10, kind: "external",
        detail: "A React app for the insurer's staff. It shows a city map, key numbers, detected fraud rings, and a Trigger Panel to fire a test event (for example 'curfew in zone X'). You built much of the Trigger Panel and the Dashboard numbers.",
        files: ["apps/admin/src/pages/Dashboard.jsx", "TriggerPanel.jsx"] },
      { id: "api", label: "Main server (Express API)", x: 50, y: 34, kind: "core",
        detail: "The centre of everything, written in Node.js. It handles logins (email OTP, then a token), quotes, buying policies, admin actions, payment notifications, and the most important route, /api/fraud/auto-create, which turns a trigger into claims and payouts.",
        files: ["services/api/server.js", "services/api/routes/*.js"] },
      { id: "trigger", label: "Weather watcher (trigger engine)", x: 12, y: 58, kind: "core",
        detail: "A scheduled job that runs every 30 minutes. For each city it reads rainfall, temperature and air quality from public data sources (falling back to Open-Meteo if the first source fails). If a limit is crossed, it tells the main server: 'heavy rain in Bengaluru, severity 1.3'.",
        files: ["services/trigger-engine/scheduler.js", "evaluator.js"] },
      { id: "premium", label: "Pricing model (Python)", x: 40, y: 80, kind: "ml",
        detail: "Given a zone, it downloads the 7-day weather forecast, turns it into 11 numbers (total rain, rainy days, hot days, zone risk, month…), and a gradient-boosting model predicts a weekly price, kept between ₹80 and ₹250.",
        files: ["services/ml/premium_service/app.py"] },
      { id: "fraud", label: "Fraud checker (Python)", x: 64, y: 80, kind: "ml",
        detail: "Scores each claim in three layers: fixed rules for obvious cheating, a graph that finds groups of linked accounts, and an XGBoost model for everything in between. It returns a decision, a trust score and a plain-English reason.",
        files: ["services/ml/fraud_service/*.py"] },
      { id: "db", label: "Database (Supabase)", x: 88, y: 58, kind: "store",
        detail: "PostgreSQL, hosted by Supabase. Tables for cities, zones, rider profiles, devices, quotes, policies, trigger events, claims, location signals and consent records.",
        files: ["database/schema.sql"] },
      { id: "pay", label: "Payments (Razorpay / UPI)", x: 88, y: 90, kind: "external",
        detail: "For approved claims, the server asks Razorpay to send money to the rider's UPI ID. Without real keys (as in the demo) it pretends and marks the claim PAID.",
        files: ["services/api/services/payout-service.js"] }
    ],
    edges: [["worker","api"],["admin","api"],["trigger","api"],["api","premium"],["api","fraud"],["api","db"],["api","pay"],["premium","db"]]
  },

  flows: [
    {
      id: "buy",
      title: "A rider buys a week of cover",
      steps: [
        { t: "Log in with an email code", b: "The rider types their email and receives a 6-digit code (valid 10 minutes). Entering it gives the app a login token, valid for 1 hour, that it shows on every later request. This is the part you built, using Nodemailer to send the email.", f: "routes/auth.js" },
        { t: "Work out where they are", b: "The phone's GPS position is matched to a city and to a ~1 km square zone, like BLR_05_07. If they're outside the 10 supported cities, the nearest city is used.", f: "utils/geogrid.js" },
        { t: "Get a price", b: "The main server asks the pricing model. The model looks at next week's forecast for that zone plus how risky the zone usually is, and suggests a price between ₹80 and ₹250.", f: "routes/premiums.js → premium app.py" },
        { t: "No buying in the storm", b: "If the next 48 hours show a ≥80% chance of rain and more than 40 mm, buying is blocked. Otherwise people would only insure themselves when rain is certain.", f: "premium-calculator.js → checkEnrollmentLock" },
        { t: "Pick a tier", b: "SEED (cheaper, pays at most ₹600), STANDARD (₹1,200) or PREMIUM (₹1,800). If the rider already has cover for that week, they get an error (409).", f: "routes/policies.js" },
        { t: "Pay and switch on", b: "The rider pays through Razorpay. Razorpay then notifies the server (a webhook), and the policy becomes ACTIVE.", f: "routes/webhooks.js" }
      ]
    },
    {
      id: "claim",
      title: "Heavy rain becomes automatic payouts",
      steps: [
        { t: "Spot the rain", b: "The weather watcher checks every 30 minutes. Rain ≥ 50 mm creates a HEAVY_RAIN event with severity 1.3. Between 6 and 9 pm a 'peak' multiplier of 1.2 is added, because evenings are the busiest delivery hours. Admins can also fire events by hand.", f: "trigger-engine/evaluator.js" },
        { t: "Find everyone affected", b: "The server loads every ACTIVE policy in that zone. If there are none, it widens to the whole city.", f: "routes/fraud.js /auto-create" },
        { t: "Don't pay twice", b: "It skips a rider who already has a claim for this event, or for the same kind of event in the last 12 hours.", f: "findExistingClaimForEvent" },
        { t: "Work out the amount", b: "Hourly income guess = daily income ÷ 8. Payout = hourly × hours affected × severity × peak. Then it's capped by the tier maximum and by ₹3,600 per rider per day. Example: ₹640/day → ₹80/h × 3 h × 1.3 × 1.2 = ₹374.", f: "fraud.js" },
        { t: "Check for cheating", b: "The server gathers about 22 details about the claim (location, movement, device, recent claims…) and sends them to the fraud checker: rules, then rings, then the model. If the fraud checker is down, the claim becomes PARTIAL (held for review) instead of being paid blindly.", f: "callFraudService → trust_calculator.py" },
        { t: "Extra safety checks", b: "The main server can only make the decision stricter, never softer: 3+ claims in an hour → FLAGGED; claims from 2+ cities or 3+ zones in a day → FLAGGED; a known bad device or account → DENIED; daily cap reached → at least PARTIAL.", f: "strongerAction" },
        { t: "Pay", b: "The claim is saved. Only APPROVED claims are paid straight away by UPI. PARTIAL and FLAGGED wait for a person to review.", f: "payout-service.js" }
      ]
    }
  ],

  sim: "gigcare",

  concepts: [
    { id: "parametric", title: "Parametric insurance: paying on a measurement",
      say: "We pay when a measured number crosses a limit, not when someone proves a loss. That's fast and cheap. The catch is basis risk: the measurement and real life can disagree.",
      body: "<p>Normal insurance: you lose something, prove it, someone checks, you get paid weeks later. <b>Parametric</b>: the policy says 'if rain in your zone passes 50 mm, you get this formula amount'. No checking, minutes not weeks.</p><p><b>Basis risk</b> is the downside. The gauge might say 55 mm while your street was fine, so you're paid without a loss. Or your street flooded while the gauge read 40 mm, so there's a loss without a payout. Smaller areas reduce it. GigCare divides cities into ~1 km squares, <b>but</b> the automatic weather watcher reads one point per city (the centre), so automatic triggers are really city-wide. Admin triggers can target one square.</p><p>Limits used: rain ≥ 50 mm, temperature ≥ 40 °C, AQI ≥ 300 (≥ 400 counts as more severe). India's weather department calls 64.5 mm+ in a day 'heavy rain', so 50 mm is a product choice, not an official line.</p>",
      followups: ["How would you reduce basis risk?", "Why 50 mm?"] },
    { id: "pricing", title: "How the price is set (and what the model really learned)",
      say: "A gradient-boosting model reads next week's forecast plus the zone's risk and the season, and outputs a price. Its training answers came from a formula we wrote, so it copies that formula. The pipeline is real, but the answers aren't real loss data.",
      body: "<p><b>Gradient boosting</b> builds many small decision flowcharts, each one correcting the errors of the ones before. It's good at learning from a table of numbers.</p><p>To train it, the team downloaded <b>real past weather</b> for 14 locations in 10 cities over 52 weeks (about 728 rows). But a model also needs the right answer for each row, here the 'correct price'. Nobody had real insurance loss data, so the answer was computed with a hand-written formula: base rate × monsoon factor + rain × 0.08 + heavy-rain days × 4 + hot days × 3.</p><p>So the model learns to imitate that formula. A high accuracy score just means it imitates well. Say it plainly in an interview: <i>the plumbing is ready to retrain on real claims data, and today's prices encode our assumptions.</i></p><p><b>A bug worth knowing:</b> 'is it monsoon?' means June–November in the training code but June–September in the live code. October and November look different to the model in real use than in training. That's called <b>train/serve skew</b>.</p>",
      followups: ["Why gradient boosting and not a simple formula?", "What's train/serve skew?", "How would you get real labels?"] },
    { id: "fraudstack", title: "Fraud checks in three layers",
      say: "Cheap, certain rules first. Then a graph that finds groups of linked accounts. Then a model for the grey area, with an explanation attached.",
      body: "<p><b>Layer 1: hard rules.</b> Things that are always cheating, so no model is needed:</p><ul><li>Moving faster than 150 km/h between readings (teleporting).</li><li>GPS says moving faster than 10 km/h but the phone's motion sensor says it's still. That's the classic fake-GPS app on a phone lying on a desk.</li><li>More than 2 km outside the zone being claimed.</li><li>One phone used by 5 or more accounts.</li><li>Location data older than 5 minutes, or a hacked ('rooted') phone with mismatched location.</li></ul><p><b>Layer 2: fraud rings.</b> Every rider, phone, internet address and Wi-Fi name becomes a dot, and shared ones are joined by lines. A cluster of 8 or more riders all connected through shared phones or Wi-Fi is treated as one organised group, and their claims are DENIED.</p><p><b>Layer 3: the model.</b> XGBoost reads 15 signals about the claim (for example speed, motion-sensor reading, distance from the zone, how many accounts share the phone, seconds since the trigger) and outputs a probability of fraud. Trust = 1 − that probability. A second model, the Isolation Forest, has only seen honest claims. If it says 'this one is unusual' and trust is in the uncertain middle (0.35–0.70), trust is pushed down to 0.55 at most. Then: trust above 0.85 → APPROVED, 0.60–0.85 → PARTIAL, below → FLAGGED. <b>SHAP</b> lists the 3 inputs that mattered most, so a human can see why.</p>",
      followups: ["Why have rules if you have a model?", "What does the Isolation Forest add?", "How do you explain a rejection to a rider?"] },
    { id: "synthetic", title: "Made-up training data, and why 0.99 accuracy means nothing",
      say: "The fraud model was trained on 6,250 made-up claims where fraud and honest claims look completely different, so a near-perfect score tells you nothing about real fraud.",
      body: "<p>There was no real fraud data, so a script generated 5,000 honest and 1,250 fraudulent claims. The two groups were built very differently. For example, honest claims have motion-sensor readings around 8.5, while fraud ones are between 0 and 0.25. Any one number alone tells them apart.</p><p>So the model scores about 0.99 'AUC' (1.0 is perfect). That's like scoring 99% on an exam where the answers were printed next to the questions.</p><p>What to say: <i>the synthetic data let us build and test the whole pipeline. It's not evidence of real-world performance. In production I'd start with rules only, have humans review FLAGGED claims, use those reviews as real labels, and measure how many real frauds we catch at a fixed rate of false alarms.</i></p><p>Also: automatic weather claims send <b>no phone data</b>, so most of the 15 model signals take 'normal' default values, and automatic claims nearly always look clean.</p>",
      followups: ["Your AUC is 0.99. Impressive?", "How would you get real fraud labels?"] },
    { id: "adverse", title: "Adverse selection: buying only when the storm is coming",
      say: "If people can see the forecast, they'll only buy cover on rainy weeks. We block buying when heavy rain is forecast in the next 48 hours, and charge more in risky seasons and areas.",
      body: "<p>Insurance works because many people pay in and only a few claim. If everyone only buys when they know they'll claim, the money runs out. That's <b>adverse selection</b>.</p><p>Defences in the code: buying is blocked if the next 48 hours show ≥ 80% rain chance and over 40 mm. Prices go up in July and August (1.5×), with Chennai's peak moved to October–December because its monsoon comes later. Riskier zones cost more, and red weather alerts block quotes.</p><p><b>Moral hazard</b> is the cousin: changing behaviour because you're insured. Parametric design mostly avoids it, because you can't make it rain. The remaining risk is lying about where you are, which the fraud layers target.</p><p>The docs mention a 48-hour wait after buying before you can claim. The code doesn't enforce it.</p>",
      followups: ["What stops someone buying only on rainy weeks?", "What's moral hazard here?"] },
    { id: "caps", title: "The payout formula and its limits",
      say: "Hourly income guess × hours × severity × peak, capped by the tier and by ₹3,600 a day.",
      body: "<p><code>payout = (daily income ÷ 8) × hours × severity × peak</code>. If daily income is unknown, ₹650 is assumed. Hours are kept between 0.5 and 8, severity between 0.6 and 2.0, and peak between 0.75 and 1.5.</p><p>Example: ₹640/day → ₹80 an hour. 3 hours of rain at 7 pm → × 3 × 1.3 × 1.2 = ₹374.40, rounded to ₹374. That's under the STANDARD cap of ₹1,200, so ₹374 is paid if approved.</p><p><b>A weakness:</b> the ₹3,600 daily limit is tracked in the server's memory during one request. If two weather events are processed at the same moment, each can think the rider has room left, and both pay. The real fix is to check and update the day's total inside the database, as one locked step (a transaction).</p>",
      followups: ["Is the daily cap safe if two events arrive together?", "Why divide by 8?"] },
    { id: "security", title: "Logins, consent and security gaps",
      say: "Email code → login token with a role (rider or admin). Services talking to each other show a shared secret key. Location and bank data need recorded consent.",
      body: "<p><b>Login:</b> a 6-digit code, valid 10 minutes, emailed with Nodemailer (just printed to the console if email isn't set up). After that the server gives a signed token (JWT) valid for 1 hour, which says whether you're a rider or an admin.</p><p><b>Consent:</b> before using GPS, UPI details or platform activity, the app records the rider's permission for that specific purpose, and it can be withdrawn. That follows the spirit of India's data protection law (DPDP Act).</p><p><b>Gaps to know, since some of this is your area:</b></p><ul><li>The code is made with <code>Math.random</code> (predictable). It's kept only in memory, so it's lost on restart, and there's no limit on guesses. Fix: <code>crypto.randomInt</code>, storage with expiry (Redis), and lock out after 5 wrong tries.</li><li>The internal service key check passes if the key was never configured, because 'nothing equals nothing'. It should refuse instead.</li><li>One payment webhook activates a policy with no signature check. Another checks the signature only if one is sent.</li></ul>",
      followups: ["How did you build OTP login, and what would you harden?", "What's wrong with the webhook?"] }
  ],

  decisions: [
    { choice: "Automatic triggers instead of claim forms", why: "Riders need money within days and can't document lost hours.", tradeoff: "Basis risk, and payouts depend on the public data being right.", alt: "Normal claims using delivery-platform order data as proof (needs a partnership)." },
    { choice: "Weekly policies", why: "Matches how riders are paid and keeps prices small (₹80–250).", tradeoff: "Makes it easy to buy only on bad weeks, hence the 48-hour block.", alt: "Monthly or seasonal subscriptions." },
    { choice: "Rules, then rings, then a model, then server checks", why: "Rules are certain and explainable. Rings are about relationships. The model handles mixed signals.", tradeoff: "Decision logic lives in three places, so it's harder to reason about.", alt: "One model with rules as inputs, plus one place for overrides." },
    { choice: "ML as separate Python services", why: "Python has the ML libraries, and the main server keeps working if they're down.", tradeoff: "Extra network calls, and features can drift between training and serving.", alt: "Load the models directly in Node (ONNX) or use a model server." },
    { choice: "Fraud checker down → PARTIAL, not paid", why: "Don't block honest riders during an outage, but don't pay blindly either.", tradeoff: "An outage fills the human review queue.", alt: "Queue claims and score them when the checker is back." },
    { choice: "Supabase (hosted Postgres)", why: "A database, logins and an instant API: fast for a hackathon.", tradeoff: "The schema kept changing (the code tries two column names everywhere).", alt: "A fixed schema with proper migrations." },
    { choice: "Docker Compose", why: "One command starts all six services.", tradeoff: "No automatic scaling or self-healing.", alt: "Kubernetes or a cloud container service." }
  ],

  numbers: [
    { v: "₹80–250", l: "weekly price range", s: "premium_service/app.py" },
    { v: "0.65× / 1× / 1.35×", l: "SEED / STANDARD / PREMIUM price multipliers", s: "routes/policies.js" },
    { v: "₹600 / ₹1,200 / ₹1,800", l: "maximum payout per tier", s: "routes/policies.js" },
    { v: "₹3,600", l: "maximum paid per rider per day", s: "fraud.js" },
    { v: "50 mm · 40 °C · AQI 300", l: "rain / heat / air-quality limits", s: "trigger-engine/evaluator.js" },
    { v: "0.85 / 0.60", l: "trust needed for APPROVED / PARTIAL", s: "trust_calculator.py" },
    { v: "15", l: "claim signals the fraud model reads", s: "generate_training_data.py columns" },
    { v: "8", l: "linked riders that count as a fraud ring", s: "graph_engine.py" },
    { v: "30 min", l: "how often weather is checked", s: "scheduler.js" },
    { v: "₹374", l: "worked example: ₹640/day, 3 h evening rain", s: "the payout formula" },
    { v: "6", l: "separate services", s: "docker-compose.yml" },
    { v: "13 of 52", l: "your commits", s: "git history" }
  ],

  pitch: {
    short: "GigCare is automatic income insurance for food-delivery riders. A rider buys a week of cover, priced by a machine-learning model from the weather forecast for their area. When heavy rain, extreme heat, toxic air or a curfew crosses a set limit, the system creates claims for everyone insured there, works out the lost income with a formula, and checks each claim for fraud using rules, a graph of linked accounts and an XGBoost model. Clean claims are paid straight to UPI. On a team of five, I built the email OTP login and the database setup, then the admin trigger panel, the policy purchase flow, and making the dashboards' numbers and dates consistent.",
    long: [
      "Delivery riders lose income on days of heavy rain, extreme heat or bad air, and nothing insures lost hours. Normal insurance needs proof and takes weeks, which doesn't work for someone paid weekly.",
      "So we built parametric insurance, which pays on a measurement instead of a proven loss. If rain in your zone passes 50 mm, you're paid your hourly income estimate × hours affected × a severity factor × an evening-peak factor, capped by your tier and ₹3,600 a day.",
      "It's six services in Docker: a rider app and an admin app in React, a Node/Express main server, a weather watcher that runs every 30 minutes, and two Python services, one for pricing and one for fraud, on a Supabase Postgres database.",
      "Pricing uses gradient boosting on next week's forecast plus the zone's risk and the season, giving ₹80–250 a week. Tiers scale it. You also can't buy cover if heavy rain is forecast in the next 48 hours, otherwise people would only buy on rainy weeks.",
      "Fraud is the hard part, because automatic money is easy to abuse. Each claim goes through fixed rules (impossible speed, fake-GPS signature, one phone shared by 5+ accounts), then a graph that finds groups of accounts linked by phones or Wi-Fi, then an XGBoost probability with SHAP explanations. Trust above 0.85 is paid, the middle band is held, and the rest is flagged.",
      "My part: email OTP login with Nodemailer and the Supabase setup, then in the final two days the admin trigger panel and route, the policy purchase flow, and making numbers and date calculations consistent across both dashboards. I'm upfront that the ML models were trained on made-up data. The pipeline is real, but the accuracy numbers aren't evidence."
    ]
  },

  weaknesses: [
    { issue: "The fraud model scores ~0.99, but on made-up data.", where: "train_fraud.py with generate_training_data.py", answer: "Fraud and honest examples were generated to look completely different, so the score means nothing. I present it as proof the pipeline works and explain how I'd collect real labels from human reviews." },
    { issue: "The pricing model copies a formula.", where: "build_real_dataset.py", answer: "The weather inputs are real, but the 'right answers' come from a formula. Real answers would be actual claim costs per zone per week." },
    { issue: "'Is it monsoon?' differs between training and live use.", where: "June–Nov in training, June–Sep live", answer: "Use one shared function for features in both places, plus a test that compares them." },
    { issue: "The daily ₹3,600 limit can be exceeded.", where: "fraud.js tracks it in memory per request", answer: "Enforce it in the database: check and add to the day's total inside one transaction with a row lock." },
    { issue: "Automatic claims carry no phone data.", where: "the weather watcher creates claims without device signals", answer: "Most fraud inputs default to 'normal', so automatic claims look clean. Fix: when a trigger fires, the rider app sends a signed snapshot of location and motion (with consent)." },
    { issue: "Some 'flag for review' rules actually reject.", where: "rules_engine.py says FLAG; trust_calculator.py turns any rule hit into DENIED", answer: "Respect the rule's own action, so FLAG gives FLAGGED." },
    { issue: "Security holes in login and webhooks.", where: "routes/auth.js, routes/webhooks.js, middleware/auth.js", answer: "Use secure random codes with expiry and attempt limits, require a verified signature on every webhook, and refuse service calls if the shared key isn't configured." },
    { issue: "No queue for big events.", where: "fraud.js loops through every policy inside one request", answer: "A city-wide flood means thousands of slow steps in one request. Put one job per rider into a queue, with a rule that the same rider plus event can't be paid twice." },
    { issue: "The 'orders dropped' check is fake.", where: "evaluator.js uses a random number", answer: "It stands in for delivery-platform data we don't have. Without a partnership it's simulated, and I say so." }
  ],

  corrections: [
    { claim: "Zones are 2 km hexagons.", reality: "Zones are ~1 km squares." },
    { claim: "A queue paces the UPI payouts.", reality: "There's no queue. Claims are handled one after another in a loop." },
    { claim: "The daily payout total is updated atomically.", reality: "It's tracked in memory per request, so it isn't safe if two events arrive together." },
    { claim: "There's a 48-hour waiting period after buying.", reality: "It isn't enforced. The 48-hour logic that exists is the 'no buying before forecast rain' block." },
    { claim: "Several data sources must agree, including platform order drops.", reality: "Sources are backups for each other, not a vote. 'Order drop' is a random number." },
    { claim: "Live data from the Indian weather department (IMD).", reality: "That source almost always fails, so the code falls back to Open-Meteo. Treat Open-Meteo as the real source." },
    { claim: "Transfer learning handles new cities.", reality: "New cities just use the nearest supported city's pricing." }
  ],

  role: {
    summary: "13 of 52 commits, 15–17 April 2026: login, database setup, and the final integration and consistency work.",
    items: [
      "Built email OTP login with Nodemailer (routes/auth.js).",
      "Reconfigured the Supabase database connection and data access.",
      "Made the 'initial completed system' integration commit (16 April).",
      "Built the admin trigger route and panel (routes/admin.js, 7 commits; TriggerPanel.jsx; Dashboard.jsx).",
      "Built the policy purchase flow (PolicyPurchase.jsx, 6 commits; routes/policies.js).",
      "Made numbers consistent between the rider and admin dashboards, and fixed date and day calculations.",
      "Debugged the fraud, pricing and weather services during integration."
    ],
    caution: "Don't claim you designed the ML models or the fraud-ring graph. Say you integrated and debugged them, and that you can explain how they work."
  },

  questions: [
    { lvl: "basic", q: "What is GigCare, in one minute?", a: "Automatic weekly income insurance for delivery riders. The price comes from a model that reads the weather forecast for their area. When rain, heat, pollution or a curfew crosses a limit, claims are created automatically for everyone insured in that area, checked for fraud, and clean ones are paid straight to UPI." },
    { lvl: "basic", q: "What does 'parametric' mean?", a: "The payout is triggered by a measurement, like 50 mm of rain in your zone, not by proving what you lost. It's fast and needs no paperwork. The downside is basis risk: the measurement and real life can disagree." },
    { lvl: "basic", q: "How is the payout worked out?", a: "Daily income ÷ 8 gives an hourly figure, times hours affected, times severity (1.3 for heavy rain), times an evening-peak factor (1.2). It's capped by the tier (₹600, ₹1,200 or ₹1,800) and ₹3,600 a day. For example, ₹640 a day with 3 hours of evening rain gives ₹374." },
    { lvl: "basic", q: "What did you personally build?", a: "Email OTP login using Nodemailer, and the Supabase database setup. In the last two days I built the admin trigger panel and its server route, the policy purchase flow, and fixed inconsistent numbers and date calculations across the rider and admin dashboards. During integration I worked through the fraud and pricing services, so I can explain them." },
    { lvl: "basic", q: "How is the weekly price decided?", a: "The pricing service downloads next week's forecast for the zone, turns it into numbers like total rain, rainy days and hot days, adds the zone's risk and the season, and a gradient-boosting model predicts a price between ₹80 and ₹250. The tier then multiplies it by 0.65, 1 or 1.35." },
    { lvl: "basic", q: "How do you stop people cheating?", a: "Three layers. Fixed rules catch impossible things like teleport speeds, GPS moving while the phone is still, or one phone used by 5+ accounts. A graph links accounts that share phones, internet or Wi-Fi and rejects groups of 8+. An XGBoost model gives a fraud probability for everything else, with SHAP explaining why. Then the server adds checks like too many claims in an hour." },
    { lvl: "deep", q: "Why use rules as well as a model?", a: "Some things are certainly fraud: nobody moves at 200 km/h on a delivery bike. Rules are explainable, can be audited, and don't drift. The model catches combinations of weak signals. The graph catches organised groups that no single claim reveals. Rules go first because they're cheap and certain." },
    { lvl: "deep", q: "What does the Isolation Forest add?", a: "It's trained only on honest claims, so it learns what normal looks like. If a claim looks unusual and the main model is unsure (trust 0.35–0.70), trust is pushed down to 0.55, which sends it to FLAGGED for a human instead of PARTIAL. It's a tie-breaker for odd cases." },
    { lvl: "deep", q: "How does fraud-ring detection work?", a: "Every claim adds lines from the rider to their phone ID, internet address and Wi-Fi names. Riders who share any of those end up joined in one cluster. A cluster of 8 or more riders is treated as an organised ring and denied. Clusters of 6 or more are shown to admins." },
    { lvl: "deep", q: "What happens if 10,000 riders are hit by one storm?", a: "Today one request loops through all of them one at a time, with database and model calls each, so it would be slow or time out. I'd put one job per rider into a queue, make sure the same rider plus event can't be paid twice, run several workers, and enforce the daily cap in the database." },
    { lvl: "deep", q: "Explain the 'no buying before a storm' rule.", a: "Before selling a policy, the server checks the next 48 hours of forecast. If any hour has an 80%+ rain chance and the total is over 40 mm, buying is blocked. Otherwise people would only buy when they're sure to claim, and the insurer would always lose." },
    { lvl: "deep", q: "How would you explain a rejection to a rider?", a: "Rules give a plain reason, like 'GPS was 3.2 km outside your zone'. For model decisions, SHAP lists the top three factors. Server checks add their own reason. A real product would also need an appeal button and a human reviewing every FLAGGED claim." },
    { lvl: "curveball", q: "Your fraud model has 0.99 AUC. Good, right?", a: "No, that's a warning sign. The training data was made up and the two groups barely overlap, so any single input separates them. It proves the pipeline runs, not that it catches real fraud. With real data I'd split by time and measure how much real fraud we catch at a fixed false-alarm rate." },
    { lvl: "curveball", q: "Couldn't a rider just go and stand in the rain zone?", a: "Yes, and that's allowed. If they're really there during the disruption, they're covered. The fraud we stop is pretending to be there. The remaining leak is people who wouldn't have worked anyway, which is why payouts are estimates and capped." },
    { lvl: "curveball", q: "What's the biggest flaw?", a: "Automatic claims carry no phone evidence, so the fraud model mostly sees default 'clean' values. And the daily cap isn't enforced safely when events overlap. Fixes: a signed phone snapshot per claim, and a database-enforced payout ledger." },
    { lvl: "curveball", q: "Why would an insurer trust your weather data?", a: "They need an independent source written into the contract: the exact station or index and the formula. Ours falls back across several sources, mostly Open-Meteo, which is fine for a hackathon. A real product would fix one official source in the policy." },
    { lvl: "curveball", q: "Is it legal to use riders' location?", a: "With clear, purpose-specific consent that can be withdrawn, which our consent records support. Location is used only to check the zone at claim time. Under India's DPDP Act you'd also need a privacy notice, deletion on request, and no other use of the data." },
    { lvl: "curveball", q: "Your OTP login: what would you change before launch?", a: "Generate codes with a secure random function, not Math.random. Store them with an expiry in something like Redis, not server memory. Limit wrong attempts and rate-limit sending. Compare in constant time. Never log codes once real email is set up." }
  ]
};
