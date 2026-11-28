// Describes every editable field, so the editor can build its forms automatically.
// Add a field here (and a default in content/defaults) and it appears in the editor.

export type Field =
  | { k: string; label: string; type: 'text' | 'textarea' | 'rich' | 'image' | 'video' | 'number'; help?: string }
  | { k: string; label: string; type: 'strings'; help?: string; itemLabel?: string }
  | { k: string; label: string; type: 'images'; help?: string }
  | { k: string; label: string; type: 'list'; item: Field[]; itemTitle?: string; help?: string }
  | { k: string; label: string; type: 'group'; fields: Field[]; help?: string }
  | { k: string; label: string; type: 'fees'; help?: string };

const RICH = 'New line = line break. Put *asterisks* around words to show them in gold.';
const t = (k: string, label: string, help?: string): Field => ({ k, label, type: 'text', help });
const ta = (k: string, label: string, help?: string): Field => ({ k, label, type: 'textarea', help });
const r = (k: string, label: string): Field => ({ k, label, type: 'rich', help: RICH });
const img = (k: string, label: string, help?: string): Field => ({ k, label, type: 'image', help });
const vid = (k: string, label: string, help?: string): Field => ({ k, label, type: 'video', help: help || 'MP4, ideally under 15 MB. Plays muted and on a loop.' });
const g = (k: string, label: string, fields: Field[], help?: string): Field => ({ k, label, type: 'group', fields, help });
const list = (k: string, label: string, item: Field[], itemTitle?: string, help?: string): Field => ({ k, label, type: 'list', item, itemTitle, help });
const heading = (prefix = ''): Field[] => [t('eyebrow', `${prefix}Small heading`), r('title', `${prefix}Big heading`)];
const qa = list('items', 'Questions', [t('q', 'Question'), ta('a', 'Answer')], 'q');

