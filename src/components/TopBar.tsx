import { Leaf, Upload } from 'lucide-react';

interface TopBarProps {
  onUploadClick: () => void;
  recentCount: number;
}

export function TopBar({ onUploadClick, recentCount }: TopBarProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#D8E2D6] bg-[#FFFFFF]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="flex items-center gap-2.5 text-[#112117] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] rounded-md"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#166534] text-white">
            <Leaf className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
            PLANT GUARDIAN
          </span>
        </a>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475C4E]"
        >
          <a
            href="#diagnose"
            className="hover:text-[#112117] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Diagnose
          </a>
          <a
            href="#examples"
            className="hover:text-[#112117] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Example Leaves
          </a>
          <a
            href="#photo-guide"
            className="hover:text-[#112117] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Photo Guide
          </a>
          <a
            href="#recent-scans"
            className="hover:text-[#112117] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {recentCount > 0 ? `Recent Scans (${recentCount})` : 'Recent Scans'}
          </a>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onUploadClick}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] focus-visible:ring-offset-2 cursor-pointer"
          >
            <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Upload Leaf</span>
          </button>
        </div>
      </div>
    </header>
  );
}
