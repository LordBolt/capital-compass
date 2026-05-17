import AppLogo from './AppLogo';
import { firebaseSetupError } from '../firebase';

export default function FirebaseSetupScreen() {
  return (
    <section className="min-h-screen bg-bgDeep flex flex-col items-center justify-center p-6">
      <article className="w-full max-w-md surface-card p-8 text-center">
        <AppLogo size="md" className="mb-5 mx-auto" />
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
