'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import TwoPanel from '@/components/TwoPanel';
import {
  IndianRupee,
  Search,
  CreditCard,
  TrendingUp,
  FileText,
  CheckCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import api from '@/lib/api';
import { Coaching, Payment } from '@/types';
import { formatINR, formatDateStr, formatEnum } from '@/lib/utils';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { toast } from 'sonner';

const RANGES = [
  { value: 'TODAY', label: 'Today' },
  { value: 'THIS_WEEK', label: 'This Week' },
  { value: 'THIS_MONTH', label: 'This Month' },
  { value: 'THIS_YEAR', label: 'This Year' },
];

export default function SuperadminRevenuePage() {
  const [coachings, setCoachings] = useState<Coaching[]>([]);
  const [selectedCoaching, setSelectedCoaching] = useState<Coaching | null>(null);
  const [revenueData, setRevenueData] = useState<any>(null);
  const [paymentHistory, setPaymentHistory] = useState<Payment[]>([]);
  const [search, setSearch] = useState('');
  const [range, setRange] = useState('THIS_MONTH');
  const [loading, setLoading] = useState(true);

  const fetchCoachings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/superadmin/coachings');
      const list = res.data.data;
      setCoachings(list);
      if (list.length > 0) {
        selectCoaching(list.find((c: Coaching) => c.id === selectedCoaching?.id) || list[0]);
      }
    } catch (err) {
      toast.error('Failed to load coaching list');
    } finally {
      setLoading(false);
    }
  };

  const selectCoaching = async (coaching: Coaching) => {
    setSelectedCoaching(coaching);
    fetchRevenueDetails(coaching.id, range);
  };

  const fetchRevenueDetails = async (coachingId: number, selectedRange: string) => {
    try {
      const [revRes, payRes] = await Promise.all([
        api.get(`/revenue`, {
          params: { coachingId, range: selectedRange },
        }),
        api.get(`/payments`, {
          params: { coachingId },
        }),
      ]);
      setRevenueData(revRes.data.data);
      setPaymentHistory(payRes.data.data);
    } catch (err) {
      toast.error('Failed to load revenue details');
    }
  };

  useEffect(() => {
    fetchCoachings();
  }, []);

  const handleRangeChange = (newRange: string) => {
    setRange(newRange);
    if (selectedCoaching) {
      fetchRevenueDetails(selectedCoaching.id, newRange);
    }
  };

  const rangeLabel = RANGES.find((r) => r.value === range)?.label || range;

  const filteredCoachings = coachings.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.city.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          title="Revenue & Collections Audit"
          subtitle="Strict payment validation: Revenue derived solely from verified collected payments"
        />

        <main className="p-8 flex-1 overflow-hidden">
          <TwoPanel
            leftWidthClass="w-full lg:w-[340px]"
            leftPanel={
              <div className="flex flex-col h-full">
                <div className="p-4 border-b border-slate-200 bg-white space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">
                      Coaching Branches <span className="text-slate-400 font-normal">({filteredCoachings.length})</span>
                    </span>
                    <button
                      onClick={() => fetchCoachings()}
                      className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
                      title="Refresh"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search branch name, city..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto bg-slate-50 p-3 space-y-2">
                  {loading && filteredCoachings.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-400">Loading branches...</div>
                  ) : filteredCoachings.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-400">No matching branches.</div>
                  ) : (
                    filteredCoachings.map((c) => {
                      const isSelected = selectedCoaching?.id === c.id;
                      return (
                        <button
                          key={c.id}
                          onClick={() => selectCoaching(c)}
                          className={`w-full text-left p-3.5 rounded-xl border bg-white transition-all ${
                            isSelected
                              ? 'border-indigo-500 ring-2 ring-indigo-100 shadow-sm'
                              : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 font-semibold text-sm ${
                                isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {c.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-semibold text-slate-900 truncate">{c.name}</div>
                              <div className="text-xs text-slate-500 truncate">
                                {c.city}, {c.state}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 text-xs">
                            <span className="font-semibold text-emerald-700 tabular-nums">{formatINR(c.total_revenue)}</span>
                            <span className="flex items-center gap-2">
                              <span className="text-slate-500">{c.student_count || 0} students</span>
                              {c.status !== 'ACTIVE' && (
                                <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-700 font-medium">Suspended</span>
                              )}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            }
            rightPanel={
              selectedCoaching ? (
                <div className="flex flex-col h-full overflow-y-auto bg-slate-50">
                  {/* Top Header of Revenue Right Panel */}
                  <div className="px-6 py-5 border-b border-slate-200 bg-white sticky top-0 z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-lg font-bold text-slate-900">{selectedCoaching.name}</h2>
                        <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                          <CheckCircle className="w-3 h-3" />
                          Verified Audit
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 mt-0.5">
                        Collections, billing balance and payment ledger
                      </p>
                    </div>

                    {/* Date Range Selector */}
                    <div className="flex self-start xl:self-auto gap-1 bg-slate-100 border border-slate-200 p-1 rounded-lg text-xs font-medium">
                      {RANGES.map((r) => (
                        <button
                          key={r.value}
                          onClick={() => handleRangeChange(r.value)}
                          className={`px-3 py-1.5 rounded-md whitespace-nowrap transition-colors ${
                            range === r.value
                              ? 'bg-white text-indigo-700 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* Revenue Stats Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-4">
                      <StatCard
                        icon={IndianRupee}
                        tone="emerald"
                        label={`Revenue · ${rangeLabel}`}
                        value={formatINR(revenueData?.revenue)}
                        hint={`${revenueData?.paymentCount || 0} transactions`}
                      />
                      <StatCard
                        icon={FileText}
                        tone="slate"
                        label="Total Invoiced"
                        value={formatINR(revenueData?.invoices?.totalInvoiced)}
                        hint={`${revenueData?.invoices?.total || 0} invoices raised`}
                      />
                      <StatCard
                        icon={CheckCircle}
                        tone="indigo"
                        label="Settled Invoices"
                        value={`${revenueData?.invoices?.paid || 0} / ${revenueData?.invoices?.total || 0}`}
                        hint={`${formatINR(revenueData?.invoices?.totalCollected)} collected`}
                      />
                      <StatCard
                        icon={AlertCircle}
                        tone="amber"
                        label="Pending Receivables"
                        value={formatINR(revenueData?.invoices?.totalPending)}
                        hint={`${revenueData?.invoices?.unpaid || 0} unpaid · ${revenueData?.invoices?.partiallyPaid || 0} partial`}
                      />
                    </div>

                    {/* Chart: Daily / Interval Collection Trend */}
                    <div className="bg-white border border-slate-200 rounded-xl shadow-sm">
                      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">Collections Trend</h3>
                          <p className="text-xs text-slate-500">Payments received · {rangeLabel}</p>
                        </div>
                        <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
                          <TrendingUp className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="h-60 w-full p-5">
                        {revenueData?.trend && revenueData.trend.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={revenueData.trend} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `₹${v}`} />
                              <Tooltip
                                formatter={(val: any) => [formatINR(val), 'Collected']}
                                contentStyle={{
                                  backgroundColor: '#0f172a',
                                  borderRadius: '8px',
                                  color: '#fff',
                                  fontSize: '12px',
                                }}
                              />
                              <Bar dataKey="amount" fill="#10b981" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="h-full flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 text-sm text-slate-400">
                            <TrendingUp className="w-6 h-6 text-slate-300" />
                            No payments recorded in this range.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Payment Transactions Table */}
                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">
                            Payment Ledger <span className="text-slate-400 font-normal">({paymentHistory.length})</span>
                          </h3>
                          <p className="text-xs text-slate-500">Every payment recorded against invoices</p>
                        </div>
                        <CreditCard className="w-4 h-4 text-slate-400" />
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                              <th className="py-2.5 px-4 font-medium">Date</th>
                              <th className="py-2.5 px-4 font-medium">Student</th>
                              <th className="py-2.5 px-4 font-medium">Invoice No</th>
                              <th className="py-2.5 px-4 font-medium">Method</th>
                              <th className="py-2.5 px-4 font-medium">Reference</th>
                              <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {paymentHistory.map((p) => (
                              <tr key={p.id} className="hover:bg-slate-50">
                                <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{formatDateStr(p.payment_date)}</td>
                                <td className="py-3 px-4">
                                  <div className="font-medium text-slate-900">{p.student_name}</div>
                                  <div className="text-xs text-slate-400 font-mono">{p.registration_no}</div>
                                </td>
                                <td className="py-3 px-4 font-mono text-slate-700">{p.invoice_no}</td>
                                <td className="py-3 px-4">
                                  <span className="px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-700 font-medium text-xs">
                                    {formatEnum(p.payment_method)}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-slate-500 font-mono text-xs">
                                  {p.transaction_reference || '—'}
                                </td>
                                <td className="py-3 px-4 text-right font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                                  {formatINR(p.amount)}
                                </td>
                              </tr>
                            ))}
                            {paymentHistory.length === 0 && (
                              <tr>
                                <td colSpan={6} className="py-10 text-center text-sm text-slate-400">
                                  No payments recorded for this coaching institute.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center p-8 text-center text-sm text-slate-400">
                  Select a coaching branch to view its revenue.
                </div>
              )
            }
          />
        </main>
      </div>
    </div>
  );
}

const STAT_TONES = {
  emerald: { card: 'border-emerald-200', icon: 'bg-emerald-50 text-emerald-600 border-emerald-100', value: 'text-emerald-700' },
  slate: { card: 'border-slate-200', icon: 'bg-slate-50 text-slate-600 border-slate-200', value: 'text-slate-900' },
  indigo: { card: 'border-indigo-200', icon: 'bg-indigo-50 text-indigo-600 border-indigo-100', value: 'text-indigo-700' },
  amber: { card: 'border-amber-200', icon: 'bg-amber-50 text-amber-600 border-amber-100', value: 'text-amber-700' },
};

function StatCard({
  icon: Icon,
  tone,
  label,
  value,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone: keyof typeof STAT_TONES;
  label: string;
  value: string;
  hint: string;
}) {
  const styles = STAT_TONES[tone];
  return (
    <div className={`bg-white border ${styles.card} rounded-xl p-4 shadow-sm`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 truncate">{label}</span>
        <div className={`p-1.5 rounded-lg border ${styles.icon}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className={`mt-2 text-xl font-bold tabular-nums whitespace-nowrap ${styles.value}`}>{value}</div>
      <div className="mt-1 text-xs text-slate-500 truncate">{hint}</div>
    </div>
  );
}