export const SITE_SCHEMAS: Record<string, { title: string; description: string; fields: Field[] }> = {
  home: {
    title: 'Homepage',
    description: 'Everything on the homepage. Destination cards come from Destinations.',
    fields: [
      t('seoTitle', 'Browser tab & Google title'),
      ta('seoDescription', 'Google description'),
      g('hero', 'Opening video', [...heading(), r('text', 'Text under the heading'), t('cta', 'Button label'), vid('video', 'Background film'), img('poster', 'Image shown while the film loads'), t('caption', 'Caption (bottom right)')]),
      g('film', 'Rounded film section', [vid('video', 'Film'), img('poster', 'Still image'), ...heading(), r('text', 'Text'), t('caption', 'Caption')]),
      g('intro', 'Introduction', [t('eyebrow', 'Small heading'), r('text', 'Large statement'), ta('subtext', 'Paragraph'), t('link', 'Link label')]),
      t('statsEyebrow', 'Numbers: small heading'),
      list('stats', 'Numbers (count up on scroll)', [{ k: 'value', label: 'Number', type: 'number' }, t('suffix', 'After the number', 'e.g. + or ,000+'), t('label', 'Label')], 'label'),
      g('why', 'Why us (USPs)', [...heading(), ta('text', 'Intro'), list('items', 'Promises', [t('title', 'Title (shown in capitals)'), ta('text', 'One line')], 'title'), ta('footnote', 'Footnote')]),
      g('universities', 'University logos strip', [t('eyebrow', 'Small heading'), list('items', 'Universities', [t('name', 'University name'), t('mark', 'Short name (shown if no logo)'), img('logo', 'Logo', 'Any colour: it is shown in monochrome automatically. PNG or SVG with a transparent background works best.')], 'name'), ta('note', 'Line under the logos')]),
      g('rhythm', 'Ten days section', [...heading(), r('text', 'Text'), list('items', 'Parts of the program', [t('title', 'Title'), t('tag', 'Tag (right side)'), ta('text', 'Description')], 'title')]),
      g('quote', 'Dark quote band', [...heading(), t('cta', 'Button label')]),
      g('collection', 'Destinations heading', [...heading(), r('text', 'Text')])
    ]
  },
  about: {
    title: 'Our story',
    description: 'The Our story page. University names come from Destinations.',
    fields: [
      t('seoTitle', 'Browser tab & Google title'),
      g('hero', 'Opening image', [...heading(), r('text', 'Text'), t('cta', 'Button label'), img('image', 'Photo'), t('position', 'Photo focus', 'e.g. center 40% moves the crop down')]),
      g('intro', 'Who we are', [t('eyebrow', 'Small heading'), r('text', 'Large statement')]),
      g('principles', 'Promises (dark section)', [...heading(), list('items', 'Promises', [t('title', 'Title'), ta('text', 'Text')], 'title')]),
      g('universities', 'Universities list', [...heading(), ta('text', 'Line under the heading')]),
      g('quote', 'Founder quote', [img('image', 'Background photo'), ta('text', 'Quote'), t('by', 'Name and title')]),
      g('schools', 'Partner schools', [...heading(), { k: 'logos', label: 'School logos', type: 'images', help: 'Shown in monochrome.' }, ta('note', 'Line under the logos')])
    ]
  },
  care: {
    title: 'Care & safety',
    description: 'Care & safety page. Payment details and the country document come from Countries.',
    fields: [
      t('seoTitle', 'Browser tab & Google title'),
      g('hero', 'Opening image', [...heading(), r('text', 'Text'), t('cta', 'Button label'), img('image', 'Photo'), t('position', 'Photo focus')]),
      g('steps', 'Steps', [...heading(), ta('text', 'Text'), list('items', 'Steps', [t('title', 'Title'), ta('text', 'Text')], 'title')]),
      g('pillars', 'On the ground (dark section)', [...heading(), list('items', 'Points', [t('title', 'Title'), ta('text', 'Text')], 'title')]),
      g('documents', 'Documents', [...heading(), list('items', 'Documents for everyone', [t('name', 'Document'), ta('detail', 'Detail'), t('when', 'When')], 'name'), g('visa', 'Visa line (shown last)', [t('name', 'Document'), ta('detail', 'Detail'), t('when', 'When')])], 'The country-specific document (e.g. Emirates ID) is added automatically from Countries.'),
      g('payments', 'Payments', [...heading(), ta('note', 'Note')]),
      g('refunds', 'Cancellations', [...heading(), list('items', 'Terms', [t('when', 'When'), t('refund', 'Refund')], 'when')]),
      g('faqs', 'Questions', [...heading(), qa])
    ]
  },
  gallery: {
    title: 'Gallery & videos',
    description: 'The past programs page: photos and YouTube films. The homepage shows a preview once you add some.',
    fields: [
      t('seoTitle', 'Browser tab & Google title'),
      t('eyebrow', 'Small heading'), r('title', 'Big heading'), ta('text', 'Intro'),
      list('videos', 'YouTube films', [t('youtube', 'YouTube link', 'Paste the full link, e.g. https://www.youtube.com/watch?v=…'), t('title', 'Title')], 'title'),
      list('photos', 'Photos', [img('image', 'Photo'), t('caption', 'Caption'), t('destination', 'Destination'), t('year', 'Year')], 'caption'),
      t('instagramNote', 'Line next to the Instagram link')
    ]
  },
  partners: {
    title: 'Partner schools',
    description: 'The partner schools page and the logos on Our story.',
    fields: [
      t('seoTitle', 'Browser tab & Google title'),
      t('eyebrow', 'Small heading'), r('title', 'Big heading'), ta('text', 'Intro'),
      list('schools', 'Schools', [t('name', 'School name'), t('city', 'City'), t('country', 'Country'), img('logo', 'Logo', 'Any colour; shown in monochrome.')], 'name'),
      t('cta', 'Button label')
    ]
  },
  accounts: {
    title: 'Family & school accounts',
    description: 'Wording inside the accounts: booking terms, the consent letter, health forms, packing list.',
    fields: [
      ta('welcome', 'Family account welcome line'),
      ta('terms', 'Booking terms (ticked before booking)'),
      { k: 'consent', label: 'Parent consent letter', type: 'textarea', help: 'Use {student}, {destination} and {cohort}; they are filled in automatically. Changes apply to letters signed from now on.' },
      ta('allergyIntro', 'Allergy form intro'),
      ta('medicalIntro', 'Medical form intro'),
      { k: 'packing', label: 'Packing list', type: 'strings' },
      ta('schoolWelcome', 'School account welcome line'),
      { k: 'teacherRule', label: 'Students per free teacher place (schools only, never shown publicly)', type: 'number' }
    ]
  },
  global: {
    title: 'Menu, footer & forms',
    description: 'Shared across every page: menu, closing, footer, the talk-to-us section, info sessions and call times.',
    fields: [
      list('nav', 'Menu links', [t('label', 'Label'), t('href', 'Link', 'e.g. /our-story or /#destinations')], 'label'),
      t('planButton', 'Header button label'),
      t('address', 'Address (footer)'),
      t('alertEmail', 'Email for new enquiry alerts', 'Comma-separate several addresses. Needs email sending to be set up.'),
      g('social', 'Social media links', [t('instagram', 'Instagram link'), t('youtube', 'YouTube link'), t('facebook', 'Facebook link'), t('linkedin', 'LinkedIn link')]),
      g('closing', 'Closing', [t('eyebrow', 'Small heading'), r('title', 'Big closing line'), r('tagline', 'Tagline')]),
      { k: 'footer', label: 'Footer lines', type: 'strings' },
      g('talk', 'Talk to us section', [...heading(), ta('text', 'Text'), t('whatsappTitle', 'WhatsApp card title'), ta('whatsappText', 'WhatsApp card text'), t('callTitle', 'Call card title'), ta('callText', 'Call card text'), t('sessionTitle', 'Session card title'), ta('sessionText', 'Session card text')]),
      list('sessions', 'Free online info sessions', [t('title', 'Session'), t('when', 'Day and time', 'The visitor’s time zone is added automatically, e.g. IST')], 'title'),
      { k: 'callTimes', label: 'Counselling call times', type: 'strings', help: 'e.g. 10:00' },
      g('enquiry', 'Enquiry form', [t('eyebrow', 'Small heading'), t('title', 'Title'), ta('thanks', 'Thank-you message')])
    ]
  }
};

