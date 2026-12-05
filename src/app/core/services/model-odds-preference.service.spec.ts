import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import type { ModelOddsFormat } from '../helpers/model-odds';
import { AuthService } from './auth.service';
import { ModelOddsPreferenceService } from './model-odds-preference.service';
import { MatchFilterModalComponent } from '../../tennis/matches/match-filter-modal/match-filter-modal.component';

describe('model odds display preference', () => {
    const key = 'bonzobyte.guest.modelOddsFormat.v1';
    const person = (id: string, modelOddsFormat?: ModelOddsFormat) => ({ _id: id, name: id, email: '', modelOddsFormat });
    let auth: AuthService, pref: ModelOddsPreferenceService, http: HttpTestingController, token: jasmine.Spy;
    const patch = () => http.expectOne(r => r.method === 'PATCH' && r.url.endsWith('/users/updateUserProfile'));
    const modal = () => {
        const m = TestBed.runInInjectionContext(() => new MatchFilterModalComponent());
        m.ngOnChanges({});
        return m;
    };

    beforeEach(() => {
        localStorage.removeItem(key);
        TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), { provide: Router, useValue: {} }] });
        auth = TestBed.inject(AuthService);
        token = spyOn(auth, 'getAccessToken').and.returnValue(null);
        http = TestBed.inject(HttpTestingController);
    });
    afterEach(() => { http.verify(); localStorage.removeItem(key); });

    it('handles invalid guest storage and keeps a guest selection across service creation without HTTP', () => {
        localStorage.setItem(key, 'invalid');
        pref = TestBed.inject(ModelOddsPreferenceService);
        expect(pref.format()).toBe('decimal');
        pref.setFormat('fractional').subscribe();
        expect(pref.format()).toBe('fractional');
        expect(TestBed.runInInjectionContext(() => new ModelOddsPreferenceService()).format()).toBe('fractional');
    });
    it('defaults legacy accounts independently of guests and writes only the selected account field', () => {
        localStorage.setItem(key, 'american');
        pref = TestBed.inject(ModelOddsPreferenceService);
        auth.setUser(person('a')); token.and.returnValue('test-session');
        expect(pref.format()).toBe('decimal');
        pref.setFormat('fractional').subscribe();
        const req = patch(), fields: string[] = [];
        (req.request.body as FormData).forEach((_v, k) => fields.push(k));
        expect(fields).toEqual(['modelOddsFormat']);
        expect(req.request.body.get('modelOddsFormat')).toBe('fractional');
        expect(pref.format()).toBe('decimal');
        req.flush({ user: person('a', 'fractional') });
        expect(pref.format()).toBe('fractional');
        auth.setUser(person('b')); expect(pref.format()).toBe('decimal');
        token.and.returnValue(null); auth.setUser(null); expect(pref.format()).toBe('american');
        expect(localStorage.getItem(key)).toBe('american');
    });
    it('ignores a late account save and rejects a draft from a different account', () => {
        pref = TestBed.inject(ModelOddsPreferenceService);
        auth.setUser(person('a')); token.and.returnValue('test-session');
        const failed = jasmine.createSpy('failed');
        pref.setFormat('fractional', 'a').subscribe({ error: failed });
        const req = patch();
        auth.setUser(person('b', 'american'));
        req.flush({ user: person('a', 'fractional') });
        expect(failed).toHaveBeenCalledTimes(1);
        pref.setFormat('decimal', 'a').subscribe({ error: failed });
        expect(failed).toHaveBeenCalledTimes(2);
        expect(pref.format()).toBe('american');
        expect(auth.getUser()?._id).toBe('b');
    });
    it('does not save as guest during session restoration or when an account PATCH is refused', () => {
        localStorage.setItem(key, 'american');
        pref = TestBed.inject(ModelOddsPreferenceService); token.and.returnValue('test-session');
        const failed = jasmine.createSpy('failed');
        expect(pref.format()).toBe('decimal');
        pref.setFormat('fractional').subscribe({ error: failed });
        auth.setUser(person('a', 'fractional'));
        pref.setFormat('american').subscribe({ error: failed });
        patch().flush({}, { status: 403, statusText: 'Forbidden' });
        expect(failed).toHaveBeenCalledTimes(2);
        expect(pref.format()).toBe('fractional'); expect(localStorage.getItem(key)).toBe('american');
    });
    it('rejects a 200 from an old backend that silently ignored the new field', () => {
        pref = TestBed.inject(ModelOddsPreferenceService);
        token.and.returnValue('test-session'); auth.setUser(person('a', 'american'));
        const failed = jasmine.createSpy('failed');
        pref.setFormat('decimal').subscribe({ error: failed });
        patch().flush({ user: person('a') });
        expect(failed).toHaveBeenCalled(); expect(pref.format()).toBe('american');
    });
    it('discards drafts on Cancel/Reset; guest preference-only Apply closes without opting out of daily filters', () => {
        pref = TestBed.inject(ModelOddsPreferenceService);
        const first = modal(); first.selectOddsFormat('american'); first.close();
        expect(pref.format()).toBe('decimal');
        const next = modal(); next.selectOddsFormat('fractional'); next.reset();
        expect(next.selectedOddsFormat).toBe('decimal');
        const applied = jasmine.createSpy('applied'), closed = jasmine.createSpy('closed');
        next.closed.subscribe(closed); next.filterApplied.subscribe(applied);
        next.selectedSurfaceIds.reverse(); next.selectOddsFormat('fractional'); next.apply();
        expect(pref.format()).toBe('fractional');
        expect(applied).not.toHaveBeenCalled(); expect(closed).toHaveBeenCalledTimes(1);
    });
    it('keeps the filter open on save failure and closes without a filter event only after a confirmed retry', () => {
        token.and.returnValue('test-session'); auth.setUser(person('a'));
        const m = modal(), applied = jasmine.createSpy('applied'), closed = jasmine.createSpy('closed');
        m.closed.subscribe(closed);
        m.filterApplied.subscribe(applied); m.selectOddsFormat('american'); m.apply(); m.apply();
        expect(applied).not.toHaveBeenCalled();
        patch().flush({}, { status: 503, statusText: 'Unavailable' });
        expect(m.errorMessage).toBe('profile.updateFailed'); expect(closed).not.toHaveBeenCalled();
        m.apply(); patch().flush({ user: person('a', 'american') });
        expect(applied).not.toHaveBeenCalled(); expect(closed).toHaveBeenCalledTimes(1);
    });
    it('emits one real filter change after a combined preference and filter save', () => {
        token.and.returnValue('test-session'); auth.setUser(person('a'));
        const m = modal(), applied = jasmine.createSpy('applied'), closed = jasmine.createSpy('closed');
        m.filterApplied.subscribe(applied); m.closed.subscribe(closed);
        m.selectedConfidence = '70'; m.selectOddsFormat('american'); m.apply();
        expect(applied).not.toHaveBeenCalled();
        patch().flush({ user: person('a', 'american') });
        expect(applied).toHaveBeenCalledTimes(1); expect(closed).not.toHaveBeenCalled();
        expect(applied.calls.first().args[0].confidence).toBe('70');
        expect(applied.calls.first().args[0].modelOddsFormat).toBeUndefined();
    });
});
