import { Leaf } from 'lucide-react';
import { useState } from 'react';

export interface ExampleLeafSpecimen {
  id: string;
  label: string;
  speciesHint: string;
  imageUrl: string;
  fileName: string;
  description: string;
}

export const EXAMPLE_SPECIMENS: ExampleLeafSpecimen[] = [
  {
    id: 'basil-healthy',
    label: 'Sweet Basil Foliage',
    speciesHint: 'Sweet basil herb leaf',
    imageUrl: '/src/assets/images/sample_healthy_basil_leaf_1796822138493.jpg',
    fileName: 'sample-sweet-basil-leaf.jpg',
    description: 'Vibrant green leaf surface with crisp veins',
  },
  {
    id: 'squash-mildew',
    label: 'Squash Leaf Patches',
    speciesHint: 'Garden squash leaf',
    imageUrl: '/src/assets/images/sample_powdery_mildew_leaf_1796822138730.jpg',
    fileName: 'sample-squash-leaf.jpg',
    description: 'White powdery coating across the blade',
  },
  {
    id: 'rose-spots',
    label: 'Garden Rose Leaf',
    speciesHint: 'Outdoor garden rose',
    imageUrl: '/src/assets/images/sample_rose_black_spot_leaf_1796822139499.jpg',
    fileName: 'sample-rose-leaf.jpg',
    description: 'Dark circular spots with yellow halos',
  },
  {
    id: 'bean-rust',
    label: 'Bean / Broadleaf Specimen',
    speciesHint: 'Garden bean plant',
    imageUrl: '/src/assets/images/sample_leaf_rust_citrus_1796822141653.jpg',
    fileName: 'sample-bean-rust-leaf.jpg',
    description: 'Raised orange-brown pustules on leaf tissue',
  },
];

interface ExampleLeavesStripProps {
  onSelectExample: (specimen: ExampleLeafSpecimen) => void;
  disabled: boolean;
  activeExampleId: string | null;
}

function SpecimenThumb({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#EBF2EA] text-[#166534]">
        <Leaf className="h-6 w-6 opacity-60" aria-hidden="true" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
    />
  );
}

export function ExampleLeavesStrip({
  onSelectExample,
  disabled,
  activeExampleId,
}: ExampleLeavesStripProps) {
  return (
    <section
      id="examples"
      className="no-print mt-10 border-t border-[#D8E2D6] pt-8"
      aria-labelledby="examples-heading"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h2
            id="examples-heading"
            className="font-display text-xl font-semibold text-[#112117]"
          >
            Test with Example Leaf Photographs
          </h2>
          <p className="mt-1 text-sm text-[#475C4E]">
            No leaf photo nearby? Click any specimen below to send the real photograph to Gemini AI for live analysis.
          </p>
        </div>
        <span className="text-xs font-mono text-[#52695A] shrink-0">
          Live AI evaluation · Not pre-canned results
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {EXAMPLE_SPECIMENS.map((specimen) => {
          const isActive = activeExampleId === specimen.id;
          return (
            <button
              key={specimen.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectExample(specimen)}
              className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                isActive
                  ? 'border-[#166534] bg-[#F1F7F1]'
                  : 'border-[#D8E2D6] bg-white hover:border-[#8DB596]'
              }`}
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#EDF2EC]">
                <SpecimenThumb src={specimen.imageUrl} alt={specimen.label} />
              </div>
              <div className="flex flex-1 flex-col justify-between p-3.5">
                <div>
                  <h3 className="text-sm font-semibold text-[#112117] group-hover:text-[#166534] transition-colors">
                    {specimen.label}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4E6154]">
                    {specimen.description}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center text-xs font-semibold text-[#166534]">
                  {isActive ? 'Loaded in preview' : 'Analyze this leaf'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
