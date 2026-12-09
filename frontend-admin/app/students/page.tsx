'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import SlideOver from '@/components/SlideOver';
import Modal from '@/components/Modal';
import BillReceipt, { BillData } from '@/components/BillReceipt';
import RecordPaymentModal from '@/components/RecordPaymentModal';
import {
  Users,
  Search,
  Plus,
  Printer,
  CreditCard,
  FileText,
  Calendar,
  Phone,
  MapPin,
  RefreshCw,
  BookOpen,
  ArrowLeft,
  ChevronRight,
  Layers,
  User,
} from 'lucide-react';
import api from '@/lib/api';
import { Student, Course, Batch, CoachingSettings, Invoice } from '@/types';
import { formatINR, formatDateStr, formatEnum } from '@/lib/utils';
import { toast } from 'sonner';

export default function StudentManagementPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [settings, setSettings] = useState<CoachingSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Mode: 'view' or 'add_student' (Live Receipt Generator)
  const [isAddMode, setIsAddMode] = useState(false);

  // Live Bill Form State
  const [billForm, setBillForm] = useState<BillData>({
    invoiceNo: '',
    invoiceDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    studentName: '',
    fatherName: '',
    regNo: '',
    batchId: '',
    courseName: '',
    addr1: '',
    cityStatePin: '',
    contactNo: '',
    description: 'Course fee — Tuition & Study Materials',
    qty: 1,
    rate: 0,
    discount: 0,
  });

  const [savingStudent, setSavingStudent] = useState(false);

  // Payment Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [targetInvoiceForPayment, setTargetInvoiceForPayment] = useState<Invoice | null>(null);

  // Receipt Preview / Print Modal for existing student invoice
  const [isViewReceiptModalOpen, setIsViewReceiptModalOpen] = useState(false);
  const [viewingReceiptData, setViewingReceiptData] = useState<BillData | null>(null);

  // Fetch initial courses, batches, and institute settings
  const fetchAuxiliaryData = async () => {
    // Load independently so one failing request doesn't wipe out the others
    const [cRes, bRes, sRes] = await Promise.allSettled([
      api.get('/courses'),
      api.get('/batches'),
      api.get('/settings'),
    ]);
    if (cRes.status === 'fulfilled') setCourses(cRes.value.data.data || []);
    else toast.error('Failed to load courses');
    if (bRes.status === 'fulfilled') setBatches(bRes.value.data.data || []);
    if (sRes.status === 'fulfilled') setSettings(sRes.value.data.data || null);
  };

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await api.get('/students', {
        params: {
          search,
          course: courseFilter !== 'ALL' ? courseFilter : undefined,
          batch: batchFilter !== 'ALL' ? batchFilter : undefined,
          paymentStatus: paymentFilter !== 'ALL' ? paymentFilter : undefined,
        },
      });
      setStudents(res.data.data || []);
    } catch (err) {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentDetails = async (id: number) => {
    try {
      const res = await api.get(`/students/${id}`);
      setSelectedStudent(res.data.data);
    } catch (err) {
      toast.error('Failed to load student details');
    }
  };

  const openStudent = (id: number) => {
    if (selectedStudent?.id !== id) setSelectedStudent(null);
    setIsDrawerOpen(true);
    fetchStudentDetails(id);
  };

  useEffect(() => {
    fetchAuxiliaryData();
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [search, courseFilter, batchFilter, paymentFilter]);

  // Generate sensible next default invoice and reg no
  const initNewStudentForm = () => {
    const today = new Date();
    const due = new Date();
    due.setDate(due.getDate() + 14);

    const year = today.getFullYear();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const prefix = 'ITB';

    setBillForm({
      invoiceNo: `INV-${prefix}-${year}-${randomSuffix}`,
      invoiceDate: today.toISOString().slice(0, 10),
      dueDate: due.toISOString().slice(0, 10),
      studentName: '',
      fatherName: '',
      regNo: `${prefix}/${year}/${randomSuffix}`,
      batchId: batches.length > 0 ? batches[0].batch_id_code : '',
      courseName: courses.length > 0 ? courses[0].course_name : '',
      addr1: '',
      cityStatePin: '',
      contactNo: '',
      description: 'Course fee — Admission & Complete Study Module',
      qty: 1,
      rate: courses.length > 0 && courses[0].default_fee ? courses[0].default_fee : 15000,
      discount: 0,
    });
    setIsDrawerOpen(false);
    setIsAddMode(true);
  };

  // When course changes in the form, update default fee if available
  const handleCourseChange = (selectedCourseName: string) => {
    const courseObj = courses.find((c) => c.course_name === selectedCourseName);
    setBillForm((prev) => ({
      ...prev,
      courseName: selectedCourseName,
      rate: courseObj?.default_fee ? courseObj.default_fee : prev.rate,
    }));
  };

  // Submit Save Student & Invoice (Transactional Backend)
  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!billForm.studentName.trim()) {
      toast.error('Student Name is required');
      return;
    }
    if (!billForm.invoiceNo.trim() || !billForm.regNo.trim()) {
      toast.error('Invoice Number and Registration Number are required');
      return;
    }

    try {
      setSavingStudent(true);
      const res = await api.post('/students', {
        invoice_no: billForm.invoiceNo,
        invoice_date: billForm.invoiceDate,
        due_date: billForm.dueDate,
        student_name: billForm.studentName,
        father_name: billForm.fatherName,
        registration_no: billForm.regNo,
        batch_id: billForm.batchId,
        course_name: billForm.courseName,
        address_line1: billForm.addr1,
        city_state_pin: billForm.cityStatePin,
        contact_no: billForm.contactNo,
        description: billForm.description,
        quantity: billForm.qty,
        rate: billForm.rate,
        discount: billForm.discount,
      });

      toast.success('Student registered and invoice generated successfully!');
      setIsAddMode(false);
      fetchStudents();
      openStudent(res.data.data.student.id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save student');
    } finally {
      setSavingStudent(false);
    }
  };

  // Trigger print
  const handlePrint = () => {
    window.print();
  };

  // Open existing invoice in printable receipt modal
  const openInvoiceReceipt = (inv: Invoice) => {
    if (!selectedStudent) return;
    const item = inv.items && inv.items.length > 0 ? inv.items[0] : null;
    setViewingReceiptData({
      invoiceNo: inv.invoice_no,
      invoiceDate: inv.invoice_date,
      dueDate: inv.due_date,
      studentName: selectedStudent.student_name,
      fatherName: selectedStudent.father_name || '',
      regNo: selectedStudent.registration_no,
      batchId: selectedStudent.batch_id || '',
      courseName: selectedStudent.course_name || '',
      addr1: selectedStudent.address_line1 || '',
      cityStatePin: selectedStudent.city_state_pin || '',
      contactNo: selectedStudent.contact_no || '',
      description: item?.description || 'Course Tuition Fee',
      qty: item?.quantity || 1,
      rate: item?.rate || inv.subtotal,
      discount: inv.discount,
    });
    setIsViewReceiptModalOpen(true);
  };

  // The detail endpoint doesn't return totals, so derive them from the invoices
  const studentBilled = (selectedStudent?.invoices || []).reduce((sum, i) => sum + Number(i.total_amount || 0), 0);
  const studentPaid = (selectedStudent?.invoices || []).reduce((sum, i) => sum + Number(i.paid_amount || 0), 0);
  const pendingInvoice = selectedStudent?.invoices?.find((i) => i.payment_status !== 'PAID') || null;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          title="Student Admissions &amp; Billing"
          subtitle="Complete student enrollment, live receipt generator, and payment ledger"
          actionButton={
            !isAddMode && (
              <button
                onClick={initNewStudentForm}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Student
              </button>
            )
          }
        />

        {/* ========================================================================= */}
        {/* ADD STUDENT MODE: LIVE BILL GENERATOR INTERFACE (Section 10 Reference) */}
        {/* ========================================================================= */}
        {isAddMode ? (
          <main className="p-8 flex-1 overflow-y-auto">
            {/* Action Bar on Top of Generator */}
            <div className="no-print mb-6 flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <button
                type="button"
                onClick={() => setIsAddMode(false)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Student Management
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print / Download Bill
                </button>
                <button
                  type="button"
                  onClick={handleSaveStudent}
                  disabled={savingStudent}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {savingStudent ? 'Saving Student...' : 'Save Student'}
                </button>
              </div>
            </div>

            {/* Full-width form, live receipt preview below */}
            <div className="space-y-6">
              {/* Student Details */}
              <FormCard title="Student Details" description="Who is being admitted and to which course">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-4">
                  <Field label="Student Name" required>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rahul Sharma"
                      value={billForm.studentName}
                      onChange={(e) => setBillForm({ ...billForm, studentName: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="Father's Name">
                    <input
                      type="text"
                      value={billForm.fatherName}
                      onChange={(e) => setBillForm({ ...billForm, fatherName: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="Registration No." required>
                    <input
                      type="text"
                      required
                      value={billForm.regNo}
                      onChange={(e) => setBillForm({ ...billForm, regNo: e.target.value })}
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </Field>
                  <Field
                    label="Course"
                    required
                    hint={
                      courses.length === 0
                        ? 'No courses allotted to this institute yet. Please contact the Superadmin.'
                        : undefined
                    }
                  >
                    <select
                      required
                      value={billForm.courseName}
                      onChange={(e) => handleCourseChange(e.target.value)}
                      className={INPUT_CLASS}
                    >
                      <option value="">Select allotted course</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.course_name}>
                          {c.course_name} {c.duration ? `(${c.duration})` : ''} — ₹
                          {Number(c.default_fee).toLocaleString('en-IN')}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Batch">
                    <select
                      value={billForm.batchId}
                      onChange={(e) => setBillForm({ ...billForm, batchId: e.target.value })}
                      className={INPUT_CLASS}
                    >
                      <option value="">No batch (optional)</option>
                      {batches.map((b) => (
                        <option key={b.id} value={b.batch_id_code}>
                          {b.batch_id_code} — {b.batch_name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Contact No.">
                    <input
                      type="text"
                      value={billForm.contactNo}
                      onChange={(e) => setBillForm({ ...billForm, contactNo: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="Address Line 1" className="md:col-span-2 xl:col-span-2">
                    <input
                      type="text"
                      value={billForm.addr1}
                      onChange={(e) => setBillForm({ ...billForm, addr1: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="City, State - PIN">
                    <input
                      type="text"
                      value={billForm.cityStatePin}
                      onChange={(e) => setBillForm({ ...billForm, cityStatePin: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </Field>
                </div>
              </FormCard>

              {/* Invoice & Fee */}
              <FormCard title="Invoice & Fee" description="Billing details printed on the receipt">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-x-5 gap-y-4">
                  <Field label="Invoice No.">
                    <input
                      type="text"
                      value={billForm.invoiceNo}
                      onChange={(e) => setBillForm({ ...billForm, invoiceNo: e.target.value })}
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </Field>
                  <Field label="Invoice Date">
                    <input
                      type="date"
                      value={billForm.invoiceDate}
                      onChange={(e) => setBillForm({ ...billForm, invoiceDate: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="Due Date">
                    <input
                      type="date"
                      value={billForm.dueDate}
                      onChange={(e) => setBillForm({ ...billForm, dueDate: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <div className="hidden xl:block" />
                  <Field label="Description" className="md:col-span-2">
                    <input
                      type="text"
                      value={billForm.description}
                      onChange={(e) => setBillForm({ ...billForm, description: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="Quantity">
                    <input
                      type="number"
                      min="1"
                      value={billForm.qty}
                      onChange={(e) =>
                        setBillForm({ ...billForm, qty: Math.max(1, parseInt(e.target.value, 10) || 1) })
                      }
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="Rate (₹)">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={billForm.rate}
                      onChange={(e) =>
                        setBillForm({ ...billForm, rate: Math.max(0, parseFloat(e.target.value) || 0) })
                      }
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="Discount (₹)">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={billForm.discount}
                      onChange={(e) =>
                        setBillForm({ ...billForm, discount: Math.max(0, parseFloat(e.target.value) || 0) })
                      }
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <div className="md:col-span-2 xl:col-span-3 flex items-end">
                    <div className="w-full flex items-center justify-between gap-4 px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                      <span className="text-sm text-emerald-800">Net payable</span>
                      <span className="text-lg font-bold text-emerald-700 tabular-nums">
                        {formatINR(Math.max(billForm.qty * billForm.rate - billForm.discount, 0))}
                      </span>
                    </div>
                  </div>
                </div>
              </FormCard>

              {/* Live Receipt Preview */}
              <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                <div className="no-print px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Live Bill Preview</h2>
                    <p className="text-xs text-slate-500">
                      Updates as you type. In the print dialog, choose <b>Save as PDF</b> to download an A4 bill.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print
                  </button>
                </div>
                <div className="bg-slate-100 p-6 overflow-x-auto flex justify-center">
                  <BillReceipt billData={billForm} settings={settings} />
                </div>
              </section>
            </div>
          </main>
        ) : (
          /* ========================================================================= */
          /* REGULAR VIEW MODE: STUDENT TABLE + DETAIL DRAWER */
          /* ========================================================================= */
          <main className="p-8 flex-1 space-y-5">
            <SummaryStrip students={students} />

            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              {/* Toolbar */}
              <div className="px-5 py-4 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center gap-3">
                <div className="relative flex-1 xl:max-w-xs">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search student, reg no, phone..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition-colors"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={courseFilter}
                    onChange={(e) => setCourseFilter(e.target.value)}
                    className="max-w-[200px] px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="ALL">All courses</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.course_name}>
                        {c.course_name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={batchFilter}
                    onChange={(e) => setBatchFilter(e.target.value)}
                    className="max-w-[180px] px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="ALL">All batches</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.batch_id_code}>
                        {b.batch_id_code}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg text-xs">
                    {PAYMENT_FILTERS.map((f) => (
                      <button
                        key={f.value}
                        onClick={() => setPaymentFilter(f.value)}
                        className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                          paymentFilter === f.value
                            ? 'bg-white text-emerald-700 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="xl:ml-auto flex items-center gap-2 text-xs text-slate-500">
                  <span>{students.length} students</span>
                  <button
                    onClick={() => fetchStudents()}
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
                  <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-500 mb-3">No students found.</p>
                  <button
                    onClick={initNewStudentForm}
                    className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Student
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-slate-500 bg-slate-50 border-b border-slate-200">
                        <th className="px-5 py-3 font-medium">Student</th>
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
                              isSelected ? 'bg-emerald-50/60' : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center flex-shrink-0 font-semibold text-sm">
                                  {s.student_name.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-900 truncate">{s.student_name}</div>
                                  <div className="text-xs text-slate-500 font-mono truncate">{s.registration_no}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-3.5 hidden md:table-cell">
                              <div className="text-slate-800 truncate max-w-[260px]">{s.course_name || '—'}</div>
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
          </main>
        )}
      </div>

      {/* Drawer: Student Details */}
      <SlideOver
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        dismissible={!isPaymentModalOpen && !isViewReceiptModalOpen}
      >
        {!selectedStudent ? (
          <div className="flex-1 flex items-center justify-center text-sm text-slate-400">Loading student...</div>
        ) : (
          <>
            {/* Drawer Header */}
            <div className="px-8 pt-7 pb-6 pr-16 border-b border-slate-200">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-lg flex-shrink-0">
                  {selectedStudent.student_name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-bold text-slate-900">{selectedStudent.student_name}</h2>
                    <span className="text-xs font-mono px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-700">
                      {selectedStudent.registration_no}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 flex items-center gap-x-3 gap-y-1 mt-1 flex-wrap">
                    <span className="flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      {selectedStudent.course_name || 'No course'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Admitted {formatDateStr(selectedStudent.created_at)}
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {pendingInvoice && (
                  <button
                    onClick={() => {
                      setTargetInvoiceForPayment(pendingInvoice);
                      setIsPaymentModalOpen(true);
                    }}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    Record Payment
                  </button>
                )}
                {selectedStudent.invoices && selectedStudent.invoices.length > 0 && (
                  <button
                    onClick={() => openInvoiceReceipt(selectedStudent.invoices![0])}
                    className="px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Latest Bill
                  </button>
                )}
              </div>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto bg-slate-50 px-8 py-6 space-y-6">
              {/* Fee Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FeeStat label="Total Invoiced" value={formatINR(studentBilled)} tone="slate" />
                <FeeStat label="Total Paid" value={formatINR(studentPaid)} tone="emerald" />
                <FeeStat label="Balance Due" value={formatINR(Math.max(studentBilled - studentPaid, 0))} tone="amber" />
              </div>

              {/* Profile */}
              <DrawerCard title="Profile">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 p-5 text-sm">
                  <InfoItem icon={User} label="Father's Name" value={selectedStudent.father_name || '—'} />
                  <InfoItem icon={Phone} label="Contact" value={selectedStudent.contact_no || '—'} />
                  <InfoItem icon={BookOpen} label="Course" value={selectedStudent.course_name || '—'} />
                  <InfoItem icon={Layers} label="Batch" value={selectedStudent.batch_id || '—'} />
                  <InfoItem
                    icon={MapPin}
                    label="Address"
                    value={
                      [selectedStudent.address_line1, selectedStudent.city_state_pin].filter(Boolean).join(', ') || '—'
                    }
                  />
                  <InfoItem icon={Calendar} label="Admission Date" value={formatDateStr(selectedStudent.created_at)} />
                </dl>
              </DrawerCard>

              {/* Invoices */}
              <DrawerCard title={`Invoices (${selectedStudent.invoices?.length || 0})`} icon={FileText}>
                {!selectedStudent.invoices || selectedStudent.invoices.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-400">No invoices generated.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                          <th className="py-2.5 px-4 font-medium">Invoice</th>
                          <th className="py-2.5 px-4 font-medium">Date</th>
                          <th className="py-2.5 px-4 font-medium">Due</th>
                          <th className="py-2.5 px-4 font-medium text-right">Total</th>
                          <th className="py-2.5 px-4 font-medium text-right">Balance</th>
                          <th className="py-2.5 px-4 font-medium">Status</th>
                          <th className="py-2.5 px-4" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedStudent.invoices.map((inv) => (
                          <tr key={inv.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4 font-mono text-slate-900 whitespace-nowrap">{inv.invoice_no}</td>
                            <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{formatDateStr(inv.invoice_date)}</td>
                            <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{formatDateStr(inv.due_date)}</td>
                            <td className="py-3 px-4 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                              {formatINR(inv.total_amount)}
                            </td>
                            <td className="py-3 px-4 text-right text-amber-700 tabular-nums whitespace-nowrap">
                              {formatINR(inv.balance_amount)}
                            </td>
                            <td className="py-3 px-4">
                              <PaymentBadge status={inv.payment_status} />
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => openInvoiceReceipt(inv)}
                                  className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                                  title="Print / View Receipt"
                                >
                                  <Printer className="w-4 h-4" />
                                </button>
                                {inv.payment_status !== 'PAID' && (
                                  <button
                                    onClick={() => {
                                      setTargetInvoiceForPayment(inv);
                                      setIsPaymentModalOpen(true);
                                    }}
                                    className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                                    title="Record Payment"
                                  >
                                    <CreditCard className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </DrawerCard>

              {/* Payments */}
              <DrawerCard title={`Payments (${selectedStudent.payments?.length || 0})`} icon={CreditCard}>
                {!selectedStudent.payments || selectedStudent.payments.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-400">No payments recorded yet.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                          <th className="py-2.5 px-4 font-medium">Date</th>
                          <th className="py-2.5 px-4 font-medium">Invoice</th>
                          <th className="py-2.5 px-4 font-medium">Method</th>
                          <th className="py-2.5 px-4 font-medium">Reference</th>
                          <th className="py-2.5 px-4 font-medium">Notes</th>
                          <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedStudent.payments.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{formatDateStr(p.payment_date)}</td>
                            <td className="py-3 px-4 font-mono text-slate-800 whitespace-nowrap">{p.invoice_no}</td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 rounded border border-slate-200 bg-slate-50 font-medium text-xs text-slate-700">
                                {formatEnum(p.payment_method)}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-500">{p.transaction_reference || '—'}</td>
                            <td className="py-3 px-4 text-slate-500">{p.notes || '—'}</td>
                            <td className="py-3 px-4 text-right font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                              {formatINR(p.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </DrawerCard>
            </div>
          </>
        )}
      </SlideOver>

      {/* Payment Recording Modal */}
      <RecordPaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        invoice={targetInvoiceForPayment}
        onSuccess={() => {
          if (selectedStudent) fetchStudentDetails(selectedStudent.id);
          fetchStudents();
        }}
      />

      {/* Invoice Receipt Modal (For View & Print) */}
      <Modal
        isOpen={isViewReceiptModalOpen}
        onClose={() => setIsViewReceiptModalOpen(false)}
        title="Student Fee Invoice Receipt"
        subtitle={`Invoice No: ${viewingReceiptData?.invoiceNo}`}
        maxWidth="max-w-4xl"
      >
        <div className="space-y-4">
          <div className="flex justify-end gap-3 no-print">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Receipt (A4)
            </button>
          </div>

          <div className="overflow-x-auto flex justify-center bg-slate-100 p-4 rounded-xl border border-slate-200">
            {viewingReceiptData && (
              <BillReceipt billData={viewingReceiptData} settings={settings} />
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}

const INPUT_CLASS =
  'w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-colors';

function FormCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="no-print bg-white border border-slate-200 rounded-xl shadow-sm">
      <div className="px-6 py-4 border-b border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-500">{description}</p>
      </div>
      <div className="p-6">{children}</div>
    </section>
  );
}

function Field({
  label,
  required,
  hint,
  className = '',
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-amber-600 mt-1">{hint}</p>}
    </div>
  );
}

const PAYMENT_FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'PAID', label: 'Paid' },
  { value: 'PARTIALLY_PAID', label: 'Partial' },
  { value: 'UNPAID', label: 'Unpaid' },
];

const PAYMENT_BADGES: Record<string, { label: string; className: string; dot: string }> = {
  PAID: { label: 'Paid', className: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  PARTIALLY_PAID: { label: 'Partial', className: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  UNPAID: { label: 'Unpaid', className: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500' },
  OVERDUE: { label: 'Overdue', className: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500' },
  NO_INVOICE: { label: 'No invoice', className: 'bg-slate-50 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
};

function PaymentBadge({ status }: { status?: string }) {
  const badge = PAYMENT_BADGES[status || 'NO_INVOICE'] || PAYMENT_BADGES.NO_INVOICE;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full border whitespace-nowrap ${badge.className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
      {badge.label}
    </span>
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

function SummaryStrip({ students }: { students: Student[] }) {
  const billed = students.reduce((sum, s) => sum + Number(s.total_billed || 0), 0);
  const paid = students.reduce((sum, s) => sum + Number(s.total_paid || 0), 0);
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <FeeStat label="Students" value={String(students.length)} tone="slate" />
      <FeeStat label="Total Billed" value={formatINR(billed)} tone="slate" />
      <FeeStat label="Collected" value={formatINR(paid)} tone="emerald" />
      <FeeStat label="Outstanding" value={formatINR(Math.max(billed - paid, 0))} tone="amber" />
    </div>
  );
}

const FEE_STAT_TONES = {
  slate: { border: 'border-slate-200', accent: 'bg-slate-300', value: 'text-slate-900' },
  emerald: { border: 'border-emerald-200', accent: 'bg-emerald-500', value: 'text-emerald-700' },
  amber: { border: 'border-amber-200', accent: 'bg-amber-400', value: 'text-amber-700' },
};

function FeeStat({ label, value, tone }: { label: string; value: string; tone: keyof typeof FEE_STAT_TONES }) {
  const styles = FEE_STAT_TONES[tone];
  return (
    <div className={`relative bg-white border ${styles.border} rounded-xl px-5 py-4 shadow-sm overflow-hidden`}>
      <span className={`absolute left-0 top-0 bottom-0 w-1 ${styles.accent}`} />
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={`text-lg font-bold mt-0.5 tabular-nums whitespace-nowrap ${styles.value}`}>{value}</div>
    </div>
  );
}

function DrawerCard({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
        {Icon && <Icon className="w-4 h-4 text-slate-400" />}
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      </div>
      {children}
    </section>
  );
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
        <dd className="text-slate-900 font-medium break-words">{value}</dd>
      </div>
    </div>
  );
}
