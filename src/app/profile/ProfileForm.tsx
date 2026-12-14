"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import dashboard from "../dashboard/dashboard.module.css";
import styles from "./profile.module.css";

type Profile = { firstName: string; lastName: string; email: string; phone: string; birthDate: string };
type Questionnaire = { time: string; workout: string; frequency: number; comment: string };
type Membership = { name: string; endDate: string; status: string };
type SavedPaymentMethod = { id: number; cardholder: string; lastFour: string; expiry: string; isDefault: boolean; isActive: boolean };
const profileFields = [
  { name: "firstName", label: "Vardas", type: "text", autoComplete: "given-name" },
  { name: "lastName", label: "Pavardė", type: "text", autoComplete: "family-name" },
  { name: "email", label: "El. paštas", type: "email", autoComplete: "email" },
  { name: "phone", label: "Telefono numeris", type: "tel", autoComplete: "tel" },
  { name: "birthDate", label: "Gimimo data", type: "date", autoComplete: "bday" },
] as const;

export default function ProfileForm({ initialProfile, roleName, registeredAt, membership, questionnaire, demo, membershipPaymentSuccess }: {
  initialProfile: Profile; roleName: string; registeredAt: string;
  membership: Membership | null; questionnaire: Questionnaire | null; demo: boolean;
  membershipPaymentSuccess: boolean;
}) {
  const router = useRouter();
  const [savedProfile, setSavedProfile] = useState(initialProfile);
  const [draft, setDraft] = useState(initialProfile);
  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [questionnaireMessage, setQuestionnaireMessage] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingQuestionnaire, setSavingQuestionnaire] = useState(false);
  const [showPaymentMethodForm, setShowPaymentMethodForm] = useState(false);
  const [paymentMethodMessage, setPaymentMethodMessage] = useState("");
  const [savingPaymentMethod, setSavingPaymentMethod] = useState(false);
  const [showSavedPaymentMethods, setShowSavedPaymentMethods] = useState(false);
  const [savedPaymentMethods, setSavedPaymentMethods] = useState<SavedPaymentMethod[]>([]);
  const [savedPaymentMethodsMessage, setSavedPaymentMethodsMessage] = useState("");
  const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(false);
  const [deletingPaymentMethod, setDeletingPaymentMethod] = useState<number | null>(null);
  const [confirmDeletePaymentMethod, setConfirmDeletePaymentMethod] = useState<number | null>(null);

  const fullName = `${savedProfile.firstName} ${savedProfile.lastName}`;
  const initials = `${savedProfile.firstName[0] ?? ""}${savedProfile.lastName[0] ?? ""}`;

  function updateField(field: keyof Profile, value: string) {
    setDraft((previous) => ({ ...previous, [field]: value }));
    setProfileMessage("");
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingProfile(true);
    setProfileMessage("");
    try {
      const response = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
      const result = await response.json();
      if (response.status === 401) { router.replace("/login"); return; }
      if (!response.ok) { setProfileMessage(result.error); return; }
      setSavedProfile(result.profile);
      setDraft(result.profile);
      setProfileMessage("Profilio duomenys išsaugoti.");
      router.refresh();
    } catch { setProfileMessage("Nepavyko susisiekti su serveriu."); }
    finally { setSavingProfile(false); }
  }
  function cancelChanges() { setDraft(savedProfile); setProfileMessage(""); }
  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setSavingPassword(true);
    try {
      const response = await fetch("/api/profile/password", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok) { setPasswordMessage(result.error); return; }
      form.reset();
      router.replace("/login"); router.refresh();
    } catch { setPasswordMessage("Nepavyko susisiekti su serveriu."); }
    finally { setSavingPassword(false); }
  }
  async function saveQuestionnaire(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setSavingQuestionnaire(true);
    try {
      const response = await fetch("/api/profile/questionnaire", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, frequency: Number(data.frequency) }) });
      const result = await response.json();
      setQuestionnaireMessage(response.ok ? "Anketos duomenys išsaugoti." : result.error);
      if (response.ok) router.refresh();
    } catch { setQuestionnaireMessage("Nepavyko susisiekti su serveriu."); }
    finally { setSavingQuestionnaire(false); }
  }

  async function addPaymentMethod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSavingPaymentMethod(true);
    setPaymentMethodMessage("");
    try {
      const response = await fetch("/api/profile/payment-methods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardholder: data.get("cardholder"),
          cardNumber: data.get("cardNumber"),
          expiry: data.get("expiry"),
          securityCode: data.get("securityCode"),
          default: data.get("default") === "on",
        }),
      });
      const result = await response.json();
      if (response.status === 401) { router.replace("/login"); return; }
      if (!response.ok) { setPaymentMethodMessage(result.error); return; }
      form.reset();
      setShowPaymentMethodForm(false);
      setPaymentMethodMessage("Kortelė sėkmingai pridėta.");
    } catch {
      setPaymentMethodMessage("Nepavyko susisiekti su serveriu.");
    } finally {
      setSavingPaymentMethod(false);
    }
  }

  async function loadPaymentMethods() {
    setLoadingPaymentMethods(true);
    setSavedPaymentMethodsMessage("");
    try {
      const response = await fetch("/api/profile/payment-methods", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) { router.replace("/login"); return; }
      if (!response.ok) { setSavedPaymentMethodsMessage(result.error); return; }
      setSavedPaymentMethods(result.paymentMethods);
    } catch {
      setSavedPaymentMethodsMessage("Nepavyko susisiekti su serveriu.");
    } finally {
      setLoadingPaymentMethods(false);
    }
  }

  async function deletePaymentMethod(id: number) {
    setDeletingPaymentMethod(id);
    setSavedPaymentMethodsMessage("");
    try {
      const response = await fetch("/api/profile/payment-methods", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const result = await response.json();
      if (response.status === 401) { router.replace("/login"); return; }
      if (!response.ok) { setSavedPaymentMethodsMessage(result.error); return; }
      setSavedPaymentMethods((methods) => methods.filter((method) => method.id !== id));
      setConfirmDeletePaymentMethod(null);
      setSavedPaymentMethodsMessage("Mokėjimo būdas ištrintas.");
    } catch {
      setSavedPaymentMethodsMessage("Nepavyko susisiekti su serveriu.");
    } finally {
      setDeletingPaymentMethod(null);
    }
  }

  return (
    <div className={dashboard.page}>
      <header className={dashboard.header}>
        <div className={`${dashboard.container} ${dashboard.headerInner}`}>
          <Link className={dashboard.logo} href="/dashboard">
            Gym<span>−</span>
          </Link>

          <div className={dashboard.headerActions}>
            <Link className={styles.back} href="/dashboard" aria-current="page">
              ← Atgal į pradžią
            </Link>
          </div>
        </div>
      </header>

      <main className={`${dashboard.container} ${styles.main}`}>
        <section className={styles.summary} aria-labelledby="profile-name">
          <div className={styles.avatar} aria-hidden="true">{initials}</div>
          <div>
            <div className={styles.nameRow}>
              <h1 id="profile-name">{fullName}</h1>
              <span className={styles.badge}>{roleName}</span>
            </div>
            <p className={styles.memberSince}>Registracijos data: {registeredAt}</p>
          </div>
        </section>

        {membershipPaymentSuccess && (
          <p className={styles.paymentMethodMessage} role="status" aria-live="polite">
            Narystė aktyvuota sėkmingai.
          </p>
        )}

        <section className={`${styles.card} ${styles.membershipManagement}`}>
          <p className={styles.eyebrow}>● NARYSTĖS VALDYMAS</p>
          <h2>Mano narystė</h2>

          <div className={styles.membershipInfo}>
            <div>
              <span className={styles.membershipLabel}>Dabartinis planas</span>
              <strong>{membership?.name ?? "Nėra narystės"}</strong>
            </div>

            <div>
              <span className={styles.membershipLabel}>Galioja iki</span>
              <strong>{membership?.endDate ?? "—"}</strong>
            </div>

            <span className={styles.badge}>{membership?.status ?? "Nėra"}</span>
            {

            }
          </div>

          <p className={styles.profileMessage}>Čia rodoma šiuo metu galiojanti narystė.</p>
          <div className={styles.membershipActions}>
            {membership?.status === "aktyvi" ? (
              <>
                <Link
                  href="/narystes/pratesti"
                  className={styles.extendButton}
                >
                  Pratęsti narystę
                </Link>

                <Link
                  href="/narystes/nutraukti"
                  className={styles.cancelMembershipButton}
                >
                  Nutraukti narystę
                </Link>
              </>
            ) : (
              <Link
                href="/narystes"
                className={styles.extendButton}
              >
                Peržiūrėti narystes
              </Link>
            )}
            <Link href="/profile/saskaitos" className={styles.extendButton}>
              Peržiūrėti sąskaitas
            </Link>
            <button
              className={styles.cardButton}
              type="button"
              onClick={() => {
                setShowSavedPaymentMethods(true);
                void loadPaymentMethods();
              }}
            >
              Peržiūrėti korteles
            </button>
            <button
              className={`${styles.primary} ${styles.cardButton}`}
              type="button"
              onClick={() => {
                setPaymentMethodMessage("");
                setShowPaymentMethodForm(true);
              }}
            >
              Pridėti kortelę
            </button>
          </div>
          {paymentMethodMessage && (
            <p className={styles.paymentMethodMessage} role="status" aria-live="polite">
              {paymentMethodMessage}
            </p>
          )}
        </section>

        {showSavedPaymentMethods && (
          <div className={styles.modalBackdrop}>
            <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="saved-payment-methods-title">
              <div className={styles.modalHeader}>
                <h2 id="saved-payment-methods-title">Išsaugotos kortelės</h2>
                <button className={styles.modalClose} type="button" aria-label="Uždaryti" onClick={() => setShowSavedPaymentMethods(false)}>×</button>
              </div>
              {loadingPaymentMethods ? (
                <p role="status">Įkeliama...</p>
              ) : savedPaymentMethods.length === 0 && !savedPaymentMethodsMessage ? (
                <p>Išsaugotų kortelių nėra.</p>
              ) : savedPaymentMethods.length > 0 ? (
                <div className={styles.cardForm}>
                  {savedPaymentMethods.map((method) => (
                    <article className={styles.savedCard} key={method.id}>
                      <div className={styles.savedCardTop}>
                        <span className={styles.savedCardBrand}>TESTINĖ KORTELĖ</span>
                        {method.isDefault && <span className={styles.savedCardBadge}>NUMATYTOJI</span>}
                      </div>
                      <strong className={styles.savedCardNumber}>•••• •••• •••• {method.lastFour}</strong>
                      <div className={styles.savedCardMeta}>
                        <span>{method.cardholder}</span>
                        <span>Galioja iki {method.expiry.slice(5, 7)}/{method.expiry.slice(2, 4)}</span>
                      </div>
                      {!method.isActive && <span className={styles.savedCardInactive}>Neaktyvi kortelė</span>}
                      <div className={styles.savedCardActions}>
                        {confirmDeletePaymentMethod === method.id ? (
                          <>
                            <span>Ar tikrai ištrinti kortelę?</span>
                            <button
                              type="button"
                              disabled={deletingPaymentMethod === method.id}
                              onClick={() => void deletePaymentMethod(method.id)}
                            >
                              {deletingPaymentMethod === method.id ? "Trinama..." : "Taip, ištrinti"}
                            </button>
                            <button
                              className={styles.cancelDeleteButton}
                              type="button"
                              disabled={deletingPaymentMethod === method.id}
                              onClick={() => setConfirmDeletePaymentMethod(null)}
                            >
                              Atšaukti
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSavedPaymentMethodsMessage("");
                              setConfirmDeletePaymentMethod(method.id);
                            }}
                          >
                            Ištrinti
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              ) : null}
              <p className={styles.cardMessage} role="status">{savedPaymentMethodsMessage}</p>
              <div className={styles.actions}>
                <button type="button" onClick={() => {
                  setShowSavedPaymentMethods(false);
                  setPaymentMethodMessage("");
                  setShowPaymentMethodForm(true);
                }}>
                  Pridėti kortelę
                </button>
              </div>
            </section>
          </div>
        )}

        {showPaymentMethodForm && (
          <div className={styles.modalBackdrop}>
            <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="add-payment-method-title">
              <div className={styles.modalHeader}>
                <h2 id="add-payment-method-title">Pridėti kortelę</h2>
                <button className={styles.modalClose} type="button" aria-label="Uždaryti" onClick={() => setShowPaymentMethodForm(false)}>×</button>
              </div>
              <form className={styles.cardForm} onSubmit={addPaymentMethod}>
                <div className={styles.field}>
                  <label htmlFor="payment-cardholder">Vardas ir pavardė</label>
                  <input id="payment-cardholder" name="cardholder" maxLength={255} autoComplete="cc-name" required />
                </div>
                <div className={styles.field}>
                  <label htmlFor="payment-card-number">Testinės kortelės numeris</label>
                  <input id="payment-card-number" name="cardNumber" inputMode="numeric" autoComplete="off" maxLength={19} placeholder="4242 4242 4242 4242" required />
                </div>
                <div className={styles.cardFormRow}>
                  <div className={styles.field}>
                    <label htmlFor="payment-expiry">Galiojimo data</label>
                    <input id="payment-expiry" name="expiry" type="month" autoComplete="cc-exp" required />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="payment-security-code">Testinis CVV</label>
                    <input id="payment-security-code" name="securityCode" inputMode="numeric" autoComplete="off" maxLength={3} placeholder="123" required />
                  </div>
                </div>
                <label>
                  <input name="default" type="checkbox" />
                  Nustatyti numatytuoju
                </label>
                <p className={styles.cardMessage} role="status">{paymentMethodMessage}</p>
                <button className={styles.primary} type="submit" disabled={savingPaymentMethod}>
                  {savingPaymentMethod ? "Saugoma..." : "Išsaugoti kortelę"}
                </button>
              </form>
            </section>
          </div>
        )}

        <div className={styles.columns}>
          <section className={styles.card} aria-labelledby="details-title">
            <p className={styles.eyebrow}>● Profilio konfigūracija</p>
            <h2 id="details-title">Asmeninių duomenų redagavimas</h2>

            <form method="post" onSubmit={saveProfile}>
              <div className={styles.fields}>
                {profileFields.map(({ name, label, type, autoComplete }) => (
                  <div className={styles.field} key={name}>
                    <div className={styles.labelRow}>
                      <label htmlFor={name}>{label}</label>
                    </div>
                    <input
                      id={name}
                      name={name}
                      type={type}
                      autoComplete={autoComplete}
                      readOnly={demo && name === "email"}
                      value={draft[name]}
                      onChange={(event) => updateField(name, event.target.value)}
                      required
                    />
                  </div>
                ))}

              </div>

              <p className={styles.profileMessage} role="status">{profileMessage}</p>

              <div className={styles.actions}>
                <button type="button" onClick={cancelChanges}>Atšaukti</button>
                <button className={styles.primary} type="submit" disabled={savingProfile}>
                  {savingProfile ? "Saugoma..." : "Išsaugoti pakeitimus"}
                </button>
              </div>
            </form>
          </section>

          <section className={styles.card} aria-labelledby="security-title">
            <p className={styles.eyebrow}>♙ Saugumas ir prieiga</p>
            <h2 id="security-title">Slaptažodžio keitimas</h2>

            {demo && <p>Bendros testinės paskyros slaptažodis nekeičiamas. Norėdami išbandyti šią funkciją, susikurkite naują paskyrą.</p>}
            <form
              className={styles.securityForm}
              method="post"
              onSubmit={changePassword}
              onChange={() => setPasswordMessage("")}
            >
              <div className={styles.field}>
                <label htmlFor="current-password">Dabartinis slaptažodis</label>
                <div className={styles.passwordRow}>
                  <input
                    id="current-password"
                    name="currentPassword"
                    type={showCurrentPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="••••••••••"
                    required
                  />
                  <button
                    className={styles.visibility}
                    type="button"
                    aria-label={showCurrentPassword ? "Slėpti slaptažodį" : "Rodyti slaptažodį"}
                    aria-controls="current-password"
                    onClick={() => setShowCurrentPassword((visible) => !visible)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
                      <circle cx="12" cy="12" r="2.5" />
                      {showCurrentPassword && <path d="m3 3 18 18" />}
                    </svg>
                  </button>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="new-password">Naujas slaptažodis</label>
                <input
                  id="new-password"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Įveskite naują..."
                  required
                />
              </div>

              <button type="submit" disabled={demo || savingPassword}>Atnaujinti slaptažodį</button>
              {passwordMessage && (
                <p className={styles.passwordMessage} role="status">{passwordMessage}</p>
              )}
            </form>
          </section>
        </div>

        <section
          className={`${styles.card} ${styles.questionnaire}`}
          aria-labelledby="workout-questionnaire-title"
        >
          <p className={styles.eyebrow}>Treniruočių rekomendacijos</p>
          <h2 id="workout-questionnaire-title">Treniruočių anketa</h2>
          <p className={styles.questionnaireIntro}>Pasirinkite treniruočių laiką, rūšį ir dažnį. Rekomendacijos dar negeneruojamos.</p>
          <form method="post" onSubmit={saveQuestionnaire}>
            <div className={styles.fields}>
              <div className={styles.field}><label htmlFor="workout-time">Mėgstamas laikas</label>
                <select id="workout-time" name="time" defaultValue={questionnaire?.time ?? ""} required>
                  <option value="" disabled>Pasirinkite</option>
                  {["Ryte", "Dieną", "Vakare"].map(value => <option key={value}>{value}</option>)}
                </select></div>
              <div className={styles.field}><label htmlFor="workout-type">Mėgstama treniruotė</label>
                <select id="workout-type" name="workout" defaultValue={questionnaire?.workout ?? ""} required>
                  <option value="" disabled>Pasirinkite</option>
                  {["Jėgos", "Ištvermės", "Funkcinė", "Mobilumo", "Kita"].map(value => <option key={value}>{value}</option>)}
                </select></div>
              <div className={styles.field}><label htmlFor="workout-frequency">Treniruočių skaičius per savaitę</label>
                <input id="workout-frequency" name="frequency" type="number" min={1} max={7} defaultValue={questionnaire?.frequency ?? 3} required /></div>
              <div className={styles.field}><label htmlFor="workout-comment">Komentaras</label>
                <input id="workout-comment" name="comment" maxLength={255} defaultValue={questionnaire?.comment ?? ""} /></div>
            </div>
            <div className={styles.actions}><button type="submit" disabled={savingQuestionnaire}>Išsaugoti anketą</button></div>
            <p className={styles.profileMessage} role="status">{questionnaireMessage}</p>
          </form>
        </section>
      </main>

    </div>
  );
}
