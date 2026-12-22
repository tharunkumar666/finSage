/** What people may see of an activity entry. Internal codes and metadata stay in the database. */
export const ACTIVITY_COLUMNS = 'id, description, category, details, created_at';

export const ACTIVITY_CATEGORIES: Record<string, string> = {
  authentication: 'Sign-in and security',
  investment: 'Investments',
  debt: 'Debt',
  goals: 'Goals',
  profile: 'Profile',
  settings: 'Settings',
  account: 'Account',
};

export const categoryLabel = (category: string): string => ACTIVITY_CATEGORIES[category] ?? 'Other';

/** Older entries read "User logged in"; newer ones read "Logged in". */
export const activityText = (description: string): string => {
  const text = description.replace(/^User /, '');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export function timeAgo(value: string, now: Date = new Date()): string {
  const minutes = Math.floor((now.getTime() - Date.parse(value)) / 60_000);
  const ago = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'} ago`;
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return ago(minutes, 'minute');
  if (minutes < 1440) return ago(Math.floor(minutes / 60), 'hour');
  if (minutes < 10080) return ago(Math.floor(minutes / 1440), 'day');
  return new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}
