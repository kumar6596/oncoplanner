export interface NeedlePreset {
  id: string;
  name: string;
  category: 'brachytherapy' | 'biopsy' | 'ablation' | 'drainage';
  gauge: string;
  length_mm: number;
  diameter_mm: number;
  color: string;
  description: string;
}

export const NEEDLE_PRESETS: NeedlePreset[] = [
  // Brachytherapy
  {
    id: 'brachy-tandem',
    name: 'Tandem Applicator',
    category: 'brachytherapy',
    gauge: '6mm',
    length_mm: 200,
    diameter_mm: 6,
    color: '#3b82f6',
    description: 'Intrauterine tandem for cervical brachytherapy',
  },
  {
    id: 'brachy-interstitial',
    name: 'Interstitial Needle',
    category: 'brachytherapy',
    gauge: '17G',
    length_mm: 200,
    diameter_mm: 1.5,
    color: '#8b5cf6',
    description: 'ProGuide sharp needle for interstitial brachytherapy',
  },
  {
    id: 'brachy-ring',
    name: 'Ring Applicator',
    category: 'brachytherapy',
    gauge: '34mm',
    length_mm: 34,
    diameter_mm: 34,
    color: '#06b6d4',
    description: 'Ring component for ring-and-tandem applicator set',
  },
  {
    id: 'brachy-ovoid',
    name: 'Ovoid Applicator',
    category: 'brachytherapy',
    gauge: '20mm',
    length_mm: 50,
    diameter_mm: 20,
    color: '#14b8a6',
    description: 'Vaginal ovoid for cervical/endometrial brachytherapy',
  },
  {
    id: 'brachy-syed',
    name: 'Syed-Neblett Template',
    category: 'brachytherapy',
    gauge: '17G',
    length_mm: 250,
    diameter_mm: 1.5,
    color: '#a855f7',
    description: 'Template-guided interstitial implant needle',
  },

  // Biopsy
  {
    id: 'biopsy-core-14g',
    name: 'Core Biopsy 14G',
    category: 'biopsy',
    gauge: '14G',
    length_mm: 150,
    diameter_mm: 2.1,
    color: '#f59e0b',
    description: '14-gauge core biopsy needle for tissue sampling',
  },
  {
    id: 'biopsy-core-18g',
    name: 'Core Biopsy 18G',
    category: 'biopsy',
    gauge: '18G',
    length_mm: 150,
    diameter_mm: 1.27,
    color: '#eab308',
    description: '18-gauge core biopsy needle for smaller lesions',
  },
  {
    id: 'biopsy-fna-22g',
    name: 'FNA Needle 22G',
    category: 'biopsy',
    gauge: '22G',
    length_mm: 90,
    diameter_mm: 0.71,
    color: '#f97316',
    description: '22-gauge fine needle aspiration',
  },

  // Ablation
  {
    id: 'ablation-rfa',
    name: 'RFA Electrode',
    category: 'ablation',
    gauge: '17G',
    length_mm: 200,
    diameter_mm: 1.5,
    color: '#ef4444',
    description: 'Radiofrequency ablation electrode with expandable tines',
  },
  {
    id: 'ablation-mwa',
    name: 'MWA Antenna',
    category: 'ablation',
    gauge: '14G',
    length_mm: 200,
    diameter_mm: 2.1,
    color: '#dc2626',
    description: 'Microwave ablation antenna',
  },
  {
    id: 'ablation-cryo',
    name: 'Cryoprobe',
    category: 'ablation',
    gauge: '17G',
    length_mm: 200,
    diameter_mm: 1.5,
    color: '#0ea5e9',
    description: 'Cryoablation probe (IceSeed/IceRod)',
  },

  // Drainage
  {
    id: 'drain-pigtail',
    name: 'Pigtail Catheter 8Fr',
    category: 'drainage',
    gauge: '8Fr',
    length_mm: 250,
    diameter_mm: 2.7,
    color: '#22c55e',
    description: '8-French pigtail drainage catheter',
  },
];

export const NEEDLE_CATEGORIES = [
  { id: 'brachytherapy', label: 'Brachytherapy', icon: '☢️' },
  { id: 'biopsy', label: 'Biopsy', icon: '🔬' },
  { id: 'ablation', label: 'Ablation', icon: '🔥' },
  { id: 'drainage', label: 'Drainage', icon: '💧' },
] as const;
