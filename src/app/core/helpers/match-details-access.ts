import { dayAt, planArchiveDay, type ArchiveDayWindow, type SourceTimePrecision } from '../i18n/archive-day-window';
import { matchDisplayTime, offsetInstant } from '../i18n/display-time';
import { sourceCalendarDate } from '../i18n/regional-format';
import { betaMatchWindowOpen } from './public-match-access';

const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

export const DETAILS_LOCK_HOURS = 2;

export interface DetailsAccessUser {
  _id?: string;
  isAdmin?: boolean;
  entitlements?: {
    isPremium?: boolean;
    hasTrial?: boolean;
  };
}
export const forecastAudienceKey = (user?:DetailsAccessUser|null) =>
  (user?._id??'guest')+'|'+(hasPrivilegedDetailsAccess(user)?'early':'standard');

export interface ClientDetailsAccessDecision {
  locked: boolean;
  reason: 'finished' | 'privileged' | 'public-beta' | 'archive' | 'time-unlocked' | 'future-locked' |
    'unknown-time-locked' | 'invalid-start' | 'server-locked';
  unlocksAt: string | null;
}

let cachedDay: ArchiveDayWindow | undefined;
export function localAccessDay(zone: string, now: number): ArchiveDayWindow {
  if (!cachedDay || cachedDay.userZone !== zone || now < cachedDay.startInclusive || now >= cachedDay.endExclusive)
    cachedDay = planArchiveDay(dayAt(now, zone), zone);
  return cachedDay;
}

/** Use the match itself, never the calendar page used to reach it. An unconfirmed
 * midnight is a date label, not an instant to convert into another time zone. */
export function evaluateMatchAccess(
  match: {dateTime?: string | null; sourceTimePrecision?: SourceTimePrecision | null;
    isFinished?: unknown; l03?: unknown; locked?: boolean; plannedStartChecked?: boolean; plannedStartUtc?: string | null},
  user: DetailsAccessUser | null | undefined, zone: string, now = Date.now(), lockHours = DETAILS_LOCK_HOURS,
  confirmedPublicFinal = false
): ClientDetailsAccessDecision {
  const open = (reason: ClientDetailsAccessDecision['reason']): ClientDetailsAccessDecision =>
    ({locked:false,reason,unlocksAt:null});
  // The announced roster can still be open when its separately verified final arrives.
  // This affects visibility only; never synthesize a start, result or scored forecast.
  if (!match.locked && (isFinishedValue(match.isFinished ?? match.l03) || confirmedPublicFinal)) return open('finished');
  if (!match.locked && betaMatchWindowOpen()) return open('public-beta');
  if (!match.locked && hasPrivilegedDetailsAccess(user)) return open('privileged');
  const window = localAccessDay(zone, now);
  const raw = match.dateTime ?? '';
  const planned = match.plannedStartChecked && match.plannedStartUtc ? offsetInstant(match.plannedStartUtc) : null;
  const syntheticMidnight = match.sourceTimePrecision == null && /T00:00(?::00(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?$/i.test(raw);
  const instant = planned ?? (syntheticMidnight ? null : matchDisplayTime(raw, match.sourceTimePrecision).instant);
  const day = sourceCalendarDate(raw);
  const past = instant !== null ? instant < window.startInclusive : !!day && day < window.userDay;
  const closed = (reason: ClientDetailsAccessDecision['reason'], unlocksAt: string|null = null): ClientDetailsAccessDecision =>
    ({locked:true,reason,unlocksAt});
  if (match.locked) return closed('server-locked');
  if (past) return open('archive');
  if (instant === null) return closed(day ? 'unknown-time-locked' : 'invalid-start');
  const unlock = instant - (Number.isFinite(lockHours) && lockHours >= 0 ? lockHours : DETAILS_LOCK_HOURS) * MILLISECONDS_PER_HOUR;
  return now < unlock ? closed('future-locked', new Date(unlock).toISOString()) : open('time-unlocked');
}

export function hasPrivilegedDetailsAccess(
  user?: DetailsAccessUser | null
): boolean {
  return Boolean(
    user?.isAdmin ||
    user?.entitlements?.isPremium ||
    user?.entitlements?.hasTrial
  );
}

function isFinishedValue(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'true';
}


export function normalizeDetailsHttpError(error: unknown): unknown {
  const payload =
    error !== null &&
    typeof error === 'object' &&
    'error' in error
      ? (error as { error?: unknown }).error
      : error;

  if (payload instanceof ArrayBuffer) {
    return parseJsonErrorBytes(new Uint8Array(payload), payload);
  }

  if (ArrayBuffer.isView(payload)) {
    return parseJsonErrorBytes(
      new Uint8Array(payload.buffer, payload.byteOffset, payload.byteLength),
      payload
    );
  }

  if (typeof payload === 'string') {
    try {
      return JSON.parse(payload);
    } catch {
      return payload;
    }
  }

  return payload;
}

function parseJsonErrorBytes(bytes: Uint8Array, fallback: unknown): unknown {
  try {
    return JSON.parse(new TextDecoder('utf-8').decode(bytes));
  } catch {
    return fallback;
  }
}
