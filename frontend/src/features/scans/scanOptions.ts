export const options = {
  Message: [
    'MessageSquare',
    'Review SMS or chat text',
    'Paste a suspicious SMS, chat or social media message.',
  ],
  Email: ['Mail', 'Check sender and content', 'Review sender details and email content.'],
  Screenshot: [
    'Image',
    'Review text from an image',
    'Choose a screenshot and enter text manually or try the simulated sample.',
  ],
  URL: [
    'Link',
    'Review address patterns',
    'Paste a suspicious address without opening it. No live reputation lookup.',
  ],
} as const;
