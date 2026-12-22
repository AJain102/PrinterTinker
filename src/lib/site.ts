// Working title. When the name is decided, change it here and it changes everywhere.
export const siteName = 'Ansh Jain';
export const siteTagline = 'Designer, robot builder, teacher';
export const email = 'anshjain1310@outlook.com';

/** Prefix a path inside the site with the folder it is hosted in. */
export const url = (path = '') => import.meta.env.BASE_URL + path;

/** Set to false to replace the feedback form with "Coming soon". Approved reviews stay visible. */
export const feedbackOpen = false;

// Both values are meant to be public. The rules in supabase/setup.sql decide what visitors can do.
export const supabaseUrl = 'https://hokwmorswcshmznokjrm.supabase.co';
export const supabaseKey = 'sb_publishable_NDmjC7JJFJ-Q5N-qiwzo5w_777X1vhc';
