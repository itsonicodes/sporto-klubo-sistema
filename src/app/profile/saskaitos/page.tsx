import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { getUserInvoices } from "@/lib/invoice-controller";
import dashboard from "../../dashboard/dashboard.module.css";
import styles from "./page.module.css";

export default async function InvoicesPage() {
  const user = await getUser();
  if (!user) redirect("/login");

  const invoices = await getUserInvoices(user.id);

  return (
    <div className={dashboard.page}>
      <header className={dashboard.header}>
        <div className={`${dashboard.container} ${dashboard.headerInner}`}>
          <Link className={dashboard.logo} href="/dashboard">
            Gym<span>−</span>
          </Link>
          <nav className={dashboard.nav} aria-label="Pagrindinė navigacija">
            <Link href="/dashboard">Pagrindinis</Link>
            <Link href="/dashboard#treniruotes">Treniruotės</Link>
            <Link href="/dashboard#narystes">Narystės</Link>
            <Link href="/dashboard#tvarkarastis">Tvarkaraštis</Link>
          </nav>
          <div className={dashboard.headerActions}>
            <Link className={dashboard.profile} href="/profile" aria-current="page">Profilis</Link>
          </div>
        </div>
      </header>

      <main className={`${dashboard.container} ${styles.main}`}>
        <Link className={styles.backLink} href="/profile">← Grįžti į profilį</Link>
        <section className={styles.invoicePage} aria-labelledby="invoices-title">
          <p className={styles.eyebrow}>Mokėjimai</p>
          <h1 id="invoices-title">Mano sąskaitos</h1>
          <p className={styles.intro}>Visos jūsų sąskaitos.</p>

          {invoices.length === 0 ? (
              <p className={styles.empty}>Sąskaitų dar nėra.</p>
          ) : (
              <div className={styles.invoiceList}>
                {invoices.map((invoice) => (
                  <article className={styles.invoice} key={invoice.id}>
                    <div className={styles.invoiceHeader}>
                      <div>
                        <span className={styles.label}>Sąskaitos numeris</span>
                        <strong>{invoice.number}</strong>
                      </div>
                      <span className={`${styles.status} ${
                        invoice.statusId === 1 ? styles.statusPaid :
                        invoice.statusId === 3 ? styles.statusOverdue :
                        invoice.statusId === 4 ? styles.statusCancelled : ""
                      }`}>
                        {invoice.status}
                      </span>
                    </div>
                    <dl className={styles.details}>
                      <div><dt>Suma</dt><dd>{Number(invoice.amount).toFixed(2)} €</dd></div>
                      <div><dt>Išrašymo data</dt><dd>{invoice.issueDate}</dd></div>
                      <div><dt>Terminas</dt><dd>{invoice.dueDate}</dd></div>
                    </dl>
                    <div className={styles.description}>
                      <span className={styles.label}>Aprašymas</span>
                      <p>{invoice.description ?? "—"}</p>
                    </div>
                  </article>
                ))}
              </div>
          )}
        </section>
      </main>
    </div>
  );
}
