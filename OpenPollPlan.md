You are helping design and reason about **OpenPoll**, a public polling dApp system for elected officials. Keep language stack-agnostic (no specific chains, wallets, or libraries). The goal is to outline features, flows, and artifacts the team can build in ~24 hours while clearly justifying why blockchain is used.

### Objectives

* Enable officials to ask short, non-binding questions and obtain **transparent, independently verifiable** results.
* Preserve voter privacy by using **selective disclosure** of eligibility facts (unique person, correct area, age) without revealing personal data.
* Provide a **public, tamper-evident record** of poll configuration and final tally to support independent audits.
* Minimize voter friction via **reusable eligibility confirmations** and **poll-scoped passes** (no repeated full verification).

### Roles

* **Poll-Master (official):** Creates and manages polls, sets eligibility rules, publishes results.
* **Citizen (voter):** Privately proves eligibility and casts exactly one vote per poll.
* **Observer (press/NGOs/public):** Audits polls and verifies results against public records and proofs.

### Core Principles (why blockchain is appropriate)

1. **Tamper-evident history:** Record poll creation, opening, closing, and final tally as public, immutable references so post-hoc edits are detectable.
2. **Independent verification:** Anyone can re-check the tally and integrity without relying on our servers.
3. **Privacy by design:** Only required facts are proven; identities and addresses remain undisclosed.
4. **One person, one vote:** Double voting is cryptographically prevented; abuse becomes detectable.
5. **Portability:** Eligibility confirmations can be **reused** across future polls, while each poll remains **unlinkable**.

### Feature Set (describe behavior, not implementation details)

**1) Poll-Master Portal**

* Create poll: question, options, start/close time, visibility, eligibility rules (e.g., residents of a defined area, 18+).
* Preview & publish: lock configuration and publish a public “fingerprint.”
* Monitor: view live turnout and (optionally) partial results with safeguards against undue influence.
* Close & certify: publish final tally and a proof bundle for public verification.

**2) Citizen Onboarding & Eligibility (privacy-preserving, reusable)**

* Light registration: minimal account; no personal profile.
* One-time issuance of **eligibility confirmations** held by the citizen:

  * **Uniqueness** (single real person) — long-lived.
  * **Residency** (within required area) — medium-lived.
  * **Age** (meets minimum) — long-lived.
* One-tap reuse for new polls: reuse existing confirmations; refresh only missing/expired ones.
* Per-poll unlinkability: issue a **poll-scoped pass** from those confirmations to enforce one-vote-per-person without cross-poll linkability.
* Short-lived permission: pass expires when the poll closes.

**3) Voting Experience**

* Frictionless casting: choose option → confirm → vote recorded.
* No fees to voters: any underlying costs are abstracted away.
* Ballot privacy: vote choices stay private; only legitimacy and participation are provable.
* One-vote guarantee: second attempts for the same poll are rejected.

**4) Public Audit & Transparency**

* Open audit page per poll showing: locked configuration, public record references (created/opened/closed), final tally/turnout, downloadable proof bundle.
* Third-party verifier (conceptual): lets anyone confirm tally correctness against public records and that eligibility rules were enforced.

**5) Safety, Fairness, Inclusion**

* Abuse prevention: rate limits, fraud detection on eligibility attempts, duplicate-vote detection.
* Accessibility: screen reader support, keyboard navigation, contrast, plain language.
* Multilingual: poll text and instructions are localizable.
* Open data (anonymized): publish aggregates and participation stats without personal data.

### End-to-End Flows (user stories)

**Poll-Master Flow**

1. Define question, options, dates, eligibility.
2. Publish → public fingerprint recorded.
3. Share link with constituents.
4. Monitor turnout during the window.
5. Close poll → publish final tally + proof bundle → public closing record.
6. Download an audit packet for press/NGOs.

**Citizen Flow (with reuse)**

1. Open poll → “Check eligibility.”
2. Reuse existing confirmations (refresh only missing/expired).
3. Receive **poll-scoped pass** → see “Eligible until poll closes.”
4. Cast vote and receive a receipt pointing to public records (not the vote choice).

**Observer Flow**

1. Visit public poll page → review configuration and timestamps.
2. Download proof bundle.
3. Verify tally against public records and eligibility enforcement.

### Data Visibility Policy

* **Public:** poll text, options, time window, eligibility description, fingerprints of poll state, final tally/turnout, verification artifacts.
* **Private to voter:** ballot choice; personal details used to obtain confirmations.
* **Hidden from everyone (including Poll-Master and platform):** raw identity data, exact addresses, birthdates, any link between a person and their vote, any cross-poll linkage.

