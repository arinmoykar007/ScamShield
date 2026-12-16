import type { Scan } from './analysis';
const levels = {
  en: {
    Low: 'Low risk',
    Moderate: 'Moderate risk',
    High: 'High risk',
    Critical: 'Critical risk',
    Unknown: 'Unknown risk',
  },
  hi: {
    Low: 'कम जोखिम',
    Moderate: 'मध्यम जोखिम',
    High: 'उच्च जोखिम',
    Critical: 'गंभीर जोखिम',
    Unknown: 'जोखिम अज्ञात',
  },
  bn: {
    Low: 'কম ঝুঁকি',
    Moderate: 'মাঝারি ঝুঁকি',
    High: 'উচ্চ ঝুঁকি',
    Critical: 'গুরুতর ঝুঁকি',
    Unknown: 'ঝুঁকি অজানা',
  },
};
export function explanation(r: Scan, language: string) {
  const unknown = r.score === null;
  const partial = r.status === 'Partial';
  if (language === 'hi')
    return (
      levels.hi[r.severity] +
      '। ' +
      (unknown
        ? 'अंक देने के लिए पर्याप्त जानकारी नहीं है।'
        : 'मिले चेतावनी संकेतों की संख्या: ' +
          r.evidence.length +
          '। ' +
          (partial ? 'लिंक की जाँच उपलब्ध नहीं है। ' : '')) +
      'यह केवल एक उदाहरण है। सुरक्षा की गारंटी नहीं है। पहले आधिकारिक स्रोत से पुष्टि करें।'
    );
  if (language === 'bn')
    return (
      levels.bn[r.severity] +
      '। ' +
      (unknown
        ? 'স্কোর দেওয়ার জন্য পর্যাপ্ত তথ্য নেই।'
        : 'পাওয়া সতর্কতার সংখ্যা: ' +
          r.evidence.length +
          '। ' +
          (partial ? 'লিঙ্ক যাচাই করা যায়নি। ' : '')) +
      'এটি কেবল একটি উদাহরণ। নিরাপত্তার নিশ্চয়তা নেই। আগে নির্ভরযোগ্য উৎস থেকে যাচাই করুন।'
    );
  return (
    levels.en[r.severity] +
    '. ' +
    (unknown
      ? 'Insufficient information to score. '
      : r.evidence.length +
        ' warning indicators found. ' +
        (partial ? 'Link checks unavailable. ' : '')) +
    'Illustrative only. Verify independently. No result guarantees safety.'
  );
}
