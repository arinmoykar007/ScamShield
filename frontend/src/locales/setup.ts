import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
const en = {
  Home: 'Home',
  Features: 'Features',
  'How it works': 'How it works',
  Awareness: 'Awareness',
  'Log in': 'Log in',
  'Get started': 'Get started',
  Overview: 'Overview',
  Settings: 'Settings',
  Profile: 'Profile',
  title: 'Think before\nyou trust.',
  welcome: 'Welcome back',
  workspace: 'Workspace',
  admin: 'Administration',
  placeholder: 'This page is planned. No live data or actions are available.',
};
const hi = {
  Home: 'होम',
  Features: 'विशेषताएँ',
  'How it works': 'कैसे काम करता है',
  Awareness: 'जागरूकता',
  'Log in': 'लॉग इन',
  'Get started': 'शुरू करें',
  Overview: 'अवलोकन',
  Settings: 'सेटिंग्स',
  Profile: 'प्रोफ़ाइल',
  title: 'भरोसा करने से पहले सोचें।',
  welcome: 'फिर से स्वागत है',
  workspace: 'कार्यस्थान',
  admin: 'प्रशासन',
  placeholder: 'यह पृष्ठ अभी तैयार नहीं है। कोई लाइव डेटा उपलब्ध नहीं है।',
};
const bn = {
  Home: 'হোম',
  Features: 'বৈশিষ্ট্য',
  'How it works': 'কীভাবে কাজ করে',
  Awareness: 'সচেতনতা',
  'Log in': 'লগ ইন',
  'Get started': 'শুরু করুন',
  Overview: 'সংক্ষিপ্ত বিবরণ',
  Settings: 'সেটিংস',
  Profile: 'প্রোফাইল',
  title: 'বিশ্বাস করার আগে ভাবুন।',
  welcome: 'আবার স্বাগতম',
  workspace: 'কর্মক্ষেত্র',
  admin: 'প্রশাসন',
  placeholder: 'এই পৃষ্ঠাটি এখনও তৈরি হয়নি। কোনো লাইভ তথ্য নেই।',
};
void i18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  resources: { en: { translation: en }, hi: { translation: hi }, bn: { translation: bn } },
  interpolation: { escapeValue: false },
});
export default i18n;
