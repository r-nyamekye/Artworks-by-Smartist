"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import toast from "react-hot-toast";
import { Plus, Edit2, Trash2, X, Upload, Award } from "lucide-react";
import Loading from "@/ui/Loading";
import { useConfirm } from "@/context/ConfirmContext";
import { compressAndPrepareImage } from "@/lib/imageUpload";

interface Achievement {
  id: string;
  title: string;
  description: string | null;
  image: string | null;
  date: string | null;
  created_at?: string;
}

export default function AchievementsManager() {
  const { confirm } = useConfirm();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"list" | "form">("list");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    date: "",
    imageFile: null as File | null,
    existingImageUrl: "",
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchAchievements();
  }, []);

  async function fetchAchievements() {
    setLoading(true);
    const { data, error } = await supabase
      .from("achievements")
      .select("*")
      .order("date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Failed to fetch achievements");
    } else {
      setAchievements((data as Achievement[]) || []);
    }
    setLoading(false);
  }

  const handleDelete = async (id: string) => {
    const isConfirmed = await confirm({
      title: "Delete Achievement",
      message:
        "Are you sure you want to delete this achievement? This action cannot be undone.",
      confirmText: "Delete",
      destructive: true,
    });
    if (!isConfirmed) return;

    const { error } = await supabase.from("achievements").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Achievement deleted");
      fetchAchievements();
    }
  };

  const handleEdit = (item: Achievement) => {
    setEditingId(item.id);
    setFormData({
      title: item.title || "",
      description: item.description || "",
      date: item.date ? item.date.slice(0, 10) : "",
      imageFile: null,
      existingImageUrl: item.image || "",
    });
    setView("form");
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      title: "",
      description: "",
      date: "",
      imageFile: null,
      existingImageUrl: "",
    });
    setView("list");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      let imageUrl = formData.existingImageUrl;

      if (formData.imageFile) {
        const prepared = await compressAndPrepareImage(formData.imageFile);
        const filePath = `achievements/${prepared.fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("images")
          .upload(filePath, prepared.file, {
            contentType: prepared.contentType,
          });

        if (uploadError) throw uploadError;

        const {
          data: { publicUrl },
        } = supabase.storage.from("images").getPublicUrl(filePath);

        imageUrl = publicUrl;
      }

      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        date: formData.date || null,
        image: imageUrl || null,
      };

      if (editingId) {
        const { error } = await supabase
          .from("achievements")
          .update(payload)
          .eq("id", editingId);
        if (error) throw error;
        toast.success("Achievement updated");
      } else {
        const { error } = await supabase.from("achievements").insert([payload]);
        if (error) throw error;
        toast.success("Achievement created");
      }

      resetForm();
      fetchAchievements();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "An error occurred";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-xl md:text-2xl font-bold text-gray-900">
          Achievements
        </h1>
        {view === "list" ? (
          <button
            onClick={() => {
              resetForm();
              setView("form");
            }}
            className="flex items-center gap-2 bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800"
          >
            <Plus className="w-4 h-4" /> Add Achievement
          </button>
        ) : (
          <button
            onClick={resetForm}
            className="flex items-center gap-2 bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300"
          >
            <X className="w-4 h-4" /> Cancel
          </button>
        )}
      </div>

      {view === "form" ? (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 max-w-2xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Title *
              </label>
              <input
                required
                type="text"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:outline-none"
                placeholder="e.g. International Art Excellence Award"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date (optional)
              </label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                rows={4}
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:outline-none"
                placeholder="Short summary of the recognition or exhibition..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Image (optional)
              </label>

              {formData.existingImageUrl && !formData.imageFile && (
                <div className="mb-4 relative w-48 h-32 rounded-lg overflow-hidden border border-gray-200">
                  <Image
                    src={formData.existingImageUrl}
                    alt="Current achievement"
                    fill
                    sizes="192px"
                    className="object-cover"
                  />
                </div>
              )}

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                ref={fileInputRef}
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setFormData({ ...formData, imageFile: e.target.files[0] });
                  }
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 border border-gray-300 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Upload className="w-4 h-4" />
                {formData.imageFile
                  ? formData.imageFile.name
                  : "Select Image File"}
              </button>
            </div>

            <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
              <button
                type="button"
                onClick={resetForm}
                className="px-5 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="bg-gray-900 text-white px-6 py-2 rounded-lg hover:bg-gray-800 disabled:bg-gray-400"
              >
                {submitting
                  ? "Saving..."
                  : editingId
                  ? "Update Achievement"
                  : "Save Achievement"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="bg-transparent md:bg-white md:rounded-xl md:shadow-sm md:border md:border-gray-200 overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="p-4 font-semibold text-gray-600">Image</th>
                  <th className="p-4 font-semibold text-gray-600">Title</th>
                  <th className="p-4 font-semibold text-gray-600">Date</th>
                  <th className="p-4 font-semibold text-gray-600">Description</th>
                  <th className="p-4 font-semibold text-gray-600 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {achievements.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-gray-100 hover:bg-gray-50"
                  >
                    <td className="p-4">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.title}
                          width={64}
                          height={48}
                          className="w-16 h-12 rounded object-cover"
                        />
                      ) : (
                        <div className="w-16 h-12 bg-gray-100 rounded flex items-center justify-center text-gray-400">
                          <Award className="w-5 h-5" />
                        </div>
                      )}
                    </td>
                    <td className="p-4 font-medium text-gray-900">
                      {item.title}
                    </td>
                    <td className="p-4 text-sm text-gray-600 whitespace-nowrap">
                      {item.date || "—"}
                    </td>
                    <td className="p-4 text-gray-600 max-w-[260px] truncate">
                      {item.description || "—"}
                    </td>
                    <td className="p-4 flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleEdit(item)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Edit Achievement"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Delete Achievement"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {achievements.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-8 text-center text-gray-500"
                    >
                      No achievements found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="block md:hidden space-y-4">
            {achievements.map((item) => (
              <div
                key={item.id}
                className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 space-y-3"
              >
                {item.image && (
                  <div className="relative w-full h-40 rounded-lg overflow-hidden bg-gray-100">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      sizes="100vw"
                      className="object-cover"
                    />
                  </div>
                )}
                <div>
                  <h3 className="font-semibold text-gray-900">{item.title}</h3>
                  {item.date && (
                    <p className="text-xs text-gray-400 mt-0.5">{item.date}</p>
                  )}
                  {item.description && (
                    <p className="text-sm text-gray-500 line-clamp-2 mt-1">
                      {item.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                  <button
                    onClick={() => handleEdit(item)}
                    className="flex-1 py-2 bg-blue-50 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-100 flex items-center justify-center gap-1"
                  >
                    <Edit2 className="w-4 h-4" /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="flex-1 py-2 bg-red-50 text-red-600 rounded-lg text-sm font-medium hover:bg-red-100 flex items-center justify-center gap-1"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </div>
              </div>
            ))}
            {achievements.length === 0 && (
              <div className="p-8 text-center text-gray-500 bg-white rounded-xl shadow-sm border border-gray-200">
                No achievements found.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
