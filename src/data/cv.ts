export const experiences = [
  { company: 'MrDYAN Studio', period: '2021 — Present' },
  { company: 'Lumen Labs', period: '2019 — 2021' },
  { company: 'Northwind Agency', period: '2017 — 2019' },
  { company: 'Studio Mono', period: '2015 — 2017' },
] as const;

export const education = [
  { school: 'School of Visual Arts', period: '2013 — 2017' },
  { school: 'Le Wagon', period: '2018' },
] as const;

export const skillCategories = [
  {
    key: 'design',
    skills: [
      { name: 'Photoshop', level: 96 },
      { name: 'Illustrator', level: 92 },
      { name: 'Figma', level: 98 },
      { name: 'Canva', level: 88 },
    ],
  },
  {
    key: 'development',
    skills: [
      { name: 'React', level: 95 },
      { name: 'Next.js', level: 90 },
      { name: 'TypeScript', level: 92 },
      { name: 'TailwindCSS', level: 97 },
      { name: 'WordPress', level: 85 },
    ],
  },
  {
    key: 'marketing',
    skills: [
      { name: 'SEO', level: 89, nameKey: 'seo' },
      { name: 'Digital Marketing', level: 86, nameKey: 'digital' },
    ],
  },
] as const;

export const certificates = ['Google', 'Meta', 'Frontend Masters', 'Domestika'] as const;
