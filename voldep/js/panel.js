/* ============================================
   Hacim360 - Yönetim Paneli Mantığı
   v3.0 PRO - 8 Tam Donanımlı Modül ve API İstemcisi
   ============================================ */

// ---------- Sesli Geri Bildirim Sentezleyicisi (Web Audio API) ----------
const SoundFX = {
    enabled: true,
    audioCtx: null,

    init() {
        if (!this.audioCtx && (window.AudioContext || window.webkitAudioContext)) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
    },

    playBeep(success = true) {
        if (!this.enabled) return;
        try {
            this.init();
            if (!this.audioCtx) return;
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            osc.connect(gain);
            gain.connect(this.audioCtx.destination);

            if (success) {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(1200, this.audioCtx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(1800, this.audioCtx.currentTime + 0.08);
                gain.gain.setValueAtTime(0.3, this.audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.08);
                osc.start();
                osc.stop(this.audioCtx.currentTime + 0.08);
            } else {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(300, this.audioCtx.currentTime);
                gain.gain.setValueAtTime(0.3, this.audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.2);
                osc.start();
                osc.stop(this.audioCtx.currentTime + 0.2);
            }
        } catch (e) {
            console.log('Audio FX hatası:', e);
        }
    }
};

// ---------- HacimDB: Kesintisiz Yerel & Hibrit Veri Motoru ----------
const HacimDB = {
    KEYS: {
        PRODUCTS: 'hacim360_products',
        MOVEMENTS: 'hacim360_movements',
        SHIPMENTS: 'hacim360_shipments',
        USERS: 'hacim360_users',
        LOGS: 'hacim360_logs',
        INTEGRATIONS: 'hacim360_integrations'
    },

    get(key, fallback = []) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : fallback;
        } catch {
            return fallback;
        }
    },

    set(key, val) {
        try {
            localStorage.setItem(key, JSON.stringify(val));
        } catch (e) {
            console.warn('LocalStorage yazma hatası:', e);
        }
    },

    init() {
        if (!localStorage.getItem(this.KEYS.PRODUCTS)) {
            const initialProducts = [
                { id: 1, name: 'Koli Karton 60x40 Extra Dayanıklı', sku: 'H360-0001', barcode: '868000100012', category: 'Ambalaj', warehouse: 'Hacim360 Ana Depo (Kadıköy)', shelf_location: 'A-01-12', stock: 240, critical: 50, price: 18.50 },
                { id: 2, name: 'Endüstriyel Streç Film 50cm 17 Mikron', sku: 'H360-0002', barcode: '868000100029', category: 'Ambalaj', warehouse: 'Hacim360 Ana Depo (Kadıköy)', shelf_location: 'A-02-04', stock: 110, critical: 30, price: 145.00 },
                { id: 3, name: 'Hava Kanallı Balonlu Ambalaj Rulosu', sku: 'H360-0003', barcode: '868000100036', category: 'Ambalaj', warehouse: 'Gebze Lojistik Merkezi', shelf_location: 'B-01-08', stock: 8, critical: 15, price: 230.00 },
                { id: 4, name: 'Termal Barkod Etiket Rulosu 100x150mm', sku: 'H360-0004', barcode: '868000100043', category: 'Elektronik', warehouse: 'Hacim360 Ana Depo (Kadıköy)', shelf_location: 'C-03-01', stock: 450, critical: 100, price: 65.00 },
                { id: 5, name: 'Akrilik Şeffaf Koli Bandı 45x100m', sku: 'H360-0005', barcode: '868000100050', category: 'Ambalaj', warehouse: 'Esenyurt E-Ticaret Deposu', shelf_location: 'D-02-15', stock: 5, critical: 20, price: 24.50 },
                { id: 6, name: 'ESD Antistatik Köpük Koruyucu Panel', sku: 'H360-0006', barcode: '868000100067', category: 'Lojistik', warehouse: 'Gebze Lojistik Merkezi', shelf_location: 'B-04-02', stock: 65, critical: 15, price: 85.00 }
            ];
            this.set(this.KEYS.PRODUCTS, initialProducts);
        }

        if (!localStorage.getItem(this.KEYS.USERS)) {
            const initialUsers = [
                { id: 1, name: 'Ali Yılmaz', email: 'admin@hacim360.com', role: 'Yönetici', avatar_color: '#4f46e5', created_at: '2026-08-01 10:00:00' },
                { id: 2, name: 'Zeynep Kaya', email: 'zeynep@hacim360.com', role: 'Depo Müdürü', avatar_color: '#059669', created_at: '2026-08-05 11:30:00' },
                { id: 3, name: 'Burak Demir', email: 'burak@hacim360.com', role: 'Operatör', avatar_color: '#d97706', created_at: '2026-08-10 09:15:00' },
                { id: 4, name: 'Elif Çelik', email: 'elif@hacim360.com', role: 'Operatör', avatar_color: '#7c3aed', created_at: '2026-08-12 14:20:00' }
            ];
            this.set(this.KEYS.USERS, initialUsers);
        }

        if (!localStorage.getItem(this.KEYS.MOVEMENTS)) {
            const initialMovements = [
                { id: 1, product_id: 1, product_name: 'Koli Karton 60x40 Extra Dayanıklı', product_sku: 'H360-0001', type: 'in', quantity: 100, reference_no: 'IRS-2026-001', note: 'Fabrikadan ilk parti kabulü', user_name: 'Zeynep Kaya', date: '2026-08-31 09:00:00' },
                { id: 2, product_id: 2, product_name: 'Endüstriyel Streç Film 50cm 17 Mikron', product_sku: 'H360-0002', type: 'out', quantity: 20, reference_no: 'IRS-2026-002', note: 'Trendyol paketleme alanına sevk', user_name: 'Burak Demir', date: '2026-08-31 09:45:00' },
                { id: 3, product_id: 4, product_name: 'Termal Barkod Etiket Rulosu 100x150mm', product_sku: 'H360-0004', type: 'in', quantity: 200, reference_no: 'IRS-2026-003', note: 'Tedarikçi teslimatı kabul edildi', user_name: 'Ali Yılmaz', date: '2026-08-31 10:15:00' }
            ];
            this.set(this.KEYS.MOVEMENTS, initialMovements);
        }

        if (!localStorage.getItem(this.KEYS.SHIPMENTS)) {
            const initialShipments = [
                { id: 1, tracking_no: 'TRK-H360-849201', product_id: 1, product_name: 'Koli Karton 60x40 Extra Dayanıklı', quantity: 50, carrier: 'Yurtiçi Kargo', destination: 'Kadıköy Lojistik Hub, İstanbul', status: 'transit', step: 2, estimated_delivery: '2026-09-01', notes: 'Öncelikli koli sevkiyatı', created_at: '2026-08-31 08:30:00' },
                { id: 2, tracking_no: 'TRK-H360-910244', product_id: 2, product_name: 'Endüstriyel Streç Film 50cm 17 Mikron', quantity: 15, carrier: 'Aras Kargo', destination: 'Çankaya Bölge Dağıtım, Ankara', status: 'preparing', step: 1, estimated_delivery: '2026-09-02', notes: 'Kırılgan / dikkatli taşıma', created_at: '2026-08-31 10:00:00' }
            ];
            this.set(this.KEYS.SHIPMENTS, initialShipments);
        }

        if (!localStorage.getItem(this.KEYS.INTEGRATIONS)) {
            const initialIntegrations = [
                { id: 1, name: 'Trendyol Mağaza Entegrasyonu', platform: 'trendyol', status: 'connected', orders_synced: 1420, last_sync: '2026-08-31 10:45:00' },
                { id: 2, name: 'Hepsiburada Satıcı Paneli', platform: 'hepsiburada', status: 'connected', orders_synced: 890, last_sync: '2026-08-31 10:30:00' },
                { id: 3, name: 'Shopify Global Store', platform: 'shopify', status: 'disconnected', orders_synced: 310, last_sync: '2026-08-30 18:00:00' },
                { id: 4, name: 'Amazon Türkiye Lojistik', platform: 'amazon', status: 'connected', orders_synced: 640, last_sync: '2026-08-31 10:15:00' }
            ];
            this.set(this.KEYS.INTEGRATIONS, initialIntegrations);
        }

        if (!localStorage.getItem(this.KEYS.LOGS)) {
            const initialLogs = [
                { id: 1, user_name: 'Ali Yılmaz', action: 'Sistem Başlatıldı', target: 'Hacim360', details: 'Yerel ve Hibrit motor aktif', date: '2026-08-31 08:00:00' }
            ];
            this.set(this.KEYS.LOGS, initialLogs);
        }
    },

    addLog(userName, action, target, details = '') {
        const logs = this.get(this.KEYS.LOGS);
        logs.unshift({
            id: Date.now(),
            user_name: userName || 'Yönetici',
            action,
            target,
            details,
            date: new Date().toISOString().replace('T', ' ').substring(0, 19)
        });
        this.set(this.KEYS.LOGS, logs.slice(0, 50));
    },

    getProducts() {
        return this.get(this.KEYS.PRODUCTS);
    },

    saveProduct(data, userName) {
        const prods = this.getProducts();
        const id = data.id ? Number(data.id) : null;
        let p;

        if (id) {
            const idx = prods.findIndex(x => x.id === id);
            if (idx !== -1) {
                p = { ...prods[idx], ...data, id };
                prods[idx] = p;
                this.addLog(userName, 'Ürün Güncellendi', p.name, `SKU: ${p.sku}`);
            }
        } else {
            const newId = prods.length > 0 ? Math.max(...prods.map(x => x.id)) + 1 : 1;
            p = {
                id: newId,
                name: data.name || 'Yeni Ürün',
                sku: data.sku || `H360-${String(newId).padStart(4, '0')}`,
                barcode: data.barcode || `868000${String(newId).padStart(6, '0')}`,
                category: data.category || 'Genel',
                warehouse: data.warehouse || 'Hacim360 Ana Depo (Kadıköy)',
                shelf_location: data.shelf_location || 'A-01-01',
                stock: Number(data.stock || 0),
                critical: Number(data.critical || 10),
                price: Number(data.price || 0)
            };
            prods.unshift(p);
            this.addLog(userName, 'Yeni Ürün Eklendi', p.name, `SKU: ${p.sku}`);
        }
        this.set(this.KEYS.PRODUCTS, prods);
        return { success: true, message: 'Ürün başarıyla kaydedildi.', product: p };
    },

    deleteProduct(id) {
        let prods = this.getProducts();
        const p = prods.find(x => String(x.id) === String(id));
        prods = prods.filter(x => String(x.id) !== String(id));
        this.set(this.KEYS.PRODUCTS, prods);
        if (p) this.addLog('Yönetici', 'Ürün Silindi', p.name);
        return { success: true, message: 'Ürün silindi.' };
    },

    quickScan(code, action, qty = 1, userName = 'Terminal') {
        const prods = this.getProducts();
        const p = prods.find(x => x.barcode === code || x.sku.toLowerCase() === code.toLowerCase() || x.name.toLowerCase().includes(code.toLowerCase()));
        if (!p) return { success: false, message: 'Barkod veya SKU ile eşleşen ürün bulunamadı.' };

        qty = Number(qty) || 1;
        if (action === 'in') {
            p.stock += qty;
            this.addMovement({ productId: p.id, type: 'in', quantity: qty, note: 'Terminal hızlı giriş', ref: 'TERM-SCAN' });
        } else if (action === 'out') {
            if (p.stock < qty) return { success: false, message: `Yetersiz stok! Mevcut stok: ${p.stock}` };
            p.stock -= qty;
            this.addMovement({ productId: p.id, type: 'out', quantity: qty, note: 'Terminal hızlı çıkış', ref: 'TERM-SCAN' });
        }
        this.set(this.KEYS.PRODUCTS, prods);
        return { success: true, message: `İşlem Başarılı! (${action === 'in' ? '+' : '-'}${qty} Adet)`, product: p };
    },

    importProducts(items, userName) {
        let added = 0;
        let updated = 0;
        const prods = this.getProducts();

        items.forEach(item => {
            const sku = (item.sku || item['SKU'] || item['Stok Kodu'] || '').trim();
            const name = (item.name || item['Ürün Adı'] || item['Urun Adi'] || 'İsimsiz Ürün').trim();
            const price = parseFloat(String(item.price || item['Fiyat (TL)'] || item['Fiyat'] || '0').replace(/\./g, '').replace(',', '.')) || 0;
            const stock = parseInt(item.stock || item['Stok'] || item['Mevcut Stok'] || '0') || 0;

            const existingIdx = prods.findIndex(x => x.sku.toLowerCase() === sku.toLowerCase());
            if (existingIdx !== -1) {
                prods[existingIdx] = {
                    ...prods[existingIdx],
                    name: name || prods[existingIdx].name,
                    stock,
                    price,
                    category: item.category || item['Kategori'] || prods[existingIdx].category,
                    warehouse: item.warehouse || item['Depo'] || prods[existingIdx].warehouse,
                    shelf_location: item.shelf_location || item['Raf Konumu'] || prods[existingIdx].shelf_location
                };
                updated++;
            } else {
                const newId = prods.length > 0 ? Math.max(...prods.map(x => x.id)) + 1 : 1;
                prods.unshift({
                    id: newId,
                    name,
                    sku: sku || `H360-IMP-${newId}`,
                    barcode: item.barcode || item['Barkod'] || `868000${String(newId).padStart(6, '0')}`,
                    category: item.category || item['Kategori'] || 'Ambalaj',
                    warehouse: item.warehouse || item['Depo'] || 'Hacim360 Ana Depo (Kadıköy)',
                    shelf_location: item.shelf_location || item['Raf Konumu'] || 'A-01-01',
                    stock,
                    critical: parseInt(item.critical || item['Kritik Seviye'] || '10') || 10,
                    price
                });
                added++;
            }
        });

        this.set(this.KEYS.PRODUCTS, prods);
        this.addLog(userName, 'Toplu Ürün İçe Aktarma', `${added + updated} Ürün`);
        return { success: true, message: `✅ Toplu yükleme tamamlandı: ${added} yeni ürün eklendi, ${updated} ürün güncellendi.` };
    },

    getMovements() {
        return this.get(this.KEYS.MOVEMENTS);
    },

    addMovement(data) {
        const movs = this.getMovements();
        const prods = this.getProducts();
        const p = prods.find(x => String(x.id) === String(data.productId || data.product_id));

        const qty = Number(data.quantity || 1);
        const type = data.type || 'in';

        if (p) {
            if (type === 'in' || type === 'return') p.stock += qty;
            else if (type === 'out') p.stock = Math.max(0, p.stock - qty);
            this.set(this.KEYS.PRODUCTS, prods);
        }

        const newMov = {
            id: Date.now(),
            product_id: p ? p.id : 0,
            product_name: p ? p.name : 'Ürün',
            product_sku: p ? p.sku : '',
            type,
            quantity: qty,
            reference_no: data.ref || data.reference_no || `REF-${Date.now().toString().slice(-4)}`,
            note: data.note || '',
            user_name: data.userName || 'Yönetici',
            date: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };
        movs.unshift(newMov);
        this.set(this.KEYS.MOVEMENTS, movs);
        this.addLog(newMov.user_name, 'Stok Hareketi', p ? p.name : 'Ürün', `${type.toUpperCase()}: ${qty} Adet`);
        return { success: true, message: 'Stok hareketi başarıyla işlendi.' };
    },

    getShipments() {
        return this.get(this.KEYS.SHIPMENTS);
    },

    addShipment(data) {
        const ships = this.getShipments();
        const prods = this.getProducts();
        const p = prods.find(x => String(x.id) === String(data.productId || data.product_id));
        const qty = Number(data.quantity || 1);

        if (p) {
            p.stock = Math.max(0, p.stock - qty);
            this.set(this.KEYS.PRODUCTS, prods);
        }

        const trackNo = `TRK-H360-${Math.floor(100000 + Math.random() * 900000)}`;
        const newShip = {
            id: Date.now(),
            tracking_no: trackNo,
            product_id: p ? p.id : 0,
            product_name: p ? p.name : 'Ürün',
            quantity: qty,
            carrier: data.carrier || 'Yurtiçi Kargo',
            destination: data.destination || 'İstanbul',
            status: 'preparing',
            step: 1,
            estimated_delivery: new Date(Date.now() + 86400000 * 2).toISOString().substring(0, 10),
            notes: data.notes || '',
            created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };
        ships.unshift(newShip);
        this.set(this.KEYS.SHIPMENTS, ships);
        this.addLog('Yönetici', 'Sevkiyat Başlatıldı', trackNo, `${newShip.carrier} -> ${newShip.destination}`);
        return { success: true, message: 'Sevkiyat başlatıldı.', shipment: newShip };
    },

    updateShipmentStep(id, step) {
        const ships = this.getShipments();
        const s = ships.find(x => String(x.id) === String(id));
        if (s) {
            s.step = Number(step);
            if (s.step === 1) s.status = 'preparing';
            else if (s.step === 2) s.status = 'transit';
            else if (s.step === 3) s.status = 'out_for_delivery';
            else if (s.step === 4) s.status = 'delivered';
            this.set(this.KEYS.SHIPMENTS, ships);
            this.addLog('Lojistik', 'Kargo Durumu Güncellendi', s.tracking_no, `Aşama: ${s.step}`);
        }
        return { success: true, message: 'Kargo durumu güncellendi.' };
    },

    getUsers() {
        return this.get(this.KEYS.USERS);
    },

    saveUser(data) {
        const users = this.getUsers();
        const id = data.id ? Number(data.id) : null;
        let u;

        if (id) {
            const idx = users.findIndex(x => x.id === id);
            if (idx !== -1) {
                u = {
                    ...users[idx],
                    name: data.name || users[idx].name,
                    email: data.email || users[idx].email,
                    role: data.role || users[idx].role
                };
                users[idx] = u;
                this.addLog('Yönetici', 'Personel Güncellendi', u.name, `Rol: ${u.role}`);
            }
        } else {
            const newId = users.length > 0 ? Math.max(...users.map(x => x.id)) + 1 : 1;
            const colors = ['#4f46e5', '#059669', '#d97706', '#7c3aed', '#0891b2'];
            u = {
                id: newId,
                name: data.name,
                email: data.email,
                role: data.role || 'Operatör',
                avatar_color: colors[Math.floor(Math.random() * colors.length)],
                created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
            };
            users.push(u);
            this.addLog('Yönetici', 'Personel Eklendi', u.name, `Rol: ${u.role}`);
        }
        this.set(this.KEYS.USERS, users);
        return { success: true, message: 'Personel bilgileri kaydedildi.', user: u };
    },

    updateUserRole(id, role) {
        const users = this.getUsers();
        const u = users.find(x => String(x.id) === String(id));
        if (u) {
            u.role = role;
            this.set(this.KEYS.USERS, users);
            this.addLog('Yönetici', 'Rol Güncellendi', u.name, `Yeni Rol: ${role}`);
        }
        return { success: true, message: 'Kullanıcı rolü güncellendi.' };
    },

    deleteUser(id) {
        let users = this.getUsers();
        const u = users.find(x => String(x.id) === String(id));
        users = users.filter(x => String(x.id) !== String(id));
        this.set(this.KEYS.USERS, users);
        if (u) this.addLog('Yönetici', 'Personel Silindi', u.name);
        return { success: true, message: 'Personel silindi.' };
    },

    getLogs() {
        return this.get(this.KEYS.LOGS);
    },

    getIntegrations() {
        return this.get(this.KEYS.INTEGRATIONS);
    },

    toggleIntegration(id) {
        const ints = this.getIntegrations();
        const item = ints.find(x => String(x.id) === String(id));
        if (item) {
            item.status = item.status === 'connected' ? 'disconnected' : 'connected';
            item.last_sync = new Date().toISOString().replace('T', ' ').substring(0, 19);
            this.set(this.KEYS.INTEGRATIONS, ints);
            this.addLog('Entegrasyon', item.status === 'connected' ? 'Pazaryeri Bağlandı' : 'Bağlantı Kesildi', item.name);
        }
        return { success: true, message: 'Entegrasyon durumu güncellendi.' };
    },

    simulateOrder() {
        const prods = this.getProducts();
        if (prods.length === 0) return { success: false, message: 'Depoda ürün bulunamadı.' };

        const p = prods[Math.floor(Math.random() * prods.length)];
        const qty = Math.floor(Math.random() * 3) + 1;
        const platforms = ['Trendyol', 'Hepsiburada', 'Shopify', 'Amazon'];
        const carriers = ['Yurtiçi Kargo', 'Aras Kargo', 'Trendyol Express', 'MNG Kargo'];
        const cities = ['İstanbul (Kadıköy)', 'Ankara (Çankaya)', 'İzmir (Bornova)', 'Bursa (Nilüfer)'];

        const plat = platforms[Math.floor(Math.random() * platforms.length)];
        const carrier = carriers[Math.floor(Math.random() * carriers.length)];
        const dest = cities[Math.floor(Math.random() * cities.length)];

        p.stock = Math.max(0, p.stock - qty);
        this.set(this.KEYS.PRODUCTS, prods);

        const trackNo = `TRK-H360-${Math.floor(100000 + Math.random() * 900000)}`;
        const ordNo = `ORD-${plat.substring(0, 2).toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`;
        this.addShipment({
            productId: p.id,
            quantity: qty,
            carrier,
            destination: dest,
            notes: `${plat} Canlı Sipariş: ${ordNo}`
        });

        const ints = this.getIntegrations();
        const intItem = ints.find(x => x.platform === plat.toLowerCase());
        if (intItem) {
            intItem.orders_synced = (intItem.orders_synced || 0) + 1;
            intItem.last_sync = new Date().toISOString().replace('T', ' ').substring(0, 19);
            this.set(this.KEYS.INTEGRATIONS, ints);
        }

        const order = {
            platform: plat,
            orderNo: ordNo,
            productName: p.name,
            qty,
            totalPrice: p.price * qty,
            carrier,
            destination: dest,
            trackingNo: trackNo
        };

        return { success: true, message: 'Canlı sipariş oluşturuldu!', order };
    },

    getStats() {
        const prods = this.getProducts();
        const ships = this.getShipments();
        const movs = this.getMovements();

        const totalStock = prods.reduce((s, p) => s + (p.stock || 0), 0);
        const totalValue = prods.reduce((s, p) => s + (p.stock * (p.price || 0)), 0);
        const critical = prods.filter(p => p.stock <= p.critical).length;
        const activeShipments = ships.filter(s => s.status !== 'delivered').length;

        return {
            totalProducts: prods.length,
            totalStock,
            totalValue,
            criticalCount: critical,
            activeShipments,
            recentMovements: movs.slice(0, 5)
        };
    },

    route(method, endpoint, body = {}) {
        this.init();

        // 1. Ürünler
        if (endpoint.startsWith('/api/products') && method === 'GET') return this.getProducts();
        if (endpoint === '/api/products' && method === 'POST') return this.saveProduct(body, body.userName);
        if (endpoint === '/api/products/quick-scan' && method === 'POST') return this.quickScan(body.code, body.action, body.qty, body.userName);
        if (endpoint === '/api/products/import' && method === 'POST') return this.importProducts(body.items || [], body.userName);
        if (endpoint.startsWith('/api/products/') && method === 'PUT') {
            const id = endpoint.split('/')[3];
            return this.saveProduct({ ...body, id }, body.userName);
        }
        if (endpoint.startsWith('/api/products/') && method === 'DELETE') {
            const id = endpoint.split('/')[3];
            return this.deleteProduct(id);
        }

        // 2. Stok Hareketleri
        if (endpoint.startsWith('/api/movements') && method === 'GET') return this.getMovements();
        if (endpoint === '/api/movements' && method === 'POST') return this.addMovement(body);

        // 3. Sevkiyatlar
        if (endpoint.startsWith('/api/shipments') && method === 'GET') return this.getShipments();
        if (endpoint === '/api/shipments' && method === 'POST') return this.addShipment(body);
        if (endpoint.startsWith('/api/shipments/') && endpoint.includes('/step') && method === 'PUT') {
            const id = endpoint.split('/')[3];
            return this.updateShipmentStep(id, body.step);
        }

        // 4. Kullanıcılar & Ekip
        if (endpoint.startsWith('/api/users') && method === 'GET') return this.getUsers();
        if (endpoint === '/api/users' && method === 'POST') return this.saveUser(body);
        if (endpoint.startsWith('/api/users/') && endpoint.includes('/role') && method === 'PUT') {
            const id = endpoint.split('/')[3];
            return this.updateUserRole(id, body.role);
        }
        if (endpoint.startsWith('/api/users/') && method === 'PUT') {
            const id = endpoint.split('/')[3];
            return this.saveUser({ ...body, id });
        }
        if (endpoint.startsWith('/api/users/') && method === 'DELETE') {
            const id = endpoint.split('/')[3];
            return this.deleteUser(id);
        }

        // 5. Loglar & Denetim
        if (endpoint.startsWith('/api/logs') && method === 'GET') return this.getLogs();

        // 6. Entegrasyonlar
        if (endpoint.startsWith('/api/integrations') && method === 'GET') return this.getIntegrations();
        if (endpoint.startsWith('/api/integrations/') && endpoint.includes('/toggle') && method === 'POST') {
            const id = endpoint.split('/')[3];
            return this.toggleIntegration(id);
        }
        if (endpoint === '/api/integrations/simulate-order' && method === 'POST') return this.simulateOrder();

        // 7. İstatistikler
        if (endpoint.startsWith('/api/stats') && method === 'GET') return this.getStats();

        return { success: true };
    }
};

