import {
  DEFAULT_LEFT_CREST,
  DEFAULT_RIGHT_CREST,
  HEADER_CAPTION,
  HEADER_SUBTITLE,
  HEADER_TITLE,
} from '../constants/orgStructure';

interface ChartHeaderProps {
  leftCrestUrl: string;
  rightCrestUrl: string;
  compact?: boolean;
}

export function ChartHeader({ leftCrestUrl, rightCrestUrl, compact = false }: ChartHeaderProps) {
  const leftSrc = leftCrestUrl || DEFAULT_LEFT_CREST;
  const rightSrc = rightCrestUrl || DEFAULT_RIGHT_CREST;

  return (
    <div
      className={`flex items-center justify-between gap-4 border-b-2 border-[#0B2545] ${
        compact ? 'px-5 py-4' : 'px-6 py-5'
      } bg-white`}
    >
      <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 flex items-center justify-center rounded-full border border-[#E2E8F0] bg-white p-1 overflow-hidden">
        <img
          src={leftSrc}
          alt="Kayseri İl Emniyet Müdürlüğü Arması"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain rounded-full"
        />
      </div>

      <div className="text-center min-w-0 flex-1">
        <p className="text-[11px] sm:text-xs font-semibold text-[#475569] tracking-wide mb-1">
          {HEADER_SUBTITLE}
        </p>
        <h2 className="text-base sm:text-xl font-extrabold text-[#0B2545] tracking-tight leading-snug text-balance">
          {HEADER_TITLE}
        </h2>
        <div className="flex items-center justify-center gap-3 mt-1.5">
          <span className="h-[1px] w-8 bg-[#B08D3B]" aria-hidden="true" />
          <p className="text-[11px] sm:text-xs font-medium text-[#64748B] whitespace-nowrap">
            {HEADER_CAPTION}
          </p>
          <span className="h-[1px] w-8 bg-[#B08D3B]" aria-hidden="true" />
        </div>
      </div>

      <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 flex items-center justify-center rounded-full border border-[#E2E8F0] bg-white p-1 overflow-hidden">
        <img
          src={rightSrc}
          alt="Türk Polisi EGM 1845 Arması"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain rounded-full"
        />
      </div>
    </div>
  );
}
