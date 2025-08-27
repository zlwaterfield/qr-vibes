'use client';

import React, { useState } from 'react';
import { nanoid } from 'nanoid';
import { id } from '@instantdb/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import db from '../../lib/db';

function CreateQRForm() {
  const user = db.useUser();
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const createQRCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !url || isCreating) return;
    
    setIsCreating(true);
    const shortId = nanoid(8);
    await db.transact(
      db.tx.qr_codes[id()]
        .update({
          title,
          destination_url: url,
          short_id: shortId,
          created_at: Date.now(),
          is_active: true
        })
        .link({ owner: user.id })
    );
    
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-secondary">
      <div className="border-b border-border bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link href="/" className="text-xl font-semibold hover:text-blue-600 transition-colors">
              QR Vibes
            </Link>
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

      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-md border border-border p-6">
          <div className="mb-6">
            <Link
              href="/"
              className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
            >
              <svg
                className="w-4 h-4 mr-1"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              Back to Dashboard
            </Link>
          </div>

          <h1 className="text-2xl font-semibold mb-6">Create New QR Code</h1>

          <form onSubmit={createQRCode} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-colors"
                placeholder="My Website"
                required
                autoFocus
              />
              <p className="mt-1 text-sm text-gray-500">
                Give your QR code a memorable name
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Destination URL
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-colors"
                placeholder="https://example.com"
                required
              />
              <p className="mt-1 text-sm text-gray-500">
                Where should the QR code redirect to?
              </p>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={!title || !url || isCreating}
                className="flex-1 px-4 py-2 bg-blue-600 !text-white rounded hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {isCreating ? 'Creating...' : 'Create QR Code'}
              </button>
              <Link
                href="/"
                className="px-4 py-2 border border-border rounded hover:bg-secondary transition-colors font-medium"
              >
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function CreateQRPage() {
  return (
    <db.SignedIn>
      <CreateQRForm />
    </db.SignedIn>
  );
}