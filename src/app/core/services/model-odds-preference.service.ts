import { computed, inject, Injectable, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { defer, map, Observable, of } from 'rxjs';
import type { ModelOddsFormat } from '../helpers/model-odds';
import { isModelOddsFormat } from '../models/user.model';
import { AuthService } from './auth.service';

const guestKey = 'bonzobyte.guest.modelOddsFormat.v1';
function guestFormat(): ModelOddsFormat {
    try {
        const value = localStorage.getItem(guestKey);
        if (isModelOddsFormat(value)) return value;
    } catch { /* Browser storage may be unavailable. */ }
    return 'decimal';
}

@Injectable({ providedIn: 'root' })
export class ModelOddsPreferenceService {
    private readonly auth = inject(AuthService);
    // A null -> null auth notification also ends a failed session restore.
    private readonly user = toSignal(this.auth.user$, { requireSync: true, equal: () => false });
    private readonly guest = signal(guestFormat());
    readonly format = computed<ModelOddsFormat>(() => {
        const user = this.user();
        if (user) return isModelOddsFormat(user.modelOddsFormat) ? user.modelOddsFormat : 'decimal';
        return this.restoringAccount() ? 'decimal' : this.guest();
    });

    get actor(): string | null { return this.user()?._id ?? null; }

    private restoringAccount(): boolean {
        try { return !!this.auth.getAccessToken(); } catch { return false; /* Browser storage blocked. */ }
    }

    setFormat(value: ModelOddsFormat, expectedActor = this.actor): Observable<void> {
        return defer(() => {
            if (!isModelOddsFormat(value) || this.actor !== expectedActor) throw new Error('INVALID_PREFERENCE_CONTEXT');
            if (!this.user()) {
                // A stored sign-in awaiting /auth/me isn't an anonymous editing session.
                if (this.restoringAccount()) throw new Error('PROFILE_SESSION_PENDING');
                try { localStorage.setItem(guestKey, value); } catch { /* Use memory for this visit. */ }
                this.guest.set(value);
                return of(undefined);
            }
            if (!expectedActor) throw new Error('INVALID_PREFERENCE_CONTEXT');
            const patch = new FormData();
            patch.set('modelOddsFormat', value);
            return this.auth.updateUser(patch).pipe(map(() => undefined));
        });
    }
}
