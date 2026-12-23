import { PhotoField } from '../components/Photos'
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  CalendarRange,
  ExternalLink,
  FolderKanban,
  Globe2,
  Handshake,
  HardDrive,
  Landmark,
  Plus,
  School,
  FolderOpen,
} from "lucide-react";
import { PROJECT_CATEGORIES, PROJECT_SCOPES } from "../lib/config";
import { fmtDate, uid, useCanManage, useStore } from "../lib/store";
import type { LabProject, ProjectCategory, ProjectScope, ProjectStatus } from "../lib/types";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Empty,
  Field,
  Input,
  Modal,
  OwnerActions,
  PageHeader,
  Select,
  Textarea,
  cx,
  useConfirm,
} from "../components/ui";
import { MemberPicker, People, useEditor } from "../components/people";

export const scopeIcon: Record<ProjectScope, React.ReactNode> = {
  National: <Landmark className="size-4" />,
  International: <Globe2 className="size-4" />,
  University: <School className="size-4" />,
  Collaboration: <Handshake className="size-4" />,
  Internal: <Building2 className="size-4" />,
  Other: <FolderOpen className="size-4" />,
};
const statusTone: Record<ProjectStatus, "blue" | "green" | "amber" | "violet"> =
  {
    active: "blue",
    completed: "green",
    "on-hold": "amber",
    proposed: "violet",
  };
const statusLabel: Record<ProjectStatus, string> = {
  active: "Ongoing",
  completed: "Completed",
  "on-hold": "On hold",
  proposed: "Proposed",
};

