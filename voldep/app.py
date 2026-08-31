"""
Hacim360 - Yeni Nesil Akıllı Depo & Hacim Yönetim Ekosistemi
Python Flask REST API ve Statik Sunucu
"""

import sys
import os
import time
import json
import csv
import io
import random

try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

from flask import Flask, request, jsonify, send_from_directory, send_file, Response
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from database import get_db_connection, init_db, log_action

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

app = Flask(__name__, static_folder=BASE_DIR, static_url_path='')
CORS(app)

# Veritabanını hazırla
init_db()

# ==========================================
# STATİK DOSYA VE SAYFA SUNUCUSU
# ==========================================

@app.route('/')
def index():
    return send_file(os.path.join(BASE_DIR, 'index.html'))

@app.route('/<path:filename>')
def serve_static(filename):
    file_path = os.path.join(BASE_DIR, filename)
    if os.path.exists(file_path) and os.path.isfile(file_path):
        return send_from_directory(BASE_DIR, filename)
    return jsonify({"error": "Dosya bulunamadı"}), 404

@app.after_request
def add_no_cache_headers(response):
    response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    return response

# ==========================================
# API: KİMLİK DOĞRULAMA & KULLANICI YÖNETİMİ
# ==========================================

@app.route('/api/auth/register', methods=['POST'])
def api_register():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not name or len(name) < 3:
        return jsonify({"success": False, "message": "Ad Soyad en az 3 karakter olmalıdır."}), 400
    if not email or '@' not in email:
        return jsonify({"success": False, "message": "Geçerli bir e-posta adresi giriniz."}), 400
    if not password or len(password) < 6:
        return jsonify({"success": False, "message": "Şifre en az 6 karakter olmalıdır."}), 400

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM users WHERE email = ?", (email,))
        if cursor.fetchone():
            return jsonify({"success": False, "message": "Bu e-posta adresi zaten kayıtlı!"}), 400

        colors = ['#4f46e5', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0284c7']
        avatar_color = random.choice(colors)
        pass_hash = generate_password_hash(password)

        cursor.execute("""
            INSERT INTO users (name, email, password_hash, role, avatar_color)
            VALUES (?, ?, ?, 'Yönetici', ?)
        """, (name, email, pass_hash, avatar_color))
        user_id = cursor.lastrowid

        log_action(cursor, name, "Kullanıcı Kaydı", email, "Hacim360 hesabı oluşturuldu")
        conn.commit()

        user = {
            "id": user_id,
            "name": name,
            "email": email,
            "role": "Yönetici",
            "avatar_color": avatar_color,
            "loginAt": time.strftime('%Y-%m-%dT%H:%M:%SZ')
        }
        return jsonify({"success": True, "message": "Kayıt başarılı!", "user": user}), 201
    finally:
        conn.close()

@app.route('/api/auth/login', methods=['POST'])
def api_login():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not email or not password:
        return jsonify({"success": False, "message": "Lütfen e-posta ve şifrenizi giriniz."}), 400

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id, name, email, role, avatar_color, password_hash FROM users WHERE email = ?", (email,))
        user_row = cursor.fetchone()

        if not user_row or not check_password_hash(user_row['password_hash'], password):
            return jsonify({"success": False, "message": "E-posta veya şifre hatalı!"}), 401

        cursor.execute("UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?", (user_row['id'],))
        log_action(cursor, user_row['name'], "Kullanıcı Girişi", user_row['email'], "Hacim360 sistemine giriş yapıldı")
        conn.commit()

        user = {
            "id": user_row['id'],
            "name": user_row['name'],
            "email": user_row['email'],
            "role": user_row['role'],
            "avatar_color": user_row['avatar_color'],
            "loginAt": time.strftime('%Y-%m-%dT%H:%M:%SZ')
        }
        return jsonify({"success": True, "message": "Giriş başarılı!", "user": user})
    finally:
        conn.close()

@app.route('/api/users', methods=['GET'])
def get_users():
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id, name, email, role, avatar_color, created_at, last_login FROM users ORDER BY id ASC")
        return jsonify([dict(r) for r in cursor.fetchall()])
    finally:
        conn.close()

@app.route('/api/users', methods=['POST'])
def create_user():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '123456')
    role = data.get('role', 'Operatör')

    if not name or not email:
        return jsonify({"success": False, "message": "Ad ve E-posta zorunludur."}), 400

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM users WHERE email = ?", (email,))
        if cursor.fetchone():
            return jsonify({"success": False, "message": "Bu e-posta adresi zaten kullanılıyor."}), 400

        colors = ['#4f46e5', '#059669', '#d97706', '#7c3aed', '#0891b2']
        color = random.choice(colors)
        pass_hash = generate_password_hash(password)

        cursor.execute("""
            INSERT INTO users (name, email, password_hash, role, avatar_color)
            VALUES (?, ?, ?, ?, ?)
        """, (name, email, pass_hash, role, color))
        uid = cursor.lastrowid
        log_action(cursor, "Yönetici", "Personel Eklendi", name, f"Rol: {role}, E-posta: {email}")
        conn.commit()

        cursor.execute("SELECT id, name, email, role, avatar_color, created_at FROM users WHERE id = ?", (uid,))
        return jsonify({"success": True, "user": dict(cursor.fetchone())}), 201
    finally:
        conn.close()

