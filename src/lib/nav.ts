import {
  Home,
  Scale,
  CalendarDays,
  BookOpen,
  Target,
  Zap,
  Trophy,
  Award,
  ShoppingBag,
  Egg,
  Users,
  User,
  Crown,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  tone: string; // icon colour + pastel background
  gradient: string; // used on Quick Action cards
  ready: boolean;
};

export const NAV: NavItem[] = [
  { href: "/home", label: "Home", description: "Your dashboard", icon: Home, tone: "text-blue-600 bg-blue-50", gradient: "from-blue-500 to-cyan-500", ready: true },
  { href: "/grades", label: "Grades & Weights", description: "See what you need for your target grade", icon: Scale, tone: "text-emerald-600 bg-emerald-50", gradient: "from-emerald-500 to-green-500", ready: true },
  { href: "/due-dates", label: "Due Dates", description: "Every assessment deadline in one place", icon: CalendarDays, tone: "text-sky-600 bg-sky-50", gradient: "from-sky-500 to-blue-600", ready: true },
  { href: "/practice", label: "Practice / Quick Quiz", description: "Earn XP with practice questions", icon: BookOpen, tone: "text-green-600 bg-green-50", gradient: "from-green-500 to-emerald-600", ready: true },
  { href: "/exam", label: "Exam Mode", description: "Timed practice exams", icon: Target, tone: "text-purple-600 bg-purple-50", gradient: "from-purple-500 to-violet-600", ready: true },
  { href: "/speed-race", label: "Speed Race", description: "Race other students to 10 correct", icon: Zap, tone: "text-orange-600 bg-orange-50", gradient: "from-orange-500 to-red-500", ready: true },
  { href: "/leaderboard", label: "Leaderboard", description: "See how you rank", icon: Trophy, tone: "text-amber-600 bg-amber-50", gradient: "from-amber-500 to-orange-500", ready: true },
  { href: "/achievements", label: "Achievements", description: "Unlock rewards as you study", icon: Award, tone: "text-yellow-600 bg-yellow-50", gradient: "from-yellow-500 to-amber-500", ready: true },
  { href: "/store", label: "Pet Store", description: "Spend XP on eggs", icon: ShoppingBag, tone: "text-teal-600 bg-teal-50", gradient: "from-teal-500 to-emerald-500", ready: true },
  { href: "/pets", label: "Pet Collection", description: "View your pets and eggs", icon: Egg, tone: "text-pink-600 bg-pink-50", gradient: "from-pink-500 to-rose-500", ready: true },
  { href: "/groups", label: "Study Groups", description: "Collaborate and learn together", icon: Users, tone: "text-indigo-600 bg-indigo-50", gradient: "from-indigo-500 to-blue-500", ready: true },
  { href: "/premium", label: "Premium", description: "Unlimited everything", icon: Crown, tone: "text-fuchsia-600 bg-fuchsia-50", gradient: "from-fuchsia-500 to-violet-600", ready: true },
  { href: "/profile", label: "Profile & Settings", description: "Manage your account", icon: User, tone: "text-slate-600 bg-slate-100", gradient: "from-slate-500 to-slate-600", ready: true },
];

export function navItem(href: string) {
  return NAV.find((n) => n.href === href)!;
}
