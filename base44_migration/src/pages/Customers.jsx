import { useState } from "react";
import { db } from "@/api/neonClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Mail, Phone, Building2, Edit, Trash2, Users, Star } from "lucide-react";
import CustomerForm from "../components/customers/CustomerForm";
import CustomerDetailPanel from "../components/customers/CustomerDetailPanel";

const typeColors = {
  retail: "bg-blue-100 text-blue-700",
  wholesale: "bg-purple-100 text-purple-700",
  b2b: "bg-amber-100 text-amber-700"
};

export default function Customers() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showFavourites, setShowFavourites] = useState(false);

  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["customers"],
    queryFn: () => db.entities.Customer.list()
  });
  const customers = data ?? [];

  const createCustomer = useMutation({
    mutationFn: (data) => db.entities.Customer.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["customers"] })
  });

  const updateCustomer = useMutation({
    mutationFn: ({ id, data }) => db.entities.Customer.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["customers"] })
  });

  const deleteCustomer = useMutation({
    mutationFn: (id) => db.entities.Customer.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["customers"] })
  });

  const handleSave = async (data, id) => {
    if (id) await updateCustomer.mutateAsync({ id, data });
    else await createCustomer.mutateAsync(data);
  };

  const toggleFavourite = (customer) => {
    updateCustomer.mutate({ id: customer.id, data: { is_favourite: !customer.is_favourite } });
  };

  const filtered = customers.filter(c => {
    const matchesSearch =
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase()) ||
      c.company?.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "all" || c.customer_type === typeFilter;
    const matchesFav = !showFavourites || c.is_favourite;
    return matchesSearch && matchesType && matchesFav;
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Customers</h1>
            {data && <p className="text-slate-500 mt-1">{customers.length} customers</p>}
          </div>
          <div className="flex gap-2">
            <Button variant={showFavourites ? "default" : "outline"} onClick={() => setShowFavourites(v => !v)}>
              <Star className={`w-4 h-4 mr-2 ${showFavourites ? "fill-white" : ""}`} />
              Favourites
            </Button>
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="w-4 h-4 mr-2" />
              Add Customer
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search by name, email or company..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="retail">Retail</SelectItem>
              <SelectItem value="wholesale">Wholesale</SelectItem>
              <SelectItem value="b2b">B2B</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isError && (
          <div role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>Could not load customers: {error.message}</p>
            <Button variant="outline" className="mt-3" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
          </div>
        ) : !data ? null : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">No customers found</p>
            <Button variant="outline" className="mt-4" onClick={() => { setEditing(null); setFormOpen(true); }}>
              Add your first customer
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map(customer => (
              <Card key={customer.id} className="p-5 border-0 shadow-sm hover:shadow-md transition-all group cursor-pointer" onClick={() => setSelectedCustomer(customer)}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-lg font-bold text-slate-500">
                        {customer.name?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-slate-900">{customer.name}</h3>
                        <Badge className={typeColors[customer.customer_type]}>
                          {customer.customer_type}
                        </Badge>
                        <Badge className={customer.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}>
                          {customer.status}
                        </Badge>
                      </div>
                      {customer.company && (
                        <div className="flex items-center gap-1 text-sm text-slate-500 mt-0.5">
                          <Building2 className="w-3 h-3" />
                          {customer.company}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1 items-center">
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleFavourite(customer); }}
                      className="p-1 rounded hover:bg-slate-100 transition-colors"
                    >
                      <Star className={`w-4 h-4 ${customer.is_favourite ? "fill-amber-400 text-amber-400" : "text-slate-300 hover:text-amber-400"}`} />
                    </button>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setEditing(customer); setFormOpen(true); }}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); deleteCustomer.mutate(customer.id); }}>
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-sm text-slate-600">
                  {customer.email && (
                    <a href={`mailto:${customer.email}`} className="flex items-center gap-2 hover:text-slate-900 truncate">
                      <Mail className="w-4 h-4 flex-shrink-0 text-slate-400" />
                      <span className="truncate">{customer.email}</span>
                    </a>
                  )}
                  {customer.phone && (
                    <div className="flex items-center gap-2 truncate">
                      <Phone className="w-4 h-4 flex-shrink-0 text-slate-400" />
                      <span className="truncate">{customer.phone}</span>
                    </div>
                  )}
                  {customer.address && (
                    <p className="col-span-2 text-slate-500 text-xs mt-1">{customer.address}</p>
                  )}
                </div>
                {customer.notes && (
                  <p className="mt-3 text-sm text-slate-500 bg-slate-50 rounded-lg px-3 py-2">{customer.notes}</p>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

      <CustomerForm
        open={formOpen}
        onOpenChange={setFormOpen}
        customer={editing}
        onSave={handleSave}
      />

      {selectedCustomer && (
        <CustomerDetailPanel
          customer={selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
        />
      )}
    </div>
  );
}