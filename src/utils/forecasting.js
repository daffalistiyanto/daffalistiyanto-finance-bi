import { formatRupiah } from './parser.js';

/**
 * Filter transactions by timeframe ('7D' | '1M' | '3M' | 'ALL') relative to latest transaction date.
 */
export function filterByTimeframe(transactions, timeframe = 'ALL') {
  if (!transactions || transactions.length === 0) return [];
  if (timeframe === 'ALL') return transactions;

  const maxTs = Math.max(...transactions.map((t) => t.timestamp));
  const daysMap = { '7D': 7, '1M': 30, '3M': 90 };
  const days = daysMap[timeframe] || 30;
  const cutoffTs = maxTs - days * 86400000;
  return transactions.filter((t) => t.timestamp >= cutoffTs);
}

/**
 * Aggregate transactions by daily ISO date, computing income, expense, net, and cumulative balance.
 */
export function aggregateDailySeries(allTransactions, visibleTransactions = allTransactions) {
  if (!allTransactions || allTransactions.length === 0) return [];

  // Calculate cumulative balance across ALL transactions first so starting balance is accurate
  const dailyAll = new Map();
  for (const t of allTransactions) {
    if (!dailyAll.has(t.isoDate)) {
      dailyAll.set(t.isoDate, {
        isoDate: t.isoDate,
        tanggal: t.tanggal,
        timestamp: t.timestamp,
        income: 0,
        expense: 0,
      });
    }
    const bucket = dailyAll.get(t.isoDate);
    if (t.tipe === 'Pemasukkan') bucket.income += t.nominal;
    else bucket.expense += t.nominal;
  }

  const sortedAll = Array.from(dailyAll.values()).sort((a, b) => a.timestamp - b.timestamp);
  let runningBalance = 0;
  const cumulativeLookup = new Map();

  for (const d of sortedAll) {
    const net = d.income - d.expense;
    runningBalance += net;
    cumulativeLookup.set(d.isoDate, {
      ...d,
      net,
      cumulativeBalance: runningBalance,
    });
  }

  const visibleIsoSet = new Set(visibleTransactions.map((t) => t.isoDate));
  return sortedAll
    .filter((d) => visibleIsoSet.has(d.isoDate))
    .map((d) => {
      const full = cumulativeLookup.get(d.isoDate);
      const [yyyy, mm, dd] = d.isoDate.split('-');
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const shortDate = `${parseInt(dd, 10)} ${monthNames[parseInt(mm, 10) - 1]}`;
      return {
        ...full,
        shortDate,
        fullDate: `${parseInt(dd, 10)} ${monthNames[parseInt(mm, 10) - 1]} ${yyyy}`,
      };
    });
}

/**
 * Compute core KPIs and delta percentages against the previous equivalent window.
 */
