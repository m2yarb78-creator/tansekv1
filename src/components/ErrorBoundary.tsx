import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = 'حدث خطأ غير متوقع أثناء تشغيل المنصة.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        if (String(parsed.error).toLowerCase().includes('permission')) {
          friendly =
            'انتهت صلاحية الجلسة أو لا تملك الصلاحية المطلوبة لهذا الإجراء. يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.';
        } else if (String(parsed.error).toLowerCase().includes('quota')) {
          friendly = 'تم بلوغ الحد اليومي لعمليات قاعدة البيانات. يرجى المحاولة لاحقاً.';
        } else {
          friendly = `تعذر إتمام العملية (${parsed.operationType || 'database'}).`;
        }
      }
    } catch {
      if (error?.message) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-right"
          dir="rtl"
        >
          <div className="max-w-md w-full bg-white rounded-3xl border border-red-200 shadow-lg p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-700">
              <div className="w-11 h-11 rounded-2xl bg-red-50 flex items-center justify-center shrink-0">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h2 className="font-extrabold text-base text-slate-900">
                  تنبيه نظام التنسيق
                </h2>
                <p className="text-xs text-slate-500">إدارة أبو حماد التعليمية</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed bg-red-50/50 border border-red-100 rounded-xl p-3 font-semibold">
              {this.state.message}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="w-full py-2.5 bg-[#003366] hover:bg-blue-950 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw size={14} />
              <span>إعادة تحميل المنصة</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
