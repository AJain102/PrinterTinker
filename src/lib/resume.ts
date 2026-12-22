export interface ResumeEntry {
  /** The team, job or club. */
  name: string;
  role?: string;
  when: string;
  /** The one thing to read if you only skim. */
  best: string;
  more?: string;
}

export interface ResumeGroup {
  name: string;
  entries: ResumeEntry[];
}

export const resume: ResumeGroup[] = [
  {
    name: 'Engineering teams',
    entries: [
      {
        name: 'HERC rover team',
        role: 'CAD Lead',
        when: '2026 to now',
        best: 'I lead the design of nearly all the rover’s parts.',
        more: 'I also contribute to most of the team’s request for proposal.',
      },
      {
        name: 'SUAS@STEM',
        role: 'Flight Member and Secondary Pilot',
        when: '2026 to now',
        best: 'I model parts and design updates for the team’s aircraft.',
      },
      {
        name: 'ACE Mentor Program',
        when: '2026 to now',
        best: 'Architecture, construction and engineering, in sessions led by mentors.',
      },
    ],
  },
  {
    name: 'Robotics',
    entries: [
      {
        name: 'VEX IQ',
        role: 'Team Captain, Lead Programmer and Builder',
        when: '2022 to 2024',
        best: 'Top 20 in Washington State.',
        more: 'I wrote all of the code, including autonomous routines and navigation. I also built most of the robot and ran strategy, roles and competition prep.',
      },
      {
        name: 'FIRST LEGO League',
        role: 'Lead Programmer',
        when: '2019 to 2022',
        best: 'Main coder for two seasons in a row.',
        more: 'I programmed the autonomous missions, and worked on our research projects and Core Values presentations.',
      },
    ],
  },
  {
    name: 'Teaching and mentoring',
    entries: [
      {
        name: 'Code Ninjas',
        role: 'Code Sensei',
        when: '2025 to now',
        best: '49+ students taught in one year.',
        more: 'Robotics, 3D printing, CAD, block coding, JavaScript and Unity. I also develop camp curricula.',
      },
      {
        name: 'Crimson Comets, FIRST LEGO League',
        role: 'Mentor',
        when: '2026 to now',
        best: 'Top 5 finish and the Best Innovation Project Award.',
        more: 'The team also advanced to semifinals.',
      },
      {
        name: 'Knight Crew, Inglewood Middle School',
        role: 'Student mentor',
        when: '2025 to 2026',
        best: 'I helped 10+ new sixth graders settle into middle school.',
      },
    ],
  },
  {
    name: 'Competitions and speaking',
    entries: [
      {
        name: 'Science Olympiad',
        when: '2025 to 2026',
        best: 'Top 15 in Washington State, in the Machines event.',
      },
      {
        name: 'Speech and Debate',
        when: '2026 to now',
        best: '7th in Original Oratory at the Bear Creek Invitational.',
      },
      {
        name: 'Gurukul Toastmasters',
        role: 'Member and mentor',
        when: '2024 to fall 2026',
        best: 'Advanced Communicator Bronze, and 2nd place in the club speech contest.',
        more: 'I also earned Competent Communicator, finished the Entertaining Speaker and Speaking to Inform manuals, and mentored younger students.',
      },
      {
        name: 'Technology Student Association',
        when: '2026 to now',
        best: 'Architectural Design, Structural Design and Vlogging.',
      },
    ],
  },
  {
    name: 'Community',
    entries: [
      {
        name: 'Boy Scouts of America',
        role: 'Scout, former Patrol Leader',
        when: '2022 to now',
        best: 'Led 15+ outings and activities in about nine months as Patrol Leader.',
        more: 'I have 30+ volunteer hours here, and mentor younger scouts in outdoor skills, teamwork and leadership.',
      },
      {
        name: 'Jain Society of Seattle',
        role: 'Volunteer',
        when: '2021 to now',
        best: 'I design 3D models for community projects, including the miniature temple.',
        more: 'I also help at cultural and service events. With Scouts and Toastmasters, that adds up to 50+ volunteer hours.',
      },
    ],
  },
];
