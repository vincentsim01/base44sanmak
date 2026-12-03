import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { db } from "@/api/neonClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Pencil, Trash2, Plus, Loader2 } from "lucide-react";

export default function CategoryManager({ open, onOpenChange }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ["productCategories"],
    queryFn: () => db.entities.ProductCategory.list()
  });

  const createCategory = useMutation({
    mutationFn: (data) => db.entities.ProductCategory.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["productCategories"] })
  });

  const updateCategory = useMutation({
    mutationFn: ({ id, data }) => db.entities.ProductCategory.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["productCategories"] })
  });

  const deleteCategory = useMutation({
    mutationFn: (id) => db.entities.ProductCategory.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["productCategories"] })
  });

  const toSlug = (str) => str.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    await createCategory.mutateAsync({ name: name.trim(), value: toSlug(name.trim()) });
    setName("");
    setSaving(false);
  };

  const handleUpdate = async (id) => {
    if (!editName.trim()) return;
    await updateCategory.mutateAsync({ id, data: { name: editName.trim(), value: toSlug(editName.trim()) } });
    setEditingId(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Manage Categories</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleAdd} className="flex gap-2 mt-2">
          <Input
            placeholder="New category name..."
            value={name}
            onChange={e => setName(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" disabled={saving || !name.trim()}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          </Button>
        </form>

        <div className="space-y-2 mt-2 max-h-72 overflow-y-auto">
          {categories.map(cat => (
            <div key={cat.id} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-100">
              {editingId === cat.id ? (
                <>
                  <Input
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    className="flex-1 h-7 text-sm"
                    autoFocus
                  />
                  <Button size="sm" onClick={() => handleUpdate(cat.id)}>Save</Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm text-slate-800">{cat.name}</span>
                  <span className="text-xs text-slate-400 font-mono">{cat.value}</span>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setEditingId(cat.id); setEditName(cat.name); }}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-red-400 hover:text-red-600" onClick={() => deleteCategory.mutate(cat.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </>
              )}
            </div>
          ))}
          {categories.length === 0 && (
            <p className="text-sm text-slate-400 text-center py-4">No categories yet. Add one above.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}