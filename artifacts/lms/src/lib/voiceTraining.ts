// ─── Voice Coach training bank + intent-aware evaluator ───────────────────────
// Deterministic, instant (no API), concept/rubric based. Advisors can phrase
// answers naturally; we score by which process concepts they covered.

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ConceptGroup {
  /** Short trainer-facing label, e.g. "Ask who received the delivery" */
  label: string;
  /** Paraphrase stems. A group matches when ANY phrase matches the transcript.
   *  A phrase matches when all its significant words appear (order-free, fuzzy stems). */
  phrases: string[];
  /** Required concepts drive the verdict; optional ones only add praise. */
  required?: boolean;
}

export interface Contradiction {
  phrases: string[];
  /** What is wrong with saying this, and what to do instead */
  message: string;
}

export interface VoiceStep {
  id: string;
  /** Situation line spoken/shown as "customer/scenario" context */
  customerLine: string;
  /** The trainer's question */
  question: string;
  /** Model answer, used in corrections */
  expectedAnswer: string;
  concepts: ConceptGroup[];
  contradictions?: Contradiction[];
  /** One-line improvement tip appended to feedback */
  coachTip?: string;
}

export interface VoiceScenario {
  id: string;
  title: string;
  category: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  intro: string;
  steps: VoiceStep[];
}

export type Verdict = "correct" | "partial" | "incorrect" | "irrelevant";

export interface EvalResult {
  verdict: Verdict;
  /** Labels of required concepts the advisor covered */
  covered: string[];
  /** Labels of required concepts the advisor missed */
  missing: string[];
  /** Message from a matched contradiction (advisor said something wrong) */
  correction: string | null;
  expectedAnswer: string;
  coachTip: string | null;
  /** 1 for correct, 0.5 for partial, 0 otherwise */
  points: number;
  /** Short spoken + shown trainer feedback */
  spokenFeedback: string;
}

export interface VoicePracticeStepResult {
  stepId: string;
  question: string;
  transcript: string;
  verdict: Verdict;
  points: number;
  covered: string[];
  missing: string[];
  correction: string | null;
  expectedAnswer: string;
  coachTip: string | null;
}

// ── Matching helpers ──────────────────────────────────────────────────────────

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "was", "are", "will", "would",
  "should", "can", "could", "has", "have", "had", "you", "your", "who",
  "what", "when", "how", "why", "which", "them", "they", "their", "then",
  "there", "been", "being", "into", "from", "also", "all", "any", "our",
  "is", "it", "of", "to", "in", "an", "on", "at", "be", "do", "we", "he",
  "she", "my", "me", "so", "if", "or", "as", "by", "up", "its", "were",
  "did", "does", "just", "am", "a", "i",
]);

/** Negation markers — kept as first-class tokens so "not extra charge" ≠ "extra charge". */
const NEGATIONS = new Set([
  "not", "no", "never", "dont", "don", "wont", "won", "cant", "cannot",
  "without", "avoid", "shouldnt", "wouldnt", "isnt", "wasnt",
]);

/** Tokenize keeping order; keep negations and drop stop words / 1-letter noise. */
function normalize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0 && (NEGATIONS.has(w) || (w.length > 1 && !STOP_WORDS.has(w))));
}

/** Fuzzy word equality: exact, or one is a stem-prefix of the other (escalate/escalation, pay/payment). */
function wordMatches(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length >= 4 && b.startsWith(a)) return true;
  if (b.length >= 4 && a.startsWith(b)) return true;
  return false;
}

/**
 * Phrase matches when every significant word appears somewhere in the transcript.
 * Returns the transcript index of the earliest matched word, or -1 if no match.
 */
function phraseMatchIndex(transcriptWords: string[], phraseWords: string[]): number {
  if (phraseWords.length === 0) return -1;
  let earliest = Infinity;
  for (const pw of phraseWords) {
    const idx = transcriptWords.findIndex((tw) => wordMatches(tw, pw));
    if (idx === -1) return -1;
    if (idx < earliest) earliest = idx;
  }
  return earliest === Infinity ? -1 : earliest;
}

/** True when a negation token appears within `window` tokens before position `at`. */
function isNegatedAt(transcriptWords: string[], at: number, window = 3): boolean {
  for (let i = Math.max(0, at - window); i < at; i++) {
    if (NEGATIONS.has(transcriptWords[i])) return true;
  }
  return false;
}

