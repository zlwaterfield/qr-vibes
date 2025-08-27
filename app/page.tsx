'use client';

import React, { useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { InstaQLEntity } from '@instantdb/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import db from '../lib/db';
import schema from '../instant.schema';

type QRCode = InstaQLEntity<typeof schema, 'qr_codes', { clicks: {} }>;

function Login() {
  const [sentEmail, setSentEmail] = useState('');

  return (
    <div className="flex justify-center items-center min-h-screen bg-secondary p-4">
      <div className="w-full max-w-sm bg-white rounded-md border border-border p-8 shadow-sm">
        {!sentEmail ? (
          <EmailStep onSendEmail={setSentEmail} />
        ) : (
          <CodeStep sentEmail={sentEmail} />
        )}
      </div>
    </div>
  );
}

function EmailStep({ onSendEmail }: { onSendEmail: (email: string) => void }) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const inputEl = inputRef.current!;
    const email = inputEl.value;
    onSendEmail(email);
    db.auth.sendMagicCode({ email }).catch((err) => {
      alert('Error: ' + err.body?.message);
      onSendEmail('');
    });
  };
  
  return (
    <form key="email" onSubmit={handleSubmit} className="space-y-4">
      <div className="text-center">
        <h2 className="text-2xl font-semibold">QR Vibes</h2>
        <p className="text-sm text-gray-600 mt-2">Create and manage QR codes</p>
      </div>
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">Email</label>
        <input
          ref={inputRef}
          type="email"
          className="w-full px-3 py-2 border border-border rounded focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors"
          placeholder="name@company.com"
          required
          autoFocus
        />
      </div>
      <button
        type="submit"
        className="w-full py-2 px-4 bg-blue-600 !text-white rounded hover:bg-blue-700 transition-colors font-medium"
      >
        Send Magic Code
      </button>
    </form>
  );
}

function CodeStep({ sentEmail }: { sentEmail: string }) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const inputEl = inputRef.current!;
    const code = inputEl.value;
    db.auth.signInWithMagicCode({ email: sentEmail, code }).catch((err) => {
      inputEl.value = '';
      alert('Error: ' + err.body?.message);
    });
  };

  return (
    <form key="code" onSubmit={handleSubmit} className="space-y-4">
      <div className="text-center">
        <h2 className="text-2xl font-semibold">Check your email</h2>
        <p className="text-sm text-gray-600 mt-2">
          We sent a code to <strong>{sentEmail}</strong>
        </p>
      </div>
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">Verification Code</label>
        <input
          ref={inputRef}
          type="text"
          className="w-full px-3 py-2 border border-border rounded focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors"
          placeholder="123456"
          required
          autoFocus
        />
      </div>
      <button
        type="submit"
        className="w-full py-2 px-4 bg-blue-600 !text-white rounded hover:bg-blue-700 transition-colors font-medium"
      >
        Verify Code
      </button>
    </form>
  );
}

