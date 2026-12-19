import { AlertCircle, LocateFixed, MapPin, X } from 'lucide-react';
import type { RoadIntersection } from '../types/emergencyMap';

interface ManualLocationModalProps {
  isOpen: boolean;
  reasonMessage: string;
  options: RoadIntersection[];
  selectedNodeId?: string;
  onSelectIntersection: (intersection: RoadIntersection) => void;
  onRetryGps: () => void;
  onClose: () => void;
}

export function ManualLocationModal({
  isOpen,
  reasonMessage,
  options,
  selectedNodeId,
  onSelectIntersection,
  onRetryGps,
  onClose,
}: ManualLocationModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-location-title"
      className="fixed inset-0 z-50 bg-[#0f2438]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-[#d5dde7] shadow-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e2e8f0] flex items-start justify-between gap-3">
          <div>
            <h2
              id="manual-location-title"
              className="text-lg font-bold text-[#0f2438]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Where are you starting from?
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              Tap a nearby landmark on the practice map
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close starting location picker"
            className="w-11 h-11 rounded-xl bg-[#edf1f6] hover:bg-[#e2e8f0] flex items-center justify-center text-[#475569] shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {reasonMessage && (
            <div className="flex items-start gap-2.5 bg-[#fef3c7] border border-[#f59e0b]/50 rounded-xl px-3.5 py-2.5 text-sm text-[#78350f]">
              <AlertCircle
                className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="leading-snug font-medium">{reasonMessage}</p>
            </div>
          )}

          <div className="space-y-2.5">
            {options.map((node) => {
              const isSelected = selectedNodeId === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => onSelectIntersection(node)}
                  className={`w-full text-left min-h-[60px] px-4 py-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'border-[#0d7a5f] bg-[#e6f6f1]'
                      : 'border-[#d5dde7] bg-white hover:bg-[#f4f6f9]'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected
                          ? 'bg-[#0d7a5f] text-white'
                          : 'bg-[#edf1f6] text-[#0f2438]'
                      }`}
                    >
                      <MapPin className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-bold text-[#0f2438]">
                        {node.name}
                      </p>
                      {node.description && (
                        <p className="text-xs text-[#475569] mt-0.5">
                          {node.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#0d7a5f] shrink-0">
                    {isSelected ? 'Picked' : 'Choose'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#e2e8f0] bg-[#f4f6f9] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onRetryGps}
            className="min-h-[46px] px-4 py-2 rounded-xl border border-[#93c5fd] bg-[#eff6ff] text-[#1e3a8a] hover:bg-[#dbeafe] text-sm font-bold flex items-center gap-2 transition-colors"
          >
            <LocateFixed className="w-4 h-4 text-[#1d4ed8]" aria-hidden="true" />
            <span>Try phone GPS</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] px-4 py-2 rounded-xl text-sm font-bold text-[#475569] hover:text-[#14212e]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