/**
 * Matches a phrase against the transcript with negation awareness:
 * if the phrase itself contains no negation but the transcript negates the
 * matched span ("would NOT deny"), the match is rejected.
 */
function phraseMatches(transcriptWords: string[], phrase: string): boolean {
  const phraseWords = normalize(phrase);
  const at = phraseMatchIndex(transcriptWords, phraseWords);
  if (at === -1) return false;
  const phraseHasNegation = phraseWords.some((w) => NEGATIONS.has(w));
  if (!phraseHasNegation && isNegatedAt(transcriptWords, at)) return false;
  return true;
}

function groupMatches(transcriptWords: string[], group: ConceptGroup): boolean {
  return group.phrases.some((p) => phraseMatches(transcriptWords, p));
}

// ── Evaluator ─────────────────────────────────────────────────────────────────

export function evaluateAnswer(transcript: string, step: VoiceStep): EvalResult {
  const words = normalize(transcript);
  const required = step.concepts.filter((c) => c.required !== false);
  const optional = step.concepts.filter((c) => c.required === false);

  const base = {
    expectedAnswer: step.expectedAnswer,
    coachTip: step.coachTip ?? null,
  };

  // Nothing usable was said ("ARC", "screenshot" etc. are valid short answers)
  if (words.length < 1) {
    return {
      ...base,
      verdict: "irrelevant",
      covered: [],
      missing: required.map((c) => c.label),
      correction: null,
      points: 0,
      spokenFeedback: `I couldn't catch a full answer. The expected process is: ${step.expectedAnswer}`,
    };
  }

  // Contradiction check first — wrong process beats partial coverage
  const hitContradiction = (step.contradictions ?? []).find((c) =>
    c.phrases.some((p) => phraseMatches(words, p)),
  );

  const covered = required.filter((c) => groupMatches(words, c)).map((c) => c.label);
  const missing = required.filter((c) => !groupMatches(words, c)).map((c) => c.label);
  const optionalHits = optional.filter((c) => groupMatches(words, c)).map((c) => c.label);
  const allCovered = [...covered, ...optionalHits];

  if (hitContradiction) {
    const goodPart = covered.length > 0 ? `You were right about ${covered.join(" and ")}. But — ` : "";
    return {
      ...base,
      verdict: "incorrect",
      covered,
      missing,
      correction: hitContradiction.message,
      points: 0,
      spokenFeedback: `${goodPart}${hitContradiction.message} The correct process is: ${step.expectedAnswer}`,
    };
  }

  const ratio = required.length === 0 ? 1 : covered.length / required.length;

  if (ratio >= 0.7) {
    const extra = missing.length > 0 ? ` One more thing to remember: ${missing.join(", ")}.` : "";
    return {
      ...base,
      verdict: "correct",
      covered: allCovered,
      missing,
      correction: null,
      points: 1,
      spokenFeedback: `Well done — you covered ${covered.join(", ")}.${extra}${step.coachTip ? ` Tip: ${step.coachTip}` : ""}`,
    };
  }

  if (ratio >= 0.34) {
    return {
      ...base,
      verdict: "partial",
      covered: allCovered,
      missing,
      correction: null,
      points: 0.5,
      spokenFeedback: `Partially right. Good — you mentioned ${covered.join(", ")}. But you missed: ${missing.join(", ")}. The full process is: ${step.expectedAnswer}`,
    };
  }

  // Nothing relevant matched
  if (covered.length === 0 && optionalHits.length === 0) {
    return {
      ...base,
      verdict: "irrelevant",
      covered: [],
      missing,
      correction: null,
      points: 0,
      spokenFeedback: `That doesn't address the question. The expected process is: ${step.expectedAnswer}`,
    };
  }

  return {
    ...base,
    verdict: "incorrect",
    covered: allCovered,
    missing,
    correction: null,
    points: 0,
    spokenFeedback: `Not quite. You touched on ${covered.join(", ") || "a related point"}, but the key steps are missing: ${missing.join(", ")}. The correct process is: ${step.expectedAnswer}`,
  };
}

// ── Training bank (from Snapdeal ED trainer content) ──────────────────────────

