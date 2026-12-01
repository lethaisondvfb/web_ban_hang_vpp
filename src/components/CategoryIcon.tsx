import React from 'react';
import {
  BookOpen,
  NotebookPen,
  PenTool,
  FileSpreadsheet,
  Briefcase,
  FolderArchive,
  Palette,
  Highlighter,
  Package,
} from 'lucide-react';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  BookOpen,
  NotebookPen,
  PenTool,
  FileSpreadsheet,
  Briefcase,
  FolderArchive,
  Palette,
  Highlighter,
  Package,
};

export const CategoryIcon: React.FC<{ name?: string; className?: string }> = ({
  name,
  className = 'w-4 h-4',
}) => {
  const Icon = (name && iconMap[name]) || Package;
  return <Icon className={className} />;
};
