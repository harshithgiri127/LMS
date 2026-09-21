// Compiled from the trainer's real ED training documents (15 quiz modules, 240 verified
// Q&A pairs) plus the Pre-Delivery/Post-Delivery TAT & disposition reference sheet.
// This is the ONLY source of truth the ED Bot is allowed to answer from -- see ed-bot.ts.
export const ED_KNOWLEDGE_BASE = `=== ESCALATION DESK (ED) KNOWLEDGE BASE ===
This is the authoritative reference for Snapdeal's Escalation Desk (ED) process, SOPs, TAT rules, and points of contact.
Answer advisor questions ONLY using the facts below. If something isn't covered here, say so plainly instead of guessing.

--- Introduction to Escalation Desk ---
Q: What is the primary purpose of the Escalation Desk (ED)?
A: To resolve complex cases that L1 CX could not resolve
Q: Which of the following justifies an escalation being routed to ED?
A: Case needs higher authority, deeper expertise, or an SOP exception
Q: Why does the ED follow a structured and consistent process?
A: So resolutions are not based on guesswork and customer satisfaction is protected
Q: Which of the following is NOT a channel through which ED receives escalations?
A: Direct customer walk-ins
Q: L1 Transfer Calls refer to:
A: Live calls transferred by Level 1 advisors
Q: NCH stands for:
A: National Consumer Helpline
Q: Which of these is a valid ED escalation source?
A: All of the above
Q: Social Media Escalations include complaints received via:
A: Twitter, Instagram, Facebook, and LinkedIn
Q: OurCare Mailbox is:
A: One of the channels through which ED receives escalation cases
Q: What is the TAT (Turnaround Time) to close every ED case?
A: 48 hours
Q: Regardless of the source channel, what stays constant for ED?
A: Resolving with accuracy and closing every case within 48 hours
Q: CS Manager Escalations refer to cases that are:
A: Escalated directly by Customer Support Managers
Q: Grievance Escalations typically originate from:
A: Formal customer grievances requiring ED intervention
Q: Why is a consistent escalation process important for ED?
A: It ensures resolutions aren't guesswork and protects customer satisfaction
Q: Which statement best describes ED's role in the overall CX process?
A: ED handles complex escalations needing higher authority or expertise, ensuring structured resolution within 48 hours

--- Escalating to Internal Teams | Knowledge Check ---
Q: Why do some escalated cases require coordination with internal teams like SCM or Finance?
A: Because the case cannot be resolved by the advisor alone and needs another team's input
Q: What is the important step to remember before sending an internal email?
A: Remove the customer's email ID from the To field
Q: Why must the customer's email ID be removed before sending an internal email?
A: To ensure the communication goes only to the intended internal team and protects customer privacy
Q: Which option should be used to contact the relevant internal team?
A: Compose Email option within CAPTCHAR
Q: What ready-made template does CAPTCHAR provide for internal communication?
A: Internal Email template
Q: After selecting the internal email template, what should the advisor do?
A: Update the required details based on the case
Q: Before clicking send, what must be verified?
A: The recipient
Q: Why is using Gmail separately for internal ticket communication restricted?
A: Other stakeholders may not have visibility of the communication, who was involved, or what resolution was provided
Q: What is the benefit of using CAPTCHAR for internal email communication?
A: Keeps the complete email conversation linked to the customer ticket for better collaboration and tracking
Q: Which internal team is mentioned as an example for handling delivery-related issues?
A: SCM
Q: Which internal team is mentioned as an example for handling refund-related issues?
A: Finance
Q: What is the correct sequence of steps for escalating to an internal team?
A: Open case → Compose email → Choose internal email template → Update details → Remove customer's email ID → Verify recipient → Send
Q: What happens if internal ticket communication is done outside CAPTCHAR (e.g., via personal Gmail)?
A: Stakeholders lose visibility into who was involved and what resolution was provided
Q: What is the main purpose of following the correct communication process for internal escalations?
A: To ensure the case is properly tracked and all relevant stakeholders have complete visibility
Q: What is a key risk if the customer's email ID is not removed before sending an internal escalation email?
A: The customer's privacy may be compromised and the email may go to the wrong recipient

--- Points of Contact | Knowledge Check ---
Q: For a normal pickup or delivery issue, does the Escalation Desk need to send an email to any internal team?
A: No, the ED handles it directly without sending an email
Q: In how many situations do we send an email for pickup/delivery related cases?
A: Two
Q: Which of the following are the two situations where an email must be sent for pickup/delivery cases?
A: Customer wants to add an alternate number OR change their address
Q: For pickup-related issues requiring an alternate number or address update, who is the point of contact?
A: Sakshi or Deepak
Q: For delivery-related concerns, what determines the point of contact?
A: The courier partner
Q: Which POC should be contacted for Ekart-related delivery cases?
A: Manpreet
Q: Which POC should be contacted for Delhivery-related delivery cases?
A: Nikhil
Q: Which POC should be contacted for Shadowfax-related delivery cases?
A: Kiran
Q: For refund-related cases, what determines the point of contact?
A: The payment mode
Q: Who is the POC for prepaid refund cases?
A: Shubham
Q: Who is the POC for COD (Cash on Delivery) refund cases?
A: Rahul Ahir
Q: Why must the payment mode always be checked before reaching out to a refund POC?
A: To ensure the case is routed to the correct POC
Q: Who is the point of contact for account deletion related concerns?
A: Shubham
Q: Before escalating an account deletion case, what should the advisor ensure?
A: Required account details and case information are available
Q: What should an advisor always do before contacting any internal team POC?
A: Identify the case category and verify payment mode/courier partner as applicable

--- Tools & Their Uses | Knowledge Check ---
Q: How many primary tools are used daily as part of the Escalation Desk?
A: Six
Q: What is CAPTCHAR primarily used for?
A: Reviewing tickets, checking customer history, and updating case remarks
Q: What is the Shipping Panel used for?
A: Searching a sub-order using the AWB number along with other case checks
Q: Which tool is used only by the in-house team to validate UTR numbers and verify refund-related transactions?
A: Data Bricks
Q: What is the purpose of Cluster Check?
A: To review a customer's order history and determine if the case qualifies for a CX-based exception
Q: What is the first step to use Cluster Check?
A: Enter the required sub-order details and click on Run Query
Q: If Cluster Check shows a "CX-based exception" result, what action should be taken?
A: The complaint can be accepted
Q: If Cluster Check shows "no exception," what should the advisor do?
A: Politely decline the complaint in accordance with policy
Q: What is the CC Panel used for?
A: Placing orders on behalf of the customer
Q: What is the Seller Panel used for?
A: Fetching and reviewing the seller's details
Q: Which tool would you use to search a sub-order using an AWB number?
A: Shipping Panel
Q: Which tool is restricted to the in-house team only?
A: Data Bricks
Q: Which tool helps determine whether a case qualifies for a CX-based exception?
A: Cluster Check
Q: What is the main benefit of using these six tools correctly?
A: They help advisors make accurate, policy-driven decisions and provide faster resolutions
Q: Which tool is used to update case remarks?
A: CAPTCHAR

--- Order Refusal & Cancellation Scenarios | Knowledge Check ---
Q: When a customer wants to cancel a prepaid order that is already in transit, what should the advisor do first?
A: Understand the reason for cancellation and attempt to retain the customer
Q: Should the advisor directly ask the customer to refuse the order at the time of delivery?
A: No, this should not be done
Q: If the customer still wants to cancel after retention attempts, what is the next step?
A: Proceed with the cancellation process through CAPTCHAR
Q: In CAPTCHAR, which folder should be selected to begin the cancellation process?
A: Pre-delivery folder
Q: Which subfolder should be selected within the Pre-delivery folder?
A: I want to cancel my order
Q: After selecting the subfolder, which option should be selected next?
A: Order not cancelled, DTSS guided
Q: For in-house cases, which queue should be selected?
A: Escalation Desk, In-house
Q: For iLEADS partner cases, which queue should be selected?
A: Escalation Desk, Partner iLEADS
Q: What disposition should be selected for in-house cases?
A: Attempted ED In-house
Q: What disposition should be selected for iLEADS partner cases?
A: Attempted ED Partner
Q: Under Escalation Reason, what should be selected at Level 1?
A: Cancellation related
Q: Under Escalation Reason, what should be selected at Level 2?
A: Others
Q: What should be mentioned in the Remarks field for this scenario?
A: Doorstep refusal
Q: What TAT should be shared with the customer after the disposition is completed?
A: 24–48 hours
Q: Once the order is marked "Return to Seller," what happens next?
A: The refund will be initiated as per the applicable process

--- Warranty Related Issue | Knowledge Check ---
Q: What is the first step when handling a warranty-related issue?
A: Check the product warranty on the Product Detail Page (PDP)
Q: How do we determine whether the product is within warranty?
A: By calculating the warranty period from the customer's delivery date
Q: What should the advisor do if the product is out of the warranty period?
A: Politely inform the customer the warranty has expired and deny the request as per policy
Q: What should the advisor do if the product IS within the warranty period?
A: Click on "Sold By" on the PDP, copy the Seller Code from the URL, and search for the seller in the Seller Management System
Q: Where is the Seller Code found?
A: In the URL after clicking "Sold By" on the PDP
Q: Where do we search for the seller once we have the Seller Code?
A: Seller Management System
Q: What is the first action once seller details are available?
A: Call the seller using the contact number in the Seller Panel and explain the concern
Q: What should be done if the seller is not reachable by call?
A: Send an email to the seller requesting verification of the warranty claim
Q: How long do we wait for the seller's response?
A: 24 hours
Q: What happens if the seller responds within 24 hours?
A: Review the response, take appropriate action, and inform the customer of the outcome
Q: What happens if no response is received from the seller within 24 hours?
A: The RPI process is initiated
Q: What must be done after taking action on the case?
A: Document all the actions taken
Q: Besides documentation, what else must be selected before closing the case?
A: The appropriate disposition and ticket stage
Q: What is the final step before completing the case?
A: Log the call correctly and click Submit
Q: Why is it important to follow this exact process for warranty cases?
A: It ensures warranty-related requests are handled efficiently and in accordance with the SOP

--- DSPD Not Marked 5 Days | Knowledge Check ---
Q: Once a customer raises a return request, what does the advisor confirm during the return flow?
A: Whether the customer requires a replacement or a refund
Q: After the return flow is completed, who is assigned to the case?
A: The pickup team
Q: How many hours does the pickup team get to make a pickup attempt?
A: 48 hours
Q: What does DSPD stand for/mean in this context?
A: Out for pickup
Q: If DSPD is not marked, what does that indicate?
A: The pickup has not been done yet
Q: What is the first thing an advisor should check when a customer complains the product hasn't been picked up?
A: How many days have passed since RPU was initiated
Q: If RPU is more than five days old and DSPD is still not marked, how should this case be treated?
A: As a process failure
Q: What action should be taken when RPU is more than 5 days old and DSPD is not marked?
A: Provide an immediate refund to the customer
Q: After initiating the refund in this scenario, what should the customer be asked to do?
A: Keep the product safely in its brand packaging and return it whenever pickup is done
Q: If it has been LESS than five days since RPU was initiated and DSPD is not yet marked, what should be done?
A: Escalate the concern to the SCM team for pickup and share a TAT of 48 hours
Q: What TAT should be shared with the customer when escalating to SCM for pickup (less than 5 days case)?
A: 48 hours
Q: What is the key timeline threshold in this SOP for determining process failure?
A: 5 days from RPU initiation
Q: Why is an immediate refund given when RPU is more than 5 days old with DSPD not marked?
A: Because it is treated as a process failure on the company's end
Q: What should the advisor inform the customer when initiating the refund in the process failure scenario?
A: That the refund is being initiated from our side and to keep the product safe until pickup
Q: What is the overall goal of the DSPD Not Marked 5 Days SOP?
A: To ensure timely resolution and adherence to the Escalation Desk SOP when pickups are delayed

--- Reverse Pickup — Multiple Failed Attempts | Knowledge Check ---
Q: What does this module cover?
A: Cases where the customer contacts repeatedly for pickup and RPU shows multiple failed attempts
Q: What is the first thing to check when a customer repeatedly complains about failed pickup?
A: The ageing — number of days since RPU was initiated
Q: In most cases, what action is taken for multiple failed pickup attempts?
A: Reschedule the reverse pickup
Q: Does the rescheduling step apply to customers from Rajasthan?
A: No, this rescheduling step does not apply to Rajasthan customers
Q: If the ageing is below 11 days, what action should be taken?
A: Accept the case and escalate it to the SCM team for pickup rescheduling
Q: What TAT should be shared with the customer when the case is escalated to SCM for rescheduled pickup (ageing below 11 days)?
A: 48 hours
Q: If the ageing is 11 days or more and pickup is still not done, what action should be taken?
A: Initiate the refund
Q: When the refund is initiated in the 11+ days ageing scenario, what should the customer be asked to do?
A: Return the product
Q: What should the advisor inform the customer once the refund is initiated in this scenario?
A: That the refund has been initiated
Q: What is the key ageing threshold used to decide between rescheduling and refund in this module?
A: 11 days
Q: Which team is contacted to reschedule the pickup when ageing is below 11 days?
A: SCM team
Q: Why does the rescheduling step not apply to Rajasthan customers?
A: Because a different handling process applies to Rajasthan customers
Q: What determines whether a case is rescheduled or moved to refund in this SOP?
A: The number of days since RPU initiation (ageing)
Q: If ageing is below 11 days, should a refund be initiated immediately?
A: No, the case should be escalated to SCM for rescheduling first
Q: What is the overall purpose of checking ageing before deciding the next action?
A: To ensure the correct action (reschedule vs. refund) is taken based on how long the pickup has been pending

--- PDWP Escalation Process | Knowledge Check ---
Q: What does PDWP stand for?
A: Product Delivered at Wrong Place
Q: What does the handling process for PDWP cases primarily depend on?
A: The payment mode
Q: For prepaid orders in a PDWP case, what is the first step?
A: Escalate the case to the courier handling team
Q: What TAT should be communicated to the customer for prepaid PDWP cases?
A: 48 hours
Q: What should the advisor do while waiting for a response from the courier handling team?
A: Track the case until a response is received
Q: If a response is received within 48 hours for a prepaid PDWP case, what should be done?
A: Proceed as per the courier team's update
Q: If NO response is received within 48 hours for a prepaid PDWP case, what should the advisor do?
A: Perform the cluster check and take appropriate action as per the cluster result
Q: For COD and RFV PDWP cases, should the case be escalated over email?
A: No, it should not be escalated over email
Q: For COD and RFV PDWP cases, what should the advisor do instead of emailing?
A: Perform the cluster check, wait for the response, and proceed with the appropriate action
Q: Which order type requires escalation to the courier handling team in PDWP cases?
A: Prepaid
Q: Which order types require a cluster check without email escalation in PDWP cases?
A: COD and RFV
Q: What tool is used to determine the appropriate action in both PDWP scenarios eventually?
A: Cluster Check
Q: In the prepaid PDWP scenario, when exactly is the cluster check performed?
A: Only if no response is received within 48 hours from the courier handling team
Q: What is the key difference in process between Prepaid and COD/RFV PDWP cases?
A: Prepaid cases involve escalation to the courier team first, while COD/RFV cases go straight to cluster check
Q: Why is tracking the case important after escalating a prepaid PDWP case to the courier handling team?
A: To ensure appropriate action is taken based on whether or not a response is received within 48 hours

--- APUC Cases Handling | Knowledge Check ---
Q: What does a customer typically report in an APUC case?
A: The pickup has already been completed but the system still doesn't reflect the pickup status
Q: What should be reviewed before deciding the course of action in an APUC case?
A: RPU remarks, order value, and location
Q: If RPU remarks show a valid failure reason such as OTP verified cancellation, what should the advisor do?
A: Deny the customer's request
Q: What should the customer be informed if the request is denied due to OTP verified cancellation?
A: That as per pickup history, the OTP was shared and the pickup was cancelled accordingly
Q: If no OTP-related remarks are available and the order value is below ₹1,000, what action should be taken?
A: Proceed with the refund
Q: If the customer belongs to Rajasthan OR the order value exceeds ₹1,000 (with no OTP remarks), what should be done?
A: Escalate the case to the SCM team and inform the customer of a 48-hour TAT
Q: Who should the concern be escalated to in this scenario, per the module?
A: Deepak
Q: What TAT should be communicated to the customer when escalating to SCM in this scenario?
A: 48 hours
Q: If SCM responds within 48 hours, what should the advisor do?
A: Proceed as per SCM's response
Q: If no response is received from SCM within 48 hours, what action should be taken?
A: Process the refund as per the SOP
Q: What order value threshold determines whether an APUC case is escalated to SCM (in absence of OTP remarks)?
A: ₹1,000
Q: Which customer location requires escalation to SCM regardless of order value (in absence of OTP remarks)?
A: Rajasthan
Q: What is the significance of "OTP verified cancellation" in RPU remarks?
A: It is a valid reason to deny the customer's pickup completion claim
Q: What three factors must always be reviewed before deciding action on an APUC case?
A: RPU remarks, order value, and shipment location
Q: What is the overall approach to handling APUC cases as described in this module?
A: Review RPU remarks, order value, and location, then take the appropriate action — deny, refund, or escalate to SCM accordingly

--- 11+ Ageing Cases — Decision Rules | Knowledge Check ---
Q: What defines an "11+ Ageing Case" in this module?
A: Return pickup has been pending for over 11 days
Q: What should the advisor review first before deciding the next action on an 11+ ageing case?
A: The RPU history and number of pickup attempts
Q: If pickup attempts are less than 6, what action should be taken?
A: Initiate the refund as per the applicable process
Q: If the courier has already made 6 pickup attempts and the customer contacts again, what should be done?
A: Reschedule the pickup for the 7th attempt
Q: Is compensation applicable when rescheduling the 7th pickup attempt?
A: No, no compensation is applicable in this scenario
Q: If the 7th pickup attempt also fails and the customer contacts again, what action should be taken?
A: Deny the request and inform the customer that multiple pickup attempts have already been made
Q: Under what condition should a case be escalated to the SCM team?
A: When the customer appears genuine and pickup history shows repeated rescheduling without proper attempts or valid updates
Q: For Rajasthan customers or orders valued above what amount does the extended rescheduling rule apply?
A: ₹1,000
Q: For Rajasthan customers or orders above ₹1,000, up to how many days from RPU initiation can pickup be rescheduled?
A: 15 days
Q: Once a case exceeds 15 days of ageing (for Rajasthan/high-value orders), what should the advisor do?
A: Deny any further pickup requests
Q: In exceptional cases where the customer appears genuine after 15 days, what can be done?
A: One final pickup attempt may be scheduled
Q: Before rescheduling this final exceptional pickup attempt, what must be confirmed with the customer?
A: That the product is packed and ready for pickup and someone will be available at the pickup location
Q: What is the applicable action if pickup attempts are less than 6 for a standard (non-Rajasthan, non-high-value) case?
A: Initiate the refund as per the applicable process
Q: Which customer/order type gets extended rescheduling up to 15 days instead of the standard 6–7 attempt rule?
A: Rajasthan customers or orders valued above ₹1,000
Q: Why is it important to review pickup history before deciding refund, reschedule, denial, or escalation?
A: To ensure every case is handled correctly and consistently based on genuine attempts and customer situation

--- 11+ Ageing Cases — Advisor Scripts | Knowledge Check ---
Q: This module covers what type of content related to 11+ ageing cases?
A: Customer communication scripts for cases where pickup is not marked
Q: What is the purpose of the first script covered in this module?
A: Polite denial / objection handling
Q: In the polite denial script, how many pickup attempts are referenced as already completed?
A: Seven
Q: According to the script, what is stated as the maximum number of pickup attempts allowed?
A: Seven
Q: In the polite denial script, what does the advisor say after stating the pickup attempts are unsuccessful?
A: "I'm afraid we won't be able to arrange another pickup"
Q: If the customer threatens to escalate on social media or consumer court, what should the advisor's tone be?
A: Calm and empathetic
Q: In the escalation-threat script, how many pickup attempts does the advisor mention the courier has completed?
A: Seven
Q: In the escalation-threat script, what phrase does the advisor use to acknowledge the inconvenience?
A: "I apologize for the inconvenience caused"
Q: What is the topic of the third/final script covered in this module?
A: Exceptional case — final pickup attempt
Q: In the exceptional final attempt script, which pickup attempt number is being scheduled?
A: Eighth
Q: Before proceeding with the final exceptional pickup attempt, what must the advisor confirm with the customer?
A: That the product is packed and ready for pickup and someone is available at the pickup location
Q: What does the advisor tell the customer will happen if this final (8th) attempt is unsuccessful?
A: No further pickup attempts will be arranged
Q: What is the overall purpose of using these standardized scripts?
A: To ensure clear, consistent, and policy-compliant communication while maintaining professionalism
Q: In the polite denial script, what phrase does the advisor use to open the response?
A: "I completely understand your concern"
Q: Why is it important to remain calm and empathetic even when a customer threatens escalation?
A: To de-escalate the situation while maintaining a professional customer experience

--- RFV to NEFT Reversal | Knowledge Check ---
Q: Is RFV to NEFT reversal permitted at the Level 1 support desk?
A: No, it is not permitted at L1; it is only allowed at the Escalation Desk under specific scenarios
Q: How many scenarios qualify for RFV to NEFT reversal as covered in this module?
A: Three
Q: What is Scenario 1 for RFV to NEFT reversal?
A: COD Block
Q: In the COD Block scenario, why can the refund not be withheld?
A: An eligible refund amount is already available in the customer's RFV wallet and we cannot withhold the customer's money
Q: What is Scenario 2 for RFV to NEFT reversal?
A: Social Tag
Q: In the Social Tag scenario, what does the customer typically state?
A: The refund is only available in the RFV wallet and they need it credited to their bank account instead
Q: What is Scenario 3 for RFV to NEFT reversal?
A: Customer unable to use RFV amount
Q: In Scenario 3, why does the customer contact support?
A: They are unable to use their available RFV amount, e.g., their wallet or account is no longer accessible
Q: Across all three scenarios, what is a common requirement before processing the refund?
A: The case must be eligible as per the SOP
Q: What is the first step in the process common to all three scenarios?
A: Send an email to the SPOC to cancel the available RFV amount
Q: After the RFV amount is cancelled via SPOC, what happens next?
A: The refund is processed through NEFT as per the SOP
Q: Who is authorized to carry out validation for RFV to NEFT reversal cases?
A: Only the In-house Escalation Team
Q: Are Partner Escalation Desk Advisors authorized to process an RFV to NEFT reversal?
A: No, they are not authorized
Q: What must be validated before initiating an RFV to NEFT reversal?
A: That the case is eligible as per the SOP
Q: What is the overall purpose of the RFV to NEFT reversal process?
A: To ensure eligible customers can receive their refund via NEFT when RFV wallet credit is not usable or appropriate

--- Effective Objection Handling at the ED | Knowledge Check ---
Q: Why are customers reaching the Escalation Desk often frustrated?
A: They have already spoken with multiple advisors or are dissatisfied with the resolution provided
Q: What is one key benefit of effective objection handling?
A: It builds customer trust and loyalty and turns negative experiences into positive outcomes
Q: How many steps are in the objection handling technique described?
A: Four
Q: What is Step 1 of the objection handling technique?
A: Active Listening
Q: During Active Listening, what should the advisor do?
A: Allow the customer to explain their concern without interrupting and demonstrate empathy
Q: Why is Active Listening important according to the training?
A: Many customers simply want to feel heard before accepting a resolution
Q: What is Step 2 of the objection handling technique?
A: Acknowledgement
Q: Which of the following is an example of Acknowledgement?
A: "I understand your concern" or "I can understand why this would be frustrating"
Q: What is the purpose of Acknowledgement in objection handling?
A: To reassure the customer that the advisor is listening and taking ownership of the conversation
Q: What is Step 3 of the objection handling technique?
A: Clarification
Q: What should the advisor do during the Clarification step?
A: Ask relevant probing questions, summarize the concern, and confirm understanding
Q: Why is the Clarification step important?
A: It helps avoid misunderstandings and ensures the correct resolution is provided
Q: What is Step 4 of the objection handling technique?
A: Resolution
Q: If an immediate resolution isn't possible during the Resolution step, what should the advisor do?
A: Clearly explain the next steps, applicable TAT, and what the customer can expect
Q: According to the training, what is effective objection handling ultimately about?
A: Understanding the customer's concern, communicating clearly, and providing the right resolution while staying compliant with SOP

--- Saying No — and Opening the Call Right | Knowledge Check ---
Q: When denying a customer's request, what type of language should always be used?
A: Positive and polite language
Q: Even when a request cannot be fulfilled, what should the advisor ensure?
A: The customer's concern is acknowledged and they feel respected
Q: Instead of simply saying "no," what should the advisor do?
A: Explain the reason behind the decision by referring to the applicable policy or SOP
Q: Why is it important to explain the reason behind a denial?
A: When customers understand why a request cannot be fulfilled, they're more likely to accept the resolution
Q: Whenever a customer's original request cannot be accommodated, what should the advisor do?
A: Offer alternatives or guide them toward the next available option/next steps
Q: What does offering alternatives help maintain?
A: Customer confidence and demonstrates ownership
Q: Since customers reaching the ED have already spoken to Level 1, what should the advisor avoid doing at call opening?
A: Asking the customer to repeat everything from the beginning
Q: Instead of asking the customer to repeat their issue, what should the advisor do?
A: Begin by acknowledging the information already available from the previous interaction
Q: In the example call opening, what does the advisor say after introducing themselves?
A: "As I understand from my colleague, you're facing a [X] issue. Is there anything I may have missed?"
Q: What does this type of call opening demonstrate to the customer?
A: That the advisor has reviewed the case before calling, creating a collaborative and professional tone
Q: What tone should the call opening create from the very beginning?
A: Collaborative and professional
Q: According to this module, effective communication at the ED is about providing the right resolution AND:
A: Delivering it with clarity, empathy, and professionalism
Q: What is the risk of simply telling a customer "no" without explanation?
A: The customer is less likely to accept or understand the resolution
Q: Why should the advisor acknowledge the customer's concern even during a denial?
A: To ensure the customer feels respected throughout the conversation
Q: What is the overall goal of following proper denial communication and call-opening techniques?
A: To deliver resolutions with clarity, empathy, and professionalism while maintaining customer trust

--- Power Statements — When to Use Them | Knowledge Check ---
Q: What are power statements?
A: Confident, positive, and reassuring phrases that help take ownership of the conversation
Q: What do power statements show the customer?
A: That the advisor is listening, understands their concern, and is committed to helping
Q: When are power statements especially useful?
A: During escalated conversations where the customer may be frustrated, upset, or asking for a senior advisor
Q: Which power statement acknowledges the customer's expectation and helps build rapport?
A: "I completely understand why you'd want that"
Q: Which power statement is a simple but confident way to reassure the customer you're there to help?
A: "We are happy to help"
Q: Which power statement should be used when the resolution may take some time?
A: "As much as I'd love to help, I assure you I'll get this done as quickly as possible"
Q: What does the statement "As much as I'd love to help, I assure you I'll get this done as quickly as possible" show?
A: Willingness to help while setting the right expectations
Q: Which power statement demonstrates ownership and gives the customer confidence their concern is being handled seriously?
A: "Thanks for bringing this to our attention. I'll take this forward and ensure it's resolved"
Q: In the practical example about a delayed pickup, what should the advisor avoid saying?
A: "Please wait"
Q: What is the recommended power statement for a customer upset about a delayed pickup?
A: "I understand there's a delay in the pickup. I'm here to support you and provide the best possible resolution"
Q: Why does the power statement response sound better than simply saying "please wait"?
A: It sounds more confident, empathetic, and reassuring
Q: What is one overall benefit of using power statements consistently?
A: Builds customer trust and reduces objections
Q: Power statements are most effective when combined with which broader skill discussed earlier?
A: Empathy and effective communication
Q: What type of customer experience do power statements help create, especially during escalated calls?
A: A more professional and trustworthy customer experience
Q: What is the key difference a power statement makes compared to a generic response like "please wait"?
A: It demonstrates confidence, empathy, and reassurance rather than a passive reply

--- Pre-Delivery & Post-Delivery TAT/Disposition Reference (from the trainer's process sheet) ---
Q: Order is 'Pending For Verification', before 24 hours. What's the action?
A: Verify order from OVS panel, disposition Close.
Q: Order is within SLA before dispatch. What should be shared?
A: Share the promised dispatch date (PDD) and promised delivery date, disposition Close.
Q: Order is within SLA after dispatch. What should be shared?
A: Share PDD, courier details, current location, and AWB SMS, disposition Close.
Q: Order is out for delivery (OFD) at 21:00 window. What's the action?
A: Ask the customer to wait till 9 PM, share AWB SMS, disposition Close.
Q: Order marked UD (Undelivered), any reason. What's the TAT and disposition?
A: 24 hours for re-attempt, fill FNDR, mark Severity Flag as Critical Escalation, disposition Pending.
Q: Order marked UD then goes OFD again. What's the TAT?
A: Ask customer to wait till 9 PM, share AWB SMS, disposition Pending, Severity Flag Critical Escalation.
Q: RTO order, payment mode COD. What's the disposition?
A: Info shared, ask customer to place a new order, disposition Close.
Q: RTO order, payment mode Online/Prepaid. What's the TAT?
A: 24-48 hours, disposition Pending With SD.
Q: PDWP (status shows delivered but not received), COD mode. What's the disposition?
A: Feedback taken, ask customer to place a new order, disposition Close.
Q: PDWP, Prepaid mode. What's the TAT?
A: 7 days, disposition Pending With SD.
Q: PDWP, RFV+COD mode. What's the TAT?
A: 24-48 hours for update, disposition Pending With SD.
Q: Customer wants to cancel a COD order before MFG (manufacturing/processing). What's the process?
A: Select Pre-Delivery folder > I want to cancel my order > cancellation flow > mark 'Order Cancelled' > disposition Closed.
Q: Customer wants to change delivery address before print stage. What's the action?
A: Ask customer to change it from their end, disposition Close.
Q: Customer wants to change delivery address after print stage. What's the action?
A: Cannot be changed; ask customer to coordinate with the courier boy if nearby, disposition Close.
Q: Item stuck at one location, delivery date not breached. What's the disposition?
A: Complaint raised, team will update, disposition Pending with SD.
Q: Payment deducted but order not confirmed, within TAT. What's the TAT for auto-reverse?
A: 72 hours for auto-reverse, disposition Close.
Q: Payment deducted but order not confirmed, outside TAT. What's the action?
A: Ask customer to share bank statement in PDF from purchase date till today, disposition Awaiting Customer Response.
Q: Empty parcel complaint, within 7 days, RPI status Approved. What should be shared?
A: Share the Undertaking form, ask for Snapdeal packaging, invoice, and ID proof.
Q: Empty parcel complaint, RPI status Denied. What's the action?
A: Share denial with the customer.
Q: Empty parcel complaint, complaint made after 7 days. What's the action?
A: Share denial as the return period has expired, disposition Closed.
Q: Return pickup (RPU) initiated, pickup partner assigned. What's the TAT?
A: 48 hours for pickup, share the courier partner name, disposition Pending-Awaiting Pickup.
Q: 48 hours breached but product still not picked up. What's the TAT for update?
A: 24 hours for update, fill NPR, disposition Pending-Awaiting Pickup.
Q: Courier boy charged extra, proof available. What's the TAT?
A: 24-48 working hours, disposition Pending with SD.
Q: Courier boy charged extra, proof not available. What's the action?
A: Ask the customer to share proof of payment via mail, disposition Awaiting Customer Response.
Q: CIP (refund in process) post-cancellation. What's the TAT?
A: 48 hours for update, disposition Pending with SD.
Q: CIP post-return (UTR awaited). What's the TAT?
A: 48 hours for update, disposition Pending with SD.
Q: Multiple suborder case reported. What's the TAT?
A: 24-48 hours, disposition Pending with SD.
Q: RFV to Bank (EOD/NEFT reversal case). What's the TAT?
A: 8 working days for reflection, disposition Awaiting Refund Confirmation.
`;
