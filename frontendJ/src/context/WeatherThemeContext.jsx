import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import { determineWeatherTheme, WEATHER_THEMES, getWeatherColors } from '../utils/weatherTheme';
import { useWeather } from './WeatherContext';

const WeatherThemeContext = createContext(null);

const STORAGE_KEY = 'sky_shelter_weather_telemetry';
const OVERRIDE_STORAGE_KEY = 'sky_shelter_theme_override';

export const SIMULATED_CONDITIONS = {
  sunny: {
    key: 'sunny',
    label: 'Cerah',
    icon: '☀️',
    badge: 'Langit Terik',
    tagline: 'Sinar matahari optimal untuk jemuran',
    weatherConditionText: 'Cerah Berawan',
    probabilityOfRain: 5,
    rainDetected: false,
    rainAnalogValue: 1023,
    lightLux: 850,
    temperature: 32.5,
    humidity: 52,
    roofStatus: 'open',
    decision: 'safe',
    decisionReason: 'Cuaca cerah, kondisi ideal untuk jemuran kering maksimal.',
    earlyCloseRecommended: false,
  },
  cloudy: {
    key: 'cloudy',
    label: 'Berawan',
    icon: '☁️',
    badge: 'Mendung Ringan',
    tagline: 'Awan tebal, kanopi tetap aman terbuka',
    weatherConditionText: 'Berawan Tebal',
    probabilityOfRain: 30,
    rainDetected: false,
    rainAnalogValue: 960,
    lightLux: 420,
    temperature: 28.0,
    humidity: 68,
    roofStatus: 'open',
    decision: 'normal',
    decisionReason: 'Awan sedang, atap aman dibuka namun dalam pemantauan Early-Close.',
    earlyCloseRecommended: false,
  },
  rainy: {
    key: 'rainy',
    label: 'Hujan',
    icon: '🌧️',
    badge: 'Hujan Aktif',
    tagline: 'Air hujan terdeteksi, kanopi tertutup rapat',
    weatherConditionText: 'Hujan Sedang',
    probabilityOfRain: 85,
    rainDetected: true,
    rainAnalogValue: 280,
    lightLux: 160,
    temperature: 24.5,
    humidity: 89,
    roofStatus: 'closed',
    decision: 'close_immediate',
    decisionReason: 'Sensor mendeteksi presipitasi air hujan, atap jemuran wajib tertutup rapat.',
    earlyCloseRecommended: true,
  },
  storm: {
    key: 'storm',
    label: 'Badai',
    icon: '⚡',
    badge: 'Hujan Badai & Petir',
    tagline: 'Cuaca ekstrem! Rain Safety Lock darurat aktif',
    weatherConditionText: 'Hujan Petir & Angin Kencang',
    probabilityOfRain: 95,
    rainDetected: true,
    rainAnalogValue: 95,
    lightLux: 60,
    temperature: 22.0,
    humidity: 96,
    roofStatus: 'closed',
    decision: 'emergency_lock',
    decisionReason: 'Peringatan badai petir aktif! Rain Safety Lock otomatis mengunci kanopi.',
    earlyCloseRecommended: true,
  },
};

function getInitialTelemetry() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {
    // ignore
  }

  try {
    const cachedWeather = localStorage.getItem('sky_shelter_weather_cache_current');
    if (cachedWeather) {
      const parsed = JSON.parse(cachedWeather);
      if (parsed?.weather_condition) {
        return {
          rainDetected: false,
          rainAnalogValue: 1023,
          weatherConditionText: parsed.weather_condition,
          probabilityOfRain: parsed.probability_of_rain ?? 0,
          lightLux: 680,
        };
      }
    }
  } catch {
    // ignore
  }

  return {
    rainDetected: false,
    rainAnalogValue: 1023,
    weatherConditionText: '',
    probabilityOfRain: 0,
    lightLux: 680,
  };
}

export function WeatherThemeProvider({ children }) {
  const { current } = useWeather();
  const [telemetry, setTelemetry] = useState(getInitialTelemetry);
  const [overrideTheme, setOverrideThemeState] = useState(() => {
    try {
      const savedOverride = sessionStorage.getItem(OVERRIDE_STORAGE_KEY);
      if (savedOverride && ['sunny', 'cloudy', 'rainy', 'storm'].includes(savedOverride)) {
        return savedOverride;
      }
    } catch {
      // ignore
    }
    return 'auto';
  });

  const autoCondition = useMemo(() => {
    return determineWeatherTheme(telemetry);
  }, [telemetry]);

  const isOverridden = overrideTheme !== 'auto' && Boolean(SIMULATED_CONDITIONS[overrideTheme]);
  const activeCondition = isOverridden ? overrideTheme : autoCondition;
  const currentTheme = WEATHER_THEMES[activeCondition] || WEATHER_THEMES.sunny;

  const colors = useMemo(() => {
    return getWeatherColors(activeCondition, currentTheme.isDark);
  }, [activeCondition, currentTheme.isDark]);

  const simulatedData = useMemo(() => {
    return isOverridden ? SIMULATED_CONDITIONS[overrideTheme] : null;
  }, [isOverridden, overrideTheme]);

  const setOverrideTheme = useCallback((mode) => {
    const validMode = ['sunny', 'cloudy', 'rainy', 'storm'].includes(mode) ? mode : 'auto';
    setOverrideThemeState(validMode);
    try {
      if (validMode === 'auto') {
        sessionStorage.removeItem(OVERRIDE_STORAGE_KEY);
      } else {
        sessionStorage.setItem(OVERRIDE_STORAGE_KEY, validMode);
      }
    } catch {
      // ignore
    }
  }, []);

  const updateTelemetry = useCallback((newTelemetry) => {
    if (!newTelemetry) return;
    setTelemetry((prev) => {
      const merged = { ...prev };
      Object.entries(newTelemetry).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          merged[k] = v;
        }
      });

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      } catch {
        // ignore
      }
      return merged;
    });
  }, []);

  // Otomatis sinkronkan telemetri saat cuaca Open-Meteo diperbarui
  useEffect(() => {
    if (current && (current.weather_condition || current.probability_of_rain !== undefined)) {
      updateTelemetry({
        weatherConditionText: current.weather_condition,
        probabilityOfRain: current.probability_of_rain,
      });
    }
  }, [current, updateTelemetry]);

  // Sinkronkan antar-tab via storage event
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setTelemetry(parsed);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const value = {
    activeCondition,
    autoCondition,
    overrideTheme,
    setOverrideTheme,
    isOverridden,
    simulatedData,
    SIMULATED_CONDITIONS,
    theme: currentTheme,
    colors,
    updateTelemetry,
    telemetry,
  };

  return (
    <WeatherThemeContext.Provider value={value}>
      {children}
    </WeatherThemeContext.Provider>
  );
}

export function useWeatherTheme() {
  const context = useContext(WeatherThemeContext);
  if (!context) {
    throw new Error('useWeatherTheme must be used within a WeatherThemeProvider');
  }
  return context;
}

export default WeatherThemeContext;
