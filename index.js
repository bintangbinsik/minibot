const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const readline = require('readline');
// fitur
const { tangkapRVO } = require('./lib/rvo');
const { buatStiker } = require('./lib/sticker');
// Konfigurasi untuk input dari terminal
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (text) => new Promise((resolve) => rl.question(text, resolve));

async function startBot() {
    // Pengganti LocalAuth: Menyimpan sesi ke dalam folder "sesi-bintang"
    const { state, saveCreds } = await useMultiFileAuthState('bintang');

    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: false, // Kita matikan QR karena akan pakai Pairing Code
        logger: pino({ level: 'silent' }), // Menyembunyikan log bawaan yang panjang
        browser: ['Ubuntu', 'Chrome', '20.0.04'], // Wajib diisi untuk Pairing Code
    });

    // --- LOGIKA PAIRING CODE ---
    if (!sock.authState.creds.registered) {
        console.log('\n[!] Sesi belum ada. Memulai Pairing Code...');
        const phoneNumber = await question('Masukkan nomor bot (contoh: 62812...): ');
        
        // Jeda sebentar sebelum request kode
        setTimeout(async () => {
            let code = await sock.requestPairingCode(phoneNumber);
            // Format kode agar ada spasinya (contoh: ABCD-EFGH)
            code = code?.match(/.{1,4}/g)?.join('-') || code;
            console.log(`\n================================`);
            console.log(`KODE PAIRING ANDA: ${code}`);
            console.log(`================================\n`);
        }, 3000);
    }

    // --- EVENT: MENYIMPAN SESI ---
    sock.ev.on('creds.update', saveCreds);

    // --- EVENT: KONEKSI ---
    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Koneksi terputus. Mencoba menghubungkan ulang...', shouldReconnect);
            if (shouldReconnect) {
                startBot();
            }
        } else if (connection === 'open') {
            console.log('\n[✓] Bot Baileys berhasil terhubung!');
        }
    });

    // --- EVENT: PESAN MASUK ---
    sock.ev.on('messages.upsert', async (m) => {
    const msg = m.messages[0];
    if (!msg.message) return;

    // --- FITUR RVO (ANTI VIEW ONCE) ---
        if (msg.message.viewOnceMessageV2 || msg.message.viewOnceMessage) {
                // Ganti dengan nomor WhatsApp Anda
                        const nomorTujuan = '6285774446087@s.whatsapp.net'; 
                                await tangkapRVO(sock, msg, nomorTujuan);
                                    }

        // --- TAMBAHKAN KODE INI ---
        if (!msg.message) return;
    if (!msg.key.fromMe) {
        const pengirim = msg.key.remoteJid;
        const tipePesan = Object.keys(msg.message)[0];
        const isiPesan = msg.message.conversation || 
                         msg.message.extendedTextMessage?.text || 
                         `[Media: ${tipePesan}]`;
        
        console.log(`\n--- PESAN DARI ORANG LAIN ---`);
        console.log(`Dari  : ${pengirim}`);
        console.log(`Pesan : ${isiPesan}`);
        console.log(`-----------------------------`);
    }

        // Abaikan jika tidak ada pesan atau pesan dari bot sendiri
        if (!msg.message || msg.key.fromMe) return;

        // Mendapatkan nomor pengirim dan ID chat (Grup/Pribadi)
        const pengirim = msg.key.remoteJid;
        
        // Mengambil teks dari berbagai jenis pesan Baileys
        const textMessage = msg.message.conversation || 
                            msg.message.extendedTextMessage?.text || 
                            msg.message.imageMessage?.caption || 
                            msg.message.videoMessage?.caption || "";
                            
        const pesan = textMessage.toLowerCase();

        // Testing Command
        if (pesan === '!ping') {
            // Cara membalas pesan di Baileys
            await sock.sendMessage(pengirim, { text: 'Pong! Bot versi Baileys berjalan mulus.' }, { quoted: msg });
        }
        //2. Perintah Stiker
        // Bot akan melemparkan data (sock, msg, pengirim) ke file sticker.js
        if (pesan === '!stiker' || pesan === '!sticker') {
            await buatStiker(sock, msg, pengirim);
        }
    });
}

startBot();