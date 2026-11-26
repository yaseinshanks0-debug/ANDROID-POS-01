/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState, useEffect } from 'react';
import { useCashLedger } from '../../context/CashLedgerContext';
import { usePOS } from '../../context/POSContext';
import { LEDGER_ACCOUNTS } from '../../lib/cash-ledger';
import {
  buildCashStatement,
  buildCapitalReport,
  buildFxDifference,
  buildPerformanceReport,
} from '../../lib/cash-ledger-reports';
import { getTranslation } from '../../lib/translations';
import {
  formatCurrency,
  computeStoreReportAnalytics,
  computeExchangeRateFluctuationSummary,
  PerformanceBadgeLevel,
} from '../../lib/pos-calculations';
import { SalesRateValuationMode } from '../../lib/types';
import { AppCard } from '../ui/AppCard';
import { TactileButton } from '../ui/TactileButton';
import { BusinessIntelligenceDashboard } from '../analytics/BusinessIntelligenceDashboard';
import {
  buildUnavailableProductsKnowledgeBase,
  searchUnavailableProductsKnowledgeBase,
} from '../../analytics/unmet-demand.validation';
import { triggerUniversalFileDownload } from '../../lib/native-file-download';
import { buildReportDataFreshness } from '../../lib/report-data-freshness';
import {
  listQbposReports,
  type QbposReportDefinition,
} from '../../lib/qbpos-report-definitions';
import {
  BarChart3,
  Download,
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingBag,
  CreditCard,
  Banknote,
  QrCode,
  Award,
  ShieldCheck,
  PackageCheck,
  AlertTriangle,
  Coins,
  ArrowRightLeft,
  Check,
  Activity,
  Layers,
  Sparkles,
  Database,
  Clock,
  Search,
  PackageX,
  Plus,
} from 'lucide-react';

/** Safe/bank and today-rate capital outputs are SDG-denominated builder figures. */
const LEDGER_REPORT_CURRENCY = 'SDG';

/** All recorded movements are in scope; the builders apply the date filter. */
const LEDGER_STATEMENT_PERIOD = {
  FROM_ISO: '',
  TO_ISO: '9999-12-31T23:59:59.999Z',
} as const;

interface StatementAmountRowProps {
  label: string;
  value: string;
  valueClassName?: string;
}

const StatementAmountRow: React.FC<StatementAmountRowProps> = ({
  label,
  value,
  valueClassName = 'text-neutral-100',
}) => (
  <div className="flex items-center justify-between gap-3 py-1.5 border-b border-neutral-800/70 last:border-b-0">
    <span className="text-[11px] font-semibold text-neutral-400">{label}</span>
    <span dir="ltr" className={`font-mono text-xs font-bold tabular-nums ${valueClassName}`}>
      {value}
    </span>
  </div>
);

