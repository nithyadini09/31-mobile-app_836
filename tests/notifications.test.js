import * as Notifications from 'expo-notifications';
import {
  REMINDER_TYPES,
  RECURRENCE_OPTIONS,
  saveReminder,
  markReminderCompleted,
  deleteReminder,
  getRemindersByHousehold,
} from '../src/services/notificationService';

const mockExecuteQuery = jest.fn();
const mockGetFirstRow = jest.fn();
const mockExecuteNonQuery = jest.fn(async () => ({ changes: 1 }));

jest.mock('../src/database/db', () => ({
  executeQuery: (...args) => mockExecuteQuery(...args),
  getFirstRow: (...args) => mockGetFirstRow(...args),
  executeNonQuery: (...args) => mockExecuteNonQuery(...args),
}));

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => {}),
  AndroidImportance: { HIGH: 4 },
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(async () => 'notif_sched_1'),
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

describe('Module 11: Notifications and Reminder Management', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('defines all 9 reminder types and recurrence options', () => {
    expect(REMINDER_TYPES).toHaveLength(9);
    expect(RECURRENCE_OPTIONS).toEqual(['None', 'Daily', 'Weekly', 'Monthly', 'Yearly']);
  });

  it('creates a recurring reminder and schedules a local notification', async () => {
    const futureIso = new Date(Date.now() + 86400000).toISOString();
    mockGetFirstRow.mockResolvedValueOnce({ id: 'rem_1', title: '[Gas Safety] Check Hose (Monthly)' });

    const saved = await saveReminder({
      householdId: 'hh_1',
      userId: 'user_1',
      title: 'Check Hose',
      type: 'Gas Safety',
      dueAt: futureIso,
      recurrence: 'Monthly',
      enabled: true,
    });

    expect(saved.id).toBe('rem_1');
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(mockExecuteNonQuery).toHaveBeenCalledTimes(2); // Reminders + Notifications
  });

  it('separates upcoming, overdue, and completed reminders', async () => {
    mockExecuteQuery.mockResolvedValueOnce([
      { id: 'r1', due_at: new Date(Date.now() + 86400000).toISOString(), is_completed: 0 },
      { id: 'r2', due_at: '2020-01-01T00:00:00Z', is_completed: 0 },
      { id: 'r3', due_at: '2020-01-01T00:00:00Z', is_completed: 1 },
    ]);

    const res = await getRemindersByHousehold('hh_1');
    expect(res.upcoming).toHaveLength(1);
    expect(res.overdue).toHaveLength(1);
    expect(res.completed).toHaveLength(1);
  });

  it('marks reminder completed and deletes reminder', async () => {
    mockGetFirstRow.mockResolvedValueOnce({ id: 'r1', is_completed: 1 });
    const completed = await markReminderCompleted('r1');
    expect(completed.is_completed).toBe(1);

    await deleteReminder('r1');
    expect(mockExecuteNonQuery).toHaveBeenCalled();
  });
});
