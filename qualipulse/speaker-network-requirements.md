# QualiPulse Speaker Network: landing page and registration page requirements

Site: qualipulse.tech (WordPress, Elementor Pro 3.29.2, Rank Math SEO and Pro, LiteSpeed Cache, Jetpack, WPCode Lite). Target markets: India, US, UK, Singapore, Australia, Europe. Nothing has been built or published. Anything I could not confirm is marked [CHECK].

## 1. The stress test first (read this before you build)

1. **You are building one side of a two sided market.** Registrations from speakers do not prove that organisers want them. The milestones in your plan (25, 50, 100, 250) measure speaker interest only. Add one organiser signal from day one: a short "I organise events" link on the landing page that goes to an email address or a three field form. Ten organisers saying "send me speakers" is worth more than 250 speaker sign ups.
2. **Search will not fill this form.** The "become a speaker" cluster (become a speaker, become a conference speaker, speaker registration, speaker network, speaking opportunities, technology speakers) adds up to roughly 1,500 searches a month across India, US, UK, Singapore, Australia, Germany and the Netherlands combined. Most of that is spread over terms with 10 to 70 searches each. If the page reaches the top 3, expect tens of visits a month, not hundreds. Your LinkedIn reach is the engine. SEO is the slow second stage. Build the page well for search anyway, because it costs nothing extra.
3. **The real search demand sits next door.** "Call for papers" (about 9,000 a month across the same countries, 6,600 of them in India) and "call for speakers" (about 1,500) are people hunting for events to speak at. They are exactly your audience. A later "open calls for speakers" page that lists real, current calls would attract them. "Call for papers" is also heavily academic, so do not expect all of that traffic to be relevant.
4. **13 mandatory fields is too many for a cold test.** Every extra required field costs sign ups. Section 5 shows a two step form that keeps all your data but only asks the first six up front.
5. **Do not make consent to share mandatory.** You listed "consent to share profile with event organisers" as required. Under GDPR, UK GDPR and similar laws, consent has to be freely given and specific. Ask for permission to keep and use their data to match them with opportunities (required), and ask again, by email, each time you want to introduce them to a named organiser. That is stronger and safer. Have a lawyer review the wording [CHECK].
6. **Brand fit.** QualiPulse sells practitioner led content to software companies. A speaker network aimed at individuals is a different audience. It can work as an audience and authority asset, and organisers and event sponsors are plausible clients later. Keep it under its own section (`/speaker-network/`) and link to it lightly from the main navigation so it does not blur the main offer.
7. **No promises.** Your own note is right: do not promise speaking slots until you have organiser relationships. Every line of copy must say "register interest" and "join the network", never "get booked".

## 2. Keyword research

Source: Google Ads search volume through DataForSEO, 6 December 2026, English language. Volumes are rounded, low volumes show as 10, and the figures are monthly averages. Europe is represented by Germany and the Netherlands only. France, Ireland and Spain were not measured. A dash means no data returned (too few searches to report).

| Keyword | US | UK | India | Singapore | Australia | Germany | Netherlands | Use |
|---|---|---|---|---|---|---|---|---|
| call for papers | 1,300 | 390 | 6,600 | 70 | 110 | 590 | 90 | Later page, academic mix |
| call for speakers | 880 | 90 | 480 | 10 | 30 | 70 | 10 | Later "open calls" page |
| speaker network | 50 | 110 | 320 | 10 | 10 | 10 | 10 | **Landing page primary** |
| speaking opportunities | 170 | 40 | 30 | 10 | 10 | not returned | not returned | Landing page H2 and body |
| technology speakers | 90 | 20 | 90 | 10 | 10 | not returned | not returned | Landing page body and alt text |
| become a speaker | 70 | 10 | 20 | 10 | 10 | 10 | 10 | Landing page title and body |
| paid speaking opportunities | 50 | 10 | 10 | 10 | 10 | not returned | not returned | FAQ answer |
| how to become a conference speaker | 30 | 10 | 10 | 10 | 10 | 10 | 10 | FAQ question |
| become a conference speaker | 20 | 10 | 10 | 10 | 10 | 10 | none | H1 and title |
| tech conference speakers | 20 | 10 | 20 | 10 | 10 | not returned | not returned | Body copy |
| speaker registration | 10 | 10 | 30 | 10 | 10 | 10 | 10 | Registration page |
| conference speaker application | 10 | 10 | 10 | none | 10 | not returned | not returned | Registration page |
| find speaking opportunities | 10 | 10 | 10 | 10 | 10 | not returned | not returned | Body copy |
| devops conferences | 140 | 30 | 30 | 10 | 10 | not returned | not returned | Topic list context |
| software testing conference | 50 | 10 | 30 | 10 | 10 | not returned | not returned | Topic list context |
| qa conferences | 30 | 10 | 10 | 10 | 10 | not returned | not returned | Topic list context |

