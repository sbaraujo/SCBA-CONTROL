import React from 'react';

export const SygmaFooter: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <footer
      className={`w-full border-t border-red-900/60 bg-[#120404]/95 text-red-100/80 no-print ${
        compact ? 'px-4 py-2 text-[11px]' : 'px-4 py-3 md:px-8 text-[11px] sm:text-xs'
      }`}
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center leading-relaxed">
        <span className="font-semibold text-amber-400">Contacto: SYGMA AIS</span>
        <span aria-hidden="true" className="text-red-700">
          -
        </span>
        <a
          href="https://www.sygmasms.com"
          target="_blank"
          rel="noopener noreferrer"
          className="text-red-100 hover:text-amber-300 underline underline-offset-2 transition-colors whitespace-nowrap"
        >
          www.sygmasms.com
        </a>
        <span aria-hidden="true" className="text-red-700">
          -
        </span>
        <a
          href="mailto:geral@sygmasms.com"
          className="text-red-100 hover:text-amber-300 underline underline-offset-2 transition-colors whitespace-nowrap"
        >
          geral@sygmasms.com
        </a>
        <span aria-hidden="true" className="text-red-700">
          -
        </span>
        <span>
          <strong className="text-amber-300">WhatsApp:</strong> Brasil &amp; LATAM{' '}
          <a
            href="https://wa.me/5512978119932"
            target="_blank"
            rel="noopener noreferrer"
            className="text-white hover:text-amber-300 underline underline-offset-2 font-mono-tabular whitespace-nowrap"
          >
            0055 12 97811-9932
          </a>{' '}
          <span aria-hidden="true" className="text-red-700">
            /
          </span>{' '}
          Europa &amp; África:{' '}
          <a
            href="https://wa.me/351915061887"
            target="_blank"
            rel="noopener noreferrer"
            className="text-white hover:text-amber-300 underline underline-offset-2 font-mono-tabular whitespace-nowrap"
          >
            +351 91506-1887
          </a>
        </span>
      </div>
    </footer>
  );
};
