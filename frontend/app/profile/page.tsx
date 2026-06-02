"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Save, Building2, CheckCircle, AlertCircle } from "lucide-react";
import { AppLayout } from "@/components/app/AppSidebar";
import { organizationsApi } from "@/lib/api";
import type { Organization, OrganizationCreate } from "@/lib/types";
import { LoadingState } from "@/components/ui/states";

const EMPTY: OrganizationCreate = {
  name: "",
  country: "",
  sector: "",
  services: [],
  certifications: [],
  years_of_experience: 0,
  team_size: 1,
  past_projects: [],
  website: "",
  description: "",
};

type FieldErrors = Partial<Record<keyof OrganizationCreate, string>>;

function validateForm(data: OrganizationCreate): FieldErrors {
  const errors: FieldErrors = {};

  if (!data.name.trim()) {
    errors.name = "Organization name is required.";
  } else if (data.name.trim().length < 2) {
    errors.name = "Organization name must be at least 2 characters.";
  }

  if (!data.country.trim()) {
    errors.country = "Country is required.";
  } else if (data.country.trim().length < 2) {
    errors.country = "Country must be at least 2 characters.";
  }

  if (!data.sector.trim()) {
    errors.sector = "Sector is required.";
  } else if (data.sector.trim().length < 2) {
    errors.sector = "Sector must be at least 2 characters.";
  }

  if (data.services.length < 1) {
    errors.services = "Add at least one service.";
  }

  if (data.years_of_experience < 0) {
    errors.years_of_experience = "Years of experience cannot be negative.";
  }

  if (data.team_size < 1) {
    errors.team_size = "Team size must be at least 1.";
  }

  if (data.website?.trim()) {
    const websitePattern = /^https?:\/\/.+\..+/;
    if (!websitePattern.test(data.website.trim())) {
      errors.website = "Website must start with http:// or https://.";
    }
  }

  return errors;
}

