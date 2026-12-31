// 촬영 통계 리포트(기간 지정) — 시작일~종료일을 직접 고른다. 비교는 바로 앞 같은 일수.
// 지점을 고르면(kioskSel) 그 지점만의 리포트가 되고 PDF 도 그 지점으로 나간다(주간·월간과 같은 규칙).
import { useEffect } from 'react';
import s from './StatReports.module.css';
import { CompareBarChart, Diff, EditableAiCard, KpiRow, Section } from './StatReportParts';
import { buildShootingAi, withDailyAverage } from './aiAnalysis';
import { chunkKioskCols } from './ShootingReportView';
import { NewOutfitsSection } from './NewOutfitsSection';
import {
  AI_NOTE,
  CountWithGender,
  EmptyNote,
  GENDER_NOTE,
  LANGUAGE_NOTE,
  LanguageTable,
  LiveCatWinners,
  LiveOutfitByKiosk,
  LiveOutfitGallery,
  LoadingCard,
  type ReportKioskOption,
} from './LiveReportViews';
import { genderOf, genderRatio, languageRange, onlyKiosk, useChannelTag } from './reportViewHelpers';
import {
  diffBadge,
  useOutfitByKiosk,
  useOutfitCategoryTop,
  useOutfitTopLive,
  useShootingDailyLive,
  useShootingMonthlyLive,
  useShotsGender,
  useShotsHourly,
  useShotsLanguage,
  useShotsWeekday,
} from './useStatReportLive';
import { bucketRows, prevPeriodText, rangeFileTag, rangeOf } from './reportRange';

/** 막대가 이보다 많으면 값 라벨이 겹친다 — 값은 아래 '지점별 촬영' 표에서 본다. */
const MAX_LABELED_BARS = 16;

