
"use client";

import { useActionState } from "react";
import styles from "../page.module.css";

type ActionState = {
  message: string;
  success: boolean;
};

const initialState: ActionState = {
  message: "",
  success: false
};

export default function ExtendForm({
  action,
  disabled
}: {
  action: (
    state: ActionState,
    formData: FormData
  ) => Promise<ActionState>;
  disabled: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    action,
    initialState
  );

  return (
    <form action={formAction} className={styles.extendForm}>

      <div className={styles.dateField}>
        <label htmlFor="duration">
          Pasirinkite pratęsimo laikotarpį
        </label>

        <select
          id="duration"
          name="duration"
          defaultValue="month"
          disabled={disabled || pending}
          className={styles.durationSelect}
        >
          <option value="month">1 mėnuo</option>
          <option value="year">1 metai</option>
        </select>
      </div>

      <button
        type="submit"
        className={styles.extendConfirmButton}
        disabled={disabled || pending}
      >
        {pending ? "Pratęsiama..." : "Pratęsti narystę →"}
      </button>

      {state.message && (
        <p
          className={
            state.success
              ? styles.successMessage
              : styles.errorMessage
          }
        >
          {state.message}
        </p>
      )}

    </form>
  );
}