function TagInput({
  value,
  onChange,
  placeholder,
  error,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
  error?: string;
}) {
  const [input, setInput] = useState("");

  const add = () => {
    const v = input.trim();

    if (v && !value.includes(v)) {
      onChange([...value, v]);
      setInput("");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className={`flex-1 bg-zinc-800/60 border rounded-xl px-4 py-3 text-zinc-200 text-sm focus:outline-none focus:ring-2 placeholder:text-zinc-500 transition-all ${
            error
              ? "border-red-700/70 focus:ring-red-600"
              : "border-zinc-700/60 focus:ring-indigo-600"
          }`}
        />

        <button
          onClick={add}
          type="button"
          className="px-5 py-3 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 rounded-xl text-sm transition-all border border-indigo-700/40 font-medium"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {error && <p className="text-xs text-red-400 font-medium">{error}</p>}

      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((v) => (
            <span
              key={v}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-950/50 border border-indigo-800/50 text-indigo-300 rounded-lg text-xs font-medium"
            >
              {v}
              <button
                type="button"
                onClick={() => onChange(value.filter((x) => x !== v))}
                className="text-indigo-500 hover:text-indigo-300 transition-colors font-bold"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [selected, setSelected] = useState<Organization | null>(null);
  const [form, setForm] = useState<OrganizationCreate>(EMPTY);
  const [mode, setMode] = useState<"list" | "create" | "edit">("list");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submittedOnce, setSubmittedOnce] = useState(false);

  const currentErrors = useMemo(() => validateForm(form), [form]);
  const isInvalid = Object.keys(currentErrors).length > 0;

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      const r = await organizationsApi.list();
      setOrgs(r.data ?? []);
    } catch (e: any) {
      setError(e.message || "Failed to load organizations.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateField = (key: keyof OrganizationCreate, val: unknown) => {
    setForm((prev) => {
      const updated = { ...prev, [key]: val };

      if (submittedOnce) {
        setFieldErrors(validateForm(updated));
      }

      return updated;
    });
  };

  const startCreate = () => {
    setForm(EMPTY);
    setMode("create");
    setSelected(null);
    setSuccess("");
    setError("");
    setFieldErrors({});
    setSubmittedOnce(false);
  };

  const startEdit = (org: Organization) => {
    const updatedForm: OrganizationCreate = {
      name: org.name,
      country: org.country,
      sector: org.sector,
      services: org.services ?? [],
      certifications: org.certifications ?? [],
      years_of_experience: org.years_of_experience,
      team_size: org.team_size,
      past_projects: org.past_projects ?? [],
      website: org.website ?? "",
      description: org.description ?? "",
    };

    setSelected(org);
    setForm(updatedForm);
    setMode("edit");
    setSuccess("");
    setError("");
    setFieldErrors({});
    setSubmittedOnce(false);
  };

  const handleSave = async () => {
    setSubmittedOnce(true);

    const errors = validateForm(form);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setError("Please fix the highlighted fields before saving.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload: OrganizationCreate = {
        ...form,
        name: form.name.trim(),
        country: form.country.trim(),
        sector: form.sector.trim(),
        website: form.website?.trim() || "",
        description: form.description?.trim() || "",
        services: form.services.map((s) => s.trim()).filter(Boolean),
        certifications: form.certifications
          .map((s) => s.trim())
          .filter(Boolean),
        past_projects: form.past_projects.map((s) => s.trim()).filter(Boolean),
        years_of_experience: Number(form.years_of_experience),
        team_size: Number(form.team_size),
      };

      if (mode === "create") {
        await organizationsApi.create(payload);
        setSuccess("Organization created successfully.");
      } else if (mode === "edit" && selected) {
        await organizationsApi.update(selected.id, payload);
        setSuccess("Profile updated successfully.");
      }

      await load();
      setMode("list");
    } catch (e: any) {
      setError(e.message || "Something went wrong while saving.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this organization?")) return;

    try {
      await organizationsApi.delete(id);
      await load();
    } catch (e: any) {
      setError(e.message || "Failed to delete organization.");
    }
  };

  const cancelForm = () => {
    setMode("list");
    setSelected(null);
    setForm(EMPTY);
    setError("");
    setFieldErrors({});
    setSubmittedOnce(false);
  };

  const fieldClass =
    "w-full bg-zinc-800/60 border rounded-xl px-4 py-3 text-zinc-200 text-sm focus:outline-none focus:ring-2 placeholder:text-zinc-500 transition-all";

  const inputClass = (key: keyof OrganizationCreate) =>
    `${fieldClass} ${
      fieldErrors[key]
        ? "border-red-700/70 focus:ring-red-600"
        : "border-zinc-700/60 focus:ring-indigo-600"
    }`;

  const labelClass =
    "block text-zinc-300 text-xs font-semibold mb-2 uppercase tracking-wide";

  const fieldErrorClass = "mt-2 text-xs text-red-400 font-medium";

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto flex flex-col gap-10">
        <div className="flex items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-bold text-zinc-100">
              Organization Profile
            </h1>
            <p className="text-zinc-400 text-sm mt-2">
              Your profile is used by AI to score opportunity fit
            </p>
          </div>

          {mode === "list" && (
            <button
              onClick={startCreate}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-indigo-600/20"
            >
              <Plus className="w-5 h-5" /> New Profile
            </button>
          )}
        </div>

        {success && (
          <div className="flex items-center gap-3 px-5 py-3 bg-emerald-950/40 border border-emerald-800/50 rounded-xl text-emerald-300 text-sm font-medium">
            <CheckCircle className="w-5 h-5" /> {success}
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 px-5 py-3 bg-red-950/40 border border-red-800/50 rounded-xl text-red-300 text-sm font-medium">
            <AlertCircle className="w-5 h-5" /> {error}
          </div>
        )}

        {mode === "list" ? (
          loading ? (
            <LoadingState message="Loading profiles…" />
          ) : orgs.length === 0 ? (
            <div className="text-center py-32">
              <Building2 className="w-16 h-16 text-zinc-700 mx-auto mb-6" />
              <p className="text-zinc-300 font-semibold text-lg">
                No organization profiles yet
              </p>
              <p className="text-zinc-400 text-sm mt-2 mb-8">
                Create one to start analyzing opportunities
              </p>

              <button
                onClick={startCreate}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-indigo-600/20"
              >
                Create Profile
              </button>
            </div>
          ) : (
            <div className="grid gap-6">
              {orgs.map((org) => (
                <motion.div
                  key={org.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-gradient-to-br from-zinc-900/80 to-zinc-900/40 border border-zinc-800/60 rounded-2xl p-8 hover:border-zinc-700/60 transition-all"
                >
                  <div className="flex items-start justify-between gap-6">
                    <div className="flex-1">
                      <h3 className="text-zinc-100 font-semibold text-lg">
                        {org.name}
                      </h3>

                      <p className="text-zinc-400 text-sm mt-1">
                        {org.country} · {org.sector} · {org.team_size} people
                      </p>

                      <div className="flex flex-wrap gap-2 mt-4">
                        {(org.services ?? []).slice(0, 4).map((s) => (
                          <span
                            key={s}
                            className="px-3 py-1 bg-indigo-950/40 text-indigo-300 text-xs rounded-lg border border-indigo-900/30 font-medium"
                          >
                            {s}
                          </span>
                        ))}

                        {(org.services ?? []).length > 4 && (
                          <span className="text-zinc-500 text-xs pt-1.5">
                            +{org.services.length - 4} more
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={() => startEdit(org)}
                        className="px-4 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 rounded-lg text-xs border border-indigo-700/40 transition-all font-medium"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(org.id)}
                        className="px-4 py-2 bg-red-950/40 hover:bg-red-950/60 text-red-400 rounded-lg text-xs border border-red-900/50 transition-all font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-zinc-900/80 to-zinc-900/40 border border-zinc-800/60 rounded-2xl p-10 space-y-8"
          >
            <h2 className="text-2xl font-bold text-zinc-100">
              {mode === "create" ? "Create Organization" : "Edit Profile"}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className={labelClass}>Organization Name *</label>
                <input
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="TechBridge Solutions"
                  className={inputClass("name")}
                />
                {fieldErrors.name && (
                  <p className={fieldErrorClass}>{fieldErrors.name}</p>
                )}
              </div>

              <div>
                <label className={labelClass}>Country *</label>
                <input
                  value={form.country}
                  onChange={(e) => updateField("country", e.target.value)}
                  placeholder="Pakistan"
                  className={inputClass("country")}
                />
                {fieldErrors.country && (
                  <p className={fieldErrorClass}>{fieldErrors.country}</p>
                )}
              </div>

              <div>
                <label className={labelClass}>Sector *</label>
                <input
                  value={form.sector}
                  onChange={(e) => updateField("sector", e.target.value)}
                  placeholder="Technology"
                  className={inputClass("sector")}
                />
                {fieldErrors.sector && (
                  <p className={fieldErrorClass}>{fieldErrors.sector}</p>
                )}
              </div>

              <div>
                <label className={labelClass}>Website</label>
                <input
                  value={form.website}
                  onChange={(e) => updateField("website", e.target.value)}
                  placeholder="https://example.com"
                  className={inputClass("website")}
                />
                {fieldErrors.website && (
                  <p className={fieldErrorClass}>{fieldErrors.website}</p>
                )}
              </div>

              <div>
                <label className={labelClass}>Years of Experience *</label>
                <input
                  type="number"
                  value={form.years_of_experience}
                  onChange={(e) =>
                    updateField(
                      "years_of_experience",
                      Number(e.target.value || 0),
                    )
                  }
                  min={0}
                  className={inputClass("years_of_experience")}
                />
                {fieldErrors.years_of_experience && (
                  <p className={fieldErrorClass}>
                    {fieldErrors.years_of_experience}
                  </p>
                )}
              </div>

              <div>
                <label className={labelClass}>Team Size *</label>
                <input
                  type="number"
                  value={form.team_size}
                  onChange={(e) =>
                    updateField("team_size", Number(e.target.value || 1))
                  }
                  min={1}
                  className={inputClass("team_size")}
                />
                {fieldErrors.team_size && (
                  <p className={fieldErrorClass}>{fieldErrors.team_size}</p>
                )}
              </div>
            </div>

            <div>
              <label className={labelClass}>Description</label>
              <textarea
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                rows={3}
                placeholder="Brief organization description…"
                className={`${inputClass("description")} resize-none`}
              />
              {fieldErrors.description && (
                <p className={fieldErrorClass}>{fieldErrors.description}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>Services *</label>
              <TagInput
                value={form.services}
                onChange={(v) => updateField("services", v)}
                placeholder="Add service, then press Enter"
                error={fieldErrors.services}
              />
            </div>

            <div>
              <label className={labelClass}>Certifications</label>
              <TagInput
                value={form.certifications}
                onChange={(v) => updateField("certifications", v)}
                placeholder="Add certification, then press Enter"
                error={fieldErrors.certifications}
              />
            </div>

            <div>
              <label className={labelClass}>Past Projects</label>
              <TagInput
                value={form.past_projects}
                onChange={(v) => updateField("past_projects", v)}
                placeholder="Add project, then press Enter"
                error={fieldErrors.past_projects}
              />
            </div>

            <div className="flex gap-4 pt-4">
              <button
                onClick={handleSave}
                disabled={saving || isInvalid}
                className="flex items-center gap-2 px-7 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-indigo-600/20"
              >
                <Save className="w-5 h-5" />
                {saving ? "Saving…" : "Save Profile"}
              </button>

              <button
                onClick={cancelForm}
                className="px-6 py-3 bg-zinc-800/60 hover:bg-zinc-700/60 text-zinc-300 rounded-xl text-sm border border-zinc-700/60 transition-all font-medium"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
