import { ShieldAlert, Ban, PhoneOff, BookOpen, Link2 } from 'lucide-react';
import { PageHeader, Section } from '../../components/ui';
import { info } from '../../lib/data';
import { stripPriceList } from '../../lib/noPrices';

const linkLabels: Record<string, string> = { cars: 'Машины с водителем (Telegram)', reviews: 'Отзывы о Шри-Ланке (Telegram)', exchange: 'Обмен валют (Telegram)' };

const TOPICS: [string, RegExp][] = [
  ['До поездки', /ETA|Arrival|Страховка|вакцин|прививк|впервые летит|сигарет|Аптечка/],
  ['Животные', /собак|Обезьян|змеи|Скорпион|Сафари/],
  ['Океан и солнце', /Океан|рип|Солнце|Жара|Медуза|песке/],
  ['Здоровье', /./],
];

export default function Safety() {
  // Каждый совет попадает в первый подходящий раздел; животных проверяем раньше, чтобы укусы не ушли в «До поездки».
  const order = [1, 0, 2, 3];
  const topicOf = (r: string) => order.find((i) => TOPICS[i][1].test(r))!;
  const tips = stripPriceList(info.safety);
  const groups = TOPICS.map(([title], i) => ({ title, list: tips.filter((r) => topicOf(r) === i) })).filter((g) => g.list.length);
  return (
    <div>
      <PageHeader back="/more" title="Правила и безопасность" subtitle="Прочитать до поездки и перечитать на месте" />
      <Section title="Как ездить и заказывать" icon={<BookOpen size={20} className="text-accent" />}>
        <ul className="card divide-y divide-[var(--line)]">{stripPriceList(info.rules).map((r) => <li key={r} className="p-3">{r}</li>)}</ul>
      </Section>
      {groups.map(({ title, list }) => (
        <Section key={title} title={title} icon={<ShieldAlert size={20} className="text-accent" />}>
          <ul className="card divide-y divide-[var(--line)]">{list.map((r) => <li key={r} className="p-3">{r}</li>)}</ul>
        </Section>
      ))}
      <Section title="Куда не едем" icon={<Ban size={20} className="text-[#c23a3a]" />}>
        <p className="mb-2 text-sm text-soft">Там животных мучают или туристов обманывают, поэтому не едем.</p>
        <ul className="card divide-y divide-[var(--line)]">{stripPriceList(info.dontGo).map((r) => <li key={r} className="flex gap-2 p-3"><span aria-hidden>⛔</span>{r}</li>)}</ul>
      </Section>
      <Section title="Чёрный список номеров" icon={<PhoneOff size={20} className="text-[#c23a3a]" />}>
        <ul className="space-y-2">
          {info.blacklist.map((b) => (
            <li key={b.phone} className="rounded-2xl border-2 border-[#e05a5a] bg-[#e05a5a]/8 p-3">
              <p className="font-mono font-bold text-[#c23a3a] dark:text-[#ff9a9a]">{b.phone}</p>
              <p className="text-sm">{b.why.replace(/\s*(~?\$\s?\d[\d\s]*|\d[\d\s]*\s?₨)/g, "")}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Полезные ссылки" icon={<Link2 size={20} className="text-accent" />}>
        <div className="grid gap-2">
          {Object.entries(info.links).map(([k, v]) => <a key={k} href={v} target="_blank" rel="noreferrer" className="btn justify-start">{linkLabels[k] ?? k}</a>)}
        </div>
      </Section>
    </div>
  );
}