@app.route('/api/users/<int:user_id>', methods=['PUT'])
def update_user(user_id):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    role = data.get('role', 'Operatör')
    password = data.get('password', '').strip()

    if not name or not email:
        return jsonify({"success": False, "message": "Ad ve E-posta zorunludur."}), 400

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM users WHERE email = ? AND id != ?", (email, user_id))
        if cursor.fetchone():
            return jsonify({"success": False, "message": "Bu e-posta adresi başka bir personele ait!"}), 400

        if password:
            pass_hash = generate_password_hash(password)
            cursor.execute("""
                UPDATE users
                SET name = ?, email = ?, role = ?, password_hash = ?
                WHERE id = ?
            """, (name, email, role, pass_hash, user_id))
        else:
            cursor.execute("""
                UPDATE users
                SET name = ?, email = ?, role = ?
                WHERE id = ?
            """, (name, email, role, user_id))

        log_action(cursor, "Yönetici", "Personel Bilgileri Güncellendi", name, f"Rol: {role}, E-posta: {email}")
        conn.commit()

        cursor.execute("SELECT id, name, email, role, avatar_color, created_at FROM users WHERE id = ?", (user_id,))
        row = cursor.fetchone()
        if not row:
            return jsonify({"success": False, "message": "Kullanıcı bulunamadı."}), 404

        return jsonify({"success": True, "message": "Personel bilgileri güncellendi.", "user": dict(row)})
    finally:
        conn.close()

@app.route('/api/users/<int:user_id>/role', methods=['PUT'])
def update_user_role(user_id):
    data = request.get_json() or {}
    role = data.get('role')
    if not role:
        return jsonify({"success": False, "message": "Geçersiz rol."}), 400

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("UPDATE users SET role = ? WHERE id = ?", (role, user_id))
        log_action(cursor, "Yönetici", "Rol Güncellendi", f"User #{user_id}", f"Yeni Rol: {role}")
        conn.commit()
        return jsonify({"success": True, "message": "Kullanıcı rolü güncellendi."})
    finally:
        conn.close()

@app.route('/api/users/<int:user_id>', methods=['DELETE'])
def delete_user(user_id):
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM users WHERE id = ?", (user_id,))
        log_action(cursor, "Yönetici", "Personel Silindi", f"User #{user_id}", "")
        conn.commit()
        return jsonify({"success": True, "message": "Kullanıcı silindi."})
    finally:
        conn.close()

# ==========================================
# API: ÜRÜNLER VE ENVANTER YÖNETİMİ
# ==========================================

@app.route('/api/products', methods=['GET'])
def get_products():
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        q = request.args.get('q', '').strip()
        cat = request.args.get('category', '').strip()
        wh = request.args.get('warehouse', '').strip()

        query = "SELECT * FROM products WHERE 1=1"
        params = []

        if q:
            query += " AND (name LIKE ? OR sku LIKE ? OR barcode LIKE ? OR shelf_location LIKE ?)"
            wild = f"%{q}%"
            params.extend([wild, wild, wild, wild])
        if cat and cat != 'Tümü':
            query += " AND category = ?"
            params.append(cat)
        if wh and wh != 'Tümü':
            query += " AND warehouse = ?"
            params.append(wh)

        query += " ORDER BY id DESC"
        cursor.execute(query, params)
        rows = cursor.fetchall()
        return jsonify([dict(r) for r in rows])
    finally:
        conn.close()

