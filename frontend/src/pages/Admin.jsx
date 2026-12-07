import { useCallback, useEffect, useMemo, useState } from "react";
import {
  RefreshCw,
  ExternalLink,
  Clock,
  CheckCircle2,
  AlertCircle,
  Video,
  Database,
  Search,
  UserPlus,
  Mail,
  Plus,
  Pencil,
  Trash2,
  X,
} from "lucide-react";

import {
  getYouTubeVideos,
  inviteAdmin,
  getAdminCastMembers,
  createCastMember,
  updateCastMember,
  deleteCastMember,
  default as api,
} from "../services/api";
import { DESIGNATION_GROUPS } from "../config/castDesignations";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import usePageTitle from "../hooks/usePageTitle";
import "../styles/admin.css";

// ======================================================
// HELPERS AND STATIC CAST ASSET LIST
// ======================================================

function formatDate(value) {
  if (!value) return "Not yet";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unavailable";

  return date.toLocaleString();
}

// These filenames must exactly match the files in:
// frontend/public/assets/
const CAST_ASSETS = [
  "chris paul.jpg",
  "Dev Anand.jpg",
  "ebinzer.jpg",
  "Issac.jpg",
  "mishel.jpg",
  "Murugu.jpg",
  "raghul.jpg",
  "Suresh.jpg",
  "Tarun.jpg",
  "Thamizh Anban.jpg",
  "vignesh.png",
  "vinoth.jpg",
  "Sathya.png",
];

const getCastAssetPath = (filename) =>
  `/assets/${encodeURIComponent(filename)}`;

const EMPTY_CAST_FORM = {
  name: "",
  designation: "",
  instagram_url: "",
  portrait_url: "",
  display_order: 0,
  is_active: true,
};

function StatusPill({ status }) {
  const value = (status || "waiting").toLowerCase();
  const known = ["success", "syncing", "failed", "waiting"];

  return (
    <span
      className={`ad-pill is-${known.includes(value) ? value : "waiting"}`}
    >
      <span className="ad-pill-dot" aria-hidden="true" />
      {value}
    </span>
  );
}

function Stat({ icon: Icon, label, children, loading }) {
  return (
    <div className="ad-stat">
      <div className="ad-stat-label">
        <Icon size={16} aria-hidden="true" />
        <span>{label}</span>
      </div>
      <div className="ad-stat-value">
        {loading ? <span className="ad-stat-loading" /> : children}
      </div>
    </div>
  );
}

// ======================================================
// ADMIN DASHBOARD
// ======================================================

