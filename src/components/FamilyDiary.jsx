import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

export default function FamilyDiary({ currentUser }) {
  const [memories, setMemories] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [eventDate, setEventDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchMemories();
  }, []);

  async function fetchMemories() {
    const { data } = await supabase
      .from('family_memories')
      .select('*')
      .order('event_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (data) setMemories(data);
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim()) return;
    setUploading(true);

    let imageUrl = null;
    if (file) {
      const ext = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('family-photos')
        .upload(fileName, file);

      if (!uploadError) {
        const { data: urlData } = supabase.storage
          .from('family-photos')
          .getPublicUrl(fileName);
        imageUrl = urlData?.publicUrl || null;
      }
    }

    const { error } = await supabase.from('family_memories').insert([
      {
        title: title.trim(),
        content: content.trim() || null,
        image_url: imageUrl,
        event_date: eventDate,
        author_name: currentUser || 'Cả nhà',
      },
    ]);

    if (!error) {
      setTitle('');
      setContent('');
      setFile(null);
      setShowForm(false);
      fetchMemories();
    }
    setUploading(false);
  }

  async function deleteMemory(id) {
    await supabase.from('family_memories').delete().eq('id', id);
    setMemories((prev) => prev.filter((m) => m.id !== id));
  }

  return (
    <div className="w-full p-3 md:p-5 space-y-5">
      <div className="relative overflow-hidden bg-gradient-to-r from-pink-500 to-rose-500 rounded-3xl p-5 md:p-6 text-white shadow-lg shadow-rose-200/60">
        <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/15 blur-xl" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-3xl shadow-inner">
              📸
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-extrabold">Nhật ký gia đình</h2>
              <p className="text-rose-100 text-xs md:text-sm mt-0.5">
                Lưu giữ ảnh, câu chuyện & khoảnh khắc đáng nhớ ({memories.length} kỷ niệm)
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="bg-white text-rose-600 hover:bg-rose-50 font-bold text-xs md:text-sm px-4 py-2.5 rounded-2xl shadow-sm transition active:scale-95 cursor-pointer"
          >
            {showForm ? '✕ Đóng' : '+ Thêm kỷ niệm'}
          </button>
        </div>
      </div>

      {/* Form thêm kỷ niệm (ẩn mặc định) */}
      {showForm && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-3xl p-4 md:p-5 border border-rose-200 shadow-md space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              type="text"
              placeholder="Tiêu đề kỷ niệm (VD: Chuyến đi Đà Lạt...)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="sm:col-span-8 px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              autoFocus
            />
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="sm:col-span-4 px-3 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white"
            />
          </div>

          <textarea
            rows={3}
            placeholder="Ghi lại câu chuyện đáng nhớ của gia đình..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-rose-50 file:text-rose-600 hover:file:bg-rose-100 cursor-pointer"
            />
            <button
              type="submit"
              disabled={uploading}
              className="bg-gradient-to-r from-pink-500 to-rose-500 hover:opacity-95 disabled:opacity-50 text-white font-bold px-6 py-2.5 rounded-2xl text-sm shadow-sm cursor-pointer active:scale-[0.99] transition"
            >
              {uploading ? 'Đang lưu...' : 'Lưu kỷ niệm'}
            </button>
          </div>
        </form>
      )}

      {memories.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center text-slate-400 border border-dashed border-slate-200 text-sm space-y-2">
          <p>Chưa có kỷ niệm nào. Tải tấm ảnh đầu tiên của gia đình lên nhé!</p>
          <button
            onClick={() => setShowForm(true)}
            className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
          >
            + Thêm kỷ niệm đầu tiên
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {memories.map((m) => (
            <article
              key={m.id}
              className="bg-white rounded-3xl overflow-hidden border border-slate-200/70 shadow-sm hover:shadow-md transition flex flex-col"
            >
              {m.image_url && (
                <img
                  src={m.image_url}
                  alt={m.title}
                  className="w-full h-56 object-cover"
                />
              )}
              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-extrabold text-slate-800 text-base">
                      {m.title}
                    </h3>
                    <button
                      onClick={() => deleteMemory(m.id)}
                      className="text-xs text-slate-400 hover:text-red-500 font-semibold px-2 py-1 rounded-lg hover:bg-red-50 transition cursor-pointer"
                    >
                      Xóa
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 font-medium">
                    📅 {m.event_date} • 👤 {m.author_name || 'Cả nhà'}
                  </p>
                  {m.content && (
                    <p className="text-sm text-slate-600 mt-2.5 whitespace-pre-line leading-relaxed">
                      {m.content}
                    </p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}