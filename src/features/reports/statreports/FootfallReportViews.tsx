// 유동인구 리포트 뷰 — 주간·월간. 키오스크 카메라 앞을 지나간 횟수(서버 집계, 실데이터만).
// 숫자는 footfallReportData 의 뷰모델 하나로 만들고, 섹션·KPI·표 부품은 촬영 리포트와 같은 것을 쓴다.
// 지점을 고르면(kioskSel) 모든 섹션이 그 지점만, PDF 도 그 지점 리포트로 나간다.
import s from './StatReports.module.css';
import { CompareBarChart, Diff, EditableAiCard, KpiRow, Section } from './StatReportParts';
import { footfallInsights } from './aiAnalysis';
import { chunkKioskCols } from './ShootingReportView';
import { AI_NOTE, EmptyNote, LoadingCard } from './LiveReportViews';
import { fmtMD, type KpiItem } from './statReportsMockData';
import { diffBadge, monthRangesOf, weekRangesOf } from './useStatReportLive';
import { useFootfallReport, type FootfallKioskOption, type FootfallModel } from './footfallReportData';
import { useFootfallWeekday } from '@/hooks/footfall-api/useFootfallWeekday';

const FOOTFALL_NOTE =
  '유동인구 = 카메라 앞을 지나간 횟수입니다. 같은 사람이 되돌아가면 2번 셉니다. 카메라를 못 쓴 시간(촬영 중·PC 꺼짐)은 0으로 들어갑니다.';
const COUNT_BASIS = '지나간 횟수 기준(같은 사람이 되돌아가면 2번)';
/** 시간대별 상세에서 한 줄씩 보이는 시각. 나머지(0~7·23시)는 '그 외' 한 줄로 묶는다. */
const DETAIL_HOURS = Array.from({ length: 15 }, (_, i) => i + 8);

type ViewProps = {
  kioskSel?: 'ALL' | number;
  onKiosks?: (list: FootfallKioskOption[]) => void;
};

const n = (v: number) => v.toLocaleString();

/** 오전 비율(%) — 오전·오후 모두 0 이면 null */
function amShare(am: number, pm: number): number | null {
  return am + pm > 0 ? Math.round((am / (am + pm)) * 100) : null;
}
/** KPI "62/38%" */
function amPmKpi(am: number, pm: number): string {
  const a = amShare(am, pm);
  return a == null ? '—' : `${a}/${100 - a}%`;
}
/** 표 칸 "62% : 38%" */
function amPmCell(am: number, pm: number): string {
  const a = amShare(am, pm);
  return a == null ? '—' : `${a}% : ${100 - a}%`;
}

/** 증감 칸 — "▲ 7.5%" 만(괄호 안 증감 수는 뺀다). 전기 0 이면 — */
function DiffCell({ cur, prev }: { cur: number; prev: number }) {
  const b = diffBadge(cur, prev, '', '');
  return <>{b ? <Diff text={b.text.split(' (')[0].trim()} /> : '—'}</>;
}

/** KPI 5개 — 총 유동인구(전기 대비) / 일평균 / 주말 비중 / 오전·오후 / 총 누적 */
function footfallKpis(m: FootfallModel, totalLabel: string, periodWord: string): KpiItem[] {
  const badge = diffBadge(m.total, m.prevTotal, '명', `${periodWord} 대비`);
  return [
    { label: totalLabel, value: `${n(m.total)}명`, diff: badge?.text, dir: badge?.dir },
    { label: '일평균', value: `${n(Math.round(m.total / Math.max(1, m.dataDays)))}명` },
    { label: '주말 비중', value: m.total > 0 ? `${Math.round((m.weekend / m.total) * 100)}%` : '—', hint: `토·일 ${n(m.weekend)}명` },
    { label: '오전 / 오후', value: amPmKpi(m.am, m.pm), hint: m.peak >= 0 ? `피크 ${m.peak}시` : undefined },
    { label: '총 누적 유동인구', value: `${n(m.cum)}명` },
  ];
}

