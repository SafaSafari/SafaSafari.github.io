import { getPosts } from '../lib/posts';

export async function GET() {
  const posts = await getPosts();
  const list = (lang: string) => posts.filter((p) => p.data.lang === lang)
    .map((p) => `- [${p.data.title}](https://safa.re/posts/${p.id}.md): ${p.data.description}`).join('\n');
  return new Response(`# Safa Safari

> Personal site of Safa Safari (Hasan Safari, صفا صفری), a reverse engineer, software developer and network engineer in Tehran. Works on Android apps and native binaries. Placed 4th in Cyber Security at WorldSkills Shanghai 2026, with a Medal for Excellence and the Best of Nation award.

Every post is available as Markdown: replace the trailing slash of its address with \`.md\`.

## Posts

${list('en')}

## Posts in Persian

${list('fa')}

## Projects

- [ss-cloud-scanner](https://github.com/SafaSafari/ss-cloud-scanner): Finds Cloudflare IP addresses that work well on Iranian networks
- [jiagu_unpacker](https://github.com/SafaSafari/jiagu_unpacker): Recovers original DEX files from APKs packed with the open-source Jiagu packer
- [bypass_libpairipcore](https://github.com/SafaSafari/bypass_libpairipcore): Notes and a script on the tamper and signature checks in libpairipcore
- [electrodar](https://github.com/SafaSafari/electrodar): Extracts WireGuard configurations from two Iranian gaming services
- [hp-bios-setup](https://github.com/SafaSafari/hp-bios-setup): Shows and edits all 4329 BIOS settings of the HP Victus 15-fa0xxx
- [barracuda-x-linux](https://github.com/SafaSafari/barracuda-x-linux): Changes a Razer Barracuda X's game mode and equalizer from Linux
- [bbb-downloader](https://github.com/SafaSafari/bbb-downloader): Saves BigBlueButton class recordings for offline viewing
- [adobe-connect-reconstruct](https://github.com/SafaSafari/adobe-connect-reconstruct): Turns the raw files of an Adobe Connect recording into one video

## More

- [About and contact](https://safa.re/about/): Competitions, open-source contributions and contact details
- [RSS feed](https://safa.re/rss.xml)
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
