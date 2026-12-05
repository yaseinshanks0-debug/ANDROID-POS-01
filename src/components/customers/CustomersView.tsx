/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { usePOS } from '../../context/POSContext';
import { getTranslation } from '../../lib/translations';
import { formatCurrency, roundCurrencyValue } from '../../lib/pos-calculations';
import { Customer, Transaction, DebtSettlementInput } from '../../lib/types';
import { getCustomerLoyaltyTier } from '../../lib/customer-loyalty';
import { getReturnableSaleItems } from '../../lib/return-calculations';
import { PartialReturnModal } from '../sales/PartialReturnModal';
import { AppCard } from '../ui/AppCard';
import { AppInput } from '../ui/AppInput';
import { TactileButton } from '../ui/TactileButton';
import { HoldToConfirm } from '../ui/HoldToConfirm';
import { AppModal } from '../ui/AppModal';
import {
  Users,
  Search,
  Phone,
  Mail,
  Award,
  Receipt,
  UserPlus,
  X,
  Trash2,
  Edit2,
  CreditCard,
  AlertCircle,
  Printer as Print,
  Download,
  Check,
} from 'lucide-react';
import { useDebouncedValue } from '../../lib/performance-monitor';

export const CustomersView: React.FC = () => {
  const {
    customers,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    transactions,
    settings,
    hasPermission,
    settleTransactionDebt,
  } = usePOS();
  const t = getTranslation(settings.language);
  const isAr = settings.language === 'ar';

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 120);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomerHistory, setSelectedCustomerHistory] = useState<Customer | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [returningTxn, setReturningTxn] = useState<Transaction | null>(null);
  const [settlingTxn, setSettlingTxn] = useState<Transaction | null>(null);
  const [settlementAmount, setSettlementAmount] = useState('');
  const [settlementPaymentMethod, setSettlementPaymentMethod] = useState<'cash' | 'bank_transfer'>('cash');
  const [settlementNote, setSettlementNote] = useState('');
  const [settlementError, setSettlementError] = useState<string | null>(null);
  const canVoidTransactions = hasPermission('canVoidTransactions');

  // Date range filter state for customer transactions
  const [dateRange, setDateRange] = useState<{ from: string | null; to: string | null }>({ from: null, to: null });
  // Sort order state for customers list
  const [sortOrder, setSortOrder] = useState<'name' | 'debt' | 'activity'>('name');
  // Debt settlement hold-to-confirm state
  const [confirmingSettlementTxnId, setConfirmingSettlementTxnId] = useState<string | null>(null);

  const openDebtSettlementModal = (tx: Transaction) => {
    setSettlingTxn(tx);
    // Default to the remaining debt amount
    setSettlementAmount(String(Math.max(0, tx.debtAmount || 0)));
    setSettlementPaymentMethod(tx.paymentMethod === 'bank_transfer' ? 'bank_transfer' : 'cash');
    setSettlementNote('');
    setSettlementError(null);
  };

  const handleSubmitDebtSettlement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlingTxn) return;

    const amount = Math.max(0, Number(settlementAmount) || 0);
    if (amount <= 0) {
      setSettlementError(isAr ? 'المبلغ يجب أن يكون أكبر من صفر' : 'Amount must be greater than zero');
      return;
    }
    if ((settlingTxn.debtAmount || 0) <= 0) {
      setSettlementError(isAr ? 'لا يوجد دين مستحق على هذه الفاتورة' : 'No outstanding debt on this invoice');
      return;
    }
    if (amount > (settlingTxn.debtAmount || 0)) {
      setSettlementError(isAr ? 'المبلغ المسدد يتجاوز الدين المتبقي' : 'Payment amount exceeds remaining debt');
      return;
    }

    const settlementDetails: DebtSettlementInput = {
      customTotalPaidInDisplayCurrency: roundCurrencyValue(
        Number((settlingTxn.amountPaid || 0) + amount)
      ),
      displayCurrency: settings.currency,
      paymentMethod: settlementPaymentMethod,
      note: settlementNote.trim() || undefined,
    };

    if (settlementPaymentMethod === 'bank_transfer' && !settlingTxn.transferReference) {
      settlementDetails.transferReference = undefined;
    }

    const ok = settleTransactionDebt(
      settlingTxn.id,
      false,
      undefined,
      settlementDetails
    );

    if (!ok) {
      setSettlementError(isAr ? 'فشل في تسجيل تسديد الدين' : 'Failed to record debt settlement');
      return;
    }

    setSettlingTxn(null);
    setSettlementAmount('');
    setSettlementNote('');
    setSettlementError(null);
  };

  // Execute the actual debt settlement after HoldToConfirm is confirmed
  const executeConfirmedDebtSettlement = () => {
    if (!settlingTxn) return;

    const amount = Math.max(0, Number(settlementAmount) || 0);
    if (amount <= 0) {
      setSettlementError(isAr ? 'المبلغ يجب أن يكون أكبر من صفر' : 'Amount must be greater than zero');
      setConfirmingSettlementTxnId(null);
      return;
    }
    if ((settlingTxn.debtAmount || 0) <= 0) {
      setSettlementError(isAr ? 'لا يوجد دين مستحق على هذه الفاتورة' : 'No outstanding debt on this invoice');
      setConfirmingSettlementTxnId(null);
      return;
    }
    if (amount > (settlingTxn.debtAmount || 0)) {
      setSettlementError(isAr ? 'المبلغ المسدد يتجاوز الدين المتبقي' : 'Payment amount exceeds remaining debt');
      setConfirmingSettlementTxnId(null);
      return;
    }

    const settlementDetails: DebtSettlementInput = {
      customTotalPaidInDisplayCurrency: roundCurrencyValue(
        Number((settlingTxn.amountPaid || 0) + amount)
      ),
      displayCurrency: settings.currency,
      paymentMethod: settlementPaymentMethod,
      note: settlementNote.trim() || undefined,
    };

    if (settlementPaymentMethod === 'bank_transfer' && !settlingTxn.transferReference) {
      settlementDetails.transferReference = undefined;
    }

    const ok = settleTransactionDebt(
      settlingTxn.id,
      false,
      undefined,
      settlementDetails
    );

    if (ok) {
      setSettlingTxn(null);
      setConfirmingSettlementTxnId(null);
    } else {
      setSettlementError(isAr ? 'فشل في تسجيل تسديد الدين' : 'Failed to record debt settlement');
      setConfirmingSettlementTxnId(null);
    }
  };

  // Helper: export filtered customers to CSV
  const exportCustomersToCSV = () => {
    const headers = [
      'Customer ID',
      'Name',
      'Phone',
      'Email',
      'Total Spent',
      'Total Debt',
      'Loyalty Points',
      'Loyalty Tier',
    ];

    const rows = filteredCustomers.map((c) => {
      const loyalty = getCustomerLoyaltyTier(c);
      return [
        c.id,
        c.name,
        c.phone || '',
        c.email || '',
        formatCurrency(c.totalSpent, settings.currency, settings.language),
        formatCurrency(Number(c.totalDebt || 0), settings.currency, settings.language),
        String(c.loyaltyPoints || 0),
        isAr ? loyalty.labelAr : loyalty.labelEn,
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map((r) => r.map((cell) => `"${cell}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `dpos-customers-${new Date().toISOString().slice(0, 10)}.csv`
    );
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper: print customer statement
  const printCustomerStatement = (c: Customer) => {
    const custTxns = transactions.filter((t) => t.customerId === c.id);
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>${t.printCustomerStatement} - ${c.name}</title>
            <style>
              body { font-family: system-ui, sans-serif; padding: 20px; direction: ${isAr ? 'rtl' : 'ltr'}; }
              .header { text-align: ${isAr ? 'right' : 'left'}; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; }
              .details { display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 14px; }
              .total { font-size: 18px; font-weight: bold; margin-top: 20px; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: ${isAr ? 'right' : 'left'}; }
              th { background: #f4f4f4; }
              .debt { color: #dc2626; font-weight: bold; }
            </style>
          </head>
          <body onload="window.print(); window.close();">
            <div class="header">
              <h1>${t.appName}</h1>
              <p>${t.customerStatement} - ${c.name}</p>
              <p>${new Date().toLocaleString()}</p>
            </div>
            <div class="details">
              <span>${c.name}</span>
              <span>${c.phone || ''}</span>
              <span>${c.email || ''}</span>
            </div>
            <div class="total">
              ${t.totalSpent}: ${formatCurrency(c.totalSpent, settings.currency, settings.language)}
            </div>
            <div class="total debt">
              ${t.totalDebt}: ${formatCurrency(Number(c.totalDebt || 0), settings.currency, settings.language)}
            </div>
            <table>
              <thead>
                <tr><th>${isAr ? 'رقم الفاتورة' : 'Invoice ID'}</th><th>${isAr ? 'التاريخ' : 'Date'}</th><th>${isAr ? 'المبلغ' : 'Amount'}</th><th>${isAr ? 'الحالة' : 'Status'}</th></tr>
              </thead>
              <tbody>
                ${custTxns.map(tx => `<tr><td>${tx.id}</td><td>${new Date(tx.timestamp).toLocaleString()}</td><td>${formatCurrency(tx.grandTotal, settings.currency, settings.language)}</td><td>${tx.status}</td></tr>`).join('')}
              </tbody>
            </table>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  // Form State
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formDebt, setFormDebt] = useState('');

  const filteredCustomers = useMemo(() => {
    const q = debouncedSearchQuery.toLowerCase();
    let result = customers.filter((c) => {
      if (!q) return true;
      const matchName = c.name.toLowerCase().includes(q);
      const matchPhone = c.phone.includes(debouncedSearchQuery);
      const matchEmail = c.email?.toLowerCase().includes(q) || false;
      return matchName || matchPhone || matchEmail;
    });

    // Sort customers
    result.sort((a, b) => {
      if (sortOrder === 'name') {
        return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      }
      if (sortOrder === 'debt') {
        return (b.totalDebt || 0) - (a.totalDebt || 0);
      }
      // activity: sort by last transaction timestamp
      const aLast = Math.max(...transactions.filter((t) => t.customerId === a.id).map((t) => new Date(t.timestamp).getTime()), 0);
      const bLast = Math.max(...transactions.filter((t) => t.customerId === b.id).map((t) => new Date(t.timestamp).getTime()), 0);
      return bLast - aLast;
    });

    return result;
  }, [customers, debouncedSearchQuery, sortOrder, transactions]);

  const openCreateModal = () => {
    setEditingCustomer(null);
    setFormName('');
    setFormPhone('');
    setFormEmail('');
    setFormNotes('');
    setFormDebt('');
    setIsModalOpen(true);
  };

  const openEditModal = (c: Customer) => {
    setEditingCustomer(c);
    setFormName(c.name);
    setFormPhone(c.phone);
    setFormEmail(c.email || '');
    setFormNotes(c.notes || '');
    setFormDebt(c.totalDebt ? String(c.totalDebt) : '');
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    const parsedDebt = Math.max(0, Number(formDebt) || 0);

    if (editingCustomer) {
      updateCustomer(editingCustomer.id, {
        name: formName.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim() || undefined,
        notes: formNotes.trim() || undefined,
        totalDebt: parsedDebt,
      });
    } else {
      addCustomer({
        name: formName.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim() || undefined,
        notes: formNotes.trim() || undefined,
        totalDebt: parsedDebt,
      });
    }

    setIsModalOpen(false);
  };

  const customerTransactions = useMemo(() => {
    if (!selectedCustomerHistory) return [];
    const fromDate = dateRange.from ? new Date(dateRange.from).getTime() : null;
    const toDate = dateRange.to ? new Date(dateRange.to).getTime() + 86399999 : null;
    return transactions
      .filter((t) => {
        if (t.customerId !== selectedCustomerHistory.id) return false;
        const txTime = new Date(t.timestamp).getTime();
        return (!fromDate || txTime >= fromDate) && (!toDate || txTime <= toDate);
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [selectedCustomerHistory, transactions, dateRange]);

  return (
    <div className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-6 space-y-6 pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            {isAr ? 'حسابات العملاء والذمم' : t.customerDirectory}
          </h2>
          <span className="text-xs text-neutral-400">
            {isAr
              ? `${customers.length} حساب عميل مضاف (بدون أي حسابات افتراضية)`
              : `${customers.length} custom customer accounts configured`}
          </span>
        </div>

        <TactileButton
          variant="amber"
          size="md"
          onClick={openCreateModal}
          leftIcon={<UserPlus className="w-4 h-4" />}
          data-testid="add-customer-account-btn"
        >
          {isAr ? 'إضافة حساب عميل جديد' : t.newCustomer}
        </TactileButton>

        <TactileButton
          variant="secondary"
          size="sm"
          onClick={exportCustomersToCSV}
          leftIcon={<Download className="w-3.5 h-3.5" />}
        >
          {t.exportCustomersCsv}
        </TactileButton>
      </div>

      {/* Search Input */}
      <div className="w-full">
        <AppInput
          placeholder={
            isAr
              ? 'ابحث باسم العميل أو رقم الهاتف أو البريد الإلكتروني...'
              : 'Search by customer name, phone or email...'
          }
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="w-4 h-4" />}
          rightIcon={
            searchQuery ? (
              <button onClick={() => setSearchQuery('')} className="p-1 text-neutral-400 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            ) : undefined
          }
        />
      </div>

      {/* Sort Options */}
      <div className="flex items-center gap-1.5 bg-neutral-900 p-1 rounded-xl border border-neutral-800">
        <label className="text-[10px] font-semibold text-neutral-400 whitespace-nowrap">
          {isAr ? 'ترتيب حسب:' : 'Sort by:'}
        </label>
        {[
          { id: 'name', label: isAr ? 'الاسم' : 'Name' },
          { id: 'debt', label: isAr ? 'الدين' : 'Debt' },
          { id: 'activity', label: isAr ? 'آخر نشاط' : 'Activity' },
        ].map((s) => (
          <button
            key={s.id}
            onClick={() => {
              const next: 'name' | 'debt' | 'activity' =
                sortOrder === 'name' ? 'debt' : sortOrder === 'debt' ? 'activity' : 'name';
              setSortOrder(next);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              sortOrder === s.id
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Customers List or Empty State */}
      {filteredCustomers.length === 0 ? (
        <div
          data-testid="customers-empty-state"
          className="p-10 rounded-2xl bg-neutral-900/60 border border-dashed border-neutral-800 text-center space-y-3"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
            <Users className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-sm font-bold text-white">
              {isAr
                ? 'لا توجد أي حسابات عملاء افتراضية — القائمة فارغة'
                : 'No Customer Accounts Added Yet'}
            </h3>
            <p className="text-xs text-neutral-400">
              {isAr
                ? 'أضف حسابات عملائك الخاصة فقط لتتبع مشترياتهم وديونهم وسجل فواتيرهم.'
                : 'Add your own customer accounts to track their purchases, credit balances, and history.'}
            </p>
          </div>
          <div className="pt-1">
            <TactileButton
              variant="amber"
              size="sm"
              onClick={openCreateModal}
              leftIcon={<UserPlus className="w-4 h-4" />}
            >
              {isAr ? 'إضافة أول حساب عميل' : 'Add First Customer Account'}
            </TactileButton>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredCustomers.map((cust) => {
            const loyalty = getCustomerLoyaltyTier(cust);

            return (
              <AppCard key={cust.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-700/20 border border-amber-500/30 flex items-center justify-center font-bold text-amber-400 shrink-0">
                        {cust.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-sm text-white truncate">{cust.name}</h4>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-bold ${loyalty.badgeClassName}`}
                            title={isAr ? `درجة الولاء: ${loyalty.labelAr}` : `Loyalty tier: ${loyalty.labelEn}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${loyalty.dotClassName}`} aria-hidden="true" />
                            <span>{isAr ? loyalty.labelAr : loyalty.labelEn}</span>
                          </span>
                        </div>
                        {cust.phone && (
                          <span className="text-xs text-neutral-400 flex items-center gap-1 font-mono">
                            <Phone className="w-3 h-3 text-neutral-500" />
                            <span>{cust.phone}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 bg-amber-500/10 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded-lg text-xs font-mono font-bold shrink-0">
                      <Award className="w-3.5 h-3.5" />
                      <span>{cust.loyaltyPoints} pts</span>
                    </div>

                    {/* High Debt Warning Badge */}
                    {(Number(cust.totalDebt || 0) > 0) && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${Number(cust.totalDebt || 0) > 5000 ? 'bg-rose-950/90 text-rose-300 border border-rose-700/70' : 'bg-amber-950/80 text-amber-300 border border-amber-700/60'} flex items-center gap-1`}
                        title={
                          isAr
                            ? `عميل لديه دين مستحق: ${formatCurrency(Number(cust.totalDebt || 0), settings.currency, settings.language)}`
                            : `Customer has outstanding debt: ${formatCurrency(Number(cust.totalDebt || 0), settings.currency, settings.language)}`
                        }
                      >
                        <AlertCircle className="w-3 h-3" />
                        <span>
                          {(cust.totalDebt || 0) > 5000 ? t.highDebtCustomer : t.totalDebt}
                        </span>
                      </span>
                    )}
                  </div>

                {cust.email && (
                  <div className="text-xs text-neutral-400 flex items-center gap-1.5 mb-1.5">
                    <Mail className="w-3 h-3 text-neutral-500" />
                    <span className="truncate">{cust.email}</span>
                  </div>
                )}

                {cust.notes && (
                  <p className="text-xs text-neutral-500 bg-neutral-950/60 p-2 rounded-xl border border-neutral-850 italic">
                    "{cust.notes}"
                  </p>
                )}
              </div>

              {/* Metrics & Actions */}
              <div className="pt-3 border-t border-neutral-800 flex items-center justify-between gap-2 mt-2 flex-wrap">
                <div className="flex items-center gap-4">
                  <div>
                    <span className="text-[10px] text-neutral-500 block">{t.totalSpent}</span>
                    <span className="text-sm font-bold font-mono text-emerald-400 tabular-nums">
                      {formatCurrency(cust.totalSpent, settings.currency, settings.language)}
                    </span>
                  </div>
                  {(cust.totalDebt || 0) > 0 && (
                    <div>
                      <span className="text-[10px] text-rose-400 block font-semibold">
                        {t.totalDebt}
                      </span>
                      <span className="text-sm font-bold font-mono text-rose-400 tabular-nums">
                        {formatCurrency(cust.totalDebt || 0, settings.currency, settings.language)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <TactileButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedCustomerHistory(cust)}
                    leftIcon={<Receipt className="w-3.5 h-3.5" />}
                  >
                    {isAr ? 'السجل' : 'History'}
                  </TactileButton>

                  <TactileButton
                    variant="secondary"
                    size="sm"
                    onClick={() => printCustomerStatement(cust)}
                    leftIcon={<Print className="w-3.5 h-3.5" />}
                  >
                    {isAr ? 'بيان الحساب' : 'Statement'}
                  </TactileButton>

                  <TactileButton
                    variant="secondary"
                    size="sm"
                    onClick={() => openEditModal(cust)}
                    leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                  >
                    {isAr ? 'تعديل' : 'Edit'}
                  </TactileButton>

                  {confirmDeleteId === cust.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          deleteCustomer(cust.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold"
                      >
                        {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-1.5 py-1 rounded-lg bg-neutral-800 text-neutral-300 text-[10px]"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(cust.id)}
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-950/50 transition-colors"
                      title={
                        isAr
                          ? `حذف حساب العميل "${cust.name}" — ${t.deleteCustomerIrreversible}`
                          : `Delete Customer Account "${cust.name}" — ${t.deleteCustomerIrreversible}`
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              </AppCard>
            );
          })}
        </div>
      )}

      {/* Customer Create/Edit Modal */}
      <AppModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          editingCustomer
            ? isAr
              ? 'تعديل بيانات حساب العميل'
              : 'Edit Customer Account'
            : isAr
            ? 'إضافة حساب عميل جديد'
            : t.newCustomer
        }
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <AppInput
            label={isAr ? 'اسم صاحب الحساب / العميل *' : t.customerName}
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            required
            autoFocus
          />

          <AppInput
            label={isAr ? 'رقم الهاتف (اختياري)' : t.phone}
            type="tel"
            value={formPhone}
            onChange={(e) => setFormPhone(e.target.value)}
          />

          <AppInput
            label={isAr ? 'البريد الإلكتروني (اختياري)' : t.email}
            type="email"
            value={formEmail}
            onChange={(e) => setFormEmail(e.target.value)}
          />

          <AppInput
            label={isAr ? 'رصيد المديونية / الذمم الافتتاحي (اختياري)' : 'Opening Debt Balance (Optional)'}
            type="number"
            min="0"
            step="any"
            value={formDebt}
            onChange={(e) => setFormDebt(e.target.value)}
            placeholder="0"
          />

          <div>
            <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
              {isAr ? 'ملاحظات الحساب (اختياري)' : t.notes}
            </label>
            <textarea
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              rows={2}
              className="w-full p-3 rounded-xl bg-neutral-900 border border-neutral-800 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-amber-500"
              placeholder={isAr ? 'ملاحظات خاصة بحساب العميل...' : 'Account notes...'}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-800">
            <TactileButton variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>
              {t.cancel}
            </TactileButton>
            <TactileButton variant="amber" type="submit">
              {t.saveCustomer}
            </TactileButton>
          </div>
        </form>
      </AppModal>

      {/* Customer Transaction History Modal */}
      <AppModal
        isOpen={Boolean(selectedCustomerHistory)}
        onClose={() => setSelectedCustomerHistory(null)}
        title={
          isAr
            ? `سجل معاملات الحساب: ${selectedCustomerHistory?.name}`
            : `Purchase History: ${selectedCustomerHistory?.name}`
        }
        description={`${selectedCustomerHistory?.transactionCount || 0} ${
          isAr ? 'عملية مسجلة' : 'orders recorded'
        }`}
      >
        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
          {customerTransactions.length === 0 ? (
            <div className="text-center p-6 text-xs text-neutral-500">
              {isAr
                ? 'لا توجد فواتير سابقة مسجلة لهذا الحساب.'
                : 'No previous orders found for this customer account.'}
            </div>
          ) : (
            customerTransactions.map((tx) => (
              <div
                key={tx.id}
                className="p-3 rounded-xl bg-neutral-950/80 border border-neutral-800 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-white block">{tx.id}</span>
                  <span className="text-[11px] text-neutral-500">
                    {new Date(tx.timestamp).toLocaleString()} • {tx.items.length} items
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <span className="font-mono font-bold text-emerald-400 tabular-nums">
                      {formatCurrency(tx.grandTotal, settings.currency, settings.language)}
                    </span>
                    <span className="block text-[10px] uppercase font-mono text-neutral-400">
                      {tx.paymentMethod}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {tx.status === 'completed' &&
                      canVoidTransactions &&
                      getReturnableSaleItems(tx).some((item) => item.remainingQuantity > 0) && (
                        <TactileButton
                          variant="amber"
                          size="sm"
                          onClick={() => setReturningTxn(tx)}
                          leftIcon={<Receipt className="w-3.5 h-3.5" />}
                        >
                          {isAr ? 'استرجاع' : 'Return'}
                        </TactileButton>
                      )}
                    {(tx.status === 'completed' && (tx.debtAmount || 0) > 0 && (
                      <TactileButton
                        variant="emerald"
                        size="sm"
                        onClick={() => openDebtSettlementModal(tx)}
                        leftIcon={<CreditCard className="w-3.5 h-3.5" />}
                      >
                        {isAr ? 'تسديد دين' : 'Settle Debt'}
                      </TactileButton>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </AppModal>

      <PartialReturnModal
        transaction={returningTxn}
        onClose={() => setReturningTxn(null)}
      />

      {/* Debt Settlement Modal */}
      <AppModal
        isOpen={Boolean(settlingTxn)}
        onClose={() => setSettlingTxn(null)}
        title={
          isAr
            ? `تسديد دين الفاتورة: ${settlingTxn?.id}`
            : `Settle Invoice Debt: ${settlingTxn?.id}`
        }
        description={
          isAr
            ? `العميل: ${settlingTxn?.cashierName || ''} — الدين المتبقي: ${formatCurrency(settlingTxn?.debtAmount || 0, settings.currency, settings.language)}`
            : `Customer: ${settlingTxn?.cashierName || ''} — Remaining debt: ${formatCurrency(settlingTxn?.debtAmount || 0, settings.currency, settings.language)}`
        }
      >
        <form onSubmit={(e) => {
          e.preventDefault();
          if (settlingTxn) setConfirmingSettlementTxnId(settlingTxn.id);
        }} className="flex flex-col gap-4">
          <AppInput
            label={
              isAr ? `المبلغ المسدد (${settings.currency})` : `Amount to Pay (${settings.currency})`
            }
            type="number"
            min="0"
            step="any"
            value={settlementAmount}
            onChange={(e) => setSettlementAmount(e.target.value)}
            placeholder="0"
            required
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
                {isAr ? 'طريقة الدفع' : 'Payment Method'}
              </label>
              <select
                value={settlementPaymentMethod}
                onChange={(e) => setSettlementPaymentMethod(e.target.value as 'cash' | 'bank_transfer')}
                className="w-full p-3 rounded-xl bg-neutral-900 border border-neutral-800 text-sm text-neutral-100 focus:outline-none focus:border-amber-500"
              >
                <option value="cash">{isAr ? 'نقداً' : 'Cash'}</option>
                <option value="bank_transfer">{isAr ? 'تحويل بنكي' : 'Bank Transfer'}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
              {isAr ? 'ملاحظة التسديد (اختياري)' : 'Settlement Note (Optional)'}
            </label>
            <textarea
              value={settlementNote}
              onChange={(e) => setSettlementNote(e.target.value)}
              rows={2}
              className="w-full p-3 rounded-xl bg-neutral-900 border border-neutral-800 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-amber-500"
              placeholder={isAr ? 'ملاحظة عن التسديد...' : 'Settlement note...'}
            />
          </div>

          {settlementError && (
            <div className="p-3 rounded-xl bg-rose-900/30 border border-rose-500/30 text-rose-400 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              <span>{settlementError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-800">
            <TactileButton variant="ghost" type="button" onClick={() => setSettlingTxn(null)}>
              {t.cancel}
            </TactileButton>
            <HoldToConfirm
              onConfirm={executeConfirmedDebtSettlement}
              label={isAr ? 'تأكيد تسديد الدين' : 'Confirm Debt Settlement'}
              confirmingLabel={isAr ? 'جارٍ تأكيد التسديد...' : 'Confirming Settlement...'}
              confirmedLabel={isAr ? 'تم التسديد' : 'Settled'}
              variant="warning"
              className="px-4 py-2 text-xs min-h-[46px]"
              icon={<Check className="w-4 h-4" />}
            />
          </div>
        </form>
      </AppModal>
    </div>
  );
};
