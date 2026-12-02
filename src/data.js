export const FILMS = {
  xpel: {
    name: 'XPEL',
    base: 100000,
    desc: 'Proper protection at the most accessible price. Ultra-clear, high-gloss film that takes the stone chips, scratches and stains so your paint does not.',
    tags: ['Clear', 'High gloss', 'Best value'],
  },
  llumar: {
    name: 'Llumar',
    base: 120000,
    desc: 'A step up in clarity and finish for cars that live on both highway and city roads. Hydrophobic, easy to wash and built to last.',
    tags: ['Clear', 'High gloss', 'Hydrophobic'],
  },
  scotchgard: {
    name: 'Scotchgard',
    base: 140000,
    desc: 'A premium clear film from 3M, for owners who want a name they already trust on their paint.',
    tags: ['Clear', 'High gloss', '3M'],
  },
  colored: {
    name: 'Colored PPF',
    base: 160000,
    desc: 'Change the colour and keep the protection. Pick a shade and your car is transformed and protected in a single install.',
    tags: ['Colour', 'Gloss or satin', 'Full protection'],
  },
}

export const COLORS = [
  { n: 'Gloss black', c: '#0b0e13' },
  { n: 'Satin grey', c: '#5d6873' },
  { n: 'Midnight blue', c: '#163a7a' },
  { n: 'Racing red', c: '#a3121e' },
  { n: 'Pearl white', c: '#d9dfe5' },
  { n: 'Forest green', c: '#1a4a35' },
]

export const SIZES = {
  compact: { label: 'Compact', ex: 'Hatchbacks', m: 0.9 },
  sedan: { label: 'Sedan', ex: 'Saloons, coupes', m: 1 },
  suv: { label: 'SUV', ex: 'Crossovers, estates', m: 1.2 },
  large: { label: 'Large', ex: 'Big SUVs, pickups', m: 1.4 },
}

export const PANELS = {
  bumperF: { label: 'Front bumper', w: 0.3 },
  hood: { label: 'Hood', w: 0.3 },
  fenders: { label: 'Front fenders', w: 0.28 },
  mirrors: { label: 'Mirrors', w: 0.12 },
  doors: { label: 'Doors', w: 0.6 },
  roof: { label: 'Roof', w: 0.4 },
  quarters: { label: 'Rear quarters', w: 0.3 },
  boot: { label: 'Boot', w: 0.25 },
  bumperR: { label: 'Rear bumper', w: 0.25 },
}

export const FRONT = ['bumperF', 'hood', 'fenders', 'mirrors']

export const PRESETS = [
  { id: 'front', label: 'Full front', keys: FRONT },
  { id: 'sides', label: 'Front + sides', keys: FRONT.concat(['doors', 'quarters']) },
  { id: 'full', label: 'Full body', keys: Object.keys(PANELS) },
]

export const PAINT_DEFAULT = '#1b3350'

export const PHONE_WA = 'https://wa.me/254795557083'
