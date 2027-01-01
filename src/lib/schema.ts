const site = 'https://safa.re';
export const person = {
  '@type': 'Person',
  '@id': `${site}/#person`,
  name: 'Safa Safari',
  alternateName: ['Hasan Safari', 'Hasan (Safa) Safari', 'صفا صفری', 'حسن صفری', 'SafaSafari'],
  url: `${site}/`,
  image: `${site}/safa.jpg`,
  jobTitle: 'Reverse Engineer',
  address: { '@type': 'PostalAddress', addressLocality: 'Tehran', addressCountry: 'IR' },
  knowsAbout: ['Reverse engineering', 'Android security', 'Malware analysis', 'Computer networking'],
  award: [
    'Best of Nation, WorldSkills Shanghai 2026',
    'Medal for Excellence in Cyber Security, WorldSkills Shanghai 2026',
    'Gold medal in Cyber Security, 22nd National Skills Competition of Iran',
  ],
  sameAs: [
    'https://github.com/SafaSafari',
    'https://x.com/SafaSafari3',
    'https://www.linkedin.com/in/SafaSafari',
    'https://t.me/SafaSafari',
  ],
};
const ref = { '@id': person['@id'] };
const graph = (...nodes: object[]) => ({ '@context': 'https://schema.org', '@graph': [person, ...nodes] });

export const homeSchema = graph({ '@type': 'WebSite', '@id': `${site}/#website`, url: `${site}/`, name: 'Safa Safari', publisher: ref });
export const aboutSchema = graph({ '@type': 'ProfilePage', url: `${site}/about/`, mainEntity: ref });
export const postSchema = (id: string, d: { title: string; description: string; date: Date; lang: string }) =>
  graph({
    '@type': 'BlogPosting', headline: d.title, description: d.description, inLanguage: d.lang,
    datePublished: d.date.toISOString(), url: `${site}/posts/${id}/`, mainEntityOfPage: `${site}/posts/${id}/`,
    author: ref, publisher: ref,
  });
