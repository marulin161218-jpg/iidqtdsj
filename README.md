# Vinyl Record Side Flipper

Widget satu halaman: lacak sisi (A/B) piringan vinyl yang diputar, timer berjalan,
hitungan flip, dan riwayat 5 record terakhir. State hanya di memori, jadi refresh
mengosongkannya (disebutkan langsung di UI).

```bash
npm install
npm run dev
npm test
npm run build
```

`domain.ts` fungsi murni (`now` selalu parameter), `state.ts` sumber kebenaran
tunggal, `main.ts` hanya membaca state lalu menulis teks dan atribut. `style.css`
ditulis satu-rule-per-baris demi batas ukuran repo.
