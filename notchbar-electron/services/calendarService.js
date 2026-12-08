/**
 * Calendar service supporting CRUD events/reminders, recurring rules,
 * built-in public holidays, and .ics calendar link subscriptions.
 */
'use strict';

const { parseSimpleIcs } = require('./logic');

const BUILTIN_HOLIDAYS = [
  { id: 'hol-ny', title: "New Year's Day", month: 0, day: 1 },
  { id: 'hol-rep', title: 'Republic Day', month: 0, day: 26 },
  { id: 'hol-ind', title: 'Independence Day', month: 7, day: 15 },
  { id: 'hol-xmas', title: 'Christmas Day', month: 11, day: 25 },
];

class CalendarService {
  constructor(storage) {
    this.storage = storage;
    this.subscribedEvents = [];
  }

  getAllData() {
    const year = new Date().getFullYear();
    const holidays = BUILTIN_HOLIDAYS.map((h) => ({
      id: `${h.id}-${year}`,
      title: h.title,
      date: `${year}-${String(h.month + 1).padStart(2, '0')}-${String(h.day).padStart(2, '0')}`,
      time: '09:00',
      category: 'holiday',
      recurring: 'yearly',
    }));

    return {
      events: this.storage.store.get('calendarEvents') || [],
      holidays,
      subscribedEvents: this.subscribedEvents,
      subscriptions: this.storage.store.get('icsSubscriptions') || [],
    };
  }

  saveEvent(evt) {
    const list = [...(this.storage.store.get('calendarEvents') || [])];
    const item = {
      id: evt.id || `evt-${Date.now()}`,
      title: String(evt.title || 'Untitled Event').trim(),
      date: evt.date,
      time: evt.time || '09:00',
      remindMinutesBefore: Number(evt.remindMinutesBefore ?? 5),
      recurring: evt.recurring || 'none',
      notifiedKey: '',
    };
    const idx = list.findIndex((x) => x.id === item.id);
    if (idx >= 0) list[idx] = item;
    else list.push(item);
    this.storage.store.set('calendarEvents', list);
    return this.getAllData();
  }

  deleteEvent(id) {
    const list = (this.storage.store.get('calendarEvents') || []).filter((x) => x.id !== id);
    this.storage.store.set('calendarEvents', list);
    return this.getAllData();
  }

  async subscribeIcs(url) {
    const clean = String(url || '').trim();
    if (!clean) return this.getAllData();
    const subs = [...new Set([...(this.storage.store.get('icsSubscriptions') || []), clean])];
    this.storage.store.set('icsSubscriptions', subs);
    await this.refreshSubscriptions();
    return this.getAllData();
  }

  async refreshSubscriptions() {
    const subs = this.storage.store.get('icsSubscriptions') || [];
    const collected = [];
    for (const url of subs) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const text = await res.text();
        const parsed = parseSimpleIcs(text);
        for (const ev of parsed.slice(0, 40)) {
          collected.push({ ...ev, category: 'subscribed', sourceUrl: url });
        }
      } catch {
        // Ignore offline ICS fetch errors
      }
    }
    this.subscribedEvents = collected;
    return collected;
  }
}

module.exports = { CalendarService };
