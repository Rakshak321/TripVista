import tailwind from "@tailwindcss/vite";
export default {
  plugins: [tailwind()],
  // Scan the app entry only. TripVista.html and portable/ are generated outputs.
  optimizeDeps: { entries: ["index.html"] },
  build: process.env.PORTABLE
    ? {
        outDir: "portable",
        copyPublicDir: false,
        cssCodeSplit: false,
        assetsInlineLimit: 1000000,
        rolldownOptions: { output: { codeSplitting: false } },
      }
    : {},
};
