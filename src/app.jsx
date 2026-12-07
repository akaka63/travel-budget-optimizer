import React, { useRef, useState } from 'react';
import { Field, Metric, num, yen } from './ui.jsx';

const categories = [
  { label: '交通費', unit: 6000, color: '#72aaff' },
  { label: '宿泊費', unit: 6500, color: '#72d9be' },
  { label: '食費', unit: 2500, color: '#f2b276' },
  { label: '観光費', unit: 1500, color: '#c8a8fb' },
];

function calculateBudget({ name, people, days, budget, priority }) {
  const units = [1, days - 1, days, days];
  const minimum = categories.map(({ unit }, i) => unit * people * units[i]);
  const minimumTotal = minimum.reduce((sum, cost) => sum + cost, 0);
  const extra = Math.floor(Math.max(0, budget - minimumTotal) * .85);
  const weights = minimum.map((value, i) => value === 0 ? 0 : priority === i ? 3 : 1);
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
  const allocation = minimum.map((cost, i) => cost + Math.floor(extra * weights[i] / weightTotal));
  const total = allocation.reduce((sum, cost) => sum + cost, 0);
  return { name, people, days, budget, allocation, total, left: budget - total };
}

function downloadCsv(filename, rows) {
  const quote = value => {
    const text = String(value);
    const safe = typeof value === 'string' && /^[\t\r\n ]*[=+\-@]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const csv = rows.map(row => row.map(quote).join(',')).join('\r\n');
  const href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  Object.assign(document.createElement('a'), { href, download: filename }).click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export function Budget() {
  const [current, setCurrent] = useState(() => calculateBudget({ name: '', people: 2, days: 3, budget: 80000, priority: -1 }));
  const [plans, setPlans] = useState([]);
  const [status, setStatus] = useState('');
  const nextPlan = useRef(0);

  function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setCurrent(calculateBudget({
      name: String(fields.get('name')).trim(),
      people: Number(fields.get('people')),
      days: Number(fields.get('days')),
      budget: Number(fields.get('budget')),
      priority: Number(fields.get('priority')),
    }));
    setStatus('');
  }

  function addPlan() {
    const id = ++nextPlan.current;
    const plan = { ...current, id, name: current.name || 'プラン ' + id };
    setPlans(previous => [...previous, plan]);
    setStatus(plan.name + 'を追加しました。');
  }

  function exportPlans() {
    downloadCsv('travel-budget.csv', [
      ['プラン', '人数', '日数', '予算', ...categories.map(category => category.label), '見込み総額', '一人当たり', '残金'],
      ...plans.map(plan => [plan.name, plan.people, plan.days, plan.budget, ...plan.allocation, plan.total, Math.round(plan.total / plan.people), plan.left]),
    ]);
  }

  let position = 0;
  const stops = categories.map(({ color }, i) => {
    const start = position;
    position += current.allocation[i] / current.total * 100;
    return color + ' ' + start + '% ' + position + '%';
  });

  return <>
    <div className="split">
      <form className="panel stack" onSubmit={submit}>
        <h2>旅行条件</h2>
        <Field label="プラン名"><input name="name" maxLength={36} placeholder="例：週末の温泉旅行" /></Field>
        <Field label="総予算（円）"><input name="budget" type="number" min={1} max={1000000000} required defaultValue={80000} /></Field>
        <div className="fields">
          <Field label="人数"><input name="people" type="number" min={1} max={1000} required defaultValue={2} /></Field>
          <Field label="日数"><input name="days" type="number" min={1} max={365} required defaultValue={3} /></Field>
        </div>
        <Field label="重視する費目"><select name="priority" defaultValue="-1">
          <option value="-1">指定なし</option>
          {categories.map(({ label }, i) => <option key={label} value={i}>{label}</option>)}
        </select></Field>
        <button className="primary" type="submit">予算を計算</button>
        <p className="muted">国内旅行の仮の単価で試算します。日帰りの宿泊費は0円です。</p>
      </form>
      <section className="panel" aria-live="polite">
        <h2>費用の内訳</h2>
        <div className="metrics">
          <Metric label="見込み総額">{yen(current.total)}</Metric><Metric label="一人当たり">{yen(current.total / current.people)}</Metric>
          <Metric label="残金">{yen(current.left)}</Metric>
        </div>
        {current.left < 0 && <p className="warn">見込み総額が予算を {yen(-current.left)} 超えています。</p>}
        <div className="budget-detail">
          <div className="budget-chart" style={{ background: 'conic-gradient(' + stops.join(',') + ')' }} aria-hidden="true" />
          <div className="scroll"><table><thead><tr><th>費目</th><th>全員分</th><th>割合</th></tr></thead>
          <tbody>{categories.map(({ label, color }, i) => <tr key={label}>
            <td><span className="chip" style={{ background: color }} />{label}</td>
            <td>{yen(current.allocation[i])}</td><td>{num(current.allocation[i] / current.total * 100)}%</td>
          </tr>)}</tbody>
          </table></div>
        </div>
        <div className="row"><button type="button" onClick={addPlan}>このプランを比較に追加</button></div>
        <p className="status">{status}</p>
      </section>
    </div>
    {plans.length > 0 && <section className="panel">
      <div className="panel-head"><h2>プラン比較</h2><button type="button" onClick={exportPlans}>比較表をCSVで保存</button></div>
      <div className="scroll" tabIndex={0} role="region" aria-label="プランの比較表"><table className="comparison-table"><thead><tr>
        <th>プラン</th><th>条件</th><th>予算</th>{categories.map(({ label }) => <th key={label}>{label}</th>)}
        <th>見込み総額</th><th>一人当たり</th><th>残金</th><th>操作</th>
      </tr></thead><tbody>{plans.map(plan => <tr key={plan.id}>
        <td>{plan.name}</td><td>{plan.people}人・{plan.days}日</td><td>{yen(plan.budget)}</td>
        {plan.allocation.map((cost, i) => <td key={categories[i].label}>{yen(cost)}</td>)}
        <td>{yen(plan.total)}</td><td>{yen(plan.total / plan.people)}</td>
        <td className={plan.left < 0 ? 'warn' : undefined}>{yen(plan.left)}</td>
        <td><button aria-label={plan.name + 'を削除'} onClick={() => setPlans(previous => previous.filter(item => item.id !== plan.id))}>削除</button></td>
      </tr>)}</tbody></table></div>
    </section>}
  </>;
}
