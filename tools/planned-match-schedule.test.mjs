import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyPlannedMatchSchedule, isRecentScheduleDay, scheduleSchema } from '../src/app/core/helpers/planned-match-schedule.ts';
import {announcedMatches,retainDrawEstimate} from '../src/app/core/helpers/announced-grid.ts';

const now = Date.parse('2026-11-21T15:00:00.000Z'), day = '20261121';
const slot = [30,11,12,'2026-11-21T19:30:00.000Z'];
const feed = {schema:scheduleSchema,day,observedAt:new Date(now).toISOString(),slots:[slot]};
const match = {matchTPId:30,player1TPId:11,player2TPId:12,isFinished:false,result:null,resultDetails:null,
    dateTime:'2026-11-21',sourceTimePrecision:'unknown',player1Odds:1.7,player2Odds:2.05};

test('adds only display metadata for the exact pair regardless of result or elapsed time', () => {
    const backwards = {...match,player1TPId:12,player2TPId:11};
    const completed = {...match,isFinished:true,result:'2:0'};
    const live = {...match,resultDetails:'6:3'};
    const elapsed = '2026-11-21T14:00:00.000Z';
    const [enriched,wrong,final,partial] = applyPlannedMatchSchedule([match,backwards,completed,live],{...feed,slots:[[30,11,12,elapsed]]},day,now);
    const extra = {plannedStartUtc:elapsed,plannedStartSeenAt:feed.observedAt,plannedStartKind:'not-before',plannedStartChecked:true};
    assert.deepEqual(enriched,{...match,...extra});
    assert.equal(wrong,backwards);
    assert.deepEqual(final,{...completed,...extra});
    assert.deepEqual(partial,{...live,...extra});
});

test('fails closed for stale, ambiguous, out-of-day and malformed data', () => {
    const rows = [match];
    assert.equal(applyPlannedMatchSchedule(rows,feed,day,now+37*3_600_000),rows);
    assert.equal(applyPlannedMatchSchedule(rows,feed,'20261122',now),rows);
    for (const slots of [[slot,slot], [[30,11,12,'2026-11-21T23:30:00.000Z']], [[30,11,12,'2026-11-21T19:30:00Z']]]) {
        assert.equal(applyPlannedMatchSchedule(rows,{...feed,slots},day,now),rows);
    }
    assert.equal(applyPlannedMatchSchedule(rows,null,day,now),rows);
});

test('does not request schedule assets for a historical archive day', () => {
    assert.equal(isRecentScheduleDay(day,now),true);
    assert.equal(isRecentScheduleDay('20261122',now),true);
    assert.equal(isRecentScheduleDay('20190801',now),false);
});
test('a later display correction survives the archive handover without changing proof, winner or first publication',()=>{
    const day='2026-11-21',seen=day+'T15:00:00.000Z',time=day+'T10:00:00.000Z';
    const grid={eventId:81,tour:'ATP',country:['',''],players:[{id:11,country:['','']},{id:12,country:['','']}]};
    const [draw]=announcedMatches({day,observedAt:seen,matches:[{id:30,names:['A','B'],start:null,displayStart:time,displayStartSeenAt:seen,grid}]},day);
    assert.equal(draw.plannedStartUtc,null);assert.equal(draw.displayScheduleUtc,time);
    for(const result of ['2:0','0:2']){
        const row={...match,isFinished:true,result,tournamentEventTPId:81,publicForecastIssuedAtUtc:day+'T06:00:00Z',
            plannedStartUtc:day+'T09:00:00Z',plannedStartSeenAt:day+'T14:00:00Z'};
        const updated=retainDrawEstimate(row,draw);
        assert.equal(updated.displayScheduleUtc,time);assert.equal(updated.plannedStartUtc,row.plannedStartUtc);
        assert.equal(updated.publicForecastIssuedAtUtc,row.publicForecastIssuedAtUtc);assert.equal(updated.result,result);
        assert.equal(retainDrawEstimate({...row,plannedStartSeenAt:day+'T16:00:00Z'},draw).displayScheduleUtc,undefined);
    }
});
