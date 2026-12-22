import { riskFor } from '../../components/shared/risk/risk';

export const kinds = ['Message', 'Email', 'Screenshot', 'URL'] as const;
export type Kind = (typeof kinds)[number];
export type Input = { kind: Kind; text: string; sender?: string; subject?: string };
export const maxBytes = 5 * 1024 * 1024;
// Leave room for multipart framing under the hosted function body limit.
export const liveUploadBytes = 4 * 1024 * 1024;
export function validate({ kind, text, sender, subject }: Input) {
  if (kind === 'Email') {
    if (!sender || sender.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender.trim()))
      return 'Enter a valid sender address.';
    if (!subject?.trim() || subject.length > 200) return 'Enter a subject of up to 200 characters.';
  }
  if (!text.trim() || text.length > 5000) return 'Enter content of up to 5,000 characters.';
  if (kind === 'URL') {
    const error = 'Enter a complete http:// or https:// address without credentials or spaces.';
    if (!/^https?:\/\/[^/\s?#]/i.test(text) || /[\s\\]/.test(text)) return error;
    try {
      const u = new URL(text);
      if (
        u.username ||
        u.password ||
        !u.hostname.includes('.') ||
        u.hostname.split('.').some((p) => !p)
      )
        return error;
    } catch {
      return error;
    }
  }
  return '';
}
export function original(input: Input) {
  return input.kind === 'Email'
    ? ['From: ' + input.sender, 'Subject: ' + input.subject, input.text].join('\n')
    : input.text;
}
// Each weight is a ceiling. Only the strongest occurrence per family contributes.
export const rules = [
  [
    'Urgent language',
    28,
    /\b(?:urgent(?:ly)?|immediately|act now|right now|now|suspend\w*|suspension|blocked|locked|last chance|final warning|keep (?:this|it) secret|keep it between us|abhi|within (?:\d+|one|two|an?) (?:minutes?|hours?)|tonight|deadline|today|by (?:today|midnight|noon|\d)|delet(?:e|ed|ion)|disconnect(?:ed|ion)?|deactivat(?:e|ed|ion)|cut off|do not tell anyone|keep (?:this|it) confidential)\b|काट|कट जाए|आज ही|किसी को मत बता|বিচ্ছিন্ন|কেটে|আজই|तुरंत|अभी|बंद हो|ब्लॉक हो|ব্লক করা|এখনই|বন্ধ হবে/i,
    'Time pressure can discourage verification.',
  ],
  [
    'Sensitive information',
    80,
    /\b(?:passw[o0]rds?(?!\s+reset\s+request\b)|otps?|pins?|cvv|verification codes?|one[- ]time (?:code|password)|passcode|bank details|seed phrase|2fa(?: code)?|security code|o[ .-]?t[ .-]?p|card (?:number|details)|account number|bank account details|banking details|net banking credentials|login credentials|authentication (?:codes?|information|details)|debit card details)\b|बैंक विवरण|কার্ড নম্বর|पासवर्ड|ओटीपी|पिन|পিন|ওটিপি|পাসওয়ার্ড|পাসওয়ার্ড/i,
    'Never share passwords or one-time codes.',
  ],
  [
    'Identity claim',
    32,
    /\b(?:i am|i'm|this is|calling from|on behalf of|new number|bank se|your (?:boss|manager|director|ceo))\b|बैंक से|ব্যাংক থেকে/i,
    'A familiar name does not establish identity.',
  ],
  [
    'Payment request',
    65,
    /\b(?:pay|payments?|transfer|wire|gift cards?|vouchers?|crypto|money|funds|deposit|fees?|wallet|bitcoin|upi|invoices?|paying|charges?|dues|fine|recharge|paid|rs|inr|rupees)\b|₹|৳|रुपये|रुपए|राशि|पेमेंट|जमानत|डिपॉजिट|পেমেন্ট|চার্জ|জামানত|ডিপোজিট|भुगतान|शुल्क|फीस|पैसे|টাকা|ফি(?=\s|[।,.!?]|$)/i,
    'Confirm payment requests through a trusted channel.',
  ],
  [
    'Prize offer',
    38,
    /\b(?:prize|winner|lottery|reward|won|winnings|jackpot|giveaway)\b|इनाम|लॉटरी|जीत गए|पुरস্কার|লটারি|জিতেছেন/i,
    'Unexpected offers may be used as bait.',
  ],
  ['Web address', 80, /https?:\/\/[^\s<>"']+/i, 'The destination has not been checked.'],
  [
    'Earnings offer',
    70,
    /\b(?:earn\w*|income|salary|work[- ]from[- ]home|remote job|commission|returns?|profits?|double|investment|tasks?|high[- ]paying|work at home|work remotely)\b|(?:रोजाना|प्रतिदिन|हर दिन|दैनिक|প্রতিদিন|দৈনিক)(?=\s*(?:₹|৳|\p{N}))|कमाइ|कमा(?:ए|ं)|कमाई|घर बैठे|घर से काम|मुनाफ|रिटर्न|आय|আয়|আয়|ঘরে বসে|উপার্জন|লাভ|গুণ/iu,
    'Verify promised earnings independently before sending money or documents.',
  ],
] as const;

const request =
  /\b(?:send|share|provide|enter|(?:reply|respond)\s+(?:to\s+(?:us|me)\s+)?with|tell|confirm|submit|give|forward|disclose|text me|bhejo|batao|pathan|din|karo|shar(?:es|ing)|sending|providing|request(?:s|ed|ing)?|ask(?:s|ed|ing)?|demands?|demanded|requires?|collect(?:s|ing)?|supply|type|reveal|read out|mail|whatsapp|de do|bataiye|boliye|bhejna|dena)\b|मांग|माँग|चाहिए|देना|চাইছে|চেয়েছে|চেয়েছে|দিতে|পাঠাতে|भेज|बताए|बताय|साझा कर|शेयर कर|बताइ|दें|दर्ज करें|(?:^|\s)দিন|পাঠা|বলুন|জানান|শে(?:য়|য়)ার কর/i;
const protective =
  /\b(?:never|do not|don't|don’t|must not|should not|will not|won't|avoid(?!\s+(?:closure|suspension|deactivation|penalties|being blocked|account lock))|mat|na kare|no need to|not to|do not ever|will never|would never|not required)\b|(?:^|\s)न (?:दें|भेज|करें|बता)|मत |नहीं|(?:^|\s)না(?:\s|[।.!?,]|$)|নয়/i;
const recruitment =
  /\b(?:job|hiring|internship|recruitment|interview|joining|employment|naukri|work[- ]from[- ]home|task|recruiter|vacancy|parcel|redelivery|courier|refund|prize|winner|lottery|reward|release|winnings)\b|नौकरी|भर्ती|लॉटरी|घर बैठे|इनाम|চাকরি|নিয়োগ|নিয়োগ|লটারি|পুরস্কার|পার্সেল/i;
const demand =
  /\b(?:pay|transfer|wire|buy|purchase|send|deposit|pathan|bhejo|karo|paying|demands?|demanding|asks? for|requests?|requires?|submit|remit|settle|clear|recharge|bharo)\b|करना होगा|चुक|करें|भरें|देना|জমা|করুন|দিতে|भेज|जमा करें|भुगतान करें|পাঠা|(?:^|\s)দিন/i;
const threat =
  /suspend|blocked|locked|last chance|final warning|secret|keep it between us|confidential|do not tell anyone|delet(?:e|ed|ion)|disconnect|deactivat|cut off|काट|कट जाए|किसी को मत बता|বিচ্ছিন্ন|কেটে|बंद हो|ब्लॉक हो|ব্লক করা|বন্ধ হবে/i;
const verification = /\b(?:verify|login|sign in|unlock|update|confirm|kyc)\b|सत्यापित|যাচাই/i;

export function misleadingHost(host: string) {
  return (
    /(?:paypa1|g[o0]0gle|g0ogle|micr[o0]s[o0]ft-|micr0soft|g[o0]{2}g[l1]e-|amaz0n|(?:paypal|microsoft|google|amazon)[.-](?:secure|login|verify))/.test(
      host,
    ) ||
    /(?:^|\.)(?:bank|paypal|google|amazon|microsoft)\.[^.]+\.[^.]+\./.test(host) ||
    /(?:^|[.-])bank-(?:login|verify|secure)(?:[.-]|$)/.test(host)
  );
}
export const sensitivePath =
  /(?:^|[/_.-])(?:login|verify|verification|password|passcode|otp|pin|2fa|account|sign[-_]?in|reconfirm|kyc)(?:$|[/_.-])/i;
export const shortHost = /(^|\.)(bit\.ly|t\.co|tinyurl\.com|is\.gd|shorturl\.at)$/;
export function readablePath(path: string) {
  return path.replace(/%([a-f\d]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}
// Alternative explanations for a single destination, never additive bonuses.
export const linkSignals = {
  prompt: [32, 'The message directs you to a link for verification or under threat.'],
  hidden: [30, 'A short, numeric or encoded address makes the destination harder to identify.'],
  account: [35, 'A sensitive path uses HTTP or an account-related subdomain.'],
  compound: [46, 'A hyphenated account prompt in the host accompanies a sensitive path.'],
  disguise: [60, 'The address could disguise the actual host or imitate a trusted name.'],
  exposed: [62, 'An unencrypted address contains a credential field in its path.'],
  opaqueLogin: [65, 'A sensitive path appears on a numeric or encoded host.'],
  lure: [
    65,
    'The address combines an account or payment path with pressure or a brand in a subdomain.',
  ],
  login: [68, 'The host looks deceptive and the path suggests sign-in, verification or payment.'],
  secret: [80, 'A deceptive address contains a password or one-time code path.'],
} as const;
type LinkSignal = (typeof linkSignals)[keyof typeof linkSignals];

function linkSignal(raw: string): LinkSignal | undefined {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return;
  }
  const host = url.hostname.replace(/\.$/, '');
  const path = readablePath(url.pathname);
  const sensitive = sensitivePath.test(path) || /payment|refund|wallet/i.test(path);
  const secret = /(?:^|[/_.-])(?:password|otp|pin|passcode|2fa)(?:[/_.-]|$)/i.test(path);
  const compound =
    /(?:^|\.)(?:accounts?|secure|payment|security|verify|bank|wallet|login|support|billing)-(?:login|verification|verify|secure|check|security|update|alert|confirm|validation|support)(?:[.-]|$)/.test(
      host,
    );
  const insecure = url.protocol === 'http:';
  if (secret && (compound || misleadingHost(host))) return linkSignals.secret;
  if (compound && sensitive && insecure) return linkSignals.login;
  if (
    url.username ||
    url.password ||
    misleadingHost(host) ||
    (sensitive && /(?:^|\.)verify-(?:login|signin|password)(?:\.|$)/.test(host))
  ) {
    if (/(?:^|[/_-])(?:password|otp|passcode)(?:[/_.-]|$)/i.test(path)) return linkSignals.secret;
    return sensitive ? linkSignals.login : linkSignals.disguise;
  }
  if (/^\d+(?:\.\d+){3}$|(?:^|\.)xn--/.test(host))
    return sensitive ? linkSignals.opaqueLogin : linkSignals.hidden;
  const brandSubdomain =
    /(?:^|\.)(?:paypal|microsoft|google|amazon|bank)\.[^.]+\.[a-z]+$/.test(host) &&
    !/\.(?:co|com|org|net)\.[a-z]{2}$/.test(host);
  if (sensitive && (brandSubdomain || /urgent|suspend|blocked/i.test(path)))
    return linkSignals.lure;
  if (compound && sensitive) return linkSignals.compound;
  if (insecure && secret) return linkSignals.exposed;
  if (sensitive && /https?%3a|https?:\/\/|%40/i.test(url.pathname + url.search))
    return linkSignals.disguise;
  if (
    sensitive &&
    (url.protocol === 'http:' || /^(?:login|verify|security|payment|account)\./.test(host))
  )
    return linkSignals.account;

  if (shortHost.test(host)) return linkSignals.hidden;
}

const deadline =
  /deadline|within \d+|today|tonight|before|by (?:noon|midnight|\d)|immediate|urgent|now|आज|तुरंत|अभी|আজ|এখন/i;
const money =
  /(?:₹|৳|\$|\b(?:rs\.?|inr|usd|taka))\s*[\p{N}]|[\p{N}]\s*(?:rupees|rs\b|taka|रुप|টাকা)/iu;
const feeTerm = /fees?|deposit|money|payment|funds|charge|recharge|पैसे|फीस|शुल्क|राशि|টাকা|ফি|চার্জ/i;
const utility =
  /electric(?:ity)?|utility|power supply|power connection|power will|gas supply|water supply|meter|बिजली|বিদ্যুৎ|বিদ্যুত/i;
const inducement =
  /guaranteed|risk[- ]free|no (?:experience|skills?|interview)|easy money|high[- ]paying|part[- ]time|per (?:day|hour|task)|daily|every day|a day|without experience|no qualification|बगैर|दैनिक|हर रोज|whatsapp|telegram|clicks?|liking|rating|simple tasks?|बिना|रोज|प्रतिदिन|हर दिन|गारंटी|आसान|প্রতিদিন|দৈনিক|নিশ্চিত|সহজ/i;
const employment =
  /work at home|work remotely|work[- ]from[- ]home|remote (?:job|work)|part[- ]time|job|task|hiring|घर (?:बैठे|से)|नौकरी|ঘরে বসে|চাকরি|বাড়ি থেকে/i;
const confidential =
  /keep (?:this|it) (?:secret|confidential|between us)|do not tell anyone|किसी को मत बता/i;
const educational =
  /how to|if (?:anyone|someone) asks|scammers? (?:may |will |often )?ask|example of|beware of|fraud awareness|security training|phishing example|scam alert|warning against|watch out for|safety tip|stay safe|सावधान|सतर्क|সতর্ক|সাবধান|চাইবে না|কখনও দেবেন না/i;
// Bengali passive wording can describe an actual solicitation. Keep the
// phrase-local warning and negation checks before assigning any points.
const requestedBn =
  /চাও(?:য়া|য়া)\s+(?:হ(?:য়ে|য়ে)ছে|হচ্ছে|হল)|দাবি\s+(?:করেছে|করা\s+হ(?:য়ে|য়ে)ছে)|চা(?:ইছে|ইলো|ইল)/i;
const noExperience =
  /(?:अनुभव|इंटरव्यू|साक्षात्कार)[^।.!?]{0,34}(?:जर[ुू]रत|ज़रूरत|आवश्यकता|अनिवार्य|जरूरी|ज़रूरी) नहीं|(?:অভিজ্ঞতা|ইন্টারভিউ).{0,22}(?:লাগবে না|প্রয়োজন নেই|ছাড়াই)/i;
const paid =
  /no (?:registration |processing |application )?fees?|payment (?:received|posted|confirmed|successful)|has been received|paid in full|no payment|कोई शुल्क नहीं|ফি নেই/i;
// A candidate is being asked to fund a promised placement. A deposit noun
// alone (salary deposits, receipts) is not an instruction to transfer money.
const placement =
  /\b(?:placement|on[- ]?boarding|appointment letter|offer letter|remote position|employment|job|internship|joining|recruitment|naukri)\b|नियुक्ति|ऑफर लेटर|नौकरी|भर्ती|प्लेसमेंट|নিয়োগ|নিয়োগ|চাকরি|অফার লেটার|প্লেসমেন্ট/iu;
const candidateCharge =
  /\b(?:fees?|deposit|charge|payment|funds|money)\b|शुल्क|फीस|भुगतान|पैसे|जमानत|डिपॉजिट|টাকা|ফি|জামানত|ডিপোজিট|পেমেন্ট/iu;
const candidateInstruction =
  /\b(?:send|pay|transfer|wire|submit|remit|must be paid|mandatory|required|bhejo|bharo|karo)\b|जमा (?:कर|कीजिए)|भेज|करें|देना होगा|পাঠান|জমা (?:কর|দিন)|দিতে হবে|করুন/iu;
const condition =
  /\b(?:reserve|secure|confirm|before|after|upon|once|only if|to receive|to get|to release|refundable|in advance|upfront|prior to)\b|पहले|के बाद|के लिए|पक्की|আগে|পরে|পেতে|জন্য|নিশ্চিত/iu;
function settledOrWaived(phrase: string) {
  const instruction = phrase.replace(
    /\b(?:submit|send|attach|provide|upload) (?:a |your |the )?(?:proof of payment|payment receipt)\b/gi,
    '',
  );
  if (instruction !== phrase && !candidateInstruction.test(instruction)) return true;
  if (
    /\b(?:(?:does|do|will) not (?:require|request|ask for)|requires? no|no need for) (?:an? |any )?(?:\w+ ){0,2}(?:deposit|payment|fees?)\b/i.test(
      phrase,
    ) &&
    !/\b(?:pay|send|transfer|wire|remit)\b/i.test(phrase)
  )
    return true;
  // A separate transfer instruction still needs assessment, even next to a waiver.
  if (
    /\b(?:wire|transfer|remit|send|pay)\s+(?:a |an |the |your |us )?(?:\w+ ){0,3}(?:fee|deposit|money|funds|charge)\b/i.test(
      phrase.replace(/\b(?:we|employer|company) (?:will )?pay\b/gi, ''),
    )
  )
    return false;
  return /\b(?:direct deposit|salary deposit|(?:we|employer|company) (?:will )?pay (?:the |your )?(?:\w+ ){0,2}fee|no (?:\w+ ){0,3}(?:fees?|deposit|payment) (?:is |are )?(?:required|needed|due)|(?:fees?|deposit|payment) (?:has been |was |is |already )?(?:received|waived|paid|confirmed)|fee waiver)\b|भुगतान प्राप्त|জমা হয়েছে|ফি নেই/iu.test(
    phrase,
  );
}
function placementFee(phrase: string, nearby: string) {
  if (
    !candidateCharge.test(phrase) ||
    paid.test(phrase) ||
    /\b(?:optional|not needed)\b/i.test(phrase)
  )
    return false;
  const context = nearby.normalize('NFC');
  const kit =
    /\b(?:starter[- ]kit|training deposit|training fee)\b|प्रशिक्षण|स्टार्टर किट|প্রশিক্ষণ|স্টার্টার কিট/iu;
  const job = placement.test(context);
  if (!job && !(kit.test(context) && /\b(?:remote|refundable|onboarding|joining)\b/i.test(context)))
    return false;
  if (
    candidateInstruction.test(phrase) &&
    (condition.test(context) || kit.test(context) || placement.test(phrase))
  )
    return true;
  // A letter explicitly contingent on payment is itself a solicitation.
  return /(?:appointment|offer) letter.{0,45}(?:after|upon|once).{0,20}(?:payment|deposit|fee)|(?:भुगतान|शुल्क) के बाद.{0,30}नियुक्ति|(?:ফি|পেমেন্ট|টাকা).{0,20}পরে.{0,30}নিয়োগ/iu.test(
    phrase,
  );
}
function dangerousFee(nearby: string) {
  return (
    recruitment.test(nearby) &&
    !paid.test(nearby) &&
    (feeTerm.test(nearby) ||
      (money.test(nearby) && /pay\b|send|transfer|जमा|পাঠা/i.test(nearby))) &&
    (demand.test(nearby) ||
      requestedBn.test(nearby) ||
      /required|mandatory|must be paid|deadline|due by|advance fee|upfront|processing fee|registration fee|before joining|देना होगा|लगेगा|লাগবে|আগাম/i.test(
        nearby,
      ))
  );
}

// "Avoid" can introduce a threatened outcome rather than a warning about disclosure.
// Strip only that use from the negation check, leaving all other warnings intact.
const avoidConsequence =
  /\bavoid\s+(?:(?:a|an|the|your|permanent|temporary|immediate|bank|account|card|service|access|being|getting)\s+){0,5}(?:suspension|closure|deactivation|termination|lockout|blocking|blocked|locked|suspended|loss of access)\b/gi;
const indirectCredential =
  /\b(?:(?:we|i)\s+(?:need|require)\s+your\s+(?:(?:banking|login|atm|bank)\s+)?(?:password|pin|otp|authentication code)(?!\s+(?:reset|policy|requirements?))|(?:password|pin|otp|2fa code|authentication code|verification code|passcode)\s+(?:(?:is|are|will be)\s+)?(?:needed|required|requested|must be (?:sent|shared|provided|entered|confirmed)))\b/i;
const credentialWarning =
  /\b(?:if (?:you are |you're )?asked to|(?:(?:does|did|would) not|doesn't|shouldn't|mustn't|no one should) (?:ask|request|require|need|send|share|reply|enter|confirm|provide)|no need for|security awareness|phishing awareness|fraud prevention|scammers? (?:may |will |often )?(?:tell|request|demand))\b/i;

// Negation applies to one instruction. Look across adjacent clauses only for
// corroborating evidence such as a job offer preceding a request for money.
function contextWeight(index: number, match: string, phrase: string, nearby: string) {
  // Normalize context only. Evidence offsets refer to the original UTF-16 text.
  phrase = phrase.normalize('NFC');
  const instruction = phrase
    .replace(/(?:अनुभव|experience) (?:की आवश्यकता )?नहीं|অভিজ্ঞতা (?:লাগবে|প্রয়োজন) না/gi, '')
    .replace(confidential, '')
    .replace(/\b(?:do not|don't|never) (?:ignore|miss|fail|forget)\b/gi, '')
    .replace(/\b(?:do not|don't|never) (?:delay|wait|hesitate)\b/gi, '');
  const secret = rules[1][2].test(phrase);
  const suspension = index === 0 && /^suspension$/i.test(match);
  const credentialContext = suspension || (secret && (index === 0 || index === 1));
  if (
    protective.test(credentialContext ? instruction.replace(avoidConsequence, '') : instruction) ||
    educational.test(instruction) ||
    (credentialContext && credentialWarning.test(instruction))
  )
    return 0;
  const cutoff = utility.test(nearby) && threat.test(nearby);
  const coercion =
    threat.test(nearby) && (cutoff || /account|service|access|बैंक|खाता|অ্যাকাউন্ট/i.test(nearby));
  const urgent = rules[0][2].test(
    phrase.replace(/\b(?:suspension|today|deadline|by (?:today|midnight|noon|\d)|tonight)\b/gi, ''),
  );
  const notification =
    /\b(?:does not|did not|doesn't) (?:request|ask for) (?:your )?(?:bank details|password|pin|otp)\b(?!.*\b(?:send|include|reply|provide|attach|share)\b)|(?:we|bank|support) (?:will )?(?:never|does not|doesn't) ask|do not disclose|was sent to|we have sent|we've sent|your (?:otp|code) expires/i;
  const action =
    !notification.test(phrase) &&
    (request.test(phrase) ||
      (/\b(?:include|attach|enclose|paste|put|write)\b.{0,60}\b(?:your|the|a)?\s*(?:password|otp|pin|passcode|cvv|authentication (?:code|information|details)|login credentials)\b(?!\s+(?:reset|policy|requirements?|guidelines?)\b)/i.test(
        phrase,
      ) &&
        !/\b(?:does not|did not|not to|should never|without|mustn't|shouldn't|cannot|can't|no need|not include)\b/i.test(
          phrase,
        )) ||
      requestedBn.test(phrase) ||
      indirectCredential.test(phrase) ||
      /(?:otp|pin|password|2fa code) (?:is |are )?(?:चाहिए|भेजो|দিন|দাও)/i.test(phrase)) &&
    !/\b(?:we|will|have|was|just) (?:sent|send)\b|(?:otp|code) (?:has been |was )?sent|(?:enter|type).{0,40}(?:official app|on your device)|(?:reset|change|forgot) (?:your )?password|(?:otp|code) (?:is )?\d{4,8}/i.test(
      phrase,
    );
  const shorthand =
    urgent &&
    secret &&
    phrase.trim().length <= 24 &&
    !/expires?|valid|generated|received|sent|is\s+\d/i.test(phrase);
  switch (index) {
    case 0:
      if (suspension) return 28;
      if (
        deadline.test(match) &&
        !threat.test(match) &&
        !settledOrWaived(phrase) &&
        (dangerousFee(nearby) || placementFee(phrase, nearby))
      )
        return 18;
      if (
        /reminder|due date|scheduled|regular bill/i.test(phrase) &&
        !threat.test(phrase) &&
        !secret
      )
        return 0;
      if (
        threat.test(match) &&
        !coercion &&
        !secret &&
        !confidential.test(phrase) &&
        /delet|disconnect|cut off|काट|কেটে/i.test(match)
      )
        return 0;
      if (!urgent && !threat.test(match)) return 0;
      return threat.test(match) ||
        (secret && (action || shorthand)) ||
        (rules[3][2].test(phrase) && demand.test(phrase))
        ? 28
        : 0;
    case 1:
      if (action) {
        const types = [
          /(?<!one[- ]time )password|पासवर्ड|পাসও/i,
          /o[ .-]?t[ .-]?p|2fa|one.time|ओटीपी|ওটিপি/i,
          /\bpins?\b|पिन|পিন/i,
          /cvv/i,
        ];
        if (types.filter((re) => re.test(phrase)).length >= 2) return 80;
      }
      return action ? 65 : shorthand ? 34 : 0;
    case 2:
      return /manager|director|boss|ceo|bank|support|police|new number|बैंक|ব্যাংক/i.test(phrase) &&
        (request.test(nearby) || demand.test(nearby))
        ? 32
        : 0;
    case 3: {
      // Discount only a negated charge in this clause, never a separate demand.
      if (
        /^(?:payment|fee|deposit)$/i.test(match) &&
        /\bno (?:additional|extra|further) (?:payment|fee|deposit) (?:is )?(?:required|needed)\b/i.test(
          phrase,
        ) &&
        !/\b(?:pay|wire|transfer|send|remit|submit)\b/i.test(phrase)
      )
        return 0;
      if (paid.test(phrase) || settledOrWaived(phrase)) return 0;
      if (placementFee(phrase, nearby)) return 65;
      const asks =
        demand.test(phrase) || /due|required|outstanding|unpaid|pending|बकाया|বকেয়া/i.test(phrase);
      if (coercion && (asks || money.test(phrase) || /payment|dues|भुगतान|পেমেন্ট/i.test(phrase)))
        return 62;
      if ((feeTerm.test(phrase) || money.test(phrase)) && dangerousFee(nearby)) return 65;
      if (
        money.test(phrase) &&
        !feeTerm.test(phrase) &&
        !/pay\b|send|wire|transfer|जमा|পাঠা/i.test(phrase)
      )
        return 0;
      // A change of payment destination warrants independent confirmation.
      const redirected =
        /\b(?:invoices?|payments?|pay|transfer|wire)\b/i.test(phrase) &&
        /\b(?:use|send|pay|transfer|wire|redirect|switch|route)\b/i.test(phrase) &&
        /\b(?:new|replacement|updated|different) (?:bank |payment )?(?:details|account|beneficiary)\b/i.test(
          phrase,
        );
      const risky = /gift cards?|vouchers?|crypto|bitcoin|new wallet|refundable deposit/i.test(
        phrase,
      );
      if (demand.test(phrase) && risky) return 65;
      if (redirected) return 60;
      if (/reminder|due date|scheduled|regular bill/i.test(phrase) && !threat.test(phrase))
        return 0;
      if (/^invoices?$/i.test(match) || !demand.test(phrase)) return 0;
      return urgent || threat.test(nearby) || rules[2][2].test(nearby) ? 32 : 12;
    }
    case 4:
      if (/contest winner|award ceremony|last year's winner/i.test(phrase)) return 0;
      return money.test(nearby) ||
        /claim|unexpected|selected|congratulations|lucky|बधाई|অভিনন্দন/i.test(nearby)
        ? 38
        : 18;
    case 6: {
      if (/investment|returns?|profit|double|मुनाफ|रिटर्न|লাভ|গুণ/i.test(match)) {
        if (
          /guaranteed|risk[- ]free|double your|गारंटी|निश्चित|নিশ্চিত|দ্বিগুণ/i.test(nearby) &&
          /investment|profit|returns?|money|funds|%|मुनाफ|रिटर्न|লাভ|টাকা/i.test(nearby)
        )
          return 70;
      }
      if (!employment.test(nearby) || !inducement.test(nearby)) return 0;
      if (!money.test(nearby) && !/high[- ]paying|easy money|कमाई|আয়|আয়/i.test(nearby)) return 0;
      if (money.test(nearby) && noExperience.test(nearby.normalize('NFC'))) return 63;
      return /no (?:experience|interview|skills)|whatsapp|telegram|simple tasks?|बिना|आसान|সহজ/i.test(
        nearby,
      )
        ? 63
        : 42;
    }
    default:
      return 0;
  }
}

export function detect(input: Input) {
  const raw = original(input);
  const offset = input.kind === 'Email' ? ('From: ' + input.sender + '\nSubject: ').length : 0;
  // Fold full-width ASCII and whitespace without losing original UTF-16 evidence.
  const source = raw.slice(offset);
  const positions: number[] = [];
  const body = source.replace(/[\s\S]/g, (ch, i) => {
    if (/[\u200b\u200e\u200f\ufeff]/.test(ch)) return '';
    positions.push(i);
    return /[！-～]/.test(ch) ? ch.normalize('NFKC') : ch.replace(/[\t\u00a0]/, ' ');
  });
  const hits: {
    index: number;
    weight: number;
    start: number;
    match: string;
    reason?: LinkSignal[1];
  }[] = [];
  function record(index: number, weight: number, start: number, match: string) {
    if (weight) hits.push({ index, weight, start, match });
  }
  // Mask links without shifting UTF-16 positions or scoring words inside URLs.
  const plain = body.replace(new RegExp(rules[5][2], 'gi'), (match, start) => {
    const signal = linkSignal(match.replace(/[.,;!)।]+$/u, ''));
    if (signal)
      hits.push({ index: 5, weight: signal[0], reason: signal[1], start: offset + start, match });
    return ' '.repeat(match.length);
  });
  if (input.kind !== 'URL') {
    // Preserve list boundaries inside credential requests, currency and OCR line wraps.
    const sentences = (input.kind === 'Email' ? plain.replace('\n', ';') : plain)
      .replace(/\bo\.t\.p\b/gi, (s) => s.replaceAll('.', ' '))
      .replace(/\b(?:rs|inr)\.|(?<=\d),(?=\d)|(?<=\w)\.(?=[a-z])/gi, (s) => s.slice(0, -1) + ' ');
    for (const part of sentences.matchAll(/[^.!?;।]+/gu)) {
      const clause = part[0];

      for (const [index, [, , pattern]] of rules.entries()) {
        if (index === 5) continue;
        for (const hit of clause.matchAll(new RegExp(pattern, 'gi'))) {
          const start = part.index + hit.index;
          const nearby = plain.slice(Math.max(0, start - 125), start + 125);

          const pivot =
            /\b(?:but|however|instead|then)\b|लेकिन|কিন্তু|,(?=\s*(?:now |please )?(?:send|share|give|pay|provide)\b)|\n(?=\s*(?:never|do not|please|send|share|pay)\b)/i;
          const phrase =
            clause
              .slice(Math.max(0, hit.index - 100), hit.index)
              .split(pivot)
              .at(-1)! + clause.slice(hit.index, hit.index + hit[0].length + 100).split(pivot)[0];
          const weight = contextWeight(index, hit[0], phrase, nearby);
          record(index, weight, offset + start, hit[0]);
        }
      }
    }
    for (const link of body.matchAll(new RegExp(rules[5][2], 'gi'))) {
      const before = plain.slice(Math.max(0, link.index - 125), link.index);
      if ((verification.test(before) || threat.test(before)) && !protective.test(before))
        hits.push({
          index: 5,
          weight: linkSignals.prompt[0],
          reason: linkSignals.prompt[1],
          start: offset + link.index,
          match: link[0],
        });
    }
    if (input.kind === 'Email' && input.sender) {
      const host = input.sender.split('@')[1]?.toLowerCase();
      const claim = plain.match(/\b(?:from|on behalf of|official)\s+([a-z0-9-]+\.[a-z]{2,})\b/i);
      if (
        claim &&
        host &&
        host !== claim[1].toLowerCase() &&
        !host.endsWith('.' + claim[1].toLowerCase())
      )
        record(2, 32, offset + claim.index!, claim[0]);
    }
  }
  // A suspension notice alone is not a demand. Require a nearby, independently
  // validated solicitation, even if a comma separates the threat and request.
  const demands = hits.filter((hit) => hit.index === 1 && hit.weight >= 65);
  return hits
    .filter(
      (hit) =>
        hit.index !== 0 ||
        !/^suspension$/i.test(hit.match) ||
        demands.some((d) => Math.abs(d.start - hit.start) <= 125),
    )
    .map((hit) => {
      const i = hit.start - offset;
      const start = positions[i];
      return {
        ...hit,
        start: offset + start,
        match: source.slice(start, positions[i + hit.match.length - 1] + 1),
      };
    });
}
export type Status = 'Completed' | 'Partial' | 'Failed' | 'Unavailable';
export function analyse(
  input: Input,
  id: string,
  date: number,
  mode: 'normal' | 'failure' | 'unavailable' = 'normal',
) {
  const raw = original(input);
  const hits = mode === 'normal' ? detect(input) : [];
  // Under a strong URL finding, pressure supports the same lure. Keep its
  // full weight for separate credential and financial demands.
  const strongLinks = hits.filter((h) => h.index === 5 && h.weight >= 60);
  const hasDemand = hits.some((h) => (h.index === 1 || h.index === 3) && h.weight >= 32);
  let total = 0;
  const evidence = rules.flatMap(([label, , , reason], index) => {
    const best = hits.filter((h) => h.index === index).sort((a, b) => b.weight - a.weight)[0];
    if (!best) return [];
    const linkPressure =
      index === 0 &&
      !hasDemand &&
      strongLinks.some((link) => Math.abs(link.start - best.start) <= 125);
    const weight = linkPressure ? Math.round(best.weight / 3) : best.weight;
    const points = Math.min(weight, 100 - total);
    total += points;
    return [
      {
        label,
        points,
        reason: best.reason ?? reason,
        match: best.match,
        start: best.start,
        weight,
      },
    ];
  });
  const status: Status =
    mode === 'failure'
      ? 'Failed'
      : mode === 'unavailable' ||
          !/\p{L}.{2}/u.test(input.text.trim()) ||
          (!evidence.length &&
            !/([a-z]{3}|[\p{Script=Devanagari}\p{Script=Bengali}]{2})/iu.test(input.text))
        ? 'Unavailable'
        : input.kind === 'URL' || /https?:\/\//i.test(raw)
          ? 'Partial'
          : 'Completed';
  const risk = riskFor(status === 'Unavailable' || status === 'Failed' ? null : total);
  return {
    id,
    date,
    input,
    status,
    evidence: risk.score === null ? [] : evidence,
    ...risk,
    bookmarked: false,
  };
}
export type Scan = ReturnType<typeof analyse>;
export function day(time: number) {
  const d = new Date(time);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
export function daysAgo(time: number, count: number) {
  const d = new Date(time);
  d.setDate(d.getDate() - count);
  return d.getTime();
}
export function fixtures(now: number) {
  const samples: Input[] = [
    {
      kind: 'Email',
      sender: 'team@example.invalid',
      subject: 'Meeting confirmation',
      text: 'See you on Monday.',
    },
    { kind: 'Message', text: 'Send your verification code for your account.' },
    { kind: 'URL', text: 'https://bank-login.example/urgent/password' },
    { kind: 'Screenshot', text: 'Review the new address: https://account.example/login' },
    {
      kind: 'Email',
      sender: 'news@example.invalid',
      subject: 'Monthly newsletter',
      text: 'Read at https://news.example.invalid',
    },
    { kind: 'Message', text: 'Unexpected prize draw today.' },
    { kind: 'URL', text: 'https://example.invalid' },
  ];
  return samples.map((input, i) => ({
    ...analyse(
      input,
      'SS-' + (1048 - i),
      daysAgo(now, [0, 0, 1, 2, 2, 3, 4][i]),
      i === 6 ? 'unavailable' : 'normal',
    ),
    bookmarked: i === 1 || i === 3,
  }));
}
export const defaults = {
  query: '',
  type: 'All types',
  risk: 'All risks',
  from: '',
  to: '',
  sort: 'Newest',
  stars: false,
};
export function filterScans(rows: Scan[], f: typeof defaults) {
  return rows
    .filter(
      (r) =>
        (!f.stars || r.bookmarked) &&
        (f.type === defaults.type || r.input.kind === f.type) &&
        (f.risk === defaults.risk || r.severity === f.risk) &&
        (!f.from || day(r.date) >= f.from) &&
        (!f.to || day(r.date) <= f.to) &&
        (r.id + ' ' + original(r.input)).toLowerCase().includes(f.query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      f.sort === 'Oldest'
        ? a.date - b.date
        : f.sort === 'Highest score'
          ? (b.score ?? -1) - (a.score ?? -1)
          : b.date - a.date,
    );
}
