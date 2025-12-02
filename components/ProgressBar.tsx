import React from 'react';

interface Props {
  points: number;
  level: number;
  nextLevelPoints: number;
}

export const ProgressBar: React.FC<Props> = ({ points, level, nextLevelPoints }) => {
  const progress = Math.min((points / nextLevelPoints) * 100, 100);

  return (
    <div className="w-full bg-white p-4 rounded-xl shadow-sm border border-slate-100 mb-6">
      <div className="flex justify-between items-end mb-2">
        <div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Current Level</span>
          <div className="text-2xl font-bold text-slate-800">{level}</div>
        </div>
        <div className="text-right">
          <span className="text-xs font-medium text-slate-500">{points} / {nextLevelPoints} XP</span>
        </div>
      </div>
      <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
    </div>
  );
};