@app.route('/api/products', methods=['POST'])
def create_product():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    sku = data.get('sku', '').strip().upper()
    barcode = data.get('barcode', '').strip() or f"868000{random.randint(100000, 999999)}"
    category = data.get('category', 'Diğer').strip()
    warehouse = data.get('warehouse', 'Hacim360 Ana Depo (Kadıköy)').strip()
    shelf_location = data.get('shelf_location', 'A-01-01').strip()
    stock = int(data.get('stock', 0))
    critical = int(data.get('critical', 10))
    price = float(data.get('price', 0.0))
    user_name = data.get('userName', 'Yönetici')

    if not name or not sku:
        return jsonify({"success": False, "message": "Ürün adı ve SKU zorunludur."}), 400

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM products WHERE sku = ? OR (barcode = ? AND barcode != '')", (sku, barcode))
        if cursor.fetchone():
            return jsonify({"success": False, "message": f"'{sku}' SKU veya '{barcode}' Barkod zaten mevcut!"}), 400

        cursor.execute("""
            INSERT INTO products (name, sku, barcode, category, warehouse, shelf_location, stock, critical, price)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (name, sku, barcode, category, warehouse, shelf_location, stock, critical, price))
        pid = cursor.lastrowid

        # İlk stok varsa hareket oluştur
        if stock > 0:
            now_ms = int(time.time() * 1000)
            cursor.execute("""
                INSERT INTO movements (product_id, type, qty, note, reference_no, user_name, date)
                VALUES (?, 'in', ?, 'İlk Açılış Stoğu', 'INIT-STOCK', ?, ?)
            """, (pid, stock, user_name, now_ms))

        log_action(cursor, user_name, "Yeni Ürün Eklendi", f"{name} ({sku})", f"Stok: {stock}, Raf: {shelf_location}")
        conn.commit()

        cursor.execute("SELECT * FROM products WHERE id = ?", (pid,))
        return jsonify({"success": True, "product": dict(cursor.fetchone())}), 201
    finally:
        conn.close()

@app.route('/api/products/<int:prod_id>', methods=['PUT'])
def update_product(prod_id):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    sku = data.get('sku', '').strip().upper()
    barcode = data.get('barcode', '').strip()
    category = data.get('category', 'Diğer').strip()
    warehouse = data.get('warehouse', 'Hacim360 Ana Depo (Kadıköy)').strip()
    shelf_location = data.get('shelf_location', 'A-01-01').strip()
    stock = int(data.get('stock', 0))
    critical = int(data.get('critical', 10))
    price = float(data.get('price', 0.0))
    user_name = data.get('userName', 'Yönetici')

    if not name or not sku:
        return jsonify({"success": False, "message": "Ürün adı ve SKU zorunludur."}), 400

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE products
            SET name = ?, sku = ?, barcode = ?, category = ?, warehouse = ?,
                shelf_location = ?, stock = ?, critical = ?, price = ?
            WHERE id = ?
        """, (name, sku, barcode, category, warehouse, shelf_location, stock, critical, price, prod_id))

        log_action(cursor, user_name, "Ürün Güncellendi", f"{name} ({sku})", f"Stok: {stock}, Fiyat: {price} TL")
        conn.commit()

        cursor.execute("SELECT * FROM products WHERE id = ?", (prod_id,))
        row = cursor.fetchone()
        if not row:
            return jsonify({"success": False, "message": "Ürün bulunamadı."}), 404

        return jsonify({"success": True, "product": dict(row)})
    finally:
        conn.close()