export default function Admin({ section = "overview" }) {
  // YouTube state
  const [videos, setVideos] = useState([]);
  const [syncStatus, setSyncStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusLoading, setStatusLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [statusError, setStatusError] = useState("");
  const [filter, setFilter] = useState("");
  const [deletingVideoId, setDeletingVideoId] = useState(null);

  // Admin invitation state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteError, setInviteError] = useState("");

  // Pending delete confirmation: { kind: "video" | "cast", item }
  const [confirm, setConfirm] = useState(null);

  // Cast management state
  const [castMembers, setCastMembers] = useState([]);
  const [castLoading, setCastLoading] = useState(true);
  const [castSaving, setCastSaving] = useState(false);
  const [castError, setCastError] = useState("");
  const [castMessage, setCastMessage] = useState("");
  const [castFilter, setCastFilter] = useState("");
  const [editingCastId, setEditingCastId] = useState(null);
  const [deletingCastId, setDeletingCastId] = useState(null);
  const [castForm, setCastForm] = useState({ ...EMPTY_CAST_FORM });

  // ----------------------------------------------------
  // LOAD DATA
  // ----------------------------------------------------

  const loadVideos = useCallback(async () => {
    try {
      const data = await getYouTubeVideos();
      setVideos(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Could not load YouTube videos. Check your backend."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSyncStatus = useCallback(async () => {
    try {
      const response = await api.get("/youtube/sync/status");
      setSyncStatus(response.data);
      setStatusError("");
    } catch (err) {
      setStatusError(
        err.response?.data?.detail ||
          "Could not load synchronization status."
      );
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const loadCastMembers = useCallback(async () => {
    try {
      const data = await getAdminCastMembers();
      setCastMembers(Array.isArray(data) ? data : []);
      setCastError("");
    } catch (err) {
      setCastError(
        err.response?.data?.detail || "Could not load cast members."
      );
    } finally {
      setCastLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial fetch on mount, then poll: loaders set state after awaiting the API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadVideos();
    loadSyncStatus();

    const intervalId = window.setInterval(() => {
      loadVideos();
      loadSyncStatus();
    }, 15000);

    return () => window.clearInterval(intervalId);
  }, [loadVideos, loadSyncStatus]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCastMembers();
  }, [loadCastMembers]);

  // ----------------------------------------------------
  // ADMIN INVITATION
  // ----------------------------------------------------

  async function handleInviteAdmin(event) {
    event.preventDefault();

    const email = inviteEmail.trim().toLowerCase();

    if (!email) {
      setInviteError("Please enter an email address.");
      return;
    }

    setInviting(true);
    setInviteMessage("");
    setInviteError("");

    try {
      const response = await inviteAdmin(email);
      setInviteMessage(
        response.data.message || `Invitation sent to ${email}.`
      );
      setInviteEmail("");
    } catch (err) {
      setInviteError(
        err.response?.data?.detail ||
          "Could not send admin invitation."
      );
    } finally {
      setInviting(false);
    }
  }

  // ----------------------------------------------------
  // YOUTUBE ACTIONS
  // ----------------------------------------------------

  async function handleSync() {
    setSyncing(true);
    setMessage("");
    setError("");

    try {
      const response = await api.post("/youtube/sync");
      setMessage(
        `Sync complete. ${response.data.new_videos_added} new videos added.`
      );
      await Promise.all([loadVideos(), loadSyncStatus()]);
    } catch (err) {
      setError(
        err.response?.data?.detail || "YouTube synchronization failed."
      );
      await loadSyncStatus();
    } finally {
      setSyncing(false);
    }
  }

  async function handleRefresh() {
    setMessage("");
    setError("");
    await Promise.all([loadVideos(), loadSyncStatus(), loadCastMembers()]);
  }

  async function handleDeleteVideo(video) {
    setDeletingVideoId(video.id);
    setMessage("");
    setError("");

    try {
      const response = await api.delete(`/youtube/videos/${video.id}`);
      setMessage(
        response.data.message || "Video deleted successfully."
      );
      await loadVideos();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Could not delete this video."
      );
    } finally {
      setDeletingVideoId(null);
    }
  }

  // ----------------------------------------------------
  // CAST ACTIONS
  // ----------------------------------------------------

  async function handleCastSubmit(event) {
    event.preventDefault();

    setCastSaving(true);
    setCastError("");
    setCastMessage("");

    const formData = new FormData();
    formData.append("name", castForm.name.trim());
    formData.append("designation", castForm.designation.trim());
    formData.append("instagram_url", castForm.instagram_url.trim());
    formData.append("portrait_url", castForm.portrait_url);
    formData.append("display_order", String(castForm.display_order));

    try {
      if (editingCastId !== null) {
        formData.append("is_active", String(castForm.is_active));
        await updateCastMember(editingCastId, formData);
        setCastMessage("Cast member updated successfully.");
      } else {
        await createCastMember(formData);
        setCastMessage("Cast member added successfully.");
      }

      setCastForm({ ...EMPTY_CAST_FORM });
      setEditingCastId(null);
      await loadCastMembers();
    } catch (err) {
      setCastError(
        err.response?.data?.detail || "Could not save cast member."
      );
    } finally {
      setCastSaving(false);
    }
  }

  function handleEditCast(member) {
    setEditingCastId(member.id);
    setCastForm({
      name: member.name || "",
      designation: member.designation || "",
      instagram_url: member.instagram_url || "",
      portrait_url: member.portrait_url || "",
      display_order: member.display_order ?? 0,
      is_active: Boolean(member.is_active),
    });
    setCastError("");
    setCastMessage("");
  }

  function handleResetCastForm() {
    setCastForm({ ...EMPTY_CAST_FORM });
    setEditingCastId(null);
    setCastError("");
    setCastMessage("");
  }

  async function handleDeleteCast(member) {
    setDeletingCastId(member.id);
    setCastError("");
    setCastMessage("");

    try {
      await deleteCastMember(member.id);

      if (editingCastId === member.id) {
        handleResetCastForm();
      }

      setCastMessage(`${member.name} removed successfully.`);
      await loadCastMembers();
    } catch (err) {
      setCastError(
        err.response?.data?.detail || "Could not delete cast member."
      );
    } finally {
      setDeletingCastId(null);
    }
  }

  // ----------------------------------------------------
  // FILTERED DATA
  // ----------------------------------------------------

  const shown = useMemo(() => {
    const query = filter.trim().toLowerCase();
    if (!query) return videos;

    return videos.filter((video) =>
      (video.title || "").toLowerCase().includes(query)
    );
  }, [videos, filter]);

  const shownCast = useMemo(() => {
    const query = castFilter.trim().toLowerCase();
    if (!query) return castMembers;

    return castMembers.filter((member) =>
      `${member.name || ""} ${member.designation || ""}`
        .toLowerCase()
        .includes(query)
    );
  }, [castMembers, castFilter]);

  // ----------------------------------------------------
  // DASHBOARD UI
  // ----------------------------------------------------

  const titles = {
    overview: ["Overview", "Sync the channel and keep an eye on what is published."],
    videos: ["Videos", "Everything currently published on the site."],
    cast: ["Cast", "Manage the people behind Suveetu."],
    team: ["Team", "Invite another administrator."],
  };
  const [pageTitle, pageSub] = titles[section] || titles.overview;
  usePageTitle(`Admin · ${pageTitle}`);

  const runConfirmed = () => {
    const pending = confirm;
    setConfirm(null);
    if (!pending) return;
    if (pending.kind === "video") handleDeleteVideo(pending.item);
    else handleDeleteCast(pending.item);
  };

  return (
    <div className="ad-page">
      <header className="ad-head">
        <div>
          <h1>{pageTitle}</h1>
          <p>{pageSub}</p>
        </div>

        <div className="ad-head-actions">
          <button type="button" className="btn btn-quiet" onClick={handleRefresh}>
            <RefreshCw size={15} />
            Refresh
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSync}
            disabled={syncing}
            aria-busy={syncing}
          >
            <RefreshCw size={15} className={syncing ? "spin" : ""} />
            {syncing ? "Syncing…" : "Sync YouTube"}
          </button>
        </div>
      </header>

      {/* Notifications */}
      <div aria-live="polite">
        {message && (
          <div className="ad-notice is-ok" role="status">
            <CheckCircle2 size={18} aria-hidden="true" />
            {message}
          </div>
        )}

        {error && (
          <div className="ad-notice is-err" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            {error}
          </div>
        )}
      </div>

      {/* ============ OVERVIEW ============ */}
      {section === "overview" && (
        <>
          <section className="ad-panel" aria-labelledby="sync-title">
            <div className="ad-panel-head">
              <div>
                <h2 id="sync-title">Synchronization</h2>
                <p>Automatic sync runs every 5 minutes while the backend server is running.</p>
              </div>
              <StatusPill status={syncStatus?.status} />
            </div>

            {statusError && (
              <div className="ad-notice is-err" role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                {statusError}
              </div>
            )}

            <div className="ad-stats">
              <Stat icon={Clock} label="Last successful sync" loading={statusLoading}>
                <span className="ad-stat-date">{formatDate(syncStatus?.last_sync_at)}</span>
              </Stat>

              <Stat icon={RefreshCw} label="Last attempt" loading={statusLoading}>
                <span className="ad-stat-date">{formatDate(syncStatus?.last_attempt_at)}</span>
              </Stat>

              <Stat icon={Video} label="Videos fetched" loading={statusLoading}>
                {syncStatus?.total_fetched ?? 0}
              </Stat>

              <Stat icon={CheckCircle2} label="New videos added" loading={statusLoading}>
                {syncStatus?.new_videos_added ?? 0}
              </Stat>

              <Stat icon={Database} label="Existing videos updated" loading={statusLoading}>
                {syncStatus?.existing_videos_updated ?? 0}
              </Stat>
            </div>

            {syncStatus?.error_message && (
              <div className="ad-notice is-err">
                <AlertCircle size={18} aria-hidden="true" />
                <div>
                  <strong>Last sync error</strong>
                  <p>{syncStatus.error_message}</p>
                </div>
              </div>
            )}
          </section>

          <section className="ad-panel" aria-labelledby="library-title">
            <div className="ad-panel-head">
              <div>
                <h2 id="library-title">On the site right now</h2>
                <p>Counts come from the same data the public pages use.</p>
              </div>
            </div>
            <div className="ad-stats is-two">
              <Stat icon={Video} label="Videos in the database" loading={loading}>{videos.length}</Stat>
              <Stat icon={UserPlus} label="Cast members" loading={castLoading}>{castMembers.length}</Stat>
            </div>
          </section>
        </>
      )}

      {/* ============ VIDEOS ============ */}
      {section === "videos" && (
        <section className="ad-panel" aria-labelledby="videos-title">
          <div className="ad-panel-head">
            <div>
              <h2 id="videos-title">Published videos</h2>
              <p>{videos.length} in the database</p>
            </div>

            <label className="ad-search">
              <Search size={15} aria-hidden="true" />
              <span className="sr-only">Filter videos by title</span>
              <input
                type="search"
                placeholder="Filter by title"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              />
            </label>
          </div>

          {loading ? (
            <div className="ad-skeleton-rows" aria-hidden="true">
              {[0, 1, 2, 3].map((index) => (
                <div key={index} className="ad-skeleton-row" />
              ))}
            </div>
          ) : videos.length === 0 ? (
            <div className="state state-flat">
              <h3>No videos in the database</h3>
              <p>Choose "Sync YouTube" to fetch the latest Shorts.</p>
            </div>
          ) : shown.length === 0 ? (
            <div className="state state-flat">
              <h3>No titles match "{filter.trim()}"</h3>
              <button type="button" className="btn btn-quiet" onClick={() => setFilter("")}>
                Clear filter
              </button>
            </div>
          ) : (
            <div className="ad-table-wrap">
              <table className="ad-table">
                <thead>
                  <tr>
                    <th scope="col">Video</th>
                    <th scope="col">Published</th>
                    <th scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((video) => (
                    <tr key={video.youtube_video_id || video.id}>
                      <td>
                        <div className="ad-video-cell">
                          {video.thumbnail_url ? (
                            <img src={video.thumbnail_url} alt="" loading="lazy" />
                          ) : (
                            <div className="ad-video-empty" aria-hidden="true" />
                          )}
                          <span>{video.title}</span>
                        </div>
                      </td>
                      <td data-label="Published" className="ad-muted">{formatDate(video.published_at)}</td>
                      <td>
                        <div className="ad-row-actions">
                          <a
                            className="ad-link"
                            href={video.video_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Watch ${video.title} on YouTube`}
                          >
                            Watch <ExternalLink size={14} />
                          </a>

                          <button
                            type="button"
                            className="ad-icon-btn is-danger"
                            onClick={() => setConfirm({ kind: "video", item: video })}
                            disabled={deletingVideoId === video.id}
                            aria-label={`Delete ${video.title}`}
                            title="Remove from database"
                          >
                            <Trash2 size={16} />
                            {deletingVideoId === video.id ? "Deleting..." : ""}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ============ CAST ============ */}
      {section === "cast" && (
        <section className="ad-panel" aria-labelledby="cast-management-title">
          <div className="ad-panel-head">
            <div>
              <h2 id="cast-management-title">Cast management</h2>
              <p>Add, edit or remove the people shown on the public Cast page.</p>
            </div>
          </div>

          {castMessage && (
            <div className="ad-notice is-ok" role="status">
              <CheckCircle2 size={18} />
              {castMessage}
            </div>
          )}

          {castError && (
            <div className="ad-notice is-err" role="alert">
              <AlertCircle size={18} />
              {castError}
            </div>
          )}

          <div className="ad-cast-layout">
            {/* Add / Edit Form */}
            <form className="ad-form" onSubmit={handleCastSubmit}>
              <h3>{editingCastId !== null ? "Edit cast member" : "Add new cast member"}</h3>

              <label>
                Name
                <input
                  type="text"
                  value={castForm.name}
                  onChange={(event) => setCastForm({ ...castForm, name: event.target.value })}
                  placeholder="Enter cast member name"
                  maxLength={100}
                  required
                />
              </label>

              <label>
                Designation
                <select
                  value={castForm.designation}
                  onChange={(e) =>
                    setCastForm({
                      ...castForm,
                      designation: e.target.value,
                    })
                  }
                  required
                >
                  <option value="">Select designation</option>

                  {DESIGNATION_GROUPS.map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.options.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>

              <label>
                Instagram profile URL
                <input
                  type="url"
                  value={castForm.instagram_url}
                  onChange={(event) =>
                    setCastForm({
                      ...castForm,
                      instagram_url: event.target.value,
                    })
                  }
                  placeholder="https://www.instagram.com/username/"
                  required
                />
              </label>

              <label>
                Select photograph
                <select
                  value={castForm.portrait_url}
                  onChange={(event) =>
                    setCastForm({
                      ...castForm,
                      portrait_url: event.target.value,
                    })
                  }
                  required
                >
                  <option value="">Choose a photograph</option>
                  {CAST_ASSETS.map((filename) => {
                    const path = getCastAssetPath(filename);
                    return (
                      <option key={filename} value={path}>
                        {filename}
                      </option>
                    );
                  })}
                </select>
              </label>

              {castForm.portrait_url && (
                <div className="ad-preview">
                  <img src={castForm.portrait_url} alt="Selected cast portrait preview" />
                  <span>Selected photograph</span>
                </div>
              )}

              <label>
                Display order
                <input
                  type="number"
                  min="0"
                  value={castForm.display_order}
                  onChange={(event) =>
                    setCastForm({
                      ...castForm,
                      display_order: event.target.value,
                    })
                  }
                  required
                />
              </label>

              {editingCastId !== null && (
                <label className="ad-check">
                  <input
                    type="checkbox"
                    checked={Boolean(castForm.is_active)}
                    onChange={(event) =>
                      setCastForm({
                        ...castForm,
                        is_active: event.target.checked,
                      })
                    }
                  />
                  Show on public Cast page
                </label>
              )}

              <div className="ad-form-actions">
                <button type="button" className="btn btn-quiet" onClick={handleResetCastForm} disabled={castSaving}>
                  <X size={15} />
                  Reset
                </button>

                <button type="submit" className="btn btn-primary" disabled={castSaving}>
                  {editingCastId !== null ? <Pencil size={15} /> : <Plus size={16} />}
                  {castSaving ? "Saving..." : editingCastId !== null ? "Update member" : "Add cast member"}
                </button>
              </div>
            </form>

            {/* Existing Cast Members */}
            <div className="ad-cast-list">
              <div className="ad-cast-list-head">
                <div>
                  <h3>Cast members ({castMembers.length})</h3>
                  <p>Manage your existing cast profiles.</p>
                </div>

                <label className="ad-search">
                  <Search size={15} aria-hidden="true" />
                  <span className="sr-only">Search cast members</span>
                  <input
                    type="search"
                    placeholder="Search cast..."
                    value={castFilter}
                    onChange={(event) => setCastFilter(event.target.value)}
                  />
                </label>
              </div>

              {castLoading ? (
                <p className="ad-muted">Loading cast members...</p>
              ) : shownCast.length === 0 ? (
                <div className="state state-flat">
                  <h3>{castMembers.length === 0 ? "No cast members added yet" : "No matching cast members"}</h3>
                  <p>Add your first Suveetu cast member using the form.</p>
                </div>
              ) : (
                <div className="ad-cast-grid">
                  {shownCast.map((member) => (
                    <article className="ad-cast-card" key={member.id}>
                      <img src={member.portrait_url} alt={member.name} loading="lazy" />

                      <div className="ad-cast-info">
                        <div>
                          <h4>{member.name}</h4>
                          <p>{member.designation}</p>
                        </div>

                        <span className={`ad-badge ${member.is_active ? "is-active" : "is-inactive"}`}>
                          {member.is_active ? "Active" : "Inactive"}
                        </span>

                        <div className="ad-cast-actions">
                          <button
                            type="button"
                            className="ad-icon-btn"
                            onClick={() => handleEditCast(member)}
                            aria-label={`Edit ${member.name}`}
                            title="Edit member"
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            type="button"
                            className="ad-icon-btn is-danger"
                            onClick={() => setConfirm({ kind: "cast", item: member })}
                            disabled={deletingCastId === member.id}
                            aria-label={`Delete ${member.name}`}
                            title="Delete member"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ============ TEAM ============ */}
      {section === "team" && (
        <section className="ad-panel ad-narrow" aria-labelledby="admin-management-title">
          <div className="ad-panel-head">
            <div>
              <h2 id="admin-management-title">Admin management</h2>
              <p>Invite another administrator to monitor Suveetu.</p>
            </div>
            <UserPlus size={22} aria-hidden="true" />
          </div>

          <form onSubmit={handleInviteAdmin} className="ad-invite">
            <label className="ad-search is-wide">
              <Mail size={17} aria-hidden="true" />
              <span className="sr-only">New admin email address</span>
              <input
                type="email"
                placeholder="Enter new admin email address"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                required
              />
            </label>

            <button type="submit" className="btn btn-primary" disabled={inviting}>
              <UserPlus size={16} />
              {inviting ? "Sending invitation..." : "Send admin invitation"}
            </button>
          </form>

          {inviteMessage && (
            <div className="ad-notice is-ok" role="status">
              <CheckCircle2 size={18} />
              {inviteMessage}
            </div>
          )}

          {inviteError && (
            <div className="ad-notice is-err" role="alert">
              <AlertCircle size={18} />
              {inviteError}
            </div>
          )}
        </section>
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.kind === "video" ? "Remove this video?" : "Remove this cast member?"}
          confirmLabel="Remove"
          onCancel={() => setConfirm(null)}
          onConfirm={runConfirmed}
        >
          {confirm.kind === "video"
            ? `Are you sure you want to remove "${confirm.item.title}" from the database?`
            : `Are you sure you want to remove ${confirm.item.name} from the Suveetu cast?`}
        </ConfirmDialog>
      )}
    </div>
  );
}
