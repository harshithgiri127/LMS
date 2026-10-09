import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { useListCourses, useGetMyProgress } from "@workspace/api-client-react";
import useAuth from "@/hooks/use-auth";
import { Play, Pause, CheckCircle2, Lock, X, Download, ChevronRight, ChevronDown, Check, Trophy, Bot, Sparkles, Send, User, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

const CATEGORIES = [
  { label: "All", value: "all" },
  { label: "Pre-Order", value: "Pre-Order" },
  { label: "Pre-Delivery", value: "Pre-Delivery" },
  { label: "Post-Delivery", value: "Post-Delivery" },
  { label: "ED", value: "ED" },
  { label: "Win-back", value: "Win-back" },
];

const COURSE_CATEGORY_MAP: Record<string, string> = {
  "Customer Service Fundamentals": "all",
  "Pre-Order & Pre-Delivery": "Pre-Order",
  "Returns & Refunds": "Post-Delivery",
  "Escalation & Quality": "ED",
  "Soft Skills & Communication": "all",
};

interface Video {
  id: number;
  title: string;
  courseName: string;
  duration: number;
  isCompleted: boolean;
  isLocked: boolean;
  category: string;
  videoUrl?: string;
  videoKey?: string;
  quiz?: QuizQuestion[];
  requiresCompletion?: boolean;
  quizMode?: "replay-on-wrong";
  quizCount?: number;
  quizTitle?: string;
  // Optional real-world "Case Scenario" video, uploaded separately from the main video.
  // Plays as a continuation step inside the same player after the main video (and quiz, if
  // any) finishes -- never as its own separate entry in the video list.
  caseScenarioVideoKey?: string;
  // Win-back videos are grouped under a subject heading (e.g. "Snapdeal App Navigation & Features").
  subject?: string;
  // Listed in the right place but no file uploaded yet: shown as "Coming soon", never blocks the
  // videos after it. Remove this flag once the video is in S3.
  comingSoon?: boolean;
}

// What the signed-in person is allowed to see, straight from the server (see /api/video-access/me).
import { WinbackQuiz } from "@/components/lms/WinbackQuiz";
import { WINBACK_VIDEO_QUIZZES } from "@/lib/winback-video-quizzes";

interface VideoAccess {
  quizEnabled?: boolean; // per-video quiz after Win-back videos (switched on for new batches)
  unrestricted: boolean; // trainers / admins: everything open
  allowedCategories: string[]; // sections the advisor's batch has been given
  completedVideoIds: number[]; // server-side completion record
}

interface QuizQuestion {
  id: number;
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const ED_QUIZ: QuizQuestion[] = [
  {
    id: 1,
    text: "What is an Escalation Desk?",
    options: [
      "A team that handles complex customer issues that frontline agents cannot resolve",
      "A physical desk in the office reserved for team leaders",
      "A software tool used for tracking and closing tickets automatically",
      "A department that only processes product returns",
    ],
    correctIndex: 0,
    explanation: "The Escalation Desk is a specialised team that takes over complex or unresolved customer issues from frontline CS agents and works to resolve them within defined SLAs.",
  },
  {
    id: 2,
    text: "What does the Escalation Desk do?",
    options: [
      "Processes refunds automatically without agent involvement",
      "Manages inventory levels and shipping logistics",
      "Handles advanced complaints, escalated tickets, and ensures resolution within defined SLAs",
      "Trains new CS employees on CRM tools and SOPs",
    ],
    correctIndex: 2,
    explanation: "The Escalation Desk is responsible for resolving escalated tickets, managing complex complaints, coordinating cross-team resolutions, and ensuring all cases are closed within the defined SLA window.",
  },
];

// Full 15-question pool for "Introduction to Escalation Desk" -- real content from the
// trainer's ED Questionnaire document. 8 questions are randomly drawn from this pool (with
// options also shuffled) fresh on every single attempt -- see pickRandomQuizSet below.
const ED_FUNDAMENTALS_QUIZ: QuizQuestion[] = [
  {
    id: 1,
    text: "What is the primary purpose of the Escalation Desk (ED)?",
    options: ["To handle only social media queries", "To resolve complex cases that L1 CX could not resolve", "To handle new customer onboarding", "To manage warehouse operations"],
    correctIndex: 1,
    explanation: "The ED exists to resolve complex cases that Level 1 CX was unable to close.",
  },
  {
    id: 2,
    text: "Which of the following justifies an escalation being routed to ED?",
    options: ["Case needs higher authority, deeper expertise, or an SOP exception", "Customer requested a callback", "Order value is above ₹500", "Advisor is busy"],
    correctIndex: 0,
    explanation: "Escalations are routed to ED when a case genuinely needs higher authority, deeper expertise, or falls outside standard SOPs.",
  },
  {
    id: 3,
    text: "Why does the ED follow a structured and consistent process?",
    options: ["To increase call handling time", "So resolutions are not based on guesswork and customer satisfaction is protected", "To reduce headcount", "To automate all escalations"],
    correctIndex: 1,
    explanation: "A structured process ensures resolutions aren't guesswork, protecting customer satisfaction.",
  },
  {
    id: 4,
    text: "Which of the following is NOT a channel through which ED receives escalations?",
    options: ["L1 Transfer Calls", "NCH (National Consumer Helpline)", "Direct customer walk-ins", "Social Media Escalations"],
    correctIndex: 2,
    explanation: "Direct customer walk-ins are not one of ED's escalation channels.",
  },
  {
    id: 5,
    text: "L1 Transfer Calls refer to:",
    options: ["Live calls transferred by Level 1 advisors", "Emails sent by customers", "Calls made by ED directly to customers", "Calls escalated by courier partners"],
    correctIndex: 0,
    explanation: "L1 Transfer Calls are live calls transferred by Level 1 advisors.",
  },
  {
    id: 6,
    text: "NCH stands for:",
    options: ["National Complaint Handling", "National Consumer Helpline", "National Customer Hub", "National Care Helpline"],
    correctIndex: 1,
    explanation: "NCH stands for National Consumer Helpline.",
  },
  {
    id: 7,
    text: "Which of these is a valid ED escalation source?",
    options: ["Grievance Escalations", "CS Manager Escalations", "ORM Callbacks", "All of the above"],
    correctIndex: 3,
    explanation: "Grievance Escalations, CS Manager Escalations, and ORM Callbacks are all valid ED escalation sources.",
  },
  {
    id: 8,
    text: "Social Media Escalations include complaints received via:",
    options: ["Twitter, Instagram, Facebook, and LinkedIn", "Only Twitter", "WhatsApp only", "Email only"],
    correctIndex: 0,
    explanation: "Social Media Escalations cover complaints from Twitter, Instagram, Facebook, and LinkedIn.",
  },
  {
    id: 9,
    text: "OurCare Mailbox is:",
    options: ["A courier tracking tool", "One of the channels through which ED receives escalation cases", "A refund processing system", "A training platform"],
    correctIndex: 1,
    explanation: "OurCare Mailbox is one of the channels through which ED receives escalation cases.",
  },
  {
    id: 10,
    text: "What is the TAT (Turnaround Time) to close every ED case?",
    options: ["24 hours", "72 hours", "48 hours", "5 working days"],
    correctIndex: 2,
    explanation: "Every ED case must be closed within a 48-hour TAT.",
  },
  {
    id: 11,
    text: "Regardless of the source channel, what stays constant for ED?",
    options: ["Resolving with accuracy and closing every case within 48 hours", "Only handling calls, not emails", "Escalating every case further", "No fixed TAT"],
    correctIndex: 0,
    explanation: "Regardless of channel, ED must resolve with accuracy and close every case within 48 hours.",
  },
  {
    id: 12,
    text: "CS Manager Escalations refer to cases that are:",
    options: ["Escalated directly by Customer Support Managers", "Auto-generated by the system", "Escalated only via social media", "Escalated by courier partners"],
    correctIndex: 0,
    explanation: "CS Manager Escalations are cases escalated directly by Customer Support Managers.",
  },
  {
    id: 14,
    text: "Why is a consistent escalation process important for ED?",
    options: ["It reduces the need for training", "It ensures resolutions aren't guesswork and protects customer satisfaction", "It increases the number of channels", "It eliminates the need for TAT"],
    correctIndex: 1,
    explanation: "A consistent process ensures resolutions aren't guesswork, protecting customer satisfaction.",
  },
  {
    id: 15,
    text: "Which statement best describes ED's role in the overall CX process?",
    options: ["ED replaces L1 CX entirely", "ED handles complex escalations needing higher authority or expertise, ensuring structured resolution within 48 hours", "ED only manages social media accounts", "ED has no defined TAT"],
    correctIndex: 1,
    explanation: "ED handles complex escalations needing higher authority or expertise, resolving them within a structured 48-hour TAT.",
  },
];


// ─── Real quiz pools for additional ED videos (each: 15 real questions, 8 randomly
// drawn + shuffled fresh on every attempt via pickRandomQuizSet) ───────────────────
const INTERNAL_TEAM_QUIZ_POOL: QuizQuestion[] = [
  { id: 1001, text: "Why do some escalated cases require coordination with internal teams like SCM or Finance?", options: ["Because the advisor is not trained", "Because the case cannot be resolved by the advisor alone and needs another team's input", "Because the customer requested it", "Because CAPTCHAR requires it for all cases"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1002, text: "What is the important step to remember before sending an internal email?", options: ["Add the customer's email ID to the CC field", "Remove the customer's email ID from the To field", "Mark the email as urgent", "CC the CS Manager"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1003, text: "Why must the customer's email ID be removed before sending an internal email?", options: ["To reduce email size", "To ensure the communication goes only to the intended internal team and protects customer privacy", "To avoid spam filters", "It is not required to remove it"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1004, text: "Which option should be used to contact the relevant internal team?", options: ["Personal Gmail account", "Compose Email option within CAPTCHAR", "WhatsApp", "Phone call only"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1005, text: "What ready-made template does CAPTCHAR provide for internal communication?", options: ["Refund Template", "Internal Email template", "Escalation Template", "Customer Resolution template"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1006, text: "After selecting the internal email template, what should the advisor do?", options: ["Send it immediately without changes", "Update the required details based on the case", "Forward it to the customer first", "Delete the template and write from scratch"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1007, text: "Before clicking send, what must be verified?", options: ["The subject line only", "The recipient", "The customer's phone number", "The case disposition"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1008, text: "Why is using Gmail separately for internal ticket communication restricted?", options: ["Gmail does not support attachments", "Other stakeholders may not have visibility of the communication, who was involved, or what resolution was provided", "Gmail is slower than CAPTCHAR", "It is not restricted, it is allowed"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1009, text: "What is the benefit of using CAPTCHAR for internal email communication?", options: ["Keeps the complete email conversation linked to the customer ticket for better collaboration and tracking", "It sends emails faster than Gmail", "It automatically resolves the case", "It removes the need for SOP"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 1010, text: "Which internal team is mentioned as an example for handling delivery-related issues?", options: ["Finance", "SCM", "HR", "Legal"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1011, text: "Which internal team is mentioned as an example for handling refund-related issues?", options: ["SCM", "Finance", "Marketing", "Warehouse"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1012, text: "What is the correct sequence of steps for escalating to an internal team?", options: ["Compose email → Send → Choose template → Update details", "Open case → Compose email → Choose internal email template → Update details → Remove customer's email ID → Verify recipient → Send", "Verify recipient → Send → Update details", "Choose template → Send → Verify recipient"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1013, text: "What happens if internal ticket communication is done outside CAPTCHAR (e.g., via personal Gmail)?", options: ["Nothing changes, it works the same way", "Stakeholders lose visibility into who was involved and what resolution was provided", "The case gets auto-closed", "The customer receives duplicate emails"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1014, text: "What is the main purpose of following the correct communication process for internal escalations?", options: ["To reduce advisor workload", "To ensure the case is properly tracked and all relevant stakeholders have complete visibility", "To avoid using CAPTCHAR", "To skip SOP requirements"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1015, text: "What is a key risk if the customer's email ID is not removed before sending an internal escalation email?", options: ["The email will not send", "The customer's privacy may be compromised and the email may go to the wrong recipient", "The case will auto-close", "The internal team will not receive the email"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const POINTS_OF_CONTACT_QUIZ_POOL: QuizQuestion[] = [
  { id: 1101, text: "For a normal pickup or delivery issue, does the Escalation Desk need to send an email to any internal team?", options: ["Yes, always", "No, the ED handles it directly without sending an email", "Only on weekends", "Only for COD orders"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1102, text: "In how many situations do we send an email for pickup/delivery related cases?", options: ["Three", "Two", "Four", "One"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1103, text: "Which of the following are the two situations where an email must be sent for pickup/delivery cases?", options: ["Customer wants to add an alternate number OR change their address", "Customer wants a refund OR replacement", "Customer wants to cancel the order OR track it", "Customer wants a callback OR compensation"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 1104, text: "For pickup-related issues requiring an alternate number or address update, who is the point of contact?", options: ["Rahul Ahir or Shubham", "Sakshi or Deepak", "Manpreet or Nikhil", "Kiran or Shubham"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1105, text: "For delivery-related concerns, what determines the point of contact?", options: ["The order value", "The courier partner", "The customer's location", "The payment mode"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1106, text: "Which POC should be contacted for Ekart-related delivery cases?", options: ["Nikhil", "Manpreet", "Kiran", "Sakshi"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1107, text: "Which POC should be contacted for Delhivery-related delivery cases?", options: ["Manpreet", "Nikhil", "Kiran", "Deepak"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1108, text: "Which POC should be contacted for Shadowfax-related delivery cases?", options: ["Manpreet", "Nikhil", "Kiran", "Rahul Ahir"], correctIndex: 2, explanation: "See the ED training material for this topic." },
  { id: 1109, text: "For refund-related cases, what determines the point of contact?", options: ["The courier partner", "The payment mode", "The order category", "The customer's identity proof"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1110, text: "Who is the POC for prepaid refund cases?", options: ["Rahul Ahir", "Shubham", "Sakshi", "Kiran"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1111, text: "Who is the POC for COD (Cash on Delivery) refund cases?", options: ["Shubham", "Rahul Ahir", "Deepak", "Manpreet"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1112, text: "Why must the payment mode always be checked before reaching out to a refund POC?", options: ["To calculate the refund amount", "To ensure the case is routed to the correct POC", "To determine the TAT", "To decide whether to send an email"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1113, text: "Who is the point of contact for account deletion related concerns?", options: ["Rahul Ahir", "Shubham", "Sakshi", "Nikhil"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1114, text: "Before escalating an account deletion case, what should the advisor ensure?", options: ["Customer has provided a PAN card", "Required account details and case information are available", "Refund has already been processed", "The order is marked RTO"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1115, text: "What should an advisor always do before contacting any internal team POC?", options: ["Send the case directly without verification", "Identify the case category and verify payment mode/courier partner as applicable", "Escalate to CS Manager first", "Close the case in CAPTCHAR"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const TOOLS_USES_QUIZ_POOL: QuizQuestion[] = [
  { id: 1201, text: "How many primary tools are used daily as part of the Escalation Desk?", options: ["Four", "Five", "Six", "Seven"], correctIndex: 2, explanation: "See the ED training material for this topic." },
  { id: 1202, text: "What is CAPTCHAR primarily used for?", options: ["Reviewing tickets, checking customer history, and updating case remarks", "Placing orders on behalf of the customer", "Validating UTR numbers", "Fetching seller details"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 1203, text: "What is the Shipping Panel used for?", options: ["Verifying refund transactions", "Searching a sub-order using the AWB number along with other case checks", "Reviewing order history for exceptions", "Fetching seller details"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1204, text: "Which tool is used only by the in-house team to validate UTR numbers and verify refund-related transactions?", options: ["Cluster Check", "Data Bricks", "CC Panel", "Seller Panel"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1205, text: "What is the purpose of Cluster Check?", options: ["To place orders on behalf of customers", "To review a customer's order history and determine if the case qualifies for a CX-based exception", "To fetch seller details", "To validate UTR numbers"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1206, text: "What is the first step to use Cluster Check?", options: ["Contact the internal POC", "Enter the required sub-order details and click on Run Query", "Escalate to CS Manager", "Check the payment mode"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1207, text: "If Cluster Check shows a \"CX-based exception\" result, what action should be taken?", options: ["The complaint can be accepted", "The complaint should be declined", "Escalate to Finance", "Ask for a PAN Card"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 1208, text: "If Cluster Check shows \"no exception,\" what should the advisor do?", options: ["Accept the complaint anyway", "Politely decline the complaint in accordance with policy", "Escalate to SCM", "Approve refund directly"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1209, text: "What is the CC Panel used for?", options: ["Reviewing seller details", "Placing orders on behalf of the customer", "Validating UTR numbers", "Checking AWB numbers"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1210, text: "What is the Seller Panel used for?", options: ["Placing customer orders", "Fetching and reviewing the seller's details", "Searching sub-orders by AWB", "Validating refund transactions"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1211, text: "Which tool would you use to search a sub-order using an AWB number?", options: ["CAPTCHAR", "Shipping Panel", "Data Bricks", "Cluster Check"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1212, text: "Which tool is restricted to the in-house team only?", options: ["Shipping Panel", "Cluster Check", "Data Bricks", "CC Panel"], correctIndex: 2, explanation: "See the ED training material for this topic." },
  { id: 1213, text: "Which tool helps determine whether a case qualifies for a CX-based exception?", options: ["Data Bricks", "Cluster Check", "Seller Panel", "CC Panel"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1214, text: "What is the main benefit of using these six tools correctly?", options: ["They help advisors make accurate, policy-driven decisions and provide faster resolutions", "They eliminate the need for SOPs", "They replace the need for internal escalation", "They automatically close all cases"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 1215, text: "Which tool is used to update case remarks?", options: ["Data Bricks", "CAPTCHAR", "CC Panel", "Seller Panel"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const ORDER_REFUSAL_QUIZ_POOL: QuizQuestion[] = [
  { id: 1301, text: "When a customer wants to cancel a prepaid order that is already in transit, what should the advisor do first?", options: ["Ask the customer to refuse the order at delivery", "Understand the reason for cancellation and attempt to retain the customer", "Immediately cancel the order", "Escalate to Finance"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1302, text: "Should the advisor directly ask the customer to refuse the order at the time of delivery?", options: ["Yes, always", "No, this should not be done", "Only for COD orders", "Only if the customer insists"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1303, text: "If the customer still wants to cancel after retention attempts, what is the next step?", options: ["Close the case without action", "Proceed with the cancellation process through CAPTCHAR", "Escalate to CS Manager", "Ask for a PAN Card"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1304, text: "In CAPTCHAR, which folder should be selected to begin the cancellation process?", options: ["Post-delivery folder", "Pre-delivery folder", "Refund folder", "Escalation folder"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1305, text: "Which subfolder should be selected within the Pre-delivery folder?", options: ["Track my order", "I want to cancel my order", "Update my address", "Change payment mode"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1306, text: "After selecting the subfolder, which option should be selected next?", options: ["Order cancelled successfully", "Order not cancelled, DTSS guided", "Refund processed", "Escalation not required"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1307, text: "For in-house cases, which queue should be selected?", options: ["Escalation Desk, Partner iLEADS", "Escalation Desk, In-house", "Refund Queue", "SCM Queue"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1308, text: "For iLEADS partner cases, which queue should be selected?", options: ["Escalation Desk, In-house", "Escalation Desk, Partner iLEADS", "Refund Queue", "Finance Queue"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1309, text: "What disposition should be selected for in-house cases?", options: ["Attempted ED Partner", "Attempted ED In-house", "Closed", "ED Attempted"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1310, text: "What disposition should be selected for iLEADS partner cases?", options: ["Attempted ED In-house", "Attempted ED Partner", "Closed", "Escalated"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1311, text: "Under Escalation Reason, what should be selected at Level 1?", options: ["Refund related", "Cancellation related", "Delivery related", "Pickup related"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1312, text: "Under Escalation Reason, what should be selected at Level 2?", options: ["Delay", "Others", "Refund pending", "Address issue"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1313, text: "What should be mentioned in the Remarks field for this scenario?", options: ["Customer not reachable", "Doorstep refusal", "Address mismatch", "Product damaged"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1314, text: "What TAT should be shared with the customer after the disposition is completed?", options: ["12–24 hours", "24–48 hours", "3–5 days", "7 days"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1315, text: "Once the order is marked \"Return to Seller,\" what happens next?", options: ["The case is closed with no further action", "The refund will be initiated as per the applicable process", "The customer must contact the courier", "The order is auto-cancelled without refund"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const WARRANTY_QUIZ_POOL: QuizQuestion[] = [
  { id: 1401, text: "What is the first step when handling a warranty-related issue?", options: ["Call the seller directly", "Check the product warranty on the Product Detail Page (PDP)", "Initiate the RPI process", "Deny the request as per policy"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1402, text: "How do we determine whether the product is within warranty?", options: ["By checking the seller's rating", "By calling the customer care team", "By calculating the warranty period from the customer's delivery date", "By checking the product's manufacturing date"], correctIndex: 2, explanation: "See the ED training material for this topic." },
  { id: 1403, text: "What should the advisor do if the product is out of the warranty period?", options: ["Initiate the RPI process immediately", "Politely inform the customer the warranty has expired and deny the request as per policy", "Escalate to the seller regardless", "Offer a refund automatically"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1404, text: "What should the advisor do if the product IS within the warranty period?", options: ["Deny the request", "Click on \"Sold By\" on the PDP, copy the Seller Code from the URL, and search for the seller in the Seller Management System", "Directly initiate RPI", "Ask the customer to contact the seller themselves"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1405, text: "Where is the Seller Code found?", options: ["In the customer's order confirmation email", "In the URL after clicking \"Sold By\" on the PDP", "In the Seller Management System search bar", "On the product packaging"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1406, text: "Where do we search for the seller once we have the Seller Code?", options: ["Seller Management System", "Kapture CRM", "Google Search", "The customer's invoice"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 1407, text: "What is the first action once seller details are available?", options: ["Send a denial mail to the customer", "Call the seller using the contact number in the Seller Panel and explain the concern", "Close the ticket", "Initiate RPI immediately"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1408, text: "What should be done if the seller is not reachable by call?", options: ["Close the case with no action", "Deny the customer's request", "Send an email to the seller requesting verification of the warranty claim", "Initiate RPI right away"], correctIndex: 2, explanation: "See the ED training material for this topic." },
  { id: 1409, text: "How long do we wait for the seller's response?", options: ["48 hours", "12 hours", "72 hours", "24 hours"], correctIndex: 3, explanation: "See the ED training material for this topic." },
  { id: 1410, text: "What happens if the seller responds within 24 hours?", options: ["The case is closed without informing the customer", "Review the response, take appropriate action, and inform the customer of the outcome", "Initiate RPI regardless", "Escalate to a senior manager"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1411, text: "What happens if no response is received from the seller within 24 hours?", options: ["The case is auto-closed", "The customer is asked to wait indefinitely", "The RPI process is initiated", "The warranty is automatically denied"], correctIndex: 2, explanation: "See the ED training material for this topic." },
  { id: 1412, text: "What must be done after taking action on the case?", options: ["Delete the ticket", "Document all the actions taken", "Transfer the case to another team", "Wait for customer feedback before documenting"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1413, text: "Besides documentation, what else must be selected before closing the case?", options: ["A random disposition", "The appropriate disposition and ticket stage", "A follow-up date only", "Nothing else is required"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1414, text: "What is the final step before completing the case?", options: ["Escalate to the seller again", "Log the call correctly and click Submit", "Send a satisfaction survey", "Re-verify the warranty period"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1415, text: "Why is it important to follow this exact process for warranty cases?", options: ["It reduces call handling time only", "It ensures warranty-related requests are handled efficiently and in accordance with the SOP", "It is only a suggestion, not mandatory", "It avoids the need for seller contact"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const DSPD_QUIZ_POOL: QuizQuestion[] = [
  { id: 1501, text: "Once a customer raises a return request, what does the advisor confirm during the return flow?", options: ["Whether the customer wants NEFT or RFV refund", "Whether the customer requires a replacement or a refund", "Whether the customer's address is correct", "Whether the customer has a PAN Card"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1502, text: "After the return flow is completed, who is assigned to the case?", options: ["The Finance team", "The pickup team", "The SCM team", "The seller"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1503, text: "How many hours does the pickup team get to make a pickup attempt?", options: ["24 hours", "48 hours", "72 hours", "5 days"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1504, text: "What does DSPD stand for/mean in this context?", options: ["Delivery scheduled per day", "Out for pickup", "Damaged status pending decision", "Delivery status pending dispatch"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1505, text: "If DSPD is not marked, what does that indicate?", options: ["The product has been delivered", "The pickup has not been done yet", "The refund has been processed", "The order was cancelled"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1506, text: "What is the first thing an advisor should check when a customer complains the product hasn't been picked up?", options: ["The payment mode", "How many days have passed since RPU was initiated", "The seller's rating", "The customer's identity proof"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1507, text: "If RPU is more than five days old and DSPD is still not marked, how should this case be treated?", options: ["As a customer error", "As a process failure", "As a non-actionable case", "As a courier delay only"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1508, text: "What action should be taken when RPU is more than 5 days old and DSPD is not marked?", options: ["Escalate to SCM and wait", "Provide an immediate refund to the customer", "Deny the request", "Reschedule pickup only"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1509, text: "After initiating the refund in this scenario, what should the customer be asked to do?", options: ["Discard the product", "Keep the product safely in its brand packaging and return it whenever pickup is done", "Contact the courier directly", "Provide a PAN Card"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1510, text: "If it has been LESS than five days since RPU was initiated and DSPD is not yet marked, what should be done?", options: ["Provide immediate refund", "Escalate the concern to the SCM team for pickup and share a TAT of 48 hours", "Deny the request", "Cancel the order"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1511, text: "What TAT should be shared with the customer when escalating to SCM for pickup (less than 5 days case)?", options: ["24 hours", "48 hours", "5 days", "7 days"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1512, text: "What is the key timeline threshold in this SOP for determining process failure?", options: ["48 hours from order placement", "5 days from RPU initiation", "24 hours from DSPD marking", "7 days from delivery"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1513, text: "Why is an immediate refund given when RPU is more than 5 days old with DSPD not marked?", options: ["To close the case faster in the system", "Because it is treated as a process failure on the company's end", "Because the customer requested compensation", "Because the product is presumed lost"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1514, text: "What should the advisor inform the customer when initiating the refund in the process failure scenario?", options: ["That the refund will take 15 days", "That the refund is being initiated from our side and to keep the product safe until pickup", "That the order will be cancelled", "That they must contact the seller"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1515, text: "What is the overall goal of the DSPD Not Marked 5 Days SOP?", options: ["To deny all pending pickup cases", "To ensure timely resolution and adherence to the Escalation Desk SOP when pickups are delayed", "To automatically cancel orders", "To transfer all cases to Finance"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const REVERSE_PICKUP_QUIZ_POOL: QuizQuestion[] = [
  { id: 1601, text: "What does this module cover?", options: ["Cases where the customer requests a replacement", "Cases where the customer contacts repeatedly for pickup and RPU shows multiple failed attempts", "Cases where refund is delayed", "Cases where the order is RTO"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1602, text: "What is the first thing to check when a customer repeatedly complains about failed pickup?", options: ["The payment mode", "The ageing — number of days since RPU was initiated", "The seller's rating", "The customer's identity proof"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1603, text: "In most cases, what action is taken for multiple failed pickup attempts?", options: ["Deny the request", "Reschedule the reverse pickup", "Initiate refund immediately", "Escalate to Finance"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1604, text: "Does the rescheduling step apply to customers from Rajasthan?", options: ["Yes, always", "No, this rescheduling step does not apply to Rajasthan customers", "Only if the order is above ₹1,000", "Only for COD orders"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1605, text: "If the ageing is below 11 days, what action should be taken?", options: ["Initiate refund immediately", "Accept the case and escalate it to the SCM team for pickup rescheduling", "Deny the request", "Escalate to Finance"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1606, text: "What TAT should be shared with the customer when the case is escalated to SCM for rescheduled pickup (ageing below 11 days)?", options: ["24 hours", "48 hours", "5 days", "15 days"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1607, text: "If the ageing is 11 days or more and pickup is still not done, what action should be taken?", options: ["Reschedule again", "Initiate the refund", "Deny the request", "Escalate to Finance"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1608, text: "When the refund is initiated in the 11+ days ageing scenario, what should the customer be asked to do?", options: ["Discard the product", "Return the product", "Keep the product forever", "Contact the courier directly"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1609, text: "What should the advisor inform the customer once the refund is initiated in this scenario?", options: ["That the pickup will happen within 24 hours", "That the refund has been initiated", "That the order is cancelled", "That the case is escalated to Finance"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1610, text: "What is the key ageing threshold used to decide between rescheduling and refund in this module?", options: ["5 days", "11 days", "15 days", "48 hours"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1611, text: "Which team is contacted to reschedule the pickup when ageing is below 11 days?", options: ["Finance team", "SCM team", "Legal team", "Seller"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1612, text: "Why does the rescheduling step not apply to Rajasthan customers?", options: ["Because a different handling process applies to Rajasthan customers", "Because Rajasthan has no pickup service", "Because Rajasthan orders are always COD", "Because Rajasthan customers get automatic refunds"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 1613, text: "What determines whether a case is rescheduled or moved to refund in this SOP?", options: ["The payment mode", "The number of days since RPU initiation (ageing)", "The order value", "The courier partner"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1614, text: "If ageing is below 11 days, should a refund be initiated immediately?", options: ["Yes, always", "No, the case should be escalated to SCM for rescheduling first", "Only if the customer insists", "Only for prepaid orders"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1615, text: "What is the overall purpose of checking ageing before deciding the next action?", options: ["To determine the refund mode", "To ensure the correct action (reschedule vs. refund) is taken based on how long the pickup has been pending", "To validate the customer's identity proof", "To check the seller's details"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const PDWP_QUIZ_POOL: QuizQuestion[] = [
  { id: 1701, text: "What does PDWP stand for?", options: ["Product Delivered With Proof", "Product Delivered at Wrong Place", "Payment Delayed, Wrong Product", "Pickup Delayed, Wrong Product"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1702, text: "What does the handling process for PDWP cases primarily depend on?", options: ["The courier partner", "The payment mode", "The order value", "The customer's location"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1703, text: "For prepaid orders in a PDWP case, what is the first step?", options: ["Perform a cluster check immediately", "Escalate the case to the courier handling team", "Deny the request", "Initiate refund directly"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1704, text: "What TAT should be communicated to the customer for prepaid PDWP cases?", options: ["24 hours", "48 hours", "5 days", "15 days"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1705, text: "What should the advisor do while waiting for a response from the courier handling team?", options: ["Close the case", "Track the case until a response is received", "Escalate to Finance", "Perform a cluster check immediately"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1706, text: "If a response is received within 48 hours for a prepaid PDWP case, what should be done?", options: ["Ignore it and perform a cluster check anyway", "Proceed as per the courier team's update", "Escalate to SCM", "Deny the customer"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1707, text: "If NO response is received within 48 hours for a prepaid PDWP case, what should the advisor do?", options: ["Wait an additional 48 hours", "Perform the cluster check and take appropriate action as per the cluster result", "Deny the customer", "Escalate to Finance"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1708, text: "For COD and RFV PDWP cases, should the case be escalated over email?", options: ["Yes, always", "No, it should not be escalated over email", "Only after 48 hours", "Only for high-value orders"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1709, text: "For COD and RFV PDWP cases, what should the advisor do instead of emailing?", options: ["Perform the cluster check, wait for the response, and proceed with the appropriate action", "Escalate to the courier handling team", "Deny the request", "Escalate to Finance"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 1710, text: "Which order type requires escalation to the courier handling team in PDWP cases?", options: ["COD", "Prepaid", "RFV", "All order types"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1711, text: "Which order types require a cluster check without email escalation in PDWP cases?", options: ["Prepaid only", "COD and RFV", "All order types", "Only RFV"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1712, text: "What tool is used to determine the appropriate action in both PDWP scenarios eventually?", options: ["Seller Panel", "Cluster Check", "Data Bricks", "CC Panel"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1713, text: "In the prepaid PDWP scenario, when exactly is the cluster check performed?", options: ["Only if no response is received within 48 hours from the courier handling team", "Immediately, without waiting", "Only after refund is processed", "Never, it's only for COD/RFV"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 1714, text: "What is the key difference in process between Prepaid and COD/RFV PDWP cases?", options: ["There is no difference", "Prepaid cases involve escalation to the courier team first, while COD/RFV cases go straight to cluster check", "COD/RFV cases are escalated over email", "Prepaid cases skip the cluster check entirely"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1715, text: "Why is tracking the case important after escalating a prepaid PDWP case to the courier handling team?", options: ["To close the case immediately", "To ensure appropriate action is taken based on whether or not a response is received within 48 hours", "To update the customer's identity proof", "To validate the payment mode"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const APUC_QUIZ_POOL: QuizQuestion[] = [
  { id: 1801, text: "What does a customer typically report in an APUC case?", options: ["The product was never delivered", "The pickup has already been completed but the system still doesn't reflect the pickup status", "The refund amount is incorrect", "The order was cancelled without consent"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1802, text: "What should be reviewed before deciding the course of action in an APUC case?", options: ["Only the payment mode", "RPU remarks, order value, and location", "Only the seller details", "Only the customer's identity proof"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1803, text: "If RPU remarks show a valid failure reason such as OTP verified cancellation, what should the advisor do?", options: ["Process the refund immediately", "Deny the customer's request", "Escalate to SCM", "Reschedule pickup"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1804, text: "What should the customer be informed if the request is denied due to OTP verified cancellation?", options: ["That the product was never shipped", "That as per pickup history, the OTP was shared and the pickup was cancelled accordingly", "That the courier lost the product", "That a PAN Card is required"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1805, text: "If no OTP-related remarks are available and the order value is below ₹1,000, what action should be taken?", options: ["Escalate to SCM", "Proceed with the refund", "Deny the request", "Reschedule pickup"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1806, text: "If the customer belongs to Rajasthan OR the order value exceeds ₹1,000 (with no OTP remarks), what should be done?", options: ["Refund immediately", "Escalate the case to the SCM team and inform the customer of a 48-hour TAT", "Deny the request", "Ask for PAN Card"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1807, text: "Who should the concern be escalated to in this scenario, per the module?", options: ["Shubham", "Deepak", "Rahul Ahir", "Manpreet"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1808, text: "What TAT should be communicated to the customer when escalating to SCM in this scenario?", options: ["24 hours", "48 hours", "5 days", "15 days"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1809, text: "If SCM responds within 48 hours, what should the advisor do?", options: ["Ignore the response and refund anyway", "Proceed as per SCM's response", "Escalate further to Finance", "Deny the customer"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1810, text: "If no response is received from SCM within 48 hours, what action should be taken?", options: ["Continue waiting indefinitely", "Process the refund as per the SOP", "Deny the customer", "Escalate to CS Manager"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1811, text: "What order value threshold determines whether an APUC case is escalated to SCM (in absence of OTP remarks)?", options: ["₹500", "₹1,000", "₹2,000", "₹5,000"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1812, text: "Which customer location requires escalation to SCM regardless of order value (in absence of OTP remarks)?", options: ["Delhi", "Rajasthan", "Mumbai", "Kolkata"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1813, text: "What is the significance of \"OTP verified cancellation\" in RPU remarks?", options: ["It confirms the product was delivered", "It is a valid reason to deny the customer's pickup completion claim", "It automatically triggers a refund", "It requires escalation to Finance"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1814, text: "What three factors must always be reviewed before deciding action on an APUC case?", options: ["Payment mode, courier partner, seller rating", "RPU remarks, order value, and shipment location", "Customer's identity proof, PAN Card, address", "CAPTCHAR disposition, TAT, escalation reason"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1815, text: "What is the overall approach to handling APUC cases as described in this module?", options: ["Always refund immediately without checks", "Review RPU remarks, order value, and location, then take the appropriate action — deny, refund, or escalate to SCM accordingly", "Always escalate to SCM regardless of details", "Always deny the customer's claim"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const AGEING_DECISION_QUIZ_POOL: QuizQuestion[] = [
  { id: 1901, text: "What defines an \"11+ Ageing Case\" in this module?", options: ["Order delivered over 11 days ago", "Return pickup has been pending for over 11 days", "Refund pending for 11 days", "Customer complaint open for 11 days"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1902, text: "What should the advisor review first before deciding the next action on an 11+ ageing case?", options: ["The customer's identity proof", "The RPU history and number of pickup attempts", "The payment mode", "The seller details"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1903, text: "If pickup attempts are less than 6, what action should be taken?", options: ["Deny the request", "Initiate the refund as per the applicable process", "Escalate to SCM", "Reschedule for the 7th attempt"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1904, text: "If the courier has already made 6 pickup attempts and the customer contacts again, what should be done?", options: ["Deny the request immediately", "Reschedule the pickup for the 7th attempt", "Escalate to SCM directly", "Initiate refund without pickup"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1905, text: "Is compensation applicable when rescheduling the 7th pickup attempt?", options: ["Yes, always", "No, no compensation is applicable in this scenario", "Only for Rajasthan orders", "Only for orders above ₹1,000"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1906, text: "If the 7th pickup attempt also fails and the customer contacts again, what action should be taken?", options: ["Escalate to SCM immediately", "Deny the request and inform the customer that multiple pickup attempts have already been made", "Reschedule for an 8th attempt", "Process refund immediately"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1907, text: "Under what condition should a case be escalated to the SCM team?", options: ["Whenever the customer requests it", "When the customer appears genuine and pickup history shows repeated rescheduling without proper attempts or valid updates", "Only for COD orders", "Only after 15 days"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1908, text: "For Rajasthan customers or orders valued above what amount does the extended rescheduling rule apply?", options: ["₹500", "₹1,000", "₹2,000", "₹5,000"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1909, text: "For Rajasthan customers or orders above ₹1,000, up to how many days from RPU initiation can pickup be rescheduled?", options: ["11 days", "15 days", "20 days", "30 days"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1910, text: "Once a case exceeds 15 days of ageing (for Rajasthan/high-value orders), what should the advisor do?", options: ["Continue rescheduling indefinitely", "Deny any further pickup requests", "Escalate to SCM automatically", "Initiate refund immediately"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1911, text: "In exceptional cases where the customer appears genuine after 15 days, what can be done?", options: ["Nothing further can be done", "One final pickup attempt may be scheduled", "Refund must be denied permanently", "Escalate to Finance"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1912, text: "Before rescheduling this final exceptional pickup attempt, what must be confirmed with the customer?", options: ["That the product is packed and ready for pickup and someone will be available at the pickup location", "That the customer has a PAN Card", "That the customer agrees to NEFT refund", "That the customer's identity proof matches the pickup address"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 1913, text: "What is the applicable action if pickup attempts are less than 6 for a standard (non-Rajasthan, non-high-value) case?", options: ["Reschedule for 7th attempt", "Initiate the refund as per the applicable process", "Deny the request", "Escalate to SCM"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1914, text: "Which customer/order type gets extended rescheduling up to 15 days instead of the standard 6–7 attempt rule?", options: ["All COD orders", "Rajasthan customers or orders valued above ₹1,000", "All prepaid orders", "Orders with size issues"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 1915, text: "Why is it important to review pickup history before deciding refund, reschedule, denial, or escalation?", options: ["To determine the payment mode", "To ensure every case is handled correctly and consistently based on genuine attempts and customer situation", "To validate PAN Card details", "To check the seller's rating"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const AGEING_SCRIPTS_QUIZ_POOL: QuizQuestion[] = [
  { id: 2001, text: "This module covers what type of content related to 11+ ageing cases?", options: ["SCM escalation procedures", "Customer communication scripts for cases where pickup is not marked", "Refund calculation methods", "CAPTCHAR disposition codes"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2002, text: "What is the purpose of the first script covered in this module?", options: ["Escalation to SCM", "Polite denial / objection handling", "Offering compensation", "Requesting a PAN Card"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2003, text: "In the polite denial script, how many pickup attempts are referenced as already completed?", options: ["Five", "Seven", "Six", "Eight"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2004, text: "According to the script, what is stated as the maximum number of pickup attempts allowed?", options: ["Six", "Seven", "Eight", "Ten"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2005, text: "In the polite denial script, what does the advisor say after stating the pickup attempts are unsuccessful?", options: ["\"I will escalate this to my manager\"", "\"I'm afraid we won't be able to arrange another pickup\"", "\"Please contact the courier directly\"", "\"I will process the refund immediately\""], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2006, text: "If the customer threatens to escalate on social media or consumer court, what should the advisor's tone be?", options: ["Defensive and firm", "Calm and empathetic", "Dismissive", "Apologetic but non-committal"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2007, text: "In the escalation-threat script, how many pickup attempts does the advisor mention the courier has completed?", options: ["Seven", "Five", "Eight", "Six"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 2008, text: "In the escalation-threat script, what phrase does the advisor use to acknowledge the inconvenience?", options: ["\"This is not our fault\"", "\"I apologize for the inconvenience caused\"", "\"Please escalate if you wish\"", "\"There is nothing more I can do\""], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2009, text: "What is the topic of the third/final script covered in this module?", options: ["Denying the customer permanently", "Exceptional case — final pickup attempt", "Requesting NEFT details", "Cluster check explanation"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2010, text: "In the exceptional final attempt script, which pickup attempt number is being scheduled?", options: ["Seventh", "Eighth", "Ninth", "Sixth"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2011, text: "Before proceeding with the final exceptional pickup attempt, what must the advisor confirm with the customer?", options: ["The customer's PAN Card details", "That the product is packed and ready for pickup and someone is available at the pickup location", "The customer's bank account details", "The customer's preferred refund mode"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2012, text: "What does the advisor tell the customer will happen if this final (8th) attempt is unsuccessful?", options: ["Another attempt will be scheduled", "No further pickup attempts will be arranged", "The refund will be denied", "The case will be escalated to Finance"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2013, text: "What is the overall purpose of using these standardized scripts?", options: ["To end calls faster", "To ensure clear, consistent, and policy-compliant communication while maintaining professionalism", "To avoid documenting the case", "To replace the need for SOP knowledge"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2014, text: "In the polite denial script, what phrase does the advisor use to open the response?", options: ["\"This is our final decision\"", "\"I completely understand your concern\"", "\"Please don't escalate this\"", "\"As per company policy, no\""], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2015, text: "Why is it important to remain calm and empathetic even when a customer threatens escalation?", options: ["To avoid documenting the interaction", "To de-escalate the situation while maintaining a professional customer experience", "To avoid following SOP", "To end the call as quickly as possible"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const RFV_NEFT_QUIZ_POOL: QuizQuestion[] = [
  { id: 2101, text: "Is RFV to NEFT reversal permitted at the Level 1 support desk?", options: ["Yes, always", "No, it is not permitted at L1; it is only allowed at the Escalation Desk under specific scenarios", "Only for prepaid orders", "Only on customer request"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2102, text: "How many scenarios qualify for RFV to NEFT reversal as covered in this module?", options: ["Two", "Three", "Four", "Five"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2103, text: "What is Scenario 1 for RFV to NEFT reversal?", options: ["Social Tag", "COD Block", "Customer unable to use RFV", "Address mismatch"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2104, text: "In the COD Block scenario, why can the refund not be withheld?", options: ["The customer threatened legal action", "An eligible refund amount is already available in the customer's RFV wallet and we cannot withhold the customer's money", "The order was cancelled", "The customer provided a PAN Card"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2105, text: "What is Scenario 2 for RFV to NEFT reversal?", options: ["COD Block", "Social Tag", "Customer unable to use RFV", "Delivery delay"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2106, text: "In the Social Tag scenario, what does the customer typically state?", options: ["The refund is only available in the RFV wallet and they need it credited to their bank account instead", "The product was never delivered", "The order was cancelled without consent", "The refund amount is incorrect"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 2107, text: "What is Scenario 3 for RFV to NEFT reversal?", options: ["COD Block", "Social Tag", "Customer unable to use RFV amount", "Refund already processed"], correctIndex: 2, explanation: "See the ED training material for this topic." },
  { id: 2108, text: "In Scenario 3, why does the customer contact support?", options: ["They want a replacement instead", "They are unable to use their available RFV amount, e.g., their wallet or account is no longer accessible", "They want to change their address", "They want to cancel the order"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2109, text: "Across all three scenarios, what is a common requirement before processing the refund?", options: ["Refund must be processed immediately without checks", "The case must be eligible as per the SOP", "Customer must submit a PAN Card", "Customer must raise a complaint on social media"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2110, text: "What is the first step in the process common to all three scenarios?", options: ["Process refund via NEFT directly", "Send an email to the SPOC to cancel the available RFV amount", "Escalate to CS Manager", "Close the case in CAPTCHAR"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2111, text: "After the RFV amount is cancelled via SPOC, what happens next?", options: ["The case is closed with no further action", "The refund is processed through NEFT as per the SOP", "The customer is asked to reapply", "The order is marked RTO"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2112, text: "Who is authorized to carry out validation for RFV to NEFT reversal cases?", options: ["Only the In-house Escalation Team", "Partner Escalation Desk Advisors", "Level 1 support desk", "Any CX advisor"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 2113, text: "Are Partner Escalation Desk Advisors authorized to process an RFV to NEFT reversal?", options: ["Yes, always", "No, they are not authorized", "Only with CS Manager approval", "Only for COD Block cases"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2114, text: "What must be validated before initiating an RFV to NEFT reversal?", options: ["The customer's identity proof only", "That the case is eligible as per the SOP", "The customer's social media handle", "The seller's details"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2115, text: "What is the overall purpose of the RFV to NEFT reversal process?", options: ["To deny refunds in special cases", "To ensure eligible customers can receive their refund via NEFT when RFV wallet credit is not usable or appropriate", "To replace NEFT refunds with RFV wallet credit", "To automatically close all refund cases"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const OBJECTION_HANDLING_QUIZ_POOL: QuizQuestion[] = [
  { id: 2201, text: "Why are customers reaching the Escalation Desk often frustrated?", options: ["They dislike the brand", "They have already spoken with multiple advisors or are dissatisfied with the resolution provided", "They want a discount", "They are testing the support process"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2202, text: "What is one key benefit of effective objection handling?", options: ["It shortens call duration only", "It builds customer trust and loyalty and turns negative experiences into positive outcomes", "It avoids the need for SOPs", "It eliminates the need for escalation"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2203, text: "How many steps are in the objection handling technique described?", options: ["Three", "Four", "Five", "Six"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2204, text: "What is Step 1 of the objection handling technique?", options: ["Acknowledgement", "Active Listening", "Clarification", "Resolution"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2205, text: "During Active Listening, what should the advisor do?", options: ["Interrupt to speed up the call", "Allow the customer to explain their concern without interrupting and demonstrate empathy", "Immediately offer a resolution", "Transfer the call to L1"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2206, text: "Why is Active Listening important according to the training?", options: ["It reduces call handling time", "Many customers simply want to feel heard before accepting a resolution", "It avoids the need for documentation", "It replaces the need for SOP compliance"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2207, text: "What is Step 2 of the objection handling technique?", options: ["Clarification", "Acknowledgement", "Resolution", "Escalation"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2208, text: "Which of the following is an example of Acknowledgement?", options: ["\"Please hold while I check\"", "\"I understand your concern\" or \"I can understand why this would be frustrating\"", "\"That's not possible\"", "\"Please contact the courier\""], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2209, text: "What is the purpose of Acknowledgement in objection handling?", options: ["To end the call quickly", "To reassure the customer that the advisor is listening and taking ownership of the conversation", "To avoid providing a resolution", "To transfer the case to ED"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2210, text: "What is Step 3 of the objection handling technique?", options: ["Resolution", "Active Listening", "Clarification", "Acknowledgement"], correctIndex: 2, explanation: "See the ED training material for this topic." },
  { id: 2211, text: "What should the advisor do during the Clarification step?", options: ["Ask relevant probing questions, summarize the concern, and confirm understanding", "Immediately close the case", "Skip to providing the resolution", "Ask the customer to call back later"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 2212, text: "Why is the Clarification step important?", options: ["It reduces AHT (average handling time)", "It helps avoid misunderstandings and ensures the correct resolution is provided", "It is only needed for refund cases", "It replaces the need for SOP"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2213, text: "What is Step 4 of the objection handling technique?", options: ["Clarification", "Acknowledgement", "Resolution", "Active Listening"], correctIndex: 2, explanation: "See the ED training material for this topic." },
  { id: 2214, text: "If an immediate resolution isn't possible during the Resolution step, what should the advisor do?", options: ["Avoid discussing next steps", "Clearly explain the next steps, applicable TAT, and what the customer can expect", "Make commitments not supported by the process", "End the call without explanation"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2215, text: "According to the training, what is effective objection handling ultimately about?", options: ["Winning the argument with the customer", "Understanding the customer's concern, communicating clearly, and providing the right resolution while staying compliant with SOP", "Closing the case as fast as possible", "Avoiding all customer objections"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const SAYING_NO_QUIZ_POOL: QuizQuestion[] = [
  { id: 2301, text: "When denying a customer's request, what type of language should always be used?", options: ["Formal legal language", "Positive and polite language", "Technical jargon", "Blunt and direct language"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2302, text: "Even when a request cannot be fulfilled, what should the advisor ensure?", options: ["The call ends quickly", "The customer's concern is acknowledged and they feel respected", "The customer is transferred to another team", "The customer signs a disclaimer"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2303, text: "Instead of simply saying \"no,\" what should the advisor do?", options: ["Stay silent", "Explain the reason behind the decision by referring to the applicable policy or SOP", "Transfer the call immediately", "Offer a compensation without reason"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2304, text: "Why is it important to explain the reason behind a denial?", options: ["It reduces call duration", "When customers understand why a request cannot be fulfilled, they're more likely to accept the resolution", "It is required for CAPTCHAR documentation only", "It avoids the need for SOP compliance"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2305, text: "Whenever a customer's original request cannot be accommodated, what should the advisor do?", options: ["End the call", "Offer alternatives or guide them toward the next available option/next steps", "Escalate to CS Manager automatically", "Repeat the denial firmly"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2306, text: "What does offering alternatives help maintain?", options: ["Faster AHT", "Customer confidence and demonstrates ownership", "Lower escalation volume", "Reduced TAT"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2307, text: "Since customers reaching the ED have already spoken to Level 1, what should the advisor avoid doing at call opening?", options: ["Introducing themselves", "Asking the customer to repeat everything from the beginning", "Confirming the concern", "Being polite"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2308, text: "Instead of asking the customer to repeat their issue, what should the advisor do?", options: ["Ask for the order ID again", "Begin by acknowledging the information already available from the previous interaction", "Transfer back to L1", "Ask the customer to hold"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2309, text: "In the example call opening, what does the advisor say after introducing themselves?", options: ["Please explain your issue from the start", "\"As I understand from my colleague, you're facing a [X] issue. Is there anything I may have missed?\"", "Please hold while I check your order", "Your request has been denied"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2310, text: "What does this type of call opening demonstrate to the customer?", options: ["That the advisor is new to the team", "That the advisor has reviewed the case before calling, creating a collaborative and professional tone", "That the case will be escalated further", "That the call will be transferred"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2311, text: "What tone should the call opening create from the very beginning?", options: ["Defensive", "Collaborative and professional", "Formal and distant", "Apologetic"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2312, text: "According to this module, effective communication at the ED is about providing the right resolution AND:", options: ["Closing the call as fast as possible", "Delivering it with clarity, empathy, and professionalism", "Avoiding all customer objections", "Following a script word-for-word"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2313, text: "What is the risk of simply telling a customer \"no\" without explanation?", options: ["The case will auto-close", "The customer is less likely to accept or understand the resolution", "The case will be escalated to SCM", "Nothing, it's an acceptable practice"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2314, text: "Why should the advisor acknowledge the customer's concern even during a denial?", options: ["To delay the call", "To ensure the customer feels respected throughout the conversation", "To avoid documenting the case", "To transfer ownership to L1"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2315, text: "What is the overall goal of following proper denial communication and call-opening techniques?", options: ["To reduce the number of escalations received", "To deliver resolutions with clarity, empathy, and professionalism while maintaining customer trust", "To avoid using CAPTCHAR", "To skip SOP references"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const POWER_STATEMENTS_QUIZ_POOL: QuizQuestion[] = [
  { id: 2401, text: "What are power statements?", options: ["Technical scripts read word-for-word", "Confident, positive, and reassuring phrases that help take ownership of the conversation", "Formal legal disclaimers", "Apology templates"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2402, text: "What do power statements show the customer?", options: ["That the advisor is following a strict script", "That the advisor is listening, understands their concern, and is committed to helping", "That the call will be transferred", "That the resolution will take longer than usual"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2403, text: "When are power statements especially useful?", options: ["During routine, non-escalated calls only", "During escalated conversations where the customer may be frustrated, upset, or asking for a senior advisor", "Only during refund calls", "Only during account deletion calls"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2404, text: "Which power statement acknowledges the customer's expectation and helps build rapport?", options: ["\"Please hold\"", "\"I completely understand why you'd want that\"", "\"That's not possible\"", "\"Please contact the courier\""], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2405, text: "Which power statement is a simple but confident way to reassure the customer you're there to help?", options: ["\"I'll transfer you now\"", "\"We are happy to help\"", "\"Please wait\"", "\"This is not in our policy\""], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2406, text: "Which power statement should be used when the resolution may take some time?", options: ["\"We are happy to help\"", "\"As much as I'd love to help, I assure you I'll get this done as quickly as possible\"", "\"I completely understand why you'd want that\"", "\"Thanks for bringing this to our attention\""], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2407, text: "What does the statement \"As much as I'd love to help, I assure you I'll get this done as quickly as possible\" show?", options: ["Refusal to help", "Willingness to help while setting the right expectations", "That the request is denied", "That the case will be closed"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2408, text: "Which power statement demonstrates ownership and gives the customer confidence their concern is being handled seriously?", options: ["\"We are happy to help\"", "\"Thanks for bringing this to our attention. I'll take this forward and ensure it's resolved\"", "\"I completely understand why you'd want that\"", "\"Please hold the line\""], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2409, text: "In the practical example about a delayed pickup, what should the advisor avoid saying?", options: ["\"Please wait\"", "\"I understand there's a delay in the pickup\"", "\"I'm here to support you\"", "\"I'll provide the best possible resolution\""], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 2410, text: "What is the recommended power statement for a customer upset about a delayed pickup?", options: ["\"Please wait, it will happen eventually\"", "\"I understand there's a delay in the pickup. I'm here to support you and provide the best possible resolution\"", "\"There's nothing I can do about the delay\"", "\"Contact the courier directly\""], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2411, text: "Why does the power statement response sound better than simply saying \"please wait\"?", options: ["It is shorter", "It sounds more confident, empathetic, and reassuring", "It avoids giving any information", "It ends the call faster"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2412, text: "What is one overall benefit of using power statements consistently?", options: ["Reduces the need for SOP compliance", "Builds customer trust and reduces objections", "Eliminates the need for escalation", "Shortens TAT automatically"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2413, text: "Power statements are most effective when combined with which broader skill discussed earlier?", options: ["Cluster Check usage", "Empathy and effective communication", "CAPTCHAR navigation", "POC identification"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2414, text: "What type of customer experience do power statements help create, especially during escalated calls?", options: ["A scripted and robotic experience", "A more professional and trustworthy customer experience", "A faster but impersonal experience", "A defensive experience"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2415, text: "What is the key difference a power statement makes compared to a generic response like \"please wait\"?", options: ["It provides a discount", "It demonstrates confidence, empathy, and reassurance rather than a passive reply", "It transfers the call", "It skips the SOP process"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const REVIEWING_ESCALATED_CASE_QUIZ_POOL: QuizQuestion[] = [
  { id: 1501, text: "According to the training, in how many ways can an escalation desk advisor receive a case?", options: ["One way", "Two ways", "Three ways", "Four ways"], correctIndex: 1, explanation: "The advisor may receive a case in two ways — a live transfer call from Level 1, or a case already assigned to the BIN." },
  { id: 1502, text: "What is the first way an escalation desk advisor may receive a case?", options: ["An email from the customer", "A live transfer call from the Level 1 team", "A case flagged by QA", "A callback request from social media"], correctIndex: 1, explanation: "The first scenario is a live transfer call from the Level 1 team." },
  { id: 1503, text: "What is the second way an escalation case reaches the advisor?", options: ["A case already assigned to their BIN for review and resolution", "A walk-in complaint", "A supervisor manually forwards it", "A random audit pick"], correctIndex: 0, explanation: "The second scenario is a case that is already assigned to the advisor's BIN for review and resolution." },
  { id: 1504, text: "Before learning how a case is reviewed, what does the training say the learner should already understand?", options: ["How to close a ticket", "What the escalation desk is and where escalation cases come from", "How refunds are processed", "The BIN assignment algorithm"], correctIndex: 1, explanation: "Learners should already understand what the escalation desk is and where escalation cases come from." },
];

const NON_CONNECT_HANDLING_QUIZ_POOL: QuizQuestion[] = [
  { id: 1601, text: "Who handles live transfer calls escalated by a Level 1 Advisor?", options: ["L1 Advisors", "L2 I-Leads Advisors", "In-house Escalation Team", "Grievance Team"], correctIndex: 1, explanation: "L2 I-Leads Advisors handle live transfer calls escalated by a Level 1 Advisor." },
  { id: 1602, text: "What must the Escalation Desk Advisor confirm with the L1 Advisor before the call is handed over?", options: ["Payment method, delivery date, and order value", "Customer's address, email, and phone number", "Customer's name, preferred language, and suborder", "Case ID, SOP reference, and disposition code"], correctIndex: 2, explanation: "The advisor must confirm the customer's name, preferred language, and suborder before handover." },
  { id: 1603, text: "Which sources feed cases into the in-house Escalation Desk queue?", options: ["Only live call transfers", "Social media, ORM, NCH, grievance, and care mailbox", "Walk-in store complaints", "Random QA audits"], correctIndex: 1, explanation: "Cases come from Social Media, ORM, NCH, Grievance, and the Care Mailbox." },
  { id: 1604, text: "What is Step 1 in handling an already-assigned escalation case?", options: ["Review the reason for escalation", "Communicate the resolution", "Take action as per the SOP", "Close the case in CAPTCHER"], correctIndex: 0, explanation: "Step 1 is reviewing the reason for escalation." },
  { id: 1605, text: "Why is reviewing the case history and email communication (Step 2) important?", options: ["It speeds up the disposition process", "It's required only for exception cases", "It gives complete context, prevents duplicate questioning, and helps make the right decision", "It's optional if the customer is on a call"], correctIndex: 2, explanation: "It gives complete context, prevents duplicate questioning, and helps make the right decision." },
  { id: 1606, text: "What should be done if a case falls under an exception during Step 3?", options: ["Escalate it further to L1", "Obtain necessary approval and document the reason in case remarks", "Close the case immediately without action", "Ignore the SOP and use judgment"], correctIndex: 1, explanation: "Necessary approval must be obtained and the reason documented clearly in case remarks." },
  { id: 1607, text: "Where is the resolution shared when email communication is required, to ensure official confirmation and documentation?", options: ["Personal email", "CAPTCHER", "WhatsApp", "SMS gateway"], correctIndex: 1, explanation: "The resolution is shared through CAPTCHER to ensure official confirmation and documentation." },
  { id: 1608, text: "What disposition should be selected in CAPTCHER for resolved cases?", options: ["Closed", "Pending", "Escalated", "On Hold"], correctIndex: 0, explanation: "Resolved cases should be marked with the Closed disposition." },
];

const SECOND_NON_CONNECT_REFUND_QUIZ_POOL: QuizQuestion[] = [
  { id: 1701, text: "How should the advisor make the first contact attempt with the customer?", options: ["Email only", "Kapture", "SMS", "WhatsApp"], correctIndex: 1, explanation: "The first contact attempt is made via Kapture." },
  { id: 1702, text: "If the customer is not reachable on the first attempt, when should the next call be scheduled?", options: ["Immediately retry", "The next business day", "Later the same day", "After 48 hours"], correctIndex: 2, explanation: "The next call attempt should be scheduled for later the same day." },
  { id: 1703, text: "If the resolution is not available and the customer remains unavailable, which disposition should be selected?", options: ["Closed", "ED attempted", "Awaiting refund", "ACR"], correctIndex: 1, explanation: "The disposition should be set to ED Attempted." },
  { id: 1704, text: "When documents/clarification are requested from the customer, which disposition is used?", options: ["Closed, in both cases", "ED attempted, always", "ACR ED in-house or ACR ED partner, based on the handling team", "Awaiting refund, always"], correctIndex: 2, explanation: "Either ACR ED In-house or ACR ED Partner is used, depending on which team is handling the case." },
  { id: 1705, text: "How is the second call attempt made if the customer wasn't reached the first time?", options: ["Kapture auto-dialer", "ED manual calling", "Level 1 callback queue", "SMS follow-up"], correctIndex: 1, explanation: "The second attempt is made via ED manual calling." },
  { id: 1706, text: "If the customer is still unreachable on the second attempt and the resolution IS available, what disposition is updated after sending it via Kapture?", options: ["CLOSED", "ED attempted", "ACR ED partner", "Awaiting refund"], correctIndex: 0, explanation: "Once the resolution is sent via Kapture, the disposition is updated to CLOSED." },
  { id: 1707, text: "If additional documents are required and the case belongs to ILEADS escalations, which disposition is used?", options: ["CLOSED", "ED attempted", "ACR ED in-house", "ACR ED partner"], correctIndex: 3, explanation: "ILEADS escalation cases requiring documents use the ACR ED Partner disposition." },
  { id: 1708, text: "Once a refund case is marked as approved for refund stage, what should the advisor do first?", options: ["Close the case immediately", "Verify that all required actions have been completed", "Send the refund amount manually", "Contact the customer for confirmation"], correctIndex: 1, explanation: "The advisor should first verify that all required actions have been completed." },
  { id: 1709, text: "For in-house refund cases, which Kapture disposition should be selected?", options: ["CLOSED", "ED partner, awaiting refund", "ED in-house, awaiting refund", "ACR ED in-house"], correctIndex: 2, explanation: "In-house refund cases use the 'ED in-house, awaiting refund' disposition." },
  { id: 1710, text: "Why is selecting the correct disposition important for refund cases?", options: ["It speeds up the customer's refund by one day", "It's only needed for ILEADS cases", "It automatically closes the case", "It ensures accurate tracking, seamless refund processing, and proper reporting"], correctIndex: 3, explanation: "The correct disposition ensures accurate tracking, seamless refund processing, and proper reporting." },
];


const COURIER_CHARGE_QUIZ_POOL: QuizQuestion[] = [
  { id: 2001, text: "What does a \"Courier Boy Extra Charge\" case refer to?", options: ["A discount offered by the delivery agent", "An unauthorized or informal fee collected by the delivery agent at the doorstep, not listed on the official invoice", "A charge added by the customer during checkout", "A fee charged by the seller for packaging"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2002, text: "Is the extra amount collected by the delivery agent sanctioned by the company?", options: ["Yes, it's a standard COD handling fee", "No, it's an unauthorized amount not sanctioned by the company", "Yes, but only for heavy items", "It depends on the customer's location"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2003, text: "What are the two ways a Courier Boy Extra Charge case can reach the Escalation Desk (ED)?", options: ["Only through direct customer emails", "Transferred from another team (e.g., L1 advisor) or received directly in the ED advisor's queue/bin", "Only through social media complaints", "Only through the Seller Management System"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2004, text: "By the time the case reaches the ED advisor, what has already been done?", options: ["The refund has already been processed", "The folder (issue category) is already selected", "The customer has already been called", "The case has already been closed"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2005, text: "What is the folder path for this case as covered in earlier trainings?", options: ["Pre-Delivery → Others → Courier Boy Extra Charge", "Post Delivery → Others → Proof Available / Proof Not Available", "Refund/Replacement Follow-up → Others", "Post Delivery → Return/Replace my Product"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2006, text: "What is the single most important factor that decides how the case proceeds?", options: ["The customer's order value", "Whether the customer has proof of the extra payment or not", "The customer's location", "The delivery agent's name"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2007, text: "What counts as valid proof from the customer?", options: ["Only a notarized affidavit", "A payment screenshot, physical receipt, photo of cash handed over, or any payment confirmation", "Only a bank statement", "Only a written complaint letter"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2008, text: "If the customer has proof, what does the advisor do?", options: ["Deny the case immediately", "Ask the customer to share the proof, then escalate using it as supporting evidence", "Ignore the proof and proceed as usual", "Forward the proof to the courier company directly"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2009, text: "If the customer does NOT have proof, does the case still proceed?", options: ["No, the case is closed immediately", "Yes — it's noted that no proof is available, and the case still proceeds based on the customer's word and case details", "No, the customer must file a police report first", "Yes, but only after 30 days"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2010, text: "Who does the ED advisor escalate the case to, and through which system?", options: ["To the seller, through the Seller Management System", "To Shubham, through Kapture", "To the customer, through SMS", "To the courier company, through a phone call only"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2011, text: "What details must the escalation mail include?", options: ["Only the customer's name", "Order details, the exact extra amount charged, and whether proof was available (with proof attached if available)", "Only the delivery agent's name", "Only the refund amount"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2012, text: "If the claim is denied, what does the advisor share with the customer, and how?", options: ["A cold rejection email only", "A \"soft denial\" — calling the customer directly to explain politely; if unreachable, a mail is sent instead", "No communication is sent", "A generic auto-reply"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2013, text: "If the customer is not reachable by call after a denial, what happens?", options: ["The case is left open indefinitely", "A mail is sent to the customer explaining the same denial in writing", "The case is escalated further to a senior manager", "The case is marked as resolved without informing the customer"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2014, text: "If the claim is approved for a refund, what does the advisor do next?", options: ["Directly transfer money manually", "Fill the EOD and submit it", "Ask the customer to raise a fresh complaint", "Close the case without any further action"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2015, text: "What disposition is selected after the EOD is filled and submitted?", options: ["Case Closed", "Awaiting Refund Confirmation", "Refund Denied", "Pending With Customer"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const ESCALATION_REASONS_QUIZ_POOL: QuizQuestion[] = [
  { id: 2101, text: "Why is selecting the correct escalation reason important?", options: ["It's just a formality with no real impact", "It tells us exactly what kind of issue we're dealing with, so it gets routed and resolved correctly and quickly", "It only affects how fast the advisor gets paid", "It determines the customer's refund amount"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2102, text: "When should \"Incomplete Query / Details Not Found\" be selected?", options: ["When the customer wants a refund", "When the customer's query is unclear, or there's no relevant information or product details available to work with", "When the product is out of warranty", "When the order is cancelled"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2103, text: "What should be done before selecting \"Return (Product Related)\" as the escalation reason?", options: ["Nothing, select it immediately", "First handle the case as per the SOP — follow the standard return process for that scenario", "Ask the customer to cancel the order instead", "Transfer the case to another team"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2104, text: "When should \"Refund Delay (Dispute)\" be selected?", options: ["When the customer wants to return a product", "When the customer is facing any issue related to a delayed or disputed refund", "When the pickup hasn't happened", "When the product is delivered to the wrong address"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2105, text: "When should \"Delay in Pickup\" be selected?", options: ["When a refund is delayed", "When the customer is facing any issue related to a delayed pickup, such as a return or replacement pickup that hasn't happened on time", "When the order is still pre-delivery", "When proof of extra charge is unavailable"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2106, text: "When should \"Pre Delivery\" be selected as the escalation reason?", options: ["When the product has already been delivered and returned", "When the customer is facing any issue related to their order before delivery, and the case is still within SLA", "When the customer wants a refund via NEFT", "When the case involves cyber crime"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2107, text: "When should \"Courier Boy Extra Charge\" be selected?", options: ["When the customer disputes the product price", "When the delivery agent charged the customer an extra amount beyond what was actually due", "When the pickup is delayed", "When the refund voucher amount is incorrect"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2108, text: "When should \"Cyber Crime / Junk Cases\" be selected?", options: ["When the customer asks for a refund", "When the escalation team receives junk mail or spam in their mailbox that isn't a genuine customer concern", "When the product is out of warranty", "When the customer threatens legal action"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2109, text: "Under which situations should \"RPI Denied\" be selected?", options: ["Only when the customer wants a replacement", "When sharing a denial with the customer for reasons like PDWP, an empty parcel, or WPD (wrong product delivered)", "Only when the pickup fails", "When the refund is processed successfully"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2110, text: "When should \"Others\" be selected as the escalation reason?", options: ["When the case fits perfectly into one of the other categories", "When it's a product-related or seller-related query that doesn't fit into any of the other categories covered", "When the customer wants to cancel the order", "When proof of payment is available"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2111, text: "What does PDWP stand for, and when is it selected?", options: ["Product Damaged Without Packaging; selected when the product arrives damaged", "Product Delivered to Wrong Place; selected when the customer never actually received the product and a refund is being processed", "Payment Delayed Without Prior notice; selected for refund delays", "Product Denied With Proof; selected when proof is rejected"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2112, text: "When should \"Cancellation Related\" be selected?", options: ["When the customer wants a replacement", "When the order is cancelled by the customer, or when the product is RTO (Return to Origin)", "When the refund is delayed", "When proof is not available"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2113, text: "When should \"RFV to NEFT\" be selected?", options: ["When the customer wants the refund voucher instead of NEFT", "When the customer doesn't want their refund as a refund voucher and instead requests it via NEFT directly to their bank account", "When the product is within warranty", "When the pickup has failed multiple times"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2114, text: "When should \"Pending with Customer\" be selected?", options: ["When the case is fully resolved", "When we've asked the customer to share a document or relevant information via mail and are awaiting their response", "When the customer has already provided all details", "When the product has been picked up successfully"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2115, text: "When should \"APUC\" be selected?", options: ["When the pickup has not been attempted at all", "When the product pickup has actually been completed, but the system hasn't been updated to reflect that pickup status", "When the customer refuses the pickup", "When the refund voucher is issued instead of NEFT"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const ACCOUNT_DELETION_QUIZ_POOL: QuizQuestion[] = [
  { id: 2201, text: "What is the first step an ED advisor takes when handling an account deletion case?", options: ["Immediately escalate to Shubham without gathering details", "Coordinate with the customer to understand the exact issue they are facing with their account deletion request", "Delete the account directly", "Inform the customer the request is denied"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2202, text: "After gathering the necessary details from the customer, what does the advisor inform them?", options: ["That the account has already been deleted", "That their concern is being escalated, and they will receive an update within 24 hours", "That they need to raise a fresh complaint", "That the case cannot be processed"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2203, text: "Who does the ED advisor send an email to for account deletion cases?", options: ["The customer's registered email", "Shubham", "The Seller Management System", "The RMT team"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2204, text: "What must the email to Shubham clearly mention?", options: ["Only the customer's name", "The reason and the specific issue the customer is facing", "Only the order ID", "The customer's bank details"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2205, text: "Who handles the account deletion case going forward after the email is sent?", options: ["The L1 advisor", "Shubham", "The customer themselves", "The RMT team"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2206, text: "What is the ED advisor's responsibility after escalating the case to Shubham?", options: ["No further action is needed", "Keep the ticket updated until it's resolved", "Immediately close the ticket", "Transfer the case to another queue"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2207, text: "What disposition is selected if the case is handled by the in-house team?", options: ["Awaiting Refund Confirmation", "Attempted ED In-house", "Case Closed", "Pending with Customer"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2208, text: "What disposition is selected if the case is handled by the partner escalation team?", options: ["Attempted ED Partner", "Attempted ED In-house", "RPI Denied", "Cancellation Related"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 2209, text: "What escalation reason is marked for account deletion cases?", options: ["Incomplete Query / Details Not Found", "Others", "Cyber Crime / Junk Cases", "Pending with Customer"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2210, text: "What is the overall approach emphasized for handling account deletion escalations?", options: ["Slow and cautious, avoiding customer contact", "Clear, quick, and customer first", "Escalate only after multiple follow-ups", "Deny by default unless proof is provided"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

const EOD_QUIZ_POOL: QuizQuestion[] = [
  { id: 2301, text: "What does EOD stand for, and when is it used?", options: ["End of Day; used whenever a customer's refund cannot be processed through the online mode", "Estimated Order Date; used for delivery tracking", "End of Dispute; used for closing complaints", "Exception Order Data; used for flagging errors"], correctIndex: 0, explanation: "See the ED training material for this topic." },
  { id: 2302, text: "Where is every EOD filled?", options: ["In a physical register", "Inside CAPTCHA, under the dedicated EOD panel section", "In an Excel sheet shared via email", "On the Seller Management System"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2303, text: "Through which three modes does a refund go back to the customer?", options: ["Cash, Cheque, or Demand Draft", "Snapdeal Credits, UPI, or Bank Transfer (NEFT)", "Only through NEFT", "Only through Snapdeal Credits"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2304, text: "What three details are always needed for a bank account refund?", options: ["Customer's name, phone number, and address", "IFSC code, account number, and account holder's name", "PAN card, Aadhaar number, and email", "Order ID, ticket ID, and disposition"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2305, text: "How does the advisor verify the account number and IFSC code before filling the EOD?", options: ["By reading them back and asking the customer to confirm fully", "By calling the customer to confirm the last four digits of the account number and the IFSC code", "By verifying through the seller panel", "By sending an OTP to the customer"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2306, text: "When is \"NEFT Full Refund\" selected as the EOD use case?", options: ["When part of the amount was a voucher and part was COD", "When the customer's bank refund could not be processed online, so the full refund is completed manually through NEFT", "When a courier boy charged extra", "When the refund goes to Snapdeal wallet"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2307, text: "What does \"Partial Refund – NEFT\" cover?", options: ["A fully prepaid order refund", "A case where the voucher portion is already refunded, but the COD portion hasn't gone through yet — only the remaining COD amount is processed", "A case where the entire refund voucher failed", "A refund credited to Snapdeal wallet"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2308, text: "When is \"Courier Charges – NEFT\" used?", options: ["When the customer wants a replacement", "When a courier boy has collected extra charges from the customer at the time of delivery", "When the seller denies a warranty claim", "When the refund voucher balance is incorrect"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2309, text: "What is \"Partial Refund to Voucher Balance,\" and how often is it used?", options: ["Used frequently for all COD orders", "Rarely used; applies only when part of the refund voucher amount itself could not be processed", "Used only for prepaid full refunds", "Used only when proof is unavailable"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2310, text: "What must always be verified about the IFSC code before filling the EOD?", options: ["It should match the customer's PAN card", "It should always be cross-checked on Google before proceeding", "It should be confirmed via SMS only", "It doesn't need verification if the account number is correct"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2311, text: "Who approves an offline refund before the EOD can be filled?", options: ["The customer themselves", "The RMT team or the in-house team", "The Seller Management System", "The courier partner"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2312, text: "Through which two ways does approval reach the advisor?", options: ["Only through a phone call", "On mail as a reply, or on Kapture in the notes/remarks section marked as approved", "Only through SMS", "Only through the Seller Panel"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2313, text: "What must the customer confirmation mail (e.g., \"NEFT Refund Initiated\") always include?", options: ["Only the refund amount", "Customer's name, refund amount, refund initiation date, and turnaround time (TAT)", "Only the ticket ID", "Only the disposition status"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2314, text: "What disposition is set after the EOD is submitted, and what happens once the refund reflects?", options: ["\"Case Closed\" immediately; no further tracking needed", "\"Awaiting Refund Confirmation\"; once the refund reflects, a UTR is generated and the case is closed", "\"Pending with Customer\"; the case stays open indefinitely", "\"RPI Denied\"; the case is escalated further"], correctIndex: 1, explanation: "See the ED training material for this topic." },
  { id: 2315, text: "If a customer calls back saying they haven't received their refund, what determines the next step?", options: ["The customer's order value", "Whether the return ticket is still open or closed", "The refund mode selected", "The escalation reason marked earlier"], correctIndex: 1, explanation: "See the ED training material for this topic." },
];

// Fisher-Yates shuffle
function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Picks `count` random questions from a larger pool, and ALSO shuffles each picked question's
// own options (remapping correctIndex to match) -- so no two attempts, by anyone, ever look
// the same. Falls back to the full pool if it's smaller than `count`.
function pickRandomQuizSet(pool: QuizQuestion[], count: number): QuizQuestion[] {
  const picked = shuffleArray(pool).slice(0, Math.min(count, pool.length));
  return picked.map((q) => {
    const indexed = q.options.map((text, i) => ({ text, isCorrect: i === q.correctIndex }));
    const shuffledOptions = shuffleArray(indexed);
    return {
      ...q,
      options: shuffledOptions.map((o) => o.text),
      correctIndex: shuffledOptions.findIndex((o) => o.isCorrect),
    };
  });
}



function downloadQuizFile(questions: QuizQuestion[], videoTitle: string) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Quiz — ${videoTitle}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', Arial, sans-serif; background: #f6f6f7; color: #16181d; padding: 40px 20px; }
  .container { max-width: 720px; margin: 0 auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(22,24,29,0.10); }
  .header { background: linear-gradient(120deg, #E2231A, #A8170F); padding: 32px 40px; color: #fff; }
  .header h1 { font-size: 22px; font-weight: 800; letter-spacing: -0.3px; }
  .header p { font-size: 13px; opacity: 0.8; margin-top: 6px; }
  .badge { display: inline-block; background: rgba(255,255,255,0.2); border-radius: 20px; padding: 3px 12px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px; }
  .body { padding: 36px 40px; }
  .question { margin-bottom: 36px; }
  .question-number { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: #E2231A; margin-bottom: 8px; }
  .question-text { font-size: 16px; font-weight: 700; color: #16181d; margin-bottom: 16px; line-height: 1.5; }
  .options { display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px; }
  .option { display: flex; align-items: flex-start; gap: 10px; padding: 12px 16px; border: 1.5px solid #E7E8EB; border-radius: 10px; font-size: 14px; }
  .option.correct { border-color: #16A34A; background: #EAF7EF; }
  .option-label { font-weight: 800; color: #4B505C; min-width: 20px; }
  .option.correct .option-label { color: #16A34A; }
  .option-text { color: #16181d; line-height: 1.45; }
  .explanation { background: #FDECEA; border-left: 3px solid #E2231A; border-radius: 0 8px 8px 0; padding: 12px 16px; font-size: 13px; color: #4B505C; line-height: 1.5; }
  .explanation strong { color: #B91C12; }
  .divider { border: none; border-top: 1.5px solid #E7E8EB; margin: 0 0 36px; }
  .footer { text-align: center; padding: 20px; background: #F6F6F7; font-size: 12px; color: #878D99; border-top: 1px solid #E7E8EB; }
  @media print { body { background: #fff; padding: 0; } .container { box-shadow: none; border-radius: 0; } }
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <div class="badge">Escalation &amp; Quality</div>
    <h1>Knowledge Check — ${videoTitle}</h1>
    <p>Snapdeal Learning Hub &bull; Answer Key Included</p>
  </div>
  <div class="body">
    ${questions.map((q, qi) => {
      const labels = ["A", "B", "C", "D"];
      return `
      ${qi > 0 ? '<hr class="divider">' : ""}
      <div class="question">
        <div class="question-number">Question ${qi + 1} of ${questions.length}</div>
        <div class="question-text">${q.text}</div>
        <div class="options">
          ${q.options.map((opt, oi) => `
          <div class="option${oi === q.correctIndex ? " correct" : ""}">
            <span class="option-label">${labels[oi]}.</span>
            <span class="option-text">${opt}${oi === q.correctIndex ? " ✓" : ""}</span>
          </div>`).join("")}
        </div>
        <div class="explanation"><strong>Explanation:</strong> ${q.explanation}</div>
      </div>`;
    }).join("")}
  </div>
  <div class="footer">Generated by Snapdeal Learning Hub &bull; Escalation Department Training &bull; ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</div>
</div>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const safeTitle = videoTitle.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "");
  a.download = `${safeTitle}_Quiz_${new Date().toISOString().split("T")[0]}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

// --- Quiz Component ---
function VideoQuiz({ questions, videoTitle, onClose }: { questions: QuizQuestion[]; videoTitle: string; onClose: () => void }) {
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>(questions.map(() => null));
  const [showResult, setShowResult] = useState(false);
  const labels = ["A", "B", "C", "D"];
  const q = questions[currentQ];
  const isAnswered = selected !== null;

  const handleSelect = (idx: number) => {
    if (isAnswered) return;
    setSelected(idx);
    const newAnswers = [...answers];
    newAnswers[currentQ] = idx;
    setAnswers(newAnswers);
  };

  const handleNext = () => {
    if (currentQ < questions.length - 1) {
      setCurrentQ(currentQ + 1);
      setSelected(answers[currentQ + 1]);
    } else {
      setShowResult(true);
    }
  };

  const score = answers.filter((a, i) => a === questions[i].correctIndex).length;

  if (showResult) {
    return (
      <div className="flex flex-col items-center justify-center gap-6 p-8 text-center">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl font-black text-white ${score === questions.length ? "bg-[var(--color-green)]" : score > 0 ? "bg-primary" : "bg-muted-foreground"}`}>
          {score}/{questions.length}
        </div>
        <div>
          <h3 className="text-xl font-bold text-foreground">
            {score === questions.length ? "Perfect Score!" : score > 0 ? "Good effort!" : "Keep learning!"}
          </h3>
          <p className="text-muted-foreground text-sm mt-1">
            You answered {score} of {questions.length} questions correctly.
          </p>
        </div>

        <div className="w-full flex flex-col gap-3 max-w-md">
          {questions.map((question, qi) => {
            const correct = answers[qi] === question.correctIndex;
            return (
              <div key={qi} className={`flex items-start gap-3 text-left p-4 rounded-xl border ${correct ? "border-[var(--color-green)] bg-[var(--color-green-50)]" : "border-red-200 bg-red-50"}`}>
                <div className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${correct ? "bg-[var(--color-green)]" : "bg-primary"}`}>
                  {correct ? <Check className="w-3 h-3 text-white" /> : <X className="w-3 h-3 text-white" />}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Q{qi + 1}: {question.text}</p>
                  {!correct && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Correct: <span className="font-semibold text-[var(--color-green)]">{question.options[question.correctIndex]}</span>
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-3 flex-wrap justify-center">
          <Button
            onClick={() => downloadQuizFile(questions, videoTitle)}
            variant="outline"
            className="gap-2"
            data-testid="button-download-quiz"
          >
            <Download className="w-4 h-4" />
            Download Quiz
          </Button>
          <Button onClick={onClose} className="bg-primary hover:bg-primary/90" data-testid="button-close-quiz">
            Done
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-primary uppercase tracking-widest mb-1">Knowledge Check</p>
          <p className="text-sm text-muted-foreground">Question {currentQ + 1} of {questions.length}</p>
        </div>
        <div className="flex gap-1.5">
          {questions.map((_, i) => (
            <div key={i} className={`h-1.5 rounded-full transition-all ${i === currentQ ? "w-6 bg-primary" : i < currentQ ? "w-3 bg-[var(--color-green)]" : "w-3 bg-border"}`} />
          ))}
        </div>
      </div>

      <h3 className="text-lg font-bold text-foreground leading-snug">{q.text}</h3>

      <div className="flex flex-col gap-3">
        {q.options.map((opt, oi) => {
          const isSelected = selected === oi;
          const isCorrect = oi === q.correctIndex;
          let style = "border-border hover:border-primary/40 hover:bg-muted/40 cursor-pointer";
          if (isAnswered) {
            if (isCorrect) style = "border-[var(--color-green)] bg-[var(--color-green-50)] cursor-default";
            else if (isSelected) style = "border-red-400 bg-red-50 cursor-default";
            else style = "border-border opacity-50 cursor-default";
          }
          return (
            <button
              key={oi}
              onClick={() => handleSelect(oi)}
              data-testid={`quiz-option-${oi}`}
              className={`flex items-center gap-4 w-full text-left px-4 py-3.5 rounded-xl border-2 transition-all duration-150 ${style}`}
            >
              <span className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-black shrink-0 transition-colors ${
                isAnswered && isCorrect ? "bg-[var(--color-green)] border-[var(--color-green)] text-white"
                : isAnswered && isSelected ? "bg-red-500 border-red-500 text-white"
                : isSelected ? "bg-primary border-primary text-white"
                : "border-muted-foreground/30 text-muted-foreground"
              }`}>
                {isAnswered && isCorrect ? <Check className="w-3.5 h-3.5" /> : isAnswered && isSelected && !isCorrect ? <X className="w-3.5 h-3.5" /> : labels[oi]}
              </span>
              <span className="text-sm font-medium text-foreground">{opt}</span>
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="bg-[var(--color-sd-red-50)] border border-[var(--color-sd-red-50)] rounded-xl px-4 py-3 text-sm text-[#4B505C] leading-relaxed border-l-4 border-l-primary">
          <span className="font-bold text-primary">Explanation: </span>{q.explanation}
        </div>
      )}

      <Button
        onClick={handleNext}
        disabled={!isAnswered}
        className="w-full bg-primary hover:bg-primary/90 gap-2"
        data-testid="button-next-question"
      >
        {currentQ < questions.length - 1 ? "Next Question" : "See Results"}
        <ChevronRight className="w-4 h-4" />
      </Button>
    </div>
  );
}

function EDFundamentalsQuiz({
  questions,
  quizTitle,
  initialQuestionIndex,
  replayCount,
  attempts,
  completedQuestionIds,
  onAttempt,
  onCorrect,
  onWrongAnswer,
  onComplete,
  onClose,
}: {
  questions: QuizQuestion[];
  quizTitle: string;
  initialQuestionIndex: number;
  replayCount: number;
  attempts: Record<number, number>;
  completedQuestionIds: number[];
  onAttempt: (questionId: number) => void;
  onCorrect: (questionId: number) => void;
  onWrongAnswer: (questionIndex: number) => void;
  onComplete: () => void;
  onClose: () => void;
}) {
  const [currentQ, setCurrentQ] = useState(initialQuestionIndex);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null);
  const [achievementUnlocked, setAchievementUnlocked] = useState(false);
  const q = questions[currentQ];
  const labels = ["A", "B", "C", "D"];

  useEffect(() => {
    if (feedback !== "incorrect") return;
    const replayTimer = window.setTimeout(() => onWrongAnswer(currentQ), 1400);
    return () => window.clearTimeout(replayTimer);
  }, [currentQ, feedback, onWrongAnswer]);

  const handleSubmit = () => {
    if (selected === null || feedback !== null) return;

    onAttempt(q.id);

    if (selected === q.correctIndex) {
      setFeedback("correct");
      onCorrect(q.id);
    } else {
      setFeedback("incorrect");
    }
  };

  const handleNext = () => {
    if (feedback !== "correct") return;
    if (currentQ === questions.length - 1) {
      setAchievementUnlocked(true);
      onComplete();
      return;
    }
    setCurrentQ((previous) => previous + 1);
    setSelected(null);
    setFeedback(null);
  };

  if (achievementUnlocked) {
    return (
      <div className="flex flex-col items-center justify-center gap-5 p-8 text-center">
        <div className="w-20 h-20 rounded-full bg-amber-400 flex items-center justify-center shadow-lg shadow-amber-200">
          <Trophy className="w-10 h-10 text-white" />
        </div>
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-amber-600">Achievement Unlocked</p>
          <h3 className="text-2xl font-black text-foreground mt-2">ED Fundamentals</h3>
          <p className="text-sm text-muted-foreground mt-2">All 5 questions answered correctly.</p>
        </div>
        <div className="w-full max-w-md rounded-xl border border-amber-200 bg-amber-50 p-4 text-left">
          <p className="text-sm font-bold text-amber-900">Module completed</p>
          <p className="text-xs text-amber-800 mt-1">The next training module is now unlocked.</p>
          <p className="text-xs text-amber-800 mt-2">{replayCount} video replay{replayCount === 1 ? "" : "s"} required during this attempt.</p>
        </div>
        <Button onClick={onClose} className="bg-primary hover:bg-primary/90" data-testid="button-ed-achievement-done">
          Continue Learning
        </Button>
      </div>
    );
  }

  const isAnswered = selected !== null;
  const isCorrect = feedback === "correct";

  return (
    <div className="flex flex-col gap-5 p-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-black text-primary uppercase tracking-widest">{quizTitle}</p>
          <p className="text-sm text-muted-foreground mt-1">Question {currentQ + 1} of {questions.length}</p>
        </div>
        <div className="flex gap-1.5 shrink-0">
          {questions.map((question, index) => (
            <div
              key={question.id}
              className={`h-1.5 rounded-full transition-all ${index === currentQ ? "w-6 bg-primary" : completedQuestionIds.includes(question.id) ? "w-3 bg-[var(--color-green)]" : "w-3 bg-border"}`}
            />
          ))}
        </div>
      </div>

      <h3 className="text-lg font-bold text-foreground leading-snug">{q.text}</h3>

      <div className="flex flex-col gap-3">
        {q.options.map((option, optionIndex) => {
          const isSelected = selected === optionIndex;
          const isOptionCorrect = optionIndex === q.correctIndex;
          let style = "border-border hover:border-primary/40 hover:bg-muted/40 cursor-pointer";
          if (feedback !== null) {
            if (isOptionCorrect) style = "border-[var(--color-green)] bg-[var(--color-green-50)] cursor-default";
            else if (isSelected) style = "border-red-400 bg-red-50 cursor-default";
            else style = "border-border opacity-50 cursor-default";
          }

          return (
            <button
              key={optionIndex}
              type="button"
              onClick={() => feedback === null && setSelected(optionIndex)}
              className={`flex items-center gap-4 w-full text-left px-4 py-3.5 rounded-xl border-2 transition-all duration-150 ${style}`}
              data-testid={`ed-fundamentals-option-${optionIndex}`}
            >
              <span className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-black shrink-0 ${
                feedback !== null && isOptionCorrect ? "bg-[var(--color-green)] border-[var(--color-green)] text-white"
                : feedback !== null && isSelected ? "bg-red-500 border-red-500 text-white"
                : isSelected ? "bg-primary border-primary text-white"
                : "border-muted-foreground/30 text-muted-foreground"
              }`}>
                {feedback !== null && isOptionCorrect ? <Check className="w-3.5 h-3.5" /> : feedback !== null && isSelected ? <X className="w-3.5 h-3.5" /> : labels[optionIndex]}
              </span>
              <span className="text-sm font-medium text-foreground">{option}</span>
            </button>
          );
        })}
      </div>

      {feedback === "correct" && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <p className="font-bold">Correct! Well Done!</p>
          <p className="text-xs mt-1">Question completed. You can move to the next question.</p>
        </div>
      )}
      {feedback === "incorrect" && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-bold">Incorrect. Please review the training video and try again.</p>
          <p className="text-xs mt-1">The video will replay from the beginning, then this same question will appear again.</p>
        </div>
      )}

      <Button
        onClick={isCorrect ? handleNext : handleSubmit}
        disabled={!isAnswered || feedback === "incorrect"}
        className="w-full bg-primary hover:bg-primary/90 gap-2"
        data-testid="button-ed-fundamentals-submit"
      >
        {isCorrect ? (currentQ === questions.length - 1 ? "Unlock Achievement" : "Next Question") : "Submit Answer"}
        <ChevronRight className="w-4 h-4" />
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        Attempts for this question: {attempts[q.id] ?? 0}
      </p>
    </div>
  );
}

// --- Video Player Modal ---
function VideoPlayerModal({ video, onClose, onComplete, freePlayback = false, quizEnabled = false }: { video: Video; onClose: () => void; onComplete?: () => void; freePlayback?: boolean; quizEnabled?: boolean }) {
  const [quizStarted, setQuizStarted] = useState(false);
  // Win-back per-video quiz: only for advisors in a batch that has it switched on, and only the
  // first time (an already-completed video can be rewatched freely without the quiz).
  const winbackItems = !freePlayback && quizEnabled && !video.isCompleted ? WINBACK_VIDEO_QUIZZES[video.id] : undefined;
  const [winbackPassed, setWinbackPassed] = useState(false);
  const [videoCompleted, setVideoCompleted] = useState(false);
  const [quizQuestions] = useState(() => shuffleArray(video.quiz ?? []));
  const [quizQuestionIndex, setQuizQuestionIndex] = useState(0);
  const [replayCount, setReplayCount] = useState(0);
  const [questionAttempts, setQuestionAttempts] = useState<Record<number, number>>({});
  const [completedQuestionIds, setCompletedQuestionIds] = useState<number[]>([]);
  // For the "replay-on-wrong" quiz mode: 8 questions are randomly drawn (with options shuffled)
  // from the full pool fresh every time the quiz starts -- including every retry after a wrong
  // answer -- so no two attempts, by anyone, are ever the same.
  const [edQuizQuestions, setEdQuizQuestions] = useState<QuizQuestion[]>(() =>
    video.quizMode === "replay-on-wrong" ? pickRandomQuizSet(video.quiz ?? [], video.quizCount ?? 8) : [],
  );
  useEffect(() => {
    if (quizStarted && video.quizMode === "replay-on-wrong") {
      setEdQuizQuestions(pickRandomQuizSet(video.quiz ?? [], video.quizCount ?? 8));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizStarted]);
  const lastAllowedTime = useRef(0);
  const mainVideoRef = useRef<HTMLVideoElement>(null);
  const [playbackPercent, setPlaybackPercent] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const resumeAfterTabReturn = useRef(false);

  // If the advisor switches away to another browser tab while the video is playing, reset it to
  // the beginning. When they come back, playback automatically restarts from 0 -- so leaving the
  // tab always means genuinely rewatching from the start, not just a paused video waiting there.
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (freePlayback) return;
      const player = mainVideoRef.current;
      if (!player || player.ended) return;
      if (document.hidden) {
        if (!player.paused) {
          push("tab_hidden", undefined, player.currentTime);
          player.pause();
          player.currentTime = 0;
          lastAllowedTime.current = 0;
          setPlaybackPercent(0);
          resumeAfterTabReturn.current = true;
        }
      } else if (resumeAfterTabReturn.current) {
        resumeAfterTabReturn.current = false;
        player.currentTime = 0;
        player.play().catch(() => { /* browser may block autoplay -- advisor can press play */ });
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);
  // Trainers/admins (freePlayback) can seek, skip, change speed and close any time; advisors cannot.
  const requiresCompletion = video.requiresCompletion === true && !freePlayback;
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  // Resolve the actual playback source. A direct `videoUrl` (e.g. a local/static
  // file) is used as-is; otherwise we exchange the S3 object `videoKey` for a
  // short-lived presigned URL from the authenticated API before playing.
  const { token } = useAuth();
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(video.videoUrl ?? null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState<boolean>(!video.videoUrl && !!video.videoKey);

  // Watch tracking. Every signal (open, play, pause, back-seek, blocked skip, tab switch, watched
  // seconds, quiz answers) is queued here and sent in one batch every 8s -- the same call also
  // keeps the trainer's "watching now" status live. Trainers/admins testing a video are not tracked.
  const trackedEvents = useRef<{ type: string; pos?: number; extra?: Record<string, unknown>; at: number }[]>([]);
  const watchedAcc = useRef(0);
  const lastTime = useRef(0);
  const posRef = useRef(0);
  const push = (type: string, extra?: Record<string, unknown>, pos?: number) => {
    if (freePlayback) return;
    trackedEvents.current.push({ type, pos: pos ?? mainVideoRef.current?.currentTime, extra, at: Date.now() });
  };
  const flushEvents = (closing = false) => {
    if (!token || freePlayback) return;
    if (watchedAcc.current >= 0.5) {
      trackedEvents.current.push({ type: "watch", extra: { secs: Math.round(watchedAcc.current * 10) / 10 }, at: Date.now() });
      watchedAcc.current = 0;
    }
    const batch = trackedEvents.current.splice(0, 100);
    if (closing) batch.push({ type: "close", pos: posRef.current, at: Date.now() });
    fetch("/api/video-progress/events", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ videoId: video.id, videoTitle: video.title, category: video.category, position: posRef.current, events: batch }),
    }).catch(() => { trackedEvents.current.unshift(...batch.filter((e) => e.type !== "close")); });
  };
  useEffect(() => {
    if (!token || freePlayback) return;
    push("open", { alreadyCompleted: video.isCompleted === true }, 0);
    flushEvents();
    const interval = setInterval(() => flushEvents(), 8000);
    return () => {
      clearInterval(interval);
      flushEvents(true);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, video.id]);


  useEffect(() => {
    if (video.videoUrl) {
      setPlaybackUrl(video.videoUrl);
      setVideoLoading(false);
      setVideoError(null);
      return;
    }
    if (!video.videoKey) {
      setPlaybackUrl(null);
      setVideoLoading(false);
      return;
    }

    let cancelled = false;
    setVideoLoading(true);
    setVideoError(null);
    setPlaybackUrl(null);

    fetch(`/api/videos/play-url?key=${encodeURIComponent(video.videoKey)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error ?? `Request failed (${res.status})`);
        }
        return (await res.json()) as { url: string };
      })
      .then((data) => {
        if (!cancelled) {
          setPlaybackUrl(data.url);
          setVideoLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setVideoError(err instanceof Error ? err.message : "Unable to load video.");
          setVideoLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [video.videoUrl, video.videoKey, token]);

  // Case Scenario continuation step -- a second, separately-uploaded video that plays inside
  // this same modal after the main video (and quiz, if any) finishes. Never shown as its own
  // entry in the video list.
  const [caseScenarioPhase, setCaseScenarioPhase] = useState<"not-started" | "intro" | "playing" | "done">("not-started");
  const [caseScenarioUrl, setCaseScenarioUrl] = useState<string | null>(null);
  const [caseScenarioLoading, setCaseScenarioLoading] = useState(false);
  const [caseScenarioError, setCaseScenarioError] = useState<string | null>(null);
  const canClose = !requiresCompletion || (videoCompleted && !video.quizMode && !(winbackItems && !winbackPassed) && caseScenarioPhase !== "intro" && caseScenarioPhase !== "playing");

  // Called wherever the flow previously just closed/completed -- inserts the Case Scenario
  // step first if this video has one and it hasn't played yet, otherwise completes as before.
  const advanceAfterMainContent = () => {
    if (video.caseScenarioVideoKey && caseScenarioPhase === "not-started") {
      setCaseScenarioPhase("intro");
      return;
    }
    onComplete?.();
  };

  useEffect(() => {
    if (caseScenarioPhase !== "playing" || !video.caseScenarioVideoKey) return;
    let cancelled = false;
    setCaseScenarioLoading(true);
    setCaseScenarioError(null);
    fetch(`/api/videos/play-url?key=${encodeURIComponent(video.caseScenarioVideoKey)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error ?? `Request failed (${res.status})`);
        }
        return (await res.json()) as { url: string };
      })
      .then((data) => {
        if (!cancelled) {
          setCaseScenarioUrl(data.url);
          setCaseScenarioLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setCaseScenarioError(err instanceof Error ? err.message : "Unable to load case scenario video.");
          setCaseScenarioLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, [caseScenarioPhase, video.caseScenarioVideoKey, token]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && canClose && onClose()}
      data-testid="video-player-modal"
    >
      <div className="bg-card rounded-2xl overflow-hidden shadow-2xl w-full max-w-4xl flex flex-col max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div className="flex flex-col">
            <h2 className="text-base font-bold text-foreground mt-0.5">{video.title}</h2>
            {(caseScenarioPhase === "intro" || caseScenarioPhase === "playing") && (
              <span className="text-[11px] font-bold text-primary uppercase tracking-wider">Case Scenario</span>
            )}
          </div>
          {canClose && (
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors"
              data-testid="button-close-player"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>

        {caseScenarioPhase === "intro" ? (
          <div className="flex flex-col items-center justify-center gap-5 p-10 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Play className="w-7 h-7 text-primary ml-0.5" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-primary">Nice work!</p>
              <h3 className="text-xl font-black text-foreground mt-1">Now let's see it in action</h3>
              <p className="text-sm text-muted-foreground mt-2 max-w-sm">
                Watch this real case scenario to see exactly how this situation plays out.
              </p>
            </div>
            <Button onClick={() => setCaseScenarioPhase("playing")} className="gap-2 bg-primary hover:bg-primary/90" data-testid="button-start-case-scenario">
              Continue to Case Scenario <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        ) : caseScenarioPhase === "playing" ? (
          <>
            <div className="bg-black aspect-video w-full shrink-0">
              {caseScenarioUrl ? (
                <video
                  src={caseScenarioUrl}
                  controls
                  autoPlay
                  className="w-full h-full"
                  onEnded={() => {
                    setCaseScenarioPhase("done");
                    onComplete?.();
                  }}
                  data-testid="case-scenario-player"
                />
              ) : caseScenarioLoading ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/60 gap-3">
                  <div className="w-8 h-8 border-2 border-white/30 border-t-white/80 rounded-full animate-spin" />
                  <p className="text-sm">Loading case scenario…</p>
                </div>
              ) : caseScenarioError ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/60 gap-3 px-6 text-center">
                  <X className="w-10 h-10 opacity-40" />
                  <p className="text-sm">{caseScenarioError}</p>
                </div>
              ) : null}
            </div>
            <div className="px-5 py-4">
              <Badge variant="outline" className="text-xs">Case Scenario</Badge>
            </div>
          </>
        ) : !quizStarted ? (
          <>
            <div className="bg-black aspect-video w-full shrink-0">
              {playbackUrl ? (
                <video
                  ref={mainVideoRef}
                  src={playbackUrl}
                  controls={!requiresCompletion}
                  autoPlay
                  playsInline
                  muted={false}
                  disablePictureInPicture
                  onContextMenu={(event) => event.preventDefault()}
                  onLoadedMetadata={(event) => {
                    push("play", { duration: Math.round(event.currentTarget.duration), initial: true }, 0);
                    event.currentTarget.playbackRate = freePlayback ? playbackSpeed : 1;
                    lastAllowedTime.current = 0;
                  }}
                  onTimeUpdate={(event) => {
                    if (!event.currentTarget.seeking) {
                      // Track the furthest point ever reached, not just the most recent position --
                      // rewinding to rewatch something should never erase credit for what's
                      // already been watched further ahead.
                      lastAllowedTime.current = Math.max(lastAllowedTime.current, event.currentTarget.currentTime);
                    }
                    const { currentTime, duration } = event.currentTarget;
                    // Count only real playing time: small forward steps while playing, never seeks.
                    const step = currentTime - lastTime.current;
                    if (!event.currentTarget.seeking && !event.currentTarget.paused && step > 0 && step < 2) {
                      watchedAcc.current += step;
                    }
                    lastTime.current = currentTime;
                    posRef.current = currentTime;
                    if (duration && !Number.isNaN(duration)) {
                      setPlaybackPercent(Math.min(100, Math.round((currentTime / duration) * 100)));
                    }
                  }}
                  onSeeking={(event) => {
                    if (!requiresCompletion) return;
                    const player = event.currentTarget;
                    // Only block seeking FORWARD past the furthest point actually watched.
                    // Seeking backward (to rewatch something) is always allowed.
                    if (player.currentTime > lastAllowedTime.current + 0.25) {
                      push("seek_forward_blocked", { attemptedTo: Math.round(player.currentTime) }, lastAllowedTime.current);
                      player.currentTime = lastAllowedTime.current;
                    } else if (player.currentTime < lastTime.current - 1) {
                      push("seek_back", { from: Math.round(lastTime.current) }, player.currentTime);
                    }
                  }}
                  onRateChange={(event) => {
                    if (requiresCompletion && event.currentTarget.playbackRate !== 1) {
                      event.currentTarget.playbackRate = 1;
                    }
                  }}
                  onVolumeChange={(event) => {
                    if (requiresCompletion) {
                      const player = event.currentTarget;
                      if (player.muted) player.muted = false;
                      if (player.volume === 0) player.volume = 1;
                    }
                  }}
                  onPlay={() => { setIsPlaying(true); push("play"); }}
                  onPause={(event) => {
                    setIsPlaying(false);
                    if (!event.currentTarget.ended && !document.hidden) push("pause");
                  }}
                  className="w-full h-full"
                  onEnded={() => {
                    push("ended");
                    flushEvents();
                    setVideoCompleted(true);
                    if (winbackItems) {
                      setQuizStarted(true);
                    } else if (video.quiz && !freePlayback) {
                      setQuizStarted(true);
                    } else {
                      advanceAfterMainContent();
                    }
                  }}
                  data-testid="video-player"
                />
              ) : videoLoading ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/60 gap-3">
                  <div className="w-8 h-8 border-2 border-white/30 border-t-white/80 rounded-full animate-spin" />
                  <p className="text-sm">Loading video…</p>
                </div>
              ) : videoError ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/60 gap-3 px-6 text-center">
                  <X className="w-10 h-10 opacity-40" />
                  <p className="text-sm">{videoError}</p>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/60 gap-3">
                  <Play className="w-12 h-12 opacity-30" />
                  <p className="text-sm">Video content coming soon</p>
                </div>
              )}
            </div>

            {playbackUrl && requiresCompletion && (
              <div className="px-5 pt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const player = mainVideoRef.current;
                    if (!player) return;
                    if (player.paused) player.play(); else player.pause();
                  }}
                  className="w-9 h-9 rounded-full bg-slate-700 hover:bg-slate-800 text-white flex items-center justify-center shrink-0 transition-colors"
                  data-testid="video-play-pause"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const player = mainVideoRef.current;
                    if (!player) return;
                    player.currentTime = Math.max(0, player.currentTime - 10);
                  }}
                  className="h-9 px-3 rounded-full bg-muted hover:bg-muted/70 text-foreground text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors"
                  data-testid="video-rewind-10"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> 10s
                </button>
                <p className="text-xs text-muted-foreground">You can pause and rewind, but not skip ahead.</p>
              </div>
            )}

            {playbackUrl && (
              <div className="px-5 pt-3 flex items-center gap-3">
                <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-[width] duration-150"
                    style={{ width: `${playbackPercent}%` }}
                    data-testid="video-progress-bar"
                  />
                </div>
                <span className="text-xs font-bold text-muted-foreground tabular-nums w-10 text-right" data-testid="video-progress-percent">
                  {playbackPercent}%
                </span>
              </div>
            )}

            <div className="px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Badge variant="outline" className="text-xs">{video.category === "all" ? "General" : video.category}</Badge>
              </div>
              {video.quiz && (!requiresCompletion || videoCompleted) && !video.quizMode && (
                <Button
                  onClick={() => setQuizStarted(true)}
                  variant="outline"
                  className="gap-2 text-sm"
                  data-testid="button-take-quiz"
                >
                  Take Quiz <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
            {freePlayback && playbackUrl && (
              <div className="px-5 pt-3 flex items-center gap-2 flex-wrap" data-testid="video-speed-controls">
                <span className="text-xs font-semibold text-muted-foreground mr-1">Speed</span>
                {[1, 1.25, 1.5, 1.7, 2].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => {
                      setPlaybackSpeed(rate);
                      if (mainVideoRef.current) mainVideoRef.current.playbackRate = rate;
                    }}
                    className={`h-8 px-3 rounded-full text-xs font-bold transition-colors ${playbackSpeed === rate ? "bg-primary text-white" : "bg-muted hover:bg-muted/70 text-foreground"}`}
                    data-testid={`video-speed-${rate}`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            )}
            {requiresCompletion && !videoCompleted && (
              <p className="px-5 pb-4 text-xs text-muted-foreground">
                Watch from start to finish with sound on. Skipping, seeking, playback speed, and mute are disabled.
              </p>
            )}
          </>
        ) : (
          winbackItems ? (
            <WinbackQuiz
              videoTitle={video.title}
              items={winbackItems}
              onStart={() => push("quiz_start")}
              onAnswer={(question, correct) => push("quiz_answer", { q: question.slice(0, 180), correct })}
              onSubmit={(score, total, passed) => {
                push("quiz_submit", { score, total, passed });
                flushEvents();
                if (token) {
                  fetch("/api/video-progress/quiz-attempt", {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                    body: JSON.stringify({ videoId: video.id, videoTitle: video.title, passed, score, total }),
                  }).catch(() => { /* best-effort */ });
                }
              }}
              onPassed={() => {
                setWinbackPassed(true);
                advanceAfterMainContent();
              }}
            />
          ) : video.quizMode === "replay-on-wrong" ? (
            <EDFundamentalsQuiz
              questions={edQuizQuestions}
              quizTitle={video.quizTitle ?? "Module 1 – ED Fundamentals | Knowledge Check"}
              initialQuestionIndex={quizQuestionIndex}
              replayCount={replayCount}
              attempts={questionAttempts}
              completedQuestionIds={completedQuestionIds}
              onAttempt={(questionId) => {
                setQuestionAttempts((previous) => ({
                  ...previous,
                  [questionId]: (previous[questionId] ?? 0) + 1,
                }));
              }}
              onCorrect={(questionId) => {
                setCompletedQuestionIds((previous) => previous.includes(questionId) ? previous : [...previous, questionId]);
              }}
              onWrongAnswer={(questionIndex) => {
                setQuizQuestionIndex(questionIndex);
                setReplayCount((previous) => previous + 1);
                setQuizStarted(false);
                setVideoCompleted(false);
                if (token) {
                  fetch("/api/video-progress/quiz-attempt", {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                    body: JSON.stringify({ videoId: video.id, videoTitle: video.title, passed: false }),
                  }).catch(() => { /* best-effort */ });
                }
              }}
              onComplete={() => {
                if (token) {
                  fetch("/api/video-progress/quiz-attempt", {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                    body: JSON.stringify({ videoId: video.id, videoTitle: video.title, passed: true }),
                  }).catch(() => { /* best-effort */ });
                }
                advanceAfterMainContent();
              }}
              onClose={onClose}
            />
          ) : (
            <VideoQuiz
              questions={quizQuestions}
              videoTitle={video.title}
              onClose={onClose}
            />
          )
        )}
      </div>
    </div>
  );
}

// --- Video Card ---
function VideoCard({ video, onPlay }: { video: Video; onPlay: (v: Video) => void }) {
  return (
    <div
      data-testid={`video-card-${video.id}`}
      onClick={() => !video.isLocked && onPlay(video)}
      className={`group relative bg-card border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 cursor-pointer ${video.isLocked ? "opacity-60 cursor-not-allowed hover:translate-y-0 hover:shadow-sm" : ""}`}
    >
      <div className="aspect-video bg-gradient-to-br from-[var(--color-sd-red-50)] to-[var(--color-blue-50)] relative flex items-center justify-center">
        <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-transform duration-200 group-hover:scale-110 ${video.isCompleted ? "bg-[var(--color-green)]" : video.isLocked ? "bg-border" : "bg-primary"}`}>
          {video.isCompleted ? (
            <CheckCircle2 className="w-6 h-6 text-white" />
          ) : video.isLocked ? (
            <Lock className="w-5 h-5 text-muted-foreground" />
          ) : (
            <Play className="w-6 h-6 text-white ml-0.5" />
          )}
        </div>
        {(video.videoUrl || video.videoKey) && !video.isLocked && (
          <div className="absolute bottom-2 right-2">
            <Badge className="bg-primary text-white text-[10px] py-0 px-2 border-0">Watch Now</Badge>
          </div>
        )}
        {video.quiz && (
          <div className="absolute top-2 left-2">
            <Badge className="bg-amber-500 text-white text-[10px] py-0 px-2 border-0">+ Quiz</Badge>
          </div>
        )}
        {video.isCompleted && (
          <div className="absolute top-2 right-2">
            <Badge className="bg-[var(--color-green)] text-white text-[10px] py-0 px-2 border-0">Completed</Badge>
          </div>
        )}
      </div>
      <div className="p-4 flex flex-col gap-1.5">
        <h3 className="text-sm font-bold text-foreground leading-snug line-clamp-2">{video.title}</h3>
        {video.comingSoon ? (
          <p className="text-[11px] font-medium text-muted-foreground">Coming soon</p>
        ) : video.isLocked ? (
          <p className="text-[11px] font-medium text-muted-foreground">Complete the previous video to unlock</p>
        ) : null}
      </div>
    </div>
  );
}

function VideoCardSkeleton() {
  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <Skeleton className="aspect-video w-full" />
      <div className="p-4 flex flex-col gap-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-3 w-16 mt-1" />
      </div>
    </div>
  );
}

// Videos are available immediately. Completion is tracked separately so learners
// can continue from where they left off without blocking access to other videos.
const MOCK_VIDEOS_BASE: Omit<Video, "isLocked">[] = [
  { id: 1, title: "Welcome to Snapdeal CS", courseName: "Customer Service Fundamentals", duration: 12, isCompleted: false, category: "all" },
  { id: 2, title: "Tools & Systems Overview", courseName: "Customer Service Fundamentals", duration: 18, isCompleted: false, category: "all" },
  { id: 3, title: "Pre-Order Flow", courseName: "Pre-Order & Pre-Delivery", duration: 25, isCompleted: false, category: "Pre-Order" },
  { id: 4, title: "Pre-Delivery Handling", courseName: "Pre-Order & Pre-Delivery", duration: 20, isCompleted: false, category: "Pre-Delivery" },
  { id: 5, title: "Logistics & SLA Management", courseName: "Pre-Order & Pre-Delivery", duration: 30, isCompleted: false, category: "Pre-Delivery" },
  { id: 6, title: "Refund Initiation Process", courseName: "Returns & Refunds", duration: 20, isCompleted: false, category: "Post-Delivery" },
  { id: 7, title: "Refund Edge Cases", courseName: "Returns & Refunds", duration: 18, isCompleted: false, category: "Post-Delivery" },
  { id: 8, title: "Returns Management", courseName: "Returns & Refunds", duration: 22, isCompleted: false, category: "Post-Delivery" },
  {
    id: 14,
    title: "Introduction to Escalation Desk",
    courseName: "Escalation & Quality",
    duration: 2,
    isCompleted: false,
    category: "ED",
    videoKey: "introduction_toEscalation_desk.mp4",
    quiz: ED_FUNDAMENTALS_QUIZ,
    quizMode: "replay-on-wrong",
    quizTitle: "Module 1 – ED Fundamentals | Knowledge Check",
    requiresCompletion: true,
  },
  { id: 15, title: "Reviewing the Escalated Case", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "Reviewing_the_Escalated_Case.mp4", quiz: REVIEWING_ESCALATED_CASE_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "Reviewing the Escalated Case | Knowledge Check", requiresCompletion: true },
  { id: 16, title: "Non-Connect Handling", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "Non_Connect_Handling.mp4", quiz: NON_CONNECT_HANDLING_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "Non-Connect Handling | Knowledge Check", requiresCompletion: true },
  { id: 17, title: "2nd Non-Connect & Refund Cases", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "2nd_Non_Connect_Refund_Cases.mp4", quiz: SECOND_NON_CONNECT_REFUND_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "2nd Non-Connect & Refund Cases | Knowledge Check", requiresCompletion: true },
  { id: 18, title: "Escalation Reasons", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "Escalation_Reasons.mp4", quiz: ESCALATION_REASONS_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "Escalation Reasons | Knowledge Check", requiresCompletion: true },
  {
    id: 13,
    title: "Escalating to Internal Team",
    courseName: "Escalation & Quality",
    duration: 15,
    isCompleted: false,
    category: "ED",
    videoKey: "Escalating_to_internal_team.mp4",
    quiz: INTERNAL_TEAM_QUIZ_POOL,
    quizMode: "replay-on-wrong",
    quizTitle: "Escalating to Internal Teams | Knowledge Check",
    requiresCompletion: true,
  },
  { id: 27, title: "Points of Contact", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "Points_of_Contact.mp4", quiz: POINTS_OF_CONTACT_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "Points of Contact | Knowledge Check", requiresCompletion: true },
  { id: 28, title: "Tools & Their Uses", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "Tools_Their_Uses.mp4", quiz: TOOLS_USES_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "Tools & Their Uses | Knowledge Check", requiresCompletion: true },
  { id: 29, title: "Order Refusal & Cancellation Scenarios", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "Order_Refusal_Cancellation_Scenarios.mp4", quiz: ORDER_REFUSAL_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "Order Refusal & Cancellation Scenarios | Knowledge Check", requiresCompletion: true },
  { id: 30, title: "Warranty Related Issue", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "Warranty_Related_Issue.mp4", quiz: WARRANTY_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "Warranty Related Issue | Knowledge Check", requiresCompletion: true },
  { id: 31, title: "DSPD Not Marked 5 Days", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "DSPD_Not_Marked_5_Days.mp4", quiz: DSPD_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "DSPD Not Marked 5 Days | Knowledge Check", requiresCompletion: true },
  { id: 32, title: "Reverse Pickup — Multiple Failed Attempts", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "Reverse_Pickup_Multiple_Failed_Attempts.mp4", quiz: REVERSE_PICKUP_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "Reverse Pickup — Multiple Failed Attempts | Knowledge Check", requiresCompletion: true },
  { id: 33, title: "PDWP Escalation Process", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "PDWP_Escalation_Process.mp4", quiz: PDWP_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "PDWP Escalation Process | Knowledge Check", requiresCompletion: true },
  { id: 34, title: "APUC Cases Handling", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "APUC_Cases_Handling.mp4", quiz: APUC_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "APUC Cases Handling | Knowledge Check", requiresCompletion: true },
  { id: 35, title: "11+ Ageing Cases (PUC Not Marked) — Decision Rules", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "11_Ageing_Cases_PUC_Not_Marked_Decision_Rules.mp4", quiz: AGEING_DECISION_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "11+ Ageing Cases — Decision Rules | Knowledge Check", requiresCompletion: true },
  { id: 36, title: "11+ Ageing Cases (PUC Not Marked) — Advisor Scripts", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "11_Ageing_Cases_PUC_Not_Marked_Advisor_Scripts.mp4", quiz: AGEING_SCRIPTS_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "11+ Ageing Cases — Advisor Scripts | Knowledge Check", requiresCompletion: true },
  { id: 37, title: "RFV → NEFT Reversal — ED-Level Allowed Cases", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "RFV_to_NEFT_Reversal_ED_Level_Allowed_Cases.mp4", quiz: RFV_NEFT_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "RFV to NEFT Reversal | Knowledge Check", requiresCompletion: true },
  { id: 38, title: "Effective Objection Handling at the ED", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "Effective_Objection_Handling_at_the_ED.mp4", requiresCompletion: true },
  { id: 39, title: "Saying “No” — and Opening the Call Right", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "Saying_No_and_Opening_the_Call_Right.mp4", requiresCompletion: true },
  { id: 40, title: "Power Statements — When to Use Them", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "Power_Statements_When_to_Use_Them.mp4", requiresCompletion: true },
  { id: 41, title: "EOD", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "EOD.mp4", quiz: EOD_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "EOD | Knowledge Check", requiresCompletion: true },
  { id: 42, title: "Courier charge extra", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "Courier_Charge_Extra.mp4", quiz: COURIER_CHARGE_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "Courier Charge Extra | Knowledge Check", requiresCompletion: true },
  { id: 43, title: "Account Deletion Handling", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "Account_Deletion_Handling.mp4", quiz: ACCOUNT_DELETION_QUIZ_POOL, quizMode: "replay-on-wrong", quizTitle: "Account Deletion Handling | Knowledge Check", requiresCompletion: true },
  { id: 44, title: "RPI Denial – Script", courseName: "Escalation & Quality", duration: 10, isCompleted: false, category: "ED", videoKey: "RPI_Denial_Script.mp4", requiresCompletion: true },
  { id: 101, title: "Introduction of Winback & Training module", courseName: "Win-back Training", subject: "What is Winback", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Introduction_of_Winback_and_Training_Module.mp4", requiresCompletion: true },
  { id: 102, title: "Why Winback Matters", courseName: "Win-back Training", subject: "What is Winback", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Why_Winback_Matters.mp4", requiresCompletion: true },
  { id: 103, title: "Objective from this Training", courseName: "Win-back Training", subject: "What is Winback", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Objective_from_this_Training.mp4", requiresCompletion: true },
  { id: 104, title: "Winback Advisor Role clarity + Mindset Shift", courseName: "Win-back Training", subject: "Winback From the Advisor's Perspective", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Winback_Advisor_Role_Clarity_Mindset_Shift.mp4", requiresCompletion: true },
  { id: 105, title: "Why Customers Leave", courseName: "Win-back Training", subject: "Winback Customers", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Why_Customers_Leave.mp4", requiresCompletion: true },
  { id: 106, title: "Types of Customers will get in Winback", courseName: "Win-back Training", subject: "Winback Customers", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Types_of_Customers_in_Winback.mp4", requiresCompletion: true },
  { id: 107, title: "Snapdeal", courseName: "Win-back Training", subject: "Snapdeal Introduction", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Snapdeal.mp4", requiresCompletion: true },
  { id: 111, title: "How to download, Sign Up / Login", courseName: "Win-back Training", subject: "Snapdeal App Navigation & Features", duration: 10, isCompleted: false, category: "Win-back", videoKey: "How_to_Download_Sign_Up_Login.mp4", requiresCompletion: true },
  { id: 112, title: "Snapdeal app walkthrough", courseName: "Win-back Training", subject: "Snapdeal App Navigation & Features", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Snapdeal_App_Walkthrough.mp4", requiresCompletion: true },
  { id: 113, title: "How to return / replace and check the refund status", courseName: "Win-back Training", subject: "Snapdeal App Navigation & Features", duration: 10, isCompleted: false, category: "Win-back", videoKey: "How_to_Return_Replace_and_Check_Refund_Status.mp4", requiresCompletion: true },
  { id: 114, title: "Sales & offers Nudges", courseName: "Win-back Training", subject: "Snapdeal App Navigation & Features", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Sales_and_Offers_Nudges.mp4", requiresCompletion: true },
  { id: 108, title: "Marketplace flow", courseName: "Win-back Training", subject: "How Does a Winback Advisor Fit In", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Marketplace_Flow.mp4", requiresCompletion: true },
  { id: 110, title: "Call directions + Bad Exp covered", courseName: "Win-back Training", subject: "Winback Call Directions", duration: 10, isCompleted: false, category: "Win-back", videoKey: "When_to_Apologise_and_Take_Feedback.mp4", requiresCompletion: true },
  { id: 109, title: "Common reasons - No Issue construct", courseName: "Win-back Training", subject: "Winback Call Directions", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Common_Reasons_No_Issue_Construct.mp4", requiresCompletion: true },
  { id: 118, title: "When to Escalate", courseName: "Win-back Training", subject: "Winback Call Directions", duration: 10, isCompleted: false, category: "Win-back", videoKey: "When_to_Escalate.mp4", requiresCompletion: true },
  { id: 119, title: "Escalation transfer process", courseName: "Win-back Training", subject: "Winback Call Directions", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Escalation_Transfer_Process.mp4", requiresCompletion: true },
  { id: 127, title: "6 step Call Flow", courseName: "Win-back Training", subject: "Call Flow", duration: 10, isCompleted: false, category: "Win-back", videoKey: "6_Step_Call_Flow_Overview.mp4", requiresCompletion: true },
  { id: 115, title: "Open vs. closed ended question, when to stop probing", courseName: "Win-back Training", subject: "Call Flow", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Open_vs_Closed_Questions_When_to_Stop_Probing.mp4", requiresCompletion: true },
  { id: 117, title: "6 step Call Flow with example", courseName: "Win-back Training", subject: "Call Flow", duration: 10, isCompleted: false, category: "Win-back", videoKey: "6_Step_Call_Flow.mp4", requiresCompletion: true },
  { id: 120, title: "Bucket wise Call Scenario rebuttals", courseName: "Win-back Training", subject: "Scenario-wise What to Say", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Bucketwise_Call_Scenario_Rebuttals.mp4", requiresCompletion: true },
  { id: 116, title: "Kapture CRM — Introduction, Customer profile page, Order sidebar, \"Create Query/Complaint\" action, Info tab (Documenting cases - Folders, Feedback, sentiment reason)", courseName: "Win-back Training", subject: "CRM Documentation", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Kapture_CRM.mp4", requiresCompletion: true },
  { id: 128, title: "“Ready to Place Order” Call Outcome & Call Me Now Button", courseName: "Win-back Training", subject: "CRM Documentation", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Ready_to_Place_Order_Call_Outcome_and_Call_Me_Now.mp4", requiresCompletion: true },
  { id: 125, title: "Do & Don't Scripts", courseName: "Win-back Training", subject: "Common Do's", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Dos_and_Donts_Scripts.mp4", requiresCompletion: true },
  { id: 121, title: "Soft skill essentials 1", courseName: "Win-back Training", subject: "Soft Skills", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Soft_Skill_Essentials_1.mp4", requiresCompletion: true },
  { id: 122, title: "Soft skill essentials 1.2 & 1.3", courseName: "Win-back Training", subject: "Soft Skills", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Soft_Skill_Essentials_1_2_and_1_3.mp4", requiresCompletion: true },
  { id: 123, title: "Soft skill essentials 1.4", courseName: "Win-back Training", subject: "Soft Skills", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Soft_Skill_Essentials_1_4.mp4", requiresCompletion: true },
  { id: 124, title: "Soft skill essentials skill 5 and ending", courseName: "Win-back Training", subject: "Soft Skills", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Soft_Skill_Essentials_Skill_5_and_Ending.mp4", requiresCompletion: true },
  { id: 130, title: "Points to Remember", courseName: "Win-back Training", subject: "Points to Remember", duration: 10, isCompleted: false, category: "Win-back", videoKey: "Points_to_Remember.mp4", requiresCompletion: true },
  { id: 11, title: "Active Listening Techniques", courseName: "Soft Skills & Communication", duration: 22, isCompleted: false, category: "all" },
  { id: 12, title: "Empathy & Rapport Building", courseName: "Soft Skills & Communication", duration: 18, isCompleted: false, category: "all" },
];

// Local-storage key for completed video IDs -- scoped per-employee (by their real employee ID)
// so switching to a different account on the same browser never shows another person's
// completed videos. Falls back to a generic key only if we somehow don't know who's logged in
// yet, which should self-correct once the employee record loads.
function completedIdsKey(employeeId?: string | null): string {
  return employeeId ? `lms_completed_video_ids_${employeeId}` : "lms_completed_video_ids_unknown";
}

function loadCompletedIds(employeeId?: string | null): Set<number> {
  try {
    const raw = localStorage.getItem(completedIdsKey(employeeId));
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as number[]);
  } catch {
    return new Set();
  }
}

function saveCompletedIds(ids: Set<number>, employeeId?: string | null) {
  try {
    localStorage.setItem(completedIdsKey(employeeId), JSON.stringify([...ids]));
  } catch { /* ignore */ }
}

function makeVideosAvailable(
  base: Omit<Video, "isLocked">[],
  completedIds: Set<number>,
): Video[] {
  return base.map((v) => {
    const isCompleted = completedIds.has(v.id);
    return { ...v, isCompleted, isLocked: false };
  });
}

// Applies the batch's section access and the one-by-one unlock rule.
//  - Advisors only get the sections their batch was given; everything else is hidden.
//  - Inside a section a video opens only after the one before it is completed (completed ones can
//    be rewatched). "Coming soon" videos are skipped by the chain so they never block anyone.
//  - Trainers / admins see everything open.
function applyAccess(videos: Video[], access: VideoAccess | null): Video[] {
  if (!access) return [];
  if (access.unrestricted) {
    return videos.map((v) => ({ ...v, isLocked: v.comingSoon === true }));
  }
  const allowed = new Set(access.allowedCategories);
  const done = new Set(access.completedVideoIds);
  const previousDone = new Map<string, boolean>();
  return videos
    .filter((v) => allowed.has(v.category))
    .map((v) => {
      if (v.comingSoon) return { ...v, isCompleted: false, isLocked: true };
      const isCompleted = done.has(v.id);
      const prev = previousDone.get(v.category);
      const isLocked = !isCompleted && prev === false;
      previousDone.set(v.category, isCompleted);
      return { ...v, isCompleted, isLocked };
    });
}

// Groups consecutive videos that share a subject, so Win-back can show subject headings.
function groupBySubject(videos: Video[]): { subject: string | null; videos: Video[] }[] {
  const groups: { subject: string | null; videos: Video[] }[] = [];
  for (const v of videos) {
    const subject = v.subject ?? null;
    const last = groups[groups.length - 1];
    if (last && last.subject === subject) last.videos.push(v);
    else groups.push({ subject, videos: [v] });
  }
  return groups;
}

// --- Main Page ---
// ─────────────────────────────────────────────────────────────────────────────
// Floating ED Training Assistant -- appears only while browsing the ED category,
// reusing the same real, knowledge-base-grounded /api/ed-bot/chat backend.
// ─────────────────────────────────────────────────────────────────────────────
interface EDBotChatMessage {
  role: "user" | "model";
  text: string;
}

function edBotApiPost(path: string, token: string, body: unknown) {
  return fetch(`/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  }).then(async (r) => {
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data?.error ?? "Something went wrong.");
    return data;
  });
}

function FloatingEDBot() {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<EDBotChatMessage[]>([
    { role: "model", text: "Hi! Ask me about any ED scenario, TAT, disposition, or point of contact — I'll explain it using the real ED training material." },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const send = async (text: string) => {
    if (!text.trim() || sending || !token) return;
    setError(null);
    setMessages((prev) => [...prev, { role: "user", text: text.trim() }]);
    setInput("");
    setSending(true);
    try {
      const historyForApi = messages.slice(1);
      const data = await edBotApiPost("/ed-bot/chat", token, { message: text.trim(), history: historyForApi });
      setMessages((prev) => [...prev, { role: "model", text: data.reply }]);
    } catch (err: any) {
      setError(err?.message ?? "The bot couldn't respond right now.");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* floating launcher button, bottom-right */}
      <motion.button
        onClick={() => setOpen((o) => !o)}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full shadow-xl flex items-center justify-center"
        style={{ background: "linear-gradient(135deg, #7C3AED, #4C1D95)" }}
      >
        {open ? <X className="w-6 h-6 text-white" /> : <Bot className="w-6 h-6 text-white" />}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-6 z-40 w-[360px] max-w-[calc(100vw-3rem)] h-[480px] max-h-[calc(100vh-160px)] bg-card border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 shrink-0 flex items-center gap-2" style={{ background: "linear-gradient(135deg, #7C3AED, #4C1D95)" }}>
              <Sparkles className="w-4 h-4 text-white" />
              <p className="text-white font-bold text-sm">ED Training Assistant</p>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto flex flex-col gap-2.5 p-3">
              {messages.map((msg, i) => (
                <div key={i} className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${msg.role === "user" ? "bg-primary" : "bg-purple-600"}`}>
                    {msg.role === "user" ? <User className="w-3 h-3 text-white" /> : <Bot className="w-3 h-3 text-white" />}
                  </div>
                  <div className={`rounded-2xl px-3 py-2 max-w-[78%] text-xs whitespace-pre-wrap ${msg.role === "user" ? "bg-primary text-white rounded-tr-sm" : "bg-muted text-foreground rounded-tl-sm"}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex gap-2">
                  <div className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center shrink-0"><Bot className="w-3 h-3 text-white" /></div>
                  <div className="bg-muted rounded-2xl rounded-tl-sm px-3 py-2.5 flex items-center gap-1">
                    {[0, 1, 2].map((i) => (
                      <motion.span key={i} className="w-1 h-1 rounded-full bg-muted-foreground" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }} />
                    ))}
                  </div>
                </div>
              )}
              {error && <p className="text-[11px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-2 py-1.5">{error}</p>}
            </div>

            <div className="flex items-center gap-1.5 p-2.5 border-t border-border shrink-0">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
                placeholder="Ask about ED..."
                className="flex-1 text-xs border border-border rounded-full px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <button onClick={() => send(input)} disabled={sending || !input.trim()} className="w-8 h-8 rounded-full bg-primary hover:bg-primary/90 disabled:opacity-40 flex items-center justify-center shrink-0">
                <Send className="w-3.5 h-3.5 text-white" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default function VideosPage() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [allMenuOpen, setAllMenuOpen] = useState(false);
  const [playingVideo, setPlayingVideo] = useState<Video | null>(null);
  const { token, employee } = useAuth();
  const currentEmployeeId = employee?.employeeId ?? null;
  const [completedIds, setCompletedIds] = useState<Set<number>>(new Set());
  const [completedIdsLoadedFor, setCompletedIdsLoadedFor] = useState<string | null>(null);

  // Which sections this person may see and what they have completed -- from the server, so it
  // can't be changed from the browser. Advisors only see what their batch was given.
  const [access, setAccess] = useState<VideoAccess | null>(null);
  const [accessError, setAccessError] = useState<string | null>(null);

  const loadAccess = () => {
    if (!token) return Promise.resolve();
    return fetch("/api/video-access/me", { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        if (!r.ok) throw new Error("access");
        return (await r.json()) as VideoAccess;
      })
      .then((data) => { setAccess(data); setAccessError(null); })
      .catch(() => setAccessError("Couldn't load your assigned videos. Please check your connection and try again."));
  };

  useEffect(() => {
    setAccess(null);
    loadAccess();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Load this specific employee's completed videos once we know who's actually logged in --
  // and RELOAD if the logged-in account changes (e.g. logging out and into a different account
  // in the same browser tab), so no one ever inherits someone else's completion history.
  useEffect(() => {
    if (currentEmployeeId && completedIdsLoadedFor !== currentEmployeeId) {
      setCompletedIds(loadCompletedIds(currentEmployeeId));
      setCompletedIdsLoadedFor(currentEmployeeId);
    }
  }, [currentEmployeeId, completedIdsLoadedFor]);

  const authRequest = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;
  const { data: courses, isLoading: coursesLoading } = useListCourses({
    request: authRequest,
  });
  const { data: myProgress } = useGetMyProgress({
    request: authRequest,
  });

  const completedLessonIds = new Set(
    (myProgress ?? [])
      .filter((p: { status: string }) => p.status === "completed")
      .map((p: { lessonId: number }) => p.lessonId)
  );

  // Merge API completions into our local set on first load
  useEffect(() => {
    if (completedLessonIds.size > 0 && currentEmployeeId) {
      setCompletedIds((prev) => {
        const merged = new Set([...prev, ...completedLessonIds]);
        saveCompletedIds(merged, currentEmployeeId);
        return merged;
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myProgress, currentEmployeeId]);

  const apiVideos = (courses ?? []).flatMap((course) => {
    const courseCategory = COURSE_CATEGORY_MAP[course.title] ?? "all";
    return (course as any).lessons
      ? (course as any).lessons
          .filter((l: any) => l.type === "video")
          .map((l: any): Omit<Video, "isLocked"> => ({
            id: l.id,
            title: l.title,
            courseName: course.title,
            duration: l.durationMins ?? 15,
            isCompleted: completedIds.has(l.id),
            category: courseCategory,
          }))
      : [];
  });

  const baseList = apiVideos.length > 0 ? apiVideos : MOCK_VIDEOS_BASE;
  const videosToShow = applyAccess(makeVideosAvailable(baseList, completedIds), access)
    .filter((v) => v.category !== "all"); // old placeholder entries that never had their own tab
  const isLoading = coursesLoading || (!access && !accessError);

  // Tabs: advisors only get the sections their batch was given.
  const sectionCategories = CATEGORIES.filter(
    (cat) => cat.value !== "all" && (access?.unrestricted || access?.allowedCategories.includes(cat.value)),
  );
  const isAdvisorView = access ? !access.unrestricted : true;

  const markComplete = (videoId: number) => {
    // Show the next video as open straight away; the server confirmation below corrects it if
    // the completion was not accepted.
    setAccess((prev) => prev && { ...prev, completedVideoIds: [...new Set([...prev.completedVideoIds, videoId])] });
    setCompletedIds((prev) => {
      const next = new Set(prev);
      next.add(videoId);
      saveCompletedIds(next, currentEmployeeId);
      return next;
    });
    // Report completion to the backend too, not just localStorage, so trainers can actually
    // see this activity on their dashboard.
    if (token) {
      const video = videosToShow.find((v) => v.id === videoId);
      fetch("/api/video-progress/mark-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ videoId, videoTitle: video?.title, category: video?.category }),
      }).then(() => loadAccess()).catch(() => loadAccess());
    }
  };

  const filtered = activeCategory === "all"
    ? videosToShow
    : videosToShow.filter((v) => v.category === activeCategory);

  // "Coming soon" videos have no file yet, so they don't count towards progress.
  const playableVideos = videosToShow.filter((v) => !v.comingSoon);
  const completedCount = playableVideos.filter((v) => v.isCompleted).length;

  if (accessError) {
    return (
      <AppLayout title="Videos">
        <div className="p-6 flex flex-col items-center justify-center py-24 text-center gap-3">
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3 max-w-md">{accessError}</p>
          <Button onClick={() => { setAccessError(null); loadAccess(); }} className="bg-primary hover:bg-primary/90">Try again</Button>
        </div>
      </AppLayout>
    );
  }

  if (access && !access.unrestricted && sectionCategories.length === 0) {
    return (
      <AppLayout title="Videos">
        <div className="p-6 flex flex-col items-center justify-center py-24 text-center">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <Lock className="w-7 h-7 text-muted-foreground" />
          </div>
          <h3 className="text-base font-semibold text-foreground mb-1">No videos assigned yet</h3>
          <p className="text-sm text-muted-foreground max-w-sm">Your trainer hasn't opened any video section for your batch yet. Please check back soon or ask your trainer.</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Videos">
      <div className="p-6 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Training Videos</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{completedCount} of {playableVideos.length} completed</p>
          </div>
          <div className="flex items-center gap-5">
            <Link href={activeCategory !== "all" ? `/downloads?section=${encodeURIComponent(activeCategory)}` : "/downloads"}>
              <span
                className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-primary text-white text-sm font-semibold shadow-sm hover:bg-primary/90 hover:shadow-md transition-all cursor-pointer"
                data-testid="button-downloads"
              >
                <Download className="w-4 h-4" /> Download
              </span>
            </Link>
            <div className="text-right">
              <p className="text-2xl font-bold text-primary">{Math.round((completedCount / playableVideos.length) * 100) || 0}%</p>
              <p className="text-xs text-muted-foreground">Overall progress</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-muted/60 rounded-xl p-1.5 w-fit border border-border shadow-sm" data-testid="video-category-tabs">
          <div className="relative">
            <button
              data-testid="tab-all"
              onClick={() => setAllMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={allMenuOpen}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
                activeCategory === "all"
                  ? "bg-card text-primary shadow-sm border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-150 ${allMenuOpen ? "rotate-180" : ""}`} />
            </button>
            {allMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setAllMenuOpen(false)} />
                <div
                  role="menu"
                  aria-label="Browse by category"
                  data-testid="all-dropdown-menu"
                  className="absolute left-0 top-full mt-2 w-52 bg-card border border-border rounded-xl shadow-lg overflow-hidden z-20 py-1"
                >
                  {sectionCategories.map((cat) => (
                    <button
                      key={cat.value}
                      role="menuitem"
                      data-testid={`dropdown-item-${cat.value}`}
                      onClick={() => {
                        setActiveCategory(cat.value);
                        setAllMenuOpen(false);
                      }}
                      className={`flex items-center justify-between w-full text-left px-4 py-2.5 text-sm font-medium transition-colors ${
                        activeCategory === cat.value
                          ? "text-primary bg-primary/5"
                          : "text-foreground hover:bg-muted/60"
                      }`}
                    >
                      {cat.label}
                      {activeCategory === cat.value && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          {sectionCategories.map((cat) => (
            <button
              key={cat.value}
              data-testid={`tab-${cat.value}`}
              onClick={() => setActiveCategory(cat.value)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
                activeCategory === cat.value
                  ? "bg-card text-primary shadow-sm border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium bg-green-50 border border-green-200 text-green-800">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          {isAdvisorView
            ? "Videos open one by one — complete each video to unlock the next."
            : "Trainer view: every video is open for you."}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => <VideoCardSkeleton key={i} />)}
          </div>
        ) : activeCategory === "all" ? (
          <div className="flex flex-col gap-3 max-w-2xl">
            {sectionCategories.map((cat) => {
              const catVideos = videosToShow.filter((v) => v.category === cat.value);
              const catCompleted = catVideos.filter((v) => v.isCompleted).length;
              return (
                <button
                  key={cat.value}
                  onClick={() => setActiveCategory(cat.value)}
                  data-testid={`serial-list-${cat.value}`}
                  className="flex items-center justify-between w-full text-left bg-card border border-border rounded-2xl px-5 py-4 hover:shadow-md hover:border-primary/30 transition-all"
                >
                  <div>
                    <p className="font-bold text-foreground">{cat.label}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {catVideos.length} video{catVideos.length === 1 ? "" : "s"}
                      {catVideos.length > 0 && ` • ${catCompleted} completed`}
                    </p>
                  </div>
                  <span className="w-8 h-8 rounded-full border border-border flex items-center justify-center text-muted-foreground shrink-0">
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </button>
              );
            })}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <Play className="w-7 h-7 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold text-foreground mb-1">No videos in this category</h3>
            <p className="text-sm text-muted-foreground">Check back once new content is published.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            {groupBySubject(filtered).map((group, index) => (
              <div key={`${group.subject ?? "all"}-${index}`} className="flex flex-col gap-3">
                {group.subject && (
                  <h2 className="text-sm font-bold text-foreground uppercase tracking-wide border-l-4 border-primary pl-3" data-testid="video-subject-heading">
                    {group.subject}
                  </h2>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {group.videos.map((v) => (
                    <VideoCard key={v.id} video={v} onPlay={setPlayingVideo} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {playingVideo && (
        <VideoPlayerModal
          video={playingVideo}
          freePlayback={access?.unrestricted === true}
          quizEnabled={access?.quizEnabled === true}
          onClose={() => setPlayingVideo(null)}
          onComplete={() => {
            markComplete(playingVideo.id);
            setPlayingVideo(null);
          }}
        />
      )}

      {activeCategory === "ED" && <FloatingEDBot />}
    </AppLayout>
  );
}
