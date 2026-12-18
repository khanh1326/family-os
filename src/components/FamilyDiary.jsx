import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

export default function FamilyDiary({ currentUser }) {
  const [memories, setMemories] = useState([]);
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
      fetchMemories();
    }
    setUploading(false);
  }

  async function deleteMemory(id) {
    await supabase.from('family_memories').delete().eq('id', id);
    setMemories((prev) => prev.filter((m) => m.id !== id));
  }

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-5">
      <h2 className="text-xl font-bold text-slate-800">
        📸 Nhật ký & Kỷ niệm gia đình
      </h2>

      {/* Form thêm kỷ niệm */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            placeholder="Tiêu đề kỷ niệm (VD: Chuyến đi Đà Lạt...)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="sm:col-span-8 px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="sm:col-span-4 px-2.5 py-2 text-sm rounded-xl border border-slate-200"
          />
        </div>

        <textarea
          rows={3}
          placeholder="Ghi lại câu chuyện đáng nhớ của gia đình..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
          <button
            type="submit"
            disabled={uploading}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold px-5 py-2 rounded-xl text-sm cursor-pointer"
          >
            {uploading ? 'Đang lưu...' : '+ Lưu kỷ niệm'}
          </button>
        </div>
      </form>

      {/* Album kỷ niệm */}
      {memories.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-dashed border-slate-200 text-sm">
          Chưa có kỷ niệm nào. Tải tấm ảnh đầu tiên của gia đình lên nhé!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {memories.map((m) => (
            <article
              key={m.id}
              className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm flex flex-col"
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
                    <h3 className="font-bold text-slate-800">{m.title}</h3>
                    <button
                      onClick={() => deleteMemory(m.id)}
                      className="text-xs text-slate-400 hover:text-red-500 cursor-pointer"
                    >
                      Xóa
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    📅 {m.event_date} • 👤 {m.author_name || 'Cả nhà'}
                  </p>
                  {m.content && (
                    <p className="text-sm text-slate-600 mt-2 whitespace-pre-line">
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