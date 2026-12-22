"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Calculator, CalendarDays, DollarSign, BarChart3, ChefHat, ShoppingCart, Store, PanelLeft, PanelLeftClose, Droplets, Wallet } from "lucide-react";
import { useSidebar } from "./SidebarContext";
import { IS_FAZON_MODE } from "@/lib/business-mode";

export default function Topbar() {
  const [role, setRole] = useState<string | null>(null);
  const { isOpen, toggleSidebar } = useSidebar();
  const supabase = createClient();

  useEffect(() => {
    async function loadUser() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setRole('admin');
      }
    }
    loadUser();
  }, []);

  const isCocina = role === 'cocina';

  return (
    <header className="h-16 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-3 md:px-6 flex items-center justify-between shadow-xs sticky top-0 z-30">
      <div className="flex items-center min-w-0 flex-1 mr-2 md:mr-4">
        {/* Toggle Sidebar Button */}
        <button
          onClick={toggleSidebar}
          className="mr-2.5 p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-black shrink-0 shadow-2xs group"
          title={isOpen ? "Ocultar menú lateral" : "Mostrar menú lateral"}
          aria-label="Abrir o cerrar menú"
        >
          {isOpen ? (
            <PanelLeftClose size={18} className="text-slate-500 group-hover:text-indigo-600 transition-colors" />
          ) : (
            <PanelLeft size={18} className="text-indigo-600" />
          )}
          <span className="hidden sm:inline text-[10px] font-black uppercase tracking-wider text-slate-600 group-hover:text-indigo-600">
            {isOpen ? 'Ocultar' : 'Menú'}
          </span>
        </button>

        {/* Mobile Mini Brand */}
        <div className="flex md:hidden items-center gap-2 min-w-0">
          <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black text-xs shadow-xs shrink-0">
            SC
          </div>
          <span className="font-black text-xs tracking-tight text-slate-900 uppercase italic truncate">
            Super Catering
          </span>
        </div>

        {/* Desktop Favourites Buttons in 1 single clean row */}
        <div className="hidden md:flex items-center gap-2 overflow-x-auto py-1 scrollbar-none flex-nowrap">
          <Link 
            href="/produccion" 
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-700 rounded-xl text-[10px] font-black uppercase tracking-wider border border-rose-100 hover:bg-rose-100 transition-all shadow-2xs shrink-0 whitespace-nowrap"
            title={IS_FAZON_MODE ? "Pedido Graciela" : "Consolidado Cocina"}
          >
            <ChefHat size={13} /> {IS_FAZON_MODE ? "Pedido Graciela" : "Consolidado Cocina"}
          </Link>

          {IS_FAZON_MODE ? (
            <>
              <Link 
                href="/settings/eventos" 
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-xl text-[10px] font-black uppercase tracking-wider border border-emerald-100 hover:bg-emerald-100 transition-all shadow-2xs shrink-0 whitespace-nowrap"
                title="Gestión de Eventos"
              >
                <CalendarDays size={13} /> Gestión de Eventos
              </Link>

              <Link 
                href="/ventas-online" 
                className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 text-teal-700 rounded-xl text-[10px] font-black uppercase tracking-wider border border-teal-100 hover:bg-teal-100 transition-all shadow-2xs shrink-0 whitespace-nowrap"
                title="Ventas Online"
              >
                <Store size={13} /> Ventas Online
              </Link>

              <Link 
                href="/ventas-evento" 
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-700 rounded-xl text-[10px] font-black uppercase tracking-wider border border-amber-100 hover:bg-amber-100 transition-all shadow-2xs shrink-0 whitespace-nowrap"
                title="Ventas por Evento"
              >
                <DollarSign size={13} /> Ventas por Evento
              </Link>

              <Link 
                href="/inventario/stock" 
                className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 text-sky-700 rounded-xl text-[10px] font-black uppercase tracking-wider border border-sky-100 hover:bg-sky-100 transition-all shadow-2xs shrink-0 whitespace-nowrap"
                title="Stock de Bebidas"
              >
                <Droplets size={13} /> Stock Bebidas
              </Link>

              {!isCocina && (
                <Link 
                  href="/finanzas" 
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-xl text-[10px] font-black uppercase tracking-wider border border-indigo-100 hover:bg-indigo-100 transition-all shadow-2xs shrink-0 whitespace-nowrap"
                  title="Caja Simplificada"
                >
                  <Wallet size={13} /> Caja
                </Link>
              )}
            </>
          ) : (
            <>
              <Link 
                href="/inventario/ordenes-compra" 
                className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 text-sky-700 rounded-xl text-[10px] font-black uppercase tracking-wider border border-sky-100 hover:bg-sky-100 transition-all shadow-2xs shrink-0 whitespace-nowrap"
                title="Órdenes de Compra"
              >
                <ShoppingCart size={13} /> Órdenes de Compra
              </Link>

              <Link 
                href="/inventario/proyeccion" 
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-xl text-[10px] font-black uppercase tracking-wider border border-indigo-100 hover:bg-indigo-100 transition-all shadow-2xs shrink-0 whitespace-nowrap"
                title="Proyección de Insumos"
              >
                <Calculator size={13} /> Proyección de Insumos
              </Link>

              <Link 
                href="/settings/eventos" 
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-xl text-[10px] font-black uppercase tracking-wider border border-emerald-100 hover:bg-emerald-100 transition-all shadow-2xs shrink-0 whitespace-nowrap"
                title="Gestión de Eventos"
              >
                <CalendarDays size={13} /> Gestión de Eventos
              </Link>

              <Link 
                href="/ventas-online" 
                className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 text-teal-700 rounded-xl text-[10px] font-black uppercase tracking-wider border border-teal-100 hover:bg-teal-100 transition-all shadow-2xs shrink-0 whitespace-nowrap"
                title="Ventas Online"
              >
                <Store size={13} /> Ventas Online
              </Link>

              <Link 
                href="/ventas-evento" 
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-700 rounded-xl text-[10px] font-black uppercase tracking-wider border border-amber-100 hover:bg-amber-100 transition-all shadow-2xs shrink-0 whitespace-nowrap"
                title="Ventas por Evento"
              >
                <DollarSign size={13} /> Ventas por Evento
              </Link>
            </>
          )}

          {!isCocina && (
            <Link 
              href="/informes" 
              className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-50 text-violet-700 rounded-xl text-[10px] font-black uppercase tracking-wider border border-violet-100 hover:bg-violet-100 transition-all shadow-2xs shrink-0 whitespace-nowrap"
              title="Central de Informes"
            >
              <BarChart3 size={13} /> Central de Informes
            </Link>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button className="h-9 w-9 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50 transition-all flex items-center justify-center cursor-pointer shadow-2xs">
          <span className="text-sm">🔔</span>
        </button>
        <div className="h-9 w-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-xs shadow-md shadow-slate-300 select-none">
          {isCocina ? 'COC' : 'AD'}
        </div>
      </div>
    </header>
  );
}
