const { buatApp } = require("./app");

const PORT = Number(process.env.PORT) || 3000;

buatApp().listen(PORT, () => {
  console.log(`URL shortener berjalan di http://localhost:${PORT}`);
  console.log("Tekan Ctrl + C untuk berhenti.");
});