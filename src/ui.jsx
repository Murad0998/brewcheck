import React, { useEffect, useState as use } from 'react';
import { createRoot } from 'react-dom/client';
import { Camera, Coffee, Check, ClipboardCheck, LayoutDashboard, ClipboardList, ListTodo, FileText, Store, Plus, Sparkles, Printer, X, Trash2, Clock3, ChartNoAxesCombined, KeyRound, ScanLine, LogOut } from 'lucide-react';
import { expiry, score, status, validDay } from './domain.mjs';
import { manualAnswer, replacePhoto } from './answers.mjs';
import { selectionBox } from './scanner.mjs';
import { scan as browserScan, call, compress, offline, recordVisit, save, stored, today } from './client.mjs';
import { suggest, splitNotes } from './catalog.mjs';
const date = d => d ? d.split('-').reverse().join('.') : '—';
const nav = [['home', 'Обзор', LayoutDashboard], ['templates', 'Шаблоны', ClipboardList], ['tasks', 'Задачи', ListTodo], ['reports', 'Отчёты', FileText], ['account', 'Сеть', Store]];
const logo = <span className="brand"><i><Coffee size={23} /></i>BrewCheck</span>;
function HomeButton({ onClick }) {
  return <button type="button" className="plain home-link" title="На главную" aria-label="BrewCheck — на главную" onClick={onClick}>{logo}</button>;
}
const badge = score => <strong className={'tag ' + (score < 80 ? 'amber' : '')}>{score} / 100</strong>;
function Landing({
  enter,
  resume,
  fail
}) {
  const [panel, set] = use(''),
    [name, N] = use(''),
    [mail, M] = use(''),
    [sent, S] = use(false);
  useEffect(() => {
    void recordVisit();
  }, []);
  const toggle = p => {
    set(p);
    N('');
  };
  return <div className="landing">
 <header><HomeButton onClick={() => window.scrollTo({top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})} />
 {resume ? <button onClick={resume}>Вернуться</button> : <div className="row"><button className="plain" onClick={() => toggle('login')}>Войти</button><button className="primary" onClick={() => toggle('register')}>Создать сеть</button></div>}</header>
 <main className="hero"><section>
 <div className="kicker"><span /> ДЛЯ СЕТЕЙ ИЗ 3–30 КОФЕЕН</div>
 <h1>Каждая смена <em>под контролем</em></h1>
 <p>Проводите проверки с телефона, находите просрочку по фото и следите, как команда исправляет нарушения.</p>
 {resume ? <div className="row actions"><button className="primary" onClick={resume}>Продолжить работу</button></div> : <>
 <div className="row actions"><button className="primary" onClick={() => enter('demo')}>Открыть демо</button><button onClick={() => toggle('register')}>Начать проверку</button></div>
 <small>Демо с тремя кофейнями · Без регистрации</small></>}</section>
 <div className="art" aria-label="Пример отчёта">
 <svg viewBox="0 0 540 520" width="100%" aria-hidden="true">
 <defs><radialGradient id="coffee"><stop stopColor="#d69148" /><stop offset=".88" stopColor="#a34c1e" /><stop offset="1" stopColor="#e9b05e" /></radialGradient>
 <linearGradient id="porcelain" x2="1" y2="1"><stop stopColor="#fffcf1" /><stop offset="1" stopColor="#d1c5a5" /></linearGradient></defs>
 <g transform="translate(337 193) rotate(26)"><circle cy="17" r="169" fill="#192d24" opacity=".19" /><circle r="168" fill="url(#porcelain)" /><circle r="145" stroke="#f8f6e8" fill="none" strokeWidth="3" /><rect x="101" y="-25" width="60" height="50" rx="22" fill="#faf6e9" /><circle cy="8" r="121" fill="#b9ac92" /><circle r="121" fill="#fffdf5" /><circle r="109" fill="url(#coffee)" />
 <g fill="#fff1d2"><path d="M0 -34 C-62 -90 -67 -18 0 9 C67 -18 62 -90 0 -34" />
 {[0, 1, 2, 3].map(i => <path key={i} transform={'translate(0 ' + i * 18 + ') scale(' + (1 - i * .12) + ')'} d="M0 25 Q-50 13 -67 -31 Q-75 9 0 35 Q75 9 67 -31 Q50 13 0 25" />)}
 <path d="M0 92 Q-3 60 -5 -18 L5 -18 Q4 60 0 92" /></g></g>
 <g transform="translate(447 406) rotate(-35)" fill="#52311e"><ellipse rx="23" ry="33" /><path d="M0 -32 C-22 0 24 0 0 32" stroke="#bd8655" strokeWidth="4" fill="none" /></g>
 </svg>
 <div className="receipt"><div className="between"><b>Покровка</b><span className="tag">Смена открыта</span></div><h2>Открытие кофейни</h2>
 {['Чистота стойки', 'Срок годности молока', 'Выкладка на витрине'].map(x => <div key={x} className="tick"><Check />{x}</div>)}
 <div className="between"><small>Итог проверки</small>{badge(100)}</div></div></div></main>
 <div className="pitch">{[[ClipboardList, 'План на смену', 'Опишите, что важно проверить. Отредактируйте вопросы, баллы и требования к фото.'], [ScanLine, 'Срок годности', 'Сфотографируйте дату на упаковке. Сверьте результат и добавьте его в проверку.'], [ClipboardCheck, 'Фото результата', 'Назначьте ответственного и срок. Закройте задачу, когда увидите исправление.']].map(([I, t, p]) => <section key={t}><I /><h2>{t}</h2><p>{p}</p></section>)}</div>
 <section className="contact"><div><h2>Подключить кофейни</h2><p>Пилотный тариф · 790 ₽ за точку в месяц</p></div>
 {sent ? <strong>{offline ? 'Пример заявки сохранён в этом браузере' : 'Заявка принята'}</strong> : <form className="row" onSubmit={async e => {
        e.preventDefault();
        try {
          await call({
            type: 'lead',
            contact: mail
          });
          S(true);
        } catch (e) {
          fail(e);
        }
      }}><input placeholder="Рабочая почта" type="email" required value={mail} onChange={e => M(e.target.value)} /><button>Оставить заявку</button></form>}
 </section>
 {panel && <div className="shade"><form className="card modal" onSubmit={e => {
        e.preventDefault();
        enter(panel === 'login' ? name.trim() : null, panel === 'register' ? name.trim() : null);
      }}>
 <div className="between"><h2>{panel === 'login' ? 'Вход в сеть' : 'Создание сети'}</h2><button className="icon" type="button" onClick={() => set('')}><X /></button></div>
 <label>{panel === 'login' ? 'Код доступа из раздела «Сеть»' : 'Название первой кофейни'}<input required maxLength={60} value={name} onChange={e => N(e.target.value)} placeholder={panel === 'login' ? 'Вставьте код' : 'Например, Сретенка'} autoFocus /></label>
 {offline && <small>Версия для одного браузера. Все данные останутся на этом устройстве.</small>}
 <button className="primary" disabled={!name.trim()}>{panel === 'login' ? 'Войти' : 'Создать сеть'}</button></form></div>}
 </div>;
}
function Photo({
  value,
  onChange,
  label = 'Фото',
  required = false
}) {
  const [err, E] = use('');
  return <div className="photo">{value && <img src={value} alt={label} />}<label className="upload"><Camera />{value ? 'Заменить' : label}{required && !value ? ' *' : ''}
 <input type="file" accept="image/*" onChange={async e => {
        const f = e.target.files[0];
        if (!f) return;
        E('');
        try {
          onChange(await compress(f));
        } catch {
          E('Попробуйте снимок в JPEG или PNG');
        }
      }} /></label>
 {value && <button className="icon" type="button" onClick={() => onChange('')} aria-label="Убрать фото"><Trash2 /></button>}{err && <small>{err}</small>}</div>;
}
function Evidence({
  id,
  token
}) {
  const [image, I] = use(''),
    [large, L] = use(false);
  useEffect(() => {
    if (!id || id === 'demo') return;
    if (id.startsWith('data:')) I(id);else call({
      type: 'photo',
      id
    }, token).then(r => I(r.image)).catch(() => I('error'));
  }, [id]);
  if (!id) return null;
  if (id === 'demo') return <small>Демо · фото не приложено</small>;
  if (!image || image === 'error') return <small>{image ? 'Не удалось загрузить фото' : 'Загрузка фото…'}</small>;
  return <button className={'evidence ' + (large ? 'large' : '')} onClick={() => L(!large)}><img alt="Фото проверки" src={image} /></button>;
}
function Editor({
  mode,
  initial,
  go,
  mutate,
  token,
  fail
}) {
  const [tpl, T] = use(initial || {
      title: '',
      items: []
    }),
    [prompt, P] = use(''),
    [engine, En] = use(''),
    [busy, B] = use(false);
  const patch = (k, v) => T({
    ...tpl,
    items: tpl.items.map((it, i) => i === k ? {
      ...it,
      ...v
    } : it)
  });
  const generate = async () => {
    B(true);
    try {
      const r = await call({
        type: 'suggest',
        prompt
      }, token);
      T({
        ...r.template,
        id: tpl.id
      });
      En(r.engine);
    } catch (e) {
      T({
        ...suggest(prompt),
        id: tpl.id
      });
      En('Модель недоступна. Вопросы подобраны из базы.');
    } finally {
      B(false);
    }
  };
  return <div className="flow"><section className="card tint"><h2><Sparkles /> Черновик по описанию</h2>
 <small>{mode === 'OpenAI' ? 'Для создания черновика описание отправится в OpenAI.' : 'Подбор по каталогу кофейни. Для списка разделите пункты запятыми. Можно указать баллы и обязательное фото.'}</small>
 <textarea rows={3} placeholder="Сроки молока 40 баллов с фото, температура холодильника, форма бариста" value={prompt} maxLength={400} onChange={e => P(e.target.value)} />
 <button disabled={!prompt.trim() || busy} onClick={generate}>{busy ? 'Подбираем…' : tpl.items.length ? 'Заменить вопросы' : 'Составить чек-лист'}</button> <button disabled={!prompt.trim() || busy} onClick={() => {
        const {
          items,
          review
        } = splitNotes(prompt);
        T({
          id: tpl.id,
          title: tpl.title || 'Проверка по заметкам',
          items
        });
        En(review.length ? 'Сохранены дословно, проверьте формулировки: ' + review.join(', ') : 'Похожие пункты объединены. Сверьте результат с заметками.');
      }}>Разобрать список по пунктам</button><small>Для разбора списка разделяйте заметки запятыми или переносами строк. Оба действия заменяют текущие вопросы.</small>{engine && <small>{engine}</small>}</section>
 <section className="card"><label>Название шаблона<input value={tpl.title} placeholder="Контроль смены" maxLength={100} onChange={e => T({
          ...tpl,
          title: e.target.value
        })} /></label>
 {tpl.items.map((it, k) => <div className="editrow" key={k}><label>Вопрос {k + 1}<textarea rows={2} maxLength={250} value={it.q} onChange={e => patch(k, {
            q: e.target.value
          })} /></label><div className="row"><label className="points">Баллы<input type="number" min="1" max="100" value={it.points} onChange={e => patch(k, {
              points: e.target.value
            })} /></label><label className="row"><input type="checkbox" checked={it.photo} onChange={e => patch(k, {
              photo: e.target.checked
            })} />Фото обязательно</label><button aria-label="Удалить" className="icon" onClick={() => T({
            ...tpl,
            items: tpl.items.filter((_, i) => i !== k)
          })}><Trash2 /></button></div></div>)}
 <button onClick={() => T({
        ...tpl,
        items: [...tpl.items, {
          q: '',
          points: 10,
          photo: false
        }]
      })}><Plus />Добавить вопрос</button></section>
 <button className="primary" disabled={busy} onClick={async () => {
      if (await mutate({
        type: 'template',
        value: tpl
      })) go('templates');
    }}>Сохранить шаблон</button></div>;
}
function DateRegion({ image, region, change, disabled }) {
  const [corner, setCorner] = use(null);
  const mark = e => {
    if (disabled) return;
    const img = e.currentTarget;
    const bounds = img.getBoundingClientRect();
    const point = { x: (e.clientX-bounds.left)/bounds.width, y: (e.clientY-bounds.top)/bounds.height };
    if (!corner) {
      change(null);
      setCorner(point);
      return;
    }
    const box = selectionBox(corner, point, img.naturalWidth, img.naturalHeight);
    setCorner(null);
    change(box && { box, w: img.naturalWidth, h: img.naturalHeight });
  };
  return <div className="region">
    <small aria-live="polite">{corner ? 'Теперь коснитесь противоположного угла.' :
      region ? 'Проверьте рамку. Чтобы изменить её, коснитесь фото ещё раз.' :
      'Коснитесь двух противоположных углов строки «Годен до». Оставьте небольшой отступ вокруг цифр.'}</small>
    <div className="frame">
      <img src={image} alt="Упаковка для выделения строки" draggable={false} onClick={mark} />
      {corner && <i style={{ left: corner.x*100+'%', top: corner.y*100+'%' }} />}
      {region && <span style={{
        left: region.box.left/region.w*100+'%', top: region.box.top/region.h*100+'%',
        width: region.box.width/region.w*100+'%', height: region.box.height/region.h*100+'%'
      }} />}
    </div>
  </div>;
}