export const DESTINATION_SCHEMA: Field[] = [
  t('name', 'Country name (big title on the card)'),
  t('subject', 'Subject'),
  t('tagline', 'Short line under the subject'),
  img('cardImage', 'Card photo'),
  t('university', 'Host university'),
  t('city', 'City'),
  t('seoTitle', 'Browser tab & Google title'),
  { k: 'tags', label: 'Program finder keywords', type: 'strings', help: 'Used by the “Find your program” quiz. Use any of: technology, business, design, biology, medicine, chemistry, physics, space, environment, engineering, science, culture, city, nature.' },
  { k: 'fees', label: 'Fee for this destination, per country', type: 'fees', help: 'Leave empty to use the country’s standard fee.' },
  g('hero', 'Opening', [...heading(), r('text', 'Text'), img('image', 'Photo'), vid('video', 'Film (optional)', 'If set, plays instead of the photo.'), t('alt', 'Describe the photo (for screen readers)'), t('position', 'Photo focus', 'e.g. center 40%')]),
  g('overview', 'Overview', [t('eyebrow', 'Small heading'), r('text', 'Large statement')]),
  list('facts', 'Key facts', [t('k', 'Label'), t('v', 'Value', 'Use “From” as the label to show the visitor’s departure cities automatically.')], 'k'),
  g('days', 'The ten days', [ta('intro', 'Intro'), list('items', 'Days', [t('title', 'Title'), t('tag', 'Tag'), ta('text', 'Description')], 'title')]),
  g('capstone', 'Capstone', [img('image', 'Photo'), r('title', 'Heading'), ta('text', 'Text')]),
  list('care', 'Care points', [t('title', 'Title'), ta('text', 'Text')], 'title'),
  { k: 'included', label: 'Included', type: 'strings' },
  list('faqs', 'Questions', [t('q', 'Question'), ta('a', 'Answer')], 'q'),
  list('faculty', 'Faculty (shown once added)', [t('name', 'Name'), t('title', 'Title and department'), img('photo', 'Photo'), ta('bio', 'Short bio')], 'name')
];

export const COUNTRY_SCHEMA: Field[] = [
  t('name', 'Name shown to visitors'),
  t('currency', 'Currency'),
  t('fee', 'Standard fee', 'e.g. AED 18,500'),
  t('feeNote', 'Note under the fee'),
  { k: 'cities', label: 'Departure cities', type: 'strings' },
  t('window', 'Travel window', 'e.g. Mid-July – mid-August 2027'),
  list('cohorts', 'Cohorts', [t('name', 'Name'), t('dates', 'Dates'), t('seats', 'Places remaining')], 'name'),
  ta('payment', 'Payment text (destination pages)'),
  t('paymentShort', 'Payment summary (Care & safety)'),
  g('document', 'Country-specific document', [t('name', 'Document'), ta('detail', 'Detail'), t('when', 'When')]),
  t('timezone', 'Time zone label', 'e.g. IST, GST'),
  t('whatsapp', 'WhatsApp number', 'Full international number, e.g. +971 50 123 4567'),
  t('email', 'Email'),
  { k: 'bankDetails', label: 'Bank transfer details (shown to families paying by transfer)', type: 'textarea' }
];
