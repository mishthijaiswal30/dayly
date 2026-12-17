import cron from 'node-cron';
import { Reminder, Task } from '../models/index.js';
import { addDays, getTodayDateString } from '../utils/dateUtils.js';

export function startScheduler() {
  // Check due reminders every minute
  const reminderJob = cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      const hhmm = now.toISOString().slice(11, 16);
      const day = now.getUTCDay();
      const due = await Reminder.find({
        enabled: true,
        time: hhmm,
        days_of_week: day,
      }).select('_id user_id type title');
      if (due.length > 0) {
        console.log(`[Dayly Cron] ${due.length} reminder(s) triggered at ${hhmm} UTC`);
      }
    } catch (err) {
      console.error('[Dayly Cron] reminder check error:', err.message);
    }
  });

  // Daily task rollover check at 00:05 UTC
  const rolloverJob = cron.schedule('5 0 * * *', async () => {
    try {
      const today = getTodayDateString('UTC');
      const yesterday = addDays(today, -1);
      const result = await Task.updateMany(
        {
          is_recurring: false,
          status: 'pending',
          date: yesterday,
        },
        {
          $set: { date: today, status: 'rescheduled' },
        }
      );
      if (result.modifiedCount > 0) {
        console.log(`[Dayly Cron] Rolled over ${result.modifiedCount} pending tasks to ${today}`);
      }
    } catch (err) {
      console.error('[Dayly Cron] rollover error:', err.message);
    }
  });

  return { reminderJob, rolloverJob };
}
