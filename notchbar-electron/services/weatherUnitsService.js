/**
 * Live Weather (Open-Meteo API, zero API key) + IP/City Geocoding
 * and Live Currency Rates (open.er-api.com with cached offline fallback).
 */
'use strict';

const { convertUnit, DEFAULT_CURRENCY_RATES } = require('./logic');

class WeatherUnitsService {
  constructor(storage) {
    this.storage = storage;
  }

  async getWeather(cityOverride) {
    const savedCity = (cityOverride ?? this.storage.store.get('weatherCity') ?? '').trim();
    if (cityOverride !== undefined) {
      this.storage.store.set('weatherCity', savedCity);
    }

    let lat = 37.7749;
    let lon = -122.4194;
    let cityLabel = savedCity || 'San Francisco';

    if (savedCity) {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        savedCity
      )}&count=1&language=en&format=json`;
      const geoRes = await fetch(geoUrl);
      if (geoRes.ok) {
        const geo = await geoRes.json();
        if (geo.results && geo.results[0]) {
          lat = geo.results[0].latitude;
          lon = geo.results[0].longitude;
          cityLabel = `${geo.results[0].name}${geo.results[0].country_code ? `, ${geo.results[0].country_code}` : ''}`;
        }
      }
    } else {
      try {
        const ipRes = await fetch('https://ipapi.co/json/');
        if (ipRes.ok) {
          const ip = await ipRes.json();
          if (ip.latitude && ip.longitude) {
            lat = ip.latitude;
            lon = ip.longitude;
            cityLabel = ip.city || cityLabel;
          }
        }
      } catch {
        // Default coordinates used when offline
      }
    }

    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      '&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code' +
      '&hourly=temperature_2m,weather_code' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max' +
      '&timezone=auto&forecast_days=5';

    const res = await fetch(url);
    if (!res.ok) throw new Error('Open-Meteo weather request failed');
    const data = await res.json();

    return {
      city: cityLabel,
      unit: this.storage.store.get('weatherUnit') || 'C',
      current: data.current,
      hourly: (data.hourly?.time || []).slice(0, 12).map((t, i) => ({
        time: t.slice(11, 16),
        tempC: Math.round(data.hourly.temperature_2m[i]),
      })),
      daily: (data.daily?.time || []).map((d, i) => ({
        date: d,
        maxC: Math.round(data.daily.temperature_2m_max[i]),
        minC: Math.round(data.daily.temperature_2m_min[i]),
        uv: data.daily.uv_index_max?.[i] ?? 0,
        code: data.daily.weather_code?.[i] ?? 0,
      })),
    };
  }

  async getCurrencyRates() {
    const cached = this.storage.store.get('cachedCurrencyRates') || {
      updatedAt: 0,
      rates: DEFAULT_CURRENCY_RATES,
    };
    const ageMs = Date.now() - (cached.updatedAt || 0);
    if (ageMs < 6 * 3600 * 1000 && cached.rates) {
      return cached;
    }
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD');
      if (res.ok) {
        const json = await res.json();
        if (json && json.rates) {
          const next = { updatedAt: Date.now(), rates: json.rates };
          this.storage.store.set('cachedCurrencyRates', next);
          return next;
        }
      }
    } catch {
      // Serve cached offline fallback
    }
    return cached;
  }

  async convert({ category, value, fromUnit, toUnit, saveHistory }) {
    const ratesObj = category === 'currency' ? await this.getCurrencyRates() : null;
    const output = convertUnit(category, value, fromUnit, toUnit, ratesObj?.rates);
    if (saveHistory) {
      this.storage.addRecentUnit(`${value} ${fromUnit} → ${output.toFixed(2)} ${toUnit}`);
    }
    return {
      output,
      recent: this.storage.getRecentUnits(),
      ratesUpdatedAt: ratesObj?.updatedAt || null,
    };
  }
}

module.exports = { WeatherUnitsService };
