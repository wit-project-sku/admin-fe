import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import {
  DropDownField,
  ImageUploadField,
  InfoField,
  InputField,
  ModalContainer,
  ModalFooter,
  ModalHeader,
  TextAreaField,
} from '@modals/ModalElements';
import { useLotteEventMutations } from '../../hooks/lotte-event-api/useLotteEvents';
import type {
  LotteEventCategory,
  LotteEventDto,
  LotteEventKind,
  LotteEventRequest,
} from '../../hooks/lotte-event-api/lotteEventTypes';
import { apiErrorMessage } from '../../utils/apiErrorMessage';
import s from '../lotte/Lotte.module.css';
import { LOTTE_BRANCHES, branchLabel, type LotteBranch, type LotteBranchCode } from '../lotte/lotteBranches';
import { ymd } from '../lotte/lotteFormat';
import {
  LOTTE_EVENT_CATEGORIES,
  LOTTE_EVENT_KINDS,
  LOTTE_EVENT_MESSAGES,
  LOTTE_EVENT_TITLE_MAX,
  kioskWhenLine,
} from './lotteEventConfig';

type Props = {
  /** null = 새로 등록 */
  event: LotteEventDto | null;
  branches: LotteBranch[];
  /** 등록 창의 지점 기본값 — 목록에서 보고 있던 지점 */
  defaultBranch: LotteBranchCode | '';
  onClose: () => void;
};

/** 무료 여부 — '' 은 모름(null) */
type FreeValue = '' | 'true' | 'false';

type Form = {
  branch: LotteBranchCode | '';
  kind: LotteEventKind | '';
  eventCategory: LotteEventCategory | '';
  title: string;
  startDate: string;
  endDate: string;
  timeText: string;
  place: string;
  description: string;
  latitude: string;
  longitude: string;
  orgName: string;
  recruitTarget: string;
  price: string;
  isFree: FreeValue;
  inquiry: string;
  orgLink: string;
};

const DESCRIPTION_MAX = 2000;
const SHORT_MAX = 100;
const IMAGE_MAX_BYTES = 20 * 1024 * 1024;

const FREE_OPTIONS = [
  { value: 'true', label: '무료' },
  { value: 'false', label: '유료' },
];

const text = (v: string | null | undefined) => v ?? '';

const emptyForm = (branch: LotteBranchCode | ''): Form => {
  const today = ymd(new Date());
  return {
    branch,
    kind: '',
    eventCategory: '',
    title: '',
    startDate: today,
    endDate: today,
    timeText: '',
    place: '',
    description: '',
    latitude: '',
    longitude: '',
    orgName: '',
    recruitTarget: '',
    price: '',
    isFree: '',
    inquiry: '',
    orgLink: '',
  };
};

const formOf = (e: LotteEventDto, branch: LotteBranchCode | ''): Form => ({
  branch,
  kind: e.kind,
  eventCategory: e.eventCategory,
  title: e.title,
  startDate: e.startDate,
  endDate: e.endDate,
  timeText: text(e.timeText),
  place: text(e.place),
  description: text(e.description),
  latitude: e.latitude == null ? '' : String(e.latitude),
  longitude: e.longitude == null ? '' : String(e.longitude),
  orgName: text(e.orgName),
  recruitTarget: text(e.recruitTarget),
  price: text(e.price),
  isFree: e.isFree == null ? '' : e.isFree ? 'true' : 'false',
  inquiry: text(e.inquiry),
  orgLink: text(e.orgLink),
});

/** 빈 칸은 null, 숫자가 아니면 NaN */
const toNumber = (v: string) => (v.trim() === '' ? null : Number(v.trim()));
const orNull = (v: string) => v.trim() || null;

/**
 * 롯데 이벤트 등록·수정. 담는 정보는 다른 지점 행사와 같다(사진·설명·좌표 등) — 키오스크 이벤트 화면이 같은 형식으로 받는다.
 * 아래에 키오스크 목록에 나갈 한 줄을 미리 보여 준다.
 */
