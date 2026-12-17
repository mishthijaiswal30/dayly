const QUEUE_KEY = 'dayly_offline_queue';

export function getOfflineQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineAction(action) {
  const queue = getOfflineQueue();
  queue.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    path: action.path,
    method: action.method || 'POST',
    body: action.body || null,
    createdAt: new Date().toISOString(),
  });
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  window.dispatchEvent(new CustomEvent('dayly-offline-queue-changed'));
  return queue.length;
}

export async function flushOfflineQueue(token) {
  const queue = getOfflineQueue();
  if (queue.length === 0 || !navigator.onLine || !token) return { synced: 0, remaining: queue.length };

  const remaining = [];
  let synced = 0;

  for (const item of queue) {
    try {
      const res = await fetch(`/api/v1${item.path}`, {
        method: item.method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: item.body ? JSON.stringify(item.body) : undefined,
      });
      if (res.ok || (res.status >= 400 && res.status < 500)) {
        synced += 1;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  window.dispatchEvent(new CustomEvent('dayly-offline-queue-changed'));
  return { synced, remaining: remaining.length };
}