export function ShootingRangeLiveView({
  start,
  end,
  kioskSel = 'ALL',
  onKiosks,
}: {
  start: string;
  end: string;
  kioskSel?: 'ALL' | number;
  onKiosks?: (list: ReportKioskOption[]) => void;
}) {
  const r = rangeOf(start, end);
  const kioskId = kioskSel === 'ALL' ? undefined : kioskSel;
  const channelTag = useChannelTag();
  const cur = useShootingDailyLive(r.start, r.end, true);
  const prev = useShootingDailyLive(r.prevStart, r.prevEnd, r.hasPrev);
  const monthly = useShootingMonthlyLive(true);
  const outfits = useOutfitTopLive(r.start, r.end, true, kioskId);
  const hourly = useShotsHourly(r.start, r.end, true, kioskId);
  const weekday = useShotsWeekday(r.start, r.end, true, kioskId);
  const catTop = useOutfitCategoryTop(r.start, r.end, true);
  const outfitMatrix = useOutfitByKiosk(r.start, r.end, true);
  const genderAll = useShotsGender(r.start, r.end, true);
  const gender = useShotsGender(r.start, r.end, true, kioskId);
  const genderPrev = useShotsGender(r.prevStart, r.prevEnd, r.hasPrev, kioskId);
  const langRange = languageRange(r.start, r.end);
  const language = useShotsLanguage(langRange.start, r.end, langRange.on, kioskId);

  const kioskOptions = genderAll.data?.kiosks;
  useEffect(() => {
    if (onKiosks && kioskOptions) onKiosks(kioskOptions.map((k) => ({ id: k.kioskId, name: k.kioskName })));
  }, [onKiosks, kioskOptions]);

  if (cur.isError || (r.hasPrev && prev.isError) || (kioskId != null && genderAll.isError)) {
    return <LoadingCard text='촬영 통계를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.' />;
  }
  // 지점 이름은 성별 집계에서 온다 — 오기 전에 그리면 전체 수치가 지점 수치처럼 보인다.
  if (cur.isPending || (r.hasPrev && prev.isPending) || (kioskId != null && genderAll.isPending)) {
    return <LoadingCard text='실데이터를 불러오는 중…' />;
  }

  // 지점 리포트면 일별 표의 그 지점 열만 본다(열 이름 = 표시명).
  const selName = kioskId ? kioskOptions?.find((k) => k.kioskId === kioskId)?.kioskName : undefined;
  const rowTotal = (row: Record<string, string | number>) => Number((selName ? row[selName] : row.total) ?? 0);
  const sumRows = (list: Record<string, string | number>[], name?: string) =>
    list.reduce((a, row) => a + (name ? Number(row[name] ?? 0) : rowTotal(row)), 0);

  const allNames = cur.data.kioskNames;
  const kioskNames = selName ? allNames.filter((n) => n === selName) : allNames;
  const rows = cur.data.rows;
  const prevRows = (r.hasPrev ? prev.data?.rows : undefined) ?? [];
  const total = sumRows(rows);
  const prevTotal = sumRows(prevRows);
  const badge = diffBadge(total, prevTotal, '건', '직전 기간 대비');
  const siteTotals = kioskNames.map((k) => sumRows(rows, k));
  const sitePrev = kioskNames.map((k) => sumRows(prevRows, k));

  const { unit, buckets } = bucketRows(rows, r);
  const partialNote = buckets.filter((b) => b.partial).map((b) => `${b.label.replace('~', '')}: ${b.partial}만`).join(' · ');
  const bucketChunks = chunkKioskCols(buckets, 8, 8);

  const am = hourly.data?.amCount ?? 0;
  const pm = hourly.data?.pmCount ?? 0;
  const amPmTotal = am + pm;
  const peakHour = (hourly.data?.hourly ?? []).reduce((best, h) => (h.count > best.count ? h : best), { hour: -1, count: 0 });
  const weekdayRows = weekday.data ?? [];
  const weekendTotal = weekdayRows.filter((w) => w.weekday === '토' || w.weekday === '일').reduce((a, w) => a + w.total, 0);
  const weekendReady = weekday.data != null && total > 0;

  // 카테고리별 1위 — 지점 리포트는 그 지점의 1위만(표의 '전체' 열 = 이 지점)
  const catRows = kioskId
    ? (catTop.data ?? []).flatMap((c) => {
        const k = c.byKiosk.find((x) => x.kioskId === kioskId);
        return k ? [{ ...c, overall: { name: k.name, code: k.code, count: k.count }, byKiosk: [] }] : [];
      })
    : (catTop.data ?? []);
  const matrix = kioskId ? onlyKiosk(outfitMatrix.data, kioskId) : outfitMatrix.data;

  const topOutfit = outfits.data?.[0];
  const baseAi = buildShootingAi({
    periodLabel: '직전 기간',
    total,
    prevTotal,
    am,
    pm,
    peakHour: peakHour.hour,
    weekendRatio: weekendReady ? weekendTotal / total : null,
    sites: kioskNames.map((k, i) => ({ name: k, cur: siteTotals[i], prev: sitePrev[i] })),
    topOutfit: topOutfit ? { name: topOutfit.name, count: topOutfit.cnt } : null,
  });
  const ai = r.hasPrev ? baseAi : withDailyAverage(baseAi, (name) => `${(sumRows(rows, name) / r.days).toFixed(1)}건`);

  return (
    <div
      className={s.report}
      data-report-root
      data-report-title={`촬영 통계 리포트${selName ? `_${selName}` : ''}${channelTag.file}${rangeFileTag(r)}`}
    >
      <div data-report-page>
        <div className={s.head}>
          <h2 className={s.headTitle}>촬영 통계 리포트{selName ? ` — ${selName}` : ''}</h2>
          <p className={s.headSub}>
            대상 기간: {r.start} ~ {r.end} ({r.days}일) · {selName ? '지점 리포트' : `${kioskNames.length}개 지점`} · 촬영 주체 {channelTag.text} · 실데이터
            <br />
            {prevPeriodText(r)}
          </p>
        </div>
        <KpiRow
          items={[
            {
              label: '총 촬영',
              value: `${total.toLocaleString()}건`,
              diff: badge?.text.replace('직전 기간 대비 ', '').split(' (')[0],
              dir: badge?.dir,
              hint: badge ? `직전 기간 ${prevTotal.toLocaleString()}건` : undefined,
            },
            {
              label: '일평균',
              value: `${(total / r.days).toFixed(1)}건`,
              hint: r.hasPrev ? `직전 기간 ${(prevTotal / r.days).toFixed(1)}건` : undefined,
            },
            {
              label: '오전 / 오후',
              value: amPmTotal > 0 ? `${Math.round((am / amPmTotal) * 100)}/${100 - Math.round((am / amPmTotal) * 100)}%` : '—',
              hint: peakHour.hour >= 0 ? `피크 ${peakHour.hour}시` : undefined,
            },
            {
              label: '주말 비중',
              value: weekendReady ? `${Math.round((weekendTotal / total) * 100)}%` : '—',
              hint: weekendReady ? `토·일 ${weekendTotal.toLocaleString()}건` : undefined,
            },
            { label: '총 누적 촬영', value: monthly.data ? `${sumRows(monthly.data.rows).toLocaleString()}건` : '—' },
          ]}
        />
        {total === 0 ? (
          <div style={{ marginTop: 12 }}>
            <EmptyNote title='고른 기간에는 촬영 데이터가 없습니다' />
          </div>
        ) : null}

        <Section title='기간 추이' sub={partialNote ? `${unit} 촬영 · ${partialNote} 집계` : `${unit} 촬영`}>
          <CompareBarChart
            title={`${unit} 촬영`}
            data={buckets.map((b) => ({ label: b.label, cur: sumRows(b.rows) }))}
            curName={`기간 합계 ${total.toLocaleString()}건`}
            showValues={buckets.length <= MAX_LABELED_BARS}
          />
          <div className={s.row2} style={{ marginTop: 12 }}>
            <CompareBarChart
              title='요일별 일평균 촬영'
              data={weekdayRows.map((w) => ({ label: w.weekday, cur: Math.round(w.avg * 10) / 10 }))}
              curName='일평균(건)'
              color='#f59e0b'
            />
            <CompareBarChart
              title={`시간대별 촬영 분포 · 오전 ${am.toLocaleString()} / 오후 ${pm.toLocaleString()}`}
              data={(hourly.data?.hourly ?? [])
                .filter((h) => h.count > 0 || (h.hour >= 8 && h.hour <= 20))
                .map((h) => ({ label: `${h.hour}`, cur: h.count }))}
              curName='촬영 건수'
              color='#f59e0b'
              showValues={false}
            />
          </div>
        </Section>
      </div>

      <div data-report-page>
        <div data-report-keep>
          <Section
            title={selName ? '지점 상세' : '지점별 상세'}
            sub={r.hasPrev ? `전체 · 직전 기간 대비(그때 촬영이 없던 지점은 —) · ${GENDER_NOTE}` : `전체 · ${GENDER_NOTE}`}
          >
            <table className={s.table}>
              <thead>
                <tr>
                  <th>지점</th>
                  <th>촬영</th>
                  {r.hasPrev ? <><th>직전 기간</th><th>증감</th></> : null}
                  <th>남:여 비율</th>
                </tr>
              </thead>
              <tbody>
                {kioskNames.map((k, i) => {
                  const b = diffBadge(siteTotals[i], sitePrev[i], '건', '');
                  return (
                    <tr key={k}>
                      <td className={`${s.tdL} ${s.tdB}`}>{k}</td>
                      <td className={s.tdB}><CountWithGender count={siteTotals[i]} g={genderOf(gender.data, k)} /></td>
                      {r.hasPrev ? (
                        <>
                          <td>{sitePrev[i] > 0 ? <CountWithGender count={sitePrev[i]} g={genderOf(genderPrev.data, k)} /> : '—'}</td>
                          <td>{b ? <Diff text={b.text.split(' (')[0].trim()} /> : '—'}</td>
                        </>
                      ) : null}
                      <td>{genderRatio(genderOf(gender.data, k))}</td>
                    </tr>
                  );
                })}
                <tr className={s.sumRow}>
                  <td className={s.tdL}>합계</td>
                  <td><CountWithGender count={total} g={genderOf(gender.data)} /></td>
                  {r.hasPrev ? (
                    <>
                      <td>{prevTotal > 0 ? <CountWithGender count={prevTotal} g={genderOf(genderPrev.data)} /> : '—'}</td>
                      <td>{badge ? <Diff text={badge.text.split(' (')[0].replace('직전 기간 대비 ', '')} /> : '—'}</td>
                    </>
                  ) : null}
                  <td>{genderRatio(genderOf(gender.data))}</td>
                </tr>
              </tbody>
            </table>
          </Section>
        </div>

        {/* AI 카드는 장의 마지막에 둔다 — PDF 에서 빠지는 안내문·버튼 높이만큼 아래 블록의 자르는 위치가 밀리기 때문. */}
        <div data-report-keep>
          <Section title='AI 종합 분석' sub='실데이터 자동 작성 · 수정 가능'>
            <EditableAiCard tag='AI PERIOD INSIGHT' overall={ai.overall} sites={ai.sites} note={AI_NOTE} />
          </Section>
        </div>
      </div>

      <div data-report-page>
        <Section title={selName ? `${unit} 촬영` : `지점별 ${unit} 촬영`} sub='지점 세로 × 기간 가로'>
          {bucketChunks.map((chunk, ci) => {
            const isLast = ci === bucketChunks.length - 1;
            return (
              <div data-report-keep key={ci} style={ci > 0 ? { marginTop: 10 } : undefined}>
                <table className={s.table}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left' }}>지점</th>
                      {chunk.map((b) => <th key={b.label}>{b.label}</th>)}
                      {isLast ? <th>합계</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {kioskNames.map((k, i) => (
                      <tr key={k}>
                        <td className={`${s.tdL} ${s.tdB}`}>{k}</td>
                        {chunk.map((b) => <td key={b.label}>{sumRows(b.rows, k).toLocaleString()}</td>)}
                        {isLast ? <td className={s.tdB}>{siteTotals[i].toLocaleString()}</td> : null}
                      </tr>
                    ))}
                    {selName ? null : (
                      <tr className={s.sumRow}>
                        <td className={s.tdL}>합계</td>
                        {chunk.map((b) => <td key={b.label}>{sumRows(b.rows).toLocaleString()}</td>)}
                        {isLast ? <td>{total.toLocaleString()}</td> : null}
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            );
          })}
        </Section>

        {langRange.on ? (
          <div data-report-keep>
            <Section title='언어권 비율' sub={LANGUAGE_NOTE}>
              <LanguageTable data={language.data} kioskNames={kioskNames} />
            </Section>
          </div>
        ) : null}
      </div>

      <div data-report-page>
        <Section title='기간 내 인기 의상 TOP 10' sub={`실물 등록 사진 · 실데이터${selName ? ` · ${selName}` : ''}`}>
          {outfits.isPending ? <LoadingCard text='의상 랭킹을 불러오는 중…' /> : <LiveOutfitGallery cards={outfits.data ?? []} />}
        </Section>
      </div>

      <div data-report-page>
        <Section title='카테고리별 1위 의상' sub={`${selName ?? '전체 · 키오스크별'} · 실데이터`}>
          {catTop.isPending ? <LoadingCard text='불러오는 중…' /> : <LiveCatWinners rows={catRows} overallLabel={selName} />}
        </Section>
        <NewOutfitsSection periodLabel='기간 내' start={r.start} end={r.end} mode='live' />
      </div>

      <div data-report-page>
        <Section
          title={selName ? '전체 의상 통계' : '키오스크별 전체 의상 통계'}
          sub={selName ? `${selName} 촬영 건수 · 촬영된 의상만 · 많은 순` : '전체 의상 × 키오스크 촬영 건수 · 굵게 = 각 키오스크 1위'}
        >
          {outfitMatrix.isPending ? <LoadingCard text='불러오는 중…' /> : <LiveOutfitByKiosk data={matrix} />}
        </Section>
        <p className={s.footer}>집계 기준: AR 촬영 완료 건 · 실데이터(서버 집계)</p>
      </div>
    </div>
  );
}