@app.route('/api/products/<int:prod_id>', methods=['DELETE'])
def delete_product(prod_id):
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT name, sku FROM products WHERE id = ?", (prod_id,))
        p = cursor.fetchone()
        cursor.execute("DELETE FROM products WHERE id = ?", (prod_id,))
        if p:
            log_action(cursor, "Yönetici", "Ürün Silindi", f"{p['name']} ({p['sku']})", "")
        conn.commit()
        return jsonify({"success": True, "message": "Ürün ve tüm ilişkili hareketler silindi."})
    finally:
        conn.close()

# ==========================================
# API: BARKOD VE QR TERMİNALİ
# ==========================================

@app.route('/api/products/barcode/<code_or_sku>', methods=['GET'])
def get_by_barcode(code_or_sku):
    code = code_or_sku.strip()
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM products WHERE barcode = ? OR sku = ? OR sku = ?", (code, code, code.upper()))
        product = cursor.fetchone()
        if not product:
            return jsonify({"success": False, "message": f"'{code}' kodlu ürün bulunamadı."}), 404
        return jsonify({"success": True, "product": dict(product)})
    finally:
        conn.close()

@app.route('/api/products/quick-scan', methods=['POST'])
def quick_scan():
    data = request.get_json() or {}
    code = data.get('code', '').strip()
    action = data.get('action', 'in') # 'in', 'out', 'check'
    qty = int(data.get('qty', 1))
    user_name = data.get('userName', 'Terminal Operatörü')

    if not code:
        return jsonify({"success": False, "message": "Barkod veya SKU giriniz."}), 400

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM products WHERE barcode = ? OR sku = ? OR sku = ?", (code, code, code.upper()))
        product = cursor.fetchone()

        if not product:
            return jsonify({"success": False, "message": f"'{code}' koduna ait ürün bulunamadı!"}), 404

        current_stock = product['stock']
        pid = product['id']

        if action == 'check':
            return jsonify({"success": True, "product": dict(product), "message": "Ürün bilgisi getirildi."})

        if action == 'out' and current_stock < qty:
            return jsonify({
                "success": False,
                "message": f"Yetersiz stok! Mevcut stok: {current_stock} adet.",
                "product": dict(product)
            }), 400

        new_stock = current_stock + qty if action == 'in' else current_stock - qty
        cursor.execute("UPDATE products SET stock = ? WHERE id = ?", (new_stock, pid))

        now_ms = int(time.time() * 1000)
        ref = f"SCAN-{random.randint(1000, 9999)}"
        cursor.execute("""
            INSERT INTO movements (product_id, type, qty, note, reference_no, user_name, date)
            VALUES (?, ?, ?, 'Hacim360 Hızlı Barkod Terminali', ?, ?, ?)
        """, (pid, action, qty, ref, user_name, now_ms))

        log_action(cursor, user_name, f"Barkod Hızlı {('Giriş' if action=='in' else 'Çıkış')}",
                   f"{product['name']} ({product['sku']})", f"Miktar: {qty} adet, Kalan: {new_stock}")
        conn.commit()

        cursor.execute("SELECT * FROM products WHERE id = ?", (pid,))
        updated_product = dict(cursor.fetchone())

        return jsonify({
            "success": True,
            "message": f"✅ {product['name']}: {'+' if action=='in' else '-'}{qty} adet işlendi. Güncel Stok: {new_stock}",
            "product": updated_product,
            "newStock": new_stock
        })
    finally:
        conn.close()

# ==========================================
# API: EXCEL / CSV İÇE VE DIŞA AKTARMA
# ==========================================

@app.route('/api/products/export', methods=['GET'])
def export_products():
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT name, sku, barcode, category, warehouse, shelf_location, stock, critical, price FROM products ORDER BY id ASC")
        rows = cursor.fetchall()

        output = io.StringIO()
        writer = csv.writer(output, delimiter=';')
        writer.writerow(['Ürün Adı', 'SKU', 'Barkod', 'Kategori', 'Depo', 'Raf Konumu', 'Stok', 'Kritik Seviye', 'Fiyat (TL)'])

        for r in rows:
            writer.writerow([r['name'], r['sku'], r['barcode'], r['category'], r['warehouse'], r['shelf_location'], r['stock'], r['critical'], r['price']])

        output.seek(0)
        return Response(
            output.getvalue().encode('utf-8-sig'),
            mimetype="text/csv",
            headers={"Content-Disposition": "attachment;filename=hacim360_urun_listesi.csv"}
        )
    finally:
        conn.close()

