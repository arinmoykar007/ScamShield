// Visible copy from the eight public frames. Rows preserve source order.
export type Band = {
  k: string;
  title: string;
  desc: string;
  tint: string;
  rows?: string[][][];
  steps?: string[];
  preview?: string[];
  questions?: string[][];
};
export const sections: Record<
  'home' | 'process' | 'awareness' | 'about' | 'contact' | 'help' | 'privacy',
  Band[]
> = {
  home: [
    {
      k: 'BUILT FOR INFORMED DECISIONS',
      title: 'Clarity, privacy and practical guidance',
      desc: 'Understand warning signs without treating a score as proof.',
      tint: 'ffffff',
      rows: [
        [
          ['Explainable analysis', 'Understand the warning signs.'],
          ['Privacy-conscious design', 'Share only what is necessary.'],
          ['Practical guidance', 'Make informed decisions.'],
        ],
      ],
    },
    {
      k: 'FOUR WAYS TO SCAN',
      title: 'Scan anything suspicious',
      desc: 'Choose the input that matches what you received.',
      tint: 'f8fafc',
      rows: [
        [
          ['Message scanner', 'Check suspicious SMS and chat messages.'],
          ['Email scanner', 'Review phishing indicators in emails.'],
          ['Screenshot scanner', 'Extract and analyse text from images.'],
          ['URL scanner', 'Review available link reputation signals.'],
        ],
      ],
    },
    {
      k: 'SIMPLE PROCESS',
      title: 'From suspicion to informed action',
      desc: 'Three steps to understand suspicious content.',
      tint: 'ffffff',
      rows: [
        [
          ['01 · Submit', 'Paste content or upload a screenshot.'],
          ['02 · Analyse', 'Review warning indicators and explanations.'],
          ['03 · Take action', 'Follow safety guidance and verify independently.'],
        ],
      ],
    },
    {
      k: 'TRANSPARENT RESULTS',
      title: 'Understand why something looks suspicious',
      desc: 'A score alone is not enough.',
      tint: 'f8fafc',
      rows: [
        [
          ['Risk indicators', 'Urgency, impersonation and sensitive information requests.'],
          ['Understand the score', 'Risk scores are not fraud probabilities.'],
        ],
      ],
      preview: [
        'Example analysis · 76/100',
        'HIGH RISK INDICATORS',
        'Urgency and pressure — detected',
        'Sensitive information request — detected',
        'Illustrative score, not a fraud probability.',
      ],
    },
    {
      k: 'PRACTICAL NEXT STEPS',
      title: 'Know what to do next',
      desc: 'Get guidance tailored to warning signs.',
      tint: 'ffffff',
      rows: [
        [
          ['Protect your information', 'Never share OTPs or passwords.'],
          ['Verify independently', 'Use official channels before responding.'],
        ],
      ],
      preview: [
        'Your recommended safety plan',
        '01   Do not respond or share sensitive details.',
        '02   Verify the sender using an official channel.',
        '03   Report suspicious activity when appropriate.',
      ],
    },
    {
      k: 'COMMUNITY AWARENESS',
      title: 'Help others recognise scams',
      desc: 'Submit anonymised reports for moderation.',
      tint: 'f8fafc',
      rows: [
        [
          ['Submit a report', 'Remove personal information before sharing.'],
          ['Explore patterns', 'Community reports are not verified fraud findings.'],
        ],
      ],
    },
    {
      k: 'BUILD YOUR AWARENESS',
      title: 'Learn to spot common scams',
      desc: 'Explore examples and prevention tips.',
      tint: 'ffffff',
      rows: [
        [
          ['Phishing emails', 'Recognise common warning signs.'],
          ['Payment scams', 'Verify requests before transferring money.'],
          ['Awareness quiz', 'Practise identifying suspicious messages.'],
        ],
      ],
    },
    {
      k: 'ACCESSIBLE EXPLANATIONS',
      title: 'Understand risks in your language',
      desc: 'Planned language support, subject to testing.',
      tint: 'f8fafc',
      rows: [
        [
          ['English', 'English explanations'],
          ['Hindi', 'Hindi explanations'],
          ['Bengali', 'Bengali explanations'],
        ],
      ],
    },
    {
      k: 'PRIVACY BY DESIGN',
      title: 'Your information deserves care',
      desc: 'Avoid submitting passwords, OTPs or unnecessary personal details.',
      tint: 'ffffff',
      rows: [
        [
          ['Data minimisation', 'Share only necessary information.'],
          ['Transparency', 'Data handling will be documented before launch.'],
        ],
      ],
    },
    {
      k: 'COMMON QUESTIONS',
      title: 'Frequently asked questions',
      desc: 'Understand what ScamShield can and cannot do.',
      tint: 'f8fafc',
      questions: [
        ['Can ScamShield guarantee safety?', 'No. Always verify suspicious content independently.'],
        ['What can I scan?', 'Messages, emails, screenshots and URLs.'],
        ['What does a risk score mean?', 'It represents observed warning indicators.'],
        [
          'Can I report suspicious content?',
          'Reports are planned to be reviewed through moderation.',
        ],
      ],
    },
  ],
  process: [
    {
      k: 'HOW SCAMSHIELD WORKS',
      title: 'From suspicion to informed action.',
      desc: 'A guided journey from suspicious content to understandable warning indicators and practical next steps.',
      tint: 'eaf4ff',
      rows: [
        [
          ['01  Submit', 'Choose your input'],
          ['02  Review', 'Check what you share'],
          ['03  Analyse', 'Understand the signals'],
          ['04  Take action', 'Verify independently'],
        ],
      ],
    },
    {
      k: 'STEP 01 / CHOOSE',
      title: 'Choose the right input.',
      desc: 'Select the format you received. You do not need to open a suspicious link.',
      tint: 'ffffff',
      steps: [
        'Message · Paste SMS or chat text',
        'Email · Review sender, subject and body',
        'Screenshot · Upload an image for OCR',
        'URL · Paste the address without visiting it',
        'Illustrative interface · Not a live scan',
      ],
    },
    {
      k: 'STEP 02 / REVIEW',
      title: 'Check before you submit.',
      desc: 'Remove personal information and correct extracted text before continuing.',
      tint: 'f5f7fa',
      steps: [
        'Original: Verify your account immediately.',
        'Review extracted text for OCR errors.',
        'Remove passwords, OTPs and private details.',
        'Illustrative interface · Not a live scan',
      ],
    },
    {
      k: 'STEP 03 / ANALYSE',
      title: 'Look for available warning indicators.',
      desc: 'Analysis checks available signals. Missing information is not evidence of safety.',
      tint: 'ffffff',
      steps: [
        'Checking message patterns',
        'Reviewing available reputation signals',
        'Preparing explanations · Results pending',
        'Illustrative interface · Not a live scan',
      ],
    },
    {
      k: 'STEP 04 / UNDERSTAND',
      title: 'See what the score means.',
      desc: 'A score summarises warning indicators, not the probability of fraud.',
      tint: 'f5f7fa',
      steps: [
        '76 / 100 · High risk indicators',
        'Urgency and pressure — detected',
        'Sensitive information request — detected',
        'Illustrative interface · Not a live scan',
      ],
    },
    {
      k: 'STEP 05 / ACT',
      title: 'Decide what to do next.',
      desc: 'Use the recommended steps and verify the sender independently.',
      tint: 'ffffff',
      steps: [
        '01  Do not share passwords or OTPs.',
        '02  Contact the organisation through an official channel.',
        '03  Report suspicious activity when appropriate.',
        'Illustrative interface · Not a live scan',
      ],
    },
    {
      k: 'STEP 06 / FOLLOW UP',
      title: 'Keep a record or help others.',
      desc: 'Save your analysis or submit an anonymised report for moderation.',
      tint: 'f5f7fa',
      steps: [
        'Save analysis to history',
        'Review and remove personal information',
        'Submit report · Awaiting moderation',
        'Illustrative interface · Not a live scan',
      ],
    },
    {
      k: 'IMPORTANT TO KNOW',
      title: 'Stay informed, not overconfident.',
      desc: 'ScamShield supports your judgement; it cannot guarantee safety.',
      tint: 'f5f7fa',
      rows: [
        [
          ['Incomplete signals', 'Reputation and OCR may be incomplete or inaccurate.'],
          ['Protect your privacy', 'Share only necessary information.'],
          ['Verify independently', 'Use official channels before responding.'],
        ],
      ],
    },
    {
      k: 'COMMON QUESTIONS',
      title: 'Frequently asked questions',
      desc: 'Understand what ScamShield can and cannot do.',
      tint: 'f8fafc',
      questions: [
        ['Can ScamShield guarantee safety?', 'No. Always verify suspicious content independently.'],
        ['What can I scan?', 'Messages, emails, screenshots and URLs.'],
        ['What does a risk score mean?', 'It represents observed warning indicators.'],
        [
          'Can I report suspicious content?',
          'Reports are planned to be reviewed through moderation.',
        ],
      ],
    },
  ],
  awareness: [
    {
      k: 'SCAM AWARENESS',
      title: 'Recognise the warning signs. Stay in control.',
      desc: 'Learn how common scams work, practise spotting suspicious requests and know how to respond.',
      tint: 'eaf4ff',
      rows: [
        [
          [
            'LEARN',
            'Recognise common scams',
            'Explore realistic fictional examples and the signals to watch for.',
          ],
          [
            'PRACTISE',
            'Test your judgement',
            'Try a short awareness question before taking action.',
          ],
        ],
      ],
    },
    {
      k: 'EXPLORE SCAM TYPES',
      title: 'Know what to look out for.',
      desc: 'Six common patterns. A warning sign alone does not establish fraud.',
      tint: 'ffffff',
      rows: [
        [
          [
            '01 / PHISHING',
            'Email and message scams',
            'Unexpected verification requests, misleading sender names and suspicious links.',
          ],
          [
            '02 / PAYMENTS',
            'UPI and payment scams',
            'Requests for PINs, unexpected collect requests and fake refund claims.',
          ],
          [
            '03 / IMPERSONATION',
            'Identity impersonation',
            'Someone claims to be a bank, government official or trusted contact.',
          ],
        ],
        [
          [
            '04 / DELIVERY',
            'Parcel and delivery scams',
            'Unexpected delivery fees or requests to update your address.',
          ],
          [
            '05 / JOBS',
            'Job and recruitment scams',
            'Upfront fees, unrealistic offers or requests for sensitive documents.',
          ],
          [
            '06 / INVESTMENT',
            'Investment scams',
            'Guaranteed returns, pressure to invest and unverifiable platforms.',
          ],
        ],
      ],
    },
    {
      k: 'SPOT THE SIGNALS',
      title: 'See how suspicious requests may appear.',
      desc: 'Fictional examples for education, not live messages or verified fraud findings.',
      tint: 'f5f7fa',
      rows: [
        [
          [
            'BANK IMPERSONATION',
            'Your account will be blocked. Verify your details immediately.',
            'Illustrative message',
          ],
          [
            'WARNING INDICATORS',
            'Urgency and sensitive information request',
            'Contact your bank through its official app or published number.',
          ],
        ],
        [
          [
            'DELIVERY MESSAGE',
            'Your parcel is on hold. Pay a small fee to release it.',
            'Illustrative message',
          ],
          [
            'WARNING INDICATORS',
            'Unexpected payment request',
            'Check the delivery status through the official courier website.',
          ],
        ],
        [
          [
            'JOB OFFER',
            'You have been selected. Pay a registration fee to secure your role.',
            'Illustrative message',
          ],
          [
            'WARNING INDICATORS',
            'Upfront fee and pressure',
            'Verify the employer independently before sharing information.',
          ],
        ],
      ],
    },
    {
      k: 'RED FLAGS',
      title: 'Recognise patterns before responding.',
      desc: 'Pause and verify when a request contains one or more of these signals.',
      tint: 'ffffff',
      rows: [
        [
          ['01', 'Urgency and pressure', 'Demands to act immediately.'],
          ['02', 'Sensitive information', 'Requests for OTPs, passwords or PINs.'],
          ['03', 'Unexpected links', 'Unfamiliar or misleading destinations.'],
        ],
        [
          ['04', 'Unusual payments', 'Unexpected fees or payment requests.'],
          ['05', 'Impersonation', 'Unverified claims of authority.'],
          ['06', 'Too-good-to-be-true offers', 'Unrealistic rewards or guaranteed returns.'],
        ],
      ],
    },
    {
      k: 'TAKE ACTION',
      title: 'Protect yourself with practical steps.',
      desc: 'If something feels suspicious, verify it independently before responding.',
      tint: 'eaf4ff',
      rows: [
        [
          [
            '01 / PAUSE',
            'Do not share sensitive data',
            'Avoid sending OTPs, passwords or payment details.',
          ],
          [
            '02 / VERIFY',
            'Use official channels',
            'Contact the organisation using a trusted source.',
          ],
          [
            '03 / REPORT',
            'Preserve relevant evidence',
            'Report suspicious activity through appropriate official channels.',
          ],
        ],
      ],
    },
    {
      k: 'TEST YOUR KNOWLEDGE',
      title: 'What would you do?',
      desc: 'Practise identifying warning indicators with this fictional scenario.',
      tint: 'ffffff',
    },
    {
      k: 'KEEP LEARNING',
      title: 'Build safer digital habits.',
      desc: 'Explore educational topics and revisit guidance when needed.',
      tint: 'f5f7fa',
      rows: [
        [
          ['GUIDE', 'Safer messaging', 'Recognise suspicious texts and emails.'],
          ['GUIDE', 'Safer payments', 'Review payment requests before approving.'],
          [
            'GUIDE',
            'After a suspected scam',
            'Contact your provider and appropriate reporting channels.',
          ],
        ],
      ],
    },
    {
      k: 'IMPORTANT TO KNOW',
      title: 'Awareness is not a guarantee of safety.',
      desc: 'ScamShield provides educational guidance and warning indicators, not definitive fraud findings.',
      tint: 'ffffff',
      rows: [
        [
          [
            'IF YOU SUSPECT FRAUD',
            'Act promptly',
            'Contact your bank or payment provider if money or account access may be at risk.',
          ],
          [
            'IN INDIA',
            'Official reporting',
            'For financial cyber fraud, call 1930 or visit cybercrime.gov.in. Use official channels.',
          ],
        ],
      ],
    },
  ],
  about: [
    {
      k: 'ABOUT SCAMSHIELD',
      title: 'Think before you trust.\nMake informed decisions.',
      desc: 'ScamShield is a portfolio project designed to help people understand suspicious digital content and take safer, more informed next steps.',
      tint: 'eaf4ff',
      rows: [
        [
          [
            'OUR PURPOSE',
            'Clarity over fear',
            'Understand warning signs without relying on guesswork.',
          ],
          [
            'OUR APPROACH',
            'Guidance over guarantees',
            'Support independent verification and informed judgement.',
          ],
        ],
      ],
    },
    {
      k: 'THE PROBLEM',
      title: 'Suspicious content can be difficult to judge.',
      desc: 'Messages, emails and links can create pressure, confusion and uncertainty. ScamShield brings warning indicators and practical guidance into one planned workspace.',
      tint: 'ffffff',
      rows: [
        [
          [
            '01 / CONFUSION',
            'Unclear warning signs',
            'Recognise urgency, impersonation and requests for sensitive information.',
          ],
          [
            '02 / PRESSURE',
            'Decisions under pressure',
            'Take time to review a request before responding or paying.',
          ],
          ['03 / ACCESS', 'Complex security language', 'Make explanations easier to understand.'],
        ],
      ],
    },
    {
      k: 'OUR DIRECTION',
      title: 'Make digital awareness more accessible.',
      desc: 'Our goal is to help users understand risks rather than simply label content as safe or unsafe.',
      tint: 'f4f6fa',
      rows: [
        [
          [
            'MISSION',
            'Support informed decisions',
            'Explain observed signals and offer practical steps for independent verification.',
          ],
          [
            'VISION',
            'Build everyday digital confidence',
            'Make scam awareness approachable through learning and multilingual explanations.',
          ],
        ],
      ],
    },
    {
      k: 'WHAT GUIDES US',
      title: 'Designed around people, not just scores.',
      desc: 'Four principles shape the planned product experience.',
      tint: 'ffffff',
      rows: [
        [
          ['01', 'Explainability', 'Show the reasons behind observed warning indicators.'],
          ['02', 'Privacy awareness', 'Encourage users to remove unnecessary personal details.'],
        ],
        [
          ['03', 'Accessibility', 'Plan clear explanations in English, Hindi and Bengali.'],
          [
            '04',
            'User control',
            'Help people decide what to do next without making decisions for them.',
          ],
        ],
      ],
    },
    {
      k: 'HOW WE APPROACH ANALYSIS',
      title: 'A transparent, layered approach.',
      desc: 'The proposed system combines multiple analysis methods. Implementation and accuracy remain subject to testing.',
      tint: 'f4f6fa',
      rows: [
        [
          [
            'INPUT',
            'Content review',
            'Message and email text, screenshots with OCR, and URL input.',
          ],
          ['ANALYSIS', 'Available signals', 'Pattern checks and available reputation information.'],
          [
            'OUTPUT',
            'Explainable guidance',
            'Warning indicators, illustrative risk scores and practical next steps.',
          ],
        ],
      ],
    },
    {
      k: 'TRUST AND LIMITATIONS',
      title: 'What ScamShield can and cannot do.',
      desc: 'ScamShield is not a substitute for professional advice, official reporting or independent verification.',
      tint: 'ffffff',
      rows: [
        [
          [
            'IMPORTANT',
            'Scores are not probabilities',
            'A risk score summarises observed warning indicators; it does not establish fraud.',
          ],
          [
            'IMPORTANT',
            'Privacy and transparency',
            'Avoid submitting passwords or OTPs. Data handling will be documented before launch.',
          ],
          [
            'IMPORTANT',
            'Community moderation',
            'Community reports are not verified fraud findings.',
          ],
        ],
      ],
    },
    {
      k: 'BEHIND THE PROJECT',
      title: 'Built as a learning-driven portfolio project.',
      desc: 'ScamShield brings together UI/UX design, web development and planned security analysis capabilities. The project is currently in the design and prototyping stage.',
      tint: 'eaf4ff',
      rows: [
        [
          [
            'DESIGN',
            'User-centred experience',
            'A consistent interface focused on clear information and accessible workflows.',
          ],
          [
            'DEVELOPMENT',
            'From concept to implementation',
            'Planned full-stack development, testing and iterative improvements.',
          ],
        ],
      ],
    },
  ],
  contact: [
    {
      k: 'CONTACT SCAMSHIELD',
      title: 'How can we help?',
      desc: 'Ask a question, share feedback or report an issue with the ScamShield experience.',
      tint: 'eaf4ff',
    },
    {
      k: 'GET IN TOUCH',
      title: 'Send us a message.',
      desc: 'Use this form for product questions and feedback. Do not include sensitive information.',
      tint: 'ffffff',
    },
    {
      k: 'QUICK HELP',
      title: 'Before you send a message.',
      desc: 'Find answers to common support questions.',
      tint: 'f4f6fa',
      questions: [
        [
          'Can I submit suspicious messages here?',
          'Use the scanner or community reporting workflow instead of the contact form.',
        ],
        [
          'Can ScamShield recover lost money?',
          'No. Contact your bank, payment provider or appropriate official authority.',
        ],
        [
          'When will I receive a reply?',
          'This is a portfolio prototype; a live support service and response times are not yet established.',
        ],
      ],
    },
  ],
  help: [
    {
      k: 'SCAMSHIELD HELP CENTRE',
      title: 'How can we help you?',
      desc: 'Find answers about scanning, risk indicators, privacy and staying safe.',
      tint: 'e8f2fc',
      rows: [
        [
          ['01 / BASICS', 'Getting started', 'Choose the right scanner.'],
          ['02 / TOOLS', 'Scanning and analysis', 'Understand scanner tools.'],
          ['03 / SAFETY', 'Risk scores and safety', 'Interpret warning indicators.'],
          ['04 / PRIVACY', 'Privacy and reporting', 'Manage data and reports.'],
        ],
      ],
    },
    {
      k: 'HELP TOPIC / 01',
      title: 'Getting started',
      desc: 'Basics and access',
      tint: 'ffffff',
      questions: [
        [
          'What is ScamShield?',
          'A portfolio prototype designed to explain suspicious digital content and suggest practical next steps.',
        ],
        ['What can I scan?', 'Messages, emails, screenshots and URLs.'],
        ['Do I need to open a suspicious link?', 'No. Paste the address without visiting it.'],
      ],
    },
    {
      k: 'HELP TOPIC / 02',
      title: 'Scanning and analysis',
      desc: 'Understand the available tools',
      tint: 'f4f6fa',
      questions: [
        [
          'How does screenshot scanning work?',
          'OCR extracts text from an image. Review and correct the extracted text before analysis.',
        ],
        [
          'What if URL reputation is unavailable?',
          'Missing reputation information is not evidence of safety. Verify independently.',
        ],
        [
          'Can I scan content in another language?',
          'English, Hindi and Bengali explanations are planned, subject to testing.',
        ],
      ],
    },
    {
      k: 'HELP TOPIC / 03',
      title: 'Risk scores and safety',
      desc: 'Interpret results carefully',
      tint: 'ffffff',
      questions: [
        [
          'What does a risk score mean?',
          'It summarises observed warning indicators, not the probability of fraud.',
        ],
        [
          'Does a low score mean a message is safe?',
          'No. ScamShield cannot guarantee safety or establish that content is genuine.',
        ],
        [
          'What should I do if something looks suspicious?',
          'Avoid sharing sensitive details and verify the sender through an official channel.',
        ],
      ],
    },
    {
      k: 'HELP TOPIC / 04',
      title: 'Privacy, history and reports',
      desc: 'Manage your information',
      tint: 'f4f6fa',
      questions: [
        [
          'What information should I avoid sharing?',
          'Do not submit passwords, OTPs, account numbers or unnecessary personal details.',
        ],
        [
          'Can I delete saved scans?',
          'Scan history is planned to include controls for managing and deleting saved records.',
        ],
        [
          'Are community reports verified fraud findings?',
          'No. Anonymised reports are intended for moderation and awareness, not definitive findings.',
        ],
      ],
    },
    {
      k: 'STILL NEED HELP?',
      title: 'Find the right support.',
      desc: 'For product questions, use Contact & Support. For suspected financial fraud, contact official channels promptly.',
      tint: 'e8f2fc',
      rows: [
        [
          ['Contact & Support', 'Ask a product question or share feedback.'],
          [
            'Suspected financial fraud',
            'Contact your bank or payment provider. In India, call 1930 or visit cybercrime.gov.in.',
          ],
        ],
      ],
    },
  ],
  privacy: [
    {
      k: 'PRIVACY & TERMS',
      title: 'Your information. Your choices.',
      desc: 'Learn what ScamShield processes and which checks you control.',
      tint: 'e8f2fc',
      preview: [
        'Your scan choices',
        'Confirming the content does not authorize external checks. AI analysis and domain reputation checks are optional and require separate permission for each scan.',
      ],
    },
  ],
};
export const features = [
  {
    k: '02 / MESSAGE SCANNER',
    title: 'Check suspicious SMS and chat messages.',
    desc: 'Paste a message to review urgency, impersonation and requests for sensitive information.',
    name: 'MESSAGE INPUT',
    input: 'Your account will be blocked. Verify your details immediately.',
    action: 'Review message',
    result: '76 / 100 · High risk indicators',
    detail: 'Urgency detected • Sensitive information request',
    caption: 'Illustrative interface · Not a live scan',
  },
  {
    k: '03 / EMAIL SCANNER',
    title: 'Understand suspicious emails before responding.',
    desc: 'Review sender details, subject and message content for phishing indicators.',
    name: 'EMAIL PREVIEW',
    input: 'From: support@example.invalid\nSubject: Immediate account verification required',
    action: 'Review email',
    result: 'High risk indicators',
    detail: 'Sender mismatch • Urgent request',
    caption: 'Illustrative interface · Not a live scan',
  },
  {
    k: '04 / SCREENSHOT SCANNER & OCR',
    title: 'Turn screenshots into readable evidence.',
    desc: 'Upload an image, review extracted text and correct OCR errors before analysis.',
    name: 'SCREENSHOT UPLOAD',
    input: 'suspicious-message.png · 1.8 MB\nExtracted text: Verify your account now.',
    action: 'Review extracted text',
    result: 'Text ready for review',
    detail: 'OCR may be incomplete or inaccurate.',
    caption: 'Illustrative interface · Not a live scan',
  },
  {
    k: '05 / URL SCANNER',
    title: 'Review available link reputation signals.',
    desc: 'Paste a URL without opening it. Reputation coverage may be incomplete.',
    name: 'URL INPUT',
    input: 'https://example.invalid/verify',
    action: 'Review URL',
    result: 'Reputation unavailable',
    detail: 'Do not open until independently verified.',
    caption: 'Illustrative interface · Not a live scan',
  },
  {
    k: '06 / EXPLAINABLE RISK SCORING',
    title: 'See the reasons behind a score.',
    desc: 'Scores summarise observed warning indicators, not the probability of fraud.',
    name: 'ILLUSTRATIVE ANALYSIS',
    input: '76 / 100 · High risk indicators',
    action: 'Review indicators',
    result: 'Score breakdown',
    detail: ['Risk meter · 76/100', ['Rectangle']],
    caption: 'Illustrative interface · Not a live scan',
  },
  {
    k: '07 / DETAILED WARNING INDICATORS',
    title: 'Understand each detected signal.',
    desc: 'Read plain-language explanations of why individual signals deserve attention.',
    name: 'DETECTED INDICATORS',
    input: 'Urgency and pressure — detected\nSensitive information request — detected',
    action: 'Review evidence',
    result: 'Context matters',
    detail: 'A warning indicator is not proof of fraud.',
    caption: 'Illustrative interface · Not a live scan',
  },
  {
    k: '08 / PERSONALISED SAFETY GUIDANCE',
    title: 'Know what to do next.',
    desc: 'Follow practical steps based on detected indicators and verify independently.',
    name: 'RECOMMENDED SAFETY PLAN',
    input:
      '01  Do not share OTPs or passwords.\n02  Verify through an official channel.\n03  Report when appropriate.',
    action: 'Review safety plan',
    result: 'Stay in control',
    detail: 'Avoid responding until you have verified the sender.',
    caption: 'Illustrative interface · Not a live scan',
  },
  {
    k: '09 / MULTILINGUAL EXPLANATIONS',
    title: 'Understand warnings in your language.',
    desc: 'Planned English, Hindi and Bengali explanations, subject to testing.',
    name: 'LANGUAGE PREFERENCE',
    input: 'English  ·  हिन्दी  ·  বাংলা',
    action: 'Choose language',
    result: 'Example explanation',
    detail: 'Never share sensitive information.',
    caption: 'Illustrative interface · Not a live scan',
  },
  {
    k: '10 / SCAN HISTORY',
    title: 'Return to earlier analyses.',
    desc: 'Find saved scans, review previous indicators and manage your records.',
    name: 'RECENT SCANS',
    table: [
      ['Scan ID', 'Type', 'Score', 'Risk'],
      ['SS-1042', 'Message', '12/100', 'Low'],
      ['SS-1041', 'URL', '72/100', 'High'],
      ['SS-1040', 'Screenshot', '45/100', 'Moderate'],
    ],
    action: 'View history',
    result: 'Saved analyses',
    detail: 'Delete records you no longer need.',
    caption: 'Illustrative interface · Not a live scan',
  },
  {
    k: '11 / COMMUNITY REPORTING',
    title: 'Help others recognise suspicious patterns.',
    desc: 'Submit anonymised reports for moderation. Reports are not verified fraud findings.',
    name: 'REPORT PREVIEW',
    input: 'Category: Delivery\nDescription: Suspicious verification request',
    action: 'Review report',
    result: 'Awaiting moderation',
    detail: 'Remove personal details before submitting.',
    caption: 'Illustrative interface · Not a live scan',
  },
  {
    k: '12 / SCAM AWARENESS & QUIZZES',
    title: 'Build confidence through practice.',
    desc: 'Explore common scam patterns and practise identifying warning signs.',
    name: 'PRACTICE QUESTION',
    input:
      'A message asks for your OTP. What should you do?\nA. Share it   B. Verify independently',
    action: 'Check answer',
    result: 'Recommended: B',
    detail: 'Never share an OTP with an unsolicited sender.',
    caption: 'Illustrative interface · Not a live scan',
  },
  {
    k: '13 / PRIVACY & SECURITY',
    title: 'Share only what is necessary.',
    desc: 'Avoid submitting passwords, OTPs or unnecessary personal information. Data handling will be documented before launch.',
    name: 'PRIVACY CHECK',
    input: 'Review your submission for personal information before continuing.',
    action: 'Review submission',
    result: 'Data minimisation',
    detail: 'Remove sensitive details from screenshots and reports.',
    caption: 'Illustrative interface · Not a live scan',
  },
];
export const featureHero = [
  'EXPLORE SCAMSHIELD',
  'Understand suspicious content.\nMake informed decisions.',
  'Four ways to scan, transparent warning indicators and practical guidance — all in one workspace.',
];
export const quiz = [
  'QUESTION 01 / SAMPLE',
  'A message asks you to share your OTP to prevent account suspension.',
  'A. Share the OTP immediately.',
  'B. Verify the request through the official bank channel.',
  'C. Forward the OTP to an unknown contact.',
  'EXAMPLE ANSWER',
  'B — Verify independently',
  'Never share an OTP with an unsolicited sender.',
];
export const contents = [
  'On this page',
  '01  Privacy overview',
  '02  Information and purpose',
  '03  Storage and choices',
  '04  Third-party services',
  '05  Terms of use',
  '06  Limitations',
  '07  Contact and updates',
];
export const articles = [
  [
    '01 / PRIVACY',
    'Privacy overview',
    'ScamShield processes scans on its server. Remove personal, sensitive and confidential information, including passwords and one-time codes. Only submit content you have permission to share.',
  ],
  [
    '02 / INFORMATION',
    'Information and purpose',
    'The server checks messages, emails and URLs. Screenshot uploads require permission for temporary server OCR. Review the extracted text before analysis. External AI receives only reduced message text, email subject and body, reviewed screenshot text or URL structure signals. Images, sender fields and full URLs are excluded from AI requests.',
  ],
  [
    '03 / USER CHOICES',
    'Storage, retention and deletion',
    'Scan history stores summaries according to your retention settings. You can delete saved scans. Reduced text may still reveal private details. Provider processing and retention depend on the applicable service terms and legal obligations.',
  ],
  [
    '04 / SERVICES',
    'Third-party services and cookies',
    'The Groq pilot is restricted to approved adults. With AI permission, eligible scans may use Google Gemini, Groq or OpenRouter via Decart, including fallback between eligible services. Local rules apply if no assessment passes validation. Separately, Google Safe Browsing may receive a four-byte hash prefix of a public domain. This may identify the domain. Leave this off for private addresses. Session cookies support sign-in.',
  ],
  [
    '05 / TERMS',
    'Responsible use',
    'Use the service for lawful awareness and analysis. Do not submit content without appropriate permission, misuse reporting tools, impersonate others or attempt to disrupt the service.',
  ],
  [
    '06 / LIMITATIONS',
    'Guidance, not guarantees',
    'Risk scores summarise observed warning indicators, not fraud probabilities. OCR and reputation signals may be incomplete. Verify independently through official channels. ScamShield is not an emergency reporting or financial recovery service.',
  ],
  [
    '07 / CONTACT',
    'Questions and policy updates',
    'Use Contact & Support for project feedback. A live privacy contact, effective date and policy update process will be established before launch.',
  ],
];
export const support = [
  [
    'PRODUCT SUPPORT',
    'Questions and technical issues',
    'Ask about scanners, analysis results or problems using the interface.',
  ],
  [
    'FEEDBACK',
    'Help improve ScamShield',
    'Share suggestions about accessibility, features or usability.',
  ],
  [
    'COMMUNITY REPORTS',
    'Report suspicious content',
    'Use community reporting to submit anonymised suspicious content for moderation.',
  ],
  [
    'IF YOU SUSPECT FINANCIAL FRAUD',
    'Contact official channels',
    'Contact your bank or payment provider promptly. In India, call 1930 or visit cybercrime.gov.in. ScamShield is not an emergency reporting service.',
  ],
];
