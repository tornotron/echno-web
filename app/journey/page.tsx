import { Archivo } from 'next/font/google';

import { JourneyExperience } from '@/features/journey/components/journey-experience';
import { createMetadata } from '@/lib/metadata';

const archivo = Archivo({ subsets: ['latin'], display: 'swap' });

export const metadata = createMetadata({
  title: 'Echno rover journey',
  description:
    'Follow a site rover through seven sequences, from site entry and spatial scanning to quality inspection, NCR management and the connected Echno platform.',
});

export default function JourneyPage() {
  return <JourneyExperience className={archivo.className} />;
}