def safe_int(val, default=0):
    if val is None or str(val).strip() == '':
        return default
    try:
        s = str(val).replace(' ', '').replace(',', '.')
        return int(float(s))
    except Exception:
        return default

def safe_float(val, default=0.0):
    if val is None or str(val).strip() == '':
        return default
    try:
        s = str(val).replace(' ', '').replace('TL', '').replace('₺', '').strip()
        if '.' in s and ',' in s:
            s = s.replace('.', '').replace(',', '.')
        else:
            s = s.replace(',', '.')
        return float(s)
    except Exception:
        return default

@app.route('/api/products/import', methods=['POST'])
def import_products():
    data = request.get_json() or {}
    items = data.get('items', [])
    user_name = data.get('userName', 'Yönetici')

    if not items:
        return jsonify({"success": False, "message": "İçe aktarılacak ürün verisi bulunamadı."}), 400

    conn = get_db_connection()
    added_count = 0
    updated_count = 0
    try:
        cursor = conn.cursor()
        for it in items:
            name = str(it.get('name') or it.get('Ürün Adı') or it.get('\ufeffÜrün Adı') or it.get('Ürün') or '').strip()
            sku = str(it.get('sku') or it.get('SKU') or it.get('Stok Kodu') or '').strip().upper()
            if not name or not sku:
                continue

            barcode = str(it.get('barcode') or it.get('Barkod') or f"868000{random.randint(100000, 999999)}").strip()
            cat = str(it.get('category') or it.get('Kategori') or 'Genel').strip()
            wh = str(it.get('warehouse') or it.get('Depo') or 'Hacim360 Ana Depo (Kadıköy)').strip()
            shelf = str(it.get('shelf_location') or it.get('Raf Konumu') or it.get('Raf') or 'A-01-01').strip()
            stock = safe_int(it.get('stock') or it.get('Stok') or it.get('Adet'), 0)
            critical = safe_int(it.get('critical') or it.get('Kritik Seviye') or it.get('Kritik'), 10)
            price = safe_float(it.get('price') or it.get('Fiyat') or it.get('Fiyat (TL)') or it.get('Birim Fiyat'), 0.0)

            cursor.execute("SELECT id FROM products WHERE sku = ?", (sku,))
            existing = cursor.fetchone()
            if existing:
                cursor.execute("""
                    UPDATE products
                    SET name = ?, barcode = ?, category = ?, warehouse = ?, shelf_location = ?, stock = ?, critical = ?, price = ?
                    WHERE id = ?
                """, (name, barcode, cat, wh, shelf, stock, critical, price, existing['id']))
                updated_count += 1
            else:
                cursor.execute("""
                    INSERT INTO products (name, sku, barcode, category, warehouse, shelf_location, stock, critical, price)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (name, sku, barcode, cat, wh, shelf, stock, critical, price))
                added_count += 1

        log_action(cursor, user_name, "Toplu Ürün İçe Aktarımı", f"{added_count} Yeni Eklendi, {updated_count} Güncellendi", "")
        conn.commit()
        return jsonify({
            "success": True,
            "added": added_count,
            "updated": updated_count,
            "message": f"✅ Toplu yükleme tamamlandı: {added_count} yeni ürün eklendi, {updated_count} ürün güncellendi."
        })
    finally:
        conn.close()

# ==========================================
# API: STOK HAREKETLERİ & TRANSFER
# ==========================================

@app.route('/api/movements', methods=['GET'])
def get_movements():
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT m.id, m.product_id as productId, m.type, m.qty, m.note, m.reference_no,
                   m.user_name, m.date, p.name as productName, p.sku as productSku, p.warehouse
            FROM movements m
            LEFT JOIN products p ON m.product_id = p.id
            ORDER BY m.date DESC
        """)
        return jsonify([dict(r) for r in cursor.fetchall()])
    finally:
        conn.close()