export const VOICE_SCENARIOS: VoiceScenario[] = [
  {
    id: "v1",
    title: "Extra Amount Charged by Courier",
    category: "ED / Courier",
    difficulty: "Intermediate",
    intro: "A customer says the product price was ₹500 but they paid ₹600 to the courier. Walk through the full verification and escalation process.",
    steps: [
      {
        id: "v1-1",
        customerLine: "The product price was ₹500, but I paid ₹600 to the courier.",
        question: "What would you check first?",
        expectedAnswer: "Ask why the customer was charged extra, who accepted the delivery, and whether the customer or a family member received the product.",
        concepts: [
          { label: "ask why extra was charged", phrases: ["why charged extra", "why extra amount", "reason extra", "why more money", "why additional"] },
          { label: "check who received/accepted the delivery", phrases: ["who accepted", "who received", "who took delivery", "family member received", "who collect"] },
        ],
        coachTip: "Always establish the basic facts before touching dispositions or escalations.",
      },
      {
        id: "v1-2",
        customerLine: "I just paid what the delivery boy asked.",
        question: "What else would you verify regarding the product price?",
        expectedAnswer: "Confirm whether the customer was aware of the price mentioned on the packaging and whether they checked the amount before paying.",
        concepts: [
          { label: "price on the packaging", phrases: ["price on package", "price on packaging", "price mentioned package", "printed price", "price on the box", "mrp on package"] },
          { label: "whether customer checked before paying", phrases: ["checked before paying", "checked amount", "aware of price", "verify amount before", "before making payment"] },
        ],
      },
      {
        id: "v1-3",
        customerLine: "How does it matter how I paid?",
        question: "How would you verify the payment method?",
        expectedAnswer: "Ask whether payment was made in cash, through the QR code printed on the package, or a separate QR code or UPI number shared by the courier.",
        concepts: [
          { label: "cash payment", phrases: ["cash"] },
          { label: "QR code on the package", phrases: ["qr on package", "qr code printed", "package qr", "printed qr"] },
          { label: "separate QR/UPI shared by courier", phrases: ["separate qr", "separate upi", "courier shared", "delivery boy upi", "his own qr", "personal qr", "different qr"] },
        ],
        coachTip: "The payment channel decides the proof you must collect.",
      },
      {
        id: "v1-4",
        customerLine: "I paid the extra ₹100 in cash.",
        question: "What would you do if the extra amount was collected in cash?",
        expectedAnswer: "Escalate the complaint to the relevant team for further investigation.",
        concepts: [
          { label: "escalate for investigation", phrases: ["escalate", "raise to team", "forward to team", "investigation", "relevant team"] },
        ],
        contradictions: [
          { phrases: ["deny complaint", "reject complaint", "refuse complaint", "close the case", "nothing can be done"], message: "Don't deny or close a cash extra-charge complaint — it must be escalated for investigation." },
        ],
      },
      {
        id: "v1-5",
        customerLine: "I paid through UPI actually.",
        question: "What proof is required if the customer paid through UPI?",
        expectedAnswer: "The customer needs to provide the payment screenshot showing the extra amount paid.",
        concepts: [
          { label: "payment screenshot as proof", phrases: ["screenshot", "payment proof", "transaction proof", "upi proof"] },
        ],
      },
      {
        id: "v1-6",
        customerLine: "Okay, noting this down…",
        question: "What should be captured in the call log?",
        expectedAnswer: "The additional amount paid by the customer should be clearly mentioned in the call remarks.",
        concepts: [
          { label: "extra amount in call remarks", phrases: ["remarks", "call log", "call notes", "mention amount", "capture amount", "note the amount"] },
        ],
      },
      {
        id: "v1-7",
        customerLine: "I'll send the screenshot in some time.",
        question: "What disposition would you select while waiting for the payment proof?",
        expectedAnswer: "ACR ED Inhouse should be selected when images or supporting documents are requested.",
        concepts: [
          { label: "ACR ED Inhouse disposition", phrases: ["acr ed inhouse", "acr ed in house", "acr"] },
        ],
        contradictions: [
          { phrases: ["attempted ed", "closed", "pending with sd"], message: "While waiting for documents, the disposition is ACR ED Inhouse — not Attempted ED or Closed." },
        ],
        coachTip: "ACR = awaiting customer response; use it whenever you've requested images or documents.",
      },
      {
        id: "v1-8",
        customerLine: "Here's the screenshot you asked for.",
        question: "What disposition should be selected after receiving the screenshot?",
        expectedAnswer: "Attempted ED, and the case should be escalated to SCM under the courier-related escalation reason.",
        concepts: [
          { label: "Attempted ED disposition", phrases: ["attempted ed", "attempted"] },
          { label: "escalate to SCM (courier reason)", phrases: ["scm", "escalate courier", "courier escalation"] },
        ],
      },
      {
        id: "v1-9",
        customerLine: "Is that everything?",
        question: "What additional action is required after escalation?",
        expectedAnswer: "The required case details should be updated in the tracker for proper follow-up.",
        concepts: [
          { label: "update the tracker", phrases: ["tracker", "update tracker", "tracking sheet", "follow up sheet"] },
        ],
      },
    ],
  },
  {
    id: "v2",
    title: "COD Order — UPI Taken, Product Not Received",
    category: "ED / Courier",
    difficulty: "Intermediate",
    intro: "A COD customer was asked to pay by UPI, paid, but never received the product. Identify the correct classification and handling.",
    steps: [
      {
        id: "v2-1",
        customerLine: "I ordered COD, the courier asked me to pay by UPI. I paid, but I never got the product!",
        question: "Is this an extra-charge case?",
        expectedAnswer: "No — this should not be treated as a normal courier extra-charge complaint, because the customer paid for the order but did not receive the product.",
        concepts: [
          { label: "not an extra-charge case", phrases: ["no", "not extra charge", "not a normal", "different case", "not treated as extra"] },
          { label: "paid but product not received", phrases: ["paid but not received", "did not receive", "not delivered", "no product", "without product"] },
        ],
        contradictions: [
          { phrases: ["yes extra charge", "treat as extra", "same as extra"], message: "This is NOT an extra-charge case — the customer paid the full amount but got nothing." },
        ],
      },
      {
        id: "v2-2",
        customerLine: "What do you need from me?",
        question: "What is mandatory in this scenario?",
        expectedAnswer: "The customer must provide the UPI payment screenshot as proof of the transaction.",
        concepts: [
          { label: "UPI payment screenshot", phrases: ["screenshot", "payment proof", "upi proof", "transaction proof"] },
        ],
      },
      {
        id: "v2-3",
        customerLine: "Sent the screenshot!",
        question: "What would you do with the screenshot?",
        expectedAnswer: "Forward the payment proof to the courier SPOC along with the tracking ID for investigation.",
        concepts: [
          { label: "forward to courier SPOC", phrases: ["spoc", "courier spoc", "forward to courier"] },
          { label: "include tracking ID", phrases: ["tracking id", "tracking number", "awb"] },
        ],
      },
    ],
  },
  {
    id: "v3",
    title: "Denial / Customer History Cases",
    category: "ED / Policy",
    difficulty: "Advanced",
    intro: "A case looks like a denial case and the customer's history shows a 'D'. Handle history validation and communication correctly.",
    steps: [
      {
        id: "v3-1",
        customerLine: "(Case history shows a 'D' marker for this customer.)",
        question: "What should you check?",
        expectedAnswer: "Validate the customer's history using the frontend sheet before taking the final decision.",
        concepts: [
          { label: "validate history in frontend sheet", phrases: ["frontend sheet", "front end sheet", "validate history", "check history", "customer history"] },
        ],
        contradictions: [
          { phrases: ["directly deny", "deny immediately", "reject without"], message: "Never deny directly — first validate the history in the frontend sheet." },
        ],
      },
      {
        id: "v3-2",
        customerLine: "(The sheet shows NO customer-based exception.)",
        question: "What if the history shows no customer-based exception?",
        expectedAnswer: "The complaint should be denied as per the applicable guideline.",
        concepts: [
          { label: "deny per guideline", phrases: ["deny", "denied", "denial per guideline", "reject as per"] },
        ],
      },
      {
        id: "v3-3",
        customerLine: "(The sheet DOES show a customer-based exception.)",
        question: "What if the history shows a customer-based exception?",
        expectedAnswer: "Proceed with the complaint according to the applicable SOP instead of denying it.",
        concepts: [
          { label: "proceed per SOP (don't deny)", phrases: ["proceed", "continue with complaint", "follow sop", "as per sop", "process the complaint"] },
        ],
        contradictions: [
          { phrases: ["still deny", "deny anyway"], message: "With a customer-based exception, you must proceed per SOP — not deny." },
        ],
      },
      {
        id: "v3-4",
        customerLine: "Why does my account have issues?",
        question: "What should you communicate if the customer's history is marked D?",
        expectedAnswer: "Explain that improving future order behaviour — accepting orders and avoiding unnecessary returns — can help improve their order history.",
        concepts: [
          { label: "educate on improving order behaviour", phrases: ["improve behaviour", "improve history", "accept orders", "avoid returns", "future orders", "order behaviour"] },
        ],
        coachTip: "Frame it positively — guide the customer, don't blame them.",
      },
    ],
  },
  {
    id: "v4",
    title: "Used / Old Product Received",
    category: "ED / Returns",
    difficulty: "Beginner",
    intro: "The customer says the shoes they received are used and old.",
    steps: [
      {
        id: "v4-1",
        customerLine: "These shoes look used and old! I want a resolution.",
        question: "What evidence would you ask for?",
        expectedAnswer: "Request clear product images from the customer so the issue can be reviewed and validated.",
        concepts: [
          { label: "request clear product images", phrases: ["images", "photos", "pictures", "product image"] },
          { label: "for review/validation", phrases: ["review", "validate", "verify", "check the issue"], required: false },
        ],
      },
    ],
  },
  {
    id: "v5",
    title: "RPI Initiation",
    category: "ED / Returns",
    difficulty: "Beginner",
    intro: "You are initiating an RPI for the customer.",
    steps: [
      {
        id: "v5-1",
        customerLine: "Okay, so you're arranging the pickup?",
        question: "When you initiate RPI, is there anything additional you should educate the customer about?",
        expectedAnswer: "Yes — also explain the benefits of Snapdeal Credit to the customer where applicable.",
        concepts: [
          { label: "explain Snapdeal Credit benefits", phrases: ["snapdeal credit", "sd credit", "credit benefits"] },
        ],
        coachTip: "RPI calls are a natural moment to educate on Snapdeal Credit.",
      },
    ],
  },
  {
    id: "v6",
    title: "PDWP — COD + RFV",
    category: "ED / Refunds",
    difficulty: "Advanced",
    intro: "A customer reports a PDWP issue on a COD/RFV order. Route it correctly.",
    steps: [
      {
        id: "v6-1",
        customerLine: "I have a PDWP issue on my COD order paid partly with a voucher.",
        question: "Should you escalate it through email?",
        expectedAnswer: "No — identify the customer's cluster and take action according to the specific cluster guideline.",
        concepts: [
          { label: "no email escalation", phrases: ["no email", "not through email", "not by email", "no not email"] },
          { label: "identify cluster and follow cluster guideline", phrases: ["cluster", "cluster guideline"] },
        ],
        contradictions: [
          { phrases: ["yes escalate email", "send an email", "escalate through email"], message: "PDWP on COD/RFV is NOT escalated by email — use the cluster guideline." },
        ],
      },
      {
        id: "v6-2",
        customerLine: "(You're updating the case now.)",
        question: "What disposition should be selected?",
        expectedAnswer: "ARC ED Inhouse.",
        concepts: [
          { label: "ARC ED Inhouse disposition", phrases: ["arc ed inhouse", "arc ed in house", "arc"] },
        ],
      },
      {
        id: "v6-3",
        customerLine: "(The cluster guideline supports the refund.)",
        question: "What is the applicable action stage?",
        expectedAnswer: "The case should move to the Approve for Refund stage when the cluster guideline supports the refund.",
        concepts: [
          { label: "Approve for Refund stage", phrases: ["approve for refund", "approve refund", "refund stage"] },
        ],
      },
    ],
  },
  {
    id: "v7",
    title: "PDD Breached — ED Escalation",
    category: "ED / Delivery",
    difficulty: "Intermediate",
    intro: "A customer contacts the ED desk because their promised delivery date has been breached.",
    steps: [
      {
        id: "v7-1",
        customerLine: "My delivery date has passed and I still don't have my order!",
        question: "What would you check first?",
        expectedAnswer: "Verify the PDD date and calculate how long the delivery has been pending.",
        concepts: [
          { label: "verify the PDD date", phrases: ["pdd date", "promised date", "delivery date", "check pdd"] },
          { label: "calculate how long pending", phrases: ["how long pending", "days pending", "calculate delay", "how many days", "duration of breach"] },
        ],
      },
      {
        id: "v7-2",
        customerLine: "(The breach is 4 days — less than a week.)",
        question: "What if the PDD breach is less than one week?",
        expectedAnswer: "Escalate the case to the SCM team and communicate the applicable TAT to the customer.",
        concepts: [
          { label: "escalate to SCM", phrases: ["scm", "escalate scm"] },
          { label: "communicate the TAT", phrases: ["tat", "timeline", "turnaround"] },
        ],
      },
      {
        id: "v7-3",
        customerLine: "(Another case: breach is 10 days and the customer is irate.)",
        question: "What if the breach is more than one week?",
        expectedAnswer: "Still escalate to SCM — especially when the customer is following up or irate — and give the applicable TAT.",
        concepts: [
          { label: "escalate to SCM", phrases: ["scm", "escalate scm"] },
          { label: "share the applicable TAT", phrases: ["tat", "timeline", "turnaround"] },
        ],
      },
      {
        id: "v7-4",
        customerLine: "When will you tell me the timeline?",
        question: "When should you share the TAT?",
        expectedAnswer: "The TAT should be communicated to the customer as soon as the escalation is initiated.",
        concepts: [
          { label: "share TAT immediately on escalation", phrases: ["as soon as", "immediately", "right away", "when escalation initiated", "at the time of escalation"] },
        ],
      },
    ],
  },
  {
    id: "v8",
    title: "ODA — Out of Delivery Area",
    category: "ED / Delivery",
    difficulty: "Beginner",
    intro: "The order shows ODA (Out of Delivery Area).",
    steps: [
      {
        id: "v8-1",
        customerLine: "(Order status: ODA.)",
        question: "What action should ED take?",
        expectedAnswer: "Escalate the case to the relevant SCM team at the first opportunity.",
        concepts: [
          { label: "escalate to SCM at first opportunity", phrases: ["scm", "escalate"] },
        ],
      },
      {
        id: "v8-2",
        customerLine: "(You're closing out the interaction.)",
        question: "What disposition should be selected?",
        expectedAnswer: "Attempted ED.",
        concepts: [
          { label: "Attempted ED disposition", phrases: ["attempted ed", "attempted"] },
        ],
      },
    ],
  },
  {
    id: "v9",
    title: "Mandatory Details for SCM Escalation",
    category: "ED / Escalation",
    difficulty: "Beginner",
    intro: "You are escalating a case to the SCM team. Know exactly what must be included.",
    steps: [
      {
        id: "v9-1",
        customerLine: "(Drafting the SCM escalation.)",
        question: "Which order details must be included?",
        expectedAnswer: "The escalation must include the tracking ID and suborder ID so SCM can investigate the correct shipment.",
        concepts: [
          { label: "tracking ID", phrases: ["tracking id", "tracking number", "awb"] },
          { label: "suborder ID", phrases: ["suborder", "sub order"] },
        ],
      },
      {
        id: "v9-2",
        customerLine: "(This particular case is refund-related.)",
        question: "What is especially important when the issue is refund-related?",
        expectedAnswer: "The suborder ID must be included, because the refund action is linked to the specific suborder.",
        concepts: [
          { label: "suborder ID (refund is linked to it)", phrases: ["suborder", "sub order"] },
        ],
      },
    ],
  },
  {
    id: "v10",
    title: "Mixed Scenario — Extra Payment",
    category: "ED / Courier",
    difficulty: "Advanced",
    intro: "The customer says the product was ₹800, but the delivery person asked for ₹950 through UPI. Handle it end-to-end.",
    steps: [
      {
        id: "v10-1",
        customerLine: "The product was ₹800, but the delivery person asked me to pay ₹950 through UPI.",
        question: "What questions would you ask?",
        expectedAnswer: "Confirm who received the order, why the additional amount was requested, whether the customer checked the product price, and whether payment used the package QR or a separate QR/UPI shared by the courier.",
        concepts: [
          { label: "who received the order", phrases: ["who received", "who accepted", "who took delivery"] },
          { label: "why the extra was requested", phrases: ["why extra", "why additional", "reason for extra", "why more"] },
          { label: "whether price was checked", phrases: ["checked price", "product price", "price on package", "aware of price"] },
          { label: "package QR vs separate QR/UPI", phrases: ["package qr", "separate qr", "separate upi", "which qr", "courier shared"] },
        ],
        coachTip: "Cover all four checks — receiver, reason, price awareness, and payment channel.",
      },
      {
        id: "v10-2",
        customerLine: "What proof do you need?",
        question: "What proof would you request?",
        expectedAnswer: "Ask the customer to share the UPI transaction screenshot showing the payment amount.",
        concepts: [
          { label: "UPI transaction screenshot", phrases: ["screenshot", "transaction proof", "payment proof", "upi proof"] },
        ],
      },
      {
        id: "v10-3",
        customerLine: "Screenshot sent. Now what?",
        question: "After receiving the proof, what would you do?",
        expectedAnswer: "Update the call remarks with the extra amount, select the appropriate disposition, update the tracker, and escalate the courier issue to SCM with the required shipment details.",
        concepts: [
          { label: "update call remarks with amount", phrases: ["remarks", "call log", "call notes"] },
          { label: "select the right disposition", phrases: ["disposition"] },
          { label: "update the tracker", phrases: ["tracker"] },
          { label: "escalate to SCM with shipment details", phrases: ["scm", "escalate"] },
        ],
      },
    ],
  },
  {
    id: "v11",
    title: "Follow-Up Challenge",
    category: "ED / Judgment",
    difficulty: "Advanced",
    intro: "Tricky follow-up situations — think before you act.",
    steps: [
      {
        id: "v11-1",
        customerLine: "My family member received the order and paid the amount.",
        question: "Would you directly deny the complaint?",
        expectedAnswer: "No — first understand the payment details, verify the amount and payment method, and collect the required proof before deciding.",
        concepts: [
          { label: "don't deny directly", phrases: ["no", "not deny", "would not deny", "wouldn't deny", "first understand"] },
          { label: "verify amount/method and collect proof", phrases: ["verify", "payment details", "collect proof", "payment method", "check the amount"] },
        ],
        contradictions: [
          { phrases: ["yes deny", "deny the complaint", "reject it"], message: "Never deny just because a family member received it — verify the payment details first." },
        ],
      },
      {
        id: "v11-2",
        customerLine: "I don't have the UPI screenshot.",
        question: "What would you do?",
        expectedAnswer: "Explain that payment proof is required for validation, and guide the customer to provide whatever transaction evidence is available.",
        concepts: [
          { label: "explain proof is required", phrases: ["proof required", "proof is needed", "need the proof", "required for validation"] },
          { label: "guide to alternate evidence", phrases: ["guide", "available evidence", "transaction evidence", "bank statement", "any proof", "help them find"] },
        ],
      },
      {
        id: "v11-3",
        customerLine: "Okay — here's the screenshot.",
        question: "What information would you validate?",
        expectedAnswer: "Verify the transaction amount, payment method, transaction details, and whether the payment relates to the customer's order.",
        concepts: [
          { label: "transaction amount", phrases: ["amount"] },
          { label: "payment method", phrases: ["payment method", "payment mode", "how paid"] },
          { label: "relates to the order", phrases: ["relates to order", "matches order", "linked to order", "for this order", "belongs to the order"] },
        ],
      },
    ],
  },
  {
    id: "v12",
    title: "Advisor Knowledge Check",
    category: "ED / Assessment",
    difficulty: "Advanced",
    intro: "Final knowledge check on courier extra-charge handling and SCM escalations.",
    steps: [
      {
        id: "v12-1",
        customerLine: "(Knowledge check — courier charged an additional amount.)",
        question: "What are the key things you should establish before escalating?",
        expectedAnswer: "Establish the actual product price, extra amount collected, who received the order, payment mode, how the payment was requested, available payment proof, and the relevant order/shipment details.",
        concepts: [
          { label: "product price & extra amount", phrases: ["product price", "extra amount", "actual price", "amount collected"] },
          { label: "who received the order", phrases: ["who received", "who accepted"] },
          { label: "payment mode & how requested", phrases: ["payment mode", "payment method", "how payment", "how requested"] },
          { label: "payment proof", phrases: ["proof", "screenshot"] },
          { label: "order/shipment details", phrases: ["order details", "shipment details", "tracking", "suborder"] },
        ],
        coachTip: "A complete escalation is a fast escalation — gather everything up front.",
      },
      {
        id: "v12-2",
        customerLine: "(Final question.)",
        question: "What should every SCM escalation contain?",
        expectedAnswer: "At minimum: the tracking ID and suborder ID, along with the relevant issue details and supporting proof wherever required.",
        concepts: [
          { label: "tracking ID", phrases: ["tracking id", "tracking number", "awb"] },
          { label: "suborder ID", phrases: ["suborder", "sub order"] },
          { label: "issue details & proof", phrases: ["issue details", "supporting proof", "proof", "case details"], required: false },
        ],
      },
    ],
  },
];
