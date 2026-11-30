/**
 * The only module that touches lunar-javascript.
 *
 * Two frames:
 *  - Year/month pillars depend on solar terms, which are absolute instants. lunar-javascript tabulates
 *    them in Beijing time (UTC+8), so we express the birth instant in Beijing wall time for those.
 *  - Day/hour pillars follow the local sun, so they use local true solar time.
 */
import { Solar } from 'lunar-javascript';
import type { EightChar } from 'lunar-javascript';
import { parsePillar } from './tables';
import { utcToWall } from '../time/tz';
import type { Gender, NatalPillars, Pillar, WallTime } from './types';

const BEIJING_OFFSET_MINUTES = 480;

export interface CalendarInput {
  utcMs: number;
  /** Local wall time used for day/hour pillars (true solar time, or clock time if disabled). */
  solarWall: WallTime;
  gender: Gender;
  /** 23 = day changes at the start of the Zi hour (早子时); 0 = at midnight. */
  dayChangesAt: 23 | 0;
  hourKnown: boolean;
}

export interface RawLuck {
  forward: boolean;
  startAge: { years: number; months: number; days: number };
  /** Date the first luck pillar begins. */
  startDate: { year: number; month: number; day: number };
  pillars: { pillar: Pillar; startYear: number }[];
}

export interface CalendarResult {
  pillars: NatalPillars;
  luck: RawLuck;
}

const LUCK_PILLAR_COUNT = 10;

// Seconds are dropped (always 0), so a birth within the same minute as a 节 may fall on either side of it.
function eightCharAt(w: WallTime): EightChar {
  return Solar.fromYmdHms(w.year, w.month, w.day, w.hour, w.minute, 0).getLunar().getEightChar();
}

export function computeCalendar(input: CalendarInput): CalendarResult {
  const beijing = eightCharAt(utcToWall(input.utcMs, BEIJING_OFFSET_MINUTES));
  const local = eightCharAt(input.solarWall);
  local.setSect(input.dayChangesAt === 23 ? 1 : 2);

  const yun = beijing.getYun(input.gender === 'male' ? 1 : 0, 2);
  // getDaYun()[0] is the pre-luck period with an empty pillar, so skip it.
  const startSolar = yun.getStartSolar();
  const daYun = yun.getDaYun(LUCK_PILLAR_COUNT + 1).slice(1);

  return {
    pillars: {
      year: parsePillar(beijing.getYear()),
      month: parsePillar(beijing.getMonth()),
      day: parsePillar(local.getDay()),
      hour: input.hourKnown ? parsePillar(local.getTime()) : null,
    },
    luck: {
      forward: yun.isForward(),
      startAge: { years: yun.getStartYear(), months: yun.getStartMonth(), days: yun.getStartDay() },
      startDate: { year: startSolar.getYear(), month: startSolar.getMonth(), day: startSolar.getDay() },
      pillars: daYun.map((d) => ({ pillar: parsePillar(d.getGanZhi()), startYear: d.getStartYear() })),
    },
  };
}
