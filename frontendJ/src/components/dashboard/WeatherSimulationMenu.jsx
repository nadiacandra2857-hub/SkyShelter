import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sun,
  Cloud,
  CloudRain,
  CloudLightning,
  RotateCcw,
  Check,
  ChevronDown,
} from 'lucide-react';
import { useWeatherTheme } from '../../context/WeatherThemeContext';

export function WeatherSimulationMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  const {
    activeCondition,
    overrideTheme,
    setOverrideTheme,
    isOverridden,
    theme,
  } = useWeatherTheme();

  // Menutup dropdown saat klik di luar area
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Tombol Esc menutup menu
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') setIsOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Konfigurasi kontras tinggi untuk tombol trigger (Segarkan & Panel Kendali companion)
  const triggerStyles = {
    sunny: {
      activeBorder: 'border-amber-500',
      activeText: 'text-amber-950',
      activeBadge: 'bg-amber-500 text-white',
      chevron: 'text-amber-600',
      resetBtnActive: 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs border border-amber-600',
    },
    cloudy: {
      activeBorder: 'border-slate-600',
      activeText: 'text-slate-950',
      activeBadge: 'bg-slate-700 text-white',
      chevron: 'text-slate-600',
      resetBtnActive: 'bg-slate-800 hover:bg-slate-900 text-white shadow-xs border border-slate-800',
    },
    rainy: {
      activeBorder: 'border-sky-500',
      activeText: 'text-sky-950',
      activeBadge: 'bg-sky-600 text-white',
      chevron: 'text-sky-600',
      resetBtnActive: 'bg-sky-600 hover:bg-sky-700 text-white shadow-xs border border-sky-600',
    },
    storm: {
      activeBorder: 'border-indigo-600',
      activeText: 'text-indigo-950',
      activeBadge: 'bg-indigo-700 text-white',
      chevron: 'text-indigo-600',
      resetBtnActive: 'bg-indigo-700 hover:bg-indigo-800 text-white shadow-xs border border-indigo-700',
    },
  };

  const currentTriggerStyle = triggerStyles[activeCondition] || triggerStyles.sunny;

  // 4 opsi cuaca dengan visual kontras tinggi & keterbacaan tajam (WCAG AAA)
  const weatherOptions = [
    {
      key: 'sunny',
      label: 'Cerah',
      icon: Sun,
      iconColor: 'text-amber-600',
      iconBg: 'bg-amber-100 border-amber-300',
      textColor: 'text-amber-950',
      hoverStyle: 'hover:bg-amber-50 hover:border-amber-300',
      activeStyle: 'bg-amber-100/90 border-amber-500 shadow-2xs',
      radioBorder: 'border-amber-400 group-hover:border-amber-600',
      radioActive: 'bg-amber-600 text-white border-amber-600',
    },
    {
      key: 'cloudy',
      label: 'Berawan',
      icon: Cloud,
      iconColor: 'text-slate-700',
      iconBg: 'bg-slate-100 border-slate-300',
      textColor: 'text-slate-950',
      hoverStyle: 'hover:bg-slate-100 hover:border-slate-300',
      activeStyle: 'bg-slate-200/90 border-slate-600 shadow-2xs',
      radioBorder: 'border-slate-400 group-hover:border-slate-600',
      radioActive: 'bg-slate-800 text-white border-slate-800',
    },
    {
      key: 'rainy',
      label: 'Hujan',
      icon: CloudRain,
      iconColor: 'text-sky-600',
      iconBg: 'bg-sky-100 border-sky-300',
      textColor: 'text-sky-950',
      hoverStyle: 'hover:bg-sky-50 hover:border-sky-300',
      activeStyle: 'bg-sky-100/90 border-sky-500 shadow-2xs',
      radioBorder: 'border-sky-400 group-hover:border-sky-600',
      radioActive: 'bg-sky-600 text-white border-sky-600',
    },
    {
      key: 'storm',
      label: 'Badai',
      icon: CloudLightning,
      iconColor: 'text-indigo-600',
      iconBg: 'bg-indigo-100 border-indigo-300',
      textColor: 'text-indigo-950',
      hoverStyle: 'hover:bg-indigo-50 hover:border-indigo-300',
      activeStyle: 'bg-indigo-100/90 border-indigo-600 shadow-2xs',
      radioBorder: 'border-indigo-400 group-hover:border-indigo-600',
      radioActive: 'bg-indigo-700 text-white border-indigo-700',
    },
  ];

  const currentConditionMeta = isOverridden
    ? weatherOptions.find((opt) => opt.key === overrideTheme)
    : null;

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      {/* Trigger Button: Kontras Tinggi, Tajam & Sejajar Rapi */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        title="Simulasi adaptasi UI jemuran terhadap kondisi cuaca"
        className={`group relative flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold tracking-wide border-2 transition-all duration-150 shadow-xs focus:outline-hidden focus:ring-2 focus:ring-sky-500/30 ${
          isOverridden
            ? `bg-white ${currentTriggerStyle.activeBorder} text-slate-900 shadow-sm`
            : theme.isDark
            ? 'bg-slate-900 border-slate-700 text-slate-100 hover:bg-slate-800'
            : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50 hover:border-slate-400'
        }`}
      >
        <span className="whitespace-nowrap flex items-center gap-1.5">
          {isOverridden ? (
            <>
              <span className="text-slate-800 font-bold">Simulasi:</span>
              <span
                className={`px-2 py-0.5 rounded-md font-extrabold text-xs shadow-2xs ${currentTriggerStyle.activeBadge}`}
              >
                {currentConditionMeta?.label}
              </span>
            </>
          ) : (
            <span className="text-slate-900 font-bold">Simulasi Cuaca</span>
          )}
        </span>

        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 stroke-[2.5] ${
            isOpen
              ? `rotate-180 ${isOverridden ? currentTriggerStyle.chevron : 'text-slate-800'}`
              : isOverridden
              ? currentTriggerStyle.chevron
              : 'text-slate-600'
          }`}
        />
      </button>

      {/* Popover Menu Dropdown: Kontras Tinggi & Bersih */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={`absolute right-0 sm:right-auto sm:left-0 mt-2 w-56 sm:w-60 rounded-2xl border-2 shadow-xl p-2 z-50 backdrop-blur-xl ${
              theme.isDark
                ? 'bg-slate-900 border-slate-700 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {/* Weather List Options */}
            <div className="space-y-1">
              {weatherOptions.map((opt) => {
                const isSelected = isOverridden && overrideTheme === opt.key;
                const IconComponent = opt.icon;

                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setOverrideTheme(opt.key);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-xl border-2 transition-all duration-150 flex items-center justify-between gap-2.5 group ${
                      isSelected
                        ? opt.activeStyle
                        : `border-transparent ${opt.hoverStyle}`
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 border transition-transform group-hover:scale-105 shadow-2xs ${opt.iconBg}`}
                      >
                        <IconComponent className={`w-4 h-4 stroke-[2.2] ${opt.iconColor}`} />
                      </div>
                      <span className={`text-xs font-extrabold tracking-wide ${opt.textColor}`}>
                        {opt.label}
                      </span>
                    </div>

                    <div className="flex-shrink-0">
                      {isSelected ? (
                        <span className={`flex items-center justify-center w-4 h-4 rounded-full shadow-2xs ${opt.radioActive}`}>
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      ) : (
                        <div className={`w-3.5 h-3.5 rounded-full border-2 transition-colors bg-white ${opt.radioBorder}`} />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Footer: Reset ke Cuaca Asli (Solid Kontras Tinggi) */}
            <div className="pt-2 mt-1.5 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setOverrideTheme('auto');
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                  !isOverridden
                    ? 'bg-slate-100 text-slate-700 border border-slate-300 hover:bg-slate-200'
                    : currentTriggerStyle.resetBtnActive
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>
                  {!isOverridden
                    ? 'Saat Ini: Cuaca Otomatis'
                    : 'Kembali ke Cuaca Otomatis (Asli)'}
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default WeatherSimulationMenu;
