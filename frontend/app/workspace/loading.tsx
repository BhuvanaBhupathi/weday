import React from 'react';
import { WedaySparkLogo } from '../../components/ui/weday-illustrations';

export default function WorkspaceLoading() {
  return (
    <div className="h-screen w-screen bg-[#F5F6FA] flex flex-col items-center justify-center space-y-4 select-none">
      <div className="flex items-center space-x-2.5">
        <WedaySparkLogo className="w-9 h-9" />
        <span className="font-semibold text-2xl tracking-tight text-[#191927]">WEday</span>
      </div>
      <div className="w-5 h-5 rounded-full border-2 border-[#E8E8F0] border-t-[#6C5CE7] animate-spin" />
    </div>
  );
}
