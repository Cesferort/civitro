// Pomodoro y recordatorios. Los recordatorios viven en memoria: si se cierra Civitro, se pierden.
function createPomodoro({ onEvent, workMins, breakMins }) {
  let phase = null, endsAt = 0, timer = null;
  const reminders = new Set();

  function startWork() {
    clearTimeout(timer);
    const mins = workMins();
    phase = 'work'; endsAt = Date.now() + mins * 60000;
    timer = setTimeout(startBreak, mins * 60000);
    onEvent('pomo', { phase: 'start', mins });
  }
  function startBreak() {
    const mins = breakMins();
    phase = 'break'; endsAt = Date.now() + mins * 60000;
    timer = setTimeout(endBreak, mins * 60000);
    onEvent('pomo', { phase: 'break', mins });
  }
  function endBreak() {
    phase = null; endsAt = 0;
    onEvent('pomo', { phase: 'back' });
  }
  function stop() {
    if (!phase) return;
    clearTimeout(timer);
    phase = null; endsAt = 0;
    onEvent('pomo', { phase: 'stop' });
  }

  function remind(text, mins) {
    text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 140);
    mins = Math.max(1, Math.min(480, Math.round(Number(mins) || 0)));
    if (!text) return;
    const r = { text, at: Date.now() + mins * 60000 };
    r.timer = setTimeout(() => { reminders.delete(r); onEvent('reminder', { text }); }, mins * 60000);
    reminders.add(r);
    onEvent('reminderSet', { mins });
  }
  function cancelReminder(r) { clearTimeout(r.timer); reminders.delete(r); }

  return {
    startWork, stop, remind, cancelReminder,
    status: () => ({ phase, endsAt }),
    reminders: () => [...reminders].sort((a, b) => a.at - b.at),
    stopAll() { clearTimeout(timer); for (const r of reminders) clearTimeout(r.timer); reminders.clear(); },
  };
}

module.exports = { createPomodoro };
