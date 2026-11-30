declare module 'lunar-javascript' {
  export interface DaYun {
    getIndex(): number;
    getGanZhi(): string;
    getStartYear(): number;
    getEndYear(): number;
  }
  export interface Yun {
    isForward(): boolean;
    getStartYear(): number;
    getStartMonth(): number;
    getStartDay(): number;
    getStartSolar(): SolarDate;
    getDaYun(n?: number): DaYun[];
  }
  export interface EightChar {
    getYear(): string;
    getMonth(): string;
    getDay(): string;
    getTime(): string;
    /** 1 = day changes at 23:00, 2 = day changes at 00:00 (library default) */
    setSect(sect: 1 | 2): void;
    /**
     * gender: 1 = male, 0 = female.
     * `sect` here is NOT the day-change setting of `setSect`: 1 (default when omitted) computes the luck
     * start age from the day/hour difference, 2 computes it from the minute difference.
     */
    getYun(gender: 0 | 1, sect?: 1 | 2): Yun;
  }
  export interface Lunar {
    getEightChar(): EightChar;
  }
  export interface SolarDate {
    getLunar(): Lunar;
    getYear(): number;
    getMonth(): number;
    getDay(): number;
  }
  export const Solar: {
    fromYmdHms(y: number, m: number, d: number, h: number, mi: number, s: number): SolarDate;
  };
}