export default function Projects() {
  const { incharge, saveIncharge, session, progress, members, visibleTasks } =
    useStore();
  const canManage = useCanManage();
  const confirm = useConfirm();
  const ed = useEditor<LabProject>();
  const [scope, setScope] = useState<ProjectScope | "All">("All");
  const [openId, setOpenId] = useState<string | null>(null);

  const updatesFor = (id: string) =>
    Object.entries(progress)
      .flatMap(([mid, p]) =>
        p.updates
          .filter((u) => u.projectId === id)
          .map((u) => ({ u, m: members.find((x) => x.id === mid) })),
      )
      .sort((a, b) => b.u.date.localeCompare(a.u.date));

  const list = incharge.projects
    .filter((p) => scope === "All" || p.scope === scope)
    .sort(
      (a, b) =>
        ["active", "proposed", "on-hold", "completed"].indexOf(a.status) -
          ["active", "proposed", "on-hold", "completed"].indexOf(b.status) ||
        Number(b.priority === "highest") - Number(a.priority === "highest"),
    );

  const save = (p: LabProject) =>
    ed.run(() =>
      saveIncharge(
        (f) => ({
          ...f,
          projects: f.projects.some((x) => x.id === p.id)
            ? f.projects.map((x) => (x.id === p.id ? p : x))
            : [...f.projects, p],
        }),
        `Project: ${p.title}`,
      ),
    );
  const remove = async (p: LabProject) => {
    if (
      !(await confirm(
        `Delete the project "${p.title}"? Updates that mention it are kept.`,
      ))
    )
      return;
    await saveIncharge(
      (f) => ({ ...f, projects: f.projects.filter((x) => x.id !== p.id) }),
      `Delete project: ${p.title}`,
    );
    setOpenId(null);
  };
  const open = incharge.projects.find((p) => p.id === openId);

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle="National, international, university and other projects of the lab. Anyone can add a project with a title and a short description."
        action={
          <Button
            icon={<Plus className="size-4" />}
            onClick={() =>
              ed.setItem({
                id: uid(),
                title: "",
                scope: session?.isAdmin ? "National" : "Other",
                status: "active",
                team:
                  session?.member && !session.member.isIncharge
                    ? [session.member.id]
                    : [],
                createdBy: session?.member?.id ?? session?.login,
              })
            }
          >
            Add project
          </Button>
        }
      />
      <div className="mb-5 flex flex-wrap gap-2">
        {(["All", ...PROJECT_SCOPES] as const).map((s) => {
          const n =
            s === "All"
              ? incharge.projects.length
              : incharge.projects.filter((p) => p.scope === s).length;
          return (
            <button
              key={s}
              onClick={() => setScope(s)}
              className={cx(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-medium ring-1 transition",
                scope === s
                  ? "bg-brand-600 text-white ring-brand-600"
                  : "bg-white text-slate-600 ring-slate-200 hover:ring-brand-300",
              )}
            >
              {s !== "All" && scopeIcon[s]}
              {s} <span className="opacity-70">({n})</span>
            </button>
          );
        })}
      </div>

      {list.length === 0 ? (
        <Empty
          icon={<FolderKanban className="size-6" />}
          title="No projects here yet"
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => {
            const ups = updatesFor(p.id);
            const tasks = visibleTasks.filter(
              (t) => t.projectId === p.id && t.status !== "done",
            ).length;
            return (
              <button
                key={p.id}
                onClick={() => setOpenId(p.id)}
                className="text-left"
              >
                <Card className="flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-brand-200">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                      {scopeIcon[p.scope]} {p.scope}
                    </span>
                    <span className="flex items-center gap-1.5">
                      {p.priority === "highest" && (
                        <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-white">
                          🔥 Highest priority
                        </span>
                      )}
                      <Badge tone={statusTone[p.status]}>
                        {statusLabel[p.status]}
                      </Badge>
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-slate-900">
                    {p.title}
                  </h3>
                  {p.description && (
                    <p className="mt-1 line-clamp-2 text-slate-600">
                      {p.description}
                    </p>
                  )}
                  {(p.funder || p.partners) && (
                    <p className="mt-2 text-sm text-slate-500">
                      {[
                        p.funder && `Funded by ${p.funder}`,
                        p.partners && `With ${p.partners}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  <div className="mt-auto flex items-center justify-between pt-4">
                    {p.team.length ? (
                      <People ids={p.team} />
                    ) : (
                      <span className="text-sm text-slate-500">
                        {p.pi ? `Led by ${p.pi}` : "Whole lab"}
                      </span>
                    )}
                    <span className="text-sm text-slate-500">
                      {ups.length} update{ups.length === 1 ? "" : "s"}
                      {tasks
                        ? ` · ${tasks} open task${tasks === 1 ? "" : "s"}`
                        : ""}
                    </span>
                  </div>
                </Card>
              </button>
            );
          })}
        </div>
      )}

      {open && (
        <Modal open onClose={() => setOpenId(null)} title={open.title} wide>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-brand-700">
              {scopeIcon[open.scope]} {open.scope}
            </span>
            <Badge tone={statusTone[open.status]}>
              {statusLabel[open.status]}
            </Badge>
          </div>
          {open.description && (
            <p className="mt-3 whitespace-pre-wrap text-slate-700">
              {open.description}
            </p>
          )}
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            {[
              ["Lead / PI", open.pi],
              ["Funding", open.funder],
              ["Partners", open.partners],
              [
                "Duration",
                open.startDate || open.endDate
                  ? `${fmtDate(open.startDate)} → ${fmtDate(open.endDate)}`
                  : undefined,
              ],
            ]
              .filter(([, v]) => v)
              .map(([l, v]) => (
                <div key={l} className="rounded-lg bg-slate-50 p-3">
                  <dt className="text-xs text-slate-500">{l}</dt>
                  <dd className="font-medium text-slate-800">{v}</dd>
                </div>
              ))}
          </dl>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-sm text-slate-500">Team:</span>{" "}
            <People ids={open.team} max={12} />
          </div>
          <div className="mt-3 flex flex-wrap gap-3">
            {open.driveUrl && (
              <a
                href={open.driveUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-700"
              >
                <HardDrive className="size-4" /> Project Drive folder
              </a>
            )}
            {open.link && (
              <a
                href={open.link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-medium text-brand-600 ring-1 ring-brand-200 hover:bg-brand-50"
              >
                Project link <ExternalLink className="size-4" />
              </a>
            )}
          </div>
          <h4 className="mt-6 mb-2 font-semibold text-slate-900">
            Latest work on this project
          </h4>
          {updatesFor(open.id).length === 0 ? (
            <p className="text-sm text-slate-500">
              No updates yet. Members choose this project when they add an
              update.
            </p>
          ) : (
            <ul className="space-y-2">
              {updatesFor(open.id)
                .slice(0, 8)
                .map(({ u, m }) => (
                  <li
                    key={u.id}
                    className="flex items-start gap-3 rounded-lg bg-slate-50 p-3"
                  >
                    <Avatar member={m} size={30} />
                    <div className="min-w-0 text-sm">
                      <Link
                        to={`/team/${m?.id}`}
                        className="font-semibold text-slate-900 hover:text-brand-600"
                      >
                        {m?.name}
                      </Link>{" "}
                      <span className="text-slate-500">
                        · {fmtDate(u.date)}
                      </span>
                      <div className="text-slate-700">{u.title}</div>
                    </div>
                  </li>
                ))}
            </ul>
          )}
          {canManage(open.createdBy) && (
            <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
              <OwnerActions
                onEdit={() => {
                  ed.setItem(open);
                  setOpenId(null);
                }}
                onDelete={() => remove(open)}
              />
            </div>
          )}
        </Modal>
      )}

      {ed.item && (
        <Modal
          open
          onClose={() => ed.setItem(null)}
          title={
            incharge.projects.some((x) => x.id === ed.item!.id)
              ? "Edit project"
              : "Add project"
          }
          wide
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save(ed.item!);
            }}
            className="space-y-4"
          >
            <Field label="Project title">
              <Input
                required
                autoFocus
                value={ed.item.title}
                onChange={(e) =>
                  ed.setItem({ ...ed.item!, title: e.target.value })
                }
                placeholder="e.g. Urban heat island mapping of Lahore"
              />
            </Field>
            <Field label="Short description">
              <Textarea
                required
                rows={3}
                value={ed.item.description ?? ""}
                onChange={(e) =>
                  ed.setItem({ ...ed.item!, description: e.target.value })
                }
                placeholder="What is the project about? 1–3 lines."
              />
            </Field>
            <Field label="Type">
              <Select
                value={ed.item.scope}
                onChange={(e) =>
                  ed.setItem({
                    ...ed.item!,
                    scope: e.target.value as ProjectScope,
                  })
                }
              >
                {PROJECT_SCOPES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Kind of work">
                <Select value={ed.item.category ?? 'research'} onChange={(e) => ed.setItem({ ...ed.item!, category: e.target.value as ProjectCategory })}>
                  {PROJECT_CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Progress %">
                <Input type="number" min={0} max={100} value={ed.item.progress ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, progress: e.target.value === '' ? undefined : Math.max(0, Math.min(100, Number(e.target.value))) })} placeholder="e.g. 60" />
              </Field>
            </div>
            <Field label="Photos / screenshots (optional)">
              <PhotoField value={ed.item.photos} onChange={(v) => ed.setItem({ ...ed.item!, photos: v })} folder="projects" />
            </Field>
            <details
              className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200"
              open={
                !!(
                  ed.item.funder ||
                  ed.item.pi ||
                  ed.item.link ||
                  ed.item.startDate
                )
              }
            >
              <summary className="font-semibold text-slate-700">
                More details (optional)
              </summary>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <Field label="Status">
                  <Select
                    value={ed.item.status}
                    onChange={(e) =>
                      ed.setItem({
                        ...ed.item!,
                        status: e.target.value as ProjectStatus,
                      })
                    }
                  >
                    {(Object.keys(statusLabel) as ProjectStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {statusLabel[s]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Priority">
                  <Select
                    value={ed.item.priority ?? "normal"}
                    onChange={(e) =>
                      ed.setItem({
                        ...ed.item!,
                        priority: e.target.value as LabProject["priority"],
                      })
                    }
                  >
                    <option value="normal">Normal</option>
                    <option value="highest">🔥 Highest priority</option>
                  </Select>
                </Field>
                <div className="hidden sm:block" />
                <Field label="Funding agency (optional)">
                  <Input
                    value={ed.item.funder ?? ""}
                    onChange={(e) =>
                      ed.setItem({ ...ed.item!, funder: e.target.value })
                    }
                    placeholder="HEC, PSF, World Bank…"
                  />
                </Field>
                <Field label="Partners (optional)">
                  <Input
                    value={ed.item.partners ?? ""}
                    onChange={(e) =>
                      ed.setItem({ ...ed.item!, partners: e.target.value })
                    }
                  />
                </Field>
                <Field label="Lead / PI (optional)">
                  <Input
                    value={ed.item.pi ?? ""}
                    onChange={(e) =>
                      ed.setItem({ ...ed.item!, pi: e.target.value })
                    }
                    placeholder="Dr. Adeel Ahmad"
                  />
                </Field>
                <Field label="Link (optional)">
                  <Input
                    type="url"
                    value={ed.item.link ?? ""}
                    onChange={(e) =>
                      ed.setItem({ ...ed.item!, link: e.target.value })
                    }
                    placeholder="https://"
                  />
                </Field>
                <Field label="Google Drive folder (optional)">
                  <Input
                    type="url"
                    value={ed.item.driveUrl ?? ""}
                    onChange={(e) =>
                      ed.setItem({ ...ed.item!, driveUrl: e.target.value })
                    }
                    placeholder="https://drive.google.com/drive/folders/…"
                  />
                </Field>
                <div className="hidden sm:block" />
                <Field label="Start date">
                  <Input
                    type="date"
                    value={ed.item.startDate ?? ""}
                    onChange={(e) =>
                      ed.setItem({ ...ed.item!, startDate: e.target.value })
                    }
                  />
                </Field>
                <Field label="End date">
                  <Input
                    type="date"
                    value={ed.item.endDate ?? ""}
                    onChange={(e) =>
                      ed.setItem({ ...ed.item!, endDate: e.target.value })
                    }
                  />
                </Field>
              </div>
              <Field label="Team">
                <MemberPicker
                  value={ed.item.team}
                  onChange={(v) => ed.setItem({ ...ed.item!, team: v })}
                />
              </Field>
            </details>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => ed.setItem(null)}
              >
                Cancel
              </Button>
              <Button type="submit" busy={ed.busy}>
                Save project
              </Button>
            </div>
          </form>
        </Modal>
      )}
      <p className={cx("mt-6 text-sm text-slate-500")}>
        <CalendarRange className="mr-1 inline size-4" /> Write what you did each day under <b>Attendance → Daily progress</b>.
      </p>
    </div>
  );
}