@app.route('/api/movements', methods=['POST'])
def create_movement():
    data = request.get_json() or {}
    product_id = data.get('productId')
    movement_type = data.get('type', 'in') # 'in', 'out', 'transfer', 'return'
    qty = int(data.get('qty', 0))
    note = data.get('note', '').strip()
    ref_no = data.get('referenceNo', f"TRX-{random.randint(10000, 99999)}").strip()
    user_name = data.get('userName', 'Operatör')

    if not product_id or qty < 1:
        return jsonify({"success": False, "message": "Geçersiz stok hareketi verisi."}), 400

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id, name, sku, stock FROM products WHERE id = ?", (product_id,))
        product = cursor.fetchone()

        if not product:
            return jsonify({"success": False, "message": "Ürün bulunamadı."}), 404

        if movement_type in ('out', 'transfer') and product['stock'] < qty:
            return jsonify({
                "success": False,
                "message": f"Yetersiz stok! '{product['name']}' için mevcut stok: {product['stock']} adet."
            }), 400

        # Stok güncelle
        if movement_type in ('in', 'return'):
            new_stock = product['stock'] + qty
        else:
            new_stock = product['stock'] - qty

        cursor.execute("UPDATE products SET stock = ? WHERE id = ?", (new_stock, product_id))

        now_ms = int(time.time() * 1000)
        cursor.execute("""
            INSERT INTO movements (product_id, type, qty, note, reference_no, user_name, date)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (product_id, movement_type, qty, note, ref_no, user_name, now_ms))

        type_names = {'in': 'Giriş', 'out': 'Çıkış', 'transfer': 'Depolar Arası Transfer', 'return': 'Müşteri İadesi'}
        log_action(cursor, user_name, f"Stok {type_names.get(movement_type, 'Hareketi')}",
                   f"{product['name']} ({product['sku']})", f"Miktar: {qty}, Ref: {ref_no}")
        conn.commit()

        return jsonify({"success": True, "newStock": new_stock}), 201
    finally:
        conn.close()

# ==========================================
# API: SEVKİYAT & KARGO TAKİBİ
# ==========================================

@app.route('/api/shipments', methods=['GET'])
def get_shipments():
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT s.id, s.product_id as productId, s.qty, s.destination, s.carrier,
                   s.tracking_no, s.status, s.step, s.notes, s.date,
                   p.name as productName, p.sku as productSku, p.price as unitPrice
            FROM shipments s
            LEFT JOIN products p ON s.product_id = p.id
            ORDER BY s.date DESC
        """)
        return jsonify([dict(r) for r in cursor.fetchall()])
    finally:
        conn.close()

@app.route('/api/shipments', methods=['POST'])
def create_shipment():
    data = request.get_json() or {}
    product_id = data.get('productId')
    qty = int(data.get('qty', 0))
    destination = data.get('destination', '').strip()
    carrier = data.get('carrier', 'Yurtiçi Kargo')
    notes = data.get('notes', '').strip()
    user_name = data.get('userName', 'Lojistik Sorumlusu')

    if not product_id or qty < 1 or not destination:
        return jsonify({"success": False, "message": "Lütfen ürün, adet ve varış noktasını belirtin."}), 400

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id, name, sku, stock FROM products WHERE id = ?", (product_id,))
        product = cursor.fetchone()

        if not product:
            return jsonify({"success": False, "message": "Ürün bulunamadı."}), 404

        if product['stock'] < qty:
            return jsonify({
                "success": False,
                "message": f"Yetersiz stok! '{product['name']}' için mevcut stok: {product['stock']} adet."
            }), 400

        # Stok düş
        new_stock = product['stock'] - qty
        cursor.execute("UPDATE products SET stock = ? WHERE id = ?", (new_stock, product_id))

        # Kargo Takip No üret
        carrier_prefix = {'Yurtiçi Kargo': 'YK', 'Aras Kargo': 'AR', 'MNG Kargo': 'MNG', 'DHL Express': 'DHL', 'Trendyol Express': 'TEX'}
        prefix = carrier_prefix.get(carrier, 'H360')
        tracking_no = f"{prefix}-{random.randint(10000000, 99999999)}"

        now_ms = int(time.time() * 1000)
        cursor.execute("""
            INSERT INTO shipments (product_id, qty, destination, carrier, tracking_no, status, step, notes, date)
            VALUES (?, ?, ?, ?, ?, 'pending', 1, ?, ?)
        """, (product_id, qty, destination, carrier, tracking_no, notes, now_ms))

        # Stok hareketi de yaz
        cursor.execute("""
            INSERT INTO movements (product_id, type, qty, note, reference_no, user_name, date)
            VALUES (?, 'out', ?, ?, ?, ?, ?)
        """, (product_id, qty, f"Hacim360 Sevkiyat Çıkışı ({carrier})", tracking_no, user_name, now_ms))

        log_action(cursor, user_name, "Yeni Sevkiyat Oluşturuldu", f"{product['name']} ({tracking_no})",
                   f"{qty} adet -> {destination}")
        conn.commit()

        return jsonify({"success": True, "trackingNo": tracking_no, "newStock": new_stock}), 201
    finally:
        conn.close()