No data returned for "how to become a tech speaker", "call for speakers tech conference", "call for papers software testing" or "submit a talk proposal". Not measured at all: "ai conferences", "cybersecurity conferences", "guest speaker", "webinar speakers", "find conference speakers", "speaker directory", "tech meetup speakers" and "technology conferences". Most of those are attendee searches, not speaker searches, so they matter less.

**What the data says by market:** India is your biggest market for "speaker network" (320) and "call for papers" (6,600). The US leads on "call for speakers" (880) and "speaking opportunities" (170). The UK is second for "speaker network" (110). Singapore, Australia and the Netherlands are too small to target on their own, so reach them through the content (location mentions and time zones) and through LinkedIn.

## 3. SEO plan for the two pages

| Item | Landing page | Registration page |
|---|---|---|
| URL | `/speaker-network/` | `/speaker-network/register/` |
| Index? | Yes | **noindex, follow**. It is a form with almost no unique text, and you want the landing page to rank. Set this in the Rank Math panel. [CHECK] |
| Primary keyword | speaker network | speaker registration |
| Secondary keywords | become a conference speaker, become a speaker, speaking opportunities, technology speakers, tech conference speakers | conference speaker application |
| Title tag (56 characters) | Technology Speaker Network \| Become a Conference Speaker | Speaker Registration \| QualiPulse Speaker Network |
| Meta description (148 characters) | Join the QualiPulse speaker network and register your interest in speaking at tech conferences, webinars and podcasts worldwide. Takes five minutes. | Register your interest in the QualiPulse speaker network. Tell us your expertise, topics and availability. |
| H1 | Become a Technology Conference Speaker | Register as a Speaker |

Notes:
* One English language site, one URL set. hreflang is not needed because there is no second language version.
* Rank Math may title case the tag, as it did on testmetry.com. Check the rendered `<title>` after launch and switch off "Capitalize Titles" in Rank Math if it changes your wording [CHECK].
* Geographic targeting comes from the copy. Say plainly that you welcome speakers from India, the United States, the United Kingdom, Singapore, Australia and Europe, and that you work across time zones. Do not name specific cities or events as if you work with them unless that is true [CHECK].
* Schema: WebPage and FAQPage on the landing page, BreadcrumbList on both, using Rank Math Pro (already installed). Do not add Event or Person schema at this stage.
* Internal links in: main navigation or footer ("Speaker network"), the About page, the LinkedIn Content page (a natural fit) and one blog post. Links out: Privacy Policy, Contact, and the registration page.
* Submit the landing page in Search Console URL Inspection once it is live.

## 4. Landing page requirements

**Goal:** get a qualified speaker to click Register. **Secondary goal:** capture organiser interest. **Tone:** practitioner led, plain, encouraging, no hype. No claims about guaranteed opportunities.

**Page structure**

