import { preferences, shift, daysBetween } from "./preferences.js";
/** @typedef {{id:string, term:number, term_title:string, week:number, start:string,
 * topic:string, subtopic:string, content:string, lessons:number,
 * topic_weights:Record<string,number>, bridge_ids:string[], assessment_ids:string[]}} Week */
/** @typedef {{id:string, week_id:string, prerequisite:string, five_mark_check:string, minutes:number, grades:string, unlocks:string}} Bridge */
/** @typedef {{id:string, week_id:string|null, date:string|null, date_status?:string,
 * marks:number, minutes:number, move_on_at:number|null, kind:string, move_on_note?:string|null}} Assessment */
/** @typedef {{id:string, week_id:string, term:number, date:string, marks:number, minutes:number, move_on_at:number}} Quiz */
/** @typedef {{code:string, topic:string, paper:number, marks:number}} Topic */

const files = [
  'meta', 'weeks', 'topics', 'bridges', 'assessments', 'quizzes',
  'timetable', 'diagnostic_day1', 'falling_behind', 'lesson_template',
  'minimum_plan', 'sources'
];

async function read(name) {
  const response = await fetch('./data/plan/' + name + '.json');
  if (!response.ok) throw new Error(name + ': ' + response.status);
  return [name, await response.json()];
}

/** @type {{weeks:Week[], topics:Topic[], bridges:Bridge[], assessments:Assessment[],
 * quizzes:Quiz[], originalStart:string, meta:{timezone:string,exam_year:number,title:string,plan_start:string}} & Record<string,unknown>} */
export let plan;
let request;

// Share the same promise even when several views request data concurrently.
export function loadPlan() {
  return request ??= Promise.all(files.map(read)).then(entries => {
    plan = Object.fromEntries(entries);
    plan.originalStart = plan.meta.plan_start;
    if (preferences.start) {
      const offset = daysBetween(plan.meta.plan_start, preferences.start);
      plan.meta.plan_start = preferences.start;
      for (const week of plan.weeks) week.start = shift(week.start, offset);
      for (const task of [...plan.quizzes, ...plan.assessments]) {
        if (task.date && task.week_id) task.date = shift(task.date, offset);
      }
    }
    return plan;
  });
}

/** @param {string} id */
export const getWeek = id => plan.weeks.find(w => w.id === id);
/** @param {string} id */
export const getBridge = id => plan.bridges.find(b => b.id === id);
/** @param {string} id */
export const getAssessment = id => plan.assessments.find(a => a.id === id);
/** @param {string} id */
export const getQuiz = id => plan.quizzes.find(q => q.id === id);
/** @param {string} code */
export const getTopic = code => plan.topics.find(t => t.code === code);

/** @param {Date|string} date An instant or a local YYYY-MM-DD calendar date. */
export function getWeekForDate(date) {
  const day = typeof date === 'string' ? date : new Intl.DateTimeFormat('sv-SE', {
    timeZone: plan.meta.timezone
  }).format(date);
  const [year, month, number] = day.split('-').map(Number);
  // Work with calendar fields at noon, never parse a date-only string as UTC.
  const monday = new Date(year, month - 1, number, 12);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const start = monday.toLocaleDateString('sv-SE');
  return plan.weeks.find(w => w.start === start);
}
