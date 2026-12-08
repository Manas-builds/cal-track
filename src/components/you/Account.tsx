"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Controls";
import { Icon } from "@/components/ui/Icon";
import { exportBackup, importBackup, saveProfile } from "@/lib/data";
import type { Profile } from "@/lib/db";
import { useSyncState } from "@/lib/hooks";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";
import { clearLocalData, syncNow } from "@/lib/sync";

export function AccountCard() {
  const [user, setUser] = useState<{ name: string; email: string; avatar?: string } | null>(null);
  useEffect(() => {
    getSupabase()
      ?.auth.getUser()
      .then(({ data }) => {
        const u = data.user;
        if (u) setUser({ name: u.user_metadata?.full_name ?? u.email ?? "You", email: u.email ?? "", avatar: u.user_metadata?.avatar_url });
      });
  }, []);
  const name = user?.name ?? "Demo user";
  return (
    <div className="glass flex items-center gap-3.5 rounded-[22px] p-4">
      {user?.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.avatar} alt="" referrerPolicy="no-referrer" className="size-14 flex-none rounded-full object-cover" />
      ) : (
        <div className="flex size-14 flex-none items-center justify-center rounded-full bg-accent text-[22px] font-extrabold text-[#241c00]">{name[0]?.toUpperCase()}</div>
      )}
      <div className="min-w-0">
        <div className="truncate text-[17px] font-bold">{name}</div>
        <div className="truncate text-[13px] text-muted">{user ? `${user.email} · Google` : supabaseConfigured ? "Not signed in" : "Data stays on this device"}</div>
      </div>
    </div>
  );
}

export function TargetsForm({ profile }: { profile: Profile }) {
  const [v, setV] = useState({ kcal: String(profile.kcalTarget), protein: String(profile.proteinTarget), maint: String(profile.maintenance) });
  const [saved, setSaved] = useState(false);
  const commit = async () => {
    const kcal = Number(v.kcal), protein = Number(v.protein), maint = Number(v.maint);
    if (!(kcal > 800 && protein > 20 && maint > 1000)) return;
    if (kcal === profile.kcalTarget && protein === profile.proteinTarget && maint === profile.maintenance) return;
    await saveProfile({ kcalTarget: kcal, proteinTarget: protein, maintenance: maint });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };
  const onlyNum = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [k]: e.target.value.replace(/[^\d.]/g, "") }));
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-3 gap-2">
        <Field label="Calories" inputMode="numeric" value={v.kcal} onChange={onlyNum("kcal")} onBlur={commit} />
        <Field label="Protein, g" inputMode="numeric" value={v.protein} onChange={onlyNum("protein")} onBlur={commit} />
        <Field label="Maintenance" inputMode="numeric" value={v.maint} onChange={onlyNum("maint")} onBlur={commit} />
      </div>
      <p role="status" className="text-xs text-muted">
        {saved ? "Saved." : "Changes save when you leave a field."}
      </p>
    </div>
  );
}

export function DataSection() {
  const sync = useSyncState();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const label: Record<typeof sync, string> = {
    local: supabaseConfigured ? "Not signed in · saved on this device" : "Saved on this device",
    syncing: "Syncing…",
    synced: "Synced to your account",
    offline: "Offline · will sync when you reconnect",
    error: "Sync failed · will retry",
  };

  async function doExport() {
    const text = await exportBackup();
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `cut-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg("Backup downloaded.");
  }

  async function doImport(f: File) {
    try {
      const r = await importBackup(await f.text());
      setMsg(`Imported ${r.entries} entries, ${r.days} days of body stats and ${r.history} new History foods.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "That file isn't a Cut Tracker backup.");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={() => syncNow()} className="glass-tint flex items-center gap-2.5 rounded-[16px] px-3.5 py-3 text-left text-[13px]">
        <i className={`size-2 rounded-full ${sync === "error" ? "bg-over" : sync === "offline" ? "bg-near" : "bg-brand"}`} />
        <span className="flex-1">{label[sync]}</span>
        {supabaseConfigured && <span className="text-brand font-semibold">Sync now</span>}
      </button>
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={doExport}>
          <Icon name="download" size={18} /> Export backup
        </Button>
        <Button variant="secondary" className="flex-1" onClick={() => file.current?.click()}>
          <Icon name="upload" size={18} /> Import backup
        </Button>
        <input
          ref={file}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void doImport(f);
          }}
        />
      </div>
      <p className="text-xs text-muted">Import also accepts backups from the original Cut Tracker page.</p>
      {msg && (
        <p role="status" className="text-[13px] text-brand">
          {msg}
        </p>
      )}
    </div>
  );
}

export function SessionActions() {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState("");

  async function logout() {
    await syncNow().catch(() => {});
    await getSupabase()?.auth.signOut();
    await clearLocalData();
    router.replace("/login");
  }

  async function deleteAccount() {
    setErr("");
    const res = await fetch("/api/account", { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setErr(data.error ?? "Couldn't delete the account.");
    await clearLocalData();
    router.replace("/login");
  }

  return (
    <div className="flex flex-col items-stretch gap-2">
      <Button variant="secondary" size="lg" onClick={logout}>
        Log out
      </Button>
      {!confirm ? (
        <Button variant="danger" onClick={() => setConfirm(true)}>
          Delete account and all data
        </Button>
      ) : (
        <div className="rounded-[16px] bg-over-soft p-4 text-sm">
          <p>This permanently deletes your account, food log and history on every device. It can&apos;t be undone.</p>
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <button type="button" onClick={deleteAccount} className="h-9 rounded-full bg-over px-4 text-[13px] font-bold text-on-brand">
              Delete everything
            </button>
          </div>
          {err && (
            <p role="alert" className="mt-2 text-over">
              {err}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
