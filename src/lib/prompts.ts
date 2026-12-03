// Daily design exercise prompts, tagged by skill.
// Phase 2's timing check will set a focus skill; until then all skills rotate.
export const PROMPTS: { skill: string; text: string }[] = [
  { skill: 'User research', text: 'Write 5 interview questions for people who split bills with friends.' },
  { skill: 'User research', text: 'Read 10 app store reviews of a food app. Group the complaints into 3 themes.' },
  { skill: 'User research', text: 'Make a one-page persona for a first-time online voter.' },
  { skill: 'User research', text: 'Map the journey of booking a doctor visit, with one pain point per step.' },
  { skill: 'Wireframing', text: 'Wireframe a sign-up flow in 3 screens or fewer.' },
  { skill: 'Wireframing', text: 'Wireframe a search results page for a second-hand furniture app.' },
  { skill: 'Wireframing', text: 'Sketch 6 layouts for a recipe screen in 10 minutes. Pick one and say why.' },
  { skill: 'Prototyping', text: 'Prototype a swipe-to-delete with an undo option.' },
  { skill: 'Prototyping', text: 'Prototype a 3-step onboarding with a skip button.' },
  { skill: 'Prototyping', text: 'Animate a button from loading to success in under 400 ms.' },
  { skill: 'Visual design', text: 'Redesign a train ticket so the platform and time stand out first.' },
  { skill: 'Visual design', text: 'Make a type scale (6 sizes) and use it on a news article screen.' },
  { skill: 'Visual design', text: 'Design one empty state with an illustration and a single clear action.' },
  { skill: 'Visual design', text: 'Redesign a settings screen using only spacing, no dividers.' },
  { skill: 'Design systems', text: 'Build a button component with 3 sizes and 4 states in Figma.' },
  { skill: 'Design systems', text: 'Define colour tokens (background, surface, text, accent) for light and dark.' },
  { skill: 'Design systems', text: 'Make an input field component with label, hint and error states.' },
  { skill: 'Usability testing', text: 'Write a 5-task test plan for a bank app transfer flow.' },
  { skill: 'Usability testing', text: 'Test one screen with one person for 5 minutes. Write 3 findings.' },
  { skill: 'Usability testing', text: 'Turn 3 usability findings into 3 design changes with before/after.' },
  { skill: 'Information architecture', text: 'Card sort the menu of a college website into 5 groups.' },
  { skill: 'Information architecture', text: 'Draw the sitemap of an app you use daily. Mark one thing that is hard to find.' },
  { skill: 'Information architecture', text: 'Plan the tab bar for a fitness app: 4 tabs, and say what goes where.' },
  { skill: 'Interaction design', text: 'Design the states of a "save for later" button: idle, pressed, saved, error.' },
  { skill: 'Interaction design', text: 'Design a date picker for picking a range of nights at a hotel.' },
  { skill: 'Interaction design', text: 'Design pull-to-refresh with a custom loading moment.' },
  { skill: 'Accessibility', text: 'Check one of your screens for colour contrast. Fix every failure.' },
  { skill: 'Accessibility', text: 'Redesign a form so it works with large text (200%).' },
  { skill: 'Accessibility', text: 'Write the screen reader labels for every control on one screen.' },
  { skill: 'UX writing', text: 'Rewrite 5 error messages from apps you use so they say what to do next.' },
  { skill: 'UX writing', text: 'Write the empty state, loading and success text for a photo upload.' },
  { skill: 'UX writing', text: 'Cut a 60-word onboarding screen down to 20 words.' },
  { skill: 'Mobile design', text: 'Redesign a desktop table as a mobile list.' },
  { skill: 'Mobile design', text: 'Move the main actions of a screen into thumb reach. Show before and after.' },
  { skill: 'Mobile design', text: 'Design a bottom sheet for filters with 4 filter types.' },
  { skill: 'Portfolio', text: 'Rewrite the first paragraph of one case study so the problem is clear in 2 lines.' },
  { skill: 'Portfolio', text: 'Make one before/after image for a case study.' },
  { skill: 'Portfolio', text: 'Add measurable results (numbers) to one case study.' },
]

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Same prompt all day, a new one each day. */
export function promptFor(date: string, focusSkill?: string | null) {
  const pool = focusSkill ? PROMPTS.filter((p) => p.skill === focusSkill) : PROMPTS
  const list = pool.length ? pool : PROMPTS
  return list[hash(date) % list.length]
}