function ReportHead({ title, sub }: { title: string; sub: string }) {
  return (
    <div className={s.head}>
      <div className={s.headRow}>
        <div>
          <h2 className={s.headTitle}>{title}</h2>
          <p className={s.headSub}>{sub}</p>
        </div>
        <div className={s.headMeta}><b>{title.split(' — ')[0]}</b></div>
      </div>
    </div>
  );
}

/** 시간대별 분포 막대 — 운영 시간(8~22시)과 값이 있는 시각만 */
function HourlyChart({ m }: { m: FootfallModel }) {
  return (
    <CompareBarChart
      title={`시간대별 유동인구 분포 · 오전 ${n(m.am)} / 오후 ${n(m.pm)}`}
      data={m.hourly.map((count, hour) => ({ hour, count }))
        .filter((h) => h.count > 0 || (h.hour >= 8 && h.hour <= 22))
        .map((h) => ({ label: `${h.hour}`, cur: h.count }))}
      curName='유동인구'
      color='#f59e0b'
    />
  );
}

function AiSection({ m, tag }: { m: FootfallModel; tag: string }) {
  const ai = footfallInsights({
    total: m.total,
    prevTotal: m.prevTotal,
    am: m.am,
    pm: m.pm,
    peakHour: m.peak,
    weekend: m.weekend,
    sites: m.sites.map((x) => ({ name: x.name, cur: x.cur, prev: x.prev })),
  });
  return (
    <div data-report-keep>
      <Section title='AI 종합 분석' sub='실데이터 자동 작성 · 수정 가능'>
        <EditableAiCard tag={tag} overall={ai.overall} sites={ai.sites} note={AI_NOTE} />
      </Section>
    </div>
  );
}

/** 지점별 상세 — 유동인구·전기·증감·오전:오후·피크 */
function SiteDetail({ m, curHead, prevHead, periodWord }: { m: FootfallModel; curHead: string; prevHead: string; periodWord: string }) {
  return (
    <div data-report-keep>
      <Section title={m.sel ? '지점 상세' : '지점별 상세'} sub={`전체 · ${periodWord} 대비 · ${COUNT_BASIS}`}>
        <table className={s.table}>
          <thead>
            <tr><th>지점</th><th>{curHead}</th><th>{prevHead}</th><th>증감</th><th>오전:오후</th><th>피크</th></tr>
          </thead>
          <tbody>
            {m.sites.map((x) => (
              <tr key={x.id}>
                <td className={`${s.tdL} ${s.tdB}`}>{x.name}</td>
                <td className={s.tdB}>{n(x.cur)}</td>
                <td>{n(x.prev)}</td>
                <td><DiffCell cur={x.cur} prev={x.prev} /></td>
                <td>{amPmCell(x.am, x.pm)}</td>
                <td>{x.peak >= 0 ? `${x.peak}시` : '—'}</td>
              </tr>
            ))}
            <tr className={s.sumRow}>
              <td className={s.tdL}>합계</td>
              <td>{n(m.total)}</td>
              <td>{n(m.prevTotal)}</td>
              <td><DiffCell cur={m.total} prev={m.prevTotal} /></td>
              <td>{amPmCell(m.am, m.pm)}</td>
              <td>{m.peak >= 0 ? `${m.peak}시` : '—'}</td>
            </tr>
          </tbody>
        </table>
      </Section>
    </div>
  );
}

/** 일별 상세(주간만) — 지점 세로 × 날짜 가로 */
function DailyDetail({ m }: { m: FootfallModel }) {
  return (
    <div data-report-keep>
      <Section title='일별 상세' sub='키오스크 세로 × 일자 가로'>
        <table className={s.table}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>지점</th>
              {m.days.map((d) => <th key={d.date}>{fmtMD(d.date)}</th>)}
              <th>합계</th>
            </tr>
          </thead>
          <tbody>
            {m.sites.map((x, i) => (
              <tr key={x.id}>
                <td className={`${s.tdL} ${s.tdB}`}>{x.name}</td>
                {m.days.map((d) => <td key={d.date}>{n(d.perSite[i])}</td>)}
                <td className={s.tdB}>{n(x.cur)}</td>
              </tr>
            ))}
            <tr className={s.sumRow}>
              <td className={s.tdL}>합계</td>
              {m.days.map((d) => <td key={d.date}>{n(d.total)}</td>)}
              <td>{n(m.total)}</td>
            </tr>
          </tbody>
        </table>
      </Section>
    </div>
  );
}

