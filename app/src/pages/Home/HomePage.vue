<template>
  <div class="min-h-screen bg-zinc-950 text-white cell.dayNumberont-inter">
    <Navbar />
   
    <main v-if="auth.user" class="max-w-6xl mx-auto p-6">
      <header class="mb-10 flex justify-between items-end">
        <div>
          <h1 class="text-3xl font-black italic text-amber-500 uppercase tracking-tighter leading-none">
            {{ numeLunaCurenta }} 2026
          </h1>
          <p class="text-zinc-500 text-xs mt-2 font-mono uppercase tracking-widest">
            {{ selectedDayName }} • Live Sync Enabled • {{ isWeekend ? 'Weekend' : 'Program Cantină' }}
          </p>
        </div>
        
        <div class="relative">
          <input 
            v-model="search" 
            type="text" 
            placeholder="Caută tip masă..." 
            class="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-xs focus:border-amber-500 outline-none transition-all"
          />
        </div>
      </header>

      <div class="bg-zinc-900/50 border border-zinc-800 rounded-[2.5rem] p-8 shadow-2xl overflow-x-auto">
        <div class="grid grid-cols-6 gap-4 min-w-[1020px]">
          <div v-for="day in ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Weekend']" :key="day"
               class="text-[10px] font-black uppercase text-zinc-600 mb-4 tracking-widest text-center italic">
            {{ day }}
          </div>
         
          <div v-for="empty in offsetZile" :key="'empty-' + empty"></div>

          <template v-for="cell in calendarCells" :key="cell.key">
          <div v-if="cell.type === 'weekend'"
               class="bg-zinc-950 border border-zinc-800/50 rounded-3xl p-4 min-h-[140px] flex flex-col justify-between transition-all hover:border-zinc-700">
            <div class="flex justify-between items-start mb-2">
              <span class="text-[9px] font-black uppercase tracking-tighter text-zinc-800">Weekend</span>
            </div>
            <div class="flex flex-col gap-1.5">
              <button v-for="meal in weekendMeals" :key="meal.key" type="button"
                      @click="toggleWeekendMeal(cell.weekStart, meal.key)"
                      :disabled="!cell.selectable || weekendSaving"
                      class="flex items-center justify-between bg-zinc-900/40 px-2.5 py-1.5 rounded-xl border border-zinc-800/30 text-left disabled:cursor-not-allowed">
                <span class="text-[9px] font-black uppercase italic whitespace-nowrap"
                      :class="weekendStatus(cell.weekStart, meal.key) ? 'text-zinc-300' : 'text-zinc-600'">{{ meal.label }}</span>
                <div :class="['w-6 h-6 rounded-lg flex items-center justify-center shrink-0', weekendClasses(cell.weekStart, meal.key)]">
                  <i :class="['text-[12px]', weekendIcon(cell.weekStart, meal.key)]"></i>
                </div>
              </button>
            </div>
          </div>
          <div v-else
               @click="calendarStore.setSelectedDate(new Date(2026, new Date().getMonth(), cell.dayNumber))"
               class="bg-zinc-950 border border-zinc-800/50 rounded-3xl p-4 min-h-[140px] flex flex-col justify-between transition-all hover:border-zinc-700 cursor-pointer"
               :class="{'border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.15)]': isToday(cell.dayNumber)}">
           
            <div class="flex justify-between items-start mb-4">
              <span class="text-[9px] font-black uppercase tracking-tighter" :class="isToday(cell.dayNumber) ? 'text-amber-500' : 'text-zinc-800'">
                Ziua {{ cell.dayNumber }}
              </span>
              <span v-if="isToday(cell.dayNumber)" class="text-[7px] bg-amber-500 text-black px-2 py-0.5 rounded-full font-black uppercase">Azi</span>
            </div>

            <div class="flex flex-col gap-2.5">
              <button v-for="masaType in getMeseForDay(cell.dayNumber - 1)" :key="masaType" type="button"
                   @click.stop="toggleDonate(cell.dayNumber, masaType)"
                   title="Apasă pentru a dona masa din timp"
                   class="flex items-center justify-between bg-zinc-900/40 p-2.5 rounded-2xl border border-zinc-800/30 text-left">
                <span class="text-[9px] font-black text-zinc-500 uppercase italic">{{ masaType }}</span>
                <div :class="['w-8 h-8 rounded-xl flex items-center justify-center', getStatusClasses(cell.dayNumber - 1, masaType)]">
                  <i :class="['text-[12px]', getStatusIcon(cell.dayNumber - 1, masaType)]"></i>
                </div>
              </button>
            </div>
          </div>
          </template>
        </div>
      </div>
      
      <div class="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[9px] font-black uppercase tracking-widest text-zinc-500">
        <span class="flex items-center gap-1.5"><i class="bi bi-check-lg text-emerald-500"></i> Folosită</span>
        <span class="flex items-center gap-1.5"><i class="bi bi-x-lg text-red-500"></i> Nerevendicată</span>
        <span class="flex items-center gap-1.5"><i class="bi bi-heart-fill text-pink-500"></i> Donată</span>
        <span class="flex items-center gap-1.5"><i class="bi bi-heart text-pink-500"></i> Donată, în așteptarea revendicării</span>
        <span class="flex items-center gap-1.5"><i class="bi bi-star-fill text-amber-500"></i> Revendicată de la altcineva</span>
        <span class="flex items-center gap-1.5"><i class="bi bi-clock text-amber-500"></i> Comandă weekend, în așteptarea plății</span>
      </div>
      <footer v-if="!hasAvailableMeals && search" class="mt-6 text-center text-zinc-600 text-[10px] uppercase font-bold tracking-widest">
        Nicio masă găsită pentru filtrul: "{{ search }}"
      </footer>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue';
