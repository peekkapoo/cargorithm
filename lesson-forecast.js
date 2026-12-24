/* Lesson S6: is this forecast any good? */
{ const M = Model, m = M.methods, D = M.recent, T = M.TRAIN, mae = f => fmt(M.testMAE(f), 1), ms = f => fmt(M.mase(f), 2);
const week = D.slice(-7), before = D.slice(-14, -7), yday = D[62], maeOf = f => M.mean(week.map((d, i) => Math.abs(d - f[i])));
const x0 = 44;
Lessons.forecast = { code: 'S6', title: 'Is this forecast any good?', mins: 35, lead: 'A forecast is always wrong. This lesson shows how to measure how wrong, against what, and when a more complex method is worth it.',
  strands: { sc: 'What the order needs', data: 'Errors, baselines, a fair test', tech: 'Score a method in Python' },
  sections: [
  { id: 'draw', lens: 'sc', title: 'Draw next week yourself', html: String.raw`
<p>An invented company, Mekong Fresh, sells cups of fresh fruit at a stall in Ho Chi Minh City. The fruit is cut in the morning, so tomorrow's cups must be ordered today. The stall needs one number per day: how many cups will customers want?</p>
<p>Before any method, try it by eye. The chart shows the last three weeks. Drag the seven dots to where you expect next week to be.</p>
<div data-fig="draw"></div>
<p>You probably used a pattern without naming it: weekends are higher. Any method worth its cost must do at least as well as that simple observation. The rest of the lesson turns this idea into a number.</p>` },
  { id: 'baseline', lens: 'data', title: 'First, the forecasts that cost nothing', html: String.raw`
<p>A [[baseline::A very simple forecast that any new method has to beat]] is a forecast so simple that nobody would pay for it. Two are standard:</p>
<ul><li><b>[[Naive::Use the last value as the forecast]]:</b> tomorrow equals today. $\hat{y}_{t+1} = y_t$</li><li><b>[[Seasonal naive::Use the value from the same time in the last season, for example last Saturday]]:</b> tomorrow equals the same weekday last week. $\hat{y}_{t+1} = y_{t-6}$</li></ul>
<p>Here $y_t$ is the number of cups sold on day $t$, and the hat on $\hat{y}$ means "forecast". For a stall with a weekly rhythm, the second one is hard to beat by accident. If a paid system cannot beat it, the system adds nothing.</p>
<p>Why start here? Because an error of "12 cups a day" says little alone. It is good if the naive forecast misses by 20, and bad if it misses by 8. An error has a meaning only next to another error.</p>
<div data-ask="0"></div>` },
  { id: 'errors', lens: 'data', title: 'Three ways to count a miss', html: String.raw`
<p>The error on day $t$ is $e_t = y_t - \hat{y}_t$. It is positive when you forecast too little. A list of errors must become one number, and there are different ways to do that.</p>
<div class="scroll"><table><thead><tr><th>Measure</th><th>Formula</th><th>What it answers</th></tr></thead><tbody>
<tr><td>[[Bias::The average error. It shows whether forecasts run high or low]]</td><td>$\frac{1}{n}\sum e_t$</td><td>Do we lean to one side? Near zero is good, but it hides large misses that cancel out.</td></tr>
<tr><td>[[MAE::Mean absolute error: the average size of the errors, ignoring their sign]]</td><td>$\frac{1}{n}\sum |e_t|$</td><td>By how many cups do we miss on a normal day?</td></tr>
<tr><td>[[RMSE::Root mean squared error: the square root of the average squared error]]</td><td>$\sqrt{\frac{1}{n}\sum e_t^2}$</td><td>The same question, but one large miss counts more than several small ones.</td></tr></tbody></table></div>
<h3>Work one by hand</h3>
<p>Three days have errors of $+10$, $-10$ and $+6$ cups. The bias is $6/3 = 2$. The MAE is $26/3 = 8.7$. The RMSE is $\sqrt{(100+100+36)/3} = 8.9$. Bias alone would tell the manager that all is well.</p>
<h3>The trap of percentages</h3>
<p>Managers like percentages, so many reports use [[MAPE::Mean absolute percentage error: the average of error size divided by the actual value]], the average of $|e_t| / y_t$. Move the slider and watch two misses of equal size.</p>
<div data-fig="mape"></div>
<p>The division by actual sales causes the trouble. If one day sells nothing, MAPE is undefined, and values near zero push it to extreme levels. Hyndman and Koehler describe both faults, and also note that it does not treat positive and negative errors alike. {{hk06}} A spare part that sells once a month cannot be judged with MAPE.</p>` },
  { id: 'mase', lens: 'data', title: 'One number you can compare: MASE', html: String.raw`
<p>To compare a stall with 120 cups a day and a part that sells twice a month, we need a measure without units. Hyndman and Koehler divide by the error of the naive forecast instead of by the sales. {{hk06}}</p>
$$\text{MASE} = \frac{\text{MAE of your method on new days}}{\text{MAE of the naive forecast on the learning days}}$$
<p>Read it like this:</p>
<ul><li><b>Below 1:</b> on average, smaller misses than the naive forecast made on the learning days.</li><li><b>Above 1:</b> worse than that naive forecast.</li></ul>
<p>The bottom of the fraction is zero only if every past value is the same, so the measure almost always exists. {{hk06}}</p>
<h3>With our numbers</h3>
<p>We learn from the first ${T} of 70 days. There, the naive forecast missed by ${fmt(M.scale, 1)} cups on average. On the last 21 days the seasonal naive forecast missed by ${mae(m.seasonal(D))}. So its MASE is $${fmt(M.testMAE(m.seasonal(D)), 1)} / ${fmt(M.scale, 1)} = ${ms(m.seasonal(D))}$.</p>
<div data-ask="1"></div>` },
  { id: 'smooth', lens: 'data', title: 'Learn from errors: exponential smoothing', html: String.raw`
<p>The naive forecast trusts only yesterday. A long average trusts all days equally. [[Exponential smoothing::New forecast = old forecast plus a share of the latest error]] sits between them. Each day, take the old forecast and correct it by a share $\alpha$ of the last miss:</p>
$$\hat{y}_{t+1} = \hat{y}_t + \alpha\,(y_t - \hat{y}_t)$$
<p>Suppose the forecast was 120, sales were 140, and $\alpha = 0.3$. The next forecast is $120 + 0.3 \times 20 = 126$. It moves toward the surprise, but only part of the way, because part of the surprise is luck.</p>
<h3>Why "exponential"?</h3>
<p>Put the formula into itself. Yesterday has weight $\alpha$, the day before $\alpha(1-\alpha)$, the day before that $\alpha(1-\alpha)^2$. Old days never vanish, but they fade by the same factor each day. Gardner's review covers this family of methods in depth. {{g06}}</p>
<div data-fig="smooth"></div>
<p>Two lessons are in this figure. First, with the raw data no value of $\alpha$ works well: the method runs after the weekend peak and arrives late. Second, when we divide by a weekday factor before smoothing and multiply it back after, the error falls by more than half. Knowing the structure of the data did more than tuning the parameter.</p>` },
  { id: 'fair', lens: 'data', title: 'A fair test uses days the method has not seen', html: String.raw`
<p>A method can look good by memorising the past. So we split the days: learn on the first ${T}, then forecast each of the last 21 days one step ahead, using only the days before it. This is a [[rolling origin::A test that moves forward one day at a time and uses only data from before that day]] test.</p>
<div data-fig="ladder"></div>
<p>The seasonal naive forecast beats the 7-day average and plain smoothing, which both sound more advanced. Only the method that uses the weekday pattern and smooths out luck beats it.</p>
<div class="key"><p><b>How sure are we?</b> Only 21 test days stand behind this ranking. A difference as small as the one between "average of 7 days" and "smoothing, no weekdays" could change next month. Trust large gaps, and repeat the test as new data arrive.</p></div>` },
  { id: 'evidence', lens: 'tech', title: 'What 5,507 teams learned with Walmart data', html: String.raw`
<p>Is machine learning worth it? The M5 competition tested this on 42,840 series of Walmart unit sales. {{m5}} The chart shows how many teams beat each simple benchmark with the entry they chose to submit.</p>
<div data-fig="m5"></div>
<p>More than half of the teams did not beat the naive forecast. That is the strongest argument for always reporting a baseline. But the best teams were much better: the winner's error was 22.4% below the best benchmark, a form of exponential smoothing. The winner averaged several LightGBM models, a method based on decision trees. {{m5}}</p>
<p>Three findings of the study are useful in practice: {{m5}}</p>
<ul><li>All of the top 50 methods used [[cross-learning::One model is trained on many series at the same time]]: one model learned from many products together.</li><li>Simple averages of several forecasts improved accuracy.</li><li>The gains were smaller for single products in single stores than for totals.</li></ul>
<p>So for one stall with one product, the method from section 5 is a sensible choice. With thousands of products, prices and promotions, machine learning has something to learn from.</p>` },
  { id: 'build', lens: 'tech', title: 'Build it: score a forecast', html: String.raw`
<p>Fill the four gaps. The code scores the seasonal naive forecast on the same 70 days as the figures. Python counts from the end with negative numbers: <code>sales[-21:]</code> means the last 21 values.</p>
<div data-code></div>
<p>When it works, change one thing: replace the forecast by the naive one, <code>sales[-22:-1]</code>. Before you run it, predict whether the MASE will be above or below 1.</p>` }],
  asks: [
  { q: 'A supplier of forecasting software says: "Our model has an average error of only 9%." What should you ask first?', opts: [['How large is the error of the seasonal naive forecast on the same days?', 'Without a baseline, 9% can be excellent or worthless.'], ['Which machine learning method do you use?', 'The method does not tell you if the result is good. Hint: compare with something free.'], ['Can you get it to 5%?', 'You do not know yet if 9% is good or bad. Hint: good compared with what?']] },
  { q: 'On new days your method has an MAE of 12 cups. On the learning days the naive forecast had an MAE of 16 cups. What is the MASE?', num: .75, tol: .005, hint: 'Your error goes on top, the naive error at the bottom.', why: '$12 / 16 = 0.75$. Your misses are 25% smaller than the naive misses on the learning days.' }],
  code: { task: 'Expected output: MASE 0.67', done: 'Copy it with the data and run it. The output should be <code>MASE 0.67</code>.', data: () => D, src: `
import numpy as np
sales = np.array(DATA)              # 70 days of cups sold
train, test = sales[:-21], sales[-21:]

forecast = sales[___:-7]            # the same weekday, one week earlier
mae = np.mean(np.abs(test - ___))
scale = np.mean(np.abs(np.diff(___)))   # naive error, learning days only

print("MASE", round(mae / ___, 2))`,
    gaps: [[['-28'], 'the test starts 21 days before the end. Go back 7 more days.', 6], [['forecast'], 'an error compares the real value with what we predicted.', 10], [['train'], 'the scale must not use the test days.', 7], [['scale'], 'MASE divides by the naive error.', 7]] },
  quiz: [
  { q: 'A report shows a bias of 0 and an MAE of 25 cups on sales of about 120. What does it mean?', opts: [['The misses are large, but too high and too low cancel out', 'Bias only shows the direction. The size is in the MAE.'], ['The forecast is perfect', 'With a perfect forecast the MAE would be 0 too. Hint: what happens to +25 and −25 in an average?'], ['The forecast is always too high', 'Then the bias would not be 0. Hint: bias keeps the sign of the errors.']] },
  { q: 'You forecast 10 units for a slow item and 2 are sold. What is the absolute percentage error of that day?', num: 400, tol: .5, hint: 'Divide the absolute error by what was really sold, not by the forecast.', why: '$|2 - 10| / 2 = 4$, so 400%. A miss of 8 units looks like a disaster only because sales were small.' },
  { q: 'The forecast was 200, sales were 180 and $\\alpha = 0.2$. What is the next forecast?', num: 196, tol: .05, hint: 'Start from 200 and move 20% of the way toward 180.', why: '$200 + 0.2 \\times (180 - 200) = 196$.' },
  { q: 'Your smoothing model always reaches the weekend peak one day late. What helps most?', opts: [['Remove the weekday pattern before smoothing and put it back after', 'The delay comes from structure that the model does not know.'], ['Use a higher α so that it reacts faster', 'It still reacts only after the peak has started. Hint: is the peak a surprise, or can you know it in advance?'], ['Use a lower α so that it is calmer', 'Then it misses the peak even more. Hint: the peak comes every week.']] },
  { q: 'Method A has an MASE of 0.40 on the days it learned from. Method B has 0.70 on days it has never seen. Which one do you choose?', opts: [['You cannot say yet: test A on unseen days first', 'A score on known days can come from memory.'], ['A, because 0.40 is lower', 'The two scores come from different kinds of days. Hint: which test is harder?'], ['B, because it is always better to be careful', 'B may well be worse. Hint: what is missing to compare them?']] }],
  handoff: ['order', 'You now have a forecast and the size of its error. Next: how many cups should you order when you know you will be wrong?'],
  figs: {
  draw(b) { figure(b, 'Your forecast for next week', 'Drag the dots, or select one and use the arrow keys. Then reveal the real sales.'); let you = Array(7).fill(120), open = false; const H = 270, lo = 70, hi = 180, Y = v => 14 + (hi - v) / (hi - lo) * (H - 50), past = D.slice(-28, -7); let W = 0; const X = i => x0 + (W - x0 - 14) * i / 27;
    const go = plot(b, H, w => { W = w; const g = [80, 110, 140, 170].map(v => `<line x1="${x0}" x2="${w}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="0" y="${Y(v) + 4}">${v}</text>`).join('');
      return `${g}<rect x="${X(20.5)}" y="6" width="${w - X(20.5)}" height="${H - 34}" rx="12" fill="var(--teal)" opacity=".09"/>${[0, 7, 14, 21].map(i => `<text x="${X(i)}" y="${H - 6}">${i < 21 ? `Week ${i / 7 + 1}` : 'Next week'}</text>`).join('')}<path d="${line(past.map((v, i) => [X(i), Y(v)]))}" fill="none" stroke="var(--navy)" stroke-width="2.500" stroke-linejoin="round"/>${past.map((v, i) => i % 7 > 4 ? `<circle cx="${X(i)}" cy="${Y(v)}" r="4" fill="var(--navy)"/>` : '').join('')}
      <path d="${line(you.map((v, i) => [X(21 + i), Y(v)]))}" fill="none" stroke="var(--teal)" stroke-width="2.500" stroke-dasharray="5 5"/>${open ? you.map((v, i) => `<line x1="${X(21 + i)}" x2="${X(21 + i)}" y1="${Y(v)}" y2="${Y(week[i])}" stroke="var(--hot)" stroke-width="4" stroke-linecap="round"/>`).join('') + `<path class="draw" pathLength="1" d="${line(week.map((v, i) => [X(21 + i), Y(v)]))}" fill="none" stroke="var(--navy)" stroke-width="3"/>` : ''}
      ${you.map((v, i) => `<circle data-i="${i}" tabindex="0" role="slider" aria-label="${M.DAYS[i]} forecast" aria-valuemin="${lo}" aria-valuemax="${hi}" aria-valuenow="${v}" cx="${X(21 + i)}" cy="${Y(v)}" r="${w < 520 ? 8 : 10}" fill="var(--teal)" stroke="var(--lift)" stroke-width="3" style="cursor:ns-resize;touch-action:none"/>`).join('')}`; }, 'Cups sold in the last three weeks and your forecast for the next seven days', true);
    const out = el('<div aria-live="polite"></div>'), btn = el('<button type="button" class="go">Reveal the real week</button>'); controls(b, btn); b.append(out);
    const show = () => { out.innerHTML = open ? nums([[fmt(maeOf(you), 1), 'your average miss, in cups'], [fmt(maeOf(before), 1), 'copying last week, day by day'], [fmt(maeOf(Array(7).fill(yday)), 1), 'repeating the last value', 'hot']]) + `<p class="say">${maeOf(you) <= maeOf(before) ? 'You beat the copy of last week. One week can be luck, so section 6 tests many days.' : 'Copying last week was better this time. Such a simple rule is the first thing to beat.'} You can still move the dots and watch your miss change.</p>` : ''; };
    const set = (i, v) => { you[i] = Math.round(Math.min(hi, Math.max(lo, v))); const f = document.activeElement?.dataset?.i; go(); if (f !== undefined) $(`[data-i="${f}"]`, go.host)?.focus({ preventScroll: true }); show(); }; let drag = null;
    go.host.addEventListener('pointerdown', e => { const r = go.host.getBoundingClientRect(), i = Math.round((e.clientX - r.left - x0) / (W - x0 - 14) * 27) - 21; if (i < 0 || i > 6) return; e.preventDefault(); drag = i; go.host.setPointerCapture(e.pointerId); set(i, hi - (e.clientY - r.top - 14) / (H - 50) * (hi - lo)); });
    go.host.addEventListener('pointermove', e => { if (drag !== null) set(drag, hi - (e.clientY - go.host.getBoundingClientRect().top - 14) / (H - 50) * (hi - lo)); }); ['pointerup', 'pointercancel'].forEach(k => go.host.addEventListener(k, () => { drag = null; }));
    go.host.addEventListener('keydown', e => { const i = e.target.dataset?.i, d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (i === undefined || !d) return; e.preventDefault(); set(+i, you[i] + d * 2); });
    btn.onclick = () => { open = true; btn.hidden = true; go(); show(); }; },
  mape(b) { figure(b, 'Same miss, different percentage', 'The forecast is always 10 units. The item sells a little less or a little more.'); const out = el('<div></div>'); const draw = e => { const a = e / (10 - e) * 100, c = e / (10 + e) * 100; flow(out, hbars([[`Sold ${10 - e}: forecast ${e} too high`, a, 'hot', 'low'], [`Sold ${10 + e}: forecast ${e} too low`, c, '', 'high']], Math.max(a, 100), 0, '%') + `<p class="say">Both days miss by exactly ${e} ${e === 1 ? 'unit' : 'units'}. The percentage error is ${fmt(a / c, 1)} times larger when less was sold. A team that is judged by MAPE therefore learns to forecast too low.</p>`); }; b.append(out); controls(b, range('Size of the miss', { min: 1, max: 9, value: 5, show: v => `${v} units` }, draw)); draw(5); },
  smooth(b) { figure(b, 'Tune α, then teach the method about weekdays', 'The last five weeks. Each forecast uses only the days before it.'); let a = .3, wk = 'raw'; const f = () => wk === 'raw' ? m.ses(D, a) : m.sesWeek(D, a), H = 230, Y = v => 10 + (180 - v) / 110 * (H - 40), out = el('<div></div>');
    const go = plot(b, H, w => { const s = 35, X = i => x0 + (w - x0 - 8) * i / (s - 1), y = D.slice(-s), g = f().slice(-s); return [80, 110, 140, 170].map(v => `<line x1="${x0}" x2="${w}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="0" y="${Y(v) + 4}">${v}</text>`).join('') + `<path d="${line(y.map((v, i) => [X(i), Y(v)]))}" fill="none" stroke="var(--navy)" stroke-width="2" opacity=".55"/><path d="${line(g.map((v, i) => [X(i), Y(v)]))}" fill="none" stroke="var(--teal)" stroke-width="3.500" stroke-linejoin="round"/><line x1="${X(14)}" x2="${X(14)}" y1="4" y2="${H - 24}" stroke="var(--soft)" stroke-dasharray="3 5"/><text x="${X(14) + 6}" y="${H - 8}">Test days</text><text class="b" x="${x0}" y="${H - 8}" style="fill:var(--teal)">Forecast</text><text class="b" x="${x0 + 74}" y="${H - 8}" style="fill:var(--navy)">Sales</text>`; }, 'Daily sales and the smoothed forecast');
    const show = () => { go(); out.innerHTML = nums([[mae(f()), 'average miss on the 21 test days'], [mae(m.seasonal(D)), 'seasonal naive, for comparison']]) + `<div style="margin-top:16px"><p class="soft" style="margin-bottom:6px">How much each past day counts</p>${plotWeights(a)}</div>`; }; const plotWeights = a => `<div style="display:flex;gap:4px;align-items:flex-end;height:58px;max-width:420px" role="img" aria-label="Weights of the last 12 days">${Array.from({ length: 12 }, (_, k) => `<i title="${k + 1} days ago: ${fmt(a * (1 - a) ** k * 100, 1)}%" style="flex:1;border-radius:6px 6px 2px 2px;background:var(--teal);height:${Math.max(3, a * (1 - a) ** k / .9 * 100)}%"></i>`).join('')}</div><p class="soft" style="margin:4px 0 0">Yesterday is on the left, 12 days ago on the right.</p>`;
    controls(b, range('α', { min: .05, max: .9, step: .05, value: a, show: v => v.toFixed(2) }, v => { a = v; show(); }), seg('Weekday pattern', [['raw', 'Raw sales'], ['week', 'Weekday pattern removed first']], wk, k => { wk = k; show(); })); b.append(out); show(); },
  ladder(b) { figure(b, 'Five methods, 21 unseen days', 'MASE: lower is better. The naive misses on the learning days are 1.'); b.append(el(`<div>${hbars([['Smoothing with weekday pattern, α = 0.1', M.mase(m.sesWeek(D))], ['Seasonal naive', M.mase(m.seasonal(D))], ['Average of the last 7 days', M.mase(m.average7(D)), 'dim'], ['Smoothing, no weekdays, α = 0.3', M.mase(m.ses(D)), 'dim'], ['Naive', M.mase(m.naive(D)), 'hot']], 1.15, 2)}</div>`)); },
  m5(b) { figure(b, 'Share of teams that beat each benchmark', 'Submissions selected by the 5,507 teams of the M5 "Accuracy" competition.'); b.append(el(`<div>${hbars([['Naive', 48.4], ['Seasonal naive', 35.8], ['Best benchmark: exponential smoothing', 7.5, 'hot']], 100, 1, '%')}</div>`)); } } }; }
