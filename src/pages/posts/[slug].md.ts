import { getPosts } from '../../lib/posts';

// Plain Markdown copy of each post, for agents and other text tools
export async function getStaticPaths() {
  return (await getPosts()).map((post) => ({ params: { slug: post.id }, props: { post } }));
}
export function GET({ props }: { props: any }) {
  const { title, description, date, ai } = props.post.data;
  const url = `https://safa.re/posts/${props.post.id}/`;
  const body = (props.post.body ?? '').replace(/\]\(\//g, '](https://safa.re/');
  const head = [`# ${title}`, `> ${description}`, `Author: Safa Safari (Hasan Safari)  \nPublished: ${date.toISOString().slice(0, 10)}  \nSource: ${url}`, ai].filter(Boolean);
  return new Response(`${head.join('\n\n')}\n\n${body.trim()}\n`, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
