// src/pages/Register.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleEmailRegister = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please enter the same password twice.');
      return;
    }

    setLoading(true);
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        normalizedEmail,
        password
      );
      // Always sign back out, even if sending the confirmation email
      // fails. Previously a failed send skipped signOut, leaving the
      // unverified account signed in and usable with no email sent.
      let verificationError = null;
      try {
        await sendEmailVerification(userCredential.user);
      } catch (sendErr) {
        verificationError = sendErr;
      } finally {
        await signOut(auth);
      }
      setPassword('');
      setConfirmPassword('');
      if (verificationError) {
        setError(
          'Account created, but the confirmation email could not be sent' +
          (verificationError.code ? ` (${verificationError.code})` : '') +
          '. Please sign in to try sending it again.'
        );
      } else {
        setNotice(
          `Account created. We sent a confirmation email to ${normalizedEmail}. ` +
          'Open that email and click the confirmation link, then sign in. ' +
          'If you do not see it, check Spam/Promotions.'
        );
      }
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        setError('That email already has an account. Please sign in instead.');
      } else if (err.code === 'auth/weak-password') {
        setError('Password is too weak. Use at least 6 characters.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else {
        setError(err.message || 'Account creation failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRegister = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const uid = result.user.uid;
      let accounts = JSON.parse(localStorage.getItem("accounts") || "[]");
      if (!accounts.find(acc => acc.id === uid)) {
        const account = {
          id: uid,
          name: result.user.displayName || result.user.email.split('@')[0] || "Google Trader",
          startingBalance: 10000,
          totalPnL: 0,
          createdAt: new Date().toISOString(),
        };
        accounts.push(account);
        localStorage.setItem("accounts", JSON.stringify(accounts));
        localStorage.setItem(`${uid}_trades`, JSON.stringify([]));
        localStorage.setItem(`${uid}_notes`, JSON.stringify([]));
        localStorage.setItem(`${uid}_journals`, JSON.stringify([]));
        localStorage.setItem(`dashboard_${uid}`, JSON.stringify({}));
      }
      localStorage.setItem("currentAccountId", uid);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Google sign-up failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-3 sm:p-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-xl shadow-xl p-5 sm:p-8">
        <h1 className="text-3xl font-bold text-center mb-8">Create Forge Journal Account</h1>
        {error && (
          <p className="text-red-500 text-center mb-6 bg-red-50 dark:bg-red-950/30 p-3 rounded">{error}</p>
        )}
        {notice && (
          <p className="text-green-700 dark:text-green-300 text-center mb-6 bg-green-50 dark:bg-green-950/30 p-3 rounded">{notice}</p>
        )}
        <form onSubmit={handleEmailRegister} className="space-y-5">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="mt-1"
              disabled={loading}
              autoComplete="email"
            />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              required
              minLength={6}
              className="mt-1"
              disabled={loading}
              autoComplete="new-password"
            />
          </div>
          <div>
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <Input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Enter the same password again"
              required
              minLength={6}
              className="mt-1"
              disabled={loading}
              autoComplete="new-password"
            />
          </div>
          <Button
            type="submit"
            className="w-full bg-green-600 hover:bg-green-700 mt-2"
            disabled={loading}
          >
            {loading ? 'Creating account...' : 'Create Account with Email'}
          </Button>
        </form>
        <div className="my-6 text-center text-gray-500 dark:text-gray-400">or</div>
        <Button
          onClick={handleGoogleRegister}
          variant="outline"
          className="w-full flex items-center justify-center gap-3 border-red-200 hover:bg-red-50 dark:hover:bg-red-950/30"
          disabled={loading}
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M12.24 10.285V14.4h6.806c-.275 1.765-2.056 5.174-6.806 5.174-4.095 0-7.44-3.39-7.44-7.565s3.345-7.565 7.44-7.565c2.33 0 3.918.98 4.82 1.83l3.28-3.16C18.72 1.45 15.66 0 12.24 0c-6.635 0-12 5.365-12 12s5.365 12 12 12c6.926 0 11.52-4.87 11.52-11.74 0-.79-.085-1.39-.185-1.99H12.24z"
            />
          </svg>
          Sign up with Google
        </Button>
        <p className="mt-8 text-center text-sm text-gray-600 dark:text-gray-400">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-blue-600 hover:underline font-medium"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
