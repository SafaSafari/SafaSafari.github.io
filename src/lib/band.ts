import { slug } from 'github-slugger';

// Splits a post into runs of prose, code, table and image, weighted by length.
// Drawn like the navigation band in a disassembler.
export type Kind = 'prose' | 'code' | 'table' | 'image';
export interface Run { kind: Kind; weight: number; anchor: string }

export function band(markdown: string): Run[] {
  const runs: Run[] = [];
  let inCode = false;
  let anchor = '';
  const add = (kind: Kind, weight: number) => {
    const last = runs.at(-1);
    if (last && last.kind === kind && last.anchor === anchor) last.weight += weight;
    else runs.push({ kind, weight, anchor });
  };
  for (const line of markdown.split('\n')) {
    if (line.startsWith('```')) { inCode = !inCode; continue; }
    if (inCode) { add('code', 70); continue; }
    const heading = line.match(/^##\s+(.+)/);
    if (heading) { anchor = slug(heading[1].replace(/`/g, '')); continue; }
    if (!line.trim()) continue;
    if (line.startsWith('![')) add('image', 400);
    else if (line.startsWith('|')) add('table', 70);
    else add('prose', line.length);
  }
  return runs;
}
