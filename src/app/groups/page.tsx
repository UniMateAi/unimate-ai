"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Download, Plus, Search, Share2, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { NeedsLogin } from "@/components/NeedsLogin";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { newId } from "@/lib/grades";
import type { Question } from "@/lib/game";

export default function Groups() {
  return (
    <AppShell page="/groups">
      <NeedsLogin what="Study Groups">
        <GroupsView />
      </NeedsLogin>
    </AppShell>
  );
}

type Group = { id: string; name: string; description: string; unit_code: string; uni: string; created_by: string; group_members: { count: number }[] };
type Member = { user_id: string; public_profiles: { name: string; week_xp: number } | null };
type Shared = { id: string; title: string; unit_code: string; author: string; author_name: string; questions: Question[] };

const input = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

function GroupsView() {
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [mine, setMine] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<Group | null>(null);
  const { user } = useStore();

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    const [{ data: gs }, { data: ms }] = await Promise.all([
      supabase.from("study_groups").select("*, group_members(count)").order("created_at", { ascending: false }).limit(100),
      supabase.from("group_members").select("group_id").eq("user_id", user.id),
    ]);
    setGroups((gs as Group[]) ?? []);
    setMine(new Set((ms ?? []).map((m: { group_id: string }) => m.group_id)));
  }, [user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading from the database
    load();
  }, [load]);

  if (open) return <GroupDetail group={open} isMember={mine.has(open.id)} onBack={() => { setOpen(null); load(); }} onChanged={load} />;

  const q = search.trim().toLowerCase();
  const shown = (groups ?? []).filter((g) => !q || g.name.toLowerCase().includes(q) || g.unit_code.toLowerCase().includes(q) || g.uni.toLowerCase().includes(q));
  const myGroups = shown.filter((g) => mine.has(g.id));
  const others = shown.filter((g) => !mine.has(g.id));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">Collaborate and learn together. Share question sets with your group.</p>
        <button onClick={() => setCreating(true)} className="flex items-center gap-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700">
          <Plus size={16} /> Create group
        </button>
      </div>
      {creating && <CreateGroup onDone={(g) => { setCreating(false); load(); if (g) setOpen(g); }} />}
      <div className="relative">
        <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
        <input className={`${input} pl-9`} placeholder="Search groups by name, unit code or uni…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {groups === null ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : (
        <>
          {myGroups.length > 0 && <GroupList title="Your groups" groups={myGroups} onOpen={setOpen} />}
          {others.length > 0 && <GroupList title="Discover groups" groups={others} onOpen={setOpen} />}
          {shown.length === 0 && (
            <div className="py-12 text-center text-slate-400">
              <Users size={40} className="mx-auto" />
              <p className="mt-2 text-sm">No groups found. Create the first one!</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function GroupList({ title, groups, onOpen }: { title: string; groups: Group[]; onOpen: (g: Group) => void }) {
  return (
    <section>
      <h2 className="mb-2 font-semibold">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {groups.map((g) => (
          <button key={g.id} onClick={() => onOpen(g)} className="rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-emerald-300">
            <p className="font-semibold">{g.name}</p>
            <p className="text-xs text-slate-500">
              {[g.unit_code, g.uni].filter(Boolean).join(" · ")} · {g.group_members?.[0]?.count ?? 0} members
            </p>
            {g.description && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{g.description}</p>}
          </button>
        ))}
      </div>
    </section>
  );
}

function CreateGroup({ onDone }: { onDone: (g: Group | null) => void }) {
  const { data, user } = useStore();
  const [name, setName] = useState("");
  const [unit, setUnit] = useState(data.units[0]?.code ?? "");
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user) return;
    setBusy(true);
    const { data: g, error } = await supabase
      .from("study_groups")
      .insert({ name: name.trim(), unit_code: unit.trim().toUpperCase(), description: desc.trim(), uni: data.profile!.uni, created_by: user.id })
      .select("*, group_members(count)")
      .single();
    if (!error && g) await supabase.from("group_members").insert({ group_id: g.id, user_id: user.id });
    setBusy(false);
    if (error) alert("Couldn't create the group. Try again.");
    else onDone(g as Group);
  }

  return (
    <form onSubmit={create} className="space-y-3 rounded-xl border border-emerald-200 bg-white p-4">
      <p className="font-semibold">New study group</p>
      <input className={input} placeholder="Group name, e.g. PSYC301 study crew" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
      <input className={input} placeholder="Unit code (optional)" value={unit} onChange={(e) => setUnit(e.target.value)} />
      <textarea className={input} rows={2} placeholder="What's the group for? (optional)" value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={500} />
      <div className="flex gap-2">
        <button type="button" onClick={() => onDone(null)} className="rounded-lg border border-slate-200 px-4 text-sm">
          Cancel
        </button>
        <button disabled={busy} className="flex-1 rounded-lg bg-emerald-600 py-2.5 text-sm font-medium text-white disabled:opacity-50">
          Create
        </button>
      </div>
    </form>
  );
}

