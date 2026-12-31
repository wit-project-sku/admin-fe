// 리포트 패널 — '통계 리포트'(주간/월간/기간 지정 촬영·버튼 6종)와 '유동인구 리포트'(주간/월간 2종) 메뉴가 함께 쓴다 (stats-mockup 디자인 정합).
// 발행 규칙 안내 배너 + 카드형 리포트 선택기 + 기간 선택기 + A4 폭 리포트 프레임.
// 기본은 실데이터(서버 집계), '표본 디자인' 모드로 전 섹션 레이아웃을 검토할 수 있다(유동인구는 표본 없이 실데이터만).
import { useCallback, useEffect, useState } from 'react';
import rp from '@pages/ReportsPage.module.css';
import s from './StatReports.module.css';
import { ButtonReportView } from './ButtonReportView';
import { ButtonLiveView, ShootingMonthlyLiveView, ShootingWeeklyLiveView, type ReportKioskOption } from './LiveReportViews';
import { ShootingMonthlyView, ShootingWeeklyView } from './ShootingReportView';
import { FootfallMonthlyLiveView, FootfallWeeklyLiveView } from './FootfallReportViews';
import { monthRangesOf, weekRangesOf } from './useStatReportLive';
import { ShootingRangeLiveView } from './ShootingRangeView';
import { daySpan, lastThirtyDays, rangeError } from './reportRange';
import { STATS_SINCE } from '@/utils/statsSince';
import { StatsChannelSwitch } from '@commons/StatsChannelSwitch';

type ReportKind =
  | 'shoot-weekly'
  | 'shoot-monthly'
  | 'shoot-range'
  | 'button-weekly'
  | 'button-monthly'
  | 'button-range'
  | 'footfall-weekly'
  | 'footfall-monthly';

/** 어느 메뉴의 패널인지 — 카드 목록이 이 값으로 갈린다. */
export type ReportScope = 'stat' | 'footfall';

const KINDS: { id: ReportKind; badge: string; tone?: 'green' | 'amber'; title: string; desc: string }[] = [
  { id: 'shoot-weekly', badge: '주간', title: '주간 촬영 통계 리포트', desc: '전주 대비 · 지점별(전체·오전/오후·요일별) 상세' },
  { id: 'shoot-monthly', badge: '월간', tone: 'green', title: '월간 촬영 통계 리포트', desc: '전월 대비 · 지점별(전체·오전/오후) 상세 · 지점별 추출' },
  { id: 'shoot-range', badge: '기간 지정', tone: 'amber', title: '촬영 통계 리포트', desc: '시작일~종료일 직접 선택 · 직전 같은 일수 대비 · 지점별 상세' },
  { id: 'button-weekly', badge: '주간', title: '주간 버튼 사용 리포트', desc: '클릭·사용 시간 — 전체/키오스크별 아이콘 집계' },
  { id: 'button-monthly', badge: '월간', tone: 'green', title: '월간 버튼 사용 리포트', desc: '전월 대비 · 키오스크별 아이콘별 상세' },
  { id: 'button-range', badge: '기간 지정', tone: 'amber', title: '버튼 사용 리포트', desc: '시작일~종료일 직접 선택 · 직전 같은 일수 대비 · 아이콘별 상세' },
  { id: 'footfall-weekly', badge: '주간', title: '주간 유동인구 리포트', desc: '전주 대비 · 시간대별 · 지점별(전체·오전/오후) 상세' },
  { id: 'footfall-monthly', badge: '월간', tone: 'green', title: '월간 유동인구 리포트', desc: '전월 대비 · 시간대별 · 지점별 상세 · 지점별 추출' },
];

