export interface ResumeEntry {
  title: string;
  org?: string;
  when: string;
  summary: string;
  points: string[];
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
        title: 'CAD Lead',
        org: 'HERC rover team',
        when: '2026 to now',
        summary: 'I lead the design of nearly all the rover’s parts.',
        points: ['I also contribute to most of the team’s request for proposal.'],
      },
      {
        title: 'Flight Member and Secondary Pilot',
        org: 'SUAS@STEM',
        when: '2026 to now',
        summary: 'I model parts for the team’s aircraft, and I’m its second pilot.',
        points: ['I also make design updates to the aircraft.'],
      },
      {
        title: 'Participant',
        org: 'ACE Mentor Program',
        when: '2026 to now',
        summary: 'Architecture, construction and engineering, in sessions led by mentors.',
        points: [],
      },
    ],
  },
  {
    name: 'Robotics',
    entries: [
      {
        title: 'Team Captain, Lead Programmer and Builder',
        org: 'VEX IQ',
        when: '2022 to 2024',
        summary: 'Top 20 in Washington State.',
        points: [
          'Wrote all of the robot’s code, including the autonomous routines and navigation.',
          'Designed and built most of the robot.',
          'Ran strategy, team roles and competition prep.',
        ],
      },
      {
        title: 'Lead Programmer',
        org: 'FIRST LEGO League',
        when: '2019 to 2022',
        summary: 'Main coder for two seasons in a row.',
        points: [
          'Programmed the autonomous missions with motor and sensor control.',
          'Worked on the team’s research projects and Core Values presentations.',
        ],
      },
    ],
  },
  {
    name: 'Teaching and mentoring',
    entries: [
      {
        title: 'Mentor',
        org: 'Crimson Comets, FIRST LEGO League',
        when: '2026 to now',
        summary: 'They finished in the top 5 and won the Best Innovation Project Award.',
        points: ['They also advanced to semifinals.'],
      },
      {
        title: 'Code Sensei',
        org: 'Code Ninjas',
        when: '2025 to now',
        summary: 'I taught 49+ students in one year.',
        points: [
          'Robotics, 3D printing and CAD.',
          'Block coding, JavaScript and Unity.',
          'I also develop camp curricula.',
        ],
      },
      {
        title: 'Mentor',
        org: 'Gurukul Toastmasters',
        when: '2024 to now',
        summary: 'I help younger students with communication and public speaking.',
        points: [],
      },
      {
        title: 'Student mentor',
        org: 'Knight Crew, Inglewood Middle School',
        when: '2023 to 2026',
        summary: 'I helped 10+ new sixth graders settle into middle school.',
        points: [],
      },
    ],
  },
  {
    name: 'Leadership and service',
    entries: [
      {
        title: 'Scout, former Patrol Leader',
        org: 'Boy Scouts of America',
        when: '2022 to now',
        summary: 'About nine months as Patrol Leader, with 15+ outings and activities.',
        points: [
          'Completed 30+ volunteer hours.',
          'I mentor younger scouts in outdoor skills, teamwork and leadership.',
          'I volunteer on service projects with fellow scouts.',
        ],
      },
      {
        title: 'Volunteer',
        org: 'Jain Society of Seattle',
        when: '2021 to now',
        summary: 'I help at cultural and service events, and design 3D models for community projects.',
        points: ['Modeled in Fusion 360 and TinkerCAD, including the miniature temple.'],
      },
    ],
  },
  {
    name: 'Speaking',
    entries: [
      {
        title: 'Competitor',
        org: 'Speech and Debate',
        when: '2026 to now',
        summary: '7th in Original Oratory at the Bear Creek Invitational.',
        points: [],
      },
      {
        title: 'Member',
        org: 'Toastmasters',
        when: '2024 to now',
        summary: 'Advanced Communicator Bronze, earned in 2026.',
        points: [
          'Competent Communicator certificate, 2025.',
          '2nd place in the club speech contest.',
          'Finished the Entertaining Speaker and Speaking to Inform manuals.',
          'I give both prepared and impromptu speeches.',
        ],
      },
    ],
  },
  {
    name: 'Competitions and awards',
    entries: [
      {
        title: 'Science Olympiad',
        when: '2025 to 2026',
        summary: 'Top 15 in Washington State in 2025 and 2026.',
        points: ['Placed in the Machines event.'],
      },
      {
        title: 'Technology Student Association',
        when: '2026 to now',
        summary: 'I compete in Architectural Design, Structural Design and Vlogging.',
        points: [],
      },
      {
        title: 'Seal of Biliteracy, Hindi',
        org: 'Washington State',
        when: 'Middle school',
        summary: 'Recognized as bilingual in English and Hindi.',
        points: [],
      },
    ],
  },
];
