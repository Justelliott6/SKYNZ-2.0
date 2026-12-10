import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';

const api = process.env.REACT_APP_API_URL || (process.env.NODE_ENV === 'production' ? window.location.origin : 'http://localhost:3000');
const enrollmentKey = 'skynz_age_enrollment';

async function request(step, values) {
  const response = await fetch(api + '/api/adult-auth/' + step, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(values)
  });
  const data = response.status === 204 ? {} : await response.json();
  if (!response.ok) throw new Error(data.error || 'Unable to continue.');
  return data;
}

export default function AdultAccessPage({ localPage }) {
  const [config, setConfig] = useState(null);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [enrollment, setEnrollment] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(enrollmentKey)); } catch { return null; }
  });
  const [step, setStep] = useState(enrollment?.ticket ? 'age/finish' : 'email');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { setToken, setUser } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    fetch(api + '/api/adult-auth/config', { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error();
      return response.json();
    }).then(setConfig).catch(() => {
      if (!controller.signal.aborted) setError('Sign-in is temporarily unavailable.');
    });
    return () => controller.abort();
  }, []);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await request(step, { email, code, name, proof: enrollment?.proof, ticket: enrollment?.ticket });
      if (data.token) {
        sessionStorage.removeItem(enrollmentKey);
        setToken(data.token);
        setUser(data.creator);
        navigate('/dashboard', { replace: true });
      } else if (step === 'email') {
        setStep('confirm');
      } else if (step === 'confirm') {
        setEnrollment({ proof: data.proof });
        setCode('');
        setStep('age/start');
      } else if (step === 'age/start') {
        sessionStorage.setItem(enrollmentKey, JSON.stringify({ proof: enrollment.proof, ticket: data.ticket }));
        window.location.assign(data.url);
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (config?.hosted === false) return localPage;

  const labels = { email: 'Email a sign-in code', confirm: 'Confirm email', 'age/start': 'Verify age with Stripe', 'age/finish': 'Check verification' };
  const fieldStyle = 'mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-white';
  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-emerald-800 bg-slate-900 p-7">
        <a href="/" className="inline-block rounded-lg focus-visible:outline focus-visible:outline-emerald-300">
          <img src="/skynz-wordmark.webp" alt="SKYNZ home" width="156" height="117" className="rounded-lg" />
        </a>
        <h1 className="mt-4 text-3xl font-bold">Sign in or join SKYNZ</h1>
        <p className="mt-2 text-slate-300">New accounts require verified 18+ eligibility.</p>
        {error && <p className="mt-4 text-rose-300" role="alert">{error}</p>}
        {config?.hosted && !config.ready && <p className="mt-4 text-slate-300">Signup is awaiting provider setup.</p>}
        {config?.ready && (
          <form className="mt-5 space-y-4" onSubmit={submit}>
            {step === 'email' && <label className="block">Email<input className={fieldStyle} type="email" autoComplete="email" maxLength={254} value={email} onChange={event => setEmail(event.target.value)} required /></label>}
            {step === 'confirm' && <label className="block">Code sent to {email}<input className={fieldStyle} type="text" autoComplete="one-time-code" maxLength={20} value={code} onChange={event => setCode(event.target.value)} required /></label>}
            {step === 'age/start' && <>
              <label className="block">Name<input className={fieldStyle} autoComplete="name" maxLength={120} value={name} onChange={event => setName(event.target.value)} required /></label>
              <p className="text-sm text-slate-300">Stripe checks your ID and a matching selfie. SKYNZ stores your eligibility result.</p>
            </>}
            {step === 'age/finish' && <p className="text-slate-300">Check the result after completing verification with Stripe.</p>}
            <button disabled={busy} className="w-full rounded-lg bg-emerald-300 p-3 font-bold text-slate-950 disabled:opacity-60">{busy ? 'Working…' : labels[step]}</button>
            {step !== 'email' && <button type="button" className="underline" onClick={() => {
              sessionStorage.removeItem(enrollmentKey);
              setEnrollment(null);
              setCode('');
              setError('');
              setStep('email');
            }}>Start over</button>}
          </form>
        )}
        <details className="mt-6">
          <summary className="w-fit cursor-pointer text-sm text-emerald-300">Rabbit Easter egg</summary>
          <img src="/skynz-rabbit.webp" alt="The purple SKYNZ rabbit with raised arms inside a glowing ring" width="240" height="239" className="mt-3 rounded-lg" />
        </details>
      </section>
    </main>
  );
}