/** YYYY-MM-DD (로컬) */
function todayYmd(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function thisMonthYm(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** 기본 대상 기간 = 지난 완결 주/달(집계 시작일 기준). 모듈 로드 시 한 번만 계산한다. */
const DEFAULT_ANCHOR = weekRangesOf().start;
const DEFAULT_YM = monthRangesOf().start.slice(0, 7);
const DEFAULT_RANGE = lastThirtyDays();

export function StatReportsTabPanel({ scope = 'stat', exportMode = false }: { scope?: ReportScope; exportMode?: boolean }) {
  const kinds = KINDS.filter((k) => k.id.startsWith('footfall-') === (scope === 'footfall'));
  const [kind, setKind] = useState<ReportKind>(scope === 'footfall' ? 'footfall-weekly' : 'shoot-weekly');
  const [mode, setMode] = useState<'live' | 'sample'>('live');
  // 기간 선택 — 주간(anchor 날짜)·월간(YYYY-MM).
  // 기본값을 비워 두면 입력칸이 mm/dd/yyyy 로 보여 어느 기간을 보고 있는지 알 수 없다
  // → 실제로 집계되는 기간(지난 완결 주/달)의 시작일을 그대로 채워 둔다.
  const [anchor, setAnchor] = useState<string>(() => DEFAULT_ANCHOR);
  const [ym, setYm] = useState<string>(() => DEFAULT_YM);
  const [range, setRange] = useState(DEFAULT_RANGE);

  // 지점 선택 — 버튼 리포트(화면 조회 전용)와 촬영 리포트 주간·월간(PDF 도 그 지점으로). 옵션은 리포트 뷰가 실제로 가진 지점만 올려 준다.
  const [kioskSel, setKioskSel] = useState<'ALL' | number>('ALL');
  const [kioskOpts, setKioskOpts] = useState<ReportKioskOption[]>([]);
  const handleKiosks = useCallback((list: ReportKioskOption[]) => {
    setKioskOpts((prev) =>
      prev.length === list.length && prev.every((p, i) => p.id === list[i].id) ? prev : list,
    );
  }, []);
  // 기간·리포트가 바뀌어 고른 지점이 사라지면 전체로 되돌린다(빈 화면 방지).
  useEffect(() => {
    if (kioskSel !== 'ALL' && kioskOpts.length > 0 && !kioskOpts.some((o) => o.id === kioskSel)) {
      setKioskSel('ALL');
    }
  }, [kioskOpts, kioskSel]);

  const isButton = kind.startsWith('button-');
  const isRange = kind === 'shoot-range' || kind === 'button-range';
  // 유동인구는 키오스크 카메라 집계 — 촬영 주체 구분도, 표본 디자인도 없다(항상 실데이터).
  const isFootfall = scope === 'footfall';
  const isWeekly = kind === 'shoot-weekly' || kind === 'button-weekly' || kind === 'footfall-weekly';
  // 기간 지정 리포트도 표본이 없다(항상 실데이터).
  const live = isFootfall || isRange || mode === 'live';
  const rangeProblem = isRange ? rangeError(range.start, range.end) : null;
  const wk = weekRangesOf(anchor); // 선택 주 라벨 표시용

  return (
    <div className={s.viewer}>
      <div className={s.toolbar}>
        <div className={`${s.kindCards} ${isFootfall ? '' : s.kindCardsGrid}`}>
          {kinds.map(({ id, badge, tone, title, desc }) => (
            <button
              key={id}
              type='button'
              className={`${s.kindCard} ${kind === id ? s.kindCardActive : ''}`}
              onClick={() => setKind(id)}
            >
              <span className={`${s.kindBadge} ${tone === 'green' ? s.kindBadgeGreen : tone === 'amber' ? s.kindBadgeAmber : ''}`}>{badge}</span>
              <div className={s.kindTitle}>{title}</div>
              <div className={s.kindDesc}>{desc}</div>
            </button>
          ))}
        </div>
        {isFootfall ? null : (
          <div className={rp.segment}>
            <button type='button' className={`${rp.segmentBtn} ${live ? rp.segmentBtnActive : ''}`} onClick={() => setMode('live')}>
              실데이터
            </button>
            <button type='button' className={`${rp.segmentBtn} ${live ? '' : rp.segmentBtnActive}`} onClick={() => setMode('sample')} disabled={isRange} title={isRange ? '기간 지정 리포트는 실데이터만 있습니다' : undefined}>
              표본 디자인
            </button>
          </div>
        )}
      </div>

      {/* 촬영 주체 — 촬영 리포트만. 버튼 사용은 키오스크 화면 터치라 앱·전체 구분이 없다. 유동인구는 줄째 숨긴다. */}
      {live && !isFootfall ? (
        <div className={`${s.periodBar} ${s.channelBar}`}>
          {isButton ? (
            <span className={s.filterHint}>버튼 사용 리포트는 키오스크 화면 터치 집계라 촬영 주체(키오스크·WITS 앱) 구분이 없습니다.</span>
          ) : (
            <StatsChannelSwitch align='start' />
          )}
        </div>
      ) : null}

      {/* 기간 선택기 — 실데이터 모드에서만. 주간=주(날짜), 월간=월. 표본은 고정 데이터라 숨김. */}
      {live ? (
        <div className={s.periodBar}>
          <span className={s.periodLabel}>대상 기간</span>
          {isRange ? (
            <>
              <input
                type='date'
                aria-label='시작일'
                className={s.periodInput}
                min={STATS_SINCE}
                max={range.end || todayYmd()}
                value={range.start}
                onChange={(e) => setRange((prev) => ({ ...prev, start: e.target.value }))}
              />
              <span className={s.periodResolved}>~</span>
              <input
                type='date'
                aria-label='종료일'
                className={s.periodInput}
                min={range.start || STATS_SINCE}
                max={todayYmd()}
                value={range.end}
                onChange={(e) => setRange((prev) => ({ ...prev, end: e.target.value }))}
              />
              {rangeProblem ? (
                <span className={s.periodError} role='alert'>{rangeProblem}</span>
              ) : (
                <span className={s.periodResolved}>{daySpan(range.start, range.end)}일</span>
              )}
            </>
          ) : isWeekly ? (
            <>
              <input
                type='date'
                className={s.periodInput}
                max={todayYmd()}
                value={anchor}
                onChange={(e) => setAnchor(e.target.value)}
              />
              <span className={s.periodResolved}>{wk.start} ~ {wk.end} (해당 주 월~일)</span>
            </>
          ) : (
            <>
              <input
                type='month'
                className={s.periodInput}
                max={thisMonthYm()}
                value={ym}
                onChange={(e) => setYm(e.target.value)}
              />
              <span className={s.periodResolved}>선택 월의 1일~말일 · 전월 대비</span>
            </>
          )}
          <button
            type='button'
            className={s.periodReset}
            onClick={() => { setAnchor(DEFAULT_ANCHOR); setYm(DEFAULT_YM); setRange(DEFAULT_RANGE); }}
            disabled={isRange ? range.start === DEFAULT_RANGE.start && range.end === DEFAULT_RANGE.end : isWeekly ? anchor === DEFAULT_ANCHOR : ym === DEFAULT_YM}
          >
            지난 {isRange ? '30일' : isWeekly ? '주' : '달'}로
          </button>

          {/* 지점 선택 — 버튼 리포트는 화면 조회 전용(PDF 는 늘 전체), 촬영·유동인구 리포트(주간·월간)는 고른 지점이 그대로 PDF 가 된다. */}
          <div className={s.periodKiosk}>
            <span className={s.periodLabel}>지점</span>
            <select
              className={s.filterSelect}
              value={kioskSel === 'ALL' ? 'ALL' : String(kioskSel)}
              onChange={(e) =>
                setKioskSel(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
              }
            >
              <option value='ALL'>전체 (전체 통계 리포트)</option>
              {kioskOpts.map((o) => (
                <option key={o.id} value={String(o.id)}>
                  {o.name}
                </option>
              ))}
            </select>
            <span className={s.filterHint}>
              {isButton ? 'PDF 다운로드는 항상 전체 리포트' : 'PDF 도 선택한 지점 리포트로 내려받습니다'}
            </span>
          </div>
        </div>
      ) : null}

      <div className={`${s.a4wrap} ${s.printRoot}`}>
        {live ? (
          rangeProblem ? null
          : kind === 'shoot-range' ? <ShootingRangeLiveView start={range.start} end={range.end} kioskSel={kioskSel} onKiosks={handleKiosks} />
          : kind === 'button-range'
            ? <ButtonLiveView variant='range' start={range.start} end={range.end} exportMode={exportMode} kioskSel={kioskSel} onKiosks={handleKiosks} />
          : kind === 'footfall-weekly' ? <FootfallWeeklyLiveView anchor={anchor || undefined} kioskSel={kioskSel} onKiosks={handleKiosks} />
          : kind === 'footfall-monthly' ? <FootfallMonthlyLiveView ym={ym || undefined} kioskSel={kioskSel} onKiosks={handleKiosks} />
          : kind === 'shoot-weekly' ? <ShootingWeeklyLiveView anchor={anchor || undefined} kioskSel={kioskSel} onKiosks={handleKiosks} />
          : kind === 'shoot-monthly' ? <ShootingMonthlyLiveView ym={ym || undefined} kioskSel={kioskSel} onKiosks={handleKiosks} />
          : kind === 'button-weekly'
            ? <ButtonLiveView variant='weekly' anchor={anchor || undefined} exportMode={exportMode} kioskSel={kioskSel} onKiosks={handleKiosks} />
            : <ButtonLiveView variant='monthly' ym={ym || undefined} exportMode={exportMode} kioskSel={kioskSel} onKiosks={handleKiosks} />
        ) : (
          kind === 'shoot-weekly' ? <ShootingWeeklyView />
          : kind === 'shoot-monthly' ? <ShootingMonthlyView />
          : kind === 'button-weekly' ? <ButtonReportView variant='weekly' />
          : <ButtonReportView variant='monthly' />
        )}
      </div>
    </div>
  );
}