1. **Hero.** H1 "Become a Technology Conference Speaker". Sub line using your description: "Join the QualiPulse Speaker Network and discover opportunities to speak at technology conferences, webinars, podcasts, workshops and industry events worldwide. We welcome both experienced and aspiring speakers." Primary button: "Register as a Speaker". Under the button, one honest line: "This is an expression of interest. We will contact you when a relevant opportunity comes up."
2. **What you get.** Three to four short points, each true on day one: a place in a growing speaker network, early notice of relevant opportunities as we find them, a profile we hold privately until you approve any introduction, and no fee to join. Cut any point you cannot deliver.
3. **Who it is for.** Practitioners and aspiring speakers in testing, test automation, AI and machine learning, DevOps, cybersecurity, cloud, software development, product management, data engineering and technology leadership. State that people from India, the US, the UK, Singapore, Australia and Europe are welcome, and that both experienced and first time speakers can register.
4. **How it works.** Four steps: register (five minutes), verify your email, we review, we contact you when there is a fit and ask for your permission before any introduction.
5. **Your data.** Two or three lines: we keep your details private, we do not publish profiles, and we ask for separate permission before sharing anything with an organiser. Link to the Privacy Policy.
6. **Who is behind it.** A short credibility block: led by George Ukkuru, 26 years in software engineering [CHECK the exact line you want, taken from your About page]. Add a photo only if you already use one on the site.
7. **FAQ.** Six questions, each with a two to three sentence answer you can stand behind (see the list below).
8. **Organisers.** One line: "Run an event? Tell us what kind of speakers you need." Link to an email address or a short form.
9. **Closing call to action.** Repeat the button.

**FAQ questions to include** (these also serve the keywords):
* How do I become a conference speaker?
* Do I need speaking experience to join?
* Are the speaking opportunities paid?
* Can I register from outside the United States?
* Will you publish my profile?
* How long does registration take?

For the paid question, say the truth: some events pay and many do not, and your form lets people state a preference. Do not state fee ranges unless you have verified them [CHECK].

**Non functional requirements**
* Works at 390 pixel width. One primary button above the fold on mobile.
* Loads fast: no video, compressed images, no more than one custom font. Cached with LiteSpeed Cache. Target a good Largest Contentful Paint on mobile [CHECK with a Lighthouse run after build].
* Accessible: WCAG 2.2 AA, one H1, heading order, visible focus, button text that says what it does.
* No pop ups, no auto playing media, no cookie banner changes needed beyond what the site already uses [CHECK].
* Analytics events: page view, click on "Register as a Speaker", form start, step 1 complete, submit, email verified, organiser link click. Use whichever analytics tool the site already has [CHECK, I could see Jetpack but did not confirm GA4].

**Acceptance checks:** one H1, title and description exactly as in section 3, the button works on mobile, every link returns 200, no banned wording or unsupported claims, the page is indexable, and the registration page is not.

## 5. Registration page requirements

**Page:** short intro (two sentences), a progress indicator, the form, a privacy line under the button. Keep it on its own URL so the landing page can rank.

**Form: two steps.** Required fields in bold. All of your fields are kept.

*Step 1: About you (about two minutes)*

| Field | Type | Required | Rules |
|---|---|---|---|
| **Full name** | Text | Yes | |
| **Email address** | Email | Yes | Format check. Used for verification. |
| **LinkedIn profile URL** | URL | Yes | Must start with linkedin.com/in/ |
| **Country and city** | Country list plus text | Yes | Country as a dropdown so you can count by market |
| **Current designation** | Text | Yes | |
| Current organisation | Text | No | |

*Step 2: Your speaking profile (about three minutes)*

| Field | Type | Required | Rules |
|---|---|---|---|
| **Years of industry experience** | Dropdown | Yes | 0 to 2, 3 to 5, 6 to 10, 11 to 15, 16 to 20, 20+ |
| **Areas of expertise** | Multi select | Yes | Software testing, test automation, AI and machine learning, DevOps, cybersecurity, cloud computing, software development, product management, data engineering, technology leadership, Other |
| Industry domain experience | Multi select | No | Banking, healthcare, retail, telecom, SaaS, and so on, plus Other |
| **Short professional biography** | Text area | Yes | 50 to 800 characters, with a counter |
| **Preferred speaking topics** | Text area | Yes | Up to 5 topics |
| Previous speaking experience | Text area | No | |
| Links to previous events or recordings | URL list | No | Up to 3 |
| **Preferred speaking languages** | Multi select | Yes | |
| **Virtual or in person** | Checkboxes | Yes | Virtual, in person, both |
| **Paid or unpaid opportunities** | Radio | Yes | Paid only, paid or unpaid, unpaid is fine |
| Willingness to travel internationally | Radio | No | |

