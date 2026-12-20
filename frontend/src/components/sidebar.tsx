
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import {
  LayoutDashboard,
  Users,
  Radio,
  History,
  Settings,
  Clapperboard,
} from "lucide-react";


const menuItems = [
  {
    label: "Visão geral",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    label: "Amigos",
    href: "/amigos",
    icon: Users,
  },
  {
    label: "Salas",
    href: "/salas",
    icon: Radio,
  },
  {
    label: "Histórico",
    href: "/historico",
    icon: History,
  },
  {
    label: "Configurações",
    href: "/configuracoes",
    icon: Settings,
  },
];

function SidebarContent() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <Link href="/" className="brand">
        <div className="brand-icon">
          <Clapperboard size={22} />
        </div>

        <div>
          <strong>Cinema</strong>
          <span>ENTRE AMIGOS</span>
        </div>
      </Link>

      <div className="menu-label">MENU PRINCIPAL</div>

      <nav className="navigation">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-item ${active ? "active" : ""}`}
            >
              <Icon size={19} strokeWidth={1.8} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="status-indicator" />
        <span>Ambiente pessoal</span>
      </div>
    </aside>
  );
}

export default function Sidebar() {
  return (
    <Suspense
      fallback={
        <aside className="sidebar" />
      }
    >
      <SidebarContent />
    </Suspense>
  );
}
