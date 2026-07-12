// File: ./lib/sticker.js

const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const webpmux = require('node-webpmux'); // Library baru untuk metadata stiker

// Fungsi pembantu untuk mengunduh media dari Baileys
async function downloadMedia(mediaMessage, msgType) {
    const stream = await downloadContentFromMessage(mediaMessage, msgType);
    let buffer = Buffer.from([]);
    for await (const chunk of stream) {
        buffer = Buffer.concat([buffer, chunk]);
    }
    return buffer;
}

const buatStiker = async (sock, msg, pengirim) => {
    try {
        let messageType = Object.keys(msg.message)[0];
        let mediaMessage = msg.message[messageType];
        let msgType = null;

        if (messageType === 'imageMessage') msgType = 'image';
        if (messageType === 'videoMessage') msgType = 'video';

        if (messageType === 'extendedTextMessage') {
            const quotedMsg = msg.message.extendedTextMessage.contextInfo?.quotedMessage;
            if (quotedMsg) {
                const quotedType = Object.keys(quotedMsg)[0];
                if (quotedType === 'imageMessage') {
                    mediaMessage = quotedMsg.imageMessage;
                    msgType = 'image';
                } else if (quotedType === 'videoMessage') {
                    mediaMessage = quotedMsg.videoMessage;
                    msgType = 'video';
                }
            }
        }

        if (!msgType) {
            return sock.sendMessage(pengirim, { text: '❌ Format salah! Kirim gambar/video dengan caption *!stiker* atau reply gambar/video.' }, { quoted: msg });
        }

        if (msgType === 'video' && mediaMessage.seconds > 10) {
            return sock.sendMessage(pengirim, { text: '❌ Durasi video maksimal 10 detik!' }, { quoted: msg });
        }

        await sock.sendMessage(pengirim, { text: '⏳ Sedang memproses stiker...' }, { quoted: msg });

        const mediaBuffer = await downloadMedia(mediaMessage, msgType);

        const time = Date.now();
        const tempInput = path.join(__dirname, `../temp_${time}.${msgType === 'image' ? 'jpg' : 'mp4'}`);
        const tempOutput = path.join(__dirname, `../temp_${time}.webp`);

        fs.writeFileSync(tempInput, mediaBuffer);

        const ffmpegCommand = `ffmpeg -i "${tempInput}" -vcodec libwebp -vf "scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000" -loop 0 -preset default -an -vsync 0 "${tempOutput}"`;

        exec(ffmpegCommand, async (error) => {
            if (fs.existsSync(tempInput)) fs.unlinkSync(tempInput);

            if (error) {
                console.error('Error FFmpeg:', error);
                if (fs.existsSync(tempOutput)) fs.unlinkSync(tempOutput);
                return sock.sendMessage(pengirim, { text: '❌ Terjadi kesalahan saat membuat stiker.' }, { quoted: msg });
            }

            try {
                // ==========================================
                // PROSES INJEKSI NAMA AUTHOR & PACK
                // ==========================================
                const img = new webpmux.Image();
                await img.load(tempOutput);

                // 👇 SILAKAN UBAH NAMA STIKER DI SINI 👇
                const packName = "binsik.exe"; 
                const authorName = "binsik.exe";
                
                // Format standar EXIF WhatsApp
                const json = {
                    "sticker-pack-id": `binsik.exe-${Date.now()}`,
                    "sticker-pack-name": packName,
                    "sticker-pack-publisher": authorName,
                    "emojis": ["⭐"]
                };

                // Membuat buffer EXIF raw
                const exifAttr = Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]);
                const jsonBuff = Buffer.from(JSON.stringify(json), "utf-8");
                const exif = Buffer.concat([exifAttr, jsonBuff]);
                exif.writeUIntLE(jsonBuff.length, 14, 4);

                // Memasukkan EXIF ke dalam gambar
                img.exif = exif;

                // Menyimpan ulang file WebP yang sudah memiliki EXIF
                await img.save(tempOutput);
                // ==========================================

                // Membaca file dan mengirimkan ke WhatsApp
                const stickerBuffer = fs.readFileSync(tempOutput);
                await sock.sendMessage(pengirim, { sticker: stickerBuffer }, { quoted: msg });

            } catch (exifError) {
                console.error('Error saat menambah Exif:', exifError);
                // Jika gagal memasukkan nama, stiker tetap dikirim polosan
                const stickerBuffer = fs.readFileSync(tempOutput);
                await sock.sendMessage(pengirim, { sticker: stickerBuffer }, { quoted: msg });
            } finally {
                // Membersihkan file sampah
                if (fs.existsSync(tempOutput)) fs.unlinkSync(tempOutput);
            }
        });

    } catch (error) {
        console.error('Error Sticker:', error);
        sock.sendMessage(pengirim, { text: '❌ Gagal memproses stiker. Pastikan file tidak rusak.' }, { quoted: msg });
    }
};

module.exports = { buatStiker };