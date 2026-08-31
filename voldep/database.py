"""
Hacim360 - SQLite Veritabanı Modülü
Yeni Nesil Akıllı Depo & Hacim Yönetim Ekosistemi
"""

import sqlite3
import os
import time
import random
from werkzeug.security import generate_password_hash

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voldep.db')

def get_db_connection():
    """SQLite veritabanı bağlantısı açar ve satırları dict gibi erişilebilir yapar."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def log_action(cursor, user_name, action, target, details=""):
    """Sistem denetim günlüğüne (audit log) yeni kayıt ekler."""
    now_ms = int(time.time() * 1000)
    cursor.execute("""
        INSERT INTO audit_logs (user_name, action, target, details, date)
        VALUES (?, ?, ?, ?, ?)
    """, (user_name, action, target, details, now_ms))

def init_db():
    """Tabloları oluşturur ve gerekli ise başlangıç demo verilerini yükler."""
    with get_db_connection() as conn:
        cursor = conn.cursor()
        
        # 1. Kullanıcılar ve Ekip Tablosu
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'Operatör',
                avatar_color TEXT DEFAULT '#4f46e5',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_login TIMESTAMP
            );
        """)
        
        # 2. Ürünler ve Envanter Tablosu
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                sku TEXT UNIQUE NOT NULL,
                barcode TEXT UNIQUE,
                category TEXT NOT NULL,
                warehouse TEXT NOT NULL DEFAULT 'Hacim360 Ana Depo (Kadıköy)',
                shelf_location TEXT DEFAULT 'A-01-01',
                stock INTEGER NOT NULL DEFAULT 0,
                critical INTEGER NOT NULL DEFAULT 10,
                price REAL NOT NULL DEFAULT 0.0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)
        
        # 3. Stok Hareketleri Tablosu
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS movements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_id INTEGER NOT NULL,
                type TEXT NOT NULL CHECK(type IN ('in', 'out', 'transfer', 'return')),
                qty INTEGER NOT NULL,
                note TEXT,
                reference_no TEXT,
                user_name TEXT DEFAULT 'Hacim360 Sistemi',
                date INTEGER NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
            );
        """)
        
        # 4. Sevkiyat ve Kargo Takip Tablosu
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS shipments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_id INTEGER NOT NULL,
                qty INTEGER NOT NULL,
                destination TEXT NOT NULL,
                carrier TEXT NOT NULL DEFAULT 'Yurtiçi Kargo',
                tracking_no TEXT UNIQUE,
                status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'in_transit', 'out_for_delivery', 'delivered')),
                step INTEGER NOT NULL DEFAULT 1 CHECK(step BETWEEN 1 AND 4),
                notes TEXT,
                date INTEGER NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
            );
        """)
        
        # 5. Sistem Denetim Günlüğü (Audit Logs)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_name TEXT NOT NULL,
                action TEXT NOT NULL,
                target TEXT NOT NULL,
                details TEXT,
                date INTEGER NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)
        
        # 6. Pazaryeri & E-Ticaret Entegrasyonları
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS integrations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                platform TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'connected' CHECK(status IN ('connected', 'disconnected')),
                api_key TEXT,
                orders_synced INTEGER DEFAULT 0,
                last_sync INTEGER
            );
        """)
        
        conn.commit()
        seed_data(conn)

def seed_data(conn):
    """Hacim360 demo verilerini veritabanına ekler."""
    cursor = conn.cursor()
    now_ms = int(time.time() * 1000)
    
    # 1. Varsayılan Kullanıcılar
    cursor.execute("SELECT COUNT(*) as count FROM users")
    if cursor.fetchone()['count'] == 0:
        users = [
            ("Ali Yılmaz", "admin@hacim360.com", generate_password_hash("123456"), "Yönetici", "#4f46e5"),
            ("Zeynep Kaya", "zeynep@hacim360.com", generate_password_hash("123456"), "Depo Müdürü", "#059669"),
            ("Burak Demir", "burak@hacim360.com", generate_password_hash("123456"), "Operatör", "#d97706"),
            ("Elif Çelik", "elif@hacim360.com", generate_password_hash("123456"), "Operatör", "#7c3aed")
        ]
        cursor.executemany("""
            INSERT INTO users (name, email, password_hash, role, avatar_color)
            VALUES (?, ?, ?, ?, ?)
        """, users)
        conn.commit()
    
    # 2. Varsayılan Ürünler
    cursor.execute("SELECT COUNT(*) as count FROM products")
    if cursor.fetchone()['count'] == 0:
        demo_products = [
            ('Koli Karton 60x40 Extra Dayanıklı', 'H360-0001', '868000100012', 'Ambalaj', 'Hacim360 Ana Depo (Kadıköy)', 'A-01-12', 240, 50, 18.5),
            ('Endüstriyel Streç Film 50cm', 'H360-0002', '868000100029', 'Ambalaj', 'Hacim360 Ana Depo (Kadıköy)', 'A-02-04', 85, 30, 65.0),
            ('Kablosuz 2D Barkod & QR Okuyucu', 'H360-0003', '868000100036', 'Elektronik', 'Gebze Lojistik Merkezi', 'E-03-01', 8, 15, 1650.0),
            ('Termal Etiket Rulosu 100x150', 'H360-0004', '868000100043', 'Ambalaj', 'Hacim360 Ana Depo (Kadıköy)', 'A-01-08', 1150, 200, 4.25),
            ('Euro Ahşap Palet 80x120 (EPAL)', 'H360-0005', '868000100050', 'Lojistik', 'Gebze Lojistik Merkezi', 'P-01-01', 42, 20, 420.0),
            ('LED Projektör 50W IP65', 'H360-0006', '868000100067', 'Elektronik', 'Esenyurt E-Ticaret Deposu', 'E-01-15', 320, 60, 185.0),
            ('Premium Pamuk T-Shirt Beyaz (M)', 'H360-0007', '868000100074', 'Tekstil', 'Esenyurt E-Ticaret Deposu', 'T-04-02', 14, 30, 149.9),
            ('Organik Fındık Paketi 500g', 'H360-0008', '868000100081', 'Gıda', 'Hacim360 Ana Depo (Kadıköy)', 'G-02-10', 480, 100, 115.0),
            ('Çift Taraflı Güçlü Koli Bandı', 'H360-0009', '868000100098', 'Ambalaj', 'Hacim360 Ana Depo (Kadıköy)', 'A-03-01', 520, 100, 24.5),
            ('Dijital Hassas Tartı 50kg', 'H360-0010', '868000100104', 'Elektronik', 'Gebze Lojistik Merkezi', 'E-02-08', 12, 10, 890.0)
        ]
        cursor.executemany("""
            INSERT INTO products (name, sku, barcode, category, warehouse, shelf_location, stock, critical, price)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, demo_products)
        conn.commit()

        # Ürün ID'lerini eşle
        cursor.execute("SELECT id, sku FROM products")
        sku_map = {row['sku']: row['id'] for row in cursor.fetchall()}
        
        # 3. Varsayılan Stok Hareketleri
        demo_movements = [
            (sku_map['H360-0001'], 'in', 100, 'Tedarikçiden gelen sevkiyat', 'IRS-2026-0041', 'Ali Yılmaz', now_ms - 86400000 * 2),
            (sku_map['H360-0003'], 'out', 12, 'Trendyol Sipariş Paketi #TY-98124', 'SIP-8841', 'Zeynep Kaya', now_ms - int(86400000 * 1.5)),
            (sku_map['H360-0004'], 'in', 500, 'Toplu hammadde girişi', 'IRS-2026-0055', 'Burak Demir', now_ms - 86400000),
            (sku_map['H360-0007'], 'out', 35, 'Hepsiburada Flaş İndirim Çıkışı', 'SIP-8890', 'Elif Çelik', now_ms - int(86400000 * 0.5)),
            (sku_map['H360-0006'], 'in', 150, 'Depo transfer kabulü', 'TRF-1029', 'Ali Yılmaz', now_ms - 3600000 * 4),
            (sku_map['H360-0008'], 'return', 5, 'Müşteri iade paketi (Ambalaj sağlam)', 'IAD-0012', 'Burak Demir', now_ms - 3600000 * 2)
        ]
        cursor.executemany("""
            INSERT INTO movements (product_id, type, qty, note, reference_no, user_name, date)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, demo_movements)
        
        # 4. Varsayılan Sevkiyatlar
        demo_shipments = [
            (sku_map['H360-0002'], 40, 'İstanbul, Kadıköy (Kozyatağı Lojistik)', 'Yurtiçi Kargo', 'YK-89240192', 'in_transit', 2, 'Öncelikli koli', now_ms - 86400000),
            (sku_map['H360-0006'], 120, 'Ankara, Çankaya (Başkent Dağıtım)', 'Aras Kargo', 'AR-44910283', 'out_for_delivery', 3, 'Kırılabilir ürün etiketi mevcut', now_ms - 43200000),
            (sku_map['H360-0001'], 60, 'İzmir, Bornova (Ege Lojistik Deposu)', 'MNG Kargo', 'MNG-77192031', 'delivered', 4, 'Alıcıya teslim edildi', now_ms - 86400000 * 3),
            (sku_map['H360-0007'], 15, 'Bursa, Nilüfer (Görükle Şube)', 'Trendyol Express', 'TEX-90124881', 'pending', 1, 'Kurye bekleniyor', now_ms - 3600000 * 3)
        ]
        cursor.executemany("""
            INSERT INTO shipments (product_id, qty, destination, carrier, tracking_no, status, step, notes, date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, demo_shipments)
        
        # 5. Varsayılan Entegrasyonlar
        demo_integrations = [
            ('trendyol', 'Trendyol Pazaryeri', 'connected', 'ty_live_api_9931849102', 142, now_ms - 1800000),
            ('hepsiburada', 'Hepsiburada Satıcı Portalı', 'connected', 'hb_live_key_5592817412', 89, now_ms - 3600000),
            ('shopify', 'Shopify E-Ticaret Mağazası', 'connected', 'sh_token_881920491029', 215, now_ms - 900000),
            ('amazon', 'Amazon Türkiye Entegrasyonu', 'disconnected', 'amz_auth_pending_8819', 0, None)
        ]
        cursor.executemany("""
            INSERT INTO integrations (platform, name, status, api_key, orders_synced, last_sync)
            VALUES (?, ?, ?, ?, ?, ?)
        """, demo_integrations)
        
        # 6. Sistem Denetim Kayıtları (Audit Logs)
        logs = [
            ("Ali Yılmaz", "Ürün Girişi", "H360-0001", "100 adet giriş yapıldı (Tedarikçi parti)", now_ms - 86400000 * 2),
            ("Zeynep Kaya", "Sevkiyat Çıkışı", "H360-0002", "40 adet Yurtiçi Kargo ile yola çıkarıldı", now_ms - 86400000),
            ("Burak Demir", "Stok Sayımı", "H360-0004", "Barkod terminali ile 500 adet doğrulandı", now_ms - 43200000),
            ("Hacim360 Bot", "Otomatik Entegrasyon", "Trendyol", "12 adet yeni sipariş senkronize edildi", now_ms - 1800000)
        ]
        cursor.executemany("""
            INSERT INTO audit_logs (user_name, action, target, details, date)
            VALUES (?, ?, ?, ?, ?)
        """, logs)
        
        conn.commit()

if __name__ == '__main__':
    import sys
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    init_db()
    print("[OK] Hacim360 veritabanı başarıyla oluşturuldu/güncellendi:", DB_PATH)
