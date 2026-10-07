// Win-back knowledge-check questions, grouped in 12 sections of 10 questions each.
// After a Win-back video ends, the advisor gets 5 random questions drawn from the pool(s)
// mapped to that video (see WINBACK_VIDEO_SECTIONS). Any wrong answer sends them back to
// rewatch the video; the video counts as complete (and the next one unlocks) only after all 5
// are right.
//
// To change a question: edit it here. To change which sections a video uses: edit
// WINBACK_VIDEO_SECTIONS at the bottom.

export interface WinbackQuestion {
  id: number;
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

// [question, [A, B, C, D], correct letter]
type Row = [string, [string, string, string, string], "A" | "B" | "C" | "D"];

const SECTIONS: Record<number, { title: string; rows: Row[] }> = {
  1: {
    title: "Win-Back Purpose & Customer Mindset",
    rows: [
      ["What is the main purpose of a Win-Back call?", ["Resolve every complaint without support", "Understand why a customer stopped shopping and rebuild trust", "Secure an order before ending every call", "Complete a customer satisfaction survey only"], "B"],
      ["Which approach best fits the Win-Back advisor's role?", ["Listen first and offer a relevant next step", "Start with discounts before hearing the concern", "Read every line without adapting", "Treat every customer as an active complaint case"], "A"],
      ["A customer says, \"I called several times and nobody helped.\" What should the advisor focus on first?", ["Moving directly to today's sale", "Understanding the unresolved experience and acknowledging the customer's frustration", "Asking the customer to forget earlier calls", "Explaining how many calls the team handles"], "B"],
      ["Which behaviour most closely matches an Angry Venter?", ["Being friendly but distracted", "Giving very short, disengaged answers", "Discussing only product categories", "Speaking emotionally and wanting to be heard"], "D"],
      ["A customer calmly says, \"It's fine,\" but shows no interest after a bad experience. Which type best fits?", ["Angry Venter", "Skeptical Doubter", "Disappointed Quitter", "Warm but Distracted"], "C"],
      ["A customer challenges every assurance because of an earlier failure. Which type best fits?", ["Disappointed Quitter", "Skeptical Doubter", "Warm but Distracted", "Angry Venter"], "B"],
      ["A friendly customer now shops elsewhere out of habit. Which approach fits best?", ["Raise an unresolved refund escalation", "Treat their friendliness as a confirmed order", "Insist that they stop using the other platform", "Share a relevant reason to consider Snapdeal again"], "D"],
      ["Which outcome reflects the intended business value of customer reactivation?", ["Renewed shopping, loyalty and positive word of mouth", "More tickets closed regardless of customer experience", "Replacing all support interactions with sales calls", "More calls without documenting reasons"], "A"],
      ["Which mindset should replace \"Handle the complaint and close the ticket\"?", ["Keep the call short even if the issue is unclear", "Understand why the customer left and earn back trust", "Convince the customer that the earlier issue was minor", "Offer the same discount to everyone"], "B"],
      ["Which statement best describes a successful Win-Back conversation?", ["A complaint closed without checking what happened", "A sale achieved through repeated pressure", "A script completed without customer participation", "A warm conversation that respects the customer's needs and buying intent"], "D"],
    ],
  },
  2: {
    title: "Snapdeal Basics, App & Key Terms",
    rows: [
      ["How does the training explain Snapdeal's marketplace model?", ["Couriers own all products shown in the app", "Customers buy only from physical Snapdeal stores", "Snapdeal manufactures every listed item", "Sellers list products on a shared online marketplace"], "D"],
      ["Which app area helps a customer explore the range of product categories?", ["Call history", "Categories grid", "Order refund status", "Payment confirmation screen"], "B"],
      ["What does SUPC stand for?", ["Snapdeal User Purchase Category", "Snapdeal Unique Product Code", "Shipment Update Processing Code", "Seller Unified Payment Confirmation"], "B"],
      ["What does RTO indicate?", ["The item is out for delivery", "The package is returning to the seller", "The refund has reached the customer", "The return pickup is completed"], "B"],
      ["What does OFD stand for?", ["Order Fully Delivered", "Out for Delivery", "Online Fee Deducted", "Offer Final Discount"], "B"],
      ["Which status means delivery was not completed?", ["GMV", "PDP", "UD", "COD"], "C"],
      ["What does TAT refer to?", ["The customer's preferred payment method", "The total order value", "The seller's product rating", "The promised time for an action or resolution"], "D"],
      ["What does COD mean?", ["Customer Order Discount", "Courier Online Deposit", "Confirmation of Dispatch", "Cash on Delivery"], "D"],
      ["Where can a customer find a product's photos, price and description?", ["Escalation queue", "Advisor call log", "Product Description Page (PDP)", "Do Not Call list"], "C"],
      ["What does GMV stand for?", ["Gross Monthly Visits", "Guaranteed Merchandise Value", "Gross Merchandise Value", "General Marketplace Verification"], "C"],
    ],
  },
  3: {
    title: "Call Opening & Six-Step Flow",
    rows: [
      ["Which is the correct six-step Win-Back call flow?", ["State purpose → Close and confirm → Greet → Offer resolution → Probe → Open the door", "Greet and identify → Offer resolution → Close and confirm → State purpose → Probe → Open the door", "Offer resolution → Probe → Greet → Close → State purpose → Open the door", "Greet and identify → State purpose → Open the door → Probe and HEARD → Offer resolution → Close and confirm"], "D"],
      ["What should the advisor do at the start of the call?", ["Ask for an order before explaining the call", "Wait silently for the customer to ask who is calling", "Start by listing all ongoing discounts", "Introduce themselves warmly and personalise the greeting"], "D"],
      ["According to the call-flow guidance, when should the customer's name first be used?", ["Within the first 10 seconds", "Only after an escalation", "Only while closing", "After completing the offer pitch"], "A"],
      ["Kapture does not display the customer's name in time. How should the opening continue?", ["Remain silent until the name appears", "Guess a name from the mobile number", "Use Sir or Ma'am and continue naturally", "Restart the call after disconnecting"], "C"],
      ["The account name is a random word such as \"Delhi.\" What should the advisor do?", ["Use Sir or Ma'am rather than reading it as a personal name", "Address the customer as Delhi throughout", "Ask the customer to change the account name before continuing", "Skip the greeting and begin the sale pitch"], "A"],
      ["The intended customer is not available. What does the No Need playbook advise?", ["Do not ask the person to pass the call, provide an alternate number or arrange a callback for the intended customer", "Collect an alternate number from the person who answered", "Ask the person to pass the call immediately", "Ask the person to confirm a callback time for the intended customer"], "A"],
      ["Which opening best matches the playbook's natural style?", ["\"Neha ji, main Snapdeal se Riya baat kar rahi hoon...\"", "\"Please wait while I decide what to discuss.\"", "\"This call has been made from the side of Snapdeal.\"", "\"First tell me why you are not buying.\""], "A"],
      ["What should follow the greeting and identification in the six-step flow?", ["Offer resolution immediately", "Complete the final call outcome", "State the purpose of the call", "Close and confirm"], "C"],
      ["Which statement follows the documented opening-conduct rule?", ["Delay the opening until all offers are memorised", "Begin promptly without an unnecessary pause", "Use a long silence to get the customer's attention", "Avoid the customer's name throughout the call"], "B"],
      ["Before ending the call, which combination should the advisor check?", ["Only the greeting and closing completed", "Sale secured, competitor criticised and call duration reduced", "Call flow followed, concern handled, offers accurate and Kapture updated", "Only the customer's interest in discounts recorded"], "C"],
    ],
  },
  4: {
    title: "Probing & Root-Cause Discovery",
    rows: [
      ["Which question is open-ended?", ["\"Did the courier call you?\"", "\"Did you receive a delay message?\"", "\"What communication did you receive about the delay?\"", "\"Was the item late?\""], "C"],
      ["Which question is closed-ended?", ["\"Did you receive a delay notification?\"", "\"Tell me about the courier interaction.\"", "\"How did the delay affect you?\"", "\"What happened with the delivery?\""], "A"],
      ["What is the main benefit of an open-ended question during root-cause discovery?", ["It allows the customer to explain the experience in their own words", "It guarantees a one-word response", "It confirms an order immediately", "It avoids the need to listen to the customer"], "A"],
      ["A customer says, \"Delivery was a bit late.\" Which follow-up best explores what happened?", ["\"So there is no issue now?\"", "\"Would you like to hear every offer first?\"", "\"What happened with the delivery and the updates you received?\"", "\"You will order today, right?\""], "C"],
      ["When should an advisor stop probing?", ["When the root cause is clear and enough information exists for the next step", "Only when the customer disconnects", "Only after asking every prepared question", "As soon as the customer mentions any issue"], "A"],
      ["A customer says, \"I have already explained this.\" What is the best next step?", ["Repeat the same question more slowly", "Restart the full discovery process", "Ask unrelated shopping questions", "Acknowledge the information already shared and move toward a meaningful next step"], "D"],
      ["A customer says, \"There is no issue; I just do not need anything.\" What should the advisor avoid assuming?", ["That the customer has definitely switched to a competitor", "That the customer currently has no buying need", "That a gentle invitation may be appropriate", "That the customer's buying intent should be respected"], "A"],
      ["A customer mentions shopping on another platform. What should the advisor ask next?", ["\"Why are you using the wrong platform?\"", "\"What do you like most about shopping there?\"", "\"Can I mark your refund as unresolved?\"", "\"Will you delete that app now?\""], "B"],
      ["A customer says, \"The quality was not good.\" What should the advisor do before giving suggestions?", ["Immediately promise a return", "Ask what the exact quality concern was", "Assume every product in the category is defective", "Tell the customer to buy a more expensive item"], "B"],
      ["A customer says Snapdeal is expensive. Which probe is most useful?", ["\"Which products or category did you find expensive?\"", "\"Can you buy something before we discuss price?\"", "\"Should I reinstall the app for you?\"", "\"Why do you expect low prices?\""], "A"],
    ],
  },
  5: {
    title: "Applying the HEARD Model",
    rows: [
      ["What is the correct expansion of HEARD in the training?", ["Help, Escalate, Approve, Refund, Deliver", "Hear, Empathise, Apologise, Resolve, Diagnose", "Hold, Evaluate, Ask, Repeat, Document", "Hear, Explain, Argue, React, Disconnect"], "B"],
      ["What should the advisor do during the Hear step?", ["Challenge the customer's version of events", "Present a solution while the customer is speaking", "Let the customer finish without interruption", "Ask them to shorten the complaint immediately"], "C"],
      ["Which response best demonstrates active hearing?", ["\"Ji, main sun rahi hoon. Aap poora batayein.\"", "\"That happened long ago, so let us move on.\"", "\"I already know what happened.\"", "\"Let me stop you and explain the policy.\""], "A"],
      ["What is the purpose of the Empathise step?", ["Confirm that every customer claim is proven", "Promise compensation before checking eligibility", "Acknowledge how the experience made the customer feel", "Explain why the seller is not responsible"], "C"],
      ["Which line best expresses empathy?", ["\"Main samajh sakti hoon ki baar-baar follow-up karna kitna frustrating raha hoga.\"", "\"OK, but what do you want now?\"", "\"You should not be upset about this.\"", "\"Other customers have waited longer.\""], "A"],
      ["What should the advisor apologise for?", ["The customer's decision to complain", "The customer choosing a competitor", "Only issues where the advisor personally caused the problem", "The customer's disappointing experience"], "D"],
      ["Which apology should be avoided?", ["\"Sorry, but this is the seller's fault.\"", "\"Aapko hui pareshani ke liye maafi chahti hoon.\"", "\"I am sorry you had this experience.\"", "\"I am sorry you had to follow up repeatedly.\""], "A"],
      ["What makes the Resolve step useful?", ["A guarantee of a refund without verification", "A vague promise to look into it someday", "A specific and clear next action for the concern", "A request to place a fresh order first"], "C"],
      ["Which question best represents Diagnose?", ["\"If this issue is addressed, what would help you consider shopping with us again?\"", "\"Will you accept any product I suggest?\"", "\"How many apps are installed on your phone?\"", "\"Can we skip discussing your earlier issue?\""], "A"],
      ["Where should the advisor record what would help bring the customer back?", ["In Kapture", "Nowhere unless an order is placed", "Only in personal memory", "In an unrelated customer's ticket"], "A"],
    ],
  },
  6: {
    title: "Delivery, Product & Trust Concerns",
    rows: [
      ["Which is a pre-delivery concern in the training?", ["A refund pending after return", "An order delayed before receipt", "A non-returnable item complaint after receipt", "A wrong product received"], "B"],
      ["Which is a post-delivery concern in the training?", ["An order on its way back before receipt", "A defective product received by the customer", "A courier unable to complete delivery", "An order still awaiting delivery"], "B"],
      ["The order is marked delivered, but the customer says it was not received. What action is required?", ["Ask the customer to place a replacement order at their own cost", "Escalate the unresolved concern to ED", "Record only general feedback and close", "Treat the delivery status as proof that no issue exists"], "B"],
      ["A customer says the courier was rude. What should the advisor recognise?", ["That the product must be defective", "The customer's feeling of being disrespected", "That the customer only wants a discount", "That all future orders will fail"], "B"],
      ["Which suggestion is supported for a customer concerned about product quality?", ["Ignore other customers' experiences", "Choose only products with no reviews", "Assume a higher price guarantees suitable quality", "Review customer ratings and reviews before choosing a product"], "D"],
      ["A customer reports an unresolved fake-offer concern. What should the advisor do?", ["Dismiss the concern because the offer has ended", "Acknowledge it and escalate through the designated route", "Promise compensation without checking", "Investigate the suspected fraud independently"], "B"],
      ["The customer cannot use COD. Which guidance matches the conduct rules?", ["Guarantee COD will work after an app update", "Ask them to reinstall the app to unblock COD", "Guide toward prepaid payment with relevant sales and offers", "Tell them to create a new account to bypass the block"], "C"],
      ["A customer is temporarily out of station. What does the training advise?", ["Share relevant offers briefly and close without asking how long they will be away", "Ask for their full travel schedule", "Mark every order as undelivered", "Insist they change their saved address"], "A"],
      ["When is address-change guidance appropriate under the out-of-station rule?", ["Whenever the customer is travelling briefly", "When the customer has permanently shifted", "Only when the customer changes payment method", "Whenever the customer declines a sale"], "B"],
      ["What does the Call Me Now script guide the customer to do?", ["Reinstall the app to receive a refund", "Place another order to reopen a complaint", "Use the option under the placed order to request a callback", "Contact the seller on a personal number"], "C"],
    ],
  },
  7: {
    title: "No-Need & Competitor-Switch Conversations",
    rows: [
      ["A customer says, \"Abhi koi order ki need nahi hai.\" What is the best acknowledgement?", ["\"Ji, main samajh sakti hoon.\"", "\"You must buy something today.\"", "\"That means you had a delivery issue.\"", "\"Then I will raise an escalation.\""], "A"],
      ["What is the purpose of a soft nudge in a no-need conversation?", ["Secure an order regardless of current need", "Prove that the customer is wrong to wait", "Avoid learning their preferences", "Give the customer a reason to revisit without forcing an order"], "D"],
      ["Which question helps discover the shopping preference of a no-need customer?", ["\"Waise, filhaal shopping karte hain toh kahaan se karna prefer karte hain?\"", "\"Can I confirm that your refund is pending?\"", "\"How soon will you delete other apps?\"", "\"Why have you refused to buy today?\""], "A"],
      ["The customer says they receive offer notifications. What is the appropriate nudge?", ["Ask them to disable all notifications", "Invite them to open the app and explore when a relevant notification arrives", "Insist on a purchase during the call", "Mark an unresolved service complaint"], "B"],
      ["The customer says they do not receive offer notifications. What does the script suggest?", ["Invite them to visit the app and explore current offers", "Ask them to make a payment to enable notifications", "Promise a notification will arrive within a fixed time", "Tell them they cannot access sales"], "A"],
      ["Which close suits a customer with no current shopping need?", ["\"Your account will stop working if you do not shop.\"", "\"You are missing out, so buy immediately.\"", "\"I will keep calling until you order.\"", "\"Jab bhi shopping ka plan ho, Snapdeal par ek baar check kariyega. Thank you.\""], "D"],
      ["What is the right approach to a competitor-switch customer with no bad experience?", ["Ask them to stop using all competitors", "Find a relevant category or offer where Snapdeal can meet their need", "Assume there is a pending complaint", "Criticise their choice of platform"], "B"],
      ["Sneha shops for kurtis elsewhere because of price. What should the advisor focus on?", ["Unrelated home-appliance offers only", "A refund escalation without any refund issue", "An argument that the competitor is unreliable", "Relevant ethnic-wear value and a verified current offer"], "D"],
      ["Which behaviour should be avoided while discussing another platform?", ["Respecting the customer's preference", "Asking what the customer likes there", "Badmouthing the competitor", "Offering a relevant reason to revisit Snapdeal"], "C"],
      ["A customer says there was no bad experience and no current need. What is the correct response?", ["Classify the customer as dissatisfied automatically", "Respect the buying intent, offer a gentle invitation and close", "Continue probing until a complaint is found", "Promise an incentive without approval"], "B"],
    ],
  },
  8: {
    title: "Sales, Offers & Price Objections",
    rows: [
      ["Where should advisors check exact sale names, categories and dates?", ["An unrelated customer's ticket", "A competitor's checkout page", "A remembered offer from last month", "KM Portal sale events calendar"], "D"],
      ["When should advisors check the KM Portal for sale information?", ["Before the shift", "Only after a customer complains about a wrong offer", "Only after promising a discount", "Only at the end of the week"], "A"],
      ["Which app section is described as featuring latest trending styles?", ["Call history", "Refund status", "Account security", "Trends"], "D"],
      ["Which section offers daily deals across different products?", ["Deal of the Day", "Order cancellation history", "Do Not Call", "Escalation Desk"], "A"],
      ["Which offer statement is appropriate when the specific offer has been verified?", ["\"Every customer will get every discount.\"", "\"All products are at their lowest-ever price.\"", "\"Everything on the app is 80% off.\"", "\"Makeup products in this offer are available for under ₹399.\""], "D"],
      ["What should determine the offer shared with the customer?", ["The longest available sales script", "The advisor's favourite category alone", "Their interests and the verified offer details", "The first discount remembered from training"], "C"],
      ["The current sale does not match the customer's interest. What is the best approach?", ["End the call without acknowledging their interest", "Share relevant Deal of the Day or Trends options and suitable upcoming offers", "Claim the same sale applies to every category", "Insist the customer buy from the unrelated sale"], "B"],
      ["A customer says their preferred products are not in the sale. What does the playbook suggest?", ["Say no other offers are available", "Ask them to choose products they do not need", "Guide them to Deal of the Day for changing categories and offers", "Promise every preferred product will be discounted tomorrow"], "C"],
      ["After finding which category seems expensive, what should the advisor discuss?", ["An unverified discount invented for the call", "Only unrelated premium products", "Relevant sales, daily deals and applicable payment or delivery benefits", "A guarantee that every product is cheaper than competitors"], "C"],
      ["How should the advisor sound when sharing relevant sales and offers?", ["Forceful until the customer agrees", "Flat and uninterested", "Energetic and interested while remaining natural", "Hurried and difficult to follow"], "C"],
    ],
  },
  9: {
    title: "Escalation vs Feedback",
    rows: [
      ["Which situation needs escalation rather than only feedback?", ["A customer dislikes the memory of an already-resolved issue", "A refund was received after several follow-ups", "A refund is still not received", "A past delay is fully resolved"], "C"],
      ["A customer says, \"My refund came, but only after many calls.\" What should the advisor do if nothing remains pending?", ["Ask the customer to ignore the experience", "Promise a second refund", "Reopen an unresolved refund automatically", "Apologise for the experience and record feedback"], "D"],
      ["An active order remains undelivered. How should this be handled?", ["Record only historical feedback", "Mark the customer as having no issue", "Ask them to place the same order again first", "Escalate the pending concern"], "D"],
      ["A past order returned without a courier attempt, and no issue remains pending. How is it treated in the playbook?", ["Guarantee a fresh delivery of the closed order", "Treat it as a pending refund without checking", "Ask the customer to contact the courier privately", "Apologise and record feedback"], "D"],
      ["A wrong-product pickup is still pending despite an existing complaint. What should the advisor do?", ["Escalate the unresolved pickup concern", "Close because a complaint already exists", "Pitch a sale before noting the issue", "Record only a product preference"], "A"],
      ["The customer describes past wrong-product experiences but confirms no pending resolution. What is appropriate?", ["Transfer without understanding whether anything remains pending", "Assume an open pickup complaint exists", "Acknowledge the experience and capture feedback", "Promise a refund on every earlier order"], "C"],
      ["A previous ticket is closed, but the customer's concern still needs resolution. What determines the action?", ["The customer's shopping frequency alone", "Whether the advisor has already shared an offer", "The closed ticket status alone", "The fact that the concern remains unresolved"], "D"],
      ["What should the advisor do before transferring a live call to ED?", ["Explain the transfer and ask permission to place the call on hold", "Ask the customer to disconnect and call randomly", "Transfer without telling the customer", "Promise ED will approve every request"], "A"],
      ["ED is unavailable. Which action is supported without assuming a disputed callback timeline?", ["Promise immediate resolution without ED", "Explain the team is busy, arrange a callback and record a confirmed alternate number if provided", "End the call without an update", "Tell the customer that escalation is impossible"], "B"],
      ["Which information must not be promised without confirmation during escalation?", ["That the call is being routed to the appropriate team", "That the advisor has heard the customer's concern", "A specific refund amount", "That the concern will be documented"], "C"],
    ],
  },
  10: {
    title: "Kapture & Documentation",
    rows: [
      ["What is Kapture used for in the Win-Back process?", ["Manufacturing products", "Setting every seller's prices", "Replacing the customer's banking app", "Viewing customer information and documenting calls and actions"], "D"],
      ["Which details can be used to search for a customer in Kapture?", ["Mobile number or order ID", "Advisor's shift timing only", "Favourite colour only", "Competitor app name only"], "A"],
      ["Which information can an advisor review in Kapture?", ["Every private message on the customer's phone", "The customer's bank password", "Every competitor's internal records", "Customer profile, purchase history and last-order details"], "D"],
      ["When should call tagging be completed according to the training?", ["Only if the customer orders", "Only after a supervisor asks", "At the end of the month", "Before closing the call"], "D"],
      ["Which is a mandatory item to capture in Kapture?", ["A guess about the customer's salary", "The primary reason the customer stopped shopping", "The advisor's personal opinion of the customer", "A made-up reason when the customer has none"], "B"],
      ["For a pending resolution, which additional details should be recorded when shared?", ["Relevant order details", "The advisor's personal shopping history", "A competitor's advertising slogan", "Unrelated family details"], "A"],
      ["Which sentiment categories are listed in the training?", ["Prepaid, COD and Refunded", "Open, Pending and Closed", "Positive, Neutral and Negative", "High, Medium and Low price"], "C"],
      ["Which field records what happened as a result of the call?", ["Call Outcome", "App icon", "Product colour", "Courier logo"], "A"],
      ["Why does accurate root-cause tagging matter?", ["It replaces all escalation action", "It helps identify why customers leave and supports follow-up and business decisions", "It removes the need to listen to calls", "It guarantees every customer will return"], "B"],
      ["After a live call is escalated, what should the advisor document?", ["Nothing because ED will know the full history automatically", "Only the sale discussed earlier", "That the call was escalated to ED, with the concern and action recorded", "Only that the customer answered"], "C"],
    ],
  },
  11: {
    title: "Tone, Difficult Calls & Customer Availability",
    rows: [
      ["What speaking pace does the training recommend?", ["Very slow regardless of the customer", "As fast as possible", "A fixed pace even when the customer cannot follow", "A moderate pace adapted to the customer"], "D"],
      ["Which behaviour demonstrates active listening?", ["Reading the next offer over the customer", "Repeating \"actually\" in every sentence", "Using brief natural cues such as \"Haan ji\" while listening", "Remaining disengaged throughout"], "C"],
      ["An angry customer is still explaining the experience. What should the advisor do first?", ["Let them finish and acknowledge the frustration", "Start with a discount announcement", "Interrupt to defend Snapdeal", "Raise their own voice"], "A"],
      ["Personal abuse continues after the prescribed disclaimer. What does the training advise?", ["Respond with personal remarks", "Politely discontinue the call and log the incident", "Argue until the customer apologises", "Continue indefinitely without documenting it"], "B"],
      ["A quiet customer gives minimal replies. Which approach can help them engage?", ["Treat silence as proof of satisfaction", "Read a long offer list without pausing", "Start with a simple question and a relevant point of connection", "Tell them they must sound more interested"], "C"],
      ["The customer says they are in hospital. What should the advisor do?", ["Insist on an order to cheer them up", "Ask for medical details before ending", "Continue the complete offer script", "Avoid the sales pitch and wish them a speedy recovery"], "D"],
      ["The customer is driving and says it is not a suitable time to talk. What should the advisor do?", ["Arrange a callback rather than continue the pitch", "Keep probing the earlier complaint", "Ask them to open the app while driving", "Continue because the call will be brief"], "A"],
      ["The customer says they are busy with work and asks for a later call. What should the advisor do?", ["Insist that they listen to all offers first", "Call back repeatedly immediately", "Agree a suitable callback time and record it", "Mark them as permanently uninterested without asking"], "C"],
      ["A language barrier arises. What should the advisor check first under the training guidance?", ["Whether the customer can place an order silently", "Whether the customer is comfortable continuing in English", "Whether the customer will listen without understanding", "Whether a discount will remove the language barrier"], "B"],
      ["The customer cannot continue in English and the required language is unavailable. What should the advisor do?", ["Continue in English regardless", "Apologise, explain the language limitation and close politely", "Promise an unsupported language callback", "Pretend to understand the customer's language"], "B"],
    ],
  },
  12: {
    title: "Voicemail, Closing & Applied Scenarios",
    rows: [
      ["Which content belongs in a Win-Back voicemail?", ["A promise that every item has the same discount", "A request for a banking password", "A brief Snapdeal introduction, relevant verified offer and invitation to explore the app", "A detailed unresolved complaint history"], "C"],
      ["What should replace [Sale Name] and [Date] in the voicemail script?", ["The verified sale name and applicable end date", "The customer's birthday", "The date of the customer's last complaint", "Any sale the advisor remembers"], "A"],
      ["Which voicemail invitation matches the concise playbook example?", ["Share payment details by voicemail", "Call the advisor's personal number for discounts", "Place an order immediately or lose the account", "Open the Snapdeal app to explore preferred products and Deal of the Day offers"], "D"],
      ["The customer still does not respond after one attempt to get a response. What should the advisor do?", ["Mark an order as confirmed", "Keep the line open indefinitely", "Use the release line and end the call politely", "Give repeated multiple-call disclaimers"], "C"],
      ["Which line suits a call where the customer is not responding?", ["\"I will assume you agree to buy.\"", "\"I cannot end this call until you answer.\"", "\"Your silence means the issue is resolved.\"", "\"Aapki taraf se response na aane ke karan is call ko release kiya ja raha hai... Thank you.\""], "D"],
      ["Which closing fits a positive conversation?", ["\"You must order before I close.\"", "\"Thank you, aapse baat karke achha laga.\"", "\"I will mark you as dissatisfied because you did not order.\"", "\"You have wasted the offer.\""], "B"],
      ["Priya has waited three weeks for a refund and now shops elsewhere. What should be prioritised?", ["Explain that competitor shopping caused the delay", "Confirm the pending refund, show empathy and escalate", "Ask her to place a new order before discussing the refund", "Close the issue because it is old"], "B"],
      ["Rakesh says \"Chhodo yaar\" about a wrong-size item and an unfulfilled replacement. What is appropriate?", ["Record a no-need outcome without checking the concern", "Accept \"it's fine\" as proof of resolution", "Recognise disengagement, acknowledge the concern and escalate the pending replacement", "Guarantee a size fit for any new product"], "C"],
      ["Vikram believes an unresolved offer issue was fraudulent. Which response is best?", ["Offer a random discount to avoid recording the issue", "Investigate the fraud independently on the call", "Argue that the platform can never make mistakes", "Acknowledge the loss of trust and formally escalate without making false promises"], "D"],
      ["Anjali agrees to a later callback because she is busy. What should be recorded?", ["A Do Not Call request she did not make", "A resolved refund", "A completed purchase", "The agreed callback time and the appropriate warm-lead outcome"], "D"],
    ],
  },
};

// Which question sections each Win-back video draws its 5 questions from.
// (Video ids are the ids in VideosPage.tsx.) Videos not listed here have no quiz.
export const WINBACK_VIDEO_SECTIONS: Record<number, number[]> = {
  101: [1], 102: [1], 103: [1], 104: [1],
  105: [1, 6], 106: [1],
  107: [2], 111: [2], 112: [2], 113: [2, 6], 114: [8],
  108: [2],
  110: [5, 9], 109: [7], 118: [9], 119: [9],
  127: [3], 115: [4], 117: [3, 5],
  120: [6, 7, 12],
  116: [10], 128: [10],
  125: [11, 12],
  121: [11], 122: [11], 123: [11], 124: [11],
};

export const WINBACK_QUIZ_QUESTION_COUNT = 5;

const WINBACK_POOLS: Record<number, WinbackQuestion[]> = {};
for (const [sectionKey, section] of Object.entries(SECTIONS)) {
  const sectionNo = Number(sectionKey);
  WINBACK_POOLS[sectionNo] = section.rows.map(([text, options, letter], i) => {
    const correctIndex = "ABCD".indexOf(letter);
    return {
      id: 50000 + sectionNo * 100 + i,
      text,
      options: [...options],
      correctIndex,
      explanation: `Correct answer: ${options[correctIndex]}`,
    };
  });
}

export function getWinbackQuizPool(videoId: number): WinbackQuestion[] | undefined {
  const sections = WINBACK_VIDEO_SECTIONS[videoId];
  if (!sections) return undefined;
  return sections.flatMap((s) => WINBACK_POOLS[s] ?? []);
}
