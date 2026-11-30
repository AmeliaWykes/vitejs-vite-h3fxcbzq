// src/symptoms.js
export const symptomGroups = [
  {
    label: '',
    options: [
      'Cramps',
      'Fatigue',
      'Acne',
      'Frequent urination',
      'Dizziness',
      'Insomnia',
      'Cravings',
      'Hot flashes',
    ],
  },
  {
    label: 'Digestion',
    options: [
      'Bloating',
      'Gassy',
      'Nausea',
      'Increased appetite +',
      'Decreased appetite -',
      'Constipation',
      'Diarrhea',
      'Vomiting',
      'Heartburn',
      'Indigestion',
    ],
  },
  {
    label: 'Pain',
    options: [
      'Sore breasts',
      'Sore nipples',
      'Backache',
      'Headache',
      'Pelvic pain',
      'Ovulation pain',
      'Migraine',
      'Pain during sex',
    ],
  },
];

function symptomIdFromName(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/\+/g, 'plus')
    .replace(/-/g, 'minus')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function getAllSymptoms(groups) {
  return groups.flatMap((g) =>
    g.options.map((name) => ({
      id: symptomIdFromName(name),
      name,
    }))
  );
}