import { Compass } from 'lucide-react';
import { firebaseSetupError } from '../firebase';

export default function FirebaseSetupScreen() {
  return (
    <section className="min-h-screen bg-bgDeep flex flex-col items-center justify-center p-6">
      <article className="w-full max-w-md surface-card p-8 text-center">
        <span className="w-14 h-14 rounded-2xl bg-fill flex items-center justify-center mb-5 mx-auto">
          <Compass className="text-accent" size={28} strokeWidth={2} />
        </span>
        <h1 className="text-xl font-bold text-textMain mb-2">Firebase Not Configured</h1>
        <p className="text-sm text-textMuted leading-relaxed mb-4">
          Copy <code className="text-accent">.env.example</code> to <code className="text-accent">.env</code>{' '}
          and add your Firebase web app credentials.
        </p>
        {firebaseSetupError && (
          <p className="text-xs text-danger bg-danger/10 border border-danger/30 rounded-lg p-3 text-left">
            {firebaseSetupError}
          </p>
        )}
      </article>
    </section>
  );
}