@app.route('/api/shipments/<int:ship_id>/step', methods=['PUT'])
def advance_shipment_step(ship_id):
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT step, tracking_no FROM shipments WHERE id = ?", (ship_id,))
        row = cursor.fetchone()
        if not row:
            return jsonify({"success": False, "message": "Sevkiyat bulunamadı."}), 404

        current_step = row['step']
        next_step = min(current_step + 1, 4)

        status_map = {1: 'pending', 2: 'in_transit', 3: 'out_for_delivery', 4: 'delivered'}
        next_status = status_map[next_step]

        cursor.execute("UPDATE shipments SET step = ?, status = ? WHERE id = ?", (next_step, next_status, ship_id))
        step_names = {1: 'Hazırlanıyor', 2: 'Yola Çıktı', 3: 'Dağıtımda', 4: 'Teslim Edildi'}
        log_action(cursor, "Hacim360 Lojistik", "Sevkiyat Durumu Güncellendi", row['tracking_no'], f"Yeni Aşama: {step_names[next_step]}")
        conn.commit()

        return jsonify({"success": True, "step": next_step, "status": next_status})
    finally:
        conn.close()

# ==========================================
# API: PAZARYERİ ENTEGRASYONLARI & SİMÜLATÖR
# ==========================================

@app.route('/api/integrations', methods=['GET'])
def get_integrations():
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM integrations ORDER BY id ASC")
        return jsonify([dict(r) for r in cursor.fetchall()])
    finally:
        conn.close()

@app.route('/api/integrations/<int:int_id>/toggle', methods=['PUT'])
def toggle_integration(int_id):
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT status, name FROM integrations WHERE id = ?", (int_id,))
        row = cursor.fetchone()
        if not row:
            return jsonify({"success": False, "message": "Entegrasyon bulunamadı."}), 404

        new_status = 'disconnected' if row['status'] == 'connected' else 'connected'
        cursor.execute("UPDATE integrations SET status = ? WHERE id = ?", (new_status, int_id))
        log_action(cursor, "Yönetici", "Entegrasyon Durumu Değişti", row['name'], f"Durum: {new_status}")
        conn.commit()

        return jsonify({"success": True, "newStatus": new_status})
    finally:
        conn.close()

