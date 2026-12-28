# Ansh Jain

The portfolio site. Built with [Astro](https://astro.build), React, Tailwind, GSAP and three.js.

## Put it online

1. Push to `main`.
2. On GitHub, open Settings, then Pages, and set Source to **GitHub Actions**. Once is enough.
3. Every push after that publishes to https://ajain102.github.io/PrinterTinker/

To see it on your own computer: `npm install`, then `npm run dev`. Needs Node 22.18 or newer.

## Everyday changes

| To do this | Change this |
| --- | --- |
| Open the feedback form, or close it ("Coming soon") | Set `feedbackOpen` to `true` or `false` in `src/lib/site.ts` |
| Change the site name or email address | `siteName` and `email` in `src/lib/site.ts` |
| Change the resume | Replace `public/ansh-jain-resume.pdf`. Take the home address and phone number out first |
| Add or edit a printed model | `projects` in `src/lib/models.ts` |
| Add or edit a model that is not printed | `src/data/library.json` |
| Change the models that can be thrown on the 3D models page | `picks` in `src/components/Pile.astro` |
| Add or edit a team project | `src/lib/team.ts` |
| Add a team, job, talk or award | `src/lib/resume.ts` |
| Change the About page, school or skills | `src/pages/about.astro` |
| Choose the models on the front page | `shows` and `picks` in `src/pages/index.astro` |
| Change the colors or fonts | `@theme` at the top of `src/styles/global.css` |
| Change the date in the footer | `updated` in `src/lib/site.ts` |

## The files of a model

They are all named after the model's `slug`, the last part of its address.

| File | What it is |
| --- | --- |
| `public/3d/<slug>.glb` | The 3D model on its page |
| `public/render/<slug>.webp`, `<slug>-m.webp` and `<slug>-s.webp` | Its picture without a background, 1600, 900 and 480 px |
| `public/render/<slug>-close.webp` and `<slug>-close-s.webp` | The closer picture, 1600 and 800 px wide |
| `src/data/renders.json` | The size of that picture and of the real thing in millimetres |
| `public/files/<slug>.stl` or `<slug>.zip` | The download |

The Earth on the 3D models page uses NASA's Blue Marble pictures and height map, which are free for anyone to use.

Photos go in `public/media`, each one twice: `name.webp` (1400 px wide) and `name-s.webp` (640 px wide).
`npm test` tells you if a file is missing. The files of team projects belong to the team, so they are never in `public/files`.

## Approve feedback

New feedback stays hidden until someone checks it.

1. Open the [reviews table](https://supabase.com/dashboard/project/hokwmorswcshmznokjrm/editor) in Supabase.
2. Look at the photo: Storage, `review-photos`, the file named in the `photo` column.
3. Set `approved` to `true`. It shows on the site right away. Set it back to `false` to hide it.

Free Supabase projects pause after a week without visits. If feedback stops loading, open the project in Supabase and press Restore.
The database rules are in `supabase/setup.sql`.
