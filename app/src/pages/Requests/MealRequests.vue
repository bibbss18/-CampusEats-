<template>
  <div class="min-h-screen bg-zinc-950 text-white font-inter">
    <Navbar />

    <main class="max-w-5xl mx-auto p-6">
      <div class="flex justify-between items-end mb-8">
        <div>
          <h2 class="text-3xl font-bold italic tracking-tight text-amber-500 uppercase">Meal Exchange</h2>
          <p class="text-zinc-500 text-sm italic">Comunitatea ta de food-sharing</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div class="lg:col-span-1 space-y-6">
          <div v-if="hasSubscription" class="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl">
            <h3 class="text-[10px] font-black mb-2 text-zinc-500 uppercase tracking-widest italic">Oferă o masă</h3>
            <p class="text-[10px] text-zinc-500 mb-3">Alege ziua, apoi masa. Poți dona din timp, pentru o zi viitoare.</p>
            <div class="flex flex-wrap gap-2 mb-4">
              <button v-for="d in donateDays" :key="d.value" @click="selectedDonateDate = d.value"
                :class="['px-3 py-1.5 rounded-full border text-[9px] font-black uppercase transition-all', selectedDonateDate === d.value ? 'bg-amber-500 text-black border-amber-500' : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-amber-500']">{{ d.label }}</button>
              <button @click="donateWholeWeek" class="px-3 py-1.5 rounded-full border border-pink-500 text-pink-500 text-[9px] font-black uppercase hover:bg-pink-500 hover:text-white transition-all">Toată săptămâna</button>
            </div>
            <div class="grid grid-cols-2 gap-3 italic font-black">
              <button @click="handleAction('donate', 'Prânz')" :disabled="!canDonate('Prânz')" :class="['p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-[9px] transition-all uppercase', canDonate('Prânz') ? 'hover:border-pink-500 text-pink-500' : 'opacity-30 cursor-not-allowed text-zinc-500']">PRÂNZ</button>
              <button @click="handleAction('donate', 'Cină')" :disabled="!canDonate('Cină')" :class="['p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-[9px] transition-all uppercase', canDonate('Cină') ? 'hover:border-pink-500 text-pink-500' : 'opacity-30 cursor-not-allowed text-zinc-500']">CINĂ</button>
            </div>
          </div>

          <div class="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl">
            <h3 class="text-[10px] font-black mb-4 text-zinc-500 uppercase tracking-widest italic">Solicită o masă</h3>
            <div class="grid grid-cols-2 gap-3 italic font-black">
              <button @click="handleAction('request', 'Prânz')" class="p-3 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-amber-500 text-[9px] transition-all uppercase text-amber-500">PRÂNZ</button>
              <button @click="handleAction('request', 'Cină')" class="p-3 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-amber-500 text-[9px] transition-all uppercase text-amber-500">CINĂ</button>
            </div>
          </div>

          <div v-if="myActiveItems.length > 0" class="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl">
            <h3 class="text-[10px] font-black mb-4 text-amber-500 uppercase italic">Activitatea ta</h3>
            <div class="space-y-3">
              <div v-for="item in myActiveItems" :key="item.id" class="p-3 bg-zinc-950 rounded-xl border border-zinc-800 flex justify-between items-center">
                <div>
                  <p class="text-[9px] font-black uppercase">{{ item.meal_type }}</p>
                  <p class="text-[8px] text-zinc-600 uppercase">{{ item.status }}<span v-if="item.meal_date"> • {{ formatMealDate(item.meal_date) }}</span></p>
                </div>
                <button @click="cancelItem(item.id)" class="px-3 py-1 bg-red-500/10 text-red-500 text-[8px] font-black rounded-lg hover:bg-red-500 uppercase transition-all">ANULEAZĂ</button>
              </div>
            </div>
          </div>
        </div>

        <div class="lg:col-span-2">
          <div class="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl min-h-[500px]">
            <div class="flex items-center justify-between mb-8 pb-4 border-b border-zinc-800/50">
              <span class="text-[10px] font-black uppercase text-zinc-500 italic tracking-widest">Live Feed (MySQL)</span>
            </div>

            <div class="space-y-4">
              <div v-for="meal in filteredMeals" :key="meal.id" 
                class="flex items-center justify-between p-4 bg-zinc-950/40 border border-zinc-800 rounded-2xl transition-all">
                
                <div class="flex items-center gap-4">
                  <div :class="['w-10 h-10 rounded-xl flex items-center justify-center text-lg', meal.status === 'available' ? 'bg-pink-500/10 text-pink-500' : 'bg-amber-500/10 text-amber-500']">
                    <i :class="meal.status === 'available' ? 'bi bi-heart-fill' : 'bi bi-person-raised-hand'"></i>
                  </div>
                  <div>
                    <p class="text-[10px] font-black uppercase tracking-tighter">
                      {{ meal.status === 'available' ? 'Donație disponibilă' : 'Solicitare activă' }}
                    </p>
                    <p class="text-[8px] text-zinc-500 uppercase tracking-widest">{{ meal.meal_type }}<span v-if="meal.meal_date"> • {{ formatMealDate(meal.meal_date) }}</span></p>
                  </div>
                </div>

                <div>
                  <button v-if="meal.status === 'available'" @click="handleAction('claim', meal)" class="px-5 py-2 rounded-xl bg-white text-black text-[9px] font-black hover:bg-amber-500 uppercase transition-all">CLAIM</button>
                  <button v-else-if="meal.status === 'requested'" @click="handleAction('fulfill', meal)" class="px-5 py-2 rounded-xl bg-pink-500 text-white text-[9px] font-black hover:bg-pink-600 uppercase transition-all">DONEAZĂ</button>
                </div>
              </div>
              <div v-if="filteredMeals.length === 0" class="text-center py-20 opacity-20 italic">Nu sunt mese momentan...</div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import Navbar from '@/components/layout/Navbar.vue';
