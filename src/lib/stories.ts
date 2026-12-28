/** The models with a page about how they came to be. They live at models/<slug>/story/. */
export const stories = [
  { slug: 'phone-stand-v2', title: 'The phone stand I drew twice', line: 'One fixed angle became six.' },
  { slug: 'worm-fidget', title: 'The fidget that would not bend', line: 'One solid piece became 24 loose ones.' },
  { slug: 'jss-temple', title: 'A temple in ten prints', line: 'It is 79 cm tall, so it had to be cut up first.' },
  { slug: 'laptop-stand', title: 'A stand made of joints', line: 'Fourteen parts that have to lock and still fold.' },
];
/** The two halves of the phone stand share one story. */
export const storyOf = (slug: string) => stories.find((s) => s.slug === (slug === 'phone-stand-v1' ? 'phone-stand-v2' : slug));