// ---------- API & Hibrit Veri İstemcisi ----------
const API = {
    async get(endpoint) {
        try {
            const res = await fetch(endpoint);
            if (res.ok) return await res.json();
        } catch (err) {
            // Sunucu yoksa yerel HacimDB motoruna geç
        }
        return HacimDB.route('GET', endpoint);
    },

    async post(endpoint, body = {}) {
        try {
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            if (res.ok) {
                const data = await res.json();
                if (data && typeof data === 'object') return data;
            }
        } catch (err) {
            // Sunucu yoksa yerel HacimDB motoruna geç
        }
        return HacimDB.route('POST', endpoint, body);
    },

    async put(endpoint, body = {}) {
        try {
            const res = await fetch(endpoint, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            if (res.ok) {
                const data = await res.json();
                if (data && typeof data === 'object') return data;
            }
        } catch (err) {
            // Sunucu yoksa yerel HacimDB motoruna geç
        }
        return HacimDB.route('PUT', endpoint, body);
    },

    async delete(endpoint) {
        try {
            const res = await fetch(endpoint, { method: 'DELETE' });
            if (res.ok) {
                const data = await res.json();
                if (data && typeof data === 'object') return data;
            }
        } catch (err) {
            // Sunucu yoksa yerel HacimDB motoruna geç
        }
        return HacimDB.route('DELETE', endpoint);
    }
};

// ---------- Yardımcılar ----------
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function fmtNum(n) { return Number(n || 0).toLocaleString('tr-TR'); }
function fmtMoney(n) { return Number(n || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺'; }
function fmtDate(ts) {
    if (!ts) return '—';
    return new Date(ts).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
function fmtDateTime(ts) {
    if (!ts) return '—';
    return new Date(ts).toLocaleString('tr-TR', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}
function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = String(str ?? '');
    return div.innerHTML;
}

// ---------- Panel Durumu (State) ----------
const Panel = {
    products: [],
    movements: [],
    shipments: [],
    users: [],
    logs: [],
    integrations: [],
    stats: null,

    async load() {
        const [products, movements, shipments, users, logs, integrations, stats] = await Promise.all([
            API.get('/api/products'),
            API.get('/api/movements'),
            API.get('/api/shipments'),
            API.get('/api/users'),
            API.get('/api/logs'),
            API.get('/api/integrations'),
            API.get('/api/stats')
        ]);

        this.products = Array.isArray(products) ? products : [];
        this.movements = Array.isArray(movements) ? movements : [];
        this.shipments = Array.isArray(shipments) ? shipments : [];
        this.users = Array.isArray(users) ? users : [];
        this.logs = Array.isArray(logs) ? logs : [];
        this.integrations = Array.isArray(integrations) ? integrations : [];
        this.stats = stats;

        this.renderAll();
    },

    getProduct(id) {
        return this.products.find(p => String(p.id) === String(id));
    },

    // ---------- Tüm Modülleri Render Et ----------
    renderAll() {
        this.renderStats();
        this.renderProducts();
        this.renderMovements();
        this.renderShipments();
        this.renderReports();
        this.renderUsers();
        this.renderIntegrations();
        this.fillProductSelects();
    },

    // 1. Genel Bakış
    renderStats() {
        const totalStock = this.products.reduce((s, p) => s + (p.stock || 0), 0);
        const totalValue = this.products.reduce((s, p) => s + (p.stock * (p.price || 0)), 0);
        const critical = this.products.filter(p => p.stock <= p.critical).length;
        const activeShipments = this.shipments.filter(s => s.status !== 'delivered').length;

        $('#statTotalValue').textContent = fmtMoney(totalValue);
        $('#statTotalStock').textContent = fmtNum(totalStock);
        $('#statTotalProducts').textContent = fmtNum(this.products.length);
        $('#statCritical').textContent = fmtNum(critical);
        $('#statShipments').textContent = fmtNum(activeShipments);

        $('#badgeProducts').textContent = fmtNum(this.products.length);
        $('#badgeShipments').textContent = fmtNum(activeShipments);
        $('#criticalBadgeCount').textContent = `${critical} Kritik Ürün`;

        // Son 5 Hareket
        const recent = [...this.movements].sort((a, b) => b.date - a.date).slice(0, 5);
        const mBody = $('#recentMovementsBody');
        if (mBody) {
            if (recent.length === 0) {
                mBody.innerHTML = '<tr class="empty-row"><td colspan="5">Henüz hareket kaydı yok</td></tr>';
            } else {
                mBody.innerHTML = recent.map(m => {
                    const prod = this.getProduct(m.productId);
                    const pName = m.productName || prod?.name || 'Bilinmeyen Ürün';
                    const pSku = m.productSku || prod?.sku || '';
                    const typeLabel = { in: '📥 Giriş', out: '📤 Çıkış', transfer: '🔄 Transfer', return: '↩️ İade' }[m.type] || m.type;
                    const isPlus = m.type === 'in' || m.type === 'return';

                    return `<tr>
                        <td>
                            <div class="table-product-cell">
                                <span class="product-title" title="${escapeHTML(pName)}">${escapeHTML(pName)}</span>
                                ${pSku ? `<span class="product-sub-sku">${escapeHTML(pSku)}</span>` : ''}
                            </div>
                        </td>
                        <td><span class="badge ${m.type}">${typeLabel}</span></td>
                        <td><span class="qty-badge ${isPlus ? 'plus' : 'minus'}">${isPlus ? '+' : '−'}${fmtNum(m.qty)}</span></td>
                        <td>
                            <span class="ref-user-cell" title="${escapeHTML(m.user_name || 'Sistem')}">${escapeHTML(m.user_name || 'Sistem')}</span>
                            <span class="ref-no-sub">${escapeHTML(m.reference_no || '—')}</span>
                        </td>
                        <td class="date-cell">${fmtDateTime(m.date)}</td>
                    </tr>`;
                }).join('');
            }
        }

        // Kritik Stok Listesi
        const critList = $('#criticalStockList');
        if (critList) {
            const criticalProducts = this.products.filter(p => p.stock <= p.critical);
            if (criticalProducts.length === 0) {
                critList.innerHTML = '<div class="critical-item all-good">✅ Tüm ürünler güvenli stok seviyesinde.</div>';
            } else {
                critList.innerHTML = criticalProducts.map(p => `
                    <div class="critical-item">
                        <div class="critical-item-left">
                            <span class="critical-icon">⚠️</span>
                            <div class="critical-info">
                                <strong class="critical-name" title="${escapeHTML(p.name)}">${escapeHTML(p.name)}</strong>
                                <span class="critical-location">${escapeHTML(p.warehouse)} • Raf: ${escapeHTML(p.shelf_location || 'A-01')}</span>
                            </div>
                        </div>
                        <span class="badge critical">Stok: ${fmtNum(p.stock)} / Min: ${fmtNum(p.critical)}</span>
                    </div>
                `).join('');
            }
        }

        // Canlı Mini Audit Logs
        const quickLogs = $('#quickAuditLogs');
        if (quickLogs) {
            const recentLogs = this.logs.slice(0, 4);
            if (recentLogs.length === 0) {
                quickLogs.innerHTML = '<p class="text-xs text-gray">Kayıtlı denetim logu yok.</p>';
            } else {
                quickLogs.innerHTML = recentLogs.map(l => `
                    <div class="audit-entry">
                        <div class="audit-entry-top">
                            <div class="audit-user-tag">
                                <span class="audit-dot"></span>
                                <span class="audit-user">${escapeHTML(l.user_name)}</span>
                            </div>
                            <span class="audit-time">${fmtDateTime(l.date)}</span>
                        </div>
                        <p class="audit-desc" title="${escapeHTML(l.target)}"><strong>${escapeHTML(l.action)}:</strong> ${escapeHTML(l.target)} ${l.details ? `<span>— ${escapeHTML(l.details)}</span>` : ''}</p>
                    </div>
                `).join('');
            }
        }
    },

    // 2. Ürün & Envanter
    renderProducts() {
        const tbody = $('#productsBody');
        if (!tbody) return;

        const q = ($('#filterSearch')?.value || '').toLowerCase().trim();
        const cat = $('#filterCategory')?.value || 'Tümü';
        const wh = $('#filterWarehouse')?.value || 'Tümü';

        let filtered = this.products.filter(p => {
            const matchQ = !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || (p.barcode && p.barcode.includes(q)) || (p.shelf_location && p.shelf_location.toLowerCase().includes(q));
            const matchCat = cat === 'Tümü' || p.category === cat;
            const matchWh = wh === 'Tümü' || p.warehouse === wh;
            return matchQ && matchCat && matchWh;
        });

        if (filtered.length === 0) {
            tbody.innerHTML = '<tr class="empty-row"><td colspan="7">Arama kriterlerine uygun ürün bulunamadı.</td></tr>';
            return;
        }

        tbody.innerHTML = filtered.map(p => {
            const isCritical = p.stock <= p.critical;
            return `<tr>
                <td>
                    <strong>${escapeHTML(p.name)}</strong>
                </td>
                <td>
                    <code>${escapeHTML(p.sku)}</code>
                    <small style="display:block; color:var(--gray); font-family:monospace;">${escapeHTML(p.barcode || '—')}</small>
                </td>
                <td><span class="badge ok">${escapeHTML(p.category)}</span></td>
                <td>
                    <span style="font-size:0.85rem; font-weight:500;">${escapeHTML(p.warehouse)}</span>
                    <small style="display:block; color:#4338ca; font-weight:600;">📍 ${escapeHTML(p.shelf_location || 'A-01')}</small>
                </td>
                <td><span class="badge ${isCritical ? 'critical' : 'ok'}">${fmtNum(p.stock)} / Min: ${p.critical}</span></td>
                <td><strong>${fmtMoney(p.price)}</strong></td>
                <td>
                    <button class="btn-icon" data-print-barcode="${p.id}" title="Barkod Etiketi Yazdır">🏷️</button>
                    <button class="btn-icon" data-edit-product="${p.id}" title="Düzenle">✏️</button>
                    <button class="btn-icon danger" data-del-product="${p.id}" title="Sil">🗑️</button>
                </td>
            </tr>`;
        }).join('');
    },

    // 3. Stok Hareketleri
    renderMovements() {
        const tbody = $('#movementsBody');
        if (!tbody) return;

        const sorted = [...this.movements].sort((a, b) => b.date - a.date);
        if (sorted.length === 0) {
            tbody.innerHTML = '<tr class="empty-row"><td colspan="7">Henüz stok hareketi yok.</td></tr>';
            return;
        }

        const typeLabels = { in: '📥 Giriş', out: '📤 Çıkış', transfer: '🔄 Transfer', return: '↩️ İade' };
        tbody.innerHTML = sorted.map(m => {
            const pName = m.productName || (this.getProduct(m.productId)?.name) || 'Bilinmeyen Ürün';
            return `<tr>
                <td><code>${escapeHTML(m.reference_no || 'TRX-AUTO')}</code></td>
                <td><strong>${escapeHTML(pName)}</strong></td>
                <td><span class="badge ${m.type}">${typeLabels[m.type] || m.type}</span></td>
                <td><strong>${m.type === 'in' || m.type === 'return' ? '+' : '−'}${fmtNum(m.qty)}</strong></td>
                <td>${escapeHTML(m.note || '—')}</td>
                <td><span class="user-chip-sm">👤 ${escapeHTML(m.user_name || 'Operatör')}</span></td>
                <td>${fmtDateTime(m.date)}</td>
            </tr>`;
        }).join('');
    },

    // 4. Sevkiyat & Kargo
    renderShipments() {
        const tbody = $('#shipmentsBody');
        if (!tbody) return;

        const sorted = [...this.shipments].sort((a, b) => b.date - a.date);
        if (sorted.length === 0) {
            tbody.innerHTML = '<tr class="empty-row"><td colspan="6">Henüz sevkiyat kaydı yok.</td></tr>';
            return;
        }

        const stepNames = { 1: 'Hazırlanıyor', 2: 'Yola Çıktı', 3: 'Dağıtımda', 4: 'Teslim Edildi' };

        tbody.innerHTML = sorted.map(s => {
            const pName = s.productName || (this.getProduct(s.productId)?.name) || 'Bilinmeyen Ürün';
            const curStep = s.step || 1;

            return `<tr>
                <td>
                    <code style="font-size:0.85rem; font-weight:700; color:#0f172a;">${escapeHTML(s.tracking_no || '—')}</code>
                </td>
                <td>
                    <strong>${escapeHTML(pName)}</strong>
                    <span style="display:block; color:var(--gray); font-size:0.8rem;">${fmtNum(s.qty)} Adet</span>
                </td>
                <td>
                    <strong>${escapeHTML(s.carrier || 'Kargo')}</strong>
                    <small style="display:block; color:var(--gray);">📍 ${escapeHTML(s.destination)}</small>
                </td>
                <td>
                    <div class="stepper-wrap">
                        <div class="step-node ${curStep >= 1 ? (curStep > 1 ? 'done' : 'active') : ''}">
                            <span class="step-dot"></span> 1
                        </div>
                        <span class="step-arrow">→</span>
                        <div class="step-node ${curStep >= 2 ? (curStep > 2 ? 'done' : 'active') : ''}">
                            <span class="step-dot"></span> 2
                        </div>
                        <span class="step-arrow">→</span>
                        <div class="step-node ${curStep >= 3 ? (curStep > 3 ? 'done' : 'active') : ''}">
                            <span class="step-dot"></span> 3
                        </div>
                        <span class="step-arrow">→</span>
                        <div class="step-node ${curStep >= 4 ? 'done active' : ''}">
                            <span class="step-dot"></span> 4
                        </div>
                    </div>
                    <small style="display:block; color:#4f46e5; font-weight:600; margin-top:0.25rem;">
                        ${stepNames[curStep]}
                    </small>
                </td>
                <td>${fmtDate(s.date)}</td>
                <td>
                    <div style="display:flex; gap:0.35rem;">
                        ${curStep < 4 ? `<button class="btn btn-outline btn-xs" data-advance-ship="${s.id}" title="Bir Sonraki Aşamaya Geçir">İlerlet ➔</button>` : '<span class="badge delivered">Tamamlandı</span>'}
                        <button class="btn btn-outline btn-xs" data-view-receipt="${s.id}" title="Sevk İrsaliyesi">📄 İrsaliye</button>
                    </div>
                </td>
            </tr>`;
        }).join('');
    },

    // 5. Raporlar & Analitik
    renderReports() {
        // Kategori dağılımı
        const catTotals = {};
        this.products.forEach(p => {
            catTotals[p.category] = (catTotals[p.category] || 0) + (p.stock || 0);
        });
        const catMax = Math.max(...Object.values(catTotals), 1);
        const catChart = $('#categoryChart');
        if (catChart) {
            catChart.innerHTML = Object.entries(catTotals)
                .sort((a, b) => b[1] - a[1])
                .map(([cat, total]) => `
                    <div class="hbar-row">
                        <span class="hbar-label">${escapeHTML(cat)}</span>
                        <div class="hbar-track"><div class="hbar-fill" style="width: ${(total / catMax) * 100}%"></div></div>
                        <span class="hbar-value">${fmtNum(total)} Adet</span>
                    </div>
                `).join('') || '<p style="color:var(--gray)">Veri yok</p>';
        }

        // En yüksek envanter değerine sahip ürünler
        const topByVal = [...this.products]
            .map(p => ({ ...p, val: (p.stock * p.price) }))
            .sort((a, b) => b.val - a.val)
            .slice(0, 6);
        const valMax = Math.max(...topByVal.map(p => p.val), 1);
        const topChart = $('#topProductsChart');
        if (topChart) {
            topChart.innerHTML = topByVal.map(p => `
                <div class="hbar-row">
                    <span class="hbar-label">${escapeHTML(p.name)}</span>
                    <div class="hbar-track"><div class="hbar-fill" style="width: ${(p.val / valMax) * 100}%; background: linear-gradient(90deg, #3b82f6, #8b5cf6);"></div></div>
                    <span class="hbar-value">${fmtMoney(p.val)}</span>
                </div>
            `).join('') || '<p style="color:var(--gray)">Veri yok</p>';
        }

        // Finansal özet
        const totalValue = this.products.reduce((s, p) => s + (p.stock * (p.price || 0)), 0);
        const totalStock = this.products.reduce((s, p) => s + (p.stock || 0), 0);
        const avgPrice = totalStock > 0 ? totalValue / totalStock : 0;
        const estRetail = totalValue * 1.35; // %35 kar marjı tahmini

        const rSummary = $('#reportSummary');
        if (rSummary) {
            rSummary.innerHTML = `
                <div class="summary-item">
                    <span class="summary-value">${fmtMoney(totalValue)}</span>
                    <span class="summary-label">Maliyet Bazlı Envanter Değeri</span>
                </div>
                <div class="summary-item">
                    <span class="summary-value">${fmtMoney(estRetail)}</span>
                    <span class="summary-label">Tahmini Brüt Satış Hacmi</span>
                </div>
                <div class="summary-item">
                    <span class="summary-value">${fmtNum(totalStock)} Adet</span>
                    <span class="summary-label">Depolardaki Toplam Ürün Hacmi</span>
                </div>
                <div class="summary-item">
                    <span class="summary-value">${fmtMoney(avgPrice)}</span>
                    <span class="summary-label">Ağırlıklı Ortalama Birim Fiyat</span>
                </div>
            `;
        }
    },

    // 6. Ekip & Roller
    renderUsers() {
        const tbody = $('#usersBody');
        if (tbody) {
            tbody.innerHTML = this.users.map(u => `
                <tr>
                    <td>
                        <div style="display:flex; align-items:center; gap:0.6rem;">
                            <span class="user-avatar" style="background:${u.avatar_color || '#4f46e5'}; width:32px; height:32px; font-size:0.8rem;">
                                ${(u.name || 'U').substring(0, 2).toUpperCase()}
                            </span>
                            <strong>${escapeHTML(u.name)}</strong>
                        </div>
                    </td>
                    <td>${escapeHTML(u.email)}</td>
                    <td>
                        <select class="user-role-select" data-user-id="${u.id}">
                            <option ${u.role === 'Yönetici' ? 'selected' : ''}>Yönetici</option>
                            <option ${u.role === 'Depo Müdürü' ? 'selected' : ''}>Depo Müdürü</option>
                            <option ${u.role === 'Operatör' ? 'selected' : ''}>Operatör</option>
                        </select>
                    </td>
                    <td>
                        <div style="display:flex; align-items:center; gap:0.35rem;">
                            <button class="btn-icon" data-edit-user="${u.id}" title="Personeli Düzenle">✏️</button>
                            <button class="btn-icon danger" data-del-user="${u.id}" title="Personeli Sil">🗑️</button>
                        </div>
                    </td>
                </tr>
            `).join('');
        }

        // Tam Audit Log Listesi
        const aLogs = $('#auditLogsBody');
        if (aLogs) {
            if (this.logs.length === 0) {
                aLogs.innerHTML = '<p class="text-xs text-gray">Kayıtlı sistem logu bulunamadı.</p>';
            } else {
                aLogs.innerHTML = this.logs.map(l => `
                    <div class="audit-entry">
                        <div class="audit-entry-top">
                            <span class="audit-user">👤 ${escapeHTML(l.user_name)}</span>
                            <span class="audit-time">${fmtDateTime(l.date)}</span>
                        </div>
                        <p class="audit-desc">
                            <span class="badge in" style="font-size:0.7rem; padding:0.1rem 0.4rem;">${escapeHTML(l.action)}</span>
                            <strong>${escapeHTML(l.target)}</strong> ${l.details ? `— ${escapeHTML(l.details)}` : ''}
                        </p>
                    </div>
                `).join('');
            }
        }
    },

    // 7. Pazaryeri & Entegrasyonlar
    renderIntegrations() {
        const grid = $('#integrationsGrid');
        if (!grid) return;

        grid.innerHTML = this.integrations.map(i => {
            const isConn = i.status === 'connected';
            const iconMap = { trendyol: '🛍️', hepsiburada: '🛒', shopify: '🌐', amazon: '📦' };

            return `
                <div class="integration-card">
                    <div>
                        <div class="int-header">
                            <span class="int-title">
                                <span>${iconMap[i.platform] || '🔌'}</span>
                                ${escapeHTML(i.name)}
                            </span>
                            <span class="status-dot ${isConn ? 'connected' : 'disconnected'}"></span>
                        </div>
                        <div class="int-stats">
                            <p style="margin:0.2rem 0;"><strong>Durum:</strong> ${isConn ? '<span style="color:#059669; font-weight:700;">Aktif & Bağlı</span>' : '<span style="color:#64748b;">Bağlantı Yok</span>'}</p>
                            <p style="margin:0.2rem 0;"><strong>Senkronize Sipariş:</strong> ${fmtNum(i.orders_synced)} Adet</p>
                            <p style="margin:0.2rem 0;"><strong>Son Eşitleme:</strong> ${fmtDateTime(i.last_sync)}</p>
                        </div>
                    </div>
                    <div>
                        <button class="btn btn-outline btn-block btn-sm" data-toggle-int="${i.id}">
                            ${isConn ? 'Bağlantıyı Kes' : '⚡ Şimdi Bağlan'}
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    },

    fillProductSelects() {
        const options = this.products
            .map(p => `<option value="${p.id}">${escapeHTML(p.name)} (${escapeHTML(p.sku)}) — Stok: ${fmtNum(p.stock)}</option>`)
            .join('');
        const emptyOption = '<option value="" disabled selected>Ürün seçiniz…</option>';
        const mProd = $('#mProduct');
        const sProd = $('#sProduct');
        if (mProd) mProd.innerHTML = emptyOption + options;
        if (sProd) sProd.innerHTML = emptyOption + options;
    }
};

// ---------- Modal Yönetimi ----------
function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add('open');
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove('open');
}

$$('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
});
$$('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('open');
    });
});

// ---------- Modül Geçişleri ----------
const moduleTitles = {
    genel: '📊 Genel Bakış',
    urunler: '📦 Ürün & Envanter Yönetimi',
    barkod: '📱 Barkod & QR Terminali',
    stok: '🔄 Stok Hareketleri & Transfer',
    sevkiyat: '🚚 Lojistik & Kargo Takibi',
    raporlar: '📑 Raporlar & Analitik',
    ekip: '👥 Ekip & Rol Yönetimi',
    entegrasyon: '🔗 Pazaryeri & API Entegrasyonları'
};

function switchModule(name) {
    $$('.nav-item').forEach(btn => btn.classList.toggle('active', btn.dataset.module === name));
    $$('.module').forEach(m => m.classList.toggle('active', m.id === `module-${name}`));
    const pageTitle = $('#pageTitle');
    if (pageTitle) pageTitle.textContent = moduleTitles[name] || 'Panel';

    const panelMain = $('.panel-main');
    if (panelMain) {
        panelMain.scrollTo({ top: 0, behavior: 'instant' });
    }

    $('#sidebar')?.classList.remove('open');
    $('#sidebarOverlay')?.classList.remove('show');
}

$$('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchModule(btn.dataset.module));
});

$$('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => switchModule(btn.dataset.goto));
});

// ---------- Ürün CRUD & Filtreleme ----------
$('#filterSearch')?.addEventListener('input', () => Panel.renderProducts());
$('#filterCategory')?.addEventListener('change', () => Panel.renderProducts());
$('#filterWarehouse')?.addEventListener('change', () => Panel.renderProducts());

$('#btnNewProduct')?.addEventListener('click', () => {
    $('#productModalTitle').textContent = 'Yeni Ürün Ekle';
    $('#productForm').reset();
    $('#productId').value = '';
    openModal('productModal');
});

$('#btnQuickAddProduct')?.addEventListener('click', () => {
    $('#productModalTitle').textContent = 'Yeni Ürün Ekle';
    $('#productForm').reset();
    $('#productId').value = '';
    openModal('productModal');
});

$('#productForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('#productId').value;
    const user = AuthManager.getCurrentUser();

    const data = {
        name: $('#pName').value.trim(),
        sku: $('#pSku').value.trim(),
        barcode: $('#pBarcode').value.trim(),
        category: $('#pCategory').value,
        warehouse: $('#pWarehouse').value,
        shelf_location: $('#pShelf').value.trim(),
        stock: parseInt($('#pStock').value) || 0,
        critical: parseInt($('#pCritical').value) || 0,
        price: parseFloat($('#pPrice').value) || 0,
        userName: user ? user.name : 'Yönetici'
    };

    if (!data.name || !data.sku) return;

    let res;
    if (id) {
        res = await API.put(`/api/products/${id}`, data);
    } else {
        res = await API.post('/api/products', data);
    }

    if (!res.success) {
        alert(res.message || 'Ürün kaydedilirken hata oluştu.');
        return;
    }

    closeModal('productModal');
    await Panel.load();
    SoundFX.playBeep(true);
});

// Ürün Tablosu İşlemleri (Etiket Yazdır, Düzenle, Sil)
$('#productsBody')?.addEventListener('click', async (e) => {
    const printId = e.target.closest('[data-print-barcode]')?.dataset.printBarcode;
    const editId = e.target.closest('[data-edit-product]')?.dataset.editProduct;
    const delId = e.target.closest('[data-del-product]')?.dataset.delProduct;

    if (printId) {
        const p = Panel.getProduct(printId);
        if (!p) return;
        showBarcodeTagModal(p);
    }

    if (editId) {
        const p = Panel.getProduct(editId);
        if (!p) return;
        $('#productModalTitle').textContent = 'Ürünü Düzenle';
        $('#productId').value = p.id;
        $('#pName').value = p.name;
        $('#pSku').value = p.sku;
        $('#pBarcode').value = p.barcode || '';
        $('#pCategory').value = p.category;
        $('#pWarehouse').value = p.warehouse;
        $('#pShelf').value = p.shelf_location || 'A-01-01';
        $('#pStock').value = p.stock;
        $('#pCritical').value = p.critical;
        $('#pPrice').value = p.price;
        openModal('productModal');
    }

    if (delId) {
        if (confirm('Bu ürünü ve ilişkili tüm hareket kayıtlarını silmek istediğinize emin misiniz?')) {
            const res = await API.delete(`/api/products/${delId}`);
            if (!res.success) {
                alert(res.message || 'Ürün silinemedi.');
                return;
            }
            await Panel.load();
        }
    }
});

// ---------- Barkod Etiketi Oluşturucu Modalı ----------
function showBarcodeTagModal(p) {
    const container = $('#printableTagContainer');
    if (!container) return;

    const barcode = p.barcode || p.sku;
    container.innerHTML = `
        <div style="border-bottom: 2px dashed #334155; padding-bottom: 0.5rem; margin-bottom: 0.5rem;">
            <span style="font-size: 0.8rem; color: #64748b; font-weight: 700; text-transform: uppercase;">Hacim360 Lojistik & Depo Etiketi</span>
            <h3 style="margin: 0.25rem 0; font-size: 1.1rem; color: #0f172a;">${escapeHTML(p.name)}</h3>
            <span style="font-size: 0.85rem; color: #4338ca; font-weight: 700;">Konum: ${escapeHTML(p.warehouse)} (${escapeHTML(p.shelf_location || 'A-01')})</span>
        </div>
        <div class="barcode-svg-box">
            <div style="display:flex; align-items:flex-end; justify-content:center; gap:2px; height:50px; background:#fff; padding:5px 15px; border-radius:4px;">
                ${barcode.split('').map((char, idx) => {
                    const h = 35 + (char.charCodeAt(0) % 15);
                    const w = (idx % 2 === 0) ? '3px' : '2px';
                    return `<span style="display:inline-block; width:${w}; height:${h}px; background:#000;"></span>`;
                }).join('')}
            </div>
            <code style="font-size: 1.05rem; letter-spacing: 2px; font-weight: 800; color: #000; margin-top: 0.35rem; display:block;">
                ${escapeHTML(barcode)}
            </code>
            <small style="color: #64748b; font-weight: 600;">SKU: ${escapeHTML(p.sku)} | Fiyat: ${fmtMoney(p.price)}</small>
        </div>
    `;
    openModal('barcodePrintModal');
}

// ---------- 3. Barkod & QR Terminali Mantığı ----------
$('#btnSoundToggle')?.addEventListener('click', function() {
    SoundFX.enabled = !SoundFX.enabled;
    this.textContent = SoundFX.enabled ? '🔊 Bip Sesi: Açık' : '🔇 Bip Sesi: Kapalı';
});

$('#btnRandomBarcode')?.addEventListener('click', () => {
    if (Panel.products.length === 0) return;
    const randomProduct = Panel.products[Math.floor(Math.random() * Panel.products.length)];
    $('#terminalInput').value = randomProduct.barcode || randomProduct.sku;
});

$('#btnQuickScan')?.addEventListener('click', () => {
    switchModule('barkod');
    $('#terminalInput')?.focus();
});

$('#barcodeTerminalForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = $('#terminalInput').value.trim();
    const action = document.querySelector('input[name="termAction"]:checked')?.value || 'in';
    const qty = parseInt($('#termQty').value) || 1;
    const user = AuthManager.getCurrentUser();

    if (!code) return;

    const res = await API.post('/api/products/quick-scan', {
        code,
        action,
        qty,
        userName: user ? user.name : 'Terminal Operatörü'
    });

    const resultBox = $('#scannedProductResult');

    if (!res.success) {
        SoundFX.playBeep(false);
        if (resultBox) {
            resultBox.innerHTML = `
                <div class="scanned-result-card" style="border-color:var(--danger); background:var(--danger-light);">
                    <h3 style="color:var(--danger); margin:0 0 0.5rem;">⚠️ İşlem Başarısız</h3>
                    <p style="margin:0; color:#991b1b;">${escapeHTML(res.message)}</p>
                </div>
            `;
        }
        return;
    }

    SoundFX.playBeep(true);
    const p = res.product;

    if (resultBox && p) {
        resultBox.innerHTML = `
            <div class="scanned-result-card">
                <div class="scanned-header">
                    <span class="badge in">✅ Başarıyla İşlendi</span>
                    <small style="color:var(--gray); font-weight:600;">${new Date().toLocaleTimeString('tr-TR')}</small>
                </div>
                <h3 class="scanned-title">${escapeHTML(p.name)}</h3>
                <code style="color:#4338ca; font-weight:700;">SKU: ${escapeHTML(p.sku)} | Barkod: ${escapeHTML(p.barcode || '—')}</code>

                <div class="scanned-grid">
                    <div class="scanned-item">
                        <span class="scanned-item-label">Güncel Stok Adedi</span>
                        <span class="scanned-item-val" style="color:#059669; font-size:1.3rem;">${fmtNum(p.stock)} Adet</span>
                    </div>
                    <div class="scanned-item">
                        <span class="scanned-item-label">Depo & Raf Konumu</span>
                        <span class="scanned-item-val">${escapeHTML(p.warehouse)} (${escapeHTML(p.shelf_location || 'A-01')})</span>
                    </div>
                </div>

                <div style="display:flex; gap:0.5rem; margin-top:1rem;">
                    <button class="btn btn-outline btn-sm btn-block" onclick="Panel.fillTerminalBarcode('${p.barcode || p.sku}', 'in')">+1 Hızlı Giriş</button>
                    <button class="btn btn-outline btn-sm btn-block" onclick="Panel.fillTerminalBarcode('${p.barcode || p.sku}', 'out')">-1 Hızlı Çıkış</button>
                </div>
            </div>
        `;
    }

    $('#terminalInput').value = '';
    $('#terminalInput').focus();
    await Panel.load();
});

Panel.fillTerminalBarcode = function(code, action) {
    $('#terminalInput').value = code;
    const radio = document.querySelector(`input[name="termAction"][value="${action}"]`);
    if (radio) radio.checked = true;
    $('#barcodeTerminalForm').requestSubmit();
};

// ---------- 4. Stok Hareketleri Modalı ----------
$('#btnNewMovement')?.addEventListener('click', () => openModal('movementModal'));
$('#btnQuickAddMovement')?.addEventListener('click', () => openModal('movementModal'));

$('#movementForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = AuthManager.getCurrentUser();
    const productId = $('#mProduct').value;
    const type = document.querySelector('input[name="mType"]:checked')?.value || 'in';
    const qty = parseInt($('#mQuantity').value) || 0;
    const refNo = $('#mRef').value.trim();
    const note = $('#mNote').value.trim();

    if (!productId || qty < 1) return;

    const res = await API.post('/api/movements', {
        productId,
        type,
        qty,
        referenceNo: refNo,
        note,
        userName: user ? user.name : 'Operatör'
    });

    if (!res.success) {
        alert(res.message || 'Stok hareketi eklenirken hata oluştu.');
        return;
    }

    closeModal('movementModal');
    $('#movementForm').reset();
    await Panel.load();
    SoundFX.playBeep(true);
});

// ---------- 5. Sevkiyat & Kargo Takibi ----------
$('#btnNewShipment')?.addEventListener('click', () => openModal('shipmentModal'));
$('#btnQuickAddShipment')?.addEventListener('click', () => openModal('shipmentModal'));

$('#shipmentForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = AuthManager.getCurrentUser();
    const productId = $('#sProduct').value;
    const qty = parseInt($('#sQuantity').value) || 0;
    const carrier = $('#sCarrier').value;
    const destination = $('#sDestination').value.trim();
    const notes = $('#sNotes').value.trim();

    if (!productId || qty < 1 || !destination) return;

    const res = await API.post('/api/shipments', {
        productId,
        qty,
        carrier,
        destination,
        notes,
        userName: user ? user.name : 'Lojistik Sorumlusu'
    });

    if (!res.success) {
        alert(res.message || 'Sevkiyat oluşturulurken hata oluştu.');
        return;
    }

    closeModal('shipmentModal');
    $('#shipmentForm').reset();
    await Panel.load();
    SoundFX.playBeep(true);
    alert(`🚚 Sevkiyat başarıyla oluşturuldu!\nKargo Takip No: ${res.trackingNo}`);
});

// Kargo Aşaması İlerlet & İrsaliye Gör
$('#shipmentsBody')?.addEventListener('click', async (e) => {
    const advId = e.target.closest('[data-advance-ship]')?.dataset.advanceShip;
    const recId = e.target.closest('[data-view-receipt]')?.dataset.viewReceipt;

    if (advId) {
        const res = await API.put(`/api/shipments/${advId}/step`);
        if (res.success) {
            await Panel.load();
            SoundFX.playBeep(true);
        } else {
            alert(res.message || 'Aşama güncellenemedi.');
        }
    }

    if (recId) {
        const s = Panel.shipments.find(x => String(x.id) === String(recId));
        if (s) showDispatchReceiptModal(s);
    }
});

function showDispatchReceiptModal(s) {
    const container = $('#dispatchReceiptContainer');
    if (!container) return;

    const p = Panel.getProduct(s.productId);
    const pName = s.productName || (p ? p.name : 'Depo Ürünü');
    const pSku = s.productSku || (p ? p.sku : 'H360-00');
    const price = s.unitPrice || (p ? p.price : 0);

    container.innerHTML = `
        <div class="dispatch-receipt-header">
            <div>
                <h2 style="margin:0; font-size:1.3rem; color:#4f46e5;">📦 Hacim360 Lojistik</h2>
                <small style="color:#64748b;">Resmi Sevk İrsaliyesi & Taşıma Belgesi</small>
            </div>
            <div style="text-align:right;">
                <span style="font-weight:700; font-size:0.95rem; display:block;">Takip No: ${escapeHTML(s.tracking_no)}</span>
                <small style="color:#64748b;">Tarih: ${fmtDate(s.date)}</small>
            </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem; background:#f8fafc; padding:0.75rem 1rem; border-radius:6px;">
            <div>
                <strong style="display:block; font-size:0.75rem; color:#64748b; text-transform:uppercase;">Çıkış Deposu (Gönderici)</strong>
                <p style="margin:0.2rem 0; font-weight:600;">Hacim360 Ana Dağıtım Merkezi</p>
                <small style="color:#64748b;">Kadıköy, İstanbul | Tel: +90 (212) 555 00 00</small>
            </div>
            <div>
                <strong style="display:block; font-size:0.75rem; color:#64748b; text-transform:uppercase;">Varış Adresi (Alıcı)</strong>
                <p style="margin:0.2rem 0; font-weight:600;">📍 ${escapeHTML(s.destination)}</p>
                <small style="color:#64748b;">Taşıyıcı: ${escapeHTML(s.carrier)}</small>
            </div>
        </div>

        <table class="panel-table" style="margin-bottom:1rem;">
            <thead>
                <tr><th>Ürün</th><th>SKU</th><th>Miktar</th><th>Birim Fiyat</th><th>Toplam</th></tr>
            </thead>
            <tbody>
                <tr>
                    <td><strong>${escapeHTML(pName)}</strong></td>
                    <td><code>${escapeHTML(pSku)}</code></td>
                    <td><strong>${fmtNum(s.qty)} Adet</strong></td>
                    <td>${fmtMoney(price)}</td>
                    <td><strong>${fmtMoney(s.qty * price)}</strong></td>
                </tr>
            </tbody>
        </table>

        <div style="border-top:1px dashed #cbd5e1; padding-top:0.75rem; display:flex; justify-content:space-between; font-size:0.8rem; color:#64748b;">
            <span>Teslim Eden (Depo Görevlisi): ____________</span>
            <span>Teslim Alan (Kurye / Alıcı): ____________</span>
        </div>
    `;
    openModal('dispatchNoteModal');
}

// ---------- 6. Rapor Yazdırma ----------
$('#btnPrintReport')?.addEventListener('click', () => {
    window.print();
});

// ---------- 7. Ekip & Rol Yönetimi ----------
$('#btnNewUser')?.addEventListener('click', () => {
    $('#userForm').reset();
    $('#uId').value = '';
    $('#userModalTitle').textContent = '👥 Yeni Ekip Üyesi Ekle';
    $('#uPasswordLabel').textContent = 'Geçici Şifre *';
    $('#uPassword').value = '123456';
    $('#uPassword').required = true;
    $('#btnUserSubmit').textContent = 'Personeli Ekle';
    openModal('userModal');
});

$('#userForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('#uId').value;
    const name = $('#uName').value.trim();
    const email = $('#uEmail').value.trim();
    const role = $('#uRole').value;
    const password = $('#uPassword').value.trim();

    let res;
    if (id) {
        // Düzenleme (PUT)
        res = await API.put(`/api/users/${id}`, { name, email, role, password });
    } else {
        // Yeni Ekleme (POST)
        res = await API.post('/api/users', { name, email, role, password: password || '123456' });
    }

    if (!res.success) {
        alert(res.message || 'İşlem başarısız.');
        return;
    }

    closeModal('userModal');
    $('#userForm').reset();
    await Panel.load();
    SoundFX.playBeep(true);
    alert(res.message || 'Personel işlemi başarıyla tamamlandı.');
});

$('#usersBody')?.addEventListener('change', async (e) => {
    if (e.target.classList.contains('user-role-select')) {
        const uid = e.target.dataset.userId;
        const role = e.target.value;
        const res = await API.put(`/api/users/${uid}/role`, { role });
        if (res.success) {
            await Panel.load();
            SoundFX.playBeep(true);
        }
    }
});

$('#usersBody')?.addEventListener('click', async (e) => {
    // 1. Düzenle Butonu
    const editBtn = e.target.closest('[data-edit-user]');
    if (editBtn) {
        const uid = editBtn.dataset.editUser;
        const user = Panel.users.find(u => String(u.id) === String(uid));
        if (!user) return;

        $('#uId').value = user.id;
        $('#uName').value = user.name;
        $('#uEmail').value = user.email;
        $('#uRole').value = user.role;
        $('#uPassword').value = '';
        $('#uPassword').required = false;
        $('#uPasswordLabel').textContent = 'Yeni Şifre (Değiştirmek istemiyorsanız boş bırakın)';
        $('#userModalTitle').textContent = `✏️ Personel Düzenle: ${user.name}`;
        $('#btnUserSubmit').textContent = 'Değişiklikleri Kaydet';
        openModal('userModal');
        return;
    }

    // 2. Sil Butonu
    const delBtn = e.target.closest('[data-del-user]');
    if (delBtn) {
        const delId = delBtn.dataset.delUser;
        const currentUser = AuthManager.getCurrentUser();
        if (currentUser && String(currentUser.id) === String(delId)) {
            alert('⚠️ Kendi hesabınızı silemezsiniz!');
            return;
        }

        if (confirm('Bu personeli sistemden çıkarmak istediğinize emin misiniz?')) {
            const res = await API.delete(`/api/users/${delId}`);
            if (res.success) {
                await Panel.load();
                SoundFX.playBeep(true);
                alert('Personel başarıyla silindi.');
            } else {
                alert(res.message || 'Silme işlemi başarısız.');
            }
        }
    }
});

// ---------- 8. Pazaryeri Sipariş Simülatörü ----------
async function triggerOrderSimulation() {
    const res = await API.post('/api/integrations/simulate-order');
    if (!res.success) {
        alert(res.message || 'Simülasyon gerçekleştirilemedi.');
        return;
    }

    SoundFX.playBeep(true);
    const ord = res.order;

    alert(`🎉 CANLI PAZARYERİ SİPARİŞİ DÜŞTÜ!\n\n` +
          `🛒 Platform: ${ord.platform}\n` +
          `📦 Sipariş No: ${ord.orderNo}\n` +
          `🏷️ Ürün: ${ord.productName} (${ord.qty} Adet)\n` +
          `💰 Tutar: ${fmtMoney(ord.totalPrice)}\n` +
          `📍 Teslimat: ${ord.destination} (${ord.carrier})\n` +
          `🚚 Kargo Takip: ${ord.trackingNo}\n\n` +
          `✅ Depodan stok otomatik eksiltildi ve sevkiyat kaydı açıldı!`);

    await Panel.load();
}

$('#btnSimulateOrder')?.addEventListener('click', triggerOrderSimulation);
$('#btnSimulateOrderModule')?.addEventListener('click', triggerOrderSimulation);

$('#integrationsGrid')?.addEventListener('click', async (e) => {
    const toggleId = e.target.closest('[data-toggle-int]')?.dataset.toggleInt;
    if (toggleId) {
        const res = await API.put(`/api/integrations/${toggleId}/toggle`);
        if (res.success) await Panel.load();
    }
});

// ---------- Excel / CSV Dışa ve İçe Aktarma ----------
$('#btnExportCsv')?.addEventListener('click', () => {
    window.location.href = '/api/products/export';
});

$('#btnOpenImportModal')?.addEventListener('click', () => {
    const input = $('#csvFileInput');
    if (input) input.value = '';
    const preview = $('#importPreview');
    if (preview) preview.innerHTML = '';
    const btn = $('#btnConfirmImport');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '🚀 Ürünleri Depoya Yükle';
    }
    parsedImportData = [];
    openModal('importModal');
});

let parsedImportData = [];

// Gelişmiş CSV Satır Ayırıcı (Tırnak içindeki noktalı virgülleri korur)
function parseCSVLine(line, delimiter) {
    const values = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === delimiter && !inQuotes) {
            values.push(current.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
            current = '';
        } else {
            current += char;
        }
    }
    values.push(current.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
    return values;
}

// Dosya işleme ve Önizleme Fonksiyonu
function processImportFile(file) {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(evt) {
        let text = evt.target.result || '';
        // UTF-8 BOM Temizle
        text = text.replace(/^\uFEFF/, '').trim();

        try {
            parsedImportData = [];

            if (file.name.endsWith('.json') || text.startsWith('[') || text.startsWith('{')) {
                const parsed = JSON.parse(text);
                parsedImportData = Array.isArray(parsed) ? parsed : [parsed];
            } else {
                // CSV Ayrıştırma
                const rawLines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
                if (rawLines.length < 2) {
                    throw new Error('Dosyada en az 1 başlık ve 1 ürün satırı bulunmalıdır.');
                }

                // Ayırıcı Tespiti (;, ,, \t)
                const firstLine = rawLines[0];
                let delimiter = ';';
                if ((firstLine.match(/,/g) || []).length > (firstLine.match(/;/g) || []).length) {
                    delimiter = ',';
                } else if (firstLine.includes('\t')) {
                    delimiter = '\t';
                }

                const rawHeaders = parseCSVLine(firstLine, delimiter);
                
                // Başlık Eşleme Haritası
                const headerMap = {};
                rawHeaders.forEach((h, idx) => {
                    const norm = h.toLowerCase().replace(/[^a-z0-9ğüşıöç]/g, '');
                    if (['urunadi', 'urun', 'name', 'productname', 'ad'].includes(norm)) headerMap['name'] = idx;
                    else if (['sku', 'stokkodu', 'stokkod', 'kod', 'itemcode'].includes(norm)) headerMap['sku'] = idx;
                    else if (['barkod', 'barcode', 'barkodno', 'ean'].includes(norm)) headerMap['barcode'] = idx;
                    else if (['kategori', 'category', 'tur', 'grup'].includes(norm)) headerMap['category'] = idx;
                    else if (['depo', 'warehouse', 'depoadi', 'location'].includes(norm)) headerMap['warehouse'] = idx;
                    else if (['rafkonumu', 'raf', 'shelflocation', 'shelf'].includes(norm)) headerMap['shelf_location'] = idx;
                    else if (['stok', 'stock', 'adet', 'miktar', 'qty', 'quantity'].includes(norm)) headerMap['stock'] = idx;
                    else if (['kritikseviye', 'kritik', 'minstok', 'critical'].includes(norm)) headerMap['critical'] = idx;
                    else if (['fiyat', 'fiyattl', 'price', 'birimfiyat', 'tutar'].includes(norm)) headerMap['price'] = idx;
                });

                for (let i = 1; i < rawLines.length; i++) {
                    const cols = parseCSVLine(rawLines[i], delimiter);
                    if (cols.length === 0 || cols.every(c => !c)) continue;

                    const item = {};
                    
                    // Haritalanmış anahtarları oku
                    if (headerMap['name'] !== undefined) item.name = cols[headerMap['name']];
                    else item.name = cols[0] || '';

                    if (headerMap['sku'] !== undefined) item.sku = cols[headerMap['sku']];
                    else item.sku = cols[1] || `H360-${1000 + i}`;

                    if (headerMap['barcode'] !== undefined) item.barcode = cols[headerMap['barcode']];
                    else item.barcode = cols[2] || '';

                    if (headerMap['category'] !== undefined) item.category = cols[headerMap['category']];
                    else item.category = cols[3] || 'Genel';

                    if (headerMap['warehouse'] !== undefined) item.warehouse = cols[headerMap['warehouse']];
                    else item.warehouse = cols[4] || 'Hacim360 Ana Depo (Kadıköy)';

                    if (headerMap['shelf_location'] !== undefined) item.shelf_location = cols[headerMap['shelf_location']];
                    else item.shelf_location = cols[5] || 'A-01-01';

                    if (headerMap['stock'] !== undefined) item.stock = cols[headerMap['stock']];
                    else item.stock = cols[6] || 0;

                    if (headerMap['critical'] !== undefined) item.critical = cols[headerMap['critical']];
                    else item.critical = cols[7] || 10;

                    if (headerMap['price'] !== undefined) item.price = cols[headerMap['price']];
                    else item.price = cols[8] || 0.0;

                    if (item.name && item.sku) {
                        parsedImportData.push(item);
                    }
                }
            }

            if (parsedImportData.length === 0) {
                throw new Error('Geçerli ürün verisi bulunamadı. Lütfen dosyadaki "Ürün Adı" ve "SKU" alanlarını kontrol edin.');
            }

            // Canlı Önizleme Tablosu Oluştur
            const previewRows = parsedImportData.slice(0, 4).map(p => `
                <tr>
                    <td><strong>${escapeHTML(p.name)}</strong></td>
                    <td><code>${escapeHTML(p.sku)}</code></td>
                    <td>${escapeHTML(p.category || 'Genel')}</td>
                    <td><span class="badge in">${escapeHTML(String(p.stock))} Adet</span></td>
                    <td><strong>${escapeHTML(String(p.price))} ₺</strong></td>
                </tr>
            `).join('');

            $('#importPreview').innerHTML = `
                <div style="background:#f0fdf4; border:1px solid #bbf7d0; padding:0.75rem 1rem; border-radius:8px; margin-top:1rem;">
                    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:0.5rem;">
                        <strong style="color:#166534; font-size:0.9rem;">✅ ${file.name} başarıyla çözümlendi!</strong>
                        <span class="badge ok">${parsedImportData.length} Ürün Hazır</span>
                    </div>
                    <div style="max-height:160px; overflow-y:auto; border:1px solid #e2e8f0; border-radius:6px; background:#fff;">
                        <table class="panel-table" style="font-size:0.8rem;">
                            <thead>
                                <tr><th>Ürün Adı</th><th>SKU</th><th>Kategori</th><th>Stok</th><th>Fiyat</th></tr>
                            </thead>
                            <tbody>${previewRows}</tbody>
                        </table>
                    </div>
                    ${parsedImportData.length > 4 ? `<small style="display:block; text-align:right; color:#64748b; margin-top:0.35rem;">...ve ${parsedImportData.length - 4} ürün daha</small>` : ''}
                </div>
            `;

            $('#btnConfirmImport').disabled = false;
            SoundFX.playBeep(true);
        } catch (err) {
            $('#importPreview').innerHTML = `
                <div style="background:#fef2f2; border:1px solid #fecaca; color:#991b1b; padding:0.75rem 1rem; border-radius:8px; margin-top:1rem; font-size:0.85rem;">
                    <strong>❌ Hata:</strong> ${escapeHTML(err.message)}
                </div>
            `;
            $('#btnConfirmImport').disabled = true;
        }
    };
    reader.readAsText(file, 'utf-8');
}

// Dosya Girişi Change Listener
$('#csvFileInput')?.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) processImportFile(file);
});

// Dropzone Sürükle-Bırak Olayları
const dropzone = $('#csvDropzone');
if (dropzone) {
    ['dragenter', 'dragover'].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.style.borderColor = '#4f46e5';
            dropzone.style.background = '#eef2ff';
        });
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.style.borderColor = '#cbd5e1';
            dropzone.style.background = '#f8fafc';
        });
    });

    dropzone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const file = dt.files[0];
        if (file) {
            const input = $('#csvFileInput');
            if (input) input.files = dt.files;
            processImportFile(file);
        }
    });
}

// İçe Aktarmayı Onayla ve Sunucuya Gönder
$('#btnConfirmImport')?.addEventListener('click', async () => {
    if (parsedImportData.length === 0) return;
    const user = AuthManager.getCurrentUser();
    const btn = $('#btnConfirmImport');

    btn.disabled = true;
    btn.innerHTML = '⏳ Yükleniyor...';

    try {
        const res = await API.post('/api/products/import', {
            items: parsedImportData,
            userName: user ? user.name : 'Yönetici'
        });

        if (!res.success) {
            alert(res.message || 'Yükleme başarısız.');
            btn.disabled = false;
            btn.innerHTML = '🚀 Ürünleri Depoya Yükle';
            return;
        }

        closeModal('importModal');
        await Panel.load();
        SoundFX.playBeep(true);
        alert(res.message);
    } catch (err) {
        alert('Sunucu iletişim hatası: ' + err.message);
    } finally {
        btn.disabled = false;
        btn.innerHTML = '🚀 Ürünleri Depoya Yükle';
    }
});

// ---------- Kullanıcı Bilgisi ve Başlatma ----------
function initPanelUser() {
    let user = AuthManager.getCurrentUser();
    if (!user) {
        user = {
            id: 1,
            name: 'Ali Yılmaz',
            email: 'admin@hacim360.com',
            role: 'Yönetici',
            loginAt: new Date().toISOString()
        };
        AuthManager.setSession(user, true);
    }

    const initials = (user.name || 'U').split(' ').filter(Boolean).map(w => w[0]).join('').substring(0, 2).toUpperCase();

    const sbAv = $('#sidebarAvatar');
    const sbUn = $('#sidebarUserName');
    const sbUr = $('#sidebarUserRole');
    const tbAv = $('#topbarAvatar');
    const tbUn = $('#topbarUserName');

    if (sbAv) sbAv.textContent = initials;
    if (sbUn) sbUn.textContent = user.name;
    if (sbUr) sbUr.textContent = user.role || 'Yönetici';
    if (tbAv) tbAv.textContent = initials;
    if (tbUn) tbUn.textContent = user.name;

    $('#sidebarLogout')?.addEventListener('click', () => {
        AuthManager.logout();
        window.location.href = 'giris.html';
    });

    const tbDate = $('#topbarDate');
    if (tbDate) {
        tbDate.textContent = new Date().toLocaleDateString('tr-TR', {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
        });
    }
}

// Mobil Menü
$('#panelBurger')?.addEventListener('click', () => {
    $('#sidebar')?.classList.add('open');
    $('#sidebarOverlay')?.classList.add('show');
});
$('#sidebarOverlay')?.addEventListener('click', () => {
    $('#sidebar')?.classList.remove('open');
    $('#sidebarOverlay')?.classList.remove('show');
});

// Başlat
initPanelUser();
Panel.load();