'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import styles from './treniruotes.module.css';

export type Training = {
  id: number; pavadinimas: string; aprasymas: string; sale: string;
  pradzia: string; pabaiga: string; vietu_sk: number; kaina: number | null;
  atsaukta: boolean; tipo_pavadinimas: string; treneris: string; mano: boolean;
};
export type TrainingType = { id: number; name: string };

const displayDate = (value: string) => value.slice(0, 16).replace('T', ' ');
const priceFormat = new Intl.NumberFormat('lt-LT', { style: 'currency', currency: 'EUR' });

export default function TrainingList({ trainings, types, isTrainer, registeredIds }: {
  trainings: Training[];
  types: TrainingType[];
  isTrainer: boolean;
  registeredIds: number[];
}) {
  const [registered, setRegistered] = useState<number[]>(registeredIds);
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const pending = busy || refreshing;

  async function mutate(method: 'POST' | 'PATCH', payload: object) {
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/treniruotes', {
        method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Veiksmo atlikti nepavyko.');
      setMessage(method === 'POST' ? 'Treniruotė sėkmingai sukurta.' : 'Treniruotė atšaukta.');
      startTransition(() => router.refresh());
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Nepavyko susisiekti su serveriu.');
      return false;
    } finally { setBusy(false); }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const price = String(values.get('kaina') ?? '').trim();
    const success = await mutate('POST', {
      pavadinimas: values.get('pavadinimas'), aprasymas: values.get('aprasymas'), sale: values.get('sale'),
      pradzia: values.get('pradzia'), pabaiga: values.get('pabaiga'),
      vietu_sk: Number(values.get('vietu_sk')), kaina: price === '' ? null : Number(price),
      tipas: Number(values.get('tipas')),
    });
    if (success) { form.reset(); setShowForm(false); }
  }

  async function cancel(id: number) {
    if (pending) return;
    if (await mutate('PATCH', { id })) setConfirmId(null);
  }

  async function register(id: number) {
  if (pending) return;

  setBusy(true);
  setError('');
  setMessage('');

  try {
    const response = await fetch('/api/treniruotes/registruotis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Registracija nepavyko.');
    }

    setRegistered(prev => [...prev, id]);
    setMessage(data.message);

    startTransition(() => router.refresh());

  } catch (e) {
    setError(e instanceof Error ? e.message : 'Nepavyko susisiekti su serveriu.');
  } finally {
    setBusy(false);
  }
}

  return (
    <>
      {isTrainer && (
        <div className={styles.toolbar}>
          <button type="button" className={styles.primaryButton} disabled={pending} aria-expanded={showForm}
            onClick={() => { setShowForm(!showForm); setError(''); setMessage(''); }}>
            {showForm ? 'Uždaryti formą' : '+ Sukurti treniruotę'}
          </button>
        </div>
      )}
      {isTrainer && showForm && (
        <form className={styles.form} onSubmit={create}>
          <h2>Nauja treniruotė</h2>
          <fieldset disabled={pending} className={styles.formGrid}>
            <label>Pavadinimas<input name="pavadinimas" required maxLength={255} /></label>
            <label>Salė<input name="sale" required maxLength={255} /></label>
            <label>Pradžia<input name="pradzia" type="datetime-local" required /></label>
            <label>Pabaiga<input name="pabaiga" type="datetime-local" required /></label>
            <label>Vietų skaičius<input name="vietu_sk" type="number" min="1" max="2147483647" step="1" required /></label>
            <label>Kaina (€), neprivaloma<input name="kaina" type="number" min="0" max="9999999.99" step="0.01" /></label>
            <label>Treniruotės tipas<select name="tipas" required defaultValue="">
              <option value="" disabled>Pasirinkite tipą</option>
              {types.map(type => <option value={type.id} key={type.id}>{type.name}</option>)}
            </select></label>
            <label className={styles.fullWidth}>Aprašymas<textarea name="aprasymas" required maxLength={255} rows={3} /></label>
          </fieldset>
          <button type="submit" className={styles.primaryButton} disabled={pending || types.length === 0}>{pending ? 'Saugoma…' : 'Sukurti treniruotę'}</button>
        </form>
      )}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {message && <p className={styles.success} role="status">{message}</p>}
      <h2 className={styles.listTitle}>Treniruotės</h2>
      {!trainings.length && <p className={styles.empty}>Treniruočių kol kas nėra.</p>}
      <div className={styles.grid}>
        {trainings.map(training => (
          <article key={training.id} className={`${styles.card} ${training.atsaukta ? styles.cancelledCard : ''}`}>
            <div className={styles.cardTags}>
              <span className={styles.tag}>{training.tipo_pavadinimas}</span>
              {training.mano && <span className={styles.tag}>Mano treniruotė</span>}
              {training.atsaukta && <span className={styles.cancelledTag}>Atšaukta</span>}
            </div>
            <h2>{training.pavadinimas}</h2>
            <p className={styles.description}>{training.aprasymas}</p>
            <dl className={styles.details}>
              <div><dt>Pradžia</dt><dd>{displayDate(training.pradzia)}</dd></div>
              <div><dt>Pabaiga</dt><dd>{displayDate(training.pabaiga)}</dd></div>
              <div><dt>Salė</dt><dd>{training.sale}</dd></div>
              <div><dt>Vietų skaičius</dt><dd>{training.vietu_sk}</dd></div>
              <div><dt>Kaina</dt><dd>{training.kaina === null ? 'Nenurodyta' : priceFormat.format(training.kaina)}</dd></div>
            </dl>
            <div className={styles.cardFooter}>
              <span className={styles.trainer}>
                <span className={styles.avatar}>{training.treneris.split(' ').filter(Boolean).slice(0, 2).map(s => s[0]).join('')}
                  </span>
                  {training.treneris}
                  </span>
            </div>
            {!isTrainer && !training.atsaukta && (
  registered.includes(training.id) ? (
    <button
      className={styles.secondaryButton}
      disabled
    >
      ✓ Užsiregistravote
    </button>
  ) : (
    <button
      className={styles.primaryButton}
      disabled={pending}
      onClick={() => register(training.id)}
    >
      {pending ? 'Registruojama…' : 'Registruotis'}
    </button>
  )
)}
            {isTrainer && training.mano && !training.atsaukta && (
              confirmId === training.id ? (
                <div className={styles.confirmBox}>
                  <p>Atšaukti šią treniruotę? Aktyvios registracijos taip pat bus atšauktos.</p>
                  <div className={styles.confirmActions}>
                    <button className={styles.cancelButton} disabled={pending} onClick={() => cancel(training.id)}>Taip, atšaukti</button>
                    <button className={styles.secondaryButton} disabled={pending} onClick={() => setConfirmId(null)}>Ne</button>
                  </div>
                </div>
              ) : <button className={styles.cancelButton} disabled={pending} onClick={() => { setConfirmId(training.id); setError(''); setMessage(''); }}>Atšaukti treniruotę</button>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