export const ReportsView: React.FC = () => {
  const {
    transactions,
    products,
    stockMovements,
    settings,
    updateSettings,
    currencies,
    exchangeRates,
    exchangeRateHistory,
    updateExchangeRate,
    unmetDemandRequests,
    openUnmetDemandModal,
  } = usePOS();
  const { movements: ledgerMovements } = useCashLedger();
  const t = getTranslation(settings.language);
  const isAr = settings.language === 'ar';

  const [reportViewMode, setReportViewMode] = useState<'bi_suite' | 'classic_reports'>('bi_suite');
  const [unavailableReportSearch, setUnavailableReportSearch] = useState<string>('');
  const [valuationMode, setValuationMode] = useState<SalesRateValuationMode>('indexed');
  const [anchorCurrency, setAnchorCurrency] = useState<string>('USD');
  const [selectedRateChartCurrency, setSelectedRateChartCurrency] = useState<string>('USD');
  const [rateInputDraft, setRateInputDraft] = useState<string>(() =>
    String(exchangeRates['USD'] || 2700)
  );
  const [rateFeedback, setRateFeedback] = useState<string | null>(null);
  const [selectedQbposReport, setSelectedQbposReport] = useState<string | null>(null);

  const qbposReports = useMemo(() => listQbposReports(), []);
  const activeQbposReport = qbposReports.find(
    (report) => report.schema === selectedQbposReport
  ) as QbposReportDefinition | undefined;

  const unavailableProductsKnowledgeBase = useMemo(
    () =>
      buildUnavailableProductsKnowledgeBase(
        unmetDemandRequests || [],
        products || []
      ).filter((item) => item.inquiryCount > 0),
    [unmetDemandRequests, products]
  );

  const filteredUnavailableReportItems = useMemo(
    () =>
      searchUnavailableProductsKnowledgeBase(
        unavailableProductsKnowledgeBase,
        unavailableReportSearch,
        { onlyUnregisteredOrPreviouslyAsked: true, limit: 25 }
      ),
    [unavailableProductsKnowledgeBase, unavailableReportSearch]
  );

  const activeCurrencyCodes = useMemo(() => {
    const list =
      currencies && currencies.length > 0
        ? currencies.filter((c) => c.isActive !== false).map((c) => c.code.toUpperCase())
        : ['SDG', 'USD', 'SAR', 'AED', 'EUR', 'GBP'];
    return Array.from(new Set(['SDG', ...list]));
  }, [currencies]);

  const foreignCurrencyCodes = useMemo(() => {
    const list = activeCurrencyCodes.filter((c) => c !== 'SDG');
    return list.length > 0 ? list : ['USD', 'SAR', 'AED', 'EUR', 'GBP'];
  }, [activeCurrencyCodes]);

  useEffect(() => {
    if (exchangeRates[selectedRateChartCurrency]) {
      setRateInputDraft(String(exchangeRates[selectedRateChartCurrency]));
    }
  }, [selectedRateChartCurrency, exchangeRates]);

  // Compute full store report analytics converted into settings.currency
  const analytics = useMemo(() => {
    return computeStoreReportAnalytics(
      transactions,
      products,
      stockMovements,
      settings.currency,
      exchangeRates,
      valuationMode,
      anchorCurrency
    );
  }, [
    transactions,
    products,
    stockMovements,
    settings.currency,
    exchangeRates,
    valuationMode,
    anchorCurrency,
  ]);

  const freshness = useMemo(
    () => buildReportDataFreshness({ products, transactions, stockMovements }),
    [products, transactions, stockMovements]
  );

  // Compute exchange rate fluctuation badges & history series
  const rateFluctuations = useMemo(() => {
    return computeExchangeRateFluctuationSummary(exchangeRates, exchangeRateHistory);
  }, [exchangeRates, exchangeRateHistory]);

  const activeFluctuationItem = useMemo(() => {
    return (
      rateFluctuations.find((f) => f.currency === selectedRateChartCurrency) ||
      rateFluctuations[0]
    );
  }, [rateFluctuations, selectedRateChartCurrency]);

  const handleQuickRateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(rateInputDraft);
    if (!Number.isFinite(parsed) || parsed <= 0) return;

    const saved = await updateExchangeRate({
      sourceCurrency: selectedRateChartCurrency,
      targetCurrency: 'SDG',
      rate: parsed,
    });
    const adjustedCount = saved.adjustedSdgProductsCount || 0;
    setRateFeedback(
      adjustedCount > 0
        ? isAr
          ? `تم تحديث سعر ${selectedRateChartCurrency} إلى ${parsed} ج.س وتعديل ${adjustedCount} منتج بالجنيه وجميع الشارتات`
          : `Updated ${selectedRateChartCurrency} to ${parsed} SDG (${adjustedCount} SDG products updated) & refreshed charts`
        : isAr
        ? `تم تحديث سعر ${selectedRateChartCurrency} إلى ${parsed} ج.س وتحديث جميع الشارتات`
        : `Updated ${selectedRateChartCurrency} to ${parsed} SDG & refreshed charts`
    );
    setTimeout(() => setRateFeedback(null), 3500);
  };

  // Helper to style performance badges
  const getBadgeStyle = (level: PerformanceBadgeLevel) => {
    if (level === 'excellent') {
      return {
        bg: 'bg-emerald-950/70 border-emerald-700/60 text-emerald-300',
        bar: 'bg-emerald-500',
        label: isAr ? 'أداء ممتاز' : 'Excellent',
      };
    }
    if (level === 'good') {
      return {
        bg: 'bg-amber-950/70 border-amber-700/60 text-amber-300',
        bar: 'bg-amber-500',
        label: isAr ? 'أداء جيد' : 'Good',
      };
    }
    return {
      bg: 'bg-rose-950/70 border-rose-700/60 text-rose-300',
      bar: 'bg-rose-500',
      label: isAr ? 'يحتاج متابعة' : 'Needs Attention',
    };
  };

  // Export Sales to CSV
  const exportSalesCsv = () => {
    const headers = [
      'Transaction ID',
      'Date',
      'Customer',
      'Payment Method',
      'Fulfillment Status',
      'Items Count',
      `Grand Total (${settings.currency})`,
      'Status',
    ];
    const rows = transactions.map((tx) => [
      tx.id,
      new Date(tx.timestamp).toISOString(),
      `"${tx.customerName || 'Walk-in'}"`,
      tx.paymentMethod,
      tx.fulfillmentStatus || 'received',
      tx.items.reduce((acc, i) => acc + i.quantity, 0),
      tx.grandTotal.toFixed(2),
      tx.status,
    ]);

    const csvBody =
      '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    triggerUniversalFileDownload(
      csvBody,
      `dqnamo_pos_sales_${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8'
    );
  };

  // Export Inventory to CSV
  const exportInventoryCsv = () => {
    const headers = [
      'SKU',
      'Name',
      'Category',
      'Barcode',
      'Cost Price',
      'Selling Price',
      'Stock Qty',
      'Asset Value',
    ];
    const rows = products.map((p) => [
      p.sku,
      `"${p.name}"`,
      `"${p.category}"`,
      p.barcode,
      p.costPrice.toFixed(2),
      p.sellingPrice.toFixed(2),
      p.stock,
      (p.costPrice * p.stock).toFixed(2),
    ]);

    const csvBody =
      '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    triggerUniversalFileDownload(
      csvBody,
      `dqnamo_pos_inventory_${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8'
    );
  };

  // Store Financial Bar Chart Data
  const storeChartBars = useMemo(() => {
    const maxVal = Math.max(
      1,
      analytics.grossSales,
      analytics.collectedSales,
      analytics.netGrossProfit,
      analytics.estimatedCost,
      analytics.outstandingDebt
    );
    return [
      {
        id: 'gross',
        label: isAr ? 'إجمالي المبيعات' : 'Gross Sales',
        value: analytics.grossSales,
        pct: Math.round((analytics.grossSales / maxVal) * 100),
        color: 'bg-emerald-500',
        textColor: 'text-emerald-400',
      },
      {
        id: 'collected',
        label: isAr ? 'المبالغ المحصلة' : 'Collected Revenue',
        value: analytics.collectedSales,
        pct: Math.round((analytics.collectedSales / maxVal) * 100),
        color: 'bg-amber-500',
        textColor: 'text-amber-400',
      },
      {
        id: 'profit',
        label: isAr ? 'صافي الربح التقديري' : 'Net Gross Profit',
        value: analytics.netGrossProfit,
        pct: Math.round((analytics.netGrossProfit / maxVal) * 100),
        color: 'bg-cyan-500',
        textColor: 'text-cyan-400',
      },
      {
        id: 'cogs',
        label: isAr ? 'تكلفة البضاعة' : 'Cost of Goods (COGS)',
        value: analytics.estimatedCost,
        pct: Math.round((analytics.estimatedCost / maxVal) * 100),
        color: 'bg-purple-500',
        textColor: 'text-purple-400',
      },
      {
        id: 'debt',
        label: isAr ? 'الديون المتبقية' : 'Outstanding Debt',
        value: analytics.outstandingDebt,
        pct: Math.round((analytics.outstandingDebt / maxVal) * 100),
        color: 'bg-rose-500',
        textColor: 'text-rose-400',
      },
    ];
  }, [analytics, isAr]);

  const maxProductUnits = useMemo(() => {
    return Math.max(1, ...analytics.productReports.map((p) => p.unitsSold));
  }, [analytics.productReports]);

  // exchangeRates['USD'] is SDG per 1 USD. An absent/invalid rate disables the
  // FX line entirely; no zero is invented and no historical sale is revalued.
  const rawClosingRate = exchangeRates['USD'];
  const closingRate =
    typeof rawClosingRate === 'number' &&
    Number.isFinite(rawClosingRate) &&
    rawClosingRate > 0
      ? rawClosingRate
      : undefined;

  const ledgerReports = useMemo(() => {
    return {
      safeStatement: buildCashStatement(
        ledgerMovements,
        LEDGER_ACCOUNTS.SAFE,
        LEDGER_STATEMENT_PERIOD.FROM_ISO,
        LEDGER_STATEMENT_PERIOD.TO_ISO
      ),
      bankStatement: buildCashStatement(
        ledgerMovements,
        LEDGER_ACCOUNTS.BANK,
        LEDGER_STATEMENT_PERIOD.FROM_ISO,
        LEDGER_STATEMENT_PERIOD.TO_ISO
      ),
      performance: buildPerformanceReport(ledgerMovements, closingRate),
      fxDifferenceUsd:
        closingRate === undefined
          ? null
          : buildFxDifference(ledgerMovements, closingRate),
      capital: buildCapitalReport(ledgerMovements, closingRate ?? 0),
    };
  }, [ledgerMovements, closingRate]);

  const baseCurrencyAmount = (amount: number): string =>
    formatCurrency(amount, LEDGER_REPORT_CURRENCY, settings.language);
  const usdAmount = (amount: number): string =>
    formatCurrency(amount, 'USD', settings.language);

  return (
    <div className="flex-1 max-w-[1600px] mx-auto w-full p-3 sm:p-4 md:p-6 space-y-5 pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            {t.analyticsAndReports}
          </h2>
          <span className="text-xs text-neutral-400">
            {isAr
              ? 'شارات أداء المتجر، شارت مبيعات كل منتج حسب العملة، ومؤشرات تغير أسعار الصرف'
              : 'Store performance badges, per-product multi-currency sales charts & exchange rate fluctuation indicators'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl p-1 bg-neutral-900 border border-neutral-800">
            <button
              type="button"
              onClick={() => setReportViewMode('bi_suite')}
              data-testid="reports-mode-bi-suite"
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                reportViewMode === 'bi_suite'
                  ? 'bg-amber-500 text-neutral-950 shadow-sm'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isAr
                ? 'ذكاء الأعمال والتنبؤ الإحصائي (BI Suite)'
                : 'BI & Predictive Analytics Suite'}
            </button>
            <button
              type="button"
              onClick={() => setReportViewMode('classic_reports')}
              data-testid="reports-mode-classic"
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                reportViewMode === 'classic_reports'
                  ? 'bg-emerald-500 text-neutral-950 shadow-sm'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              {isAr
                ? 'تقارير العملات وأسعار الصرف'
                : 'Multi-Currency & FX Reports'}
            </button>
          </div>

          <TactileButton
            variant="secondary"
            size="sm"
            onClick={exportSalesCsv}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            {t.exportCsv}
          </TactileButton>

          <TactileButton
            variant="secondary"
            size="sm"
            onClick={exportInventoryCsv}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            {t.exportInventoryCsv}
          </TactileButton>
        </div>
      </div>

      {/* Unavailable Products Knowledge Base & Decision Support Report (قاعدة المنتجات غير المتوفرة وتوصيات اتخاذ القرار) */}
      <AppCard
        data-testid="reports-unavailable-products-decision-section"
        className="p-4 sm:p-5 border-amber-500/35 bg-neutral-900/95 space-y-4 shadow-lg"
      >
        {/* Header & Search/Action Controls */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-neutral-800/90">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-400 flex items-center justify-center shrink-0 shadow-inner">
              <Database className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                  {isAr
                    ? 'تقرير قاعدة المنتجات غير المتوفرة ودعم اتخاذ القرار'
                    : 'Unavailable Products Knowledge Base & Decision Support'}
                </h3>
                <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-xs font-extrabold">
                  {isAr
                    ? `${unavailableProductsKnowledgeBase.length} صنف`
                    : `${unavailableProductsKnowledgeBase.length} items`}
                </span>
                {unavailableProductsKnowledgeBase.some((i) => i.inquiryCount >= 2) && (
                  <span className="px-2.5 py-0.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 font-mono text-xs font-extrabold">
                    {isAr
                      ? `${unavailableProductsKnowledgeBase.filter((i) => i.inquiryCount >= 2).length} متكرر الطلب`
                      : `${unavailableProductsKnowledgeBase.filter((i) => i.inquiryCount >= 2).length} repeated`}
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-400 leading-relaxed">
                {isAr
                  ? 'يتتبع المنتجات التي سأل عنها الزبائن ولم تكن متوفرة، مع عدد مرات السؤال وأوقات الطلب المختلفة لمساعدتك في قرار التوريد.'
                  : 'Tracks customer inquiries for unavailable items across distinct timestamps to guide purchasing decisions.'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <div className="relative flex-1 sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 w-4 h-4 text-amber-400" />
              <input
                type="text"
                value={unavailableReportSearch}
                onChange={(e) => setUnavailableReportSearch(e.target.value)}
                data-testid="reports-unavailable-search-input"
                placeholder={
                  isAr
                    ? 'ابحث بأي كلمة أو حرف (مثال: كريم باريس)...'
                    : 'Search by any word or character...'
                }
                className="w-full h-10 rounded-xl bg-neutral-950 border border-neutral-700/90 ps-10 pe-3 text-xs text-white placeholder-neutral-500 focus:border-amber-500 focus:outline-none transition-colors"
              />
            </div>

            <button
              type="button"
              data-testid="reports-open-unmet-modal-btn"
              onClick={() =>
                openUnmetDemandModal({
                  isRegisteredProduct: false,
                  unavailabilityReason: 'NOT_STOCKED',
                  sourceScreen: 'analytics',
                })
              }
              className="h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-md transition cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{isAr ? 'تسجيل منتج غير متوفر' : 'Record Unavailable Product'}</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip for Quick Visual Alignment */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-2xl bg-neutral-950/90 border border-neutral-800/90 flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold text-neutral-400 block">
                {isAr ? 'إجمالي الأصناف المسجلة بالقاعدة' : 'Total Logged Unavailable Items'}
              </span>
              <span className="text-lg sm:text-xl font-mono font-extrabold text-white tabular-nums mt-0.5 block">
                {unavailableProductsKnowledgeBase.length}
              </span>
            </div>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-neutral-950/90 border border-neutral-800/90 flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold text-neutral-400 block">
                {isAr ? 'منتجات متكررة الطلب (أولوية توفير)' : 'Repeated Demand (High Priority)'}
              </span>
              <span className="text-lg sm:text-xl font-mono font-extrabold text-rose-400 tabular-nums mt-0.5 block">
                {unavailableProductsKnowledgeBase.filter((i) => i.inquiryCount >= 2).length}
              </span>
            </div>
            <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-neutral-950/90 border border-neutral-800/90 flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold text-neutral-400 block">
                {isAr ? 'إجمالي الوحدات المطلوبة من العملاء' : 'Total Requested Customer Units'}
              </span>
              <span className="text-lg sm:text-xl font-mono font-extrabold text-emerald-400 tabular-nums mt-0.5 block">
                {unavailableProductsKnowledgeBase.reduce(
                  (acc, item) => acc + item.totalRequestedBaseUnits,
                  0
                )}
              </span>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
        </div>

        <div
          data-testid="reports-unavailable-products-list"
          className="space-y-3"
        >
          {filteredUnavailableReportItems.length > 0 ? (
            <>
              {/* Mobile & Tablet Cards View (< md) for clean alignment without horizontal squishing */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {filteredUnavailableReportItems.map((item) => {
                  const isRepeated = item.inquiryCount >= 2;
                  const isCritical = item.inquiryCount >= 3 || item.totalRequestedBaseUnits >= 5;
                  const recommendationText = isAr
                    ? isCritical
                      ? `أولوية قصوى (${item.inquiryCount} مرات): توفير وإدراج فوري (${item.totalRequestedBaseUnits} وحدة)`
                      : isRepeated
                      ? `طلب متكرر (${item.inquiryCount} مرات): تواصل مع المورد لتوفيره`
                      : `سؤال أولي (${item.totalRequestedBaseUnits} وحدة): متابعة تكرار الطلب`
                    : isCritical
                    ? `Critical (${item.inquiryCount}x): Source & stock now (${item.totalRequestedBaseUnits} units)`
                    : isRepeated
                    ? `Repeated (${item.inquiryCount}x): Contact supplier to stock`
                    : `Initial (${item.totalRequestedBaseUnits} units): Monitor repeat demand`;

                  return (
                    <div
                      key={item.key}
                      className="p-3.5 rounded-2xl bg-neutral-950/90 border border-neutral-800 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-white text-sm">{item.productName}</div>
                          <div className="text-[11px] text-neutral-400 flex flex-wrap items-center gap-1.5 mt-1">
                            <span className="px-2 py-0.5 rounded-md bg-neutral-800 text-neutral-300">
                              {item.category}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md font-semibold ${
                                item.isRegisteredProduct
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-violet-500/20 text-violet-300'
                              }`}
                            >
                              {item.isRegisteredProduct
                                ? isAr
                                  ? 'مسجل (نافد)'
                                  : 'Registered (OOS)'
                                : isAr
                                ? 'غير مسجل بالمتجر'
                                : 'Unregistered'}
                            </span>
                          </div>
                        </div>

                        <div className="text-end shrink-0">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono font-extrabold text-xs border ${
                              isCritical
                                ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                                : isRepeated
                                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                                : 'bg-neutral-800 border-neutral-700 text-neutral-200'
                            }`}
                          >
                            {isAr ? `${item.inquiryCount} مرات` : `${item.inquiryCount}x`}
                          </span>
                          <div className="text-xs font-mono font-bold text-amber-400 mt-1">
                            {item.totalRequestedBaseUnits} {isAr ? 'وحدة' : 'units'}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.inquiryTimestamps.slice(0, 4).map((ts, idx) => (
                          <span
                            key={`${ts}-${idx}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-900 border border-neutral-800 font-mono text-[10px] text-neutral-300"
                          >
                            <Clock className="w-2.5 h-2.5 text-amber-400" />
                            {new Date(ts).toLocaleString(isAr ? 'ar-SD' : 'en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        ))}
                      </div>

                      <div
                        className="p-2.5 rounded-xl bg-neutral-900/90 border border-neutral-800/80 text-xs leading-snug"
                        title={recommendationText}
                      >
                        <span
                          className={`font-semibold line-clamp-2 block ${
                            isCritical
                              ? 'text-rose-300'
                              : isRepeated
                              ? 'text-amber-300'
                              : 'text-neutral-300'
                          }`}
                        >
                          {recommendationText}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          openUnmetDemandModal({
                            productId: item.productId,
                            isRegisteredProduct: item.isRegisteredProduct,
                            productNameSnapshot: item.productName,
                            productNameArSnapshot: item.productNameAr,
                            barcode: item.barcode,
                            categorySnapshot: item.category,
                            unavailabilityReason: item.unavailabilityReason,
                            sourceScreen: 'analytics',
                          })
                        }
                        className="w-full py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-neutral-950 border border-amber-500/40 font-bold text-xs transition text-center"
                      >
                        {isAr ? '+ تسجيل سؤال جديد لنفس المنتج' : '+ Log Repeat Inquiry'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table View (md+) */}
              <div className="hidden md:block overflow-x-auto rounded-2xl border border-neutral-800/90 bg-neutral-950/60">
                <table className="w-full text-xs text-start border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-800 bg-neutral-950 text-neutral-400 text-[11px]">
                      <th className="py-3 px-3.5 text-start font-bold">
                        {isAr ? 'المنتج غير المتوفر' : 'Unavailable Product'}
                      </th>
                      <th className="py-3 px-3 text-start font-bold whitespace-nowrap">
                        {isAr ? 'عدد مرات السؤال' : 'Times Asked'}
                      </th>
                      <th className="py-3 px-3 text-start font-bold whitespace-nowrap">
                        {isAr ? 'إجمالي الكمية' : 'Total Qty'}
                      </th>
                      <th className="py-3 px-3 text-start font-bold">
                        {isAr
                          ? 'أوقات وتواريخ السؤال المختلفة (الأزمنة)'
                          : 'Distinct Inquiry Timestamps'}
                      </th>
                      <th className="py-3 px-3 text-start font-bold">
                        {isAr ? 'توصية اتخاذ القرار' : 'Decision Support Recommendation'}
                      </th>
                      <th className="py-3 px-3.5 text-end font-bold whitespace-nowrap">
                        {isAr ? 'إجراء سريع' : 'Quick Action'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/70">
                    {filteredUnavailableReportItems.map((item) => {
                      const isRepeated = item.inquiryCount >= 2;
                      const isCritical = item.inquiryCount >= 3 || item.totalRequestedBaseUnits >= 5;
                      const recommendationText = isAr
                        ? isCritical
                          ? `أولوية قصوى (${item.inquiryCount} مرات): توفير وإدراج فوري (${item.totalRequestedBaseUnits} وحدة)`
                          : isRepeated
                          ? `طلب متكرر (${item.inquiryCount} مرات): تواصل مع المورد لتوفيره`
                          : `سؤال أولي (${item.totalRequestedBaseUnits} وحدة): متابعة تكرار الطلب`
                        : isCritical
                        ? `Critical (${item.inquiryCount}x): Source & stock now (${item.totalRequestedBaseUnits} units)`
                        : isRepeated
                        ? `Repeated (${item.inquiryCount}x): Contact supplier to stock`
                        : `Initial (${item.totalRequestedBaseUnits} units): Monitor repeat demand`;

                      return (
                        <tr
                          key={item.key}
                          data-testid={`report-unavailable-row-${item.key}`}
                          className="hover:bg-neutral-800/40 transition align-middle"
                        >
                          <td className="py-3 px-3.5 align-middle">
                            <div className="font-bold text-white text-xs sm:text-sm">
                              {item.productName}
                            </div>
                            <div className="text-[10px] text-neutral-400 flex flex-wrap items-center gap-1.5 mt-1">
                              <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300">
                                {item.category}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded font-semibold ${
                                  item.isRegisteredProduct
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-violet-500/20 text-violet-300'
                                }`}
                              >
                                {item.isRegisteredProduct
                                  ? isAr
                                    ? 'مسجل (نافد)'
                                    : 'Registered (OOS)'
                                  : isAr
                                  ? 'غير مسجل بالمتجر'
                                  : 'Unregistered'}
                              </span>
                            </div>
                          </td>

                          <td className="py-3 px-3 align-middle whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono font-extrabold text-xs border ${
                                isCritical
                                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                                  : isRepeated
                                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                                  : 'bg-neutral-800 border-neutral-700 text-neutral-200'
                              }`}
                            >
                              {isAr
                                ? `${item.inquiryCount} مرات`
                                : `${item.inquiryCount} times`}
                            </span>
                          </td>

                          <td className="py-3 px-3 align-middle font-mono font-bold text-amber-400 whitespace-nowrap">
                            {item.totalRequestedBaseUnits}{' '}
                            <span className="text-[10px] text-neutral-400 font-sans">
                              {isAr ? 'وحدة' : 'units'}
                            </span>
                          </td>

                          <td className="py-3 px-3 align-middle">
                            <div className="flex flex-wrap items-center gap-1 max-w-[290px]">
                              {item.inquiryTimestamps.slice(0, 5).map((ts, idx) => (
                                <span
                                  key={`${ts}-${idx}`}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-950 border border-neutral-800 font-mono text-[10px] text-neutral-300"
                                >
                                  <Clock className="w-2.5 h-2.5 text-amber-400" />
                                  {new Date(ts).toLocaleString(
                                    isAr ? 'ar-SD' : 'en-US',
                                    {
                                      month: 'short',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    }
                                  )}
                                </span>
                              ))}
                              {item.inquiryTimestamps.length > 5 && (
                                <span className="text-[10px] text-neutral-400 font-mono">
                                  +{item.inquiryTimestamps.length - 5}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-3 align-middle max-w-[220px]">
                            <div
                              className={`text-[11px] font-semibold leading-snug line-clamp-2 ${
                                isCritical
                                  ? 'text-rose-300'
                                  : isRepeated
                                  ? 'text-amber-300'
                                  : 'text-neutral-300'
                              }`}
                              title={recommendationText}
                            >
                              {recommendationText}
                            </div>
                          </td>

                          <td className="py-3 px-3.5 align-middle text-end whitespace-nowrap">
                            <button
                              type="button"
                              data-testid={`report-log-repeat-${item.key}`}
                              onClick={() =>
                                openUnmetDemandModal({
                                  productId: item.productId,
                                  isRegisteredProduct: item.isRegisteredProduct,
                                  productNameSnapshot: item.productName,
                                  productNameArSnapshot: item.productNameAr,
                                  barcode: item.barcode,
                                  categorySnapshot: item.category,
                                  unavailabilityReason: item.unavailabilityReason,
                                  sourceScreen: 'analytics',
                                })
                              }
                              className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-neutral-950 border border-amber-500/40 font-bold text-[11px] transition whitespace-nowrap cursor-pointer"
                            >
                              {isAr ? '+ تسجيل سؤال جديد' : '+ Log Repeat Inquiry'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="p-6 rounded-2xl bg-neutral-950/70 border border-dashed border-neutral-800 text-center flex flex-col items-center justify-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-amber-400">
                <PackageX className="w-5 h-5" />
              </div>
              <div className="space-y-1 max-w-md">
                <p className="text-xs sm:text-sm font-bold text-neutral-200">
                  {isAr
                    ? 'لا توجد منتجات مسجلة في قاعدة المنتجات غير المتوفرة حالياً'
                    : 'No items recorded in the Unavailable Products Knowledge Base yet'}
                </p>
                <p className="text-[11px] text-neutral-400">
                  {isAr
                    ? 'عندما يسأل زبون عن منتج غير متوفر، اضغط على زر التسجيل لحفظه ومتابعة عدد مرات السؤال عنه وأوقاته.'
                    : 'When a customer asks for an unavailable product, record it here to track repeat inquiries and timestamps.'}
                </p>
              </div>
            </div>
          )}
        </div>
      </AppCard>

      <div
        data-testid="reports-live-record-counts"
        className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-[11px] text-emerald-200"
      >
        {isAr
          ? `السجلات المستخدمة: ${freshness.productCount} منتج · ${freshness.transactionCount} عملية بيع · ${freshness.stockMovementCount} حركة مخزون`
          : `Records in use: ${freshness.productCount} products · ${freshness.transactionCount} sales · ${freshness.stockMovementCount} stock movements`}
        {freshness.excludedTransactionCount > 0 &&
          (isAr
            ? ` · ${freshness.excludedTransactionCount} عملية بيع خارج نافذة 30 يوماً`
            : ` · ${freshness.excludedTransactionCount} sales outside the 30-day window`)}
      </div>

      {/* Accounting core statements: safe/bank cash, USD performance, FX and capital. */}
      <AppCard
        data-testid="accounting-core-statements-section"
        dir={isAr ? 'rtl' : 'ltr'}
        className="space-y-4 border-emerald-500/30 bg-neutral-900/95"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-800">
          <div className="flex items-center gap-2">
            <Banknote className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">
              {isAr
                ? 'كشوفات الخزنة والبنك والأداء والنواة المحاسبية'
                : 'Safe, Bank, Performance & Capital Statements'}
            </h3>
          </div>
          <span className="text-[11px] text-neutral-400">
            {isAr
              ? `الفترة المحددة: كل الحركات المسجّلة · العملة الأساسية: ${LEDGER_REPORT_CURRENCY}`
              : `Selected period: all recorded movements · Base currency: ${LEDGER_REPORT_CURRENCY}`}
          </span>
        </div>

        {ledgerMovements.length === 0 ? (
          <div
            data-testid="accounting-core-statements-empty"
            className="p-6 rounded-2xl bg-neutral-950/70 border border-dashed border-neutral-800 text-center text-xs sm:text-sm font-bold text-neutral-200"
          >
            {isAr
              ? 'لا توجد حركات مسجّلة لهذه الشركة'
              : 'No ledger movements recorded for this company'}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section
              data-testid="accounting-core-cash-statement"
              className="p-3.5 rounded-2xl bg-neutral-950/80 border border-neutral-800 space-y-2"
            >
              <h4 className="text-xs font-extrabold text-emerald-300 border-b border-neutral-800 pb-2">
                {isAr ? 'كشف حركة الخزنة والبنك' : 'Safe & Bank Movement Statement'}
              </h4>
              <StatementAmountRow
                label={isAr ? 'حركات الخزنة: عدد' : 'Safe movements: count'}
                value={String(ledgerReports.safeStatement.movementCount)}
              />
              <StatementAmountRow
                label={isAr ? 'حركات الخزنة: وارد' : 'Safe movements: in'}
                value={baseCurrencyAmount(ledgerReports.safeStatement.totalIn)}
              />
              <StatementAmountRow
                label={isAr ? 'حركات الخزنة: صادر' : 'Safe movements: out'}
                value={baseCurrencyAmount(ledgerReports.safeStatement.totalOut)}
              />
              <StatementAmountRow
                label={
                  isAr
                    ? 'الخزنة — صافي الحركة في الفترة المحددة (ليس رصيد حساب)'
                    : 'Safe — net movement for the selected period (not an account balance)'
                }
                value={baseCurrencyAmount(ledgerReports.safeStatement.closingBalance)}
                valueClassName="text-emerald-400"
              />
              <div className="h-px bg-neutral-800 my-1" />
              <StatementAmountRow
                label={isAr ? 'حركات البنك: عدد' : 'Bank movements: count'}
                value={String(ledgerReports.bankStatement.movementCount)}
              />
              <StatementAmountRow
                label={isAr ? 'حركات البنك: وارد' : 'Bank movements: in'}
                value={baseCurrencyAmount(ledgerReports.bankStatement.totalIn)}
              />
              <StatementAmountRow
                label={isAr ? 'حركات البنك: صادر' : 'Bank movements: out'}
                value={baseCurrencyAmount(ledgerReports.bankStatement.totalOut)}
              />
              <StatementAmountRow
                label={
                  isAr
                    ? 'البنك — صافي الحركة في الفترة المحددة (ليس رصيد حساب)'
                    : 'Bank — net movement for the selected period (not an account balance)'
                }
                value={baseCurrencyAmount(ledgerReports.bankStatement.closingBalance)}
                valueClassName="text-emerald-400"
              />
            </section>

            <section
              data-testid="accounting-core-performance-report"
              className="p-3.5 rounded-2xl bg-neutral-950/80 border border-neutral-800 space-y-2"
            >
              <h4 className="text-xs font-extrabold text-amber-300 border-b border-neutral-800 pb-2">
                {isAr
                  ? 'قائمة الأداء بالدولار (بأسعار يوم كل حركة)'
                  : 'USD Performance Report (at each movement\'s stored rate)'}
              </h4>
              <StatementAmountRow
                label={isAr ? 'الإيراد' : 'Revenue'}
                value={usdAmount(ledgerReports.performance.revenueUsd)}
                valueClassName="text-emerald-400"
              />
              <StatementAmountRow
                label={isAr ? 'تكلفة البضاعة' : 'Cost of goods'}
                value={usdAmount(ledgerReports.performance.cogsUsd)}
              />
              <StatementAmountRow
                label={isAr ? 'المصروفات التشغيلية' : 'Operating expenses'}
                value={usdAmount(ledgerReports.performance.operatingExpensesUsd)}
              />
              <StatementAmountRow
                label={isAr ? 'الربح التشغيلي' : 'Operating profit'}
                value={usdAmount(ledgerReports.performance.operatingProfitUsd)}
              />
              <StatementAmountRow
                label={
                  isAr
                    ? closingRate === undefined
                      ? 'صافي الربح'
                      : 'صافي الربح شامل فرق الصرف'
                    : closingRate === undefined
                    ? 'Net profit'
                    : 'Net profit including FX difference'
                }
                value={usdAmount(ledgerReports.performance.netProfitUsd)}
                valueClassName="text-amber-400"
              />
              {ledgerReports.performance.excludedWithoutRate > 0 && (
                <p
                  data-testid="accounting-core-missing-rate-warning"
                  className="text-[11px] font-bold text-rose-300 flex items-start gap-1.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    {isAr
                      ? 'العملة غير مسجّلة لهذه العمليات'
                      : 'Currency is not recorded for these movements'}
                    {!isAr && ` (${ledgerReports.performance.excludedWithoutRate})`}
                  </span>
                </p>
              )}
            </section>

            <section
              data-testid="accounting-core-fx-difference"
              className="p-3.5 rounded-2xl bg-neutral-950/80 border border-neutral-800 space-y-2"
            >
              <h4 className="text-xs font-extrabold text-sky-300 border-b border-neutral-800 pb-2 flex items-center gap-2">
                <ArrowRightLeft className="w-3.5 h-3.5" />
                {isAr ? 'فرق الصرف (بند مستقل)' : 'FX Difference (separate line)'}
              </h4>
              {ledgerReports.fxDifferenceUsd === null ? (
                <p
                  data-testid="accounting-core-closing-rate-warning"
                  className="text-[11px] font-bold text-rose-300 flex items-start gap-1.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    {isAr
                      ? 'سعر الصرف الختامي (USD) غير مسجّل أو غير صالح؛ تم تخطي حساب فرق الصرف'
                      : 'Closing USD rate is missing or invalid; FX difference calculation was skipped'}
                  </span>
                </p>
              ) : (
                <StatementAmountRow
                  label={
                    isAr
                      ? 'فرق الصرف عند سعر الإقفال — لا يدخل هامش البيع'
                      : 'FX difference at the closing rate — excluded from sale margin'
                  }
                  value={usdAmount(ledgerReports.fxDifferenceUsd)}
                  valueClassName="text-sky-300"
                />
              )}
              <p className="text-[10px] text-neutral-500">
                {isAr
                  ? 'المبيعات السابقة محسوبة بسعر يوم الحركة، ولا تُعاد تقويمها بسعر الإقفال.'
                  : 'Historical sales keep their stored rate and are never revalued at the closing rate.'}
              </p>
            </section>

            <section
              data-testid="accounting-core-capital-report"
              className="p-3.5 rounded-2xl bg-neutral-950/80 border border-neutral-800 space-y-2"
            >
              <h4 className="text-xs font-extrabold text-violet-300 border-b border-neutral-800 pb-2 flex items-center gap-2">
                <Coins className="w-3.5 h-3.5" />
                {isAr ? 'رأس المال' : 'Capital Report'}
              </h4>
              <StatementAmountRow
                label={isAr ? 'رأس المال الافتتاحي' : 'Opening capital'}
                value={usdAmount(ledgerReports.capital.openingCapitalUsd)}
              />
              <StatementAmountRow
                label={isAr ? 'سحوبات المالك' : 'Owner draws'}
                value={usdAmount(ledgerReports.capital.ownerDrawsUsd)}
              />
              <StatementAmountRow
                label={isAr ? 'الربح المحتجز' : 'Retained profit'}
                value={usdAmount(ledgerReports.capital.retainedProfitUsd)}
              />
              <StatementAmountRow
                label={isAr ? 'رأس المال الختامي' : 'Closing capital'}
                value={usdAmount(ledgerReports.capital.closingCapitalUsd)}
                valueClassName="text-violet-300"
              />
              {ledgerReports.fxDifferenceUsd === null ? (
                <p className="text-[10px] font-bold text-rose-300">
                  {isAr
                    ? 'عرض رأس المال بسعر اليوم غير متاح لغياب سعر صرف صالح'
                    : 'Today-rate capital view unavailable because the closing rate is invalid'}
                </p>
              ) : (
                <StatementAmountRow
                  label={
                    isAr
                      ? `رأس المال (${LEDGER_REPORT_CURRENCY}) بسعر اليوم`
                      : `Capital (${LEDGER_REPORT_CURRENCY}) at today's rate`
                  }
                  value={baseCurrencyAmount(ledgerReports.capital.closingCapitalSdgAtToday)}
                  valueClassName="text-violet-300"
                />
              )}
            </section>
          </div>
        )}
      </AppCard>

      {reportViewMode === 'bi_suite' ? (
        <BusinessIntelligenceDashboard />
      ) : (
        <>
      {/* Multi-Currency & Live Exchange Rate Control Bar for Reports */}
      <AppCard className="p-4 border-amber-500/30 bg-neutral-900/95">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* Currency Switcher */}
          <div className="lg:col-span-5 space-y-1.5">
            <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>
                {isAr ? 'عملة عرض التقارير والشارتات' : 'Reports Display Currency'}
              </span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {activeCurrencyCodes.map((code) => {
                const isSelected = settings.currency.toUpperCase() === code;
                return (
                  <button
                    key={code}
                    type="button"
                    data-testid={`reports-currency-btn-${code}`}
                    onClick={() => updateSettings({ currency: code })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all border ${
                      isSelected
                        ? 'bg-amber-500 text-neutral-950 border-amber-400 shadow-sm'
                        : 'bg-neutral-950 text-neutral-300 border-neutral-800 hover:border-amber-500/50 hover:text-white'
                    }`}
                  >
                    {code}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Valuation Mode Switcher */}
          <div className="lg:col-span-3 space-y-1.5">
            <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isAr ? 'تقييم الفواتير' : 'Rate Valuation'}</span>
            </label>
            <div className="grid grid-cols-2 gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
              <button
                type="button"
                onClick={() => setValuationMode('indexed')}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  valuationMode === 'indexed'
                    ? 'bg-amber-500 text-neutral-950'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {isAr ? 'مربوط بالسعر الجديد' : 'Linked Rate'}
              </button>
              <button
                type="button"
                onClick={() => setValuationMode('live')}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  valuationMode === 'live'
                    ? 'bg-emerald-500 text-neutral-950'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {isAr ? 'تحويل مباشر' : 'Live Direct'}
              </button>
            </div>
          </div>

          {/* Quick Exchange Rate Simulator / Updater */}
          <div className="lg:col-span-4 space-y-1.5">
            <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
              <ArrowRightLeft className="w-3.5 h-3.5 text-amber-400" />
              <span>
                {isAr ? 'تحديث سعر الصرف ومشاهدة الأثر فوراً' : 'Update Rate & Preview Impact'}
              </span>
            </label>
            <form onSubmit={handleQuickRateSubmit} className="flex items-center gap-1.5">
              <div className="flex items-center bg-neutral-950 border border-neutral-800 rounded-xl px-2 py-1 text-xs font-mono text-neutral-300 shrink-0">
                <span>1</span>
                <select
                  aria-label="Select currency for rate update"
                  value={selectedRateChartCurrency}
                  onChange={(e) => {
                    const code = e.target.value;
                    setSelectedRateChartCurrency(code);
                    setAnchorCurrency(code);
                    setRateInputDraft(String(exchangeRates[code] || 1));
                  }}
                  className="bg-transparent font-bold text-amber-400 pl-1 pr-0.5 py-0.5 focus:outline-none cursor-pointer"
                >
                  {foreignCurrencyCodes.map((code) => (
                    <option key={code} value={code} className="bg-neutral-900 text-white">
                      {code}
                    </option>
                  ))}
                </select>
                <span className="mx-1">=</span>
              </div>

              <input
                type="number"
                step="any"
                min="0.0001"
                dir="ltr"
                data-testid="reports-quick-rate-input"
                value={rateInputDraft}
                onChange={(e) => setRateInputDraft(e.target.value)}
                className="w-24 px-2.5 py-1.5 rounded-xl bg-neutral-950 border border-neutral-700 text-xs font-mono font-bold text-white focus:outline-none focus:border-amber-500"
              />
              <span className="text-[11px] font-mono text-neutral-400">SDG</span>
              <TactileButton
                type="submit"
                variant="emerald"
                size="sm"
                data-testid="reports-quick-rate-submit"
                className="px-2.5 py-1.5 text-xs shrink-0"
              >
                {isAr ? 'تحديث' : 'Apply'}
              </TactileButton>
            </form>
            {rateFeedback && (
              <p className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                <Check className="w-3 h-3" />
                <span>{rateFeedback}</span>
              </p>
            )}
          </div>
        </div>
      </AppCard>

      {/* Top Level Metric Cards in Active Currency */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
        <AppCard>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-neutral-400">
              {t.grossSales} ({settings.currency})
            </span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div
            data-testid="reports-gross-sales"
            className="text-2xl font-bold font-mono text-emerald-400 tabular-nums"
          >
            {formatCurrency(analytics.grossSales, settings.currency, settings.language)}
          </div>
          <span className="text-[11px] text-neutral-500">
            {isAr ? (
              <>
                عبر <span className="font-mono tabular-nums">{analytics.totalOrders}</span> فاتورة
                مكتملة
              </>
            ) : (
              <>
                Across <span className="font-mono tabular-nums">{analytics.totalOrders}</span>{' '}
                completed transactions
              </>
            )}
          </span>
        </AppCard>

        <AppCard>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-neutral-400">
              {t.netProfit} ({settings.currency})
            </span>
            <TrendingUp className="w-4 h-4 text-amber-400" />
          </div>
          <div
            data-testid="reports-net-profit"
            className="text-2xl font-bold font-mono text-amber-400 tabular-nums"
          >
            {formatCurrency(analytics.netGrossProfit, settings.currency, settings.language)}
          </div>
          <span className="text-[11px] text-neutral-500">
            {isAr ? 'الإيراد بعد خصم تكلفة البضاعة والضريبة' : 'Gross revenue minus COGS & VAT'}
          </span>
        </AppCard>

        <AppCard>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-neutral-400">
              {t.averageOrderValue} ({settings.currency})
            </span>
            <ShoppingBag className="w-4 h-4 text-blue-400" />
          </div>
          <div
            data-testid="reports-avg-order"
            className="text-2xl font-bold font-mono text-white tabular-nums"
          >
            {formatCurrency(analytics.avgOrderValue, settings.currency, settings.language)}
          </div>
          <span className="text-[11px] text-neutral-500">
            {isAr ? 'متوسط قيمة سلة الشراء للعميل' : 'Per customer checkout ticket'}
          </span>
        </AppCard>
      </div>

      {/* SECTION 1: Store Performance Badges (شارات معرفة أداء المتجر في التقارير) */}
      <AppCard data-testid="store-performance-badges-section">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-800">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" />
            <h3 className="font-bold text-sm text-white">{t.storePerformanceBadges}</h3>
          </div>
          <span className="text-[11px] text-neutral-400">
            {isAr
              ? 'مؤشرات وشارات حيوية لقياس ربحية المتجر، التحصيل، استلام البضاعة، وجاهزية المخزون'
              : 'Live operational health badges measuring profitability, debt collection, fulfillment & stock'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
          {/* Badge 1: Profit Margin Health */}
          {(() => {
            const st = getBadgeStyle(analytics.performanceBadges.profit.level);
            return (
              <div
                data-testid="perf-badge-profit"
                className="p-3.5 rounded-2xl bg-neutral-950/80 border border-neutral-800 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    {isAr ? 'شارة هامش الربح' : 'Profit Margin Badge'}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${st.bg}`}
                  >
                    {st.label}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-extrabold font-mono text-emerald-400 tabular-nums">
                    {analytics.profitMarginPercent}%
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    {isAr ? 'صافي:' : 'Net:'}{' '}
                    <span className="font-mono font-semibold text-neutral-200 tabular-nums">
                      {formatCurrency(
                        analytics.netGrossProfit,
                        settings.currency,
                        settings.language
                      )}
                    </span>
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-neutral-900 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${st.bar}`}
                    style={{ width: `${Math.min(100, Math.max(6, analytics.profitMarginPercent))}%` }}
                  />
                </div>
              </div>
            );
          })()}

          {/* Badge 2: Cash/Bank Collection vs Debt */}
          {(() => {
            const st = getBadgeStyle(analytics.performanceBadges.collection.level);
            return (
              <div
                data-testid="perf-badge-collection"
                className="p-3.5 rounded-2xl bg-neutral-950/80 border border-neutral-800 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    {isAr ? 'شارة كفاءة التحصيل' : 'Collection Rate Badge'}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${st.bg}`}
                  >
                    {st.label}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-extrabold font-mono text-amber-400 tabular-nums">
                    {analytics.collectionRatePercent}%
                  </span>
                  <span className="text-[11px] text-rose-400">
                    {isAr ? 'الديون:' : 'Debt:'}{' '}
                    <span className="font-mono font-semibold tabular-nums">
                      {formatCurrency(
                        analytics.outstandingDebt,
                        settings.currency,
                        settings.language
                      )}
                    </span>
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-neutral-900 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${st.bar}`}
                    style={{
                      width: `${Math.min(100, Math.max(6, analytics.collectionRatePercent))}%`,
                    }}
                  />
                </div>
              </div>
            );
          })()}

          {/* Badge 3: Invoice & Goods Receipt Fulfillment */}
          {(() => {
            const st = getBadgeStyle(analytics.performanceBadges.fulfillment.level);
            return (
              <div
                data-testid="perf-badge-fulfillment"
                className="p-3.5 rounded-2xl bg-neutral-950/80 border border-neutral-800 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    {isAr ? 'شارة استلام البضاعة والفواتير' : 'Goods & Invoice Receipt'}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${st.bg}`}
                  >
                    {st.label}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-extrabold font-mono text-cyan-400 tabular-nums">
                    {analytics.fulfillmentStats.fulfillmentRatePercent}%
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    {isAr ? 'مستلم:' : 'Received:'}{' '}
                    <span className="font-mono font-bold text-emerald-400 tabular-nums">
                      {analytics.fulfillmentStats.receivedCount}
                    </span>{' '}
                    / {isAr ? 'معلق:' : 'Pending:'}{' '}
                    <span className="font-mono font-bold text-amber-400 tabular-nums">
                      {analytics.fulfillmentStats.totalPendingCount}
                    </span>
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-neutral-900 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${st.bar}`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(6, analytics.fulfillmentStats.fulfillmentRatePercent)
                      )}%`,
                    }}
                  />
                </div>
              </div>
            );
          })()}

          {/* Badge 4: Inventory Stock Readiness */}
          {(() => {
            const st = getBadgeStyle(analytics.performanceBadges.inventory.level);
            return (
              <div
                data-testid="perf-badge-inventory"
                className="p-3.5 rounded-2xl bg-neutral-950/80 border border-neutral-800 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    {isAr ? 'شارة جاهزية المخزون' : 'Inventory Readiness'}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${st.bg}`}
                  >
                    {st.label}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-extrabold font-mono text-purple-400 tabular-nums">
                    {analytics.inventoryHealth.readinessPercent}%
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    {isAr ? 'توريدات مستلمة:' : 'Restock batches:'}{' '}
                    <span className="font-mono font-bold text-emerald-400 tabular-nums">
                      {analytics.fulfillmentStats.supplierGoodsReceiptsCount}
                    </span>
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-neutral-900 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${st.bar}`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(6, analytics.inventoryHealth.readinessPercent)
                      )}%`,
                    }}
                  />
                </div>
              </div>
            );
          })()}
        </div>
      </AppCard>

      {/* SECTION 2: Store Financial Performance Visual Chart & Payment Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Store Financial Performance Bar Chart */}
        <AppCard className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-sm text-white">
                  {t.storePerformanceChart} ({settings.currency})
                </h3>
              </div>
              <span className="text-[11px] text-neutral-400">
                {isAr ? 'مقارنة المبيعات، الأرباح، التكلفة والديون' : 'Revenue, Profit, COGS & Debt'}
              </span>
            </div>

            <div className="space-y-3.5 mt-4">
              {storeChartBars.map((bar) => (
                <div key={bar.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-neutral-200">{bar.label}</span>
                    <span className={`font-mono font-bold tabular-nums ${bar.textColor}`}>
                      {formatCurrency(bar.value, settings.currency, settings.language)}
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-lg bg-neutral-950 border border-neutral-800/80 overflow-hidden p-0.5">
                    <div
                      className={`h-full rounded-md transition-all duration-300 ${bar.color}`}
                      style={{ width: `${Math.max(bar.value > 0 ? 4 : 0, bar.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-neutral-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-400">
            <span>
              {isAr ? 'إجمالي الضريبة المحصلة:' : 'Total Tax Collected:'}{' '}
              <span className="font-mono font-bold text-white tabular-nums">
                {formatCurrency(analytics.totalTaxCollected, settings.currency, settings.language)}
              </span>
            </span>
            <span>
              {isAr ? 'إجمالي الخصومات الممنوحة:' : 'Total Discounts Given:'}{' '}
              <span className="font-mono font-bold text-amber-400 tabular-nums">
                {formatCurrency(
                  analytics.totalDiscountsGiven,
                  settings.currency,
                  settings.language
                )}
              </span>
            </span>
          </div>
        </AppCard>

        {/* Payment Method Breakdown with Visual Share Bars */}
        <AppCard className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-500" />
                <h3 className="font-bold text-sm text-white">{t.salesByMethod}</h3>
              </div>
              <span className="text-[11px] font-mono text-neutral-400">{settings.currency}</span>
            </div>

            <div className="space-y-3 mt-4">
              {/* Bank Transfer */}
              <div className="p-3 bg-neutral-950/70 border border-neutral-800 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <CreditCard className="w-4 h-4 text-amber-400" />
                    <div>
                      <span className="text-xs font-bold text-white block">{t.bankTransfer}</span>
                      <span className="text-[10px] text-neutral-500">
                        <span className="font-mono tabular-nums">
                          {analytics.paymentCounts.bank_transfer.count}
                        </span>{' '}
                        {isAr ? 'عمليات' : 'orders'} (
                        <span className="font-mono tabular-nums">
                          {analytics.paymentCounts.bank_transfer.sharePercent}%
                        </span>
                        )
                      </span>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-sm text-amber-400 tabular-nums">
                    {formatCurrency(
                      analytics.paymentCounts.bank_transfer.total,
                      settings.currency,
                      settings.language
                    )}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-neutral-900 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{
                      width: `${Math.max(
                        analytics.paymentCounts.bank_transfer.total > 0 ? 5 : 0,
                        analytics.paymentCounts.bank_transfer.sharePercent
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Cash */}
              <div className="p-3 bg-neutral-950/70 border border-neutral-800 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Banknote className="w-4 h-4 text-emerald-400" />
                    <div>
                      <span className="text-xs font-bold text-white block">{t.cash}</span>
                      <span className="text-[10px] text-neutral-500">
                        <span className="font-mono tabular-nums">
                          {analytics.paymentCounts.cash.count}
                        </span>{' '}
                        {isAr ? 'عمليات' : 'orders'} (
                        <span className="font-mono tabular-nums">
                          {analytics.paymentCounts.cash.sharePercent}%
                        </span>
                        )
                      </span>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-sm text-emerald-400 tabular-nums">
                    {formatCurrency(
                      analytics.paymentCounts.cash.total,
                      settings.currency,
                      settings.language
                    )}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-neutral-900 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{
                      width: `${Math.max(
                        analytics.paymentCounts.cash.total > 0 ? 5 : 0,
                        analytics.paymentCounts.cash.sharePercent
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Digital Wallet QR/NFC */}
              <div className="p-3 bg-neutral-950/70 border border-neutral-800 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <QrCode className="w-4 h-4 text-blue-400" />
                    <div>
                      <span className="text-xs font-bold text-white block">{t.qrNfc}</span>
                      <span className="text-[10px] text-neutral-500">
                        <span className="font-mono tabular-nums">
                          {analytics.paymentCounts.qr_nfc.count}
                        </span>{' '}
                        {isAr ? 'عمليات' : 'orders'} (
                        <span className="font-mono tabular-nums">
                          {analytics.paymentCounts.qr_nfc.sharePercent}%
                        </span>
                        )
                      </span>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-sm text-blue-400 tabular-nums">
                    {formatCurrency(
                      analytics.paymentCounts.qr_nfc.total,
                      settings.currency,
                      settings.language
                    )}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-neutral-900 overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{
                      width: `${Math.max(
                        analytics.paymentCounts.qr_nfc.total > 0 ? 5 : 0,
                        analytics.paymentCounts.qr_nfc.sharePercent
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </AppCard>
      </div>

      {/* SECTION 3: Exchange Rate Fluctuation Badges & Interactive Chart (شارات وشارت تغير أسعار الصرف) */}
      <AppCard data-testid="exchange-rate-fluctuation-section">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-800">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-400" />
            <h3 className="font-bold text-sm text-white">{t.exchangeRateFluctuationBadges}</h3>
          </div>
          <span className="text-[11px] text-neutral-400">
            {isAr
              ? 'اضغط على أي عملة لعرض شارت مسار تغير سعر الصرف مقابل الجنيه السوداني (SDG)'
              : 'Click any currency badge to inspect its exchange rate trajectory vs SDG'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4 items-stretch">
          {/* Rate Fluctuation Badges Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {rateFluctuations.map((item) => {
              const isSelected = selectedRateChartCurrency === item.currency;
              const isUp = item.direction === 'up';
              const isDown = item.direction === 'down';

              return (
                <button
                  key={item.currency}
                  type="button"
                  data-testid={`rate-fluctuation-badge-${item.currency}`}
                  onClick={() => {
                    setSelectedRateChartCurrency(item.currency);
                    setRateInputDraft(String(item.currentRate));
                  }}
                  className={`p-3.5 rounded-2xl border text-start transition-all flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-neutral-900 border-amber-500 shadow-sm'
                      : 'bg-neutral-950/80 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-center justify-between w-full gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono font-extrabold text-xs">
                        {item.currency} / SDG
                      </span>
                    </div>

                    {/* Fluctuation Badge */}
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                        isUp
                          ? 'bg-amber-950/80 border-amber-700/60 text-amber-300'
                          : isDown
                          ? 'bg-emerald-950/80 border-emerald-700/60 text-emerald-300'
                          : 'bg-neutral-900 border-neutral-700 text-neutral-300'
                      }`}
                    >
                      {isUp ? (
                        <TrendingUp className="w-3 h-3 text-amber-400" />
                      ) : isDown ? (
                        <TrendingDown className="w-3 h-3 text-emerald-400" />
                      ) : null}
                      <span className="font-mono tabular-nums">
                        {item.changePercent > 0 ? `+${item.changePercent}%` : `${item.changePercent}%`}
                      </span>
                      <span>
                        {isUp
                          ? isAr
                            ? 'ارتفاع'
                            : 'Surge'
                          : isDown
                          ? isAr
                            ? 'انخفاض'
                            : 'Drop'
                          : isAr
                          ? 'مستقر'
                          : 'Stable'}
                      </span>
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between w-full">
                    <div>
                      <span className="text-[10px] text-neutral-400 block">
                        {isAr ? 'السعر الحالي' : 'Current Rate'}
                      </span>
                      <span className="text-lg font-extrabold font-mono text-white tabular-nums">
                        {item.currentRate.toLocaleString()}
                      </span>{' '}
                      <span className="text-[10px] font-mono text-neutral-400">SDG</span>
                    </div>

                    <div className="text-end">
                      <span className="text-[10px] text-neutral-500 block">
                        {isAr ? 'السعر السابق' : 'Previous'}
                      </span>
                      <span dir="ltr" className="text-xs font-mono text-neutral-300 tabular-nums inline-block">
                        {item.previousRate.toLocaleString()} SDG
                      </span>
                    </div>
                  </div>

                  {/* Mini Bar Sparkline */}
                  <div className="flex items-end gap-1 h-7 pt-1 w-full">
                    {item.historyPoints.map((pt, idx) => {
                      const minP = Math.min(...item.historyPoints) * 0.92;
                      const maxP = Math.max(...item.historyPoints, 1);
                      const heightPct = Math.max(
                        20,
                        Math.min(100, Math.round(((pt - minP) / Math.max(1, maxP - minP)) * 100))
                      );
                      const isLast = idx === item.historyPoints.length - 1;
                      return (
                        <div
                          key={idx}
                          className="flex-1 flex flex-col items-center justify-end h-full"
                        >
                          <div
                            className={`w-full rounded-t transition-all ${
                              isLast
                                ? 'bg-amber-400'
                                : 'bg-neutral-700'
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Interactive SVG Exchange Rate Trajectory Chart for Selected Currency */}
          {activeFluctuationItem && (
            <div className="lg:col-span-5 p-4 rounded-2xl bg-neutral-950 border border-neutral-800 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="text-xs font-bold text-white block">
                      {isAr
                        ? `شارت مسار سعر صرف (${activeFluctuationItem.currency})`
                        : `${activeFluctuationItem.currency} Exchange Rate Trend Chart`}
                    </span>
                    <span className="text-[11px] text-neutral-400">
                      {isAr ? 'مقابل الجنيه السوداني (SDG)' : 'Against Sudanese Pound (SDG)'}
                    </span>
                  </div>
                  <span dir="ltr" className="text-sm font-mono font-extrabold text-amber-400 tabular-nums inline-block">
                    1 {activeFluctuationItem.currency} ={' '}
                    {activeFluctuationItem.currentRate.toLocaleString()} SDG
                  </span>
                </div>

                {/* SVG Line & Area Chart */}
                {(() => {
                  const pts = activeFluctuationItem.historyPoints;
                  const minVal = Math.min(...pts) * 0.95;
                  const maxVal = Math.max(...pts) * 1.03;
                  const range = Math.max(1, maxVal - minVal);
                  const width = 320;
                  const height = 130;
                  const padX = 24;
                  const padY = 20;

                  const coords = pts.map((val, idx) => {
                    const x =
                      padX +
                      (idx / Math.max(1, pts.length - 1)) * (width - padX * 2);
                    const y =
                      height -
                      padY -
                      ((val - minVal) / range) * (height - padY * 2);
                    return { x, y, val };
                  });

                  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
                  const areaPoints = `${coords[0].x},${height - padY} ${polylinePoints} ${
                    coords[coords.length - 1].x
                  },${height - padY}`;

                  return (
                    <div className="w-full overflow-hidden my-2">
                      <svg
                        viewBox={`0 0 ${width} ${height}`}
                        className="w-full h-36 overflow-visible"
                        role="img"
                        aria-label={`${activeFluctuationItem.currency} exchange rate chart`}
                      >
                        <defs>
                          <linearGradient id="rateAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.35" />
                            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>
                        {/* Grid lines */}
                        <line
                          x1={padX}
                          y1={padY}
                          x2={width - padX}
                          y2={padY}
                          stroke="#262626"
                          strokeDasharray="3 3"
                        />
                        <line
                          x1={padX}
                          y1={height / 2}
                          x2={width - padX}
                          y2={height / 2}
                          stroke="#262626"
                          strokeDasharray="3 3"
                        />
                        <line
                          x1={padX}
                          y1={height - padY}
                          x2={width - padX}
                          y2={height - padY}
                          stroke="#262626"
                        />

                        {/* Shaded Area */}
                        <polygon points={areaPoints} fill="url(#rateAreaGrad)" />

                        {/* Trend Line */}
                        <polyline
                          fill="none"
                          stroke="#f59e0b"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={polylinePoints}
                        />

                        {/* Data Points & Labels */}
                        {coords.map((c, idx) => (
                          <g key={idx}>
                            <circle
                              cx={c.x}
                              cy={c.y}
                              r={idx === coords.length - 1 ? 5 : 3.5}
                              fill={idx === coords.length - 1 ? '#10b981' : '#f59e0b'}
                              stroke="#0a0a0a"
                              strokeWidth="1.5"
                            />
                            <text
                              x={c.x}
                              y={c.y - 8}
                              textAnchor="middle"
                              fill={idx === coords.length - 1 ? '#34d399' : '#d4d4d8'}
                              fontSize="9"
                              fontFamily="monospace"
                              fontWeight="bold"
                            >
                              {c.val}
                            </text>
                          </g>
                        ))}
                      </svg>
                    </div>
                  );
                })()}
              </div>

              <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-xs">
                <span className="text-neutral-400">
                  {isAr ? 'مقدار التغير عن السعر المرجعي:' : 'Delta vs Previous Rate:'}
                </span>
                <span
                  dir="ltr"
                  className={`font-mono font-bold tabular-nums inline-block ${
                    activeFluctuationItem.delta > 0
                      ? 'text-amber-400'
                      : activeFluctuationItem.delta < 0
                      ? 'text-emerald-400'
                      : 'text-neutral-300'
                  }`}
                >
                  {activeFluctuationItem.delta > 0 ? '+' : ''}
                  {activeFluctuationItem.delta.toLocaleString()} SDG (
                  {activeFluctuationItem.changePercent > 0 ? '+' : ''}
                  {activeFluctuationItem.changePercent}%)
                </span>
              </div>
            </div>
          )}
        </div>
      </AppCard>

      {/* SECTION 4: Per-Product Sales & Currency Price Change Chart (شارت لكل منتج لمعرفة بيعه وتغير سعر العملة) */}
      <AppCard data-testid="per-product-sales-currency-charts">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-800">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-400" />
            <h3 className="font-bold text-sm text-white">
              {t.productSalesAndCurrencyChart}
            </h3>
          </div>
          <span className="text-[11px] text-neutral-400">
            {isAr
              ? 'يعرض لكل منتج حجم مبيعاته، حصته من الإيراد، وتغير سعره وإيراده عبر العملات'
              : 'Displays each product sales volume, revenue share, and unit price across currencies & exchange rates'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          {analytics.productReports.map((prod) => {
            const unitsBarPct = Math.round((prod.unitsSold / maxProductUnits) * 100);
            const maxPriceCompare = Math.max(
              1,
              prod.historicalUnitPriceInSdg,
              prod.currentUnitPriceInSdg
            );
            const histBarPct = Math.round(
              (prod.historicalUnitPriceInSdg / maxPriceCompare) * 100
            );
            const currBarPct = Math.round(
              (prod.currentUnitPriceInSdg / maxPriceCompare) * 100
            );

            return (
              <div
                key={prod.productId}
                data-testid={`product-report-card-${prod.productId}`}
                className="p-4 rounded-2xl bg-neutral-950/90 border border-neutral-800 flex flex-col justify-between gap-3.5"
              >
                {/* Product Header & Sales Summary */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl p-2 rounded-xl bg-neutral-900 border border-neutral-800 shrink-0">
                      {prod.emoji || '📦'}
                    </span>
                    <div>
                      <div className="font-bold text-sm text-white">
                        {isAr && prod.nameAr ? prod.nameAr : prod.name}
                      </div>
                      <div className="text-[11px] text-neutral-400 flex flex-wrap items-center gap-1.5">
                        <span className="font-mono">{prod.sku}</span>
                        <span>·</span>
                        <span>
                          {isAr ? 'المخزون:' : 'Stock:'}{' '}
                          <span className="font-mono font-bold text-neutral-200 tabular-nums">
                            {prod.stock}
                          </span>
                        </span>
                        <span>·</span>
                        <span className="text-emerald-400">
                          {isAr ? 'هامش الربح:' : 'Margin:'}{' '}
                          <span className="font-mono font-bold tabular-nums">
                            {prod.marginPercent}%
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-end shrink-0">
                    <span className="text-base font-extrabold font-mono text-emerald-400 tabular-nums block">
                      {formatCurrency(prod.revenue, settings.currency, settings.language)}
                    </span>
                    <span className="text-[11px] text-amber-300 font-semibold">
                      <span className="font-mono font-bold tabular-nums">{prod.unitsSold}</span>{' '}
                      {isAr ? 'وحدة مباعة' : 'units sold'} (
                      <span className="font-mono tabular-nums">{prod.revenueSharePercent}%</span>)
                    </span>
                  </div>
                </div>

                {/* 1. Sales Volume Visual Chart Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-neutral-400">
                      {isAr ? 'مؤشر أداء مبيعات المنتج' : 'Product Sales Volume Indicator'}
                    </span>
                    <span className="text-neutral-300">
                      {isAr ? 'صافي الربح:' : 'Net Profit:'}{' '}
                      <span className="font-mono font-bold text-emerald-400 tabular-nums">
                        {formatCurrency(prod.netProfit, settings.currency, settings.language)}
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-neutral-900 overflow-hidden p-0.5">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all"
                      style={{ width: `${Math.max(prod.unitsSold > 0 ? 8 : 2, unitsBarPct)}%` }}
                    />
                  </div>
                </div>

                {/* 2. Exchange Rate Price Shift Chart (تغير سعر المنتج مع تغير سعر الصرف) */}
                <div className="p-2.5 rounded-xl bg-neutral-900/90 border border-neutral-800/90 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-neutral-300">
                      {isAr
                        ? 'شارت تغير سعر بيع الوحدة حسب سعر الصرف'
                        : 'Unit Price Shift by Exchange Rate'}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                        prod.priceChangePercentInSdg > 0
                          ? 'bg-amber-950/80 border-amber-700/60 text-amber-300'
                          : prod.priceChangePercentInSdg < 0
                          ? 'bg-emerald-950/80 border-emerald-700/60 text-emerald-300'
                          : 'bg-neutral-800 border-neutral-700 text-neutral-300'
                      }`}
                    >
                      <span dir="ltr" className="font-mono tabular-nums inline-block">
                        {prod.priceChangePercentInSdg > 0
                          ? `+${prod.priceChangePercentInSdg}%`
                          : `${prod.priceChangePercentInSdg}%`}
                      </span>{' '}
                      {isAr ? 'فرق السعر' : 'Rate Shift'}
                    </span>
                  </div>

                  {/* Dual Comparison Bars: Old Rate vs Current Rate */}
                  <div className="space-y-1.5 text-[10px]">
                    <div className="space-y-0.5">
                      <div className="flex justify-between text-neutral-400">
                        <span>{isAr ? 'السعر بالسعر السابق:' : 'At Historical Rate:'}</span>
                        <span className="font-mono font-semibold text-neutral-300 tabular-nums">
                          {formatCurrency(prod.historicalUnitPriceInSdg, 'SDG', settings.language)}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-neutral-950 overflow-hidden">
                        <div
                          className="h-full bg-neutral-600 rounded-full"
                          style={{ width: `${Math.max(10, histBarPct)}%` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex justify-between text-amber-300">
                        <span>{isAr ? 'السعر بالسعر الجديد:' : 'At Current Live Rate:'}</span>
                        <span className="font-mono font-bold text-amber-400 tabular-nums">
                          {formatCurrency(prod.currentUnitPriceInSdg, 'SDG', settings.language)}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-neutral-950 overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full"
                          style={{ width: `${Math.max(10, currBarPct)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Multi-Currency Unit Price Strip (SDG / USD / SAR / AED) */}
                <div className="grid grid-cols-4 gap-1.5 pt-1">
                  {(['SDG', 'USD', 'SAR', 'AED'] as const).map((code) => (
                    <div
                      key={code}
                      className={`p-1.5 rounded-lg border text-center ${
                        settings.currency.toUpperCase() === code
                          ? 'bg-amber-500/10 border-amber-500/50'
                          : 'bg-neutral-900/60 border-neutral-800/80'
                      }`}
                    >
                      <span className="text-[9px] font-mono font-bold text-neutral-400 block">
                        {code}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-white tabular-nums block truncate">
                        {prod.pricesByCurrency[code]?.toLocaleString('en-US', {
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </AppCard>

      {/* QBPOS print-template / report parity — every extracted schema is rendered here. */}
      <AppCard data-testid="qbpos-report-templates-section" className="mt-4">
        <div className="flex items-center justify-between mb-3" dir={isAr ? 'rtl' : 'ltr'}>
          <div>
            <h3 className="text-sm font-bold text-white">
              {isAr ? 'قوالب التقارير والمستندات (QBPOS)' : 'QBPOS Report & Document Templates'}
            </h3>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              {isAr
                ? `${qbposReports.length} نوع مستند — ${qbposReports.reduce((n, r) => n + r.templateCount, 0)} قالب طباعة`
                : `${qbposReports.length} document types — ${qbposReports.reduce((n, r) => n + r.templateCount, 0)} print templates`}
            </p>
          </div>
          <Layers className="w-4 h-4 text-amber-400" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {qbposReports.map((report) => (
            <button
              key={report.schema}
              type="button"
              data-testid={`qbpos-report-${report.schema}`}
              onClick={() =>
                setSelectedQbposReport((prev) => (prev === report.schema ? null : report.schema))
              }
              className={`rounded-xl border px-3 py-2 text-start transition-colors ${
                selectedQbposReport === report.schema
                  ? 'bg-amber-500/10 border-amber-500/50'
                  : 'bg-neutral-900/60 border-neutral-800/80 hover:border-neutral-600'
              }`}
            >
              <span className="block text-[11px] font-bold text-white truncate">
                {isAr ? report.labelAr : report.label}
              </span>
              <span className="block text-[9px] font-mono text-neutral-500 truncate mt-0.5">
                {report.schema}
              </span>
              <span className="block text-[9px] text-neutral-400 mt-1">
                {isAr
                  ? `${report.templateCount} قالب · ${report.fields.length} حقل`
                  : `${report.templateCount} templates · ${report.fields.length} fields`}
              </span>
            </button>
          ))}
        </div>
        {activeQbposReport && (
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            data-testid={`qbpos-report-fields-${activeQbposReport.schema}`}
            className="mt-3 rounded-xl border border-neutral-800 bg-neutral-950/70 p-3"
          >
            <h4 className="text-[11px] font-bold text-amber-400 mb-2">
              {isAr ? activeQbposReport.labelAr : activeQbposReport.label} —{' '}
              {isAr ? 'الحقول' : 'Fields'} ({activeQbposReport.fields.length})
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1">
              {activeQbposReport.fields.map((field) => (
                <div key={field.key} className="flex items-center gap-1.5 text-[10px] min-w-0">
                  <span className="font-mono text-neutral-500 truncate">{field.key}</span>
                  <span className="text-neutral-300 truncate">— {isAr ? field.labelAr : field.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </AppCard>
        </>
      )}
    </div>
  );
};
