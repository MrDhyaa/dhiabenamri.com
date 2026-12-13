export interface Project {
  slug: string;
  categoryKey: 'web' | 'editorial' | 'brand' | 'marketing';
  tags: string[];
  image: string;
  link: string;
  year: string;
  client: string;
  gallery: string[];
}

export const projects: Project[] = [
 {
  slug: 'hps71',
  categoryKey: 'web',
  tags: ['React', 'TypeScript', 'Vite', 'Tailwind CSS'],
  image: '/images/hps71.fr.png',
  link: 'https://hps71.fr',
  year: '2026',
  client: 'HPS71',
  gallery: ['/images/hps71.fr.png'],
},
  {
  slug: 'shahinaz-magazine',
  categoryKey: 'editorial',
  tags: ['Editorial Design', 'Content Writing', 'Layout Design'],
  image: '/images/shahinaz-magazine.png',
  link: 'https://www.coollibri.com/bibliotheque-en-ligne/magazine-shahinaz/shahinaz-magazine_1116155',
  year: '2025',
  client: 'Chahinaz Khider',
  gallery: [
    '/images/shahinaz-magazine.png',
  ],
},
  {
    slug: 'helix-studio',
    categoryKey: 'web',
    tags: ['React', 'TailwindCSS', 'Framer Motion'],
    image:
      'https://images.pexels.com/photos/196645/pexels-photo-196645.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
    link: '#',
    year: '2023',
    client: 'Helix Studio',
    gallery: [
      'https://images.pexels.com/photos/196645/pexels-photo-196645.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
    ],
  },
  {
    slug: 'pulse-analytics',
    categoryKey: 'web',
    tags: ['Next.js', 'TypeScript'],
    image:
      'https://images.pexels.com/photos/5905705/pexels-photo-5905705.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
    link: '#',
    year: '2023',
    client: 'Pulse Analytics',
    gallery: [
      'https://images.pexels.com/photos/5905705/pexels-photo-5905705.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
    ],
  },
  {
    slug: 'atlas-coffee',
    categoryKey: 'brand',
    tags: ['Illustrator', 'InDesign'],
    image:
      'https://images.pexels.com/photos/302899/pexels-photo-302899.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
    link: '#',
    year: '2022',
    client: 'Atlas Coffee Co.',
    gallery: [
      'https://images.pexels.com/photos/302899/pexels-photo-302899.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
    ],
  },
  {
    slug: 'drift-social',
    categoryKey: 'marketing',
    tags: ['Canva', 'Photoshop'],
    image:
      'https://images.pexels.com/photos/267350/pexels-photo-267350.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
    link: '#',
    year: '2022',
    client: 'Drift Social',
    gallery: [
      'https://images.pexels.com/photos/267350/pexels-photo-267350.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
    ],
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
