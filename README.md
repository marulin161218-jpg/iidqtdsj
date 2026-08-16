# Vinyl Record Side Flipper

Widget satu halaman: lacak sisi (A/B) piringan vinyl yang diputar, timer berjalan,
hitungan flip, dan riwayat 5 record terakhir. State hanya di memori, refresh
mengosongkannya (disebutkan di UI).

```bash
npm install
npm run dev
npm test
npm run build
```

`domain.ts` fungsi murni (`now` selalu parameter), `state.ts` sumber kebenaran
tunggal, `main.ts` hanya membaca state. `style.css` satu-rule-per-baris demi
batas ukuran repo.
