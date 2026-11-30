import { computeCalendar } from './calendar';
import { elementBalance, type ElementTally } from './elements';
import { findInteractions, type Interaction } from './interactions';
import { lifeStage, type LifeStage } from './lifeStages';
import { buildLuckPillars, currentLuckIndex, luckPhase, type LuckPhase, type LuckPillar } from './luck';
import { findStars, type StarHit } from './stars';
import { assessStrength, type StrengthAssessment } from './strength';
import { hiddenStems, naYin, pillarEntries, voidBranches, type NaYin } from './tables';
import { tenGod, type TenGod } from './tenGods';
import type { Branch, Gender, Pillar, PillarKey, Stem, WallTime } from './types';
import { trueSolarTime } from '../time/solarTime';
import { resolveWallTime, wallToMs, type WallTimeKind } from '../time/tz';

export interface BirthPlace {
  name: string;
  lat: number;
  lng: number;
  timeZone: string;
}

export interface BirthInput {
  name?: string;
  gender: Gender;
  date: { year: number; month: number; day: number };
  /** null = unknown birth time */
  time: { hour: number; minute: number } | null;
  place: BirthPlace;
  dayChangesAt: 23 | 0;
  useSolarTime: boolean;
}

export interface PillarDetail {
  key: PillarKey;
  pillar: Pillar;
  /** null for the day pillar: its stem is the Day Master itself. */
  stemTenGod: TenGod | null;
  hidden: { stem: Stem; weight: number; tenGod: TenGod }[];
  naYin: NaYin;
  /** The Day Master's life stage in this pillar's branch. */
  lifeStage: LifeStage;
}

export interface Chart {
  input: BirthInput;
  /** false → clock/solar/solarDeltaMinutes/clockKind describe an assumed 12:00 and must not be displayed as the birth time */
  timeKnown: boolean;
  clock: WallTime;
  /** 'ambiguous' = clock time occurred twice (DST fall-back; the earlier instant was used); 'gap' = clock time never occurred (DST spring-forward). The UI should warn. */
  clockKind: WallTimeKind;
  solar: WallTime;
  /** solar − clock, in minutes */
  solarDeltaMinutes: number;
  dayMaster: Stem;
  pillars: PillarDetail[];
  elements: ElementTally;
  strength: StrengthAssessment;
  luck: {
    forward: boolean;
    startAge: { years: number; months: number; days: number };
    pillars: LuckPillar[];
    currentIndex: number;
    /** Disambiguates currentIndex === -1: luck not yet started vs. past the last pillar. */
    phase: LuckPhase;
  };
  interactions: Interaction[];
  stars: StarHit[];
  voidBranches: [Branch, Branch];
}

const NOON = { hour: 12, minute: 0 };

export function buildChart(input: BirthInput, now: Date = new Date()): Chart {
  const clock: WallTime = { ...input.date, ...(input.time ?? NOON) };
  const { utcMs, kind } = resolveWallTime(clock, input.place.timeZone);
  const timeKnown = input.time !== null;
  // Unknown time: keep the typed date (noon wall time) so a date-line zone cannot shift the day pillar.
  const solar: WallTime = !timeKnown ? { ...clock } : input.useSolarTime ? trueSolarTime(utcMs, input.place.lng) : { ...clock };

  const cal = computeCalendar({
    utcMs,
    solarWall: solar,
    gender: input.gender,
    dayChangesAt: input.dayChangesAt,
    hourKnown: input.time !== null,
  });
  const p = cal.pillars;
  const dm = p.day.stem;

  const pillars: PillarDetail[] = pillarEntries(p).map(([key, pillar]) => ({
    key,
    pillar,
    stemTenGod: key === 'day' ? null : tenGod(dm, pillar.stem),
    hidden: hiddenStems(pillar.branch).map((h) => ({ ...h, tenGod: tenGod(dm, h.stem) })),
    naYin: naYin(pillar),
    lifeStage: lifeStage(dm, pillar.branch),
  }));

  const luckPillars = buildLuckPillars(cal.luck, dm);

  return {
    input,
    timeKnown,
    clock,
    clockKind: kind,
    solar,
    solarDeltaMinutes: Math.round((wallToMs(solar) - wallToMs(clock)) / 60000),
    dayMaster: dm,
    pillars,
    elements: elementBalance(p),
    strength: assessStrength(p),
    luck: {
      forward: cal.luck.forward,
      startAge: cal.luck.startAge,
      pillars: luckPillars,
      currentIndex: currentLuckIndex(luckPillars, now),
      phase: luckPhase(luckPillars, now),
    },
    interactions: findInteractions(pillarEntries(p).map(([key, pillar]) => ({ key, pillar }))),
    stars: findStars(p),
    voidBranches: voidBranches(p.day),
  };
}
