import type { CashBalanceOpening, FinancialTransaction, FundType } from './types';

export const ALL_FUNDS: FundType[] = ['Operasional', 'Zakat', 'Wakaf', 'Sosial', 'Amanah'];

export interface FundSummary {
  fund: FundType;
  openingBalance: number;
  totalIncome: number;
  totalExpense: number;
  endingBalance: number;
  pendingCount: number;
}

export interface OverallFinancialSummary {
  openingBalance: number;
  totalIncome: number;
  totalExpense: number;
  endingBalance: number;
  byFund: FundSummary[];
  verifiedCount: number;
  pendingCount: number;
}

export function formatRupiah(amount: number): string {
  const isNeg = amount < 0;
  const abs = Math.round(Math.abs(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNeg ? '-Rp ' : 'Rp '}${formatted}`;
}

export function computeFinancialSummary(
  transactions: FinancialTransaction[],
  openingBalances: CashBalanceOpening[],
  options?: { includeUnverified?: boolean; startDate?: string; endDate?: string }
): OverallFinancialSummary {
  const includeUnverified = options?.includeUnverified ?? true;
  const filtered = transactions.filter((t) => {
    if (t.status === 'Ditolak') return false;
    if (!includeUnverified && t.status !== 'Terverifikasi') return false;
    if (options?.startDate && t.date < options.startDate) return false;
    if (options?.endDate && t.date > options.endDate) return false;
    return true;
  });

  const byFund: FundSummary[] = ALL_FUNDS.map((fund) => {
    const opening = openingBalances.find((o) => o.fund === fund)?.openingAmount ?? 0;
    const fundTx = filtered.filter((t) => t.fund === fund);
    const totalIncome = fundTx
      .filter((t) => t.kind === 'income')
      .reduce((acc, cur) => acc + cur.amount, 0);
    const totalExpense = fundTx
      .filter((t) => t.kind === 'expense')
      .reduce((acc, cur) => acc + cur.amount, 0);
    const pendingCount = fundTx.filter((t) => t.status === 'Menunggu').length;
    return {
      fund,
      openingBalance: opening,
      totalIncome,
      totalExpense,
      endingBalance: opening + totalIncome - totalExpense,
      pendingCount,
    };
  });

  const openingBalance = byFund.reduce((a, b) => a + b.openingBalance, 0);
  const totalIncome = byFund.reduce((a, b) => a + b.totalIncome, 0);
  const totalExpense = byFund.reduce((a, b) => a + b.totalExpense, 0);
  const endingBalance = openingBalance + totalIncome - totalExpense;
  const verifiedCount = filtered.filter((t) => t.status === 'Terverifikasi').length;
  const pendingCount = filtered.filter((t) => t.status === 'Menunggu').length;

  return {
    openingBalance,
    totalIncome,
    totalExpense,
    endingBalance,
    byFund,
    verifiedCount,
    pendingCount,
  };
}

export function buildMonthlyCashflowSeries(
  transactions: FinancialTransaction[],
  year: number
): { labels: string[]; income: number[]; expense: number[] } {
  const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const income = new Array(12).fill(0);
  const expense = new Array(12).fill(0);

  for (const t of transactions) {
    if (t.status === 'Ditolak') continue;
    const [yStr, mStr] = t.date.split('-');
    const y = Number(yStr);
    const m = Number(mStr);
    if (y === year && m >= 1 && m <= 12) {
      if (t.kind === 'income') income[m - 1] += t.amount;
      else expense[m - 1] += t.amount;
    }
  }
  return { labels, income, expense };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  // Guard against spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function transactionsToCsv(transactions: FinancialTransaction[]): string {
  const headers = [
    'ID',
    'Jenis',
    'Tanggal',
    'Kategori',
    'Jenis Dana',
    'Keterangan',
    'Nominal (IDR)',
    'Pencatat',
    'Bukti',
    'Status Verifikasi',
    'Diverifikasi Oleh',
  ];
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const t of transactions) {
    lines.push(
      [
        t.id,
        t.kind === 'income' ? 'Pemasukan' : 'Pengeluaran',
        t.date,
        t.category,
        t.fund,
        t.description,
        t.amount,
        t.recordedBy,
        t.receiptRef || '-',
        t.status,
        t.verifiedBy || '-',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\r\n');
}
