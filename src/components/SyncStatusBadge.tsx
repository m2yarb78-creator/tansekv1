import React from 'react';
import { RefreshCw, Wifi, WifiOff, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import { SyncStatus } from '../types';

interface SyncStatusBadgeProps {
  status: SyncStatus;
  lastSyncedAt: string | null;
  isOnline: boolean;
  onSyncNow?: () => void;
}

export default function SyncStatusBadge({
  status,
  lastSyncedAt,
  isOnline,
  onSyncNow,
}: SyncStatusBadgeProps) {
  const effectiveStatus: SyncStatus = !isOnline ? 'offline' : status;

  const formattedTime = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'لم تتم المزامنة بعد';

  return (
    <div className="flex flex-wrap items-center gap-2 text-[11px] print:hidden">
      <div
        className={`px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 ${
          effectiveStatus === 'offline'
            ? 'bg-amber-50 border-amber-200 text-amber-800'
            : effectiveStatus === 'error'
            ? 'bg-red-50 border-red-200 text-red-700'
            : effectiveStatus === 'syncing'
            ? 'bg-blue-50 border-blue-200 text-blue-800'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}
      >
        {effectiveStatus === 'offline' ? (
          <>
            <WifiOff size={13} />
            <span>غير متصل بالإنترنت (حفظ محلي)</span>
          </>
        ) : effectiveStatus === 'error' ? (
          <>
            <AlertTriangle size={13} />
            <span>تعذر المزامنة</span>
          </>
        ) : effectiveStatus === 'syncing' ? (
          <>
            <RefreshCw size={13} className="animate-spin" />
            <span>جاري المزامنة اللحظية...</span>
          </>
        ) : (
          <>
            <Wifi size={13} />
            <CheckCircle2 size={13} />
            <span>متصل ومزامن لحظياً</span>
          </>
        )}
      </div>

      <div className="px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-600 font-semibold flex items-center gap-1">
        <Clock size={12} />
        <span>آخر تحديث:</span>
        <span className="font-mono">{formattedTime}</span>
      </div>

      {onSyncNow && (
        <button
          type="button"
          onClick={onSyncNow}
          className="px-3 py-1.5 rounded-xl bg-[#003366] hover:bg-blue-950 text-white font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          title="تحديث ومزامنة البيانات الآن"
        >
          <RefreshCw size={12} className={effectiveStatus === 'syncing' ? 'animate-spin' : ''} />
          <span>تحديث ومزامنة</span>
        </button>
      )}
    </div>
  );
}
