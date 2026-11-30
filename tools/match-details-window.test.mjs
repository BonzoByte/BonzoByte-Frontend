import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluateClientDetailsAccess } from '../src/app/core/helpers/match-details-access.ts';

test('grid uses the verified schedule and a two-hour window', () => {
    const details = { isFinished: false, scheduledStart: '2026-11-22T00:00:00.002',
        plannedStartChecked: true, plannedStartUtc: '2026-11-22T14:30:00.000Z' };
    for (const [now, locked] of [['12:29:59', true], ['12:30:00', false], ['13:12:00', false]]) {
        assert.equal(evaluateClientDetailsAccess({ ...details, nowMs: Date.parse(`2026-11-22T${now}Z`) }).locked, locked);
    }
    const withoutTime = { ...details, plannedStartUtc: null, nowMs: Date.parse('2026-11-22T12:00:00Z') };
    assert.equal(evaluateClientDetailsAccess(withoutTime).locked, true);
    assert.equal(evaluateClientDetailsAccess({ ...withoutTime, plannedStartChecked: false }).locked, true);
    assert.equal(evaluateClientDetailsAccess({ ...withoutTime, scheduledStart: '2026-11-22T19:00:00Z' }).locked, true);
});

test('undated time does not become public at midnight or after the listed day', () => {
    for (const scheduledStart of ['2026-11-22', '2026-11-22T00:00:00.002']) {
        for (const user of [null, { entitlements: { isPremium: false, hasTrial: false } }]) {
            for (const plannedStartChecked of [true, false]) {
                const row = { scheduledStart, plannedStartChecked, isFinished: false, user, nowMs: Date.parse('2026-11-24T05:00:00Z') };
                assert.deepEqual(evaluateClientDetailsAccess(row), {locked:true,reason:'unknown-time-locked',unlocksAt:null});
                assert.equal(evaluateClientDetailsAccess({...row,isFinished:1}).locked,false);
                assert.equal(evaluateClientDetailsAccess({...row,plannedStartUtc:'2026-11-22'}).locked,true);
            }
        }
    }
});

test('active entitlements open forecasts regardless of the time; confirmed midnight is a real time', () => {
    const row = {isFinished:false,scheduledStart:'2026-11-22',plannedStartChecked:true,nowMs:Date.parse('2026-11-21T22:00:00Z')};
    for (const user of [{isAdmin:true}, {entitlements:{isPremium:true}}, {entitlements:{hasTrial:true}}]) {
        assert.equal(evaluateClientDetailsAccess({...row,user}).reason,'privileged');
    }
    assert.equal(evaluateClientDetailsAccess({...row,plannedStartUtc:'2026-11-22T00:00:00Z'}).reason,'time-unlocked');
    assert.equal(evaluateClientDetailsAccess({...row,scheduledStart:'2026-02-30'}).locked,true);
});
