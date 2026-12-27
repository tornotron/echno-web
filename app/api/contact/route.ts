import type { NextRequest } from 'next/server';
import { forwardEnquiry } from '@/lib/enquiries/forward';

export async function POST(request: NextRequest) {
  return forwardEnquiry(request, 'contact');
}