function Dashboard() {
  const user = db.useUser();
  const router = useRouter();
  const [selectedQR, setSelectedQR] = useState<QRCode | null>(null);

  const { data, isLoading } = db.useQuery({
    qr_codes: {
      $: { 
        where: { 'owner.id': user.id },
        order: { created_at: 'desc' }
      },
      clicks: {}
    }
  });

  const qrCodes = data?.qr_codes || [];

  const toggleQRStatus = async (qrCode: QRCode) => {
    await db.transact(
      db.tx.qr_codes[qrCode.id].update({
        is_active: !qrCode.is_active
      })
    );
  };

  const deleteQR = async (qrId: string) => {
    if (confirm('Are you sure you want to delete this QR code?')) {
      await db.transact(db.tx.qr_codes[qrId].delete());
      setSelectedQR(null);
    }
  };

  const getQRUrl = (shortId: string) => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/r/${shortId}`;
    }
    return '';
  };

  if (isLoading) {
    return <div className="flex justify-center items-center min-h-screen">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-secondary">
      <div className="border-b border-border bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-xl font-semibold">QR Vibes</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">{user.email}</span>
              <button
                onClick={() => db.auth.signOut()}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-semibold">Your QR Codes</h2>
          <Link
            href="/create"
            className="px-4 py-2 bg-blue-600 !text-white rounded hover:bg-blue-700 transition-colors font-medium"
          >
            Create New QR Code
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {qrCodes.map((qr) => (
            <div
              key={qr.id}
              className="bg-white rounded-md border border-border p-6 hover:shadow-md transition-all cursor-pointer hover:border-muted"
              onClick={() => setSelectedQR(qr)}
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="font-semibold text-lg">{qr.title}</h3>
                <span
                  className={`px-2 py-1 text-xs rounded-sm font-medium ${
                    qr.is_active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {qr.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-4 truncate">{qr.destination_url}</p>
              <div className="flex justify-between items-center text-sm text-gray-500">
                <span>{qr.clicks?.length || 0} clicks</span>
                <span>{new Date(qr.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>

        {qrCodes.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">No QR codes yet</p>
            <Link
              href="/create"
              className="inline-block px-4 py-2 bg-[var(--primary)] text-white rounded hover:bg-[var(--primary-hover)] transition-colors font-medium"
            >
              Create Your First QR Code
            </Link>
          </div>
        )}
      </div>

      {selectedQR && (
        <div className="fixed inset-0 bg-black bg-opacity-20 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-md max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <h2 className="text-2xl font-semibold">{selectedQR.title}</h2>
                <button
                  onClick={() => setSelectedQR(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <div className="bg-secondary p-4 rounded border border-border flex justify-center">
                    <QRCodeCanvas
                      value={getQRUrl(selectedQR.short_id)}
                      size={200}
                      level="H"
                    />
                  </div>
                  <button
                    onClick={() => {
                      const canvas = document.querySelector('canvas');
                      if (canvas) {
                        const url = canvas.toDataURL('image/png');
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${selectedQR.title}.png`;
                        a.click();
                      }
                    }}
                    className="w-full mt-4 px-4 py-2 border border-border rounded hover:bg-secondary transition-colors font-medium"
                  >
                    Download QR Code
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Short URL</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={getQRUrl(selectedQR.short_id)}
                        readOnly
                        className="flex-1 px-3 py-2 border border-border rounded bg-secondary"
                      />
                      <button
                        onClick={() => navigator.clipboard.writeText(getQRUrl(selectedQR.short_id))}
                        className="px-3 py-2 border border-border rounded hover:bg-secondary transition-colors font-medium"
                      >
                        Copy
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Destination</label>
                    <input
                      type="text"
                      value={selectedQR.destination_url}
                      readOnly
                      className="w-full px-3 py-2 border border-border rounded bg-secondary"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Statistics</label>
                    <div className="bg-secondary rounded p-4 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Total Clicks</span>
                        <span className="font-semibold">{selectedQR.clicks?.length || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Created</span>
                        <span className="text-sm">{new Date(selectedQR.created_at).toLocaleDateString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Status</span>
                        <span className={`text-sm ${selectedQR.is_active ? 'text-green-600' : 'text-gray-600'}`}>
                          {selectedQR.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleQRStatus(selectedQR)}
                      className="flex-1 px-4 py-2 border border-border rounded hover:bg-secondary transition-colors font-medium"
                    >
                      {selectedQR.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => deleteQR(selectedQR.id)}
                      className="px-4 py-2 border border-red-200 text-danger rounded hover:bg-red-50 transition-colors font-medium"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>

              {selectedQR.clicks && selectedQR.clicks.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-semibold mb-3">Recent Clicks</h3>
                  <div className="border border-border rounded overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Time</th>
                          <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Referrer</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {selectedQR.clicks.slice(0, 5).map((click) => (
                          <tr key={click.id}>
                            <td className="px-4 py-2 text-sm">
                              {new Date(click.clicked_at).toLocaleString()}
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-600">
                              {click.referrer || 'Direct'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <div>
      <db.SignedIn>
        <Dashboard />
      </db.SignedIn>
      <db.SignedOut>
        <Login />
      </db.SignedOut>
    </div>
  );
}