**Consent block (below step 2)**
* **Required:** "I agree to QualiPulse storing my details and contacting me about speaking opportunities. Read the Privacy Policy." Link it.
* **Optional:** "I would like occasional updates from QualiPulse." Not pre ticked.
* **Not on the form at sign up:** consent to share with organisers. Ask for that per introduction, by email.

**Left out of version 1 on purpose:** the profile photograph. A file upload adds storage, security and consent work, and you do not need a photo until you publish profiles. Add it later.

**Behaviour**
1. Client and server side validation with clear messages next to each field.
2. Spam control: a hidden honeypot field, rate limiting, and Cloudflare Turnstile or a similar free check [CHECK that it fits the site].
3. On submit: save the record, send a verification email with a one time link, show "Check your email to confirm your registration".
4. The record is marked Verified only when the link is clicked. Unverified records expire after 7 days [CHECK].
5. After verification: redirect to a thank you page and send a confirmation email. Both state that this is an expression of interest and that nothing is guaranteed.
6. Notify you by email on each verified registration, with a link to the record.
7. Do not publish any submitted data anywhere on the site.

**Data storage and admin**
* Private storage only, not visible in any public page, feed or sitemap.
* Admin screen to list, search, filter (country, expertise, language, paid preference, status), edit status (New, Verified, Contacted, Matched, Declined) and export to CSV.
* Store the consent text version, the timestamp and the IP address country (not the full IP) for each record [CHECK with a lawyer on what is needed].
* Delete or export a person's record on request. Keep records for a stated period, for example 24 months from last contact [CHECK].
* Update the Privacy Policy (published 13 November 2026 by QualiPulse Solutions LLP) to add a speaker network section: what you collect, why, the legal basis, retention, who sees it, and how to ask for deletion. [CHECK with a lawyer for GDPR, UK GDPR, India's DPDP Act 2023, Singapore's PDPA and Australia's Privacy Act.]

**Build options (needs your approval before I start)**
* **Option A, Elementor Pro Forms (already installed).** Fastest. It supports multi step forms, stores submissions, sends email and has a honeypot. It does not do email verification links or consent versioning by itself, so verification needs an extra step. Good for a quick test.
* **Option B, a small custom plugin built for this** (the same approach as the video and title plugins on testmetry.com). Private record type, double opt in email verification, consent logging, admin list with filters and CSV export, honeypot and Turnstile. More work, but it does everything in this document with no paid plugin. **I recommend Option B** because verification and consent logging are the parts you cannot skip.
* No paid plugin will be added without your approval.

**Thank you page** (`/speaker-network/thanks/`, noindex): confirm the next step in plain words, offer a LinkedIn share button with a pre written line, and link back to the site.

## 6. Success measures (from your plan, with the caveats added)

| Milestone | Action | Caveat |
|---|---|---|
| 25 verified registrations | Collect feedback from speakers | Count verified, not submitted |
| 50 | Approach 10 conference organisers | Start approaching organisers earlier, at around 15, because that is the real test |
| 100 | Consider a public directory | Only if at least 3 organisers ask for speakers |
| 250 | Consider an organiser portal | Only if organisers ask for it |

These milestones are suggestions, not market benchmarks. Track registrations by country so you can see which of your six markets responds. Also track the share of visitors who click Register and the share who finish the form, which tells you whether the form is the problem.

## 7. Decisions I need from you

1. Approve Option A or Option B for the form.
2. Confirm the URLs: `/speaker-network/`, `/speaker-network/register/`, `/speaker-network/thanks/`.
3. Confirm the credibility line about you and whether to show a photo.
4. Confirm the organiser contact route (email address or a short form).
5. Who reviews the privacy wording, and whether to name the legal basis.
6. Whether to build the "open calls for speakers" page in phase two.

Nothing will be published until you approve the copy and the build.