import { useAuthStore } from "@/stores/auth";
import { apiFetch } from '@/lib/api.js';
import Swal from 'sweetalert2';

const auth = useAuthStore();
const donations = ref([]);
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const selectedDonateDate = ref(localDate(new Date()));
const donateDays = computed(() => {
  const days = []; const today = new Date(); today.setHours(0,0,0,0);
  const monday = new Date(today); monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  for (let i = 0; i < 12; i++) {
    const d = new Date(monday); d.setDate(monday.getDate() + i);
    if ([0,6].includes(d.getDay()) || d < today) continue;
    const value = localDate(d);
    const label = d.toLocaleDateString('ro-RO', { weekday: 'short', day: 'numeric', month: 'short' });
    days.push({ value, label: value === localDate(today) ? 'Azi' : label });
  }
  return days;
});

const hasSubscription = computed(() => {
  const tip = auth.user?.tipbon?.toLowerCase() || '';
  return tip !== 'none' && tip !== '';
});

const donateWholeWeek = async () => {
  if ([0, 6].includes(new Date().getDay())) {
    Swal.fire({ title: 'Nu poți dona masa în această zi', text: 'Donarea se face doar de luni până vineri.', icon: 'info', background: '#09090b', color: '#fff', confirmButtonColor: '#f59e0b' });
    return;
  }
  const tip = cleanText(auth.user?.tipbon);
  const meals = tip === 'ambele' ? ['Prânz', 'Cină'] : tip === 'pranz' ? ['Prânz'] : tip === 'cina' ? ['Cină'] : [];
  const selected = new Date(selectedDonateDate.value + 'T12:00:00');
  const monday = new Date(selected); monday.setDate(selected.getDate() - ((selected.getDay() + 6) % 7));
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = [];
  for (let i = 0; i < 5; i++) {
    const d = new Date(monday); d.setDate(monday.getDate() + i);
    if (d >= today) days.push(localDate(d));
  }
  const confirm = await Swal.fire({
    title: 'Donezi toată săptămâna?',
    text: `Se donează ${meals.join(' + ')} pentru ${days.length} zile, de luni până vineri.`,
    icon: 'question', showCancelButton: true,
    confirmButtonText: 'Da, donează', cancelButtonText: 'Nu',
    background: '#09090b', color: '#fff', confirmButtonColor: '#f59e0b'
  });
  if (!confirm.isConfirmed) return;
  let ok = 0, skipped = 0;
  for (const day of days) {
    for (const meal of meals) {
      const res = await apiFetch('http://localhost:3000/api/donations', {
        method: 'POST',
        body: JSON.stringify({ meal_type: meal, status: 'available', meal_date: day })
      });
      if (res.ok) ok++; else skipped++;
    }
  }
  Swal.fire({
    title: 'Săptămână donată',
    text: skipped ? `${ok} mese donate, ${skipped} erau deja donate.` : `${ok} mese donate.`,
    icon: 'success', background: '#09090b', color: '#fff', confirmButtonColor: '#f59e0b'
  });
  fetchDonations();
};