export function LotteEventFormModal({ event, branches, defaultBranch, onClose }: Props) {
  const { saveAsync, isSaving } = useLotteEventMutations();
  const byKioskId = useMemo(() => new Map(branches.map((b) => [b.kioskId, b.code])), [branches]);

  const [form, setForm] = useState<Form>(() =>
    event ? formOf(event, byKioskId.get(event.kioskId) ?? '') : emptyForm(defaultBranch),
  );
  /** 새로 고른 사진. 없으면 기존 사진(수정)을 쓴다. */
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  /** 수정 중 기존 사진을 지웠는지 */
  const [imageRemoved, setImageRemoved] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Form | 'image', string>>>({});
  const [apiError, setApiError] = useState('');

  useEffect(() => () => (imagePreview ? URL.revokeObjectURL(imagePreview) : undefined), [imagePreview]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  const branchOptions = LOTTE_BRANCHES.map((b) => {
    const kioskId = branches.find((x) => x.code === b.code)?.kioskId;
    return { value: b.code, label: kioskId == null ? `${branchLabel(b)} (서버에 없음)` : branchLabel(b) };
  });
  const kioskId = form.branch ? (branches.find((b) => b.code === form.branch)?.kioskId ?? null) : null;
  const branchName = LOTTE_BRANCHES.find((b) => b.code === form.branch)?.name ?? '';

  const shownImage = imagePreview ?? (imageRemoved ? null : (event?.mainImage ?? null));

  const pickImage = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > IMAGE_MAX_BYTES) {
      setErrors((x) => ({ ...x, image: LOTTE_EVENT_MESSAGES.imageTooLarge }));
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setErrors((x) => ({ ...x, image: undefined }));
  };

  const dropImage = () => {
    if (imageFile) {
      setImageFile(null);
      setImagePreview(null);
      return;
    }
    setImageRemoved(true);
  };

  const validate = (): Partial<Record<keyof Form, string>> => {
    const e: Partial<Record<keyof Form, string>> = {};
    if (!form.branch) e.branch = '지점을 고르세요.';
    else if (kioskId == null) e.branch = LOTTE_EVENT_MESSAGES.branchMissing(form.branch);
    if (!form.kind) e.kind = '종류를 고르세요.';
    if (!form.eventCategory) e.eventCategory = '카테고리를 고르세요.';
    if (!form.title.trim()) e.title = '제목을 입력하세요.';
    if (!form.startDate) e.startDate = '시작일을 고르세요.';
    if (!form.endDate) e.endDate = '종료일을 고르세요.';
    else if (form.startDate && form.endDate < form.startDate) e.endDate = '종료일이 시작일보다 빠릅니다.';
    const lat = toNumber(form.latitude);
    const lng = toNumber(form.longitude);
    if (lat != null && (Number.isNaN(lat) || lat < -90 || lat > 90)) e.latitude = '위도는 -90~90 사이 숫자로 입력하세요.';
    if (lng != null && (Number.isNaN(lng) || lng < -180 || lng > 180)) e.longitude = '경도는 -180~180 사이 숫자로 입력하세요.';
    if ((lat == null) !== (lng == null)) e[lat == null ? 'latitude' : 'longitude'] = '위도와 경도는 함께 입력하세요.';
    if (form.orgLink.trim() && !/^https?:\/\/\S+$/i.test(form.orgLink.trim()))
      e.orgLink = 'http:// 또는 https:// 로 시작하는 주소를 입력하세요.';
    return e;
  };

  const submit = async () => {
    const e = validate();
    setErrors((x) => ({ image: x.image, ...e }));
    if (Object.keys(e).length > 0 || kioskId == null || !form.kind || !form.eventCategory) return;
    const body: LotteEventRequest = {
      kioskId,
      kind: form.kind,
      eventCategory: form.eventCategory,
      title: form.title.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      timeText: orNull(form.timeText),
      place: orNull(form.place),
      description: orNull(form.description),
      latitude: toNumber(form.latitude),
      longitude: toNumber(form.longitude),
      orgName: orNull(form.orgName),
      recruitTarget: orNull(form.recruitTarget),
      price: orNull(form.price),
      isFree: form.isFree === '' ? null : form.isFree === 'true',
      inquiry: orNull(form.inquiry),
      orgLink: orNull(form.orgLink),
      removeImage: imageRemoved && !imageFile,
    };
    setApiError('');
    try {
      await saveAsync({ id: event?.id ?? null, body, image: imageFile });
      onClose();
    } catch (err) {
      setApiError(apiErrorMessage(err, LOTTE_EVENT_MESSAGES.saveFailed));
    }
  };

  const preview = kioskWhenLine({ ...form, branchName: branchName || '지점' });

  return (
    <ModalContainer onClose={isSaving ? undefined : onClose}>
      <ModalHeader title={event ? '건물 이벤트 수정' : '건물 이벤트 등록'} onClose={onClose} />
      <div className={s.body}>
        <div className={s.row}>
          <DropDownField
            label='지점'
            required
            options={branchOptions}
            value={form.branch}
            error={errors.branch}
            onChange={(e) => set('branch', e.target.value as LotteBranchCode | '')}
          />
          <DropDownField
            label='종류'
            required
            options={LOTTE_EVENT_KINDS}
            value={form.kind}
            error={errors.kind}
            onChange={(e) => set('kind', e.target.value as LotteEventKind | '')}
          />
        </div>
        <div className={s.row}>
          <DropDownField
            label='카테고리'
            required
            options={LOTTE_EVENT_CATEGORIES}
            value={form.eventCategory}
            error={errors.eventCategory}
            onChange={(e) => set('eventCategory', e.target.value as LotteEventCategory | '')}
          />
          <InputField
            label='장소'
            placeholder='예: 1F 아트리움 · B1 팝업존'
            value={form.place}
            maxLength={SHORT_MAX}
            onChange={(e) => set('place', e.target.value)}
          />
        </div>
        <InputField
          label='제목'
          required
          placeholder='예: 겨울 시즌 오픈 행사'
          value={form.title}
          maxLength={LOTTE_EVENT_TITLE_MAX}
          error={errors.title}
          onChange={(e) => set('title', e.target.value)}
        />
        <div className={s.row}>
          <InputField
            label='시작일'
            required
            type='date'
            value={form.startDate}
            error={errors.startDate}
            onChange={(e) => set('startDate', e.target.value)}
          />
          <InputField
            label='종료일'
            required
            type='date'
            value={form.endDate}
            min={form.startDate || undefined}
            error={errors.endDate}
            onChange={(e) => set('endDate', e.target.value)}
          />
        </div>
        <InputField
          label='시간 (선택)'
          placeholder='예: 18:00 · 매일 11:00, 15:00'
          value={form.timeText}
          maxLength={30}
          onChange={(e) => set('timeText', e.target.value)}
        />
        <div>
          <ImageUploadField
            label='대표 사진 (선택)'
            previewUrls={shownImage ? [shownImage] : []}
            onUpload={pickImage}
            onDelete={dropImage}
            isEdit
            maxCount={1}
            error={errors.image}
          />
          <p className={s.hint}>목록 카드와 상세 화면에 나옵니다. 한 장, 20MB 이하.</p>
        </div>
        <TextAreaField
          label='설명 (선택)'
          placeholder='상세 화면에 나가는 소개 글'
          rows={5}
          value={form.description}
          maxLength={DESCRIPTION_MAX}
          onChange={(e) => set('description', e.target.value)}
        />
        <div>
          <div className={s.row}>
            <InputField
              label='위도 (선택)'
              inputMode='decimal'
              placeholder='예: 37.5125'
              value={form.latitude}
              error={errors.latitude}
              onChange={(e) => set('latitude', e.target.value)}
            />
            <InputField
              label='경도 (선택)'
              inputMode='decimal'
              placeholder='예: 127.1025'
              value={form.longitude}
              error={errors.longitude}
              onChange={(e) => set('longitude', e.target.value)}
            />
          </div>
          <p className={s.hint}>상세 화면 지도의 표시 위치입니다. 비워 두면 지점 건물 위치가 나갑니다.</p>
        </div>
        <div className={s.row}>
          <InputField
            label='주최 (선택)'
            value={form.orgName}
            maxLength={SHORT_MAX}
            onChange={(e) => set('orgName', e.target.value)}
          />
          <InputField
            label='대상 (선택)'
            placeholder='예: 누구나'
            value={form.recruitTarget}
            maxLength={SHORT_MAX}
            onChange={(e) => set('recruitTarget', e.target.value)}
          />
        </div>
        <div className={s.row}>
          <InputField
            label='가격 (선택)'
            placeholder='예: 무료 · 성인 10,000원'
            value={form.price}
            maxLength={SHORT_MAX}
            onChange={(e) => set('price', e.target.value)}
          />
          <DropDownField
            label='무료 여부 (선택)'
            options={FREE_OPTIONS}
            value={form.isFree}
            onChange={(e) => set('isFree', e.target.value as FreeValue)}
          />
        </div>
        <div className={s.row}>
          <InputField
            label='문의 (선택)'
            placeholder='예: 1577-0001'
            value={form.inquiry}
            maxLength={SHORT_MAX}
            onChange={(e) => set('inquiry', e.target.value)}
          />
          <InputField
            label='관련 링크 (선택)'
            placeholder='https://'
            value={form.orgLink}
            error={errors.orgLink}
            onChange={(e) => set('orgLink', e.target.value)}
          />
        </div>
        <InfoField label='키오스크 목록에 나가는 모양' value={preview || '—'} />
        {apiError ? <p className={s.apiError}>{apiError}</p> : null}
      </div>
      <ModalFooter
        onCancel={onClose}
        onSubmit={submit}
        cancelText='취소'
        submitText={event ? '수정 완료' : '등록'}
        isLoading={isSaving}
      />
    </ModalContainer>
  );
}
