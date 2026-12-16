// Veri Erişim Katmanı — Supabase (canlı) + localStorage (yerel yedek modu)
// Her tabloda abd_id ile ABD bazlı izolasyon uygulanır.
import { supabase, isSupabaseConfigured, STORAGE_BUCKET } from './supabase';
import { uuid } from './crypto';

const LS_KEY = 'firat_sbf_portal_db_v1';

export const PK = {
  abds: 'id',
  olcme_sinavlar: 'id',
  olcme_analizler: 'id',
  lab_talepleri: 'talep_id',
  lab_beceriler: 'id',
  danismanlik_ogrenciler: 'id',
  danismanlik_gorusmeler: 'id',
  pdk_ogrenciler: 'okul_no',
  pdk_komisyon: 'eposta',
  pdk_basvurular: 'basvuru_id',
  pdk_randevular: 'randevu_id',
  pdk_gorusme_notlari: 'kayit_id',
  pdk_yonlendirmeler: 'yonlendirme_id',
  staj_programlari: 'id',
  plan_faaliyetler: 'id',
  ders_dokumanlari: 'id',
};

const ALL_TABLES = Object.keys(PK);

function emptyDb() {
  const db = {};
  ALL_TABLES.forEach((t) => (db[t] = []));
  return db;
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return emptyDb();
    const db = { ...emptyDb(), ...JSON.parse(raw) };
    return db;
  } catch {
    return emptyDb();
  }
}

function saveLocal(db) {
  localStorage.setItem(LS_KEY, JSON.stringify(db));
}

let localDb = typeof localStorage !== 'undefined' ? loadLocal() : emptyDb();
const objectUrls = new Map(); // yerel modda yüklenen dosyalar için oturum URL'leri

export const store = {
  mode: isSupabaseConfigured ? 'supabase' : 'local',

  /** Tablo kayıtlarını listeler. abdId verilirse yalnızca o ABD'nin kayıtları gelir. */
  async list(table, { abdId = null, orderBy = 'created_at', ascending = false, filters = {} } = {}) {
    if (this.mode === 'supabase') {
      let q = supabase.from(table).select('*');
      if (abdId) q = q.eq('abd_id', abdId);
      Object.entries(filters).forEach(([k, v]) => (q = q.eq(k, v)));
      if (orderBy) q = q.order(orderBy, { ascending });
      const { data, error } = await q;
      if (error) throw new Error(`${table}: ${error.message}`);
      return data || [];
    }
    let rows = [...(localDb[table] || [])];
    if (abdId) rows = rows.filter((r) => r.abd_id === abdId);
    Object.entries(filters).forEach(([k, v]) => (rows = rows.filter((r) => r[k] === v)));
    if (orderBy) {
      rows.sort((a, b) => {
        const av = a[orderBy] ?? '';
        const bv = b[orderBy] ?? '';
        return ascending ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
      });
    }
    return rows;
  },

  /** Tek kayıt getirir. */
  async get(table, id) {
    const pk = PK[table];
    if (this.mode === 'supabase') {
      const { data, error } = await supabase.from(table).select('*').eq(pk, id).maybeSingle();
      if (error) throw new Error(`${table}: ${error.message}`);
      return data;
    }
    return (localDb[table] || []).find((r) => r[pk] === id) || null;
  },

  /** Yeni kayıt ekler; birincil anahtar yoksa üretilir. */
  async insert(table, row) {
    const pk = PK[table];
    const record = { ...row };
    if (!record[pk]) record[pk] = uuid();
    if (!record.created_at) record.created_at = new Date().toISOString();
    if (this.mode === 'supabase') {
      const { error } = await supabase.from(table).insert(record);
      if (error) throw new Error(`${table}: ${error.message}`);
      return record;
    }
    localDb[table] = [record, ...(localDb[table] || [])];
    saveLocal(localDb);
    return record;
  },

  /** Kaydı günceller. */
  async update(table, id, patch) {
    const pk = PK[table];
    if (this.mode === 'supabase') {
      const { error } = await supabase.from(table).update(patch).eq(pk, id);
      if (error) throw new Error(`${table}: ${error.message}`);
      return { ...patch, [pk]: id };
    }
    localDb[table] = (localDb[table] || []).map((r) => (r[pk] === id ? { ...r, ...patch, [pk]: id } : r));
    saveLocal(localDb);
    return { ...patch, [pk]: id };
  },

  /** Kaydı siler. */
  async remove(table, id) {
    const pk = PK[table];
    if (this.mode === 'supabase') {
      const { error } = await supabase.from(table).delete().eq(pk, id);
      if (error) throw new Error(`${table}: ${error.message}`);
      return;
    }
    localDb[table] = (localDb[table] || []).filter((r) => r[pk] !== id);
    saveLocal(localDb);
  },

  /** Toplu ekleme (örnek veri / içe aktarma). */
  async bulkInsert(table, rows) {
    for (const row of rows) await this.insert(table, row);
  },

  /** Tüm veritabanını dışa aktarır (JSON yedek). */
  async exportAll() {
    const db = {};
    for (const t of ALL_TABLES) db[t] = await this.list(t, { orderBy: null });
    return db;
  },

  /** JSON yedeğini geri yükler (mevcut verilerin üzerine eklemez; PK çakışmalarında günceller). */
  async importAll(db) {
    for (const t of ALL_TABLES) {
      const rows = db[t] || [];
      for (const row of rows) {
        const pk = PK[t];
        const existing = await this.get(t, row[pk]);
        if (existing) await this.update(t, row[pk], row);
        else await this.insert(t, row);
      }
    }
  },

  /** Yerel modda veritabanını tamamen sıfırlar. */
  resetLocal() {
    localDb = emptyDb();
    saveLocal(localDb);
  },

  // ---------- Supabase Storage (abd-dokumanlar) ----------

  async uploadDoc(abdId, file, dosyaAdi) {
    const path = `${abdId}/${Date.now()}_${dosyaAdi}`;
    if (this.mode === 'supabase') {
      const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
        upsert: true,
        contentType: file.type || 'application/octet-stream',
      });
      if (error) throw new Error(`Depolama: ${error.message}`);
      return path;
    }
    objectUrls.set(path, URL.createObjectURL(file));
    return path;
  },

  async getDocUrl(path) {
    if (this.mode === 'supabase') {
      const { data, error } = await supabase.storage.from(STORAGE_BUCKET).createSignedUrl(path, 3600);
      if (error) throw new Error(`Depolama: ${error.message}`);
      return data.signedUrl;
    }
    return objectUrls.get(path) || null;
  },

  async deleteDoc(path) {
    if (this.mode === 'supabase') {
      const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([path]);
      if (error) throw new Error(`Depolama: ${error.message}`);
      return;
    }
    const u = objectUrls.get(path);
    if (u) {
      URL.revokeObjectURL(u);
      objectUrls.delete(path);
    }
  },
};

export { ALL_TABLES };
