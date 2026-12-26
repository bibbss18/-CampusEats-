<template>
  <div class="min-h-screen bg-zinc-950 text-white">
    <Navbar />
    <main class="max-w-4xl mx-auto p-6">
      <div class="flex items-center justify-between mb-2">
        <h2 class="text-3xl font-black italic tracking-tighter text-amber-500">EDITARE MENIU</h2>
        <router-link to="/menu" class="text-[10px] font-black uppercase text-zinc-400 hover:text-amber-500">← Înapoi la meniu</router-link>
      </div>
      <p class="text-zinc-500 text-sm italic mb-8">Săptămâna care începe luni, {{ weekStart }}. Completează felurile de mâncare și apasă Salvează.</p>

      <div class="space-y-4">
        <div v-for="(day, dayIndex) in days" :key="day" class="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <h3 class="font-black text-amber-500 uppercase mb-4">{{ day }}</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label class="block">
              <span class="text-[10px] font-black text-zinc-500 uppercase">Prânz</span>
              <textarea v-model="form[dayIndex].pranz" rows="2" class="mt-1 w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm focus:border-amber-500 outline-none" placeholder="Felul 1 / Felul 2"></textarea>
            </label>
            <label v-if="dayIndex !== 6" class="block">
              <span class="text-[10px] font-black text-zinc-500 uppercase">Cină</span>
              <textarea v-model="form[dayIndex].cina" rows="2" class="mt-1 w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm focus:border-amber-500 outline-none" placeholder="Felul de mâncare"></textarea>
            </label>
          </div>
        </div>
      </div>

      <button @click="save" :disabled="saving" class="mt-8 w-full py-4 rounded-2xl bg-amber-500 text-black font-black uppercase hover:bg-amber-400 transition-all disabled:opacity-50">
        {{ saving ? 'Se salvează…' : 'Salvează meniul' }}
      </button>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import Navbar from '@/components/layout/Navbar.vue';
import { apiFetch } from '@/lib/api.js';
import Swal from 'sweetalert2';

const days = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];
const weekStart = ref('');
const saving = ref(false);
const form = ref(days.map(() => ({ pranz: '', cina: '' })));

onMounted(async () => {
  try {
    const res = await apiFetch('http://localhost:3000/api/menu');
    if (!res.ok) return;
    const data = await res.json();
    weekStart.value = data.week_start;
    for (const item of data.items) {
      if (form.value[item.day_index]) form.value[item.day_index][item.meal_type] = item.dish;
    }
  } catch (err) { console.error(err); }
});

const save = async () => {
  saving.value = true;
  try {
    const items = [];
    form.value.forEach((day, day_index) => {
      items.push({ day_index, meal_type: 'pranz', dish: day.pranz });
      if (day_index !== 6) items.push({ day_index, meal_type: 'cina', dish: day.cina });
    });
    const res = await apiFetch('http://localhost:3000/api/menu', {
      method: 'PUT',
      body: JSON.stringify({ week_start: weekStart.value, items })
    });
    if (res.ok) {
      Swal.fire({ title: 'Meniu salvat!', icon: 'success', background: '#09090b', color: '#fff' });
    } else {
      const data = await res.json().catch(() => ({}));
      Swal.fire({ title: data.error || 'Eroare', icon: 'error', background: '#09090b', color: '#fff' });
    }
  } catch (err) {
    Swal.fire({ title: 'Eroare la salvare', icon: 'error', background: '#09090b', color: '#fff' });
  } finally {
    saving.value = false;
  }
};
</script>
