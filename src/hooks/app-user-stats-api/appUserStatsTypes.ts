/** GET /admin/stats/app-users/summary — 날짜는 KST. appleMembers + googleMembers = currentMembers. */
export type AppUserSummary = {
  currentMembers: number;
  totalSignups: number;
  totalWithdrawals: number;
  todaySignups: number;
  yesterdaySignups: number;
  monthlySignups: number;
  lastMonthSignups: number;
  appleMembers: number;
  googleMembers: number;
};

/** 일별(date=yyyy-MM-dd)·월별(date=yyyy-MM) 한 행. members 는 그날(그달) 끝의 누적 회원 수. */
export type AppUserTrendRow = {
  date: string;
  signups: number;
  withdrawals: number;
  members: number;
};

export type AppUserTrendPage = {
  content: AppUserTrendRow[];
  totalElements: number;
  totalPages: number;
  pageNum: number;
  pageSize: number;
  last: boolean;
};

export type ApiEnvelope<T> = { success: boolean; code: number; message: string; data: T };
