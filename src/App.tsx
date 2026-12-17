import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bot,
  ArrowDownToLine,
  ArrowUpFromLine,
  BatteryCharging,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardCheck,
  CloudOff,
  Gauge,
  ExternalLink,
  Hammer,
  Info,
  LifeBuoy,
  MapPinned,
  MessageSquare,
  Moon,
  PhoneCall,
  ShieldAlert,
  Sun,
  NotebookTabs,
  Package,
  Plus,
  RotateCcw,
  Save,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  TriangleAlert,
  Wrench,
  X,
} from 'lucide-react';

type Tab = 'symptoms' | 'sos' | 'knowledge' | 'service' | 'parts';
type Theme = 'dark' | 'light';
type KnowledgeCategory = 'mechanika' | 'elektronika';
type ServiceStatus = 'KÉSZ' | 'FOLYAMATBAN' | 'TERVEZETT';
type PartStatus = 'Kell' | 'Megrendelve' | 'Beszerelve';
type AiProvider = 'perplexity' | 'duck' | 'chatgpt';

type ChecklistItem = {
  id: string;
  label: string;
  checked: boolean;
};

type KnowledgeNote = {
  id: string;
  title: string;
  category: KnowledgeCategory;
  text: string;
};

type ServiceEntry = {
  id: string;
  date: string;
  title: string;
  description: string;
  cost: number;
  status: ServiceStatus;
};

type Part = {
  id: string;
  name: string;
  quantity: number;
  price: number;
  status: PartStatus;
};

type EmergencyTip = {
  id: string;
  title: string;
  text: string;
  custom?: boolean;
};

type Car = {
  id: string;
  brand: string;
  model: string;
  year: string;
  engine: string;
  fuel: string;
  symptoms: string;
  checklist: ChecklistItem[];
  notes: KnowledgeNote[];
  service: ServiceEntry[];
  parts: Part[];
  emergencyPhone: string;
  sosTips: EmergencyTip[];
};

type AppData = {
  version: 1;
  cars: Car[];
  selectedCarId: string;
};

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const STORAGE_KEY = 'sufni-tuning-data-v1';
const THEME_KEY = 'sufni-tuning-theme';
const fuelOptions = ['Dízel', 'Benzin', 'Hibrid', 'Elektromos', 'LPG'];
const tabs: { id: Tab; label: string; short: string; icon: typeof Activity }[] = [
  { id: 'symptoms', label: 'Tünetek', short: 'Hiba', icon: TriangleAlert },
  { id: 'sos', label: 'Útszéli S.O.S.', short: 'S.O.S.', icon: LifeBuoy },
  { id: 'knowledge', label: 'Tudástár', short: 'Tudás', icon: BookOpen },
  { id: 'service', label: 'Szerviznapló', short: 'Napló', icon: NotebookTabs },
  { id: 'parts', label: 'Alkatrészek', short: 'Lista', icon: Package },
];

const aiProviders: { id: AiProvider; label: string; baseUrl: string }[] = [
  { id: 'perplexity', label: 'Perplexity AI (Ingyenes, regisztráció nélkül)', baseUrl: 'https://perplexity.ai' },
  { id: 'duck', label: 'Duck.ai (Ingyenes, regisztráció nélkül)', baseUrl: 'https://duck.ai' },
  { id: 'chatgpt', label: 'ChatGPT (Ingyenes)', baseUrl: 'https://chatgpt.com' },
];

const mechanicChecklist: ChecklistItem[] = [
  { id: 'fuel', label: 'Üzemanyag-ellátás, szűrő és csatlakozások', checked: false },
  { id: 'fluids', label: 'Folyadékszintek és látható szivárgások', checked: false },
  { id: 'hoses', label: 'Vákuum-, víz- és üzemanyagcsövek', checked: false },
  { id: 'smoke', label: 'Füstölés színe és a kipufogó hangja', checked: false },
];

const electricalChecklist: ChecklistItem[] = [
  { id: 'voltage', label: 'Akkumulátor feszültség mérése', checked: false },
  { id: 'grounds', label: 'Testkábelek és kasztni–motor testelés tisztasága', checked: false },
  { id: 'fuses', label: 'Biztosítékok és relék ellenőrzése', checked: false },
  { id: 'starter', label: 'Indítómotor és generátor kábelei', checked: false },
  { id: 'connectors', label: 'Motorvezérlő és jeladó csatlakozók', checked: false },
];

const defaultNotes: KnowledgeNote[] = [
  { id: 'glow', title: 'Izzítógyertyák és izzítórelé', category: 'mechanika', text: 'Nehezen indulásnál, főleg hidegen, mérd meg egyenként az izzítógyertyákat. A relé tápellátását és a kábel saruit is vizsgáld meg.' },
  { id: 'egr', title: 'EGR szelep kokszosodása', category: 'mechanika', text: 'Egyenetlen alapjárat és erőtlenség esetén az EGR tisztítása sokszor érezhető javulást hoz. A vákuumvezérlést se hagyd ki.' },
  { id: 'turbo', title: 'Turbó vákuumcsövek', category: 'mechanika', text: 'A repedt vagy felpuhult vákuumcsövek teljesítményvesztést okozhatnak. Csere előtt készíts fotót a csövek nyomvonaláról.' },
  { id: 'fuel-regulator', title: 'Üzemanyag-nyomásszabályzó', category: 'mechanika', text: 'Indítási gondnál és rángatásnál ellenőrizd a nyomásszabályzó környékét, a visszafolyót és az üzemanyag rendszer tömítettségét.' },
  { id: 'crank', title: 'Főtengely- és vezérműtengely-jeladó', category: 'elektronika', text: 'Meleg motornál jelentkező leállás vagy indítási tilalom esetén a jeladók csatlakozóit, kábeleit és jelalakját is ellenőrizd.' },
  { id: 'cem', title: 'CEM központi elektronikai modul', category: 'elektronika', text: 'A nedvesség és oxidáció kommunikációs hibákat okozhat. A csatlakozók bontása előtt áramtalaníts, a nedvesedés okát pedig szüntesd meg.' },
  { id: 'grounds', title: 'Oxidált testpontok', category: 'elektronika', text: 'A furcsa, több rendszert érintő hibáknál tisztítsd meg az akku, váltó és kasztni testpontjait, majd védd őket korrózió ellen.' },
  { id: 'harness', title: 'Kidörzsölődött kábelköteg', category: 'elektronika', text: 'Keresd a motor, akkumulátor és tartókonzolok közelében. A javítást forrasztásmentesen, megfelelő keresztmetszetű vezetékkel és zsugorcsővel végezd.' },
  { id: 'alternator', title: 'Generátor töltés és akku saruk', category: 'elektronika', text: 'Járó motornál ellenőrizd a töltést, az akkusaruk legyenek tiszták és szorosak. Nyugalmi feszültségnél az akkumulátor állapotát is vedd figyelembe.' },
  { id: 'timing', title: 'Vezérlésszakadás utáni emlékeztető', category: 'mechanika', text: 'Összeszereléskor minden csatlakozót, testkábelt, vákuumcsövet és vezérlésjelölést ellenőrizz kétszer. Indítás előtt kézzel fordítsd át a motort.' },
];

