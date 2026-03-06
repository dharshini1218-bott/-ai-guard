// ============================================
// MedGuard AI - Offline Sync Service
// Handles offline queue and sync-on-reconnect
// ============================================

import type { SyncQueueItem, AdherenceLog } from '../types';
import {
  getSyncQueue, addToSyncQueue, removeFromSyncQueue, clearSyncQueue
} from './db';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

let syncInProgress = false;

export function queueAdherenceLog(medicationId: string, log: AdherenceLog): void {
  const item: SyncQueueItem = {
    id: `sync_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    type: 'adherence_log',
    data: { medicationId, log },
    timestamp: new Date().toISOString(),
    attempts: 0,
  };
  addToSyncQueue(item);
}

export async function syncQueueToBackend(): Promise<{ synced: number; failed: number }> {
  if (syncInProgress) return { synced: 0, failed: 0 };
  if (!navigator.onLine) return { synced: 0, failed: 0 };

  syncInProgress = true;
  const queue = getSyncQueue();
  let synced = 0;
  let failed = 0;

  for (const item of queue) {
    try {
      const token = localStorage.getItem('medguard_token');
      const response = await fetch(`${API_BASE}/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(item),
      });

      if (response.ok) {
        removeFromSyncQueue(item.id);
        synced++;
      } else {
        failed++;
      }
    } catch {
      failed++;
      // Mark attempt
      const updatedQueue = getSyncQueue();
      const idx = updatedQueue.findIndex((i) => i.id === item.id);
      if (idx !== -1) {
        updatedQueue[idx].attempts++;
        localStorage.setItem('medguard_sync_queue', JSON.stringify(updatedQueue));
      }
    }
  }

  syncInProgress = false;
  return { synced, failed };
}

export function getPendingSyncCount(): number {
  return getSyncQueue().length;
}

export function clearAllSynced(): void {
  clearSyncQueue();
}

// ─── Online/Offline Listeners ─────────────────────────────────────────────────

export function setupSyncListeners(onSync?: (result: { synced: number }) => void): () => void {
  const handleOnline = async () => {
    console.log('[MedGuard Sync] Back online — syncing queued items...');
    const result = await syncQueueToBackend();
    console.log(`[MedGuard Sync] Synced ${result.synced} items`);
    if (onSync) onSync({ synced: result.synced });
  };

  window.addEventListener('online', handleOnline);
  return () => window.removeEventListener('online', handleOnline);
}