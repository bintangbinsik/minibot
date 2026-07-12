#!/bin/bash

echo "====================================================="
echo "  Memulai Instalasi Bintang Bot (Versi Baileys) "
echo "====================================================="

echo -e "\n[1/3] Memperbarui sistem Linux..."
sudo apt update -y && sudo apt upgrade -y

echo -e "\n[2/3] Menginstal Node.js, NPM, dan FFmpeg..."
sudo apt install nodejs npm ffmpeg -y

echo -e "\n[3/3] Menginstal library dari package.json..."
npm install

echo -e "\n====================================================="
echo " Instalasi Selesai! Bot siap dijalankan."
echo "====================================================="
echo "Ketik perintah ini untuk menyalakan bot:"
echo "npm start"