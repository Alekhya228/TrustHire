import { NextRequest, NextResponse } from 'next/server';

function resolveBackendApiBase(): string {
  const raw = (
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://127.0.0.1:4000/api'
  )
    .trim()
    .replace(/\/+$/, '');

  if (/^https?:\/\//i.test(raw)) {
    const url = new URL(raw);
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') {
      url.hostname = `${url.hostname}.onrender.com`;
      url.protocol = 'https:';
    }
    const base = url.toString().replace(/\/+$/, '');
    return base.endsWith('/api') ? base : `${base}/api`;
  }

  // Bare hostname from Render fromService property: host (e.g., "trusthire-api")
  const host =
    !raw.includes('.') && !raw.startsWith('localhost') ? `${raw}.onrender.com` : raw;
  const proto = host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https';
  const base = `${proto}://${host}`;
  return base.endsWith('/api') ? base : `${base}/api`;
}

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const backendBase = resolveBackendApiBase();
  const targetUrl = `${backendBase}/${path.join('/')}${req.nextUrl.search}`;

  const forwardHeaders = new Headers();
  const authHeader = req.headers.get('authorization');
  const contentType = req.headers.get('content-type');
  if (authHeader) forwardHeaders.set('authorization', authHeader);
  if (contentType) forwardHeaders.set('content-type', contentType);

  const method = req.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const bodyBuffer = hasBody ? await req.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(targetUrl, {
      method,
      headers: forwardHeaders,
      body: bodyBuffer && bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
      cache: 'no-store',
    });

    const responseHeaders = new Headers();
    const resType = upstream.headers.get('content-type');
    const resDisp = upstream.headers.get('content-disposition');
    if (resType) responseHeaders.set('content-type', resType);
    if (resDisp) responseHeaders.set('content-disposition', resDisp);

    const data = await upstream.arrayBuffer();
    return new NextResponse(data, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'BACKEND_UNREACHABLE',
          message: `Unable to reach TrustHire API (${backendBase}). If hosted on Render free tier, the API may be waking up—please retry in 15 seconds or verify BACKEND_API_URL.`,
          details: err instanceof Error ? [{ path: 'proxy', message: err.message }] : [],
        },
      },
      { status: 502 }
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