function GroupDetail({ group, isMember, onBack, onChanged }: { group: Group; isMember: boolean; onBack: () => void; onChanged: () => void }) {
  const { data, user, setSets } = useStore();
  const [members, setMembers] = useState<Member[]>([]);
  const [shared, setShared] = useState<Shared[]>([]);
  const [member, setMember] = useState(isMember);
  const [shareId, setShareId] = useState("");
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data: ms } = await supabase.from("group_members").select("user_id").eq("group_id", group.id);
    const ids = (ms ?? []).map((m: { user_id: string }) => m.user_id);
    const { data: ps } = ids.length ? await supabase.from("public_profiles").select("user_id,name,week_xp").in("user_id", ids) : { data: [] };
    setMembers(ids.map((id) => ({ user_id: id, public_profiles: (ps ?? []).find((p: { user_id: string }) => p.user_id === id) ?? null })));
    const { data: ss } = await supabase.from("shared_sets").select("id,title,unit_code,author,author_name,questions").eq("group_id", group.id).order("created_at", { ascending: false });
    setShared((ss as Shared[]) ?? []);
  }, [group.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading from the database
    load();
  }, [load]);

  async function join() {
    if (!supabase || !user) return;
    await supabase.from("group_members").insert({ group_id: group.id, user_id: user.id });
    setMember(true);
    load();
    onChanged();
  }
  async function leave() {
    if (!supabase || !user || !confirm("Leave this group?")) return;
    await supabase.from("group_members").delete().eq("group_id", group.id).eq("user_id", user.id);
    setMember(false);
    load();
    onChanged();
  }
  async function share() {
    const set = data.sets.find((s) => s.id === (shareId || data.sets[0]?.id));
    if (!supabase || !user || !set || set.questions.length === 0) return;
    const unit = data.units.find((u) => u.id === set.unitId);
    const { error } = await supabase.from("shared_sets").insert({
      group_id: group.id,
      unit_code: unit?.code ?? group.unit_code,
      uni: data.profile!.uni,
      title: set.title || "Untitled set",
      questions: set.questions,
      author: user.id,
      author_name: data.profile!.name,
    });
    setNote(error ? "Couldn't share that set." : `Shared "${set.title || "Untitled set"}" with the group.`);
    load();
  }
  function save(s: Shared) {
    const unit = data.units.find((u) => u.code === s.unit_code) ?? data.units[0];
    if (!unit) {
      setNote("Add a unit on the Grades & Weights page first, then save sets to it.");
      return;
    }
    setSets((all) => [...all, { id: newId(), unitId: unit.id, title: `${s.title} (from ${s.author_name || "group"})`, questions: s.questions.map((q) => ({ ...q, id: newId() })), sharedId: s.id }]);
    setNote(`Saved "${s.title}" to your ${unit.code || unit.name} question sets. Practise it on the Practice page.`);
  }

  const shareable = data.sets.filter((s) => s.questions.length > 0);

  return (
    <div className="space-y-5">
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft size={15} /> All groups
      </button>
      <section className="rounded-2xl bg-gradient-to-r from-indigo-500 to-blue-500 p-6 text-white">
        <h1 className="text-xl font-bold">{group.name}</h1>
        <p className="text-sm text-indigo-50">{[group.unit_code, group.uni].filter(Boolean).join(" · ")}</p>
        {group.description && <p className="mt-2 text-sm">{group.description}</p>}
        <div className="mt-3">
          {member ? (
            <button onClick={leave} className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-medium">
              Leave group
            </button>
          ) : (
            <button onClick={join} className="rounded-lg bg-white px-4 py-1.5 text-sm font-semibold text-indigo-700">
              Join group
            </button>
          )}
        </div>
      </section>

      {note && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{note}</p>}

      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <section>
          <h2 className="mb-2 font-semibold">Shared question sets</h2>
          {member && (
            <div className="mb-3 flex gap-2">
              {shareable.length ? (
                <>
                  <select className={input} value={shareId || shareable[0].id} onChange={(e) => setShareId(e.target.value)}>
                    {shareable.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title || "Untitled set"} ({s.questions.length})
                      </option>
                    ))}
                  </select>
                  <button onClick={share} className="flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-3 text-sm font-medium text-white">
                    <Share2 size={14} /> Share
                  </button>
                </>
              ) : (
                <p className="text-xs text-slate-500">Make a question set on the Practice page to share it here.</p>
              )}
            </div>
          )}
          {shared.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">No sets shared yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {shared.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{s.title}</p>
                    <p className="text-xs text-slate-500">
                      {s.unit_code} · {s.questions.length} questions · by {s.author_name || "a member"}
                    </p>
                  </div>
                  <button onClick={() => save(s)} className="flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs hover:bg-slate-50">
                    <Download size={13} /> Save
                  </button>
                  {s.author === user?.id && (
                    <button
                      onClick={async () => {
                        await supabase?.from("shared_sets").delete().eq("id", s.id);
                        load();
                      }}
                      className="text-xs text-slate-400 hover:text-red-600"
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="mb-2 font-semibold">Members ({members.length})</h2>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {[...members]
              .sort((a, b) => (b.public_profiles?.week_xp ?? 0) - (a.public_profiles?.week_xp ?? 0))
              .map((m) => (
                <li key={m.user_id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <span>
                    {m.public_profiles?.name || "Student"} {m.user_id === user?.id && <span className="text-xs text-emerald-600">(you)</span>}
                  </span>
                  <span className="text-xs text-amber-600">{(m.public_profiles?.week_xp ?? 0).toLocaleString()} XP this week</span>
                </li>
              ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