export function computeSummaryMetrics(allTransactions, filteredTransactions) {
  const sum = (arr, predicate) => arr.filter(predicate).reduce((acc, t) => acc + t.nominal, 0);

  const totalIncome = sum(filteredTransactions, (t) => t.tipe === 'Pemasukkan');
  const totalExpense = sum(filteredTransactions, (t) => t.tipe === 'Pengeluaran');
  const netBalance = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;

  // Unique active span in days
  const timestamps = filteredTransactions.map((t) => t.timestamp);
  const spanDays =
    timestamps.length > 1
      ? Math.max(1, Math.round((Math.max(...timestamps) - Math.min(...timestamps)) / 86400000) + 1)
      : Math.max(1, timestamps.length);

  const avgDailySpend = totalExpense / spanDays;
  const avgDailyIncome = totalIncome / spanDays;

  // Payment methods
  const expenseTx = filteredTransactions.filter((t) => t.tipe === 'Pengeluaran');
  const cashSpend = sum(expenseTx, (t) => t.metodeBayar.toLowerCase() === 'cash');
  const qrisSpend = sum(expenseTx, (t) => t.metodeBayar.toLowerCase() === 'qris');
  const otherSpend = Math.max(0, totalExpense - cashSpend - qrisSpend);

  const cashShare = totalExpense > 0 ? (cashSpend / totalExpense) * 100 : 0;
  const qrisShare = totalExpense > 0 ? (qrisSpend / totalExpense) * 100 : 0;

  // Period-over-period delta for Net Balance
  let netDeltaPct = 0;
  if (filteredTransactions.length >= 2) {
    const midIndex = Math.floor(filteredTransactions.length / 2);
    const firstHalf = filteredTransactions.slice(0, midIndex);
    const secondHalf = filteredTransactions.slice(midIndex);
    const firstNet =
      sum(firstHalf, (t) => t.tipe === 'Pemasukkan') - sum(firstHalf, (t) => t.tipe === 'Pengeluaran');
    const secondNet =
      sum(secondHalf, (t) => t.tipe === 'Pemasukkan') - sum(secondHalf, (t) => t.tipe === 'Pengeluaran');
    if (Math.abs(firstNet) > 0) {
      netDeltaPct = ((secondNet - firstNet) / Math.abs(firstNet)) * 100;
    } else if (secondNet !== 0) {
      netDeltaPct = secondNet > 0 ? 12.5 : -12.5;
    }
  }

  return {
    totalIncome,
    totalExpense,
    netBalance,
    savingsRate,
    spanDays,
    avgDailySpend,
    avgDailyIncome,
    cashSpend,
    qrisSpend,
    otherSpend,
    cashShare,
    qrisShare,
    netDeltaPct,
    transactionCount: filteredTransactions.length,
    allTimeNetBalance:
      sum(allTransactions, (t) => t.tipe === 'Pemasukkan') -
      sum(allTransactions, (t) => t.tipe === 'Pengeluaran'),
  };
}

/**
 * Compute dynamic BI insights from loaded transactions.
 */
export function generateSmartInsights(transactions) {
  const expenses = transactions.filter((t) => t.tipe === 'Pengeluaran');
  const incomes = transactions.filter((t) => t.tipe === 'Pemasukkan');
  const totalExpense = expenses.reduce((s, t) => s + t.nominal, 0);
  const totalIncome = incomes.reduce((s, t) => s + t.nominal, 0);

  if (expenses.length === 0) {
    return {
      headline: 'Belum ada data pengeluaran pada rentang waktu ini.',
      bullets: ['Tambahkan transaksi baru atau ubah filter rentang waktu untuk melihat analisis BI.'],
      alerts: [],
      topCategory: null,
    };
  }

  // Category breakdown
  const catMap = new Map();
  const itemMap = new Map();
  for (const t of expenses) {
    catMap.set(t.kategori, (catMap.get(t.kategori) || 0) + t.nominal);
    itemMap.set(t.keterangan, (itemMap.get(t.keterangan) || 0) + t.nominal);
  }

  const sortedCats = Array.from(catMap.entries()).sort((a, b) => b[1] - a[1]);
  const sortedItems = Array.from(itemMap.entries()).sort((a, b) => b[1] - a[1]);
  const [topCat, topCatAmt] = sortedCats[0];
  const topCatPct = totalExpense > 0 ? Math.round((topCatAmt / totalExpense) * 100) : 0;

  const topTwoItems = sortedItems.slice(0, 2).map(([name]) => name);

  // QRIS trend comparison (first half vs second half)
  const mid = Math.floor(expenses.length / 2);
  const early = expenses.slice(0, mid);
  const late = expenses.slice(mid);
  const qrisRate = (arr) =>
    arr.length > 0 ? (arr.filter((t) => t.metodeBayar.toLowerCase() === 'qris').length / arr.length) * 100 : 0;
  const earlyQris = qrisRate(early);
  const lateQris = qrisRate(late);
  const qrisDelta = Math.round(lateQris - earlyQris);

  // Daily average vs latest day
  const dailySeries = aggregateDailySeries(transactions);
  const latestDay = dailySeries[dailySeries.length - 1];
  const avgDailySpend =
    dailySeries.length > 0 ? dailySeries.reduce((s, d) => s + d.expense, 0) / dailySeries.length : 0;

  const headline = `Pengeluaran ${topCat} mendominasi ${topCatPct}% total belanja (${formatRupiah(
    topCatAmt
  )}), terutama pada ${topTwoItems.join(' & ')}.`;

  const bullets = [
    qrisDelta >= 0
      ? `Rasio transaksi QRIS naik +${qrisDelta}% pada paruh akhir periode (${Math.round(lateQris)}% transaksi).`
      : `Pembayaran tunai (Cash) masih mendominasi dengan proporsi ${Math.round(100 - lateQris)}% pada periode terbaru.`,
    `Item pengeluaran tertinggi adalah "${sortedItems[0][0]}" sebesar ${formatRupiah(sortedItems[0][1])}.`,
    totalIncome > totalExpense
      ? `Surplus arus kas terjaga positif di ${formatRupiah(totalIncome - totalExpense)} (${Math.round(
          ((totalIncome - totalExpense) / Math.max(1, totalIncome)) * 100
        )}% rasio tabungan).`
      : `Defisit terdeteksi sebesar ${formatRupiah(totalExpense - totalIncome)} — perlu penyesuaian pos ${topCat}.`,
  ];

  const alerts = [];
  if (latestDay && latestDay.expense > avgDailySpend * 1.15) {
    alerts.push({
      id: 'alert-daily-spike',
      severity: 'warning',
      title: 'Pengeluaran hari terakhir melebihi rata-rata harian!',
      detail: `${latestDay.fullDate}: ${formatRupiah(latestDay.expense)} vs rata-rata ${formatRupiah(avgDailySpend)}/hari.`,
    });
  }
  if (topCatPct >= 55) {
    alerts.push({
      id: 'alert-cat-concentration',
      severity: 'info',
      title: `Konsentrasi belanja tinggi di ${topCat}`,
      detail: `${topCatPct}% dari seluruh pengeluaran terserap di kategori ${topCat}.`,
    });
  }
  alerts.push({
    id: 'alert-qris-shift',
    severity: 'success',
    title: qrisDelta > 0 ? 'Tren cashless QRIS meningkat' : 'Dominasi transaksi Cash terpantau',
    detail: `Penggunaan QRIS kini mencapai ${Math.round(lateQris)}% dari total frekuensi belanja terbaru.`,
  });

  return {
    headline,
    bullets,
    alerts,
    topCategory: { name: topCat, amount: topCatAmt, pct: topCatPct },
  };
}