### Minimal Conceptual Data Model

* **Poll:** ID, text, options, time window, eligibility policy, immutable fingerprints (creation/closing).
* **Eligibility confirmations (citizen-held):** uniqueness/age/residency with expirations.
* **Poll-scoped pass:** single-use, poll-specific permission derived from valid confirmations.
* **Ballot:** private vote package that can be tallied and audited without revealing identity.
* **Tally:** totals per option plus proof they derive only from valid ballots.
* **Audit packet:** artifacts enabling independent verification.

### Hackathon Build Plan (time-boxed outcomes)

**Phase 1 (0–6h): Core UX**

* Poll creation, preview, publish (record creation/opening fingerprints).
* Public poll page with live turnout.
* Ballot page with eligibility gate and vote confirmation.

**Phase 2 (6–14h): Integrity, Privacy, Reuse**

* Enforce one-vote via **poll-scoped pass**.
* Cache per-attribute confirmations with expirations; enable one-tap reuse.
* Private ballot submission; local tallying logic.
* Record closing fingerprint; publish final tally.

**Phase 3 (14–22h): Auditability & Polish**

* Public audit page with links to public records.
* Downloadable proof bundle; simple verifier (web or CLI concept).
* Accessibility checks; add one additional language.
* Admin overview dashboard.

**Phase 4 (22–24h): Demo & Safeguards**

* Seed one citywide demo poll with test voters.
* Add basic rate limits and abuse detection.
* Finalize explanations/tooltips: what’s public, how privacy works, how reuse works.

### Justification (succinct)

* **Tamper-evident:** Public fingerprints make edits detectable.
* **Shared trust:** Anyone can verify outcomes independent of our servers.
* **Privacy + eligibility:** Only necessary facts are proven; identities remain private.
* **Reusable without re-verification:** Citizens reuse confirmations with a single approval; each poll still remains unlinkable.

### Near-Term Roadmap (post-hackathon)

* Privacy-safe district breakdowns and weighted tallies.
* Observer tools for batch verification and archiving.
* Civic integrations (records export, accessibility audits, multilingual templates).
* Recovery/portability for confirmations across devices.
* Policy controls for officials (freshness requirements, grace periods, stricter eligibility).

**Output expectations:** Provide wireframe notes, user copy (plain English), acceptance criteria per feature, and a demo script aligned to the phases above—without naming specific blockchains or technologies.


## Addendum: Location-Based Eligibility

In OpenPoll, eligibility depends on the poll’s geographic restriction (state, city, district, custom boundary). The poll defines a location range, and the citizen must share location to participate. Implement this in plain English terms—no technology names—focusing on privacy, auditability, and hackathon feasibility.

### Goals

*   Enforce region-scoped eligibility based on a poll’s boundary.
*   Preserve privacy by avoiding storage or exposure of raw coordinates.
*   Keep UX low-friction (one-tap consent, quick result), with strong spoof-resistance.
*   Maintain independent verifiability that only in-region voters received a valid pass.

### Poll configuration (what the Poll-Master sets)

*   **Boundary:** one of: state, city, district, or a custom polygon.
*   **Eligibility rule:** “Must be physically within this boundary at time of voting” (presence-based), or “Must reside within this boundary” (residency-based), or both.
*   **Freshness:** whether the check must be live at vote time (presence) and/or an attested residency valid for a period (e.g., months).

### Eligibility Check Flow (Two-Step, Privacy-Preserving)

Use a two-step check with one-tap reuse:

1.  **Presence check (live location)** — prove the user is currently inside the poll’s boundary, without sending raw coordinates to your server.
2.  **Uniqueness check (lightweight)** — prevent obvious duplicates per poll (e.g., single device + one phone code).

Issue a short-lived, poll-scoped pass after these checks. The pass is what your vote endpoint accepts—not the user’s identity or location.

#### Step 1 — Presence (live location) that doesn’t leak coordinates

**Goal:** confirm “inside the boundary now” without storing or transmitting exact location.

**How to do it**

*   Ask the user to share location for this poll only.
*   Do the boundary check on-device (is point inside polygon?).
*   If inside, create a yes/no result plus a small, signed token that says:
    *   “Checked at time T”
    *   “Inside boundary for Poll X”
    *   “Valid for N minutes (and not after poll close)”
