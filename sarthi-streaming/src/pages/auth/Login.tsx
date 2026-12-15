import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../config/firebase";
export default function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="login">
      <h1>Sarthi MatchFlix</h1>
      <p>Sign in with your existing Sarthi account.</p>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setBusy(true);
          setError("");
          try {
            await signInWithEmailAndPassword(
              auth,
              String(data.get("email")),
              String(data.get("password")),
            );
          } catch {
            setError("Unable to sign in. Check your credentials.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <input name="email" type="email" placeholder="Email" required />
        <input name="password" type="password" placeholder="Password" required />
        <button disabled={busy}>Sign in</button>
      </form>
      <p role="alert">{error}</p>
    </main>
  );
}