function Scanner({ a, patch, token, mode }) {
  const [busy, setBusy] = use(false);
  const [scan, setScan] = use(null);
  const [selecting, setSelecting] = use(false);
  const [region, setRegion] = use(null);
  const changeRegion = next => {
    setRegion(next);
    setValue('');
    setScan(null);
  };
  const [value, setValue] = use(a.expiresOn || '');
  const [open, setOpen] = use(!!a.recheck);
  const read = async () => {
    setBusy(true);
    setValue('');
    setScan(null);
    let timer;
    try {
      const result = await Promise.race([
        mode === 'Tesseract.js' ? browserScan(a.file, region?.box) :
          call({ type: 'ocr', image: a.file }, token),
        new Promise((_, reject) => { timer = setTimeout(reject, 35000); })
      ]);
      setScan(result);
      setValue(result.date);
    } catch {
      setScan({ dates: [], error: 'Распознавание не удалось. Введите дату вручную.' });
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  };
  const result = validDay(value) ? expiry(value, today()) : null;
  const confirmDate = () => {
    patch({ ok: result.ok, expiresOn: value, recheck: false });
    setOpen(false);
  };
  return <div className="scan">
    {a.expiresOn && <b>Годен до {date(a.expiresOn)} · {expiry(a.expiresOn, today()).label}</b>}
    {a.recheck ? <div className="alert" role="alert">
      Ответ сброшен. Сверьте дату с упаковкой и подтвердите её заново.
      <button className="plain" onClick={() => patch({ recheck: false })}>Ответить вручную без даты</button>
    </div> : <button className="plain" aria-expanded={open} onClick={() => {
      if (a.expiresOn) patch({ ok: undefined, expiresOn: undefined, recheck: true });
      else setOpen(!open);
    }}><ScanLine />{a.expiresOn ? 'Проверить дату заново' : 'Проверить срок годности'}</button>}
    {open && <div className="scanBody">
      <small>Снимите крупно поле «Годен до». {mode === 'OpenAI' ? 'При распознавании фото передаётся в OpenAI.' : mode === 'Tesseract.js' ? 'Для загрузки модели нужен интернет.' : 'Распознавание на Mac.'}</small>
      {a.file && mode === 'Tesseract.js' && <button className="plain" disabled={busy} onClick={() => {
        setSelecting(!selecting);
        changeRegion(null);
      }}>{selecting ? 'Вернуться к целому фото' : 'Выделить строку с датой'}</button>}
      {selecting && <DateRegion image={a.file} region={region} change={changeRegion} disabled={busy} />}
      <button disabled={!a.file || busy || (selecting && !region)} onClick={read}>
        {busy ? 'Распознаём…' : selecting ? 'Распознать строку' : 'Распознать фото'}
      </button>
      {scan && a.file && !selecting && <img className="labelPhoto" src={a.file} alt="Упаковка для сверки даты" />}
      {scan && <div aria-live="polite">
        {scan.error || (!scan.dates.length ? 'Дата не найдена. Введите её вручную.' :
          scan.review ? 'Возможна ошибка. Сверьте каждую цифру с полем «Годен до» на фото.' :
          scan.date ? 'Сверьте срок с упаковкой.' : scan.dates.length > 1 ?
            'Найдено несколько дат. Выберите «Годен до».' :
            'Проверьте подпись. Выберите дату, только если это «Годен до».')}
        {scan.dates.length > 0 && <div className="row wrap candidates">
          {scan.dates.map(d => <button key={d} aria-pressed={value === d} className={value === d ? 'yes' : ''} onClick={() => setValue(d)}>{date(d)}</button>)}
        </div>}
        {scan.engine && <details><summary>{scan.engine} · текст с фото</summary><small>{scan.raw || 'Текст не найден'}</small></details>}
      </div>}
      <label>Годен до<input type="date" disabled={busy} min="2000-01-01" max="2099-12-31" value={value} onChange={e => setValue(e.target.value)} /></label>
      {result && <><b role="status" className={!result.ok ? 'red' : ''}>{result.label}</b>
        <button className="primary" onClick={confirmDate}>Подтвердить ответ «{result.ok ? 'Да' : 'Нет'}»</button></>}
    </div>}
  </div>;
}
function Inspection({
  s,
  selected,
  mutate,
  go,
  token,
  mode
}) {
  const [place, Place] = use(s.places[0]),
    [id, Id] = use(selected || s.templates[0].id);
  const tpl = s.templates.find(t => t.id === id);
  const blank = () => ({
    note: '',
    owner: '',
    due: today(1)
  });
  const [answers, A] = use(() => tpl.items.map(blank));
  const changePhoto = (i, file) => A(old => old.map((a, k) =>
    i === k ? replacePhoto(a, file) : a
  ));
  const count = answers.filter(a => a.ok != null).length;
  const patch = (i, x) => A(old => old.map((a, k) => i === k ? {
    ...a,
    ...x
  } : a));
  return <div className="flow"><section className="card dual"><label>Кофейня<select value={place} onChange={e => Place(e.target.value)}>{s.places.map(p => <option key={p}>{p}</option>)}</select></label>
 <label>Шаблон<select value={id} onChange={e => {
          const id = e.target.value;
          if (answers.some(a => a.ok != null || a.file || a.note) && !confirm('При смене шаблона ответы сбросятся. Продолжить?')) return;
          Id(id);
          A(s.templates.find(t => t.id === id).items.map(blank));
        }}>{s.templates.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label></section>
 <div className="progress"><div className="between"><b>Проверено {count} из {answers.length}</b><span>{count === answers.length ? badge(score(tpl.items.map((item, k) => ({
            ...item,
            ...answers[k]
          })))) : Math.round(100 * count / answers.length) + '%'}</span></div><progress max={answers.length} value={count} /></div>
 {tpl.items.map((it, i) => {
      const a = answers[i],
        change = v => patch(i, v);
      return <section className="card question" key={id + i}><small>Пункт {i + 1} · {it.points} балл.</small><h2>{it.q}</h2>
 <div className="dual"><button className={a.ok === true ? 'yes' : ''} disabled={a.recheck} onClick={() => change(manualAnswer(a, true))}><Check />Да</button><button className={a.ok === false ? 'no' : ''} disabled={a.recheck} onClick={() => change(manualAnswer(a, false))}><X />Нет</button></div>
 <input placeholder={a.ok === false ? 'Что исправить?' : 'Комментарий'} maxLength={300} value={a.note} onChange={e => change({
          note: e.target.value
        })} />
 <Photo value={a.file} required={it.photo} onChange={file => changePhoto(i, file)} label={it.photo ? 'Обязательное фото' : 'Добавить фото'} />
 {/срок|молок|годен|годност|дат[ауые]|просроч|упаков|маркиров|хранен/i.test(it.q) && <Scanner key={(a.photoVersion || 0) + '-' + !!a.recheck} a={a} patch={change} token={token} mode={mode} />}
 {a.ok === false && <div className="alert"><b>Будет создана задача</b><div className="dual fields"><label>Ответственный<input maxLength={60} placeholder="Имя сотрудника" value={a.owner} onChange={e => change({
                owner: e.target.value
              })} /></label><label>Исправить до<input type="date" min={today()} value={a.due} onChange={e => change({
                due: e.target.value
              })} /></label></div></div>}
 </section>;
    })}
 <button className="primary" onClick={async () => {
      const r = await mutate({
        type: 'audit',
        place,
        id,
        answers: answers.map(({ photoVersion, recheck, ...answer }) => answer)
      });
      if (r) go('report', r.audits[0].id);
    }}>Завершить проверку</button></div>;
}
function Task({
  t,
  s,
  mutate,
  token,
  go
}) {
  const [show, S] = use(false),
    [pic, P] = use('');
  const original = s.audits.find(a => a.id === t.audit).rows[t.k];
  return <section className="card task"><div className="between"><small>{t.place}</small><span className={'tag ' + (t.after ? '' : t.due < today() ? 'bad' : 'amber')}>{status(t, today())}</span></div>
 <h2>{t.title}</h2><p>{t.owner} · {t.after ? 'Закрыта ' + date(t.closed) : 'До ' + date(t.due)}</p>
 <div className="row"><button onClick={() => S(!show)}>{show ? 'Свернуть' : t.after ? 'Результат' : 'Закрыть задачу'}</button><button className="plain" onClick={() => go('report', t.audit)}>К отчёту</button></div>
 {show && <div className="flow"><p>{original.q}</p><Evidence id={original.file} token={token} />
 {t.after ? <Evidence id={t.after} token={token} /> : <><Photo value={pic} onChange={P} label="Фото после" required /><button disabled={!pic} className="primary" onClick={async () => {
          if (await mutate({
            type: 'close',
            id: t.id,
            after: pic
          })) {
            S(false);
            go('report', t.audit);
          }
        }}>Подтвердить исправление</button></>}</div>}</section>;
}
function Report({
  s,
  id,
  token,
  go
}) {
  const a = s.audits.find(a => a.id === id);
  return <div className="flow"><div className="between noprint"><button onClick={() => go('reports')}>Все отчёты</button><button onClick={() => window.print()}><Printer />Печать / PDF</button></div>
 <article className="card report"><div className="between">{logo}{badge(a.score)}</div><h2>{a.title}</h2><p>{a.place} · {date(a.date)}</p>
 {a.rows.map((r, k) => {
        const t = s.tasks.find(t => t.audit === id && t.k === k);
        return <div className="answer" key={k}><div className="between"><b>{r.q}</b><span className={'tag ' + (r.ok ? '' : 'bad')}>{r.ok ? 'Да' : 'Нет'} · {r.ok ? r.points : 0}/{r.points}</span></div>
 {r.expiresOn && <p>Годен до {date(r.expiresOn)} · {expiry(r.expiresOn, a.date).label}</p>}
 {r.note && <p>{r.note}</p>}<Evidence id={r.file} token={token} />
 {t && <div className="alert">Задача · {t.owner} · до {date(t.due)} · {status(t, today())}
 {t.after && <><p>После исправления · {date(t.closed)}</p><Evidence id={t.after} token={token} /></>}</div>}</div>;
      })}</article>
 {a.rows.some(r => !r.ok) && <button className="primary noprint" onClick={() => go('tasks')}>Открыть задачи</button>}</div>;
}
function History({
  s,
  go,
  short = false
}) {
  const [filter, F] = use('Все кофейни');
  const list = s.audits.filter(a => filter === 'Все кофейни' || a.place === filter);
  return <section className="card history"><div className="between wrap"><h2>{short ? 'Последние проверки' : 'История проверок'}</h2>{short ? <button className="plain" onClick={() => go('reports')}>Все отчёты</button> : <select value={filter} onChange={e => F(e.target.value)}>{['Все кофейни', ...s.places].map(p => <option key={p}>{p}</option>)}</select>}</div>
 {!list.length && <p>Здесь появятся результаты первой проверки.</p>}
 {list.slice(0, short ? 4 : undefined).map(a => <button key={a.id} onClick={() => go('report', a.id)} className="historyRow"><span><b>{a.place}</b><small>{a.title} · {date(a.date)}</small></span>{badge(a.score)}</button>)}</section>;
}
function Summary({
  s,
  go
}) {
  const active = s.tasks.filter(t => !t.after),
    avg = s.audits.length ? Math.round(s.audits.reduce((r, a) => r + a.score, 0) / s.audits.length) : '—';
  return <><div className="stats">
 <div className="stat featured"><div className="between">Средний балл<ChartNoAxesCombined /></div><h2>{avg}<small> / 100</small></h2>
 <small>По всем проверкам</small></div>
 <button className="stat" onClick={() => go('reports')}><div className="between">Проверки<ClipboardCheck /></div><h2>{s.audits.length}</h2><small>За всё время</small></button>
 <button className="stat" onClick={() => go('tasks')}><div className="between">Задачи<ListTodo /></div><h2>{active.length}</h2><small>Просрочено · {active.filter(t => t.due < today()).length}</small></button></div>
 <div className="split"><div className="card"><div className="between"><h2>Кофейни</h2><button className="plain" onClick={() => go('account')}><Plus />Добавить</button></div>
 <small>Последний балл и изменение с прошлой проверки</small>
 {s.places.map(p => {
          const [last, prev] = s.audits.filter(a => a.place === p);
          const delta = prev ? last.score - prev.score : null;
          return <div className="location" key={p}><div className="between"><b>{p}</b><div className="row">{prev && <span className={delta < 0 ? 'red' : 'good'}>{delta > 0 ? '+' : ''}{delta}</span>}<b>{last?.score ?? '—'}</b></div></div>
 <progress value={last?.score || 0} max={100} /><small>{last ? date(last.date) : 'Нет проверок'} · Открытых задач {active.filter(t => t.place === p).length}</small></div>;
        })}</div>
 <div className="card"><div className="between"><h2>Ближайшие задачи</h2><button className="plain" onClick={() => go('tasks')}>Все</button></div>
 {!active.length ? <p>Открытых задач пока нет.</p> : active.sort((a, b) => a.due.localeCompare(b.due)).slice(0, 3).map(t => <button className="todo" key={t.id} onClick={() => go('tasks')}><Clock3 /><div><b>{t.title}</b><small>{t.place} · {t.owner} · {date(t.due)}</small></div></button>)}</div></div>
 <History s={s} go={go} short /></>;
}
function Account({
  s,
  token,
  mutate,
  quit,
  go
}) {
  const [p, P] = use(''),
    [visible, V] = use(false);
  return <div className="flow"><section className="card"><h2>Кофейни сети</h2>{s.places.map(x => <p key={x}>{x}</p>)}<form className="row" onSubmit={async e => {
        e.preventDefault();
        if (await mutate({
          type: 'place',
          name: p
        })) P('');
      }}><input required maxLength={60} placeholder="Новая кофейня" value={p} onChange={e => P(e.target.value)} /><button>Добавить</button></form></section>
 {!s.demo && <section className="card"><h2><KeyRound />Код доступа к сети</h2><p>Сохраните код перед выходом. Любой, у кого он есть, получает полный доступ к сети. {offline ? 'В этой версии код работает только в текущем браузере.' : ''}</p>
 <button onClick={() => V(!visible)}>{visible ? 'Скрыть' : 'Показать код'}</button>{visible && <input aria-label="Код" readOnly value={token} onFocus={e => e.target.select()} />}</section>}
 <section className="card"><h2>Первые действия</h2>{s.demo ? <p>Аналитика доступна в созданной сети.</p> : ['Регистрация', 'Первый шаблон', 'Первая проверка', 'Первая задача'].map((t, k) => {
        const event = s.events.find(e => e.type === ['registration', 'template', 'audit', 'task'][k]);
        return <p className="between" key={t}>{t}<small>{event ? new Date(event.at).toLocaleString('ru') : '—'}</small></p>;
      })}</section>
 <button className="primary" onClick={() => go('inspect')}>Начать проверку</button><button onClick={quit}><LogOut />Выйти</button></div>;
}
function App() {
  const [s, State] = use(null),
    [token, Token] = use(''),
    [mode, Mode] = use(''),
    [showLanding, setShowLanding] = use(false),
    [page, Page] = use('home'),
    [arg, Arg] = use(null),
    [error, E] = use(''),
    [busy, B] = use(false),
    [done, D] = use(false);
  const fail = e => E(e.message || 'Не удалось выполнить действие');
  function go(p, a = null) {
    if (p === 'tasks') D(false);
    Page(p);
    Arg(a);
    E('');
    window.scrollTo(0, 0);
  }
  async function enter(code, name) {
    B(true);
    try {
      const r = await call(name ? {
        type: 'register',
        name
      } : {
        type: 'load'
      }, code);
      const t = r.token || code;
      Token(t);
      save('brew-token', t);
      State(r.state);
      Mode(r.mode);
      go(name ? 'account' : 'home');
    } catch (e) {
      fail(e);
    } finally {
      B(false);
    }
  }
  useEffect(() => {
    const t = stored('brew-token');
    if (t) enter(t);
  }, []);
  async function mutate(a) {
    if (busy) return;
    B(true);
    try {
      const r = await call({
        ...a,
        version: s.version
      }, token);
      State(r.state);
      E('');
      return r.state;
    } catch (e) {
      fail(e);
    } finally {
      B(false);
    }
  }
  function switchLanding(visible) {
    E('');
    setShowLanding(visible);
    window.scrollTo(0, 0);
  }
  function quit() {
    save('brew-token', '');
    State(null);
    Token('');
    go('home');
  }
  const active = s?.tasks.filter(t => !t.after) || [];
  const props = {
    s,
    token,
    mode,
    mutate,
    go,
    quit,
    fail
  };
  return <>{error && <button className="toast" role="alert" onClick={() => E('')}>{error}<X /></button>}{busy && <div className="loading">Загрузка…</div>}
 {(!s || showLanding) && <Landing enter={enter} fail={fail} resume={s ? () => switchLanding(false) : null} />}
 {s && <div className="app" hidden={showLanding}>
 <aside><HomeButton onClick={() => switchLanding(true)} /><nav>{nav.map(([key, title, I]) => <button className={page === key ? 'current' : ''} key={key} onClick={() => {
            go(key);
            D(false);
          }}><I />{title}{key === 'tasks' && active.length > 0 && <b>{active.length}</b>}</button>)}</nav>
 <div className="bottom"><small>{s.demo ? 'Демонстрационная сеть' : s.name}</small><button className="plain" onClick={quit}><LogOut />Выйти</button></div></aside>
 <main className="workspace">
 <div className="between top"><HomeButton onClick={() => switchLanding(true)} /><small>{s.demo ? 'Демо-данные' : offline ? 'Локальная версия' : s.name}</small></div>
 <header className="between"><div><small>{s.demo ? 'Демо-сеть · ' : ''}{date(today())} · Москва</small>
 <h1>{nav.find(n => n[0] === page)?.[1] || {
                inspect: 'Новая проверка',
                edit: arg ? 'Настройка шаблона' : 'Новый шаблон',
                report: 'Отчёт'
              }[page]}</h1></div>
 {page === 'templates' ? <button className="primary" onClick={() => go('edit')}><Plus />Шаблон</button> : ['home', 'reports'].includes(page) ? <button className="primary" onClick={() => go('inspect')}><Plus />Проверка</button> : null}</header>
 {page === 'home' && <Summary {...props} />}
 {page === 'account' && <Account {...props} />}
 {page === 'templates' && <div className="flow">{s.templates.map(t => <section className="card" key={t.id}><h2>{t.title}</h2><p>{t.items.length} вопросов · {t.items.reduce((r, a) => r + a.points, 0)} балл.</p>
 <div className="row"><button onClick={() => go('edit', t)}>Изменить</button><button className="primary" onClick={() => go('inspect', t.id)}>Проверить</button></div></section>)}</div>}
 {page === 'edit' && <Editor {...props} initial={arg} />}
 {page === 'inspect' && <Inspection {...props} selected={arg} />}
 {page === 'reports' && <History {...props} />}
 {page === 'report' && <Report {...props} id={arg} />}
 {page === 'tasks' && <div className="flow"><div className="row"><button className={!done ? 'yes' : ''} onClick={() => D(false)}>Открытые · {active.length}</button><button className={done ? 'yes' : ''} onClick={() => D(true)}>Закрытые · {s.tasks.length - active.length}</button></div>
 {s.tasks.filter(t => !!t.after === done).map(t => <Task {...props} t={t} key={t.id} />)}{!s.tasks.some(t => !!t.after === done) && <section className="card">Здесь пока нет задач.</section>}</div>}
 </main></div>}</>;
}
export { App, Landing, Summary, Editor, Inspection, Task, Report, Account, History };
if (typeof document !== 'undefined') createRoot(document.getElementById('root')).render(<App />);