import Navbar from '@/components/layout/Navbar.vue';
import { useAuthStore } from "@/stores/auth";
import { useRequestsStore } from '@/stores/requests';
import { useCalendarStore } from '@/stores/calendar';
import { apiFetch } from '@/lib/api.js';
import Swal from 'sweetalert2';

const auth = useAuthStore();
const requestsStore = useRequestsStore();
const calendarStore = useCalendarStore();

const logs = ref([]);
const donations = ref([]);
const search = ref('');
const weekendOrders = ref([]);
const weekendSaving = ref(false);
const weekendMeals = [
  { key: 'pranz_sambata', label: 'Prânz Sâm.' },
  { key: 'cina_sambata', label: 'Cină Sâm.' },
  { key: 'pranz_duminica', label: 'Prânz Dum.' }
];

const filteredMeals = computed(() => {
  return donations.value.filter(m => m.meal_type.toLowerCase().includes(search.value.toLowerCase()))
})

const todayMealsCount = computed(() => filteredMeals.value.length)
const hasAvailableMeals = computed(() => todayMealsCount.value > 0)

const selectedDayName = computed(() => {
  return calendarStore.selectedDate.toLocaleDateString('ro-RO', { weekday: 'long' })
})

const isWeekend = computed(() => {
  const day = calendarStore.selectedDate.getDay()
  return day === 0 || day === 6
})

watch(() => calendarStore.selectedDate, () => {
  refreshAllData();
})

watch(search, (newVal) => {
  console.log(`Utilizatorul caută: ${newVal}`);
})

watch(todayMealsCount, (newCount) => {
  if (newCount === 0 && search.value !== '') {
    console.warn("Nu mai sunt mese disponibile pentru această căutare!");
  }
})

const offsetZile = computed(() => {
  const an = 2026;
  const luna = new Date().getMonth();
  const primaZi = new Date(an, luna, 1).getDay();
  if (primaZi === 0 || primaZi === 6) return 0;
  return primaZi - 1;
});

const zileLucratoare = computed(() => {
  const an = 2026;
  const luna = new Date().getMonth();
  const zile = [];
  const numarZileInLuna = new Date(an, luna + 1, 0).getDate();

  for (let i = 1; i <= numarZileInLuna; i++) {
    const data = new Date(an, luna, i);
    const ziSapt = data.getDay();
    if (ziSapt >= 1 && ziSapt <= 5) {
      zile.push({ dayNumber: i });
    }
  }
  return zile;
});

const formatDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const calendarCells = computed(() => {
  const an = 2026;
  const luna = new Date().getMonth();
  const cells = [];
  for (const z of zileLucratoare.value) {
    cells.push({ type: 'day', key: 'day-' + z.dayNumber, dayNumber: z.dayNumber });
    const data = new Date(an, luna, z.dayNumber);
    if (data.getDay() === 5) {
      const monday = new Date(an, luna, z.dayNumber - 4);
      const friday = new Date(an, luna, z.dayNumber);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      cells.push({ type: 'weekend', key: 'weekend-' + z.dayNumber, weekStart: formatDate(monday), selectable: friday >= today });
    }
  }
  return cells;
});

const weekendStatus = (weekStart, mealKey) =>
  weekendOrders.value.find(o => o.week_start === weekStart && o.meal_key === mealKey)?.status || null;

