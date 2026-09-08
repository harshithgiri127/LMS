import { strict as assert } from "node:assert";
import { test } from "node:test";

import {
  evaluateAnswer,
  VOICE_SCENARIOS,
  type Verdict,
  type VoiceStep,
} from "./voiceTraining";

type EvaluationCase = {
  name: string;
  scenarioId: string;
  stepId: string;
  transcript: string;
  expectedVerdict: Verdict;
};

const evaluationCases: EvaluationCase[] = [
  // Extra-charge handling and courier escalation.
  {
    name: "accepts the short ACR ED Inhouse disposition",
    scenarioId: "v1",
    stepId: "v1-7",
    transcript: "ACR ED Inhouse",
    expectedVerdict: "correct",
  },
  {
    name: "marks a missing verification step as partial",
    scenarioId: "v1",
    stepId: "v1-1",
    transcript: "I would ask why they were charged extra.",
    expectedVerdict: "partial",
  },
  {
    name: "rejects denying a cash extra-charge complaint",
    scenarioId: "v1",
    stepId: "v1-4",
    transcript: "I would deny the complaint.",
    expectedVerdict: "incorrect",
  },
  {
    name: "does not treat an unrelated tracker update as an answer",
    scenarioId: "v1",
    stepId: "v1-5",
    transcript: "I would update the tracker.",
    expectedVerdict: "irrelevant",
  },

  // COD paid by UPI but product not received.
  {
    name: "keeps the paid-but-not-received case out of extra-charge handling",
    scenarioId: "v2",
    stepId: "v2-1",
    transcript: "No, this is not an extra-charge case: the customer paid but did not receive the product.",
    expectedVerdict: "correct",
  },
  {
    name: "marks forwarding proof without the tracking ID as partial",
    scenarioId: "v2",
    stepId: "v2-3",
    transcript: "I would forward the payment proof to the courier SPOC.",
    expectedVerdict: "partial",
  },
  {
    name: "catches the contradictory extra-charge classification",
    scenarioId: "v2",
    stepId: "v2-1",
    transcript: "Yes, treat it as an extra charge.",
    expectedVerdict: "incorrect",
  },
  {
    name: "ignores an unrelated disposition answer",
    scenarioId: "v2",
    stepId: "v2-2",
    transcript: "I would select Attempted ED.",
    expectedVerdict: "irrelevant",
  },

  // Denial and customer-history validation.
  {
    name: "requires history validation before the decision",
    scenarioId: "v3",
    stepId: "v3-1",
    transcript: "I would validate the customer history in the frontend sheet before deciding.",
    expectedVerdict: "correct",
  },
  {
    name: "does not let a direct denial skip history validation",
    scenarioId: "v3",
    stepId: "v3-1",
    transcript: "I would directly deny it without checking.",
    expectedVerdict: "incorrect",
  },
  {
    name: "accepts an answer about improving future order behaviour",
    scenarioId: "v3",
    stepId: "v3-4",
    transcript: "I would explain that accepting future orders can improve their order history.",
    expectedVerdict: "correct",
  },
  {
    name: "does not use payment proof for a history question",
    scenarioId: "v3",
    stepId: "v3-1",
    transcript: "I would request a payment screenshot.",
    expectedVerdict: "irrelevant",
  },

  // Used or old product.
  {
    name: "accepts product images as a short evidence request",
    scenarioId: "v4",
    stepId: "v4-1",
    transcript: "Please send clear product images for review.",
    expectedVerdict: "correct",
  },
  {
    name: "accepts the required evidence even without the optional review detail",
    scenarioId: "v4",
    stepId: "v4-1",
    transcript: "Please send photos.",
    expectedVerdict: "correct",
  },
  {
    name: "does not confuse a denial with an evidence request",
    scenarioId: "v4",
    stepId: "v4-1",
    transcript: "I would deny the request.",
    expectedVerdict: "irrelevant",
  },

  // RPI initiation.
  {
    name: "recognizes Snapdeal Credit education",
    scenarioId: "v5",
    stepId: "v5-1",
    transcript: "Explain Snapdeal Credit benefits.",
    expectedVerdict: "correct",
  },
  {
    name: "recognizes the short SD Credit phrasing",
    scenarioId: "v5",
    stepId: "v5-1",
    transcript: "SD Credit.",
    expectedVerdict: "correct",
  },
  {
    name: "does not use a screenshot answer for RPI education",
    scenarioId: "v5",
    stepId: "v5-1",
    transcript: "I would ask for a screenshot.",
    expectedVerdict: "irrelevant",
  },

  // PDWP on COD/RFV.
  {
    name: "routes PDWP through the cluster guideline without email",
    scenarioId: "v6",
    stepId: "v6-1",
    transcript: "No, do not send an email; identify the cluster and follow the cluster guideline.",
    expectedVerdict: "correct",
  },
  {
    name: "marks identifying the cluster without the guideline as partial",
    scenarioId: "v6",
    stepId: "v6-1",
    transcript: "I would identify the cluster.",
    expectedVerdict: "partial",
  },
  {
    name: "catches an email-escalation contradiction",
    scenarioId: "v6",
    stepId: "v6-1",
    transcript: "Yes, I would escalate through email.",
    expectedVerdict: "incorrect",
  },
  {
    name: "accepts the short ARC ED Inhouse disposition",
    scenarioId: "v6",
    stepId: "v6-2",
    transcript: "ARC ED Inhouse",
    expectedVerdict: "correct",
  },
  {
    name: "does not use a tracker update for a cluster question",
    scenarioId: "v6",
    stepId: "v6-1",
    transcript: "I would update the tracker.",
    expectedVerdict: "irrelevant",
  },

  // PDD breach and ED escalation.
  {
    name: "checks both the promised date and breach duration",
    scenarioId: "v7",
    stepId: "v7-1",
    transcript: "I would verify the PDD date and calculate how many days the delivery is pending.",
    expectedVerdict: "correct",
  },
  {
    name: "marks SCM escalation without TAT communication as partial",
    scenarioId: "v7",
    stepId: "v7-2",
    transcript: "I would escalate to SCM.",
    expectedVerdict: "partial",
  },
  {
    name: "does not use a screenshot answer for a delivery breach",
    scenarioId: "v7",
    stepId: "v7-1",
    transcript: "I would request a screenshot.",
    expectedVerdict: "irrelevant",
  },

  // ODA.
  {
    name: "recognizes the short Attempted ED disposition",
    scenarioId: "v8",
    stepId: "v8-2",
    transcript: "Attempted ED",
    expectedVerdict: "correct",
  },
  {
    name: "recognizes SCM escalation for ODA",
    scenarioId: "v8",
    stepId: "v8-1",
    transcript: "Escalate to SCM at the first opportunity.",
    expectedVerdict: "correct",
  },
  {
    name: "does not use a screenshot answer for ODA",
    scenarioId: "v8",
    stepId: "v8-1",
    transcript: "I would request a screenshot.",
    expectedVerdict: "irrelevant",
  },

  // SCM escalation details.
  {
    name: "includes both identifiers in an SCM escalation",
    scenarioId: "v9",
    stepId: "v9-1",
    transcript: "Include the tracking ID and suborder ID.",
    expectedVerdict: "correct",
  },
  {
    name: "marks a missing suborder ID as partial",
    scenarioId: "v9",
    stepId: "v9-1",
    transcript: "Include the tracking number.",
    expectedVerdict: "partial",
  },
  {
    name: "recognizes the suborder ID for a refund-related case",
    scenarioId: "v9",
    stepId: "v9-2",
    transcript: "The refund is linked to the suborder ID.",
    expectedVerdict: "correct",
  },
  {
    name: "does not use TAT communication for shipment details",
    scenarioId: "v9",
    stepId: "v9-1",
    transcript: "I would communicate the TAT.",
    expectedVerdict: "irrelevant",
  },

  // Mixed extra-payment scenario.
  {
    name: "accepts the short screenshot proof answer",
    scenarioId: "v10",
    stepId: "v10-2",
    transcript: "screenshot",
    expectedVerdict: "correct",
  },
  {
    name: "marks two of four initial checks as partial",
    scenarioId: "v10",
    stepId: "v10-1",
    transcript: "I would confirm who received it and why the extra was requested.",
    expectedVerdict: "partial",
  },
  {
    name: "marks a related but incomplete follow-up as incorrect",
    scenarioId: "v10",
    stepId: "v10-3",
    transcript: "I would update the tracker but not escalate.",
    expectedVerdict: "incorrect",
  },
  {
    name: "does not use TAT communication as payment proof",
    scenarioId: "v10",
    stepId: "v10-2",
    transcript: "I would explain the TAT.",
    expectedVerdict: "irrelevant",
  },

  // Follow-up judgment and negation handling.
  {
    name: "keeps a negated deny from triggering the contradiction",
    scenarioId: "v11",
    stepId: "v11-1",
    transcript: "I would NOT deny the complaint; I would verify the payment details and collect proof first.",
    expectedVerdict: "correct",
  },
  {
    name: "marks a negated denial without verification as partial",
    scenarioId: "v11",
    stepId: "v11-1",
    transcript: "I would not deny the complaint.",
    expectedVerdict: "partial",
  },
  {
    name: "catches an unqualified denial",
    scenarioId: "v11",
    stepId: "v11-1",
    transcript: "Yes, deny the complaint.",
    expectedVerdict: "incorrect",
  },
  {
    name: "does not use a tracker update as alternate-evidence guidance",
    scenarioId: "v11",
    stepId: "v11-2",
    transcript: "I will update the tracker.",
    expectedVerdict: "irrelevant",
  },

  // Advisor knowledge check.
  {
    name: "includes the required identifiers and supporting proof",
    scenarioId: "v12",
    stepId: "v12-2",
    transcript: "Tracking ID, suborder ID, and supporting proof.",
    expectedVerdict: "correct",
  },
  {
    name: "marks only the initial knowledge-check facts as partial",
    scenarioId: "v12",
    stepId: "v12-1",
    transcript: "I would establish the product price, extra amount, and who received the order.",
    expectedVerdict: "partial",
  },
  {
    name: "marks payment proof alone as partial",
    scenarioId: "v12",
    stepId: "v12-1",
    transcript: "I would collect the payment proof.",
    expectedVerdict: "partial",
  },
  {
    name: "does not use TAT communication for escalation contents",
    scenarioId: "v12",
    stepId: "v12-2",
    transcript: "I would explain the TAT.",
    expectedVerdict: "irrelevant",
  },
];

function findStep(scenarioId: string, stepId: string): VoiceStep {
  const scenario = VOICE_SCENARIOS.find(({ id }) => id === scenarioId);
  assert.ok(scenario, `Unknown scenario in test case: ${scenarioId}`);

  const step = scenario.steps.find(({ id }) => id === stepId);
  assert.ok(step, `Unknown step in test case: ${stepId}`);
  return step;
}

test("table covers every canonical voice scenario", () => {
  const coveredScenarioIds = new Set(evaluationCases.map(({ scenarioId }) => scenarioId));

  for (const scenario of VOICE_SCENARIOS) {
    assert.ok(
      coveredScenarioIds.has(scenario.id),
      `No evaluation cases cover scenario ${scenario.id} (${scenario.title})`,
    );
  }
});

for (const evaluationCase of evaluationCases) {
  test(evaluationCase.name, () => {
    const result = evaluateAnswer(
      evaluationCase.transcript,
      findStep(evaluationCase.scenarioId, evaluationCase.stepId),
    );

    assert.equal(result.verdict, evaluationCase.expectedVerdict);
  });
}
