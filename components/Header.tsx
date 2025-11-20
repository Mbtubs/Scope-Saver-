import React from 'react';
import { HardHat } from 'lucide-react';

interface HeaderProps {
  onHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onHome }) => {
  return (
    <header className="bg-secondary text-white p-4 shadow-md sticky top-0 z-50 flex items-center justify-between">
      <div className="flex items-center gap-2 cursor-pointer" onClick={onHome}>
        <div className="bg-primary-500 p-2 rounded-lg">
          <HardHat size={24} className="text-white" />
        </div>
        <h1 className="text-xl font-bold tracking-tight">ScopeSaver</h1>
      </div>
    </header>
  );
};