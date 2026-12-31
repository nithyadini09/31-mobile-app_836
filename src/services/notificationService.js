import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { executeQuery, getFirstRow, executeNonQuery } from '../database/db';
import { validateRequired } from '../utils/validation';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const REMINDER_TYPES = [
  'Upcoming Inspection',
  'Overdue Inspection',
  'Gas Safety',
  'Electrical Safety',
  'Fire Extinguisher Expiry',
  'Smoke Detector Inspection',
  'Child Safety Inspection',
  'Monthly Household Audit',
  'Custom Reminder',
];

export const RECURRENCE_OPTIONS = ['None', 'Daily', 'Weekly', 'Monthly', 'Yearly'];

export async function requestNotificationPermissions() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('homesafe-reminders', {
        name: 'HomeSafe Reminders',
        importance: 4, // AndroidImportance.HIGH
      });
    }
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;

    const requested = await Notifications.requestPermissionsAsync();
    return Boolean(requested.granted);
  } catch {
    return false;
  }
}

async function cancelExistingSchedule(reminderId) {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (item.content?.data?.reminderId === reminderId) {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }
  } catch {
    // Ignore in environments where scheduling is unsupported
  }
}

async function scheduleLocalNotification({ reminderId, title, dueAt, recurrence = 'None' }) {
  await cancelExistingSchedule(reminderId);

  const dueDate = new Date(dueAt);
  if (Number.isNaN(dueDate.getTime()) || dueDate.getTime() <= Date.now()) {
    return null;
  }

  const trigger =
    recurrence === 'Daily'
      ? { type: 'daily', hour: dueDate.getHours(), minute: dueDate.getMinutes() }
      : recurrence === 'Weekly'
        ? { type: 'weekly', weekday: dueDate.getDay() + 1, hour: dueDate.getHours(), minute: dueDate.getMinutes() }
        : { type: 'date', date: dueDate };

  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: 'HomeSafe Checklist Reminder',
        body: title,
        data: { reminderId, recurrence },
      },
      trigger,
    });
  } catch {
    return null;
  }
}

export async function getRemindersByHousehold(householdId) {
  if (!householdId) return { upcoming: [], overdue: [], completed: [] };

  const rows = await executeQuery(
    `SELECT * FROM Reminders WHERE household_id = ? ORDER BY due_at ASC;`,
    [householdId]
  );

  const nowMs = Date.now();
  const upcoming = [];
  const overdue = [];
  const completed = [];

  for (const row of rows) {
    if (row.is_completed) {
      completed.push(row);
    } else if (new Date(row.due_at).getTime() < nowMs) {
      overdue.push(row);
    } else {
      upcoming.push(row);
    }
  }

  return { upcoming, overdue, completed };
}

export async function saveReminder({
  id = null,
  householdId,
  userId,
  title,
  type = 'Custom Reminder',
  dueAt,
  recurrence = 'None',
  enabled = true,
}) {
  const titleErr = validateRequired(title, 'Reminder title');
  if (titleErr) throw new Error(titleErr);
  if (!householdId) throw new Error('Household is required.');

  const now = new Date().toISOString();
  const reminderId = id || `rem_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const formattedTitle = `[${type}] ${title.trim()} (${recurrence})`;

  if (id) {
    await executeNonQuery(
      `UPDATE Reminders SET title = ?, due_at = ?, updated_at = ? WHERE id = ?;`,
      [formattedTitle, dueAt, now, id]
    );
  } else {
    await executeNonQuery(
      `INSERT INTO Reminders (id, household_id, checklist_item_id, title, due_at, is_completed, created_at, updated_at)
       VALUES (?, ?, NULL, ?, ?, 0, ?, ?);`,
      [reminderId, householdId, formattedTitle, dueAt, now, now]
    );
  }

  if (enabled) {
    const granted = await requestNotificationPermissions();
    if (granted) {
      await scheduleLocalNotification({
        reminderId,
        title: formattedTitle,
        dueAt,
        recurrence,
      });
    }
  } else {
    await cancelExistingSchedule(reminderId);
  }

  if (userId) {
    const notifId = `notif_${Date.now()}`;
    await executeNonQuery(
      `INSERT INTO Notifications (id, user_id, title, message, severity, is_read, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'Info', 0, ?, ?);`,
      [notifId, userId, id ? 'Reminder Updated' : 'Reminder Created', formattedTitle, now, now]
    );
  }

  return getFirstRow('SELECT * FROM Reminders WHERE id = ?;', [reminderId]);
}

export async function markReminderCompleted(id) {
  await cancelExistingSchedule(id);
  const now = new Date().toISOString();
  await executeNonQuery(
    `UPDATE Reminders SET is_completed = 1, updated_at = ? WHERE id = ?;`,
    [now, id]
  );
  return getFirstRow('SELECT * FROM Reminders WHERE id = ?;', [id]);
}

export async function deleteReminder(id) {
  await cancelExistingSchedule(id);
  return executeNonQuery('DELETE FROM Reminders WHERE id = ?;', [id]);
}

export async function getNotificationHistory(userId) {
  if (!userId) return [];
  return executeQuery(
    `SELECT * FROM Notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30;`,
    [userId]
  );
}
