import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Icon } from "@iconify/react";

const navItems = [
  {
    icon: "solar:home-2-bold-duotone",
    label: "Home",
    path: "/",
    desc: "Ask a question",
  },
  {
    icon: "solar:chat-round-dots-bold-duotone",
    label: "Chat",
    path: "/chat",
    desc: "Conversational mode",
  },
  {
    icon: "solar:upload-square-bold-duotone",
    label: "Custom Data",
    path: "/upload",
    desc: "Upload your CSV",
  },
  {
    icon: "solar:history-bold-duotone",
    label: "History",
    path: "/history",
    desc: "Past queries",
  },
  {
    icon: "solar:documents-bold-duotone",
    label: "Docs",
    path: "/documentation",
    desc: "How it works",
  },
  {
    icon: "solar:code-square-bold-duotone",
    label: "API",
    path: "/api-reference",
    desc: "API reference",
  },
];

export default function Sidebar({ collapsed, onToggle }) {
  const location = useLocation();

  return (
    <aside
      className={`
        flex flex-col h-screen sticky top-0 border-r border-white/5
        bg-[#0a0614] transition-all duration-300 ease-in-out z-40
        ${collapsed ? "w-[68px]" : "w-[220px]"}
      `}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/5">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shrink-0 shadow-lg shadow-violet-500/30">
          <Icon icon="solar:database-bold-duotone" className="text-white" width={16} />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-white font-black text-sm tracking-tight leading-none">Insight Forge</p>
            <p className="text-violet-400 text-[9px] font-bold tracking-widest uppercase mt-0.5">v2.0</p>
          </div>
        )}
      </div>

      {/* Nav Items */}
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              title={collapsed ? item.label : undefined}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group relative
                ${active
                  ? "bg-violet-500/20 text-violet-300 shadow-inner"
                  : "text-zinc-500 hover:text-zinc-200 hover:bg-white/5"
                }
              `}
            >
              <Icon
                icon={item.icon}
                width={20}
                className={`shrink-0 transition-colors ${active ? "text-violet-400" : "text-zinc-500 group-hover:text-zinc-300"}`}
              />
              {!collapsed && (
                <span className="text-sm font-medium truncate">{item.label}</span>
              )}
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-6 bg-violet-500 rounded-r-full" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Status + Toggle */}
      <div className="p-3 border-t border-white/5 space-y-2">
        {!collapsed && (
          <div className="flex items-center gap-2 px-3 py-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
              Backend Online
            </span>
          </div>
        )}
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-center gap-2 p-2 rounded-xl text-zinc-600 hover:text-zinc-300 hover:bg-white/5 transition-all"
        >
          <Icon
            icon={collapsed ? "solar:arrow-right-bold" : "solar:arrow-left-bold"}
            width={16}
          />
          {!collapsed && <span className="text-xs font-medium">Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