const weekendClasses = (weekStart, mealKey) => {
  const st = weekendStatus(weekStart, mealKey);
  if (st === 'paid' || st === 'picked') return 'bg-green-500 text-black';
  if (st === 'ordered') return 'bg-amber-500/10 text-amber-500 border border-amber-500/30';
  return 'bg-zinc-900 text-zinc-800';
};

const weekendIcon = (weekStart, mealKey) => {
  const st = weekendStatus(weekStart, mealKey);
  if (st === 'paid' || st === 'picked') return 'bi bi-check-lg';
  if (st === 'ordered') return 'bi bi-clock';
  return '';
};

const toggleWeekendMeal = async (weekStart, mealKey) => {
  const st = weekendStatus(weekStart, mealKey);
  if (st && st !== 'ordered') return;
  weekendSaving.value = true;
  try {
    const res = await apiFetch('http://localhost:3000/api/weekend-orders/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ week_start: weekStart, meal_key: mealKey, selected: !st })
    });
    if (res.ok) {
      const updated = await res.json();
      weekendOrders.value = [...weekendOrders.value.filter(o => o.week_start !== weekStart), ...updated];
    }
  } catch (err) {
    console.error('Eroare comandă weekend:', err);
  } finally {
    weekendSaving.value = false;
  }
};

const isToday = (day) => {
  const azi = new Date();
  return azi.getDate() === day && azi.getMonth() === new Date().getMonth() && azi.getFullYear() === 2026;
};

const numeLunaCurenta = computed(() => {
  return new Intl.DateTimeFormat('ro-RO', { month: 'long' }).format(new Date());
});

const cleanText = (t) => t ? t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim() : "";

const getMeseForDay = (dayIndex) => {
  const tip = cleanText(auth.user?.tipbon);
  let baseMese = [];
  if (tip === 'ambele') baseMese = ['Prânz', 'Cină'];
  else if (tip === 'cina') baseMese = ['Cină'];
  else if (tip === 'pranz') baseMese = ['Prânz'];

  const claimedToday = donations.value
    .filter(d => d.day_index === dayIndex && d.receiver_id === auth.user?.id)
    .map(d => d.meal_type);
 
  return [...new Set([...baseMese, ...claimedToday])];
};

const refreshAllData = async () => {
  if (!auth.user?.id) return;
  try {
    const [logsRes, donsRes, weekendRes] = await Promise.all([
      apiFetch(`http://localhost:3000/api/meals/logs?user_id=${auth.user.id}`),
      apiFetch('http://localhost:3000/api/donations'),
      apiFetch('http://localhost:3000/api/weekend-orders/me')
    ]);
    if (logsRes.ok) logs.value = await logsRes.json();
    if (donsRes.ok) donations.value = await donsRes.json();
    if (weekendRes.ok) weekendOrders.value = await weekendRes.json();
  } catch (err) {
    console.error('Eroare refresh data:', err);
  }
};

onMounted(() => {
  refreshAllData();
  const ws = new WebSocket('ws://localhost:3000');
  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.type === 'DONATION_UPDATE') refreshAllData();
  };
});

const swalBase = { background: '#09090b', color: '#fff', confirmButtonColor: '#f59e0b' };