/**
 * Simple Linear Regression helper: y = slope * x + intercept
 */
function linearRegression(values) {
  const n = values.length;
  if (n === 0) return { slope: 0, intercept: 0 };
  if (n === 1) return { slope: 0, intercept: values[0] };

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;

  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }

  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

function movingAverage(values, windowSize) {
  if (values.length === 0) return 0;
  const slice = values.slice(-Math.min(windowSize, values.length));
  return slice.reduce((a, b) => a + b, 0) / slice.length;
}

/**
 * Statistical Forecasting Engine:
 * Combines 7-day & 14-day Moving Averages + damped Linear Regression trendline,
 * plus interactive What-If habit reduction modifiers.
 */
export function buildForecast({
  transactions,
  horizonDays = 30,
  habitAdjustments = {},
}) {
  const daily = aggregateDailySeries(transactions);
  if (daily.length === 0) {
    return {
      series: [],
      projectedIncome: 0,
      projectedExpense: 0,
      projectedEndBalance: 0,
      baselineDailyExpense: 0,
      adjustedDailyExpense: 0,
      monthlySavingsGain: 0,
    };
  }

  // Compute daily reduction from what-if sliders
  // habitAdjustments: { [keyword]: reductionPct (0..100) }
  const expenseTx = transactions.filter((t) => t.tipe === 'Pengeluaran');
  const totalDaysSpan = Math.max(
    1,
    Math.round((daily[daily.length - 1].timestamp - daily[0].timestamp) / 86400000) + 1
  );

  let dailyHabitSavings = 0;
  Object.entries(habitAdjustments).forEach(([keyword, pct]) => {
    if (!pct || pct <= 0) return;
    const matchedTotal = expenseTx
      .filter((t) => t.keterangan.toLowerCase().includes(keyword.toLowerCase()) || t.kategori.toLowerCase().includes(keyword.toLowerCase()))
      .reduce((acc, t) => acc + t.nominal, 0);
    dailyHabitSavings += (matchedTotal / totalDaysSpan) * (pct / 100);
  });

  const incomeVals = daily.map((d) => d.income);
  const expenseVals = daily.map((d) => d.expense);

  const ma7Inc = movingAverage(incomeVals, 7);
  const ma14Inc = movingAverage(incomeVals, 14);
  const regInc = linearRegression(incomeVals);

  const ma7Exp = movingAverage(expenseVals, 7);
  const ma14Exp = movingAverage(expenseVals, 14);
  const regExp = linearRegression(expenseVals);

  // Average active-day spend normalized by calendar span
  const avgCalendarIncome = incomeVals.reduce((a, b) => a + b, 0) / totalDaysSpan;
  const avgCalendarExpense = expenseVals.reduce((a, b) => a + b, 0) / totalDaysSpan;

  const baseDailyIncome = Math.max(0, 0.5 * avgCalendarIncome + 0.3 * ma14Inc + 0.2 * ma7Inc);
  const baseDailyExpense = Math.max(0, 0.5 * avgCalendarExpense + 0.3 * ma14Exp + 0.2 * ma7Exp);

  const lastBalance = daily[daily.length - 1].cumulativeBalance;
  const lastTs = daily[daily.length - 1].timestamp;

  // Historical points (last 21 days for clean visual continuity)
  const historyTail = daily.slice(-21).map((d) => ({
    label: d.shortDate,
    fullDate: d.fullDate,
    actualExpense: d.expense,
    actualIncome: d.income,
    actualBalance: d.cumulativeBalance,
    forecastExpense: null,
    whatIfExpense: null,
    forecastBalance: null,
    whatIfBalance: null,
    isForecast: false,
  }));

  // Connect bridge at last historical point
  if (historyTail.length > 0) {
    const last = historyTail[historyTail.length - 1];
    last.forecastExpense = last.actualExpense;
    last.whatIfExpense = last.actualExpense;
    last.forecastBalance = last.actualBalance;
    last.whatIfBalance = last.actualBalance;
  }

  let runningBaseBalance = lastBalance;
  let runningWhatIfBalance = lastBalance;
  let projectedIncome = 0;
  let projectedExpense = 0;
  let projectedWhatIfExpense = 0;

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const forecastPoints = [];

  for (let i = 1; i <= horizonDays; i++) {
    const ts = lastTs + i * 86400000;
    const dt = new Date(ts);
    const label = `${dt.getDate()} ${monthNames[dt.getMonth()]}`;
    const fullDate = `${dt.getDate()} ${monthNames[dt.getMonth()]} ${dt.getFullYear()}`;

    // Damped trend contribution so long 90-day forecasts stay realistic
    const damping = Math.min(1, 14 / (14 + i));
    const dayIncome = Math.max(0, Math.round(baseDailyIncome + regInc.slope * i * 0.12 * damping));
    const dayExpense = Math.max(0, Math.round(baseDailyExpense + regExp.slope * i * 0.15 * damping));
    const dayWhatIfExpense = Math.max(0, Math.round(dayExpense - dailyHabitSavings));

    runningBaseBalance += dayIncome - dayExpense;
    runningWhatIfBalance += dayIncome - dayWhatIfExpense;

    projectedIncome += dayIncome;
    projectedExpense += dayExpense;
    projectedWhatIfExpense += dayWhatIfExpense;

    forecastPoints.push({
      label,
      fullDate,
      actualExpense: null,
      actualIncome: null,
      actualBalance: null,
      forecastExpense: dayExpense,
      whatIfExpense: dayWhatIfExpense,
      forecastBalance: Math.round(runningBaseBalance),
      whatIfBalance: Math.round(runningWhatIfBalance),
      isForecast: true,
    });
  }

  return {
    series: [...historyTail, ...forecastPoints],
    projectedIncome: Math.round(projectedIncome),
    projectedExpense: Math.round(projectedExpense),
    projectedWhatIfExpense: Math.round(projectedWhatIfExpense),
    projectedEndBalance: Math.round(runningBaseBalance),
    projectedWhatIfBalance: Math.round(runningWhatIfBalance),
    baselineDailyExpense: Math.round(baseDailyExpense),
    adjustedDailyExpense: Math.max(0, Math.round(baseDailyExpense - dailyHabitSavings)),
    dailyHabitSavings: Math.round(dailyHabitSavings),
    monthlySavingsGain: Math.round(dailyHabitSavings * 30),
  };
}
