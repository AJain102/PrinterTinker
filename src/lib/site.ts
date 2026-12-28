// Working title. When the name is decided, change it here and it changes everywhere.
export const siteName = 'Ansh Jain';
export const siteTagline = 'CAD and robotics';
export const email = 'anshjain1310@outlook.com';

/** The copy in public/ has no home address, phone number or citizenship. Keep it that way when you replace it. */
export const resumeFile = 'ansh-jain-resume.pdf';

/** In the footer. Change it by hand when something new goes up. */
export const updated = 'December 2026';

/** Prefix a path inside the site with the folder it is hosted in. */
export const url = (path = '') => import.meta.env.BASE_URL + path;

/** Set to false to replace the feedback form with "Coming soon". Approved reviews stay visible. */
export const feedbackOpen = true;

// Both values are meant to be public. The rules in supabase/setup.sql decide what visitors can do.
export const supabaseUrl = 'https://hokwmorswcshmznokjrm.supabase.co';
export const supabaseKey = 'sb_publishable_NDmjC7JJFJ-Q5N-qiwzo5w_777X1vhc';