const defaultService: ServiceEntry[] = [
  { id: 'head', date: '2025-02-14', title: 'Hengerfej felújítás gépműhelyben', description: 'Síkolás, nyomáspróba és szelepek ellenőrzése.', cost: 130000, status: 'KÉSZ' },
  { id: 'belts', date: '2025-03-02', title: 'Vezérműszíj, hosszbordás szíj, vízpumpa', description: 'A vezérlés környékén minden kopó alkatrész cserélve.', cost: 0, status: 'KÉSZ' },
  { id: 'block', date: '2025-03-18', title: 'Motorblokk felújítás', description: 'Dugattyúgyűrűk és főtengelycsapágyak cseréje.', cost: 0, status: 'FOLYAMATBAN' },
];

const defaultParts: Part[] = [
  { id: 'rings', name: 'Dugattyúgyűrű készlet', quantity: 1, price: 0, status: 'Kell' },
  { id: 'bearings', name: 'Főtengelycsapágy készlet', quantity: 1, price: 0, status: 'Kell' },
  { id: 'gasket', name: 'Hengerfejtömítés és csavarok', quantity: 1, price: 0, status: 'Kell' },
  { id: 'oil', name: 'Motorolaj + szűrők', quantity: 1, price: 0, status: 'Kell' },
];

const defaultSosTips: EmergencyTip[] = [
  { id: 'turbo-hose', title: 'Kiszakadt turbócső', text: 'Álló, lehűlt motornál az ideiglenes sérülést erős ragasztószalaggal körbe lehet fogni. Csak a legközelebbi biztonságos helyig menj, és ha újra szétjön, állj meg.' },
  { id: 'coolant-leak', title: 'Hűtővíz-szivárgás', text: 'Forró motornál ne nyisd ki hirtelen a hűtősapkát. Várd meg, amíg hűl, óvatosan lazítsd, állítsd a fűtést maximumra, majd csak lehűlés után tölts vizet.' },
  { id: 'weak-alternator', title: 'Gyenge generátor vagy merülő akkumulátor', text: 'Kapcsolj le minden fogyasztót, ami nem kell a biztonságos haladáshoz. Ha a piros töltésjelző világít vagy a motor leállna, állj meg biztonságos helyen.' },
  { id: 'fuse', title: 'Kiégett biztosíték', text: 'Csak azonos amperértékű biztosítékkal cserélj, és csak nem létfontosságú körből. Például a hátsó ablaktörlő biztosítéka is csak azonos értéknél jöhet szóba.' },
  { id: 'starter', title: 'Beragadt önindító', text: 'Csak álló helyzetben, behúzott kézifékkel és üres fokozatban próbáld. Indítózás közben óvatosan meg lehet kocogtatni az önindítót, de ne nyúlj mozgó alkatrészhez.' },
  { id: 'maf', title: 'Hibás légtömegmérő', text: 'Egyes autóknál a csatlakozó lehúzása vészüzemet indíthat. Csak biztonságos helyen, leállított motornál tedd meg, és a javítást ne halaszd.' },
  { id: 'battery-terminal', title: 'Oxidált akkumulátorsaru', text: 'Leállított motornál és levett gyújtásnál tisztítsd meg, majd húzd meg a sarut. Ha szikrázik, melegszik vagy sérült, ne folytasd a javítást.' },
];

function createDefaultCar(): Car {
  return {
    id: 'volvo-v40-f9q',
    brand: 'Volvo',
    model: 'V40',
    year: '2001',
    engine: 'F9Q',
    fuel: 'Dízel',
    symptoms: '',
    checklist: [...mechanicChecklist, ...electricalChecklist],
    notes: defaultNotes,
    service: defaultService,
    parts: defaultParts,
    emergencyPhone: '',
    sosTips: defaultSosTips.map((tip) => ({ ...tip })),
  };
}

function addSosDefaults(car: Car): Car {
  return {
    ...car,
    emergencyPhone: car.emergencyPhone ?? '',
    sosTips: Array.isArray(car.sosTips) ? car.sosTips : defaultSosTips.map((tip) => ({ ...tip })),
  };
}

function getInitialTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function getInitialData(): AppData {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as AppData;
      if (parsed.version === 1 && Array.isArray(parsed.cars) && parsed.cars.length > 0) {
        const cars = parsed.cars.map(addSosDefaults);
        const selectedCarId = cars.some((item) => item.id === parsed.selectedCarId) ? parsed.selectedCarId : cars[0].id;
        return { ...parsed, cars, selectedCarId };
      }
    }
  } catch {
    // Use the starter garage when saved data is not readable.
  }
  return { version: 1, cars: [createDefaultCar()], selectedCarId: 'volvo-v40-f9q' };
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 }).format(value);
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('hu-HU', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`));
}

function slugify(value: string): string {
  return `${value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now()}`;
}

function App() {
  const [data, setData] = useState<AppData>(getInitialData);
  const [activeTab, setActiveTab] = useState<Tab>('symptoms');
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [knowledgeCategory, setKnowledgeCategory] = useState<KnowledgeCategory>('mechanika');
  const [showHelp, setShowHelp] = useState(false);
  const [showCarForm, setShowCarForm] = useState(false);
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [showPartForm, setShowPartForm] = useState(false);
  const [showSosTipForm, setShowSosTipForm] = useState(false);
  const [showGarage, setShowGarage] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [savedNotice, setSavedNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const car = data.cars.find((item) => item.id === data.selectedCarId) ?? data.cars[0];
  const checkedCount = car.checklist.filter((item) => item.checked).length;
  const partsTotal = car.parts.reduce((sum, part) => sum + part.price * part.quantity, 0);
  const activeTabInfo = tabs.find((tab) => tab.id === activeTab) ?? tabs[0];

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const handleInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleInstall);
  }, []);

  useEffect(() => {
    if (!savedNotice) return;
    const timer = window.setTimeout(() => setSavedNotice(''), 2600);
    return () => window.clearTimeout(timer);
  }, [savedNotice]);

  function updateCar(updater: (current: Car) => Car): void {
    setData((current) => ({
      ...current,
      cars: current.cars.map((item) => item.id === car.id ? updater(item) : item),
    }));
  }

  function updateSymptoms(value: string): void {
    updateCar((current) => ({ ...current, symptoms: value }));
  }

  function toggleChecklist(id: string): void {
    updateCar((current) => ({
      ...current,
      checklist: current.checklist.map((item) => item.id === id ? { ...item, checked: !item.checked } : item),
    }));
  }

  function addCar(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const nextCar: Car = {
      id: slugify(String(form.get('brand') ?? 'auto')),
      brand: String(form.get('brand') ?? '').trim(),
      model: String(form.get('model') ?? '').trim(),
      year: String(form.get('year') ?? '').trim(),
      engine: String(form.get('engine') ?? '').trim(),
      fuel: String(form.get('fuel') ?? 'Dízel'),
      symptoms: '',
      checklist: [...mechanicChecklist, ...electricalChecklist],
      notes: [],
      service: [],
        parts: [],
      emergencyPhone: '',
      sosTips: defaultSosTips.map((tip) => ({ ...tip })),
    };
    setData((current) => ({ ...current, cars: [...current.cars, nextCar], selectedCarId: nextCar.id }));
    setShowCarForm(false);
    setShowGarage(false);
    setActiveTab('symptoms');
    setSavedNotice('Az új autó bekerült a garázsba.');
  }

  function updateEmergencyPhone(value: string): void {
    updateCar((current) => ({ ...current, emergencyPhone: value }));
  }

  function addSosTip(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const tip: EmergencyTip = {
      id: `sos-tip-${Date.now()}`,
      title: String(form.get('title') ?? '').trim(),
      text: String(form.get('text') ?? '').trim(),
      custom: true,
    };
    updateCar((current) => ({ ...current, sosTips: [...current.sosTips, tip] }));
    setShowSosTipForm(false);
  }

  function addNote(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const note: KnowledgeNote = {
      id: `note-${Date.now()}`,
      title: String(form.get('title') ?? '').trim(),
      category: String(form.get('category') ?? 'mechanika') as KnowledgeCategory,
      text: String(form.get('text') ?? '').trim(),
    };
    updateCar((current) => ({ ...current, notes: [note, ...current.notes] }));
    setShowNoteForm(false);
  }

  function addService(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const entry: ServiceEntry = {
      id: `service-${Date.now()}`,
      date: String(form.get('date') ?? new Date().toISOString().slice(0, 10)),
      title: String(form.get('title') ?? '').trim(),
      description: String(form.get('description') ?? '').trim(),
      cost: Number(form.get('cost') ?? 0) || 0,
      status: String(form.get('status') ?? 'TERVEZETT') as ServiceStatus,
    };
    updateCar((current) => ({ ...current, service: [entry, ...current.service] }));
    setShowServiceForm(false);
  }

  function addPart(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const part: Part = {
      id: `part-${Date.now()}`,
      name: String(form.get('name') ?? '').trim(),
      quantity: Number(form.get('quantity') ?? 1) || 1,
      price: Number(form.get('price') ?? 0) || 0,
      status: String(form.get('status') ?? 'Kell') as PartStatus,
    };
    updateCar((current) => ({ ...current, parts: [...current.parts, part] }));
    setShowPartForm(false);
  }

  function removePart(id: string): void {
    updateCar((current) => ({ ...current, parts: current.parts.filter((part) => part.id !== id) }));
  }

  function updatePartStatus(id: string, status: PartStatus): void {
    updateCar((current) => ({ ...current, parts: current.parts.map((part) => part.id === id ? { ...part, status } : part) }));
  }

  function exportData(): void {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sufni-tuning-mentes-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setSavedNotice('A garázs adatai letöltve JSON fájlba.');
  }

  function importData(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppData;
        if (parsed.version !== 1 || !Array.isArray(parsed.cars) || parsed.cars.length === 0) throw new Error('invalid');
        const cars = parsed.cars.map(addSosDefaults);
        const selectedCarId = cars.some((item) => item.id === parsed.selectedCarId) ? parsed.selectedCarId : cars[0].id;
        setData({ ...parsed, cars, selectedCarId });
        setSavedNotice('Az adatok sikeresen betöltve.');
      } catch {
        setSavedNotice('Ezt a fájlt nem sikerült betölteni.');
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsText(file);
  }

  async function installApp(): Promise<void> {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  }

  function resetChecklist(): void {
    updateCar((current) => ({ ...current, checklist: current.checklist.map((item) => ({ ...item, checked: false })) }));
  }

  const currentNotes = useMemo(() => car.notes.filter((note) => note.category === knowledgeCategory), [car.notes, knowledgeCategory]);
  const currentService = useMemo(() => [...car.service].sort((a, b) => b.date.localeCompare(a.date)), [car.service]);

  return (
    <div className="app-frame">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark"><Wrench size={21} strokeWidth={2.5} /></div>
          <div>
            <p className="brand-name">Sufni Tuning</p>
            <p className="brand-tagline">Otthoni szervizsegéd</p>
          </div>
        </div>
        <div className="topbar-actions">
          <button className="theme-toggle" onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Világos mód bekapcsolása' : 'Sötét mód bekapcsolása'}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button className="icon-button desktop-only" onClick={() => setShowHelp(true)} aria-label="Súgó megnyitása"><CircleHelp size={20} /></button>
          <button className="export-button desktop-only" onClick={exportData}><ArrowUpFromLine size={16} /> Mentés</button>
          {installPrompt && <button className="install-button" onClick={installApp}><ArrowDownToLine size={16} /> Telepítés</button>}
          <button className="profile-button" onClick={() => setShowGarage((value) => !value)} aria-label="Garázs megnyitása"><Settings2 size={17} /></button>
        </div>
      </header>

      {showGarage && <div className="mobile-garage-wrapper"><GaragePopover cars={data.cars} selectedCarId={car.id} onSelect={(id) => { setData((current) => ({ ...current, selectedCarId: id })); setShowGarage(false); }} onAdd={() => { setShowCarForm(true); setShowGarage(false); }} /></div>}

      <div className="workspace">
        <aside className="sidebar">
          <div className="sidebar-section">
            <div className="sidebar-label"><span>AKTUÁLIS AUTÓ</span><button className="tiny-button" onClick={() => setShowCarForm(true)} aria-label="Új autó hozzáadása"><Plus size={15} /></button></div>
            <button className="car-switcher" onClick={() => setShowGarage((value) => !value)}>
              <span className="car-avatar"><Gauge size={18} /></span>
              <span className="car-switcher-copy"><strong>{car.brand} {car.model}</strong><small>{car.year} · {car.engine}</small></span>
              <ChevronDown size={16} className={showGarage ? 'rotate-180' : ''} />
            </button>
            {showGarage && <GaragePopover cars={data.cars} selectedCarId={car.id} onSelect={(id) => { setData((current) => ({ ...current, selectedCarId: id })); setShowGarage(false); }} onAdd={() => { setShowCarForm(true); setShowGarage(false); }} />}
          </div>
          <nav className="side-nav" aria-label="Fő navigáció">
            <p className="sidebar-label">MUNKATERÜLET</p>
            {tabs.map((tab) => <TabButton key={tab.id} tab={tab} active={activeTab === tab.id} onClick={() => setActiveTab(tab.id)} />)}
          </nav>
          <div className="sidebar-footer">
            <div className="offline-pill"><span className="status-dot" /> Offline mentés aktív</div>
            <p>Az adataid csak ezen az eszközön maradnak, amíg ki nem exportálod őket.</p>
          </div>
        </aside>

        <main className="main-content">
          <section className="page-heading">
            <div>
              <div className="breadcrumb"><span>GARÁZS</span><span>/</span><strong>{car.brand} {car.model}</strong></div>
              <h1>{activeTabInfo.label}</h1>
              <p>{activeTab === 'symptoms' ? 'Írd le, amit hallasz, látsz vagy érzel. A jegyzet azonnal mentésre kerül.' : activeTab === 'sos' ? 'Közérthető segítség, fontos biztonsági lépések és gyors kapcsolatfelvétel az út szélén.' : activeTab === 'knowledge' ? 'Hasznos kapaszkodók a hiba behatárolásához, a saját tapasztalataiddal együtt.' : activeTab === 'service' ? 'Minden javítás egy helyen, dátummal és költséggel követhető.' : 'Tudd, mi kell még a következő szereléshez és mennyibe kerül.'}</p>
            </div>
            <button className="help-button" onClick={() => setShowHelp(true)}><CircleHelp size={18} /> <span>Súgó / Útmutató</span></button>
          </section>

          {activeTab === 'symptoms' && <SymptomsView car={car} checkedCount={checkedCount} onSymptomsChange={updateSymptoms} onToggle={toggleChecklist} onReset={resetChecklist} />}
          {activeTab === 'sos' && <SosView car={car} onPhoneChange={updateEmergencyPhone} onAddTip={() => setShowSosTipForm(true)} onDeleteTip={(id) => updateCar((current) => ({ ...current, sosTips: current.sosTips.filter((tip) => tip.id !== id) }))} />}
          {activeTab === 'knowledge' && <KnowledgeView notes={currentNotes} category={knowledgeCategory} onCategoryChange={setKnowledgeCategory} onAdd={() => setShowNoteForm(true)} onDelete={(id) => updateCar((current) => ({ ...current, notes: current.notes.filter((note) => note.id !== id) }))} />}
          {activeTab === 'service' && <ServiceView entries={currentService} onAdd={() => setShowServiceForm(true)} />}
          {activeTab === 'parts' && <PartsView parts={car.parts} total={partsTotal} onAdd={() => setShowPartForm(true)} onRemove={removePart} onStatusChange={updatePartStatus} />}
        </main>
      </div>

      <nav className="mobile-nav" aria-label="Mobil navigáció">
        {tabs.map((tab) => <TabButton key={tab.id} tab={tab} active={activeTab === tab.id} mobile onClick={() => setActiveTab(tab.id)} />)}
        <button className="mobile-nav-item" onClick={() => setShowHelp(true)}><CircleHelp size={19} /><span>Súgó</span></button>
      </nav>

      <div className="mobile-quick-actions">
        <button onClick={exportData}><ArrowUpFromLine size={16} /> Mentés</button>
        <button onClick={() => fileInputRef.current?.click()}><ArrowDownToLine size={16} /> Betöltés</button>
        <input ref={fileInputRef} type="file" accept="application/json" onChange={importData} hidden />
      </div>

      {savedNotice && <div className="toast"><Check size={17} /> {savedNotice}</div>}
      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
      {showCarForm && <Modal title="Új autó felvétele" subtitle="A hozzáadott autóhoz külön tünetek, napló és alkatrészlista készül." onClose={() => setShowCarForm(false)}><CarForm onSubmit={addCar} /></Modal>}
      {showNoteForm && <Modal title="Saját jegyzet" subtitle="Mentsd el, amit később is jó lesz elővenni." onClose={() => setShowNoteForm(false)}><NoteForm onSubmit={addNote} /></Modal>}
      {showServiceForm && <Modal title="Új szervizbejegyzés" subtitle="Rögzítsd a munkát, hogy a felújítás története követhető maradjon." onClose={() => setShowServiceForm(false)}><ServiceForm onSubmit={addService} /></Modal>}
      {showPartForm && <Modal title="Új alkatrész" subtitle="Az ár opcionális, később is módosítható." onClose={() => setShowPartForm(false)}><PartForm onSubmit={addPart} /></Modal>}
      {showSosTipForm && <Modal title="Saját áthidaló tipp" subtitle="Csak olyan tippet ments, amelynek a biztonságos használatát is ismered." onClose={() => setShowSosTipForm(false)}><SosTipForm onSubmit={addSosTip} /></Modal>}
    </div>
  );
}

function TabButton({ tab, active, mobile = false, onClick }: { tab: typeof tabs[number]; active: boolean; mobile?: boolean; onClick: () => void }) {
  const Icon = tab.icon;
  return <button className={`${mobile ? 'mobile-nav-item' : 'side-nav-item'} ${active ? 'active' : ''}`} onClick={onClick}><Icon size={mobile ? 19 : 18} /><span>{mobile ? tab.short : tab.label}</span>{!mobile && active && <span className="nav-active-line" />}</button>;
}

function GaragePopover({ cars, selectedCarId, onSelect, onAdd }: { cars: Car[]; selectedCarId: string; onSelect: (id: string) => void; onAdd: () => void }) {
  return <div className="garage-popover"><div className="popover-heading"><span>Mentett autók</span><span className="count-badge">{cars.length}</span></div>{cars.map((item) => <button key={item.id} className={`garage-option ${selectedCarId === item.id ? 'selected' : ''}`} onClick={() => onSelect(item.id)}><span className="mini-car-icon"><Gauge size={15} /></span><span><strong>{item.brand} {item.model}</strong><small>{item.year} · {item.engine}</small></span>{selectedCarId === item.id && <Check size={16} />}</button>)}<button className="add-car-link" onClick={onAdd}><Plus size={16} /> Új autó felvétele</button></div>;
}

function SymptomsView({ car, checkedCount, onSymptomsChange, onToggle, onReset }: { car: Car; checkedCount: number; onSymptomsChange: (value: string) => void; onToggle: (id: string) => void; onReset: () => void }) {
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiProvider, setAiProvider] = useState<AiProvider>('perplexity');
  const mechanics = car.checklist.filter((item) => mechanicChecklist.some((base) => base.id === item.id));
  const electronics = car.checklist.filter((item) => electricalChecklist.some((base) => base.id === item.id));

  function askAi(): void {
    const question = aiQuestion.trim();
    if (!question) return;
    const provider = aiProviders.find((item) => item.id === aiProvider) ?? aiProviders[0];
    const fullQuestion = `Autó: ${car.brand} ${car.model} ${car.year} ${car.engine}. Kérdés: ${question}`;
    window.open(`${provider.baseUrl}/?q=${encodeURIComponent(fullQuestion)}`, '_blank', 'noopener,noreferrer');
  }

  return <div className="view-stack">
    <div className="overview-strip"><div className="overview-icon orange"><Activity size={20} /></div><div><strong>Aktuális hibaállapot</strong><span>{checkedCount} / {car.checklist.length} alapellenőrzés teljesítve</span></div><div className="progress-track"><span style={{ width: `${(checkedCount / car.checklist.length) * 100}%` }} /></div></div>
    <section className="panel symptom-panel"><div className="panel-heading"><div><span className="eyebrow"><Sparkles size={14} /> MŰHELYJEGYZET</span><h2>Mit tapasztalsz?</h2><p>Rögzíts minden apró jelet: hangot, füstöt, szagot, időjárást, hibakódot vagy előzményt.</p></div><CloudOff size={20} className="muted-icon" /></div><textarea className="symptom-textarea" value={car.symptoms} onChange={(event) => onSymptomsChange(event.target.value)} placeholder="Például: Hidegen nehezen indul, melegen néha leáll. Indításkor fehér füst látható..." /><div className="autosave-note"><Save size={14} /> Automatikusan mentve ehhez az autóhoz</div><div className="ai-ask-box"><div className="ai-ask-heading"><span className="ai-icon"><Bot size={18} /></span><div><h3>Kérdezd az AI-t</h3><p>Írj be egy kérdést, és az aktuális autó adatai automatikusan hozzákerülnek.</p></div></div><textarea className="ai-question-input" value={aiQuestion} onChange={(event) => setAiQuestion(event.target.value)} placeholder="Például: Mi okozhatja, hogy hidegen nehezen indul?" rows={3} /><div className="ai-ask-controls"><label className="ai-provider-field"><span>AI szolgáltató</span><select value={aiProvider} onChange={(event) => setAiProvider(event.target.value as AiProvider)}>{aiProviders.map((provider) => <option key={provider.id} value={provider.id}>{provider.label}</option>)}</select></label><button className="primary-button ai-ask-button" onClick={askAi} disabled={!aiQuestion.trim()}><ExternalLink size={17} /> Kérdés feltevése</button></div><div className="ai-ask-note"><Info size={13} /> Új böngészőlapon nyílik meg, másolás-beillesztés nélkül.</div></div></section>
    <section className="panel checklist-panel"><div className="section-heading-row"><div><span className="eyebrow"><ClipboardCheck size={14} /> GYORS ELLENŐRZÉS</span><h2>S.O.S. hibakereső lista</h2></div><button className="ghost-button" onClick={onReset}><RotateCcw size={15} /> Nullázás</button></div><div className="checklist-grid"><ChecklistGroup title="Mechanika & Üzemanyag" icon={<Hammer size={18} />} items={mechanics} onToggle={onToggle} /><ChecklistGroup title="Elektronika & Áramellátás" icon={<BatteryCharging size={18} />} items={electronics} onToggle={onToggle} /></div></section>
  </div>;
}

function SosView({ car, onPhoneChange, onAddTip, onDeleteTip }: { car: Car; onPhoneChange: (value: string) => void; onAddTip: () => void; onDeleteTip: (id: string) => void }) {
  const [isLocating, setIsLocating] = useState(false);
  const [notice, setNotice] = useState('');
  const phone = car.emergencyPhone.trim();
  const symptom = car.symptoms.trim() || 'A hiba tünete nincs még rögzítve.';

  function locationError(): void {
    setIsLocating(false);
    setNotice('A GPS-helyzetet nem sikerült lekérni. Engedélyezd a helymeghatározást, majd próbáld újra.');
  }

  function sendSosSms(): void {
    if (!phone) {
      setNotice('Előbb ments el egy saját vészhelyzeti telefonszámot.');
      return;
    }
    if (!navigator.geolocation) {
      setNotice('Ezen az eszközön nem érhető el a helymeghatározás.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition((position) => {
      const { latitude, longitude } = position.coords;
      const carName = `${car.brand} ${car.model} ${car.year} ${car.engine}`;
      const message = `S.O.S. Lerobbantam! Autó: ${carName}. Hiba: ${symptom}. Pontos helyzetem: https://maps.google.com/?q=${latitude},${longitude}`;
      const target = phone.replace(/[^\d+]/g, '');
      setIsLocating(false);
      window.location.href = `sms:${target}?body=${encodeURIComponent(message)}`;
    }, locationError, { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
  }

  function openTowMap(): void {
    if (!navigator.geolocation) {
      setNotice('Ezen az eszközön nem érhető el a helymeghatározás.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition((position) => {
      const { latitude, longitude } = position.coords;
      setIsLocating(false);
      const mapUrl = `https://www.google.com/maps/search/${encodeURIComponent('autómentő')}/@${latitude},${longitude},14z`;
      window.open(mapUrl, '_blank', 'noopener,noreferrer');
      setNotice('Megnyitottam a közeli autómentők térképes keresését.');
    }, locationError, { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
  }

  return <div className="view-stack sos-view">
    <section className="sos-hero"><div className="sos-hero-icon"><LifeBuoy size={26} /></div><div><span className="eyebrow">ÚTSZÉLI SEGÍTSÉG</span><h2>Útszéli S.O.S.</h2><p>Ha baj van, először állj biztonságos helyre, kapcsold be a vészvillogót, és kérj segítséget.</p></div><span className="sos-hero-badge">SEGÉLY · TIPP · HELYZET</span></section>
    <div className="sos-grid">
      <section className="sos-card sos-help-card"><div className="sos-card-heading"><span className="sos-card-icon yellow"><PhoneCall size={19} /></span><div><span className="eyebrow">AZONNALI SEGÉLYHÍVÁS</span><h3>Sárga Angyal</h3></div></div><a className="sos-call-button" href="tel:188"><PhoneCall size={21} /> Sárga Angyal Hívása <strong>(188)</strong></a><a className="sos-foreign-number" href="tel:+3613451744">Külföldről: <strong>+36 1 345 1744</strong></a><div className="sos-info-card"><div className="sos-info-title"><ShieldAlert size={16} /> Fontos tudnivalók a hívás előtt</div><ol><li><strong>Klubtagság nélkül is hívható:</strong> nem tagoknak is segítenek, ilyenkor kiszállási és javítási díjat számolnak fel. Kedvezményes éves klubtagság a helyszínen is köthető.</li><li><strong>Mit kérdez a diszpécser?</strong> Pontos helyszín, út száma, kilométerkő, irány vagy GPS; az autó márkája, típusa, színe, rendszáma; a hiba tünete és hogy jár-e a motor.</li><li><strong>Biztonság az út szélén:</strong> kiszállás előtt vedd fel a láthatósági mellényt, tedd ki az elakadásjelző háromszöget, és a szalagkorláton kívül várakozz.</li></ol></div><div className="sos-phone-form"><label><span>Saját vészhelyzeti telefonszám</span><input type="tel" value={car.emergencyPhone} onChange={(event) => onPhoneChange(event.target.value)} placeholder="+36 30 123 4567" /></label><a className={`sos-secondary-call ${!phone ? 'disabled' : ''}`} href={phone ? `tel:${phone}` : '#'} onClick={(event) => { if (!phone) event.preventDefault(); }}><PhoneCall size={16} /> Saját szám hívása</a></div><span className="sos-save-note"><Save size={13} /> Automatikusan mentve ehhez az autóhoz</span></section>

      <section className="sos-card sos-location-card"><div className="sos-card-heading"><span className="sos-card-icon blue"><MapPinned size={19} /></span><div><span className="eyebrow">HELYZETKÜLDÉS</span><h3>GPS és autómentő</h3></div></div><p className="sos-card-copy">Kérd meg a telefonodat, hogy adja át a helyzetedet, az autó adatait és a műhelyjegyzetben rögzített tünetet.</p><button className="sos-sms-button" onClick={sendSosSms} disabled={isLocating}>{isLocating ? <><MapPinned size={18} /> Helyzet lekérése...</> : <><MessageSquare size={18} /> S.O.S. SMS küldése (GPS + Autó + Hiba)</>}</button><button className="sos-map-button" onClick={openTowMap} disabled={isLocating}><MapPinned size={17} /> Legközelebbi autómentők (Térkép)</button>{notice && <div className="sos-notice"><ShieldAlert size={15} /> {notice}</div>}<div className="sos-location-tip"><Info size={15} /><span>A GPS használatához engedélyezned kell a helymeghatározást. Az SMS a fent mentett saját számra készül.</span></div></section>
    </div>

    <section className="sos-card sos-tips-card"><div className="sos-tips-heading"><div><span className="eyebrow"><Wrench size={14} /> ÁTHIDALÓ GYORSJAVÍTÁSOK</span><h3>Amíg elérsz a szerelőig vagy a kútig</h3><p>Csak átmeneti segítségként, biztonságos helyen, a saját felelősségedre.</p></div><button className="primary-button" onClick={onAddTip}><Plus size={16} /> Saját tipp</button></div><div className="sos-danger"><ShieldAlert size={20} /><strong>Ha piros olajnyomás-lámpa világít, forr a víz, vagy nincs fék/kormány, TILOS továbbmenni!</strong></div><div className="sos-tip-grid">{car.sosTips.map((tip, index) => <article className="sos-tip" key={tip.id}><div className="sos-tip-number">{String(index + 1).padStart(2, '0')}</div><div className="sos-tip-copy"><h4>{tip.title}</h4><p>{tip.text}</p></div>{tip.custom && <button className="card-delete" onClick={() => onDeleteTip(tip.id)} aria-label={`${tip.title} törlése`}><Trash2 size={15} /></button>}</article>)}</div></section>
  </div>;
}

function SosTipForm({ onSubmit }: { onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <form className="modal-form" onSubmit={onSubmit}><FormField label="Tipp címe" name="title" placeholder="Például: Mit vigyek magammal útra?" required /><label className="form-field"><span>Leírás</span><textarea name="text" placeholder="Írd le közérthetően, mikor és hogyan segíthet..." required /></label><div className="modal-actions"><button type="submit" className="primary-button"><Save size={17} /> Tipp mentése</button></div></form>;
}

function ChecklistGroup({ title, icon, items, onToggle }: { title: string; icon: JSX.Element; items: ChecklistItem[]; onToggle: (id: string) => void }) {
  return <div className="checklist-group"><div className="checklist-title"><span className="group-icon">{icon}</span><strong>{title}</strong></div><div>{items.map((item) => <label key={item.id} className={`check-row ${item.checked ? 'checked' : ''}`}><input type="checkbox" checked={item.checked} onChange={() => onToggle(item.id)} /><span className="custom-checkbox"><Check size={13} /></span><span>{item.label}</span></label>)}</div></div>;
}

function KnowledgeView({ notes, category, onCategoryChange, onAdd, onDelete }: { notes: KnowledgeNote[]; category: KnowledgeCategory; onCategoryChange: (category: KnowledgeCategory) => void; onAdd: () => void; onDelete: (id: string) => void }) {
  return <div className="view-stack"><div className="knowledge-toolbar"><div className="segmented-control"><button className={category === 'mechanika' ? 'selected' : ''} onClick={() => onCategoryChange('mechanika')}><Wrench size={16} /> Motor / Mechanika</button><button className={category === 'elektronika' ? 'selected' : ''} onClick={() => onCategoryChange('elektronika')}><BatteryCharging size={16} /> Elektronika</button></div><button className="primary-button" onClick={onAdd}><Plus size={17} /> Saját jegyzet</button></div><div className="knowledge-grid">{notes.map((note, index) => <article className="knowledge-card" key={note.id} style={{ '--delay': `${index * 45}ms` } as React.CSSProperties}><div className="knowledge-card-top"><span className={`category-dot ${note.category}`} /><span className="knowledge-category">{note.category === 'mechanika' ? 'MOTOR / MECHANIKA' : 'ELEKTRONIKA'}</span>{note.id.startsWith('note-') && <button className="card-delete" onClick={() => onDelete(note.id)} aria-label="Jegyzet törlése"><Trash2 size={15} /></button>}</div><h3>{note.title}</h3><p>{note.text}</p><div className="card-footer"><Info size={14} /> Ellenőrzési emlékeztető</div></article>)}</div>{notes.length === 0 && <EmptyState icon={<BookOpen size={23} />} title="Még nincs saját tudásanyag" text="Adj hozzá egy saját tapasztalatot vagy tippet ehhez az autóhoz." action="Saját jegyzet" onAction={onAdd} />}</div>;
}

function ServiceView({ entries, onAdd }: { entries: ServiceEntry[]; onAdd: () => void }) {
  return <div className="view-stack"><div className="service-summary"><div><span className="eyebrow"><CalendarDays size={14} /> IDŐVONAL</span><h2>Felújítás története</h2><p>{entries.length} rögzített munkafázis az aktuális autóhoz</p></div><button className="primary-button" onClick={onAdd}><Plus size={17} /> Új bejegyzés</button></div>{entries.length > 0 ? <div className="timeline">{entries.map((entry) => <article className="timeline-item" key={entry.id}><div className="timeline-date">{formatDate(entry.date)}</div><div className={`timeline-marker ${entry.status.toLowerCase()}`}><Check size={14} /></div><div className="timeline-card"><div className="timeline-card-head"><div><span className={`status-label ${entry.status.toLowerCase()}`}>{entry.status}</span><h3>{entry.title}</h3></div><strong>{entry.cost > 0 ? formatCurrency(entry.cost) : '—'}</strong></div><p>{entry.description}</p></div></article>)}</div> : <EmptyState icon={<NotebookTabs size={23} />} title="Üres a szerviznapló" text="A következő munkát már most felírhatod, hogy ne vesszen el." action="Új bejegyzés" onAction={onAdd} />}</div>;
}

function PartsView({ parts, total, onAdd, onRemove, onStatusChange }: { parts: Part[]; total: number; onAdd: () => void; onRemove: (id: string) => void; onStatusChange: (id: string, status: PartStatus) => void }) {
  return <div className="view-stack"><div className="parts-hero"><div className="parts-hero-copy"><span className="eyebrow"><Package size={14} /> BESZERZÉSI TERV</span><h2>Alkatrész- és költséglista</h2><p>Válts státuszt egy koppintással, hogy lásd, mi van még hátra.</p></div><div className="total-box"><span>TERVEZETT VÉGÖSSZEG</span><strong>{formatCurrency(total)}</strong></div></div><div className="parts-toolbar"><div className="parts-count"><span className="count-badge">{parts.length}</span> tétel a listán</div><button className="primary-button" onClick={onAdd}><Plus size={17} /> Alkatrész hozzáadása</button></div>{parts.length > 0 ? <div className="parts-list"><div className="parts-list-head"><span>ALKATRÉSZ</span><span>MENNYISÉG</span><span>ÁR</span><span>STÁTUSZ</span><span /></div>{parts.map((part) => <div className="part-row" key={part.id}><div className="part-name"><span className={`part-icon ${part.status === 'Beszerelve' ? 'done' : ''}`}><Package size={16} /></span><strong>{part.name}</strong></div><span className="part-quantity">{part.quantity} db</span><span className="part-price">{part.price ? formatCurrency(part.price * part.quantity) : 'Ár nincs megadva'}</span><select className={`part-status ${part.status.toLowerCase()}`} value={part.status} onChange={(event) => onStatusChange(part.id, event.target.value as PartStatus)} aria-label={`${part.name} státusza`}><option>Kell</option><option>Megrendelve</option><option>Beszerelve</option></select><button className="card-delete" onClick={() => onRemove(part.id)} aria-label={`${part.name} törlése`}><Trash2 size={15} /></button></div>)}</div> : <EmptyState icon={<Package size={23} />} title="Üres az alkatrészlista" text="Vedd fel, mi kell a következő szereléshez." action="Alkatrész hozzáadása" onAction={onAdd} />}</div>;
}

function EmptyState({ icon, title, text, action, onAction }: { icon: JSX.Element; title: string; text: string; action: string; onAction: () => void }) {
  return <div className="empty-state"><span className="empty-icon">{icon}</span><h3>{title}</h3><p>{text}</p><button className="primary-button" onClick={onAction}><Plus size={16} /> {action}</button></div>;
}

function Modal({ title, subtitle, onClose, children }: { title: string; subtitle: string; onClose: () => void; children: JSX.Element }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className="modal" role="dialog" aria-modal="true" aria-label={title}><div className="modal-head"><div><h2>{title}</h2><p>{subtitle}</p></div><button className="modal-close" onClick={onClose} aria-label="Bezárás"><X size={19} /></button></div>{children}</div></div>;
}

function FormField({ label, name, placeholder, type = 'text', defaultValue, required = false }: { label: string; name: string; placeholder?: string; type?: string; defaultValue?: string; required?: boolean }) {
  return <label className="form-field"><span>{label}</span><input name={name} type={type} placeholder={placeholder} defaultValue={defaultValue} required={required} /></label>;
}

function CarForm({ onSubmit }: { onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <form className="modal-form" onSubmit={onSubmit}><div className="form-grid"><FormField label="Márka" name="brand" placeholder="Volvo" required /><FormField label="Típus" name="model" placeholder="V40" required /><FormField label="Évjárat" name="year" placeholder="2001" required /><FormField label="Motorkód" name="engine" placeholder="F9Q" required /><label className="form-field full"><span>Üzemanyag</span><select name="fuel" defaultValue="Dízel">{fuelOptions.map((fuel) => <option key={fuel}>{fuel}</option>)}</select></label></div><div className="modal-actions"><button type="submit" className="primary-button"><Plus size={17} /> Autó mentése</button></div></form>;
}

function NoteForm({ onSubmit }: { onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <form className="modal-form" onSubmit={onSubmit}><FormField label="Cím" name="title" placeholder="Például: Hidegindítási tapasztalat" required /><label className="form-field"><span>Kategória</span><select name="category" defaultValue="mechanika"><option value="mechanika">Motor / Mechanika</option><option value="elektronika">Elektronika</option></select></label><label className="form-field"><span>Jegyzet</span><textarea name="text" placeholder="Írd le röviden, mire érdemes figyelni..." required /></label><div className="modal-actions"><button type="submit" className="primary-button"><Save size={17} /> Jegyzet mentése</button></div></form>;
}

function ServiceForm({ onSubmit }: { onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <form className="modal-form" onSubmit={onSubmit}><div className="form-grid"><FormField label="Dátum" name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required /><label className="form-field"><span>Státusz</span><select name="status" defaultValue="TERVEZETT"><option>TERVEZETT</option><option>FOLYAMATBAN</option><option>KÉSZ</option></select></label><FormField label="Munka megnevezése" name="title" placeholder="Például: Olajcsere" required /><FormField label="Költség (Ft)" name="cost" type="number" placeholder="0" defaultValue="0" /></div><label className="form-field"><span>Megjegyzés</span><textarea name="description" placeholder="Mi készült el, milyen alkatrész került bele?" /></label><div className="modal-actions"><button type="submit" className="primary-button"><Save size={17} /> Bejegyzés mentése</button></div></form>;
}

function PartForm({ onSubmit }: { onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <form className="modal-form" onSubmit={onSubmit}><FormField label="Alkatrész neve" name="name" placeholder="Például: Levegőszűrő" required /><div className="form-grid"><FormField label="Mennyiség" name="quantity" type="number" defaultValue="1" required /><FormField label="Egységár (Ft)" name="price" type="number" placeholder="0" defaultValue="0" /></div><label className="form-field"><span>Státusz</span><select name="status" defaultValue="Kell"><option>Kell</option><option>Megrendelve</option><option>Beszerelve</option></select></label><div className="modal-actions"><button type="submit" className="primary-button"><Save size={17} /> Alkatrész mentése</button></div></form>;
}

function HelpModal({ onClose }: { onClose: () => void }) {
  const steps = [
    { number: '01', title: 'Válassz vagy adj hozzá autót', text: 'A Garázs sávban válthatsz a mentett autók között. A + gombbal új autót vehetsz fel, és minden autó saját jegyzeteket kap.' },
    { number: '02', title: 'Használd a négy fő fület', text: 'A Tünetekben írd le a hibát és pipáld ki az S.O.S. listát. A Tudástár tippeket ad. A Szerviznapló a munkákat, az Alkatrészek pedig a költségeket követi.' },
    { number: '03', title: 'Ments offline, vidd magaddal', text: 'Az adatok automatikusan a böngészőben mentődnek, internet nélkül is. A Mentés gomb JSON fájlt készít, a Betöltés gombbal egy másik eszközön visszaállíthatod.' },
    { number: '04', title: 'Telepítsd alkalmazásként', text: 'Telefonon a böngésző „Hozzáadás a kezdőképernyőhöz” menüpontját válaszd. Asztali gépen a címsorban megjelenő telepítés ikonnal adhatod hozzá az appot.' },
  ];
  return <Modal title="Súgó / Útmutató" subtitle="A Sufni Tuning akkor is veled van, amikor nincs internet." onClose={onClose}><div className="help-content">{steps.map((step) => <div className="help-step" key={step.number}><span>{step.number}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></div>)}<div className="help-tip"><ShieldCheck size={18} /><div><strong>Adatvédelem elsőként</strong><p>A jegyzeteid és a garázs adatai ezen az eszközön maradnak. Rendszeresen készíts JSON mentést, ha nem szeretnéd elveszíteni őket böngészőtisztításkor.</p></div></div></div></Modal>;
}

export default App;
