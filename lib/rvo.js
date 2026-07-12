// File: ./lib/rvo.js

const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

const tangkapRVO = async (sock, msg, nomorTujuan) => {
    try {
            // Mengambil isi pesan viewOnceMessage
                    const viewOnceMessage = msg.message.viewOnceMessageV2 || msg.message.viewOnceMessage;
                            if (!viewOnceMessage) return;

                                    const type = Object.keys(viewOnceMessage.message)[0];
                                            const media = viewOnceMessage.message[type];

                                                    // Unduh media
                                                            const stream = await downloadContentFromMessage(media, type === 'imageMessage' ? 'image' : 'video');
                                                                    let buffer = Buffer.from([]);
                                                                            for await (const chunk of stream) {
                                                                                        buffer = Buffer.concat([buffer, chunk]);
                                                                                                }

                                                                                                        // Teks caption
                                                                                                                const caption = media.caption ? `\n\nCaption: ${media.caption}` : '';
                                                                                                                        const teksInfo = `🚨 *Pesan Sekali Lihat Terdeteksi* 🚨\n\n` +
                                                                                                                                                 `Tipe: ${type.replace('Message', '')}${caption}`;

                                                                                                                                                         // Kirim kembali ke nomor tujuan (Anda)
                                                                                                                                                                 await sock.sendMessage(nomorTujuan, { 
                                                                                                                                                                             [type === 'imageMessage' ? 'image' : 'video']: buffer, 
                                                                                                                                                                                         caption: teksInfo 
                                                                                                                                                                                                 });

                                                                                                                                                                                                     } catch (error) {
                                                                                                                                                                                                             console.error('Gagal memproses RVO:', error);
                                                                                                                                                                                                                 }
                                                                                                                                                                                                                 };

                                                                                                                                                                                                                 module.exports = { tangkapRVO };