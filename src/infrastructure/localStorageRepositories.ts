import { isAppData } from '../application/dataValidation';
import type { AppData, DataRepository, SessionRepository } from '../application/ports';
import type { Session } from '../domain/session';

const DATA_KEY = 'passada.data';
const REJECTED_DATA_KEY = 'passada.data.rejected';
const SESSION_KEY = 'passada.session';

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    console.error('Stored value is not valid JSON', error);
    return null;
  }
}

export class LocalStorageDataRepository implements DataRepository {
  load(): AppData | null {
    const text = localStorage.getItem(DATA_KEY);
    if (text === null) return null;
    const stored = parse(text);
    if (isAppData(stored)) return stored;
    localStorage.setItem(REJECTED_DATA_KEY, text);
    return null;
  }

  save(data: AppData): void {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  }
}

export class LocalStorageSessionRepository implements SessionRepository {
  load(): Session | null {
    const text = localStorage.getItem(SESSION_KEY);
    return text === null ? null : (parse(text) as Session | null);
  }

  save(session: Session | null): void {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  }
}
