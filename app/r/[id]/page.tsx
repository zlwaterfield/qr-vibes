import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { init } from '@instantdb/admin';
import schema from '../../../instant.schema';

const db = init({
  appId: process.env.NEXT_PUBLIC_INSTANT_APP_ID!,
  adminToken: process.env.INSTANT_ADMIN_TOKEN!,
  schema,
});

async function trackClick(shortId: string) {
  const headersList = await headers();
  const userAgent = headersList.get('user-agent') || '';
  const referer = headersList.get('referer') || '';
  const ip = headersList.get('x-forwarded-for') || headersList.get('x-real-ip') || '';

  try {
    const result = await db.query({
      qr_codes: {
        $: { where: { short_id: shortId, is_active: true } },
      },
    });

    const qrCode = result.qr_codes[0];
    
    if (!qrCode) {
      return null;
    }

    const clickId = crypto.randomUUID();
    await db.transact(
      db.tx.clicks[clickId]
        .update({
          clicked_at: Date.now(),
          ip_address: ip,
          user_agent: userAgent,
          referrer: referer,
        })
        .link({ qr_code: qrCode.id })
    );

    return qrCode.destination_url;
  } catch (error) {
    console.error('Error tracking click:', error);
    return null;
  }
}

export default async function RedirectPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const { id } = await params;
  const destination = await trackClick(id);

  if (destination) {
    redirect(destination);
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-secondary p-4">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">404</h1>
        <p className="text-lg text-gray-600 mb-8">QR code not found or inactive</p>
        <a href="/" className="px-4 py-2 bg-blue-600 !text-white rounded hover:bg-blue-700 transition-colors font-medium">
          Go to Home
        </a>
      </div>
    </div>
  );
}