@app.route('/api/integrations/simulate-order', methods=['POST'])
def simulate_marketplace_order():
    """Canlı pazaryeri siparişi simüle eder: Stoktan otomatik düşer, sevkiyata ekler, log yazar."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM integrations WHERE status = 'connected'")
        active_ints = [r['name'] for r in cursor.fetchall()]
        platform_name = random.choice(active_ints) if active_ints else "Trendyol Pazaryeri"

        cursor.execute("SELECT id, name, sku, stock, price FROM products WHERE stock > 5 ORDER BY RANDOM() LIMIT 1")
        product = cursor.fetchone()
        if not product:
            return jsonify({"success": False, "message": "Simülasyon için stokta yeterli ürün yok."}), 400

        order_qty = random.randint(1, 3)
        pid = product['id']
        new_stock = product['stock'] - order_qty

        cities = ['İstanbul, Beşiktaş', 'İzmir, Karşıyaka', 'Ankara, Çankaya', 'Antalya, Muratpaşa', 'Eskişehir, Tepebaşı']
        destination = random.choice(cities)
        carriers = ['Trendyol Express', 'Yurtiçi Kargo', 'Aras Kargo', 'MNG Kargo']
        carrier = random.choice(carriers)

        order_no = f"ORD-{random.randint(100000, 999999)}"
        tracking_no = f"H360-{random.randint(10000000, 99999999)}"
        now_ms = int(time.time() * 1000)

        # 1. Stok düş
        cursor.execute("UPDATE products SET stock = ? WHERE id = ?", (new_stock, pid))

        # 2. Stok hareketi ekle
        cursor.execute("""
            INSERT INTO movements (product_id, type, qty, note, reference_no, user_name, date)
            VALUES (?, 'out', ?, ?, ?, ?, ?)
        """, (pid, order_qty, f"{platform_name} Sipariş #{order_no}", order_no, "Hacim360 API Bot", now_ms))

        # 3. Sevkiyat oluştur
        cursor.execute("""
            INSERT INTO shipments (product_id, qty, destination, carrier, tracking_no, status, step, notes, date)
            VALUES (?, ?, ?, ?, ?, 'pending', 1, ?, ?)
        """, (pid, order_qty, destination, carrier, tracking_no, f"Otomatik Pazaryeri Siparişi ({platform_name})", now_ms))

        # 4. Entegrasyon sayacını artır
        cursor.execute("""
            UPDATE integrations
            SET orders_synced = orders_synced + 1, last_sync = ?
            WHERE name = ?
        """, (now_ms, platform_name))

        # 5. Log kaydı
        log_action(cursor, "Hacim360 API Bot", "Pazaryeri Siparişi Senkronize Edildi",
                   f"{platform_name} - {order_no}", f"{product['name']} ({order_qty} adet)")
        conn.commit()

        return jsonify({
            "success": True,
            "order": {
                "orderNo": order_no,
                "platform": platform_name,
                "productName": product['name'],
                "sku": product['sku'],
                "qty": order_qty,
                "totalPrice": order_qty * product['price'],
                "destination": destination,
                "carrier": carrier,
                "trackingNo": tracking_no,
                "newStock": new_stock
            }
        })
    finally:
        conn.close()

# ==========================================
# API: SİSTEM DENETİM GÜNLÜĞÜ (AUDIT LOGS)
# ==========================================

@app.route('/api/logs', methods=['GET'])
def get_logs():
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM audit_logs ORDER BY date DESC LIMIT 60")
        return jsonify([dict(r) for r in cursor.fetchall()])
    finally:
        conn.close()

# ==========================================
# API: ANALİTİK, ÖZET VE RAPORLAR
# ==========================================

@app.route('/api/stats', methods=['GET'])
def get_stats():
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) as totalProducts, COALESCE(SUM(stock), 0) as totalStock, COALESCE(SUM(stock * price), 0) as totalValue FROM products")
        p_stats = cursor.fetchone()

        cursor.execute("SELECT COUNT(*) as criticalCount FROM products WHERE stock <= critical")
        crit_count = cursor.fetchone()['criticalCount']

        cursor.execute("SELECT COUNT(*) as activeShipments FROM shipments WHERE status != 'delivered'")
        ship_count = cursor.fetchone()['activeShipments']

        cursor.execute("SELECT COUNT(*) as teamCount FROM users")
        team_count = cursor.fetchone()['teamCount']

        # Kritik ürünler
        cursor.execute("SELECT id, name, sku, category, warehouse, stock, critical FROM products WHERE stock <= critical ORDER BY (stock - critical) ASC")
        critical_products = [dict(r) for r in cursor.fetchall()]

        return jsonify({
            "totalProducts": p_stats['totalProducts'],
            "totalStock": p_stats['totalStock'],
            "totalValue": p_stats['totalValue'],
            "criticalCount": crit_count,
            "activeShipments": ship_count,
            "teamCount": team_count,
            "criticalProducts": critical_products
        })
    finally:
        conn.close()

# ==========================================
# BAŞLATMA
# ==========================================

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    print(f"🚀 Hacim360 Yerel Sunucu Baslatildi: http://127.0.0.1:{port}")
    print(f"📦 SQLite Veritabani: {os.path.join(BASE_DIR, 'voldep.db')}")
    app.run(host='0.0.0.0', port=port, debug=False)
