import React from 'react';
import { LANGUAGES } from '../constants';
import { LanguageCode } from '../types';

interface Props {
  selected: LanguageCode;
  onSelect: (code: LanguageCode) => void;
}

export const LanguageSelector: React.FC<Props> = ({ selected, onSelect }) => {
  return (
    <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-hide">
      {LANGUAGES.map((lang) => (
        <button
          key={lang.code}
          onClick={() => onSelect(lang.code as LanguageCode)}
          className={`px-4 py-2 rounded-full whitespace-nowrap transition-all duration-200 border ${
            selected === lang.code
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
              : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
          }`}
        >
          <span className="text-sm font-medium">{lang.name}</span>
          <span className="ml-2 text-xs opacity-80">{lang.nativeName}</span>
        </button>
      ))}
    </div>
  );
};