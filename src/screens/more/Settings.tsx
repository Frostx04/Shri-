import { PageHeader, Section } from '../../components/ui';
import { useSettings } from '../../lib/settings';
import { days } from '../../lib/data';
import { formatDayRu } from '../../lib/time';
import { settingsExtraSections } from './settingsSlots';

export default function Settings() {
  const { settings, update } = useSettings();
  return (
    <div>
      <PageHeader back="/more" title="Настройки" />
      <Section title="На солнце">
        <label className="card flex min-h-14 items-center gap-3 p-4">
          <span className="text-2xl" aria-hidden>☀️</span>
          <span className="flex-1"><b className="block">Крупно и контрастно</b><span className="text-sm text-soft">Крупнее текст, тёмные подписи, белые карточки</span></span>
          <input type="checkbox" checked={settings.sun} onChange={(e) => update({ sun: e.target.checked })} className="h-6 w-6 accent-[var(--accent)]" />
        </label>
      </Section>
      {settingsExtraSections.map((S, i) => <S key={i} />)}

      <Section>
        <details className="card p-4">
          <summary className="cursor-pointer font-bold">Посмотреть приложение «как будто сегодня»</summary>
          <div className="mt-3">
          <select value={settings.devDate ?? ''} onChange={(e) => update({ devDate: e.target.value || null })}
            className="min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3 font-semibold" aria-label="Подменить дату">
            <option value="">Настоящая дата</option>
            <option value="2027-03-01">01.03 — до поездки</option>
            {days.map((d) => <option key={d.date} value={d.date}>{formatDayRu(d.date)} — {d.title}</option>)}
            <option value="2027-03-26">26.03 — после поездки</option>
          </select>
          <p className="mt-2 text-sm text-soft">Меняет «сегодня» во всём приложении: дверки, вкладку «Сегодня», дедлайны броней.</p>
          </div>
        </details>
      </Section>
    </div>
  );
}
