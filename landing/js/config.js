// =============================================================================
// SITE SETTINGS — edit these values; every page reads from here.
// Everything below is placeholder content until the real details are added.
// =============================================================================
window.SITE = {
  name: 'ITBEES',
  tagline: 'IT & Education Solutions',
  // Company that delivers the corporate services (services.html)
  company: 'Future Career Skill Services Pvt. Ltd.',
  established: '2016',

  // Shown on the page (any format)
  phone: '+91 98765 43210',
  // WhatsApp number: digits only, with country code, no "+" or spaces
  whatsapp: '919876543210',
  email: 'info@itbees.in',

  address: 'Main Road, Your City, Your State - 000000',
  hours: 'Mon – Sat, 9:00 AM – 7:00 PM',

  // Path to your logo image, e.g. 'images/logo.png'. Leave null to use the built-in mark.
  logo: 'images/logo-mark.png',

  // Google Maps "Embed a map" src URL. Leave null to show a photo instead.
  mapEmbedUrl: null,

  // Shown in the hero card
  nextBatch: {
    date: '15 January',
    note: 'Morning & evening batches · Limited seats',
  },

  // Shown under the hero buttons
  rating: { value: '4.9', label: 'average student rating' },

  social: {
    facebook: '#',
    instagram: '#',
    youtube: '#',
  },

  stats: [
    { value: '5,000+', label: 'Students trained' },
    { value: '6', label: 'States across eastern & central India' },
    { value: '14', label: 'Job-ready courses' },
    { value: '1 : 1', label: 'Student to computer in labs' },
  ],

  // States we operate in, shown on the India map in the "Where we are" section.
  //   id     must match a state id in js/india-map.js (or, jh, br, ct, wb, mp, ...)
  //   pin    marker position on the map, in map units (the map is 612 x 696)
  //   label  where the name sits next to the pin: 'top', 'bottom', 'left' or 'right'
  //   phone / whatsapp are optional and fall back to the main numbers above.
  states: [
    { name: 'Odisha', id: 'or', pin: [340, 398], label: 'right', phone: null, whatsapp: null },
    { name: 'Jharkhand', id: 'jh', pin: [364, 327], label: 'bottom', phone: null, whatsapp: null },
    { name: 'Bihar', id: 'br', pin: [365, 280], label: 'top', phone: null, whatsapp: null },
    { name: 'West Bengal', id: 'wb', pin: [414, 321], label: 'right', phone: null, whatsapp: null },
    { name: 'Chhattisgarh', id: 'ct', pin: [290, 381], label: 'left', phone: null, whatsapp: null },
    { name: 'Madhya Pradesh', id: 'mp', pin: [212, 329], label: 'bottom', phone: null, whatsapp: null },
  ],
};
