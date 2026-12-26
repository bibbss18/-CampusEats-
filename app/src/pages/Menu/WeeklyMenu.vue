<template>
  <div class="min-h-screen bg-zinc-950 text-white">
    <Navbar />
    <main class="max-w-4xl mx-auto p-6">
      <div class="flex items-center justify-between mb-8">
        <h2 class="text-3xl font-black italic tracking-tighter text-amber-500">SĂPTĂMÂNA ACEASTA</h2>
        <router-link v-if="auth.user?.role === 'staff'" to="/menu/edit" class="px-4 py-2 rounded-xl bg-amber-500 text-black text-[10px] font-black uppercase hover:bg-amber-400 transition-all">Editează meniul</router-link>
      </div>
      <p v-if="usingFallback" class="text-zinc-500 text-sm italic mb-4">Meniul săptămânii nu a fost încă introdus de stafful cantinei.</p>
      
      <div class="space-y-4">
        <div v-for="day in menu" :key="day.nume" class="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden flex shadow-lg">
          <div class="bg-amber-500 text-black p-4 flex items-center justify-center w-24 font-black text-sm vertical-text">
            {{ day.nume }}
          </div>
          <div class="p-6 flex-1 grid grid-cols-2 gap-8">
            <div>
              <p class="text-[10px] font-black text-zinc-500 uppercase mb-2">Prânz</p>
              <p class="text-sm font-medium whitespace-pre-line">{{ day.pranz }}</p>
            </div>
            <div>
              <p class="text-[10px] font-black text-zinc-500 uppercase mb-2">Cină</p>
              <p class="text-sm font-medium">{{ day.cina }}</p>
            </div>
          </div>
        </div>
        <div v-if="weekend" class="bg-zinc-900 border border-amber-500/40 rounded-2xl overflow-hidden flex shadow-lg">
          <div class="bg-zinc-800 text-amber-500 p-4 flex items-center justify-center w-24 font-black text-sm vertical-text">WEEKEND</div>
          <div class="p-6 flex-1 grid grid-cols-3 gap-8">
            <div><p class="text-[10px] font-black text-zinc-500 uppercase mb-2">Prânz Sâmbătă</p><p class="text-sm font-medium whitespace-pre-line">{{ weekend.sambataPranz }}</p></div>
            <div><p class="text-[10px] font-black text-zinc-500 uppercase mb-2">Cină Sâmbătă</p><p class="text-sm font-medium whitespace-pre-line">{{ weekend.sambataCina }}</p></div>
            <div><p class="text-[10px] font-black text-zinc-500 uppercase mb-2">Prânz Duminică</p><p class="text-sm font-medium whitespace-pre-line">{{ weekend.duminicaPranz }}</p></div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import Navbar from '@/components/layout/Navbar.vue';
import { useAuthStore } from '@/stores/auth';
import { apiFetch } from '@/lib/api.js';

const auth = useAuthStore();
const dayNames = ['LUNI', 'MARȚI', 'MIERCURI', 'JOI', 'VINERI'];
const usingFallback = ref(false);

// Meniu de rezervă, afișat doar până stafful introduce meniul săptămânii.
const fallbackMenu = [
  { nume: 'LUNI', pranz: `FELUL 1: Ciorbă Rădăuțeană\n  FELUL 2: Șnițel de pui cu piure`, cina: 'Paste Carbonara' },
  { nume: 'MARȚI', pranz: `FELUL 1: Supă cremă de legume \n  FELUL 2: Tocăniță de porc`, cina: 'Pilaful de orez cu pui' },
  { nume: 'MIERCURI', pranz: `FELUL 1: Ciorbă de văcuță \n  FELUL 2: Grătar de pui cu cartofi`, cina: 'Mămăliguță cu brânză' },
  { nume: 'JOI', pranz: `FELUL 1: Ciorbă de perișoare \n  FELUL 2: Chifteluțe marinate`, cina: 'Salată Caesar' },
  { nume: 'VINERI', pranz: `FELUL 1: Supă de tăiței \n  FELUL 2: Pește la cuptor`, cina: 'Pizza Prosciutto' }
];

const menu = ref(fallbackMenu);
const weekend = ref(null);

onMounted(async () => {
  try {
    const res = await apiFetch('http://localhost:3000/api/menu');
    if (!res.ok) throw new Error('menu fetch failed');
    const { items } = await res.json();
    if (!items.length) { usingFallback.value = true; return; }
    weekend.value = {
      sambataPranz: items.find(i => i.day_index === 5 && i.meal_type === 'pranz')?.dish || '—',
      sambataCina: items.find(i => i.day_index === 5 && i.meal_type === 'cina')?.dish || '—',
      duminicaPranz: items.find(i => i.day_index === 6 && i.meal_type === 'pranz')?.dish || '—'
    };
    menu.value = dayNames.map((nume, day_index) => ({
      nume,
      pranz: items.find(i => i.day_index === day_index && i.meal_type === 'pranz')?.dish || '—',
      cina: items.find(i => i.day_index === day_index && i.meal_type === 'cina')?.dish || '—'
    }));
  } catch (err) {
    usingFallback.value = true;
  }
});
</script>

<style scoped>
.vertical-text { writing-mode: vertical-rl; transform: rotate(180deg); }
</style>