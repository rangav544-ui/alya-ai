import React, { useEffect, useState } from 'react';
import { Phone, MessageSquare, X } from 'lucide-react';
import type { PendingConfirmation } from '../types';

interface ActionConfirmModalProps {
  pending: PendingConfirmation | null;
  onConfirm: (finalTarget: string, finalPayload: string) => void;
  onCancel: () => void;
}

export const ActionConfirmModal: React.FC<ActionConfirmModalProps> = ({
  pending,
  onConfirm,
  onCancel,
}) => {
  const [target, setTarget] = useState('');
  const [payload, setPayload] = useState('');

  useEffect(() => {
    if (pending) {
      setTarget(pending.target || '');
      setPayload(pending.payload || '');
    }
  }, [pending]);

  if (!pending) return null;

  const isCall = pending.kind === 'call';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-2xl border border-cyan-400/45 bg-[#061430] p-5 shadow-[0_0_40px_rgba(14,165,233,0.35)]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-cyan-300">
            {isCall ? <Phone className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
            <h3 className="font-display text-base font-semibold text-white">
              {isCall ? 'Confirm Phone Call' : 'Confirm SMS Message'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel action"
            className="flex items-center justify-center w-9 h-9 rounded-lg text-sky-300 hover:bg-sky-900/50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-sky-200/80 mb-1">
              {isCall ? 'Phone Number / Contact' : 'Recipient Number'}
            </label>
            <input
              type="text"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="Enter phone number (e.g. +91...)"
              className="w-full rounded-xl border border-sky-400/35 bg-[#030b1e] px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-300"
            />
          </div>

          {!isCall && (
            <div>
              <label className="block text-xs text-sky-200/80 mb-1">Message Text</label>
              <textarea
                rows={3}
                value={payload}
                onChange={(e) => setPayload(e.target.value)}
                placeholder="Type your SMS message..."
                className="w-full rounded-xl border border-sky-400/35 bg-[#030b1e] px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-300 resize-none"
              />
            </div>
          )}

          <p className="text-[11px] text-sky-300/75 leading-relaxed">
            {isCall
              ? 'Alya will never dial without your permission. Tap Confirm to open your phone dialer.'
              : 'Tap Confirm to open your SMS app with this message ready to send.'}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 px-4 rounded-xl border border-sky-400/30 text-sm font-medium text-sky-200 hover:bg-sky-900/40 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(target, payload)}
            className="flex-1 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-sm font-semibold text-slate-950 cursor-pointer"
          >
            {isCall ? 'Confirm Call' : 'Open SMS'}
          </button>
        </div>
      </div>
    </div>
  );
};
