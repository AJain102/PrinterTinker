export interface ResumeEntry {
  /** The team, job or club. */
  name: string;
  role?: string;
  when: string;
  /** A placement or an award. Shown in bold, so only use it for those. */
  result?: string;
  text?: string;
  /** A model on this site to show next to it: the slug of a team project or a 3D model. */
  see?: string;
  /** Other pages link to it as experience/#id */
  id?: string;
}

export interface ResumeGroup {
  /** Links on the page jump to it. */
  id: string;
  name: string;
  entries: ResumeEntry[];
}

export const resume: ResumeGroup[] = [
  {
    id: 'teams',
    name: 'Engineering teams',
    entries: [
      {
        name: 'HERC rover team',
        see: 'herc-rover',
        role: 'CAD Lead',
        when: '2026 to now',
        text: 'I lead the design of nearly all the rover’s parts, and contribute to most of the team’s request for proposal.',
      },
      {
        name: 'SUAS@STEM',
        see: 'suas-aircraft',
        role: 'Flight Member and Secondary Pilot',
        when: '2026 to now',
        text: 'I model parts and design updates for the team’s aircraft.',
      },
      {
        name: 'ACE Mentor Program',
        when: '2026 to now',
        text: 'Architecture, construction and engineering, in sessions led by mentors.',
      },
    ],
  },
  {
    id: 'robotics',
    name: 'Robotics',
    entries: [
      {
        name: 'VEX IQ',
        role: 'Team Captain, Lead Programmer and Builder',
        when: '2022 to 2024',
        id: 'vex-iq',
        result: 'Top 20 in Washington State.',
        text: 'I wrote all of the code and built most of the robot. As captain I also ran our strategy and decided who did what.',
      },
      {
        name: 'FIRST LEGO League',
        role: 'Lead Programmer',
        when: '2019 to 2022',
        id: 'fll',
        text: 'I was the main coder for two seasons in a row, and programmed the missions the robot ran on its own. I also worked on our research projects.',
      },
    ],
  },
  {
    id: 'teaching',
    name: 'Teaching and mentoring',
    entries: [
      {
        name: 'Code Ninjas',
        role: 'Code Sensei',
        when: '2025 to now',
        text: 'I taught about 50 students in one year: robotics, 3D printing, CAD, block coding, JavaScript and Unity. I also write camp lessons.',
      },
      {
        name: 'Crimson Comets, FIRST LEGO League',
        role: 'Mentor',
        when: '2026 to now',
        result: 'Top 5 finish and the Best Innovation Project Award.',
        text: 'The team I mentored also advanced to semifinals.',
      },
      {
        name: 'Knight Crew, Inglewood Middle School',
        role: 'Student mentor',
        when: '2025 to 2026',
        text: 'I helped more than ten new sixth graders settle into middle school.',
      },
    ],
  },
  {
    id: 'competitions',
    name: 'Competitions and speaking',
    entries: [
      {
        name: 'Science Olympiad',
        when: '2025 to 2026',
        result: 'Top 15 in Washington State in two events:',
        text: 'Machines and Circuit Lab.',
      },
      {
        name: 'Speech and Debate',
        when: '2026 to now',
        result: '7th in Original Oratory',
        text: 'at the Bear Creek Invitational.',
      },
      {
        name: 'Gurukul Toastmasters',
        role: 'Member and mentor',
        when: '2024 to fall 2026',
        result: '2nd place in the club speech contest.',
        text: 'I earned Competent Communicator and Advanced Communicator Bronze, finished the Entertaining Speaker and Speaking to Inform manuals, and mentored younger students.',
      },
      {
        name: 'Technology Student Association',
        when: '2026 to now',
        text: 'I compete in Architectural Design, Structural Design and Vlogging.',
      },
    ],
  },
  {
    id: 'community',
    name: 'Community',
    entries: [
      {
        name: 'Boy Scouts of America',
        role: 'Scout, former Patrol Leader',
        when: '2022 to now',
        text: 'I was Patrol Leader for about nine months and led more than 15 outings and activities. Now I teach younger scouts outdoor skills.',
      },
      {
        name: 'Jain Society of Seattle',
        see: 'jss-temple',
        role: 'Volunteer',
        when: '2021 to now',
        text: 'I design 3D models for community projects, including the miniature temple, and help at cultural and service events. With Scouts and Toastmasters, that is more than 50 volunteer hours.',
      },
    ],
  },
];
