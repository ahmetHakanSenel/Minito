import { accountKey, readAccountJson } from '../storage/accountStore';
import { readJson, removeJson, writeJson } from '../storage/jsonStore';
import { cancelReminder, scheduleReminder } from '../notifications/reminder';

/**
 * One reminder, for the plan left unfinished. Someone picks the moment, it speaks once, and there
 * is never a second one: reminders that repeat turn into background noise within days.
 */

const FILE = 'plan-reminder';

type PlanReminder = { plan: string; at: number };
type Plan = { taskId?: string; input: string };

const planKey = ({ taskId, input }: Plan) => taskId ?? input;

/** When this plan was or will be brought up, or null. A moment already past is still returned. */
export async function readPlanReminder(plan: Plan): Promise<number | null> {
  const key = accountKey(FILE);
  if (!key) return null;
  const reminder = await readAccountJson<PlanReminder>(FILE, key);
  return reminder?.plan === planKey(plan) ? reminder.at : null;
}

export async function setPlanReminder(plan: Plan, at: number): Promise<void> {
  const key = accountKey(FILE);
  if (!key) return;
  await scheduleReminder(at);
  await writeJson(key, { plan: planKey(plan), at } satisfies PlanReminder);
}

export async function clearPlanReminder(): Promise<void> {
  const key = accountKey(FILE);
  await Promise.all([cancelReminder(), key ? removeJson(key) : undefined]);
}

/** Another plan has taken the place of the one the reminder was for. */
export async function dropReminderOfOtherPlan(plan: Plan): Promise<void> {
  const key = accountKey(FILE);
  if (!key) return;
  const reminder = await readJson<PlanReminder>(key);
  if (reminder && reminder.plan !== planKey(plan)) await clearPlanReminder();
}
