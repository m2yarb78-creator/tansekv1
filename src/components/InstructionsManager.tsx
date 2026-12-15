import React, { useState } from 'react';
import {
  Instruction,
  InstructionPriority,
  STAGE_MAP,
  getStageLabel,
  SchoolStage,
} from '../types';
import {
  Megaphone,
  Plus,
  Edit2,
  Trash2,
  Search,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { motion } from 'motion/react';

interface InstructionsManagerProps {
  instructions: Instruction[];
  onSaveInstruction: (
    item: Omit<Instruction, 'createdAt' | 'updatedAt'>,
    isNew: boolean
  ) => void;
  onDeleteInstruction: (id: string) => void;
}

export default function InstructionsManager({
  instructions,
  onSaveInstruction,
  onDeleteInstruction,
}: InstructionsManagerProps) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<InstructionPriority>('هام');
  const [targetStage, setTargetStage] = useState<string>('all');
  const [isActive, setIsActive] = useState(true);
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const openAdd = () => {
    setEditingId(null);
    setTitle('');
    setBody('');
    setPriority('هام');
    setTargetStage('all');
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEdit = (inst: Instruction) => {
    setEditingId(inst.id);
    setTitle(inst.title);
    setBody(inst.body);
    setPriority(inst.priority);
    setTargetStage(inst.targetStage || 'all');
    setIsActive(inst.isActive);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;

    const isNew = !editingId;
    const id = editingId || `inst_${Date.now()}`;
    onSaveInstruction(
      {
        id,
        title: title.trim(),
        body: body.trim(),
        priority,
        targetStage,
        isActive,
      },
      isNew
    );
    setIsModalOpen(false);
    showToast(
      isNew
        ? 'تم إرسال التعليمات الرسمية وتعميمها لحظياً على المدارس!'
        : 'تم تحديث التعليمات ومزامنتها مع المدارس!'
    );
  };

  const filtered = instructions.filter((inst) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      inst.title.toLowerCase().includes(q) ||
      inst.body.toLowerCase().includes(q);
    const matchesStage = stageFilter === 'all' || inst.targetStage === stageFilter;
    const matchesPriority = priorityFilter === 'all' || inst.priority === priorityFilter;
    return matchesSearch && matchesStage && matchesPriority;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
            <Megaphone size={20} className="text-[#003366]" />
            <span>التعليمات والتوجيهات الرسمية للمدارس</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            نشر وتحديث المنشورات والتعليمات الدورية لتظهر لحظياً في بوابات مديري المدارس (للقراءة فقط)
          </p>
        </div>

        <button
          onClick={openAdd}
          className="px-4 py-2.5 bg-[#003366] hover:bg-blue-950 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
        >
          <Plus size={14} />
          <span>إصدار تعميم / تعليمات جديدة</span>
        </button>
      </div>

      {toast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="relative">
          <Search size={15} className="absolute right-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="بحث في نص أو عنوان التعليمات..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-3 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
          />
        </div>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-bold"
        >
          <option value="all">كل المراحل المستهدفة</option>
          {Object.entries(STAGE_MAP).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-bold"
        >
          <option value="all">كل درجات الأهمية</option>
          <option value="عاجل">عاجل</option>
          <option value="هام">هام</option>
          <option value="عادي">عادي</option>
        </select>
      </div>

      <div className="space-y-3">
        {filtered.map((inst) => (
          <div
            key={inst.id}
            className={`bg-white rounded-2xl border p-5 space-y-3 transition-all ${
              inst.isActive ? 'border-slate-200' : 'border-slate-200 opacity-65 bg-slate-50'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      inst.priority === 'عاجل'
                        ? 'bg-red-100 text-red-700'
                        : inst.priority === 'هام'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-50 text-[#003366]'
                    }`}
                  >
                    {inst.priority}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                    المستهدف:{' '}
                    {inst.targetStage === 'all'
                      ? 'جميع المدارس'
                      : getStageLabel(inst.targetStage as SchoolStage)}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      inst.isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {inst.isActive ? 'نشط ومعروض للمدارس' : 'مؤرشف / مخفي'}
                  </span>
                </div>
                <h3 className="font-extrabold text-slate-900 text-sm">{inst.title}</h3>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() =>
                    onSaveInstruction(
                      {
                        id: inst.id,
                        title: inst.title,
                        body: inst.body,
                        priority: inst.priority,
                        targetStage: inst.targetStage,
                        isActive: !inst.isActive,
                      },
                      false
                    )
                  }
                  className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-200 cursor-pointer"
                  title={inst.isActive ? 'إخفاء عن المدارس' : 'تفعيل العرض للمدارس'}
                >
                  {inst.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
                <button
                  onClick={() => openEdit(inst)}
                  className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-200 cursor-pointer"
                  title="تعديل"
                >
                  <Edit2 size={14} />
                </button>
                <button
                  onClick={() => {
                    onDeleteInstruction(inst.id);
                    showToast('تم حذف التعميم بنجاح.');
                  }}
                  className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg border border-red-100 cursor-pointer"
                  title="حذف"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
              {inst.body}
            </p>
            <div className="text-[10px] text-slate-400 font-mono">
              آخر تحديث: {new Date(inst.updatedAt).toLocaleString('ar-EG')}
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">
            لا توجد تعليمات مطابقة للبحث.
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-lg w-full overflow-hidden"
          >
            <div className="p-5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800 text-sm">
                {editingId ? 'تعديل التعميم الرسمي' : 'إصدار تعليمات جديدة للمدارس'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">عنوان التعميم *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: تعليمات استيفاء حصر العجز والزيادة"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">الأهمية</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as InstructionPriority)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none"
                  >
                    <option value="عادي">عادي</option>
                    <option value="هام">هام</option>
                    <option value="عاجل">عاجل</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">المرحلة المستهدفة</label>
                  <select
                    value={targetStage}
                    onChange={(e) => setTargetStage(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none"
                  >
                    <option value="all">جميع المدارس</option>
                    {Object.entries(STAGE_MAP).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">نص التعليمات *</label>
                <textarea
                  rows={4}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="اكتب التعليمات والتوجيهات التفصيلية للمدارس..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                />
              </div>

              <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>تفعيل الظهور الفوري بصفحة مديري المدارس</span>
              </label>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-lg cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#003366] text-white font-bold rounded-lg cursor-pointer"
                >
                  حفظ ونشر لحظي
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
