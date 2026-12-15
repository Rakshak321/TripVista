import tailwind from "@tailwindcss/vite";
export default {
  plugins:[tailwind()],
  build:process.env.PORTABLE ? {outDir:'portable',copyPublicDir:false,cssCodeSplit:false,assetsInlineLimit:1000000,rolldownOptions:{output:{codeSplitting:false}}}:{}
}
