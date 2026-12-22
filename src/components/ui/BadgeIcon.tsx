import {
  Award,
  Calendar,
  Code2,
  Cpu,
  Crown,
  Database,
  Eye,
  Fingerprint,
  Flame,
  Lock,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import React from 'react';

interface BadgeIconProps {
  icon: string;
  unlocked: boolean;
  className?: string;
}

export const BadgeIcon: React.FC<BadgeIconProps> = ({
  icon,
  unlocked,
  className = 'h-6 w-6',
}) => {
  const cls = `${className} ${unlocked ? 'text-amber-300' : 'text-slate-600'}`;
  switch (icon) {
    case 'ShieldCheck':
      return <ShieldCheck className={cls} />;
    case 'Eye':
      return <Eye className={cls} />;
    case 'Lock':
      return <Lock className={cls} />;
    case 'Fingerprint':
      return <Fingerprint className={cls} />;
    case 'Code2':
      return <Code2 className={cls} />;
    case 'Database':
      return <Database className={cls} />;
    case 'Crown':
      return <Crown className={cls} />;
    case 'Zap':
      return <Zap className={cls} />;
    case 'Award':
      return <Award className={cls} />;
    case 'Flame':
      return <Flame className={cls} />;
    case 'Star':
      return <Star className={cls} />;
    case 'Calendar':
      return <Calendar className={cls} />;
    case 'Shield':
      return <Shield className={cls} />;
    case 'Sparkles':
      return <Sparkles className={cls} />;
    case 'Cpu':
      return <Cpu className={cls} />;
    default:
      return <Award className={cls} />;
  }
};
