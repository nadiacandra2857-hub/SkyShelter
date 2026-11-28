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

  // Skema styling trigger button & popover sesuai cuaca aktif aplikasi
  const activeStyles = {
    sunny: {
      btn: theme.isDark
        ? 'bg-slate-900 border-amber-500/40 text-amber-300 hover:bg-slate-800'
        : 'bg-white border-amber-200 text-amber-800 hover:bg-amber-50 hover:border-amber-300',
      btnActive:
        'ring-2 ring-amber-400/40 border-amber-400 bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200',
      iconBox: theme.isDark ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100/70 text-amber-600',
      popover: theme.isDark
        ? 'border-amber-500/30 shadow-amber-950/20'
        : 'border-amber-200/90 shadow-amber-900/10',
      resetBtn: theme.isDark
        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
        : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100',
      resetBtnActive: 'bg-amber-500 hover:bg-amber-600 text-white shadow-xs',
      chevron: 'text-amber-500',
      textAccent: 'text-amber-700 dark:text-amber-300',
    },
    cloudy: {
      btn: theme.isDark
        ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100 hover:border-slate-400',
      btnActive:
        'ring-2 ring-slate-400/40 border-slate-400 bg-slate-100/80 dark:bg-slate-800/40 text-slate-900 dark:text-slate-100',
      iconBox: theme.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600',
      popover: theme.isDark
        ? 'border-slate-700 shadow-slate-950/20'
        : 'border-slate-200/90 shadow-slate-900/10',
      resetBtn: theme.isDark
        ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
        : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200',
      resetBtnActive: 'bg-slate-700 hover:bg-slate-800 text-white shadow-xs',
      chevron: 'text-slate-500',
      textAccent: 'text-slate-700 dark:text-slate-200',
    },
    rainy: {
      btn: theme.isDark
        ? 'bg-slate-900 border-sky-500/40 text-sky-300 hover:bg-slate-800'
        : 'bg-white border-sky-200 text-sky-800 hover:bg-sky-50 hover:border-sky-300',
      btnActive:
        'ring-2 ring-sky-400/40 border-sky-400 bg-sky-50/80 dark:bg-sky-950/30 text-sky-900 dark:text-sky-200',
      iconBox: theme.isDark ? 'bg-sky-500/20 text-sky-300' : 'bg-sky-100/70 text-sky-600',
      popover: theme.isDark
        ? 'border-sky-500/30 shadow-sky-950/20'
        : 'border-sky-200/90 shadow-sky-900/10',
      resetBtn: theme.isDark
        ? 'bg-sky-500/20 text-sky-300 border-sky-500/40 hover:bg-sky-500/30'
        : 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100',
      resetBtnActive: 'bg-sky-500 hover:bg-sky-600 text-white shadow-xs',
      chevron: 'text-sky-500',
      textAccent: 'text-sky-700 dark:text-sky-300',
    },
    storm: {
      btn: theme.isDark
        ? 'bg-slate-900 border-indigo-500/40 text-indigo-300 hover:bg-slate-800'
        : 'bg-white border-indigo-200 text-indigo-900 hover:bg-indigo-50 hover:border-indigo-300',
      btnActive:
        'ring-2 ring-indigo-400/40 border-indigo-400 bg-indigo-50/80 dark:bg-indigo-950/30 text-indigo-900 dark:text-indigo-200',
      iconBox: theme.isDark ? 'bg-indigo-500/20 text-indigo-300' : 'bg-indigo-100/70 text-indigo-600',
      popover: theme.isDark
        ? 'border-indigo-500/30 shadow-indigo-950/20'
        : 'border-indigo-200/90 shadow-indigo-900/10',
      resetBtn: theme.isDark
        ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40 hover:bg-indigo-500/30'
        : 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100',
      resetBtnActive: 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs',
      chevron: 'text-indigo-500',
      textAccent: 'text-indigo-800 dark:text-indigo-300',
    },
  };

  const currentThemeStyles = activeStyles[activeCondition] || activeStyles.sunny;

  // 4 opsi cuaca dengan color palette spesifik masing-masing
  const weatherOptions = [
    {
      key: 'sunny',
      label: 'Cerah',
      icon: Sun,
      iconColor: 'text-amber-500',
      iconBg: theme.isDark ? 'bg-amber-500/15 border-amber-500/30' : 'bg-amber-50 border-amber-200/80',
      textColor: 'text-amber-800 dark:text-amber-300',
      hoverStyle: 'hover:bg-amber-50/80 hover:border-amber-200 dark:hover:bg-amber-950/20',
      activeStyle:
        'bg-amber-50/90 dark:bg-amber-950/30 border-amber-300 dark:border-amber-500/50 ring-1 ring-amber-400/30',
      radioBorder: 'border-amber-300 dark:border-amber-600 group-hover:border-amber-500',
      radioActive: 'bg-amber-500 text-white border-amber-500',
    },
    {
      key: 'cloudy',
      label: 'Berawan',
      icon: Cloud,
      iconColor: 'text-slate-500 dark:text-slate-300',
      iconBg: theme.isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200/80',
      textColor: 'text-slate-700 dark:text-slate-200',
      hoverStyle: 'hover:bg-slate-100/80 hover:border-slate-300 dark:hover:bg-slate-800/40',
      activeStyle:
        'bg-slate-100 dark:bg-slate-800/50 border-slate-300 dark:border-slate-600 ring-1 ring-slate-400/30',
      radioBorder: 'border-slate-300 dark:border-slate-600 group-hover:border-slate-500',
      radioActive: 'bg-slate-700 text-white border-slate-700',
    },
    {
      key: 'rainy',
      label: 'Hujan',
      icon: CloudRain,
      iconColor: 'text-sky-500',
      iconBg: theme.isDark ? 'bg-sky-500/15 border-sky-500/30' : 'bg-sky-50 border-sky-200/80',
      textColor: 'text-sky-700 dark:text-sky-300',
      hoverStyle: 'hover:bg-sky-50/80 hover:border-sky-200 dark:hover:bg-sky-950/20',
      activeStyle:
        'bg-sky-50/90 dark:bg-sky-950/30 border-sky-300 dark:border-sky-500/50 ring-1 ring-sky-400/30',
      radioBorder: 'border-sky-300 dark:border-sky-600 group-hover:border-sky-500',
      radioActive: 'bg-sky-500 text-white border-sky-500',
    },
    {
      key: 'storm',
      label: 'Badai',
      icon: CloudLightning,
      iconColor: 'text-indigo-500 dark:text-indigo-400',
      iconBg: theme.isDark ? 'bg-indigo-500/15 border-indigo-500/30' : 'bg-indigo-50 border-indigo-200/80',
      textColor: 'text-indigo-800 dark:text-indigo-300',
      hoverStyle: 'hover:bg-indigo-50/80 hover:border-indigo-200 dark:hover:bg-indigo-950/20',
      activeStyle:
        'bg-indigo-50/90 dark:bg-indigo-950/30 border-indigo-300 dark:border-indigo-500/50 ring-1 ring-indigo-400/30',
      radioBorder: 'border-indigo-300 dark:border-indigo-600 group-hover:border-indigo-500',
      radioActive: 'bg-indigo-600 text-white border-indigo-600',
    },
  ];

  const currentConditionMeta = isOverridden
    ? weatherOptions.find((opt) => opt.key === overrideTheme)
    : null;

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      {/* Trigger Button: Samping kanan tombol Segarkan */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        title="Simulasi adaptasi UI jemuran terhadap kondisi cuaca"
        className={`group relative flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold tracking-wide border transition-all duration-200 shadow-xs focus:outline-hidden focus:ring-2 ${
          isOpen || isOverridden ? currentThemeStyles.btnActive : currentThemeStyles.btn
        }`}
      >
        <span className="font-semibold whitespace-nowrap">
          {isOverridden ? (
            <span className="flex items-center gap-1.5">
              <span>Simulasi:</span>
              <strong className={`underline decoration-2 underline-offset-2 ${currentThemeStyles.textAccent}`}>
                {currentConditionMeta?.label}
              </strong>
            </span>
          ) : (
            'Simulasi Cuaca'
          )}
        </span>

        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 ${
            isOpen ? `rotate-180 ${currentThemeStyles.chevron}` : 'text-slate-400'
          }`}
        />
      </button>

      {/* Popover Menu Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={`absolute right-0 sm:right-auto sm:left-0 mt-2 w-56 sm:w-60 rounded-2xl border shadow-xl p-2 z-50 backdrop-blur-xl ${
              theme.isDark ? 'bg-slate-900/95 text-slate-100' : 'bg-white/95 text-slate-900'
            } ${currentThemeStyles.popover}`}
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
                    className={`w-full text-left px-2.5 py-2 rounded-xl border transition-all duration-150 flex items-center justify-between gap-2.5 group ${
                      isSelected
                        ? opt.activeStyle
                        : `border-transparent ${opt.hoverStyle}`
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 border transition-transform group-hover:scale-105 shadow-2xs ${opt.iconBg}`}
                      >
                        <IconComponent className={`w-4 h-4 ${opt.iconColor}`} />
                      </div>
                      <span className={`text-xs font-bold ${opt.textColor}`}>
                        {opt.label}
                      </span>
                    </div>

                    <div className="flex-shrink-0">
                      {isSelected ? (
                        <span className={`flex items-center justify-center w-4 h-4 rounded-full shadow-2xs ${opt.radioActive}`}>
                          <Check className="w-2.5 h-2.5 stroke-[2.5]" />
                        </span>
                      ) : (
                        <div className={`w-3.5 h-3.5 rounded-full border transition-colors ${opt.radioBorder}`} />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Footer: Reset ke Cuaca Asli */}
            <div className="pt-2 mt-1.5 border-t border-slate-200/80 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setOverrideTheme('auto');
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all border ${
                  !isOverridden
                    ? currentThemeStyles.resetBtn
                    : currentThemeStyles.resetBtnActive
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {!isOverridden
                    ? 'Saat Ini: Cuaca Otomatis (Aktif)'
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