/** 시간대별 상세 — 시각 세로(08~22시 + 그 외) × 지점 가로. 지점이 많으면 표를 나눈다(합계 열은 마지막 표). */
function HourlyDetail({ m, periodSum }: { m: FootfallModel; periodSum: string }) {
  const other = (h: number[]) => h.slice(0, 8).reduce((a, b) => a + b, 0) + h[23];
  const chunks = chunkKioskCols(m.sites, 8, 6);
  return (
    <div data-report-keep>
      <Section title='시간대별 상세' sub={`시각 세로 × 지점 가로 · ${periodSum} · 그 외 = 23시~다음 날 07시`}>
        {chunks.map((chunk, ci) => {
          const isLast = ci === chunks.length - 1;
          return (
            <table key={ci} className={s.table} style={ci > 0 ? { marginTop: 10 } : undefined}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>시간</th>
                  {chunk.map((x) => <th key={x.id}>{x.name}</th>)}
                  {isLast ? <th>합계</th> : null}
                </tr>
              </thead>
              <tbody>
                {DETAIL_HOURS.map((h) => (
                  <tr key={h}>
                    <td className={`${s.tdL} ${s.tdB}`}>{String(h).padStart(2, '0')}시</td>
                    {chunk.map((x) => <td key={x.id}>{n(x.hourly[h])}</td>)}
                    {isLast ? <td className={s.tdB}>{n(m.hourly[h])}</td> : null}
                  </tr>
                ))}
                <tr>
                  <td className={`${s.tdL} ${s.tdB}`}>그 외</td>
                  {chunk.map((x) => <td key={x.id}>{n(other(x.hourly))}</td>)}
                  {isLast ? <td className={s.tdB}>{n(other(m.hourly))}</td> : null}
                </tr>
                <tr className={s.sumRow}>
                  <td className={s.tdL}>합계</td>
                  {chunk.map((x) => <td key={x.id}>{n(x.am + x.pm)}</td>)}
                  {isLast ? <td>{n(m.am + m.pm)}</td> : null}
                </tr>
              </tbody>
            </table>
          );
        })}
      </Section>
    </div>
  );
}

/* ── 주간 ── */
export function FootfallWeeklyLiveView({ anchor, kioskSel = 'ALL', onKiosks }: ViewProps & { anchor?: string }) {
  const r = weekRangesOf(anchor);
  const kioskId = kioskSel === 'ALL' ? undefined : kioskSel;
  const { model: m, isLoading, isError } = useFootfallReport({ ...r, kioskId, onKiosks });

  if (isLoading) return <LoadingCard text='실데이터를 불러오는 중…' />;
  if (isError) return <LoadingCard text='유동인구 통계를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.' />;

  const title = `주간 유동인구 리포트${m.sel ? ` — ${m.sel.name}` : ''}`;
  return (
    <div className={s.report} data-report-root data-report-title={`주간 유동인구 리포트${m.sel ? `_${m.sel.name}` : ''}`}>
      <div data-report-page>
        <ReportHead
          title={title}
          sub={`대상 기간: ${r.start} ~ ${r.end} · ${m.sel ? '지점 리포트' : `${m.sites.length}개 지점`} · 실데이터`}
        />
        <KpiRow items={footfallKpis(m, '총 유동인구', '전주')} />
        {m.total === 0 ? (
          <div style={{ marginTop: 12 }}>
            <EmptyNote title='이번 주에는 유동인구 데이터가 없습니다' hint='집계 기간 내 유동인구가 들어오면 그래프·상세 표가 채워집니다.' />
          </div>
        ) : (
          <>
            <Section title='주간 추이' sub='일별 유동인구 · 전주 대비 비교(점선)'>
              <div className={s.row2}>
                <CompareBarChart
                  title='일별 유동인구 — 금주(막대) vs 전주(점선)'
                  data={m.days.map((d) => ({ label: d.date.slice(5), cur: d.total, prev: d.prevTotal || undefined }))}
                  curName={`금주 ${n(m.total)}명`}
                  prevName={`전주 ${n(m.prevTotal)}명`}
                />
                <HourlyChart m={m} />
              </div>
            </Section>
            <AiSection m={m} tag='AI WEEKLY INSIGHT' />
          </>
        )}
      </div>

      {m.total > 0 ? (
        <>
          <div data-report-page>
            <SiteDetail m={m} curHead='유동인구' prevHead='전주' periodWord='전주' />
            <DailyDetail m={m} />
          </div>
          <div data-report-page>
            <HourlyDetail m={m} periodSum='주간 합계' />
            <p className={s.footer}>{FOOTFALL_NOTE}</p>
          </div>
        </>
      ) : null}
    </div>
  );
}

