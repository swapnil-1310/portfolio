export type LinkSlot = { label: string; href?: string; download?: boolean }
export type MediaSlot = { label: string; src?: string; kind: 'image' | 'video'; poster?:string }
export type Chapter = { title: string; label: string } & (
  | { id: 'intro'; tagline: string; portrait: MediaSlot }
  | { id: 'qualification'; degree: string; timeline: string[] }
  | { id: 'fraudshield'; demo: MediaSlot; facts: string[]; repo: LinkSlot }
  | { id: 'trailmedic'; phone: MediaSlot; facts: string[] }
  | { id: 'histora'; model: MediaSlot; gameplay: MediaSlot; role: string }
  | { id: 'frame'; demo: MediaSlot; facts: string[] }
  | { id: 'websites'; sites: {preview: MediaSlot; live: LinkSlot}[] }
  | { id: 'achievements'; entries: string[] }
  | { id: 'contact'; links: LinkSlot[] }
)
export const ui = {
  brand: ['Built', 'Submerged'], skip: 'Skip effects', resumeEffects: 'Enable effects',
  work: 'View Work', workId: 'fraudshield', resume: 'Résumé', close: 'Close',
  back: 'Back to top', scroll: 'Scroll to submerge', nav: 'Chapters', current: 'Current chapter',
  playVideo:'Play', fullscreen:'Full screen', openImage:'Open image',
  cursors: ['Type', 'Place', 'Layout'],
  deep: {
    dive:'Dive', name:'Shipwreck', close:'Back to Surface',
    recover:'Recover', empty:'Scroll through a chapter first. Once it sinks, you’ll find it here.',
    pause:'Pause motion', play:'Resume motion',
  },
}
export const resume = { label: ui.resume, href: '/Swapnil_Phadke_SDE_Resume.pdf', download: true }
export const chapters: Chapter[] = [
  { id: 'intro', label: 'Intro', title: 'Swapnil Phadke',
    tagline: 'I build AI tools, web apps, and interactive 3D experiences.',
    portrait: { label: 'Swapnil Phadke', kind: 'image', src: '/swapnil-hero-portrait.png', poster: '/swapnil-hero-preview.webp' } },
  { id: 'qualification', label: 'Qualification', title: 'Qualification',
    degree: 'B.E. in Computer Engineering',
    timeline: ['Keystone School of Engineering, Pune', 'Savitribai Phule Pune University', 'Third year in 2026. Expected graduation in 2028.'] },
  { id: 'fraudshield', label: 'Project', title: 'FraudShield',
    demo: { label: 'FraudShield video analysis and scam warning signs', kind: 'image', src: '/fraudshield.png' },
    facts: ['A prototype that flags potential financial scams in suspicious videos.',
      'I built the verification module that checks uploaded clips for manipulation.',
      'Python, FastAPI, PyTorch, faster-whisper, Ollama, Llama 3.1'],
    repo: { label: 'View on GitHub', href: 'https://github.com/swapnil-1310/fraudshield_v2' } },
  { id: 'trailmedic', label: 'Project', title: 'TrailMedic',
    phone: { label: 'TrailMedic Android app', kind: 'image', src: '/meditrail.jpeg' },
    facts: ['An Android prototype for offline first-aid guidance. I worked on running the model on-device and added rule-based checks for urgent situations.',
      'Kotlin, Android, llama.cpp, C++, JNI, GGUF'] },
  { id: 'histora', label: 'Project', title: 'Histora',
    role: 'I built 3D models in Blender and integrated them into our Roblox game prototype.',
    model: { label: 'Procedural arch study', kind: 'image' },
    gameplay: { label: 'Histora prototype gameplay', kind: 'video',
      src: '/Histora_prototype_video.mp4', poster:'/histora-poster.jpg' } },
  { id: 'frame', label: 'Project', title: 'Frame', facts: [],
    demo: { label: 'Frame demo', kind: 'video', src: '/FRAME.mp4', poster: '/FRAME-poster.jpg' } },
  { id: 'websites', label: 'Selected work', title: 'Client Websites',
    sites: [
      { preview: { label: 'Perfect Menswear storefront with product filters and WhatsApp inquiries', kind: 'video',
          src: '/perfect_mens_wear.mp4', poster: '/perfect_mens_wear-poster.jpg' },
        live: { label: 'Perfect Menswear', href: 'https://perfectmensweardeployed.vercel.app/' } },
      { preview: { label: 'Ashtvinayak Art gallery of stainless-steel railings, doors and kitchen trolleys', kind: 'video',
          src: '/ashtvinayak_art.mp4', poster: '/ashtvinayak_art-poster.jpg' },
        live: { label: 'Ashtvinayak Art', href: 'https://ashtvinayak-art.vercel.app/' } },
    ] },
  { id: 'achievements', label: 'Highlights', title: 'Achievements',
    entries: ['Team Aeronox won the Cybersecurity & Blockchain track at Fusion 2K26, SKNCOE.',
      'My team placed first in Keystone\'s internal Smart India Hackathon.',
      'Selected as a Google Gemini Student Ambassador.',
      'Completed the GeeksforGeeks Campus Mantri program representing Keystone School of Engineering.'] },
  { id: 'contact', label: 'Contact', title: 'Contact',
    links: [{ label: 'GitHub', href: 'https://github.com/swapnil-1310' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/swapnil-phadke-213b1b372' }, resume] },
]
export const number = (value: number) => String(value).padStart(2, '0')
export const workIndex = chapters.findIndex(chapter => chapter.id === ui.workId)