const toggleDonate = async (dayNumber, masaType) => {
  const date = new Date(2026, new Date().getMonth(), dayNumber);
  const mealDate = formatDate(date);
  const existing = donations.value.find(d => d.meal_date === mealDate && cleanText(d.meal_type) === cleanText(masaType) && d.donor_id === auth.user.id);
  const label = date.toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' });
  try {
    if (existing) {
      if (existing.status !== 'available') {
        await Swal.fire({ title: 'Masă revendicată', text: 'Masa a fost deja revendicată și nu mai poate fi anulată.', icon: 'info', ...swalBase });
        return;
      }
      const confirm = await Swal.fire({ title: 'Anulezi donarea?', text: `Masa (${masaType}) de ${label} nu va mai fi disponibilă pentru alți studenți.`, icon: 'question', showCancelButton: true, confirmButtonText: 'Da, anulează', cancelButtonText: 'Nu', ...swalBase });
      if (!confirm.isConfirmed) return;
      const res = await apiFetch(`http://localhost:3000/api/donations/${existing.id}`, { method: 'DELETE' });
      if (!res.ok) { const d = await res.json().catch(() => ({})); await Swal.fire({ title: d.error || 'Eroare la anulare', icon: 'error', ...swalBase }); }
      else await Swal.fire({ title: 'Donare anulată', icon: 'success', timer: 1500, showConfirmButton: false, ...swalBase });
    } else {
      // Verificare înainte de întrebare: dacă donarea nu e posibilă azi
      // pentru ziua aleasă, spunem direct motivul, fără confirmare.
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const mealDay = new Date(date); mealDay.setHours(0, 0, 0, 0);
      const tip = cleanText(auth.user?.tipbon);
      const cartelaOk = tip === 'ambele' || tip.split('+').map(cleanText).includes(cleanText(masaType));
      const monday = new Date(today); monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
      const limit = new Date(monday); limit.setDate(monday.getDate() + 11);
      let blocked = null;
      if ([0, 6].includes(today.getDay())) blocked = { title: 'Nu poți dona masa în această zi', text: 'Donarea se face doar de luni până vineri.' };
      else if (mealDay < today) blocked = { title: 'Zi trecută', text: 'Nu poți dona o masă dintr-o zi trecută.' };
      else if (mealDay > limit) blocked = { title: 'Prea devreme', text: 'Poți dona cel mult până vineri săptămâna viitoare.' };
      else if (!cartelaOk) blocked = { title: 'Masă neacoperită de cartelă', text: 'Poți dona doar masa acoperită de cartela ta.' };
      if (blocked) { await Swal.fire({ ...blocked, icon: 'info', ...swalBase }); return; }
      const confirm = await Swal.fire({ title: 'Donezi masa din timp?', text: `Masa (${masaType}) de ${label} va fi disponibilă pentru alți studenți.`, icon: 'question', showCancelButton: true, confirmButtonText: 'Da, donează', cancelButtonText: 'Nu', ...swalBase });
      if (!confirm.isConfirmed) return;
      const res = await apiFetch('http://localhost:3000/api/donations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ meal_type: masaType, status: 'available', meal_date: mealDate, day_index: (date.getDay() + 6) % 7 }) });
      if (!res.ok) { const d = await res.json().catch(() => ({})); await Swal.fire({ title: d.error || 'Eroare la donare', icon: 'error', ...swalBase }); }
      else await Swal.fire({ title: 'Masă donată din timp', text: `${masaType} • ${label}`, icon: 'success', timer: 1800, showConfirmButton: false, ...swalBase });
    }
    refreshAllData();
  } catch (err) { console.error('Eroare donare din timp:', err); }
};

const getStatus = (dayIndex, type) => {
  const typeClean = cleanText(type);
  const me = auth.user.id;
  const currentDayInGrid = dayIndex + 1;
  const todayDate = new Date().getDate();

  const mealDate = formatDate(new Date(2026, new Date().getMonth(), dayIndex + 1));
  const asDonor = donations.value.find(d => d.meal_date === mealDate && cleanText(d.meal_type) === typeClean && d.donor_id === me);
  if (asDonor) return asDonor.status === 'completed' ? 'donated_done' : 'donated_pending';

  const asReceiver = donations.value.find(d => d.day_index === dayIndex && cleanText(d.meal_type) === typeClean && d.receiver_id === me);
  if (asReceiver) {
    const scanned = logs.value.find(l => new Date(l.createdAt).getDate() === currentDayInGrid && cleanText(l.meal_type) === typeClean);
    return scanned ? 'claimed_done' : 'claimed_pending';
  }

  const hasEaten = logs.value.find(l => new Date(l.createdAt).getDate() === currentDayInGrid && cleanText(l.meal_type) === typeClean);
  if (hasEaten) return 'consumed';
  if (currentDayInGrid < todayDate) return 'missed';
  return 'pending';
};

const getStatusClasses = (day, type) => {
  const s = getStatus(day, type);
  switch (s) {
    case 'donated_done': return "bg-pink-500/10 text-pink-500 border border-pink-500/20";
    case 'donated_pending': return "bg-pink-500/5 text-pink-500/20 border border-pink-500/10";
    case 'claimed_done': return "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20";
    case 'claimed_pending': return "bg-yellow-500/5 text-yellow-500/20 border border-yellow-500/10";
    case 'consumed': return "bg-green-500 text-black";
    case 'missed': return "bg-red-500/10 text-red-500/30";
    default: return "bg-zinc-900 text-zinc-800";
  }
};

const getStatusIcon = (day, type) => {
  const s = getStatus(day, type);
  switch (s) {
    case 'donated_done': return "bi bi-heart-fill";
    case 'donated_pending': return "bi bi-heart";    
    case 'claimed_done': return "bi bi-star-fill";
    case 'claimed_pending': return "bi bi-star";
    case 'consumed': return "bi bi-check-lg";
    case 'missed': return "bi bi-x-lg";
    default: return "";
  }
};
</script>