*   Send only the token to your backend; never send coordinates. Discard the point after minting the token.

**Anti-spoof basics (lightweight)**

*   Detect “mock location/emulator” flags and require a quick re-check.
*   Optionally compare coarse network location to the same region as a sanity check (don’t block solely on IP).
*   Use a tiny border tolerance so GPS jitter near edges doesn’t frustrate real users.

**What you log**

*   Poll ID, time the token was issued, and a non-identifying token ID.
*   No coordinates, no addresses.

#### Step 2 — Uniqueness (one person per poll) without collecting PII

**Goal:** stop easy double-voting, avoid building a user dossier.

**Good-enough (fastest)**

*   **Device-bound pass:** tie the poll pass to the device/browser (e.g., a stored, rotating device token).
*   **One SMS or email code per poll:** send a one-time code; mark that number/address as “used for this poll.” (Delete it after the poll closes or hash it immediately so you can only detect duplicates, not read the value later.)
*   **Rate limits:** cap attempts per device/network.

**Better (still simple)**

*   Let users reuse a “real-person” confirmation across polls (e.g., they verify once by phone; you store only a salted hash). For each new poll, derive a new, unlinkable per-poll tag from that hash so participation can’t be correlated across polls.

#### Putting it together — the poll-scoped pass

After Steps 1 and 2 succeed:

*   Issue a poll-scoped pass (short-lived).
*   Pass contains: poll ID, expiry, “presence=passed”, “uniqueness=passed”, and a single-use marker to enforce one vote.
*   Store only the pass record server-side (no location, no personal data).
*   The voting endpoint accepts exactly one valid pass per poll.

### Reuse without re-verifying everything

*   Presence must be re-checked per poll (it’s about now).
*   Uniqueness basis (e.g., phone) can be reused: user hits “Use my existing confirmation,” you mint a fresh poll-scoped pass from it.
*   This keeps friction low and still blocks duplicate voting.

### What’s public vs. private (for credibility)

*   **Public:** poll boundary description, timestamps of open/close, aggregate turnout, final tally, and proof that each counted vote had a valid poll pass.
*   **Private:** user’s vote choice, raw location, phone/email.
*   **Not stored:** coordinates, addresses, birthdates, identity documents.

### Data handling policy (conceptual)

*   **On-device first:** Perform boundary containment checks locally; send back only a binary result + pass (no coordinates).
*   **Ephemeral:** Presence data is used once to mint a pass, then discarded.
*   **Separation of concerns:** Presence (momentary) and residency (longer-lived) are separate facts; only the minimum required fact is requested.
*   **Poll-scoped unlinkability:** Each poll issues a new pass so participation cannot be correlated across polls.

### Hackathon-feasible scope

**Presence check MVP:**

*   Ask for one-time location permission for the current poll.
*   Do a local boundary check and mint a poll-scoped pass if inside.
*   Store only the pass and a non-identifying audit marker for that ballot.

**Residency confirmation MVP (optional):**

*   Provide a simple flow to acquire a residency confirmation (valid for months) that the user controls.
*   Reuse it for future polls; refresh only when expired or when stricter freshness is required.

### Edge cases & fallbacks

*   **No location access granted:** Offer a residency-only route if the poll permits it; otherwise explain that live presence is required.
*   **Borderline geofences:** Provide a “recheck” and a short grace radius; if still ambiguous, suggest moving slightly inside the boundary.
*   **Device spoof flags:** Prompt for secondary confirmation (e.g., a brief wait and recheck).
*   **Low connectivity:** Cache the poll’s boundary and allow offline check with delayed submission, time-boxed to prevent abuse.

### Copy you can use (plain, friendly)

*   **Consent:** “To vote in this {City/State} poll, we’ll briefly check if you’re inside the boundary. Your exact location isn’t stored or shared.”
*   **Success:** “Eligibility confirmed for {Place}. You’re eligible until {close time}.”
*   **Duplicate attempt:** “It looks like you’ve already voted in this poll.”
*   **Outside boundary:** “We couldn’t confirm you’re within {Place}. Try again from inside the boundary.”

### Acceptance criteria (simple, testable)

*   A user inside the boundary gets a pass in ≤10 seconds.
*   A user outside the boundary is rejected consistently.
*   The system accepts one vote per pass; additional attempts fail.
*   Server retains no raw coordinates and no reusable personal identifiers.
*   You can show an auditor: list of anonymized passes used in the tally, each tied to “presence passed” at a plausible time, with no duplicates.