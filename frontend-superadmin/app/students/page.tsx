'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import SlideOver from '@/components/SlideOver';
import {
  ArrowLeft,
  Building2,
  Calendar,
  ChevronRight,
  GraduationCap,
  Layers,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  User,
  BookOpen,
} from 'lucide-react';
import api from '@/lib/api';
import { Student, Coaching } from '@/types';
import { formatINR, formatDateStr, formatEnum } from '@/lib/utils';
import { toast } from 'sonner';

const PAYMENT_FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'PAID', label: 'Paid' },
  { value: 'PARTIALLY_PAID', label: 'Partial' },
  { value: 'UNPAID', label: 'Unpaid' },
];

export default function SuperadminStudentsPage() {
  // useSearchParams needs a Suspense boundary in the App Router
  return (
    <Suspense fallback={null}>
      <StudentsScreen />
    </Suspense>
  );
}

function StudentsScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // null => coaching picker, 'all' => every coaching, otherwise a coaching id
  const scope = searchParams.get('coaching');

  const [coachings, setCoachings] = useState<Coaching[]>([]);
  const [coachingsLoading, setCoachingsLoading] = useState(true);

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL');
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const activeCoaching = scope && scope !== 'all' ? coachings.find((c) => String(c.id) === scope) : undefined;

  const goToScope = (next: string | null) => {
    setIsDrawerOpen(false);
    router.push(next ? `/students?coaching=${next}` : '/students');
  };

  useEffect(() => {
    api
      .get('/superadmin/coachings')
      .then((res) => setCoachings(res.data.data))
      .catch(() => toast.error('Failed to load coaching institutes'))
      .finally(() => setCoachingsLoading(false));
  }, []);

  // Debounce search typing
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (scope === null) return;
    let ignore = false;
    setLoading(true);
    api
      .get('/superadmin/students', {
        params: {
          search: search || undefined,
          coachingId: scope !== 'all' ? scope : undefined,
          paymentStatus: paymentStatusFilter !== 'ALL' ? paymentStatusFilter : undefined,
        },
      })
      .then((res) => {
        if (!ignore) setStudents(res.data.data);
      })
      .catch(() => {
        if (!ignore) toast.error('Failed to load students');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [scope, search, paymentStatusFilter, refreshKey]);

  const openStudent = async (id: number) => {
    if (selectedStudent?.id !== id) setSelectedStudent(null);
    setIsDrawerOpen(true);
    try {
      const res = await api.get(`/students/${id}`);
      setSelectedStudent(res.data.data);
    } catch (err) {
      toast.error('Failed to load student details');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <Header title="Students" subtitle="Browse student profiles, enrollments and fee records by institute" />

        <main className="p-8 flex-1">
          {scope === null ? (
            <CoachingPicker coachings={coachings} loading={coachingsLoading} onSelect={goToScope} />
          ) : (
            <div className="space-y-5">
              {/* Scope Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <button
                  onClick={() => goToScope(null)}
                  className="self-start p-2 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                  title="Back to institutes"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-slate-500">Students of</div>
                  <h2 className="text-lg font-bold text-slate-900 truncate">
                    {scope === 'all' ? 'All coaching institutes' : activeCoaching?.name || 'Loading...'}
                  </h2>
                </div>
                <select
                  value={scope}
                  onChange={(e) => goToScope(e.target.value)}
                  className="sm:w-64 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All coaching institutes</option>
                  {coachings.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <SummaryStrip students={students} />

              <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                {/* Toolbar */}
                <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="relative flex-1 sm:max-w-xs">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search name, reg no, contact..."
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
                    />
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
                    {PAYMENT_FILTERS.map((f) => (
                      <button
                        key={f.value}
                        onClick={() => setPaymentStatusFilter(f.value)}
                        className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                          paymentStatusFilter === f.value
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="sm:ml-auto flex items-center gap-2 text-xs text-slate-500">
                    <span>{students.length} students</span>
                    <button
                      onClick={() => setRefreshKey((k) => k + 1)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
                      title="Refresh"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* Student Table */}
                {loading && students.length === 0 ? (
                  <div className="p-12 text-center text-sm text-slate-400">Loading students...</div>
                ) : students.length === 0 ? (
                  <div className="p-12 text-center">
                    <GraduationCap className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm text-slate-500">No matching students found.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                          <th className="px-5 py-3 font-medium">Student</th>
                          {scope === 'all' && <th className="px-5 py-3 font-medium hidden lg:table-cell">Coaching</th>}
                          <th className="px-5 py-3 font-medium hidden md:table-cell">Course &amp; Batch</th>
                          <th className="px-5 py-3 font-medium hidden xl:table-cell">Contact</th>
                          <th className="px-5 py-3 font-medium hidden sm:table-cell">Fees Paid</th>
                          <th className="px-5 py-3 font-medium">Status</th>
                          <th className="w-10" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {students.map((s) => {
                          const isSelected = isDrawerOpen && selectedStudent?.id === s.id;
                          return (
                            <tr
                              key={s.id}
                              onClick={() => openStudent(s.id)}
                              className={`group cursor-pointer transition-colors ${
                                isSelected ? 'bg-indigo-50/60' : 'hover:bg-slate-50'
                              }`}
                            >
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3 min-w-0">
                                  <Avatar name={s.student_name} />
                                  <div className="min-w-0">
                                    <div className="font-semibold text-slate-900 truncate">{s.student_name}</div>
                                    <div className="text-xs text-slate-500 font-mono truncate">{s.registration_no}</div>
                                  </div>
                                </div>
                              </td>
                              {scope === 'all' && (
                                <td className="px-5 py-3.5 text-slate-600 hidden lg:table-cell">
                                  <span className="truncate block max-w-[200px]">{s.coaching_name}</span>
                                </td>
                              )}
                              <td className="px-5 py-3.5 hidden md:table-cell">
                                <div className="text-slate-800 truncate max-w-[220px]">{s.course_name || '—'}</div>
                                <div className="text-xs text-slate-500">{s.batch_id || 'No batch'}</div>
                              </td>
                              <td className="px-5 py-3.5 text-slate-600 tabular-nums hidden xl:table-cell">
                                {s.contact_no || '—'}
                              </td>
                              <td className="px-5 py-3.5 hidden sm:table-cell">
                                <FeeProgress paid={s.total_paid} billed={s.total_billed} />
                              </td>
                              <td className="px-5 py-3.5">
                                <PaymentBadge status={s.latest_payment_status} />
                              </td>
                              <td className="pr-4 text-slate-300 group-hover:text-slate-500">
                                <ChevronRight className="w-4 h-4" />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Drawer: Student Details */}
      <SlideOver isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)}>
        {!selectedStudent ? (
          <div className="flex-1 flex items-center justify-center text-sm text-slate-400">Loading student...</div>
        ) : (
          <StudentDetails student={selectedStudent} />
        )}
      </SlideOver>
    </div>
  );
}

function CoachingPicker({
  coachings,
  loading,
  onSelect,
}: {
  coachings: Coaching[];
  loading: boolean;
  onSelect: (scope: string) => void;
}) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return coachings;
    return coachings.filter((c) =>
      [c.name, c.city, c.state, c.email].some((v) => v?.toLowerCase().includes(q))
    );
  }, [coachings, query]);

  const totalStudents = coachings.reduce((sum, c) => sum + Number(c.student_count || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Choose a coaching institute</h2>
          <p className="text-sm text-slate-500">Pick an institute to view its students, or browse everyone at once.</p>
        </div>
        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Find an institute..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-sm text-slate-400">Loading institutes...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* All Coachings */}
          {!query && (
            <button
              onClick={() => onSelect('all')}
              className="group text-left p-5 rounded-xl bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <ChevronRight className="w-4 h-4 text-white/60 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
              </div>
              <div className="mt-4 font-semibold">All coaching institutes</div>
              <div className="text-sm text-indigo-100">Every student across the platform</div>
              <div className="mt-4 pt-4 border-t border-white/15 flex items-center gap-4 text-sm">
                <span>
                  <b className="tabular-nums">{totalStudents}</b> students
                </span>
                <span>
                  <b className="tabular-nums">{coachings.length}</b> institutes
                </span>
              </div>
            </button>
          )}

          {filtered.map((c) => (
            <button
              key={c.id}
              onClick={() => onSelect(String(c.id))}
              className="group text-left p-5 rounded-xl bg-white border border-slate-200 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-semibold">
                  {c.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex items-center gap-2">
                  {c.status !== 'ACTIVE' && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700">
                      Suspended
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
              <div className="mt-4 font-semibold text-slate-900 truncate">{c.name}</div>
              <div className="text-sm text-slate-500 flex items-center gap-1 truncate">
                <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                {c.city}, {c.state}
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-sm">
                <span className="text-slate-600">
                  <b className="text-slate-900 tabular-nums">{c.student_count || 0}</b> students
                </span>
                <span className="font-medium text-emerald-700 tabular-nums">{formatINR(c.total_revenue)}</span>
              </div>
            </button>
          ))}

          {filtered.length === 0 && query && (
            <div className="col-span-full p-12 text-center text-sm text-slate-500">
              No institutes match &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SummaryStrip({ students }: { students: Student[] }) {
  const billed = students.reduce((sum, s) => sum + Number(s.total_billed || 0), 0);
  const paid = students.reduce((sum, s) => sum + Number(s.total_paid || 0), 0);

  const stats = [
    { label: 'Students', value: String(students.length), color: 'text-slate-900' },
    { label: 'Total Billed', value: formatINR(billed), color: 'text-slate-900' },
    { label: 'Collected', value: formatINR(paid), color: 'text-emerald-700' },
    { label: 'Outstanding', value: formatINR(Math.max(billed - paid, 0)), color: 'text-amber-700' },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      {stats.map((stat) => (
        <div key={stat.label} className="bg-white px-5 py-4">
          <div className="text-xs text-slate-500">{stat.label}</div>
          <div className={`text-lg font-bold mt-0.5 tabular-nums ${stat.color}`}>{stat.value}</div>
        </div>
      ))}
    </div>
  );
}

function StudentDetails({ student }: { student: Student }) {
  const billed = (student.invoices || []).reduce((sum, i) => sum + Number(i.total_amount || 0), 0);
  const paid = (student.invoices || []).reduce((sum, i) => sum + Number(i.paid_amount || 0), 0);

  return (
    <>
      {/* Drawer Header */}
      <div className="px-8 pt-7 pb-6 pr-16 border-b border-slate-100">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-lg flex-shrink-0">
            {student.student_name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900">{student.student_name}</h2>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                {student.registration_no}
              </span>
            </div>
            <p className="text-sm text-slate-500 flex items-center gap-x-3 gap-y-1 mt-1 flex-wrap">
              <span className="flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5" />
                {student.coaching_name}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                Enrolled {formatDateStr(student.created_at)}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Drawer Body */}
      <div className="flex-1 overflow-y-auto px-8 py-6 space-y-8">
        {/* Fee Summary */}
        <div className="grid grid-cols-3 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {[
            { label: 'Billed', value: formatINR(billed), color: 'text-slate-900' },
            { label: 'Paid', value: formatINR(paid), color: 'text-emerald-700' },
            { label: 'Balance', value: formatINR(Math.max(billed - paid, 0)), color: 'text-amber-700' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white px-5 py-4">
              <div className="text-xs text-slate-500">{stat.label}</div>
              <div className={`text-lg font-bold mt-0.5 tabular-nums ${stat.color}`}>{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Profile */}
        <section>
          <SectionHeader title="Profile" />
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
            <InfoItem icon={User} label="Father's Name" value={student.father_name || '—'} />
            <InfoItem icon={Phone} label="Contact" value={student.contact_no || '—'} />
            <InfoItem icon={BookOpen} label="Course" value={student.course_name || '—'} />
            <InfoItem icon={Layers} label="Batch" value={student.batch_id || '—'} />
            <InfoItem
              icon={MapPin}
              label="Address"
              value={[student.address_line1, student.city_state_pin].filter(Boolean).join(', ') || '—'}
            />
          </dl>
        </section>

        {/* Invoices */}
        <section>
          <SectionHeader title={`Invoices (${student.invoices?.length || 0})`} />
          {!student.invoices || student.invoices.length === 0 ? (
            <EmptyBox text="No invoices generated for this student yet." />
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 border-b border-slate-100 bg-slate-50/60">
                    <th className="px-4 py-2.5 font-medium">Invoice</th>
                    <th className="px-4 py-2.5 font-medium">Date</th>
                    <th className="px-4 py-2.5 font-medium text-right">Total</th>
                    <th className="px-4 py-2.5 font-medium text-right">Paid</th>
                    <th className="px-4 py-2.5 font-medium text-right">Balance</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {student.invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-4 py-3 font-mono text-slate-900">{inv.invoice_no}</td>
                      <td className="px-4 py-3 text-slate-500">{formatDateStr(inv.invoice_date)}</td>
                      <td className="px-4 py-3 text-right font-medium text-slate-900 tabular-nums">
                        {formatINR(inv.total_amount)}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-700 tabular-nums">
                        {formatINR(inv.paid_amount)}
                      </td>
                      <td className="px-4 py-3 text-right text-amber-700 tabular-nums">
                        {formatINR(inv.balance_amount)}
                      </td>
                      <td className="px-4 py-3">
                        <PaymentBadge status={inv.payment_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Payments */}
        <section>
          <SectionHeader title={`Payments (${student.payments?.length || 0})`} />
          {!student.payments || student.payments.length === 0 ? (
            <EmptyBox text="No payments collected from this student yet." />
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 border-b border-slate-100 bg-slate-50/60">
                    <th className="px-4 py-2.5 font-medium">Date</th>
                    <th className="px-4 py-2.5 font-medium">Invoice</th>
                    <th className="px-4 py-2.5 font-medium">Method</th>
                    <th className="px-4 py-2.5 font-medium">Reference</th>
                    <th className="px-4 py-2.5 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {student.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 text-slate-600">{formatDateStr(p.payment_date)}</td>
                      <td className="px-4 py-3 font-mono text-slate-800">{p.invoice_no}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {formatEnum(p.payment_method)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 font-mono text-xs">{p.transaction_reference || '—'}</td>
                      <td className="px-4 py-3 text-right font-medium text-emerald-700 tabular-nums">
                        {formatINR(p.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <div className="w-9 h-9 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center flex-shrink-0 font-semibold text-sm">
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

function FeeProgress({ paid = 0, billed = 0 }: { paid?: number; billed?: number }) {
  if (!billed) return <span className="text-xs text-slate-400">Not billed</span>;
  const pct = Math.min(100, Math.round((Number(paid) / Number(billed)) * 100));
  return (
    <div className="w-40">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-medium text-slate-900 tabular-nums">{formatINR(paid)}</span>
        <span className="text-slate-400 tabular-nums">{pct}%</span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full ${pct >= 100 ? 'bg-emerald-500' : pct > 0 ? 'bg-amber-400' : 'bg-red-300'}`}
          style={{ width: `${Math.max(pct, 2)}%` }}
        />
      </div>
      <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">of {formatINR(billed)}</div>
    </div>
  );
}

const PAYMENT_BADGES: Record<string, { label: string; className: string; dot: string }> = {
  PAID: { label: 'Paid', className: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  PARTIALLY_PAID: { label: 'Partial', className: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  UNPAID: { label: 'Unpaid', className: 'bg-red-50 text-red-700', dot: 'bg-red-500' },
  OVERDUE: { label: 'Overdue', className: 'bg-red-50 text-red-700', dot: 'bg-red-500' },
  NO_INVOICE: { label: 'No invoice', className: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
};

function PaymentBadge({ status }: { status?: string }) {
  const badge = PAYMENT_BADGES[status || 'NO_INVOICE'] || PAYMENT_BADGES.NO_INVOICE;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${badge.className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
      {badge.label}
    </span>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <h3 className="text-sm font-semibold text-slate-900 mb-3">{title}</h3>;
}

function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex gap-3">
      <Icon className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
      <div className="min-w-0">
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className="text-slate-900 break-words">{value}</dd>
      </div>
    </div>
  );
}

function EmptyBox({ text }: { text: string }) {
  return (
    <div className="p-6 border border-dashed border-slate-300 rounded-xl text-center text-sm text-slate-500">
      {text}
    </div>
  );
}
