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
| Open the feedback form  or close it ("Coming soon") | Set `feedbackOpen` to `true` or `false` in `src/lib/site.ts` |
| Change the site name | `siteName` in `src/lib/site.ts` |
| Change the resume | Replace `public/ansh-jain-resume.pdf`. Take the home address and phone number out first |
| Change the email address | `email` in `src/lib/site.ts` |
| Add or edit a print | `projects` in `src/lib/projects.ts` |
| Take a print's download off the site | Delete its file from `public/files` |
| Add a download to a print | Put `<slug>.stl` in `public/files`, or `<slug>.zip` for several parts |
| Add or edit the Fusion 360 models | `src/lib/fusion-models.ts` |
| Add or edit a team project | `teamProjects` in `src/lib/projects.ts` |
| Move a print to a large page | Add `story: true` to it in `src/lib/projects.ts` |
| Change the date in the footer | `updated` in `src/lib/site.ts` |
| Add a team, job, talk or award | `src/lib/resume.ts` |
| Change the About page, school or skills | `src/pages/about.astro` |
| Change the colors or fonts | `@theme` at the top of `src/styles/global.css` |

A print needs its photos in `public/media`, each one twice: `name.webp` (1400 px wide) and `name-s.webp` (640 px wide).
Its 3D model is optional and goes in `public/models/<slug>.glb`. `npm test` tells you if a file is missing.

## Approve feedback

New feedback stays hidden until someone checks it.

1. Open the [reviews table](https://supabase.com/dashboard/project/hokwmorswcshmznokjrm/editor) in Supabase.
2. Look at the photo: Storage, `review-photos`, the file named in the `photo` column.
3. Set `approved` to `true`. It shows on the site right away. Set it back to `false` to hide it.

Free Supabase projects pause after a week without visits. If feedback stops loading, open the project in Supabase and press Restore.
The database rules are in `supabase/setup.sql`.
