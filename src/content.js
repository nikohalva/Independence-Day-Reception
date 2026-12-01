export const FEMALE_FIRST_NAMES = [
  'Aino', 'Helmi', 'Aada', 'Siiri', 'Elsa', 'Aili', 'Kaarina', 'Liisa', 'Sofia', 'Tuulikki',
  'Marjatta', 'Anneli', 'Hilkka', 'Saara', 'Ilona', 'Venla', 'Pirkko', 'Eevi', 'Kirsi', 'Leena',
  'Minna', 'Sanna', 'Outi', 'Riikka', 'Maija', 'Hanna',
];
export const MALE_FIRST_NAMES = [
  'Eino', 'Veikko', 'Onni', 'Väinö', 'Toivo', 'Lauri', 'Matti', 'Juhani', 'Antti', 'Pekka',
  'Heikki', 'Kalle', 'Olavi', 'Tapio', 'Risto', 'Mikko', 'Jouni', 'Ossi', 'Jukka', 'Timo',
  'Ville', 'Esa', 'Sakari', 'Arto', 'Petri', 'Hannu',
];
export const LAST_NAMES = [
  'Virtanen', 'Korhonen', 'Mäkinen', 'Nieminen', 'Hämäläinen', 'Laine', 'Heikkinen', 'Koskinen',
  'Järvinen', 'Lehtonen', 'Lehtinen', 'Saarinen', 'Salminen', 'Heinonen', 'Niemi', 'Hiltunen',
  'Kinnunen', 'Turunen', 'Salonen', 'Laitinen', 'Tuominen', 'Rantanen', 'Karjalainen', 'Jokinen',
  'Mattila', 'Savolainen', 'Lahtinen', 'Ahonen', 'Kotilainen', 'Peltonen', 'Hakala', 'Vainio',
];
// Weighted outfit choices per gender: [outfit, weight].
export const OUTFIT_WEIGHTS = {
  female: [['gown', 3], ['national_costume', 2], ['uniform', 1]],
  male: [['tailcoat', 3], ['dark_suit', 2], ['uniform', 1]],
};
export const OUTFITS_BY_GENDER = {
  female: OUTFIT_WEIGHTS.female.map(([o]) => o),
  male: OUTFIT_WEIGHTS.male.map(([o]) => o),
};
export const OUTFITS = ['tailcoat', 'dark_suit', 'uniform', 'gown', 'national_costume'];
export const CAPTIONS = {
  perfect: [
    'A textbook presidential handshake.',
    'Firm, warm and perfectly timed.',
    'The kind of handshake they put in the history books.',
  ],
  good: [
    'A solid, dignified handshake.',
    'Nicely done, everyone looks pleased.',
    'Smooth enough for the evening news.',
  ],
  fingertips: [
    'A polite grasp of the fingertips.',
    'Close enough, and very courteous.',
    'The fingertips were greeted warmly.',
  ],
  wrist: [
    'A handshake that landed a little high on the wrist.',
    'Enthusiastic! The wrist was in the way.',
    'Heartfelt, if slightly off target.',
  ],
  air: [
    'The President greets… the air.',
    'A noble handshake with the atmosphere.',
    'The air has never been so well greeted.',
  ],
  yapEscapeFast: [
    'The President masterfully ends the conversation.',
    'A graceful exit, perfectly executed.',
    'Slipped away before the second anecdote.',
  ],
  yapEscapeSlow: [
    'The President was very patient. Very, very patient.',
    'Eventually, a polite escape was found.',
    'A long chat, and a warm farewell at last.',
  ],
  break: [
    'A short pause in the greeting line.',
    'Time to stretch the hand and sip some coffee.',
    'A brief intermission among the candles.',
  ],
};
export const RANKS = [
  { minScore: 0, title: 'Nervous Intern' },
  { minScore: 300, title: 'Cloakroom Apprentice' },
  { minScore: 800, title: 'Promising Greeter' },
  { minScore: 1500, title: 'Seasoned Hand-Shaker' },
  { minScore: 2500, title: 'Master of the Receiving Line' },
  { minScore: 4000, title: 'Handshake Legend of the Palace' },
];