/* ── 월간 ── 일별 상세 표는 넣지 않는다(31열은 A4 폭을 넘는다). */
export function FootfallMonthlyLiveView({ ym, kioskSel = 'ALL', onKiosks }: ViewProps & { ym?: string }) {
  const r = monthRangesOf(ym);
  const kioskId = kioskSel === 'ALL' ? undefined : kioskSel;
  const { model: m, isLoading, isError } = useFootfallReport({ ...r, kioskId, onKiosks });
  const weekday = useFootfallWeekday(r.start, r.end, true, kioskId);

  if (isLoading || weekday.isPending) return <LoadingCard text='실데이터를 불러오는 중…' />;
  if (isError) return <LoadingCard text='유동인구 통계를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.' />;

  const title = `월간 유동인구 리포트${m.sel ? ` — ${m.sel.name}` : ''}`;
  return (
    <div className={s.report} data-report-root data-report-title={`월간 유동인구 리포트${m.sel ? `_${m.sel.name}` : ''}`}>
      <div data-report-page>
        <ReportHead
          title={title}
          sub={`대상: ${r.label} (${r.start} ~ ${r.end}) · ${m.sel ? '지점 리포트' : `${m.sites.length}개 지점`} · 실데이터`}
        />
        <KpiRow items={footfallKpis(m, '월 총 유동인구', '전월')} />
        {m.total === 0 ? (
          <div style={{ marginTop: 12 }}>
            <EmptyNote title='이번 달에는 유동인구 데이터가 없습니다' hint='집계 기간 내 유동인구가 들어오면 그래프·상세 표가 채워집니다.' />
          </div>
        ) : (
          <>
            <Section title='월간 추이' sub='일별 유동인구 · 시간대별 · 요일별 일평균'>
              <CompareBarChart
                title={`일별 유동인구 (${r.label})`}
                data={m.days.map((d) => ({ label: String(Number(d.date.slice(8))), cur: d.total }))}
                curName={`월 합계 ${n(m.total)}명`}
                height={180}
                showValues={false}
              />
              <div className={s.row2} style={{ marginTop: 12 }}>
                <HourlyChart m={m} />
                <CompareBarChart
                  title='요일별 일평균 유동인구'
                  data={(weekday.data ?? []).map((w) => ({ label: w.weekday, cur: Math.round(w.avg * 10) / 10 }))}
                  curName='일평균(명)'
                  color='#f59e0b'
                />
              </div>
            </Section>
            <AiSection m={m} tag='AI MONTHLY INSIGHT' />
          </>
        )}
      </div>

      {m.total > 0 ? (
        <>
          <div data-report-page>
            <SiteDetail m={m} curHead='당월' prevHead='전월' periodWord='전월' />
          </div>
          <div data-report-page>
            <HourlyDetail m={m} periodSum='월간 합계' />
            <p className={s.footer}>{FOOTFALL_NOTE}</p>
          </div>
        </>
      ) : null}
    </div>
  );
}