const fetchDonations = async () => {
  try {
    const res = await apiFetch('http://localhost:3000/api/donations');
    if (res.ok) {
      donations.value = await res.json();
    }
  } catch (err) {
    console.error("Eroare fetch:", err);
  }
};

const checkMealRestriction = (targetType) => {
  const target = targetType.toLowerCase();
  const hasOpposite = donations.value.some(d => {
    const isMe = d.donor_id === auth.user.id || d.receiver_id === auth.user.id;
    const type = d.meal_type?.toLowerCase();
    if (isMe) {
      if (target.includes('cin') && type.includes('pranz')) return true;
      if (target.includes('pranz') && type.includes('cin')) return true;
    }
    return false;
  });

  if (hasOpposite) {
    Swal.fire({
      title: 'Restricție Masă',
      text: 'Ai deja o masă de tip opus (Prânz/Cină). Nu poți solicita sau dona ambele tipuri.',
      icon: 'error',
      background: '#09090b',
      color: '#fff',
      confirmButtonColor: '#f59e0b'
    });
    return false;
  }
  return true;
};

const formatMealDate = (d) => new Date(d + 'T12:00:00').toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' });

const cleanText = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Poți dona doar masa acoperită de cartelă: prânz, cină sau ambele.
const canDonate = (mealType) => {
  const tip = cleanText(auth.user?.tipbon);
  if (!tip || tip === 'none') return false;
  if (tip === 'ambele') return true;
  return tip.split('+').map(cleanText).includes(cleanText(mealType));
};

const handleAction = async (actionType, payload) => {
  const mealType = typeof payload === 'string' ? payload : payload.meal_type;

  // Sâmbătă și duminică nu se donează: meniul vine abia luni.
  if ((actionType === 'donate' || actionType === 'fulfill') && [0, 6].includes(new Date().getDay())) {
    Swal.fire({
      title: 'Nu poți dona masa în această zi',
      text: 'Donarea se face doar de luni până vineri.',
      icon: 'info',
      background: '#09090b',
      color: '#fff',
      confirmButtonColor: '#f59e0b'
    });
    return;
  }
  if (!checkMealRestriction(mealType)) return;

  let url = 'http://localhost:3000/api/donations';
  let method = 'POST';
  let body = {};

  if (actionType === 'donate' || actionType === 'request') {
    body = {
      meal_type: mealType,
      meal_date: actionType === 'donate' ? selectedDonateDate.value : localDate(new Date()),
      status: actionType === 'donate' ? 'available' : 'requested',
      ...(actionType === 'donate'
        ? { donor_id: auth.user.id }
        : { receiver_id: auth.user.id })
    };
  } else if (actionType === 'claim' || actionType === 'fulfill') {
    url = `http://localhost:3000/api/donations/${payload.id}`;
    method = 'PUT';
    body = { status: 'claimed' };
  }

  try {
    const res = await apiFetch(url, {
      method,
      body: JSON.stringify(body)
    });

    if (res.ok) {
      Swal.fire({ title: 'Succes!', icon: 'success', background: '#09090b', color: '#fff' });
      fetchDonations();
    } else {
      const data = await res.json().catch(() => ({}));
      Swal.fire({ title: data.error || 'Eroare', icon: 'error', background: '#09090b', color: '#fff' });
      fetchDonations();
    }
  } catch (err) {
    alert("Eroare la procesarea cererii.");
  }
};

const cancelItem = async (id) => {
  try {
    const res = await apiFetch(`http://localhost:3000/api/donations/${id}`, { method: 'DELETE' });
    if (res.ok) fetchDonations();
  } catch (err) { console.error(err); }
};

onMounted(fetchDonations);

const myActiveItems = computed(() => donations.value.filter(d => d.donor_id === auth.user?.id || d.receiver_id === auth.user?.id));
const filteredMeals = computed(() => donations.value.filter(d => d.donor_id !== auth.user?.id && d.receiver_id !== auth.user?.id && d.status !== 'claimed'));
</script>