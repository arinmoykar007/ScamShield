import type { Activity } from '../member/model';
const topics = [
  [
    'Phishing & email scams',
    'An email can imitate a familiar organisation to collect credentials.',
    'secure-bank-login.example · Fictional training URL',
    'Open the official website independently.',
    'What is phishing?|Common types of phishing emails|Identifying suspicious email links|Recognizing fake senders|Protecting yourself from phishing',
  ],
  [
    'SMS & messaging scams',
    'A sender label alone cannot prove who wrote a message.',
    'Bank alert: reply with your code now.',
    'Use your usual banking app to check the claim.',
    'Recognizing fake banking messages|Delivery texts|Unexpected codes|Blocking unwanted messages',
  ],
  [
    'Fake websites & URLs',
    'A familiar logo can appear on an unrelated site.',
    'accounts-shop.example requests your login.',
    'Read the domain and use a trusted bookmark.',
    'Identifying suspicious website links|Lookalike domains|Understanding HTTPS|Unexpected redirects',
  ],
  [
    'UPI & payment fraud',
    'An approval prompt may authorize a payment instead of receiving one.',
    'Approve a collect request to receive a refund.',
    'Read the direction, recipient and amount before confirming.',
    'Protecting yourself from UPI scams|Collect requests|QR codes|Refund offers|Payment confirmations',
  ],
  [
    'Job & recruitment scams',
    'Fake vacancies can imitate a recruiter and collect advance fees.',
    'Pay to reserve an interview today.',
    'Check the vacancy with the employer independently.',
    'Checking vacancies|Interview fees|Protecting identity documents',
  ],
  [
    'Online shopping scams',
    'Unfamiliar sellers may pressure buyers to leave a marketplace.',
    'Send a direct transfer for a discount.',
    'Review the seller and keep payments on the trusted platform.',
    'Storefront checks|Unrealistic discounts|Payment protection',
  ],
  [
    'Social impersonation',
    'A familiar photo can be copied onto another account.',
    'I lost my phone. Please transfer money.',
    'Call your contact on the number you already know.',
    'Copied profiles|Emergency appeals|Family verification|Reporting impersonation',
  ],
  [
    'Investment scams',
    'An attractive return can conceal a demand for money.',
    'Double your savings overnight with no risk.',
    'Pause and check claims with an independent qualified adviser.',
    'Promises of profit|Group pressure|Withdrawal fees|Checking claims',
  ],
  [
    'AI & deepfake scams',
    'An altered voice or video may resemble someone you know.',
    'A familiar voice asks for a secret transfer.',
    'Confirm using a separate trusted channel.',
    'Voice imitation|Misleading clips|Independent verification',
  ],
  [
    'Personal cybersecurity',
    'Private codes can authorize access to an account.',
    'Support needs your password to fix a problem.',
    'Keep codes private and use unique passwords.',
    'Strong passwords|Second factors|Account recovery|Sign-in alerts|Privacy basics',
  ],
];
const readings = [
  [
    'Phishing uses a false identity to make a request feel familiar. Compare the request with what you expected before you respond.',
    'Fake receipts, unexpected password resets and urgent account notices often exploit a moment of uncertainty. Check your actual account separately.',
    'Look at the full address before deciding where to sign in.',
    'A display name can hide an unrelated sender address. Inspect the sender details and compare them with a prior trusted exchange.',
    'Report suspicious mail using your mail provider’s own tools. If you shared a password, change it directly on the official site.',
  ],
  [
    'A bank name above a message is only a label. Open your banking app independently to review alerts.',
    'Unexpected small fees can be used to collect payment information. Compare the tracking number against your original order.',
    'An unexpected code may indicate an attempted sign-in. Never forward it to someone who asks.',
    'Use built-in reporting and blocking tools. Avoid responding to unsolicited messages.',
  ],
  [
    'Check the actual domain before entering private details. Brand names can appear anywhere in an address.',
    'Look for swapped letters or added words in the site name. When in doubt, use a saved bookmark.',
    'HTTPS protects traffic in transit. It does not prove who owns the site.',
    'Pause when an expected page sends you to an unfamiliar login. Close the page and start from a known address.',
  ],
  [
    'Read the exact action shown in your payment app before entering a PIN.',
    'A collect request asks you to send funds. Decline unexpected requests and check with the recipient independently.',
    'Check the recipient shown by the app after scanning a payment code. Do not rely on the printed label alone.',
    'A refund offer that requires a new outgoing payment is a warning sign. Contact the seller through your order history.',
    'Check transaction status inside your own app. An image of a receipt can be edited.',
  ],
  [
    'Use the company’s own careers page to check a listing and contact its hiring team.',
    'A deadline for paying an interview fee can discourage verification. Pause before transferring anything.',
    'Confirm the employer and why a document is required before sending identity information.',
  ],
  [
    'Check the seller’s history, contact channels and return policy before paying.',
    'Compare the same product across established sellers. A countdown can make a poor deal seem urgent.',
    'Leaving a marketplace to pay a stranger may remove buyer protections. Check the platform terms.',
  ],
  [
    'A copied photo can make a new account look familiar. Compare details with the original contact.',
    'Pause even when a message describes an emergency. Call a trusted number to check the story.',
    'Agree on a family verification routine before an emergency. Use a second contact method.',
    'Report a copied profile through the platform and notify the person privately.',
  ],
  [
    'Guaranteed high returns with no risk deserve scrutiny. Ask how the investment works.',
    'A group chat full of enthusiastic testimonials can be coordinated. Seek independent information.',
    'A demand for another deposit to unlock funds is a warning sign. Stop and contact your financial institution.',
    'Verify credentials through the relevant regulator and avoid relying on screenshots of profits.',
  ],
  [
    'A familiar voice can be imitated. End an unexpected call and call back on a trusted number.',
    'A convincing clip can be edited or taken out of context. Look for the original release.',
    'Use another channel to confirm a request, especially when money or private records are involved.',
  ],
  [
    'Use a different long password for each service. A password manager can help keep track.',
    'A second factor adds a verification step. Reject unexpected prompts.',
    'Keep recovery details current and store recovery codes in a secure place.',
    'Check sign-in alerts directly in the service. Review unknown sessions.',
    'Share only necessary information and review who can access your public profile.',
  ],
];
export const modules = topics.map(([title, body, example, tip, names], i) => ({
  id: String(i),
  title,
  body,
  example,
  tip,
  difficulty: [4, 6, 7, 8].includes(i) ? 'Intermediate' : 'Beginner',
  lessons: names
    .split('|')
    .map((name, j) => ({ id: i + '-' + j, name, index: j, reading: readings[i][j] })),
}));
export const lessons = modules.flatMap((m) => m.lessons);
export function summarize(activity: Activity[]) {
  const done = activity.filter((a) => a.id.includes('-')).map((a) => a.id);
  const quizzes = activity.filter((a) => a.id.startsWith('q'));
  const average = quizzes.length
    ? Math.round(quizzes.reduce((s, a) => s + (a.score ?? 0), 0) / quizzes.length)
    : 0;
  const awards = {
    'First lesson': !!done.length,
    'Phishing aware': quizzes.some((a) => a.id === 'q0' && Number(a.score) >= 70),
    'Scam spotter':
      quizzes.length >= 5 || activity.some((a) => a.id === 'sim' && Number(a.score) >= 80),
    'Quiz master': quizzes.some((a) => a.score === 100),
    'Digital defender': done.length >= 20,
    'Learning champion': done.length === lessons.length,
  };
  return { done, quizzes, average, awards };
}
export const questions = [
  [
    'An unexpected email threatens suspension. What comes first?',
    'Pause and verify|Reply immediately|Forward the link|Send a code',
    0,
    'Urgency can discourage careful checking.',
  ],
  [
    'What is the most useful part of an unfamiliar link to check?',
    'Logo|Colours|Actual domain|Font',
    2,
    'A lookalike domain can imitate a brand.',
  ],
  [
    'Does HTTPS alone prove that a website is genuine?',
    'Yes, always|No, fraudulent websites can also use HTTPS|Only on mobile phones|Only for banking websites',
    1,
    'HTTPS encrypts the connection but does not establish legitimacy.',
  ],
  [
    'A caller requests an OTP. What should you do?',
    'Read it aloud|Send a photo|Share half|Keep it private',
    3,
    'An OTP may authorize access or a transaction.',
  ],
  [
    'You receive an unexpected invoice attachment. What should you do?',
    'Verify before opening|Forward it to friends|Pay immediately|Ignore all future invoices',
    0,
    'Confirm unexpected attachments separately.',
  ],
  [
    'A friend asks for urgent money from a new account. What helps?',
    'Profile picture|Call a known number|Trust the name|Send money first',
    1,
    'Photos and names can be copied.',
  ],
  [
    'How should you verify a sender?',
    'Reply with account details|Use their link|Use a known official channel|Trust the signature',
    2,
    'Choose contact information independently of the request.',
  ],
  [
    'Which is a warning sign in a job offer?',
    'A job description|An ordinary interview|A public vacancy|An advance fee',
    3,
    'A fee before an interview deserves scrutiny.',
  ],
  [
    'What should you remove before sharing a training example?',
    'Private information|The lesson title|All explanations|Nothing',
    0,
    'Private information can identify people.',
  ],
  [
    'What does a low illustrative score mean?',
    'Guaranteed safe|Few matching indicators|Verified identity|Official clearance',
    1,
    'Always verify important requests independently.',
  ],
] as const;
export const scenarios = [
  [
    'SMS',
    'BANK-ALERT · Unknown sender',
    'URGENT! Your bank account will be suspended today. Verify your KYC at secure-kyc.example.',
    'Suspicious',
    ['Threatening urgency', 'Unfamiliar link', 'Expected message'],
    [0, 1],
    'Check your account independently. Ignore unsolicited verification links.',
  ],
  [
    'Calendar',
    'Expected reminder',
    'Your scheduled team meeting starts at 10.',
    'Likely genuine',
    ['Threat', 'Payment request', 'Unfamiliar link'],
    [],
    'An expected reminder asks for no payment or credentials. Verify if unsure.',
  ],
  [
    'Email',
    'Parcel notice',
    'Pay a release fee today to avoid losing the parcel.',
    'Suspicious',
    ['Unexpected fee', 'Pressure', 'Usual invoice'],
    [0, 1],
    'Check the order with the retailer.',
  ],
  [
    'Chat',
    'New number',
    'I am your friend. Send money now and keep this secret.',
    'Suspicious',
    ['New number', 'Secrecy', 'Urgent payment'],
    [0, 1, 2],
    'Call your friend on their usual number.',
  ],
  [
    'Email',
    'Expected receipt',
    'The book you ordered has shipped. No action required.',
    'Likely genuine',
    ['Unusual payment', 'Credential request', 'Threat'],
    [],
    'An expected update with no action is less concerning. Check your order separately.',
  ],
] as const;
export function score(answers: number[], correct: readonly number[]) {
  return Math.round((100 * correct.filter((v, i) => answers[i] === v).length) / correct.length